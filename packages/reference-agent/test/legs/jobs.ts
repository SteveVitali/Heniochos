// T100c's leg job (ADR-396), over T98's job control (`admitJob`, `runJob`; ADR-384), for every live
// leg of round 1 (spec §3.8; REQ-ARCH-1208, REQ-ARCH-1305):
// - **`planLegJob`** makes a leg's `JobPlan`: one trial per coding run, whose one step is the whole
//   run. The run's own meter reports its list-price cost, and the run's budget guard holds it under
//   its ceiling before each model call: USD 0.30 per full coding run, USD 0.90 for LV-06's long
//   cases. The book meters a run in nano-USD (USD 0.001 per million), so a run reserves its ceiling.
// - **`admitLegJob`** runs the leg's own checks before `admitJob`, so each refusal carries its own
//   path: L7's limits, HUMAN-H2's spend limit, the GATE-LIVE-0 pre-registration (the latest accepted
//   record by its stamp) and HUMAN-H7's three instances. Then T98's: the round's list, STOP-PAID's
//   file, the release's authorization, the credentials by presence, and the reservation against the
//   gate's released share. Every admission, with the record it was admitted over, and every refusal
//   is recorded in the job journal.
// - **`runLegJob`** runs an admission through `runJob`: one model request at a time, and no run
//   started past the job's 150 minutes on the injected clock, or after the leg's injected stop.
// Every code is one of `JOB_REFUSALS` (ruling 1 for T100, point 3).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import {
  type JobAdmission,
  type JobPlan,
  type JobRecord,
  type LiveGate,
  ROUND_ONE_JOBS,
  admitJob,
  runJob,
} from "@heniochos/testkit";
import type { LegEvent, LegJournal } from "./job-journal.js";
import type { CaseManifest, Owner } from "./manifest.js";
import { type Preregistration, RECORD, checkPreregistration } from "./preregistration.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const usd = (text: string): contracts.Money => {
  const [whole = "0", fraction = ""] = text.split(".");
  return {
    currency: "USD",
    amount: { coefficient: String(BigInt(whole + fraction)), scale: fraction.length },
  };
};
const G0: LiveGate = "GATE-LIVE-0";

/** L7's limits and spec §3.8's money for every leg job. */
export const LEG_LIMITS = Object.freeze({
  /** L7 §6.2: at most two live paid jobs, one model request at a time per job, 150-minute jobs. */
  liveJobs: 2,
  modelRequests: 1,
  minutes: 150,
  /** The round's reservation bound, and GATE-LIVE-0's share, released first: 90 runs at USD 0.30. */
  cap: usd("162"),
  share: Object.freeze({ "GATE-LIVE-0": usd("27.00") }),
  /** Each run's ceiling (REQ-ARCH-1208): a full coding run, and LV-06's long case, weighted ×3. */
  ceiling: Object.freeze({ full: usd("0.30"), long: usd("0.90") }),
  /** The re-run allowance, in runs, at GATE-LIVE-0 only: the RERUN line's spine legs (X4 `round1-spend.csv`), and X4r1's one re-run of CELL-02c and CELL-10b. */
  reruns: Object.freeze({
    "LV-01": 9,
    "LV-02": 20,
    "LV-03": 5,
    "LV-05": 20,
    "LV-10": 30,
    "CELL-02c": 3,
    "CELL-10b": 3,
  } as Readonly<Record<string, number>>),
});
/** X4r1's added cells, each with its leg and gates (`gate-scope-summary.txt`, read by script). */
const ADDED = readFileSync(join(ROOT, "docs/design/X4r1_artifacts/gate-scope-summary.txt"), "utf8")
  .split("\n")
  .flatMap((line) => {
    const m = /^ {2}(CELL-\d\d[a-z]) (LV-\d\d) \d+ runs \((GATE-LIVE-1|spine: both gates)/u.exec(
      line,
    );
    return m ? [{ cell: m[1], leg: m[2], atG0: m[3] !== "GATE-LIVE-1" }] : [];
  });
/** The unit a run is metered in: USD 0.001 per million is one nano-USD. */
const UNIT = { inputPerMTok: usd("0.001"), outputPerMTok: usd("0") };

export interface LegJobInput {
  readonly leg: string;
  readonly gate: LiveGate;
  /** The cell the job runs: the leg's own (its id) or an X4r1 cell of the leg. */
  readonly cell: string;
  /** The job's coding runs (a model-free job's steps), each one trial. */
  readonly runs: number;
  /** A full coding run, or LV-06's long case. */
  readonly kind?: "full" | "long";
  /** A manual re-run, drawn from the cell's allowance (spec §3.8). */
  readonly rerun?: boolean;
  /** The planned minutes, at most L7's 150. */
  readonly minutes: number;
  /** The host the job runs against, and whether the job is a performance probe there. */
  readonly target: string;
  readonly probe?: boolean;
  readonly authorization?: string;
  readonly credentials: readonly string[];
  readonly routeCredential?: string;
  readonly childEnvNames: readonly string[];
}
export interface LegPlan extends LegJobInput {
  readonly job: JobPlan;
  /** Each run's ceiling, and what the job reserves; null for a model-free job. */
  readonly ceiling: contracts.Money | null;
  readonly reserved: contracts.Money | null;
}
export interface LegAdmission {
  readonly plan: LegPlan;
  readonly admission: JobAdmission;
}
export interface LegAdmissionDeps {
  readonly journal: LegJournal;
  /** Whether a credential is present, by name, in the job's own environment object. */
  readonly present: (name: string) => boolean;
  /** The STOP-PAID file, at the path the leg ticket names. */
  readonly stopPaid: string;
  /** HUMAN-H2's readout and the LEDGER whose GATE DECISIONS record it. */
  readonly h2: { readonly readout: string; readonly ledger: string };
  /** What a GATE-LIVE-0 job's pre-registration is checked over, and the records read (`preregistrationRecords` by default). */
  readonly preregistration: {
    readonly manifest: CaseManifest;
    readonly identity: Owner;
    readonly records?: readonly string[];
  };
}
/** One run of a leg job: its ceiling for the run's budget guard, and the job's one model request at a time. */
export interface LegRun {
  readonly run: number;
  readonly ceiling: contracts.Money | null;
  request<T>(call: () => Promise<T>): Promise<T | contracts.Refusal>;
}
export interface LegRunDeps {
  readonly journal: LegJournal;
  readonly stopPaid: string;
  /** Milliseconds, injected: the 150 minutes run on it. */
  readonly clock: () => number;
  /** One run; its list-price cost, as the run's meter reports it. Left out or a throw, the cost is unknown and the job is held. */
  readonly step: (at: LegRun) => Promise<{ readonly cost?: contracts.Money }>;
  /** A hard stop the leg injects (T101's `stop()`; ADR-409): once it answers, no run starts and the job ends stopped with it. */
  readonly stopped?: () => contracts.Refusal | undefined;
}

const refused = (code: string, reason: string, ...path: string[]) =>
  contracts.refusal(code, reason, path);
const limit = (name: "live-jobs" | "model-requests" | "same-target-probe" | "duration") =>
  refused("budget_exhausted", `L7's ${name} limit refuses it`, "limits", name);
const human7 = (instance: "new-cell" | "rerun" | "cap", reason: string) =>
  refused("budget_insufficient", `${reason}: HUMAN-H7, for the operator`, "HUMAN-H7", instance);
const sum = (ms: readonly contracts.Money[]) => ms.reduce(contracts.addMoney, usd("0"));
const times = (m: contracts.Money, n: number) => sum(Array.from({ length: n }, () => m));
/** `m` in nano-USD, or null with a finer digit or past a safe integer. */
function nanoOf(m: contracts.Money): number | null {
  const [c, s] = [BigInt(m.amount.coefficient), m.amount.scale];
  const n = s <= 9 ? c * 10n ** BigInt(9 - s) : c / 10n ** BigInt(s - 9);
  const isExact = s <= 9 || n * 10n ** BigInt(s - 9) === c;
  return isExact && n >= 0n && n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : null;
}

/** The leg's `JobPlan` and reservation, or an `invalid_params` refusal of the input. */
export function planLegJob(input: LegJobInput): LegPlan | contracts.Refusal {
  const bad = (field: string) => refused("invalid_params", `the leg job's ${field}`, "plan", field);
  const isCount = (n: unknown) => Number.isSafeInteger(n) && (n as number) > 0;
  if (![input.leg, input.cell, input.target].every((s) => typeof s === "string" && s !== "")) {
    return bad("leg");
  }
  if (!isCount(input.runs) || !isCount(input.minutes)) {
    return bad("runs");
  }
  if (input.kind === "long" && input.leg !== "LV-06") {
    return bad("kind");
  }
  const paid = ROUND_ONE_JOBS.jobs.find((j) => j.id === input.leg)?.paid !== false;
  const ceiling = paid ? LEG_LIMITS.ceiling[input.kind ?? "full"] : null;
  const units = ceiling && (nanoOf(ceiling) as number);
  const job: JobPlan = {
    id: input.leg,
    gate: input.gate,
    ...(input.authorization === undefined ? {} : { authorization: input.authorization }),
    credentials: input.credentials,
    ...(input.routeCredential === undefined ? {} : { routeCredential: input.routeCredential }),
    trials: input.runs,
    callsPerTrial: 1,
    callBounds: { inputTokens: units ?? 0, outputTokens: 0 },
    ...(ceiling && {
      price: UNIT,
      limits: { call: ceiling, trial: ceiling, job: times(ceiling, input.runs) },
    }),
    childEnvNames: input.childEnvNames,
  };
  return { ...input, job, ceiling, reserved: ceiling && times(ceiling, input.runs) };
}

/** The records a GATE-LIVE-0 job reads by default: T100b's, and each later dated one beside it. */
export function preregistrationRecords(): string[] {
  const later = readdirSync(join(ROOT, "docs/build/reports")).filter((f) =>
    /^T100b-g0-preregistration-.+\.json$/u.test(f),
  );
  return [RECORD, ...later.map((f) => `docs/build/reports/${f}`)].map((f) => join(ROOT, f));
}
/** The accepted record with the latest stamp; else the latest one's refusal, or none committed. */
function latestRecord(
  o: LegAdmissionDeps["preregistration"],
): contracts.Result<Preregistration, contracts.Refusal> {
  const read = (o.records ?? preregistrationRecords()).flatMap((path) => {
    try {
      return [JSON.parse(readFileSync(path, "utf8")) as Preregistration];
    } catch {
      return [];
    }
  });
  const checked = read
    .sort((a, b) => String(b?.stamp).localeCompare(String(a?.stamp)))
    .map((r) => checkPreregistration(r, o));
  const none = refused("not_admitted", "no committed pre-registration", "pre-registration");
  return checked.find((c) => c.ok) ?? checked[0] ?? contracts.err(none);
}
/** Whether HUMAN-H2 is recorded: its readout signed with the operator's words, and a GATE DECISIONS row of HUMAN-H2's carrying them verbatim. */
function h2Recorded(h2: LegAdmissionDeps["h2"]): boolean {
  const text = (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : "");
  const readout = text(h2.readout);
  const words = /^Operator decision \(verbatim[^)]*\): ("[^"\n]+")$/mu.exec(readout)?.[1];
  const decisions = text(h2.ledger).split("\n## GATE DECISIONS\n")[1]?.split("\n## ")[0] ?? "";
  const rows = decisions.split("\n").filter((l) => l.split("|")[2]?.trim() === "HUMAN-H2");
  return /^Status: SIGNED\b/mu.test(readout) && rows.some((r) => words && r.includes(words));
}

/** The leg's own refusal of `plan`, or null: L7's limits, HUMAN-H2, the pre-registration, HUMAN-H7. */
function legChecks(
  plan: LegPlan,
  deps: LegAdmissionDeps,
  record: contracts.Result<Preregistration, contracts.Refusal> | null,
): contracts.Refusal | null {
  const ended = new Set(deps.journal.events.flatMap((e) => (e.kind === "ended" ? [e.ref] : [])));
  const live = deps.journal.events.flatMap((e) =>
    e.kind === "admitted" && !ended.has(e.ref) ? [e] : [],
  );
  const busy = live.filter((e) => e.reserved !== null);
  const paid = plan.reserved !== null;
  if (plan.minutes > LEG_LIMITS.minutes) {
    return limit("duration");
  }
  if (paid && busy.length >= LEG_LIMITS.liveJobs) {
    return limit("live-jobs");
  }
  const beside = (e: (typeof live)[number]) => (paid && e.probe) || (plan.probe && e.reserved);
  if (live.some((e) => e.target === plan.target && beside(e))) {
    return limit("same-target-probe");
  }
  if (paid && !h2Recorded(deps.h2)) {
    return refused("unauthorized", "HUMAN-H2's provider spend limit is not recorded", "HUMAN-H2");
  }
  if (record?.ok === false) {
    return record.error;
  }
  return paid ? human7Checks(plan, deps.journal) : null;
}
/** HUMAN-H7's three instances for a paid plan: an unfunded cell, a re-run past the allowance, the cap. */
function human7Checks(plan: LegPlan, journal: LegJournal): contracts.Refusal | null {
  const isAdded = ADDED.some(
    (a) => a.cell === plan.cell && a.leg === plan.leg && (a.atG0 || plan.gate !== G0),
  );
  if (plan.cell !== plan.leg && !isAdded) {
    return human7("new-cell", `${plan.cell} is not one of ${plan.leg}'s funded cells`);
  }
  const drawn = journal.events.reduce(
    (n, e) =>
      e.kind === "admitted" && e.rerun && e.cell === plan.cell && e.gate === plan.gate
        ? n + e.runs
        : n,
    0,
  );
  const allowance = plan.gate === G0 ? (LEG_LIMITS.reruns[plan.cell] ?? 0) : 0;
  if (plan.rerun && drawn + plan.runs > allowance) {
    return human7("rerun", `the re-run passes ${plan.cell}'s allowance, failed attempts counted`);
  }
  const { releases } = journal.book.journal();
  const own = releases.find((r) => r.gate === plan.gate);
  const left = journal.book.remaining(plan.gate);
  const others = releases.filter((r) => r !== own).map((r) => r.amount);
  const claimed = own && left ? [contracts.subtractMoney(own.amount, left)] : [];
  const total = sum([...others, ...claimed, plan.reserved as contracts.Money]);
  return contracts.compareMoney(total, LEG_LIMITS.cap) === "greater"
    ? human7("cap", "the releases and reservations would pass the USD 162 cap")
    : null;
}

/** Admits `plan` as a leg job and records the admission or the refusal in the journal. */
export function admitLegJob(
  plan: LegPlan,
  deps: LegAdmissionDeps,
): LegAdmission | contracts.Refusal {
  const isListed = ROUND_ONE_JOBS.jobs.some(
    (j) => j.id === plan.leg && j.gates.includes(plan.gate),
  );
  const record = isListed && plan.gate === G0 ? latestRecord(deps.preregistration) : null;
  const own = isListed ? legChecks(plan, deps, record) : null;
  const stopPaid = () => existsSync(deps.stopPaid);
  const admission = own ?? admitJob(plan.job, { ...deps, book: deps.journal.book, stopPaid });
  const { leg, gate, cell } = plan;
  if ("kind" in admission) {
    deps.journal.record({ kind: "refused", leg, gate, cell, refusal: admission });
    return admission;
  }
  // A model-free job has no entry in the book, so the journal numbers its attempts (ADR-396).
  const attempt = deps.journal.events.filter((e) => e.kind === "admitted" && e.leg === leg);
  const ref = admission.paid ? admission.ref : `${leg}/${attempt.length + 1}`;
  const event: LegEvent = {
    kind: "admitted",
    ref,
    leg,
    gate,
    cell,
    runs: plan.runs,
    rerun: plan.rerun === true,
    target: plan.target,
    probe: plan.probe === true,
    credentials: admission.credentials,
    reserved: admission.reserved,
    preregistration: record?.ok ? { stamp: record.value.stamp, cases: record.value.cases } : null,
  };
  deps.journal.record(event);
  return { plan, admission: { ...admission, ref } };
}

/** Runs an admitted leg job, records its end in the journal, and returns its record. */
export async function runLegJob(admitted: LegAdmission, deps: LegRunDeps): Promise<JobRecord> {
  const start = deps.clock();
  let stop: contracts.Refusal | undefined;
  let requests = 0;
  let runs = 0;
  const request = async <T>(call: () => Promise<T>): Promise<T | contracts.Refusal> => {
    if (requests >= LEG_LIMITS.modelRequests) {
      stop ??= limit("model-requests");
      return limit("model-requests");
    }
    requests += 1;
    try {
      return await call();
    } finally {
      requests -= 1;
    }
  };
  const step = async ({ trial }: { readonly trial: number }) => {
    if (deps.clock() - start > LEG_LIMITS.minutes * 60_000) {
      stop ??= limit("duration");
    }
    stop ??= deps.stopped?.();
    if (stop) {
      return { inputTokens: 0, outputTokens: 0 };
    }
    runs += 1;
    const { cost } = await deps.step({ run: trial, ceiling: admitted.plan.ceiling, request });
    const units = cost === undefined ? null : nanoOf(cost);
    return units === null ? {} : { inputTokens: units, outputTokens: 0 };
  };
  const stopPaid = () => existsSync(deps.stopPaid);
  const ran = await runJob(admitted.admission, { book: deps.journal.book, stopPaid, step });
  stop ??= deps.stopped?.();
  const record: JobRecord = {
    ...ran,
    steps: runs,
    ...(stop && ran.outcome === "completed" ? { outcome: "stopped", reason: stop } : {}),
  };
  const { ref, outcome, spent, reason } = record;
  deps.journal.record({ kind: "ended", ref, outcome, spent, ...(reason && { reason }) });
  return record;
}
