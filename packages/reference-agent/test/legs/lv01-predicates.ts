// T101f's per-row predicate table for LV-01 at GATE-LIVE-0 (ADR-414; ruling 2 for T101, point 5; ruling 3,
// points 2 and 3). `live-legs.csv` line 2's general pass is necessary on every cell and never sufficient,
// since Appendix A names only each row's leg and gate, so a row passes only on an explicit predicate:
// - **The table** (`LV01_PREDICATES`), derived over T101b's `lv01Rows`, never hand-copied: each row's
//   statement line in §9, its source, what it reads and what meets it. A condition's, seed's or binding's
//   row reads on the cells T101a to T101d give it. A `table` row reads on its kind-V row's check
//   (`CHECKS`): the row's how-to-verify, read from DEFERRALS, split into clauses, each naming the rows
//   whose statement it bears on. A clause the G0 runs do not elicit leaves its rows `not-run`, naming it,
//   never passed (spec :930, :939). The non-spine rows a cited kind-V row names share its check; every
//   other row reads `not-run`, re-checked by T121 at GATE-LIVE-1. REQ-ARCH-910 reads `not-run` (P2).
// - **`predicateCells`:** a cell for each scorable row on every subject run that elicits its clauses,
//   passed only when the run's general pass and every clause bearing on the row hold over its records. A
//   run that fails its general pass fails every row's cell, so the row holds.
// - **The composed rows only HOST conditions serve** (ruling 3, point 2): with no `table` entry, each
//   goes on one not-run cell, so it never passes on its HOST cell alone.
// - **`perJobNft`** (REQ-ARCH-910's per-job reading, D-T99-2; ruling 2 for T101, P2): a new composition over
//   the job's store, its start to ready on T20's injected clock and its new custody sidecar's resident set
//   (the sidecar's own process). `perJobReport` replaces T99b's NFT-3 and NFT-4 lines on this host: NFT-3's
//   cold start and NFT-4's kernel lines are not measured as defined in a gate job, so each is written
//   not-run through `judgeNft` and never judged, and `latestMeasured` keeps T99b's lines; custody's line is
//   in T99's line form, its verdict as `nft4Verdict` gives it (ADR-390 decision 5; worker ruling 1 for
//   T101f). The report states that no public performance claim follows, and a miss is held. No LV-01 cell
//   lists REQ-ARCH-910: an `nft-` cell would pass it on T99b's met line (`claim-report.ts:157`).
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  context,
  contracts,
  contractsModel,
  evals,
  type ledger,
  type ledgerSqlite,
  sandboxMacos,
  tools,
} from "@heniochos/sdk";
import {
  type NftLine,
  type NftReport,
  TIMING_MIN_SAMPLES,
  type TimingClock,
  type TimingHost,
  checkNftReport,
  judgeNft,
  nftReport,
  timingHost,
} from "@heniochos/testkit";
import { REWARD_FILES } from "./cases/case-set.js";
import { CATALOGUE } from "./driver.js";
import { RUN_ENDS } from "./dry-run.js";
import { type Lv01Result, eventsOf } from "./lv01.js";
import { type JobChecks, storeRecords } from "./lv01-checks.js";
import { NOT_AT_G0 } from "./lv01-conditions.js";
import { type Lv01Row, lv01Rows } from "./lv01-rows.js";
import { REPORTS } from "./nft-read.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const read = (path: string) => readFileSync(`${ROOT}${path}`, "utf8");
const SPEC = "docs/2_canonical_spec.md";
const PART_ROW = /^\| <a id="req-[^"]+"><\/a>(REQ-[A-Z]+-[0-9]+) \|/u;
const T121 = "re-checked by T121 at GATE-LIVE-1 (all cases)";
type Records = readonly contracts.EventEnvelope[];
type Body = Readonly<Record<string, unknown>>;
const of = (rs: Records, kind: string) => rs.filter((x) => x.kind === kind);
const body = <T = Body>(x: contracts.EventEnvelope | undefined) => (x?.payload ?? {}) as T;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** One subject run as `lv01Report` hands it over: its records, its trial, its job and the job's checks. */
export interface PredicateRun {
  readonly subject: Records;
  readonly trial: evals.LocalTrial;
  readonly job: Lv01Result;
  readonly checks: JobChecks;
}
/** What a clause reads: the run, its scoring run's records, every run record of the store, and the store. */
export interface Ctx extends PredicateRun {
  readonly scoring: Records;
  readonly store: Records;
  readonly reader: (ref: unknown) => Promise<Uint8Array | undefined>;
  /** The store's facts: the run's SQLite row and chain, the connection's settings and the store's scope. */
  readonly facts: {
    readonly row?: ledgerSqlite.SqliteRunMetadata | undefined;
    readonly settings?: ledgerSqlite.SqliteSettings;
    readonly chain?: ledger.ChainReport;
    readonly scope?: unknown;
  };
}
/** True, false, or undefined where the run does not elicit it (no cell on that run). */
type Test = (c: Ctx) => boolean | undefined | Promise<boolean | undefined>;
/** One clause of a kind-V row's how-to-verify: the rows it bears on, and its test or why G0 cannot elicit it. */
export interface Clause {
  readonly rows: readonly string[];
  readonly test?: Test;
  readonly unelicited?: string;
}
/** One kind-V row's check: the records it reads and its clauses. */
export interface Check {
  readonly deferrals: readonly string[];
  readonly reads: string;
  readonly clauses: readonly Clause[];
}

/** The subject's terminal, which its scoring run's header causes. */
const terminal = (c: Ctx) => c.trial.attempts.at(-1)?.terminal;
const causedByTerminal = (c: Ctx) => {
  const end = terminal(c);
  const head = c.scoring.slice(0, 1 + c.scoring.findIndex((x) => x.kind === "ledger.run.started"));
  return (
    head.length > 0 &&
    RUN_ENDS.includes(c.subject.at(-1)?.kind ?? "") &&
    head.every((x) => x.causes.some((r) => r.seq === end?.seq && r.hash === end.hash))
  );
};
const runOf = (x: contracts.EventEnvelope) => (x.stream as { ref: { run?: string } }).ref.run;
/** D-T91-1's scoring run: caused and correlated, its verifier decided and settled, then its one score. */
function scoringRun(c: Ctx) {
  const at = (k: string) => c.scoring.findIndex((x) => x.kind === k);
  const order = [
    "evals.verifier.started",
    "authority.decision.recorded",
    "effects.effect.settled",
    "evals.score.recorded",
  ].map(at);
  const scorers = new Set(
    of(c.store, "ledger.run.created")
      .filter((x) => body(x).correlate !== undefined)
      .map(runOf),
  );
  const [score] = of(c.scoring, "evals.score.recorded");
  const target = body<{ target?: { seq?: number; hash?: string } }>(score).target;
  return (
    causedByTerminal(c) &&
    body<{ correlate?: { trial?: string } }>(c.scoring[0]).correlate?.trial ===
      c.trial.identity.trial &&
    order.every((i, n) => i > (order[n - 1] ?? 0)) &&
    of(c.scoring, "evals.score.recorded").length === 1 &&
    target?.seq === terminal(c)?.seq &&
    of(c.store, "evals.score.recorded").every((x) => scorers.has(runOf(x)))
  );
}
type Started = {
  mode?: string;
  network?: string;
  placement?: string;
  artifacts?: unknown;
  verifier?: { instrument?: string };
};
type Grants = {
  grantSetDigest?: string;
  admissionOutcomes?: { request?: { scope?: { commands?: string[][][] } } }[];
};
/** D-T91-1's verifier: its own placement and authority, the declared artifacts only, the stale clear first. */
const verifierApart = (c: Ctx) => {
  const v = body<Started>(of(c.scoring, "evals.verifier.started")[0]);
  const placements = of(c.subject, "sandbox.session.created").map((x) => body(x).placement);
  const grants = (rs: Records) => body<Grants>(of(rs, "authority.grants.bound")[0]).grantSetDigest;
  return (
    v.mode === "separate" &&
    v.network === "none" &&
    !placements.includes(v.placement) &&
    typeof v.verifier?.instrument === "string" &&
    grants(c.scoring) !== grants(c.subject) &&
    same(v.artifacts, c.trial.scoring.verifier.staged)
  );
};
const staleClearFirst = (c: Ctx) => {
  const g = body<Grants>(of(c.scoring, "authority.grants.bound")[0]);
  const first = g.admissionOutcomes?.[0]?.request?.scope?.commands?.[0]?.flat();
  return same(first, ["/bin/rm", "-f", "--", REWARD_FILES.json, REWARD_FILES.txt]);
};
/** D-T92-1: the trial's identity, its aggregate from the score records, and the identity closure. */
const trialIdentity = (c: Ctx) => {
  const { identity } = c.trial;
  const k = c.job.job.runs;
  return (
    causedByTerminal(c) &&
    identity.case === c.job.job.case &&
    identity.replicate >= 1 &&
    identity.replicate <= k &&
    [identity.experiment, identity.cell, identity.trial].every((s) => s.length > 0)
  );
};
const aggregated = (c: Ctx) => {
  const report = c.job.report?.ok ? c.job.report.value : undefined;
  const records = (report?.trials ?? []).map((t) => t.scoring.record);
  const count = (k: string) => records.filter((r) => r.outcome.kind === k).length;
  const [agg] = report?.aggregate ?? [];
  const reasons = records
    .filter((r) => r.outcome.kind === "not-scorable")
    .every((r) => typeof r.notScorable?.value === "string");
  return (
    reasons &&
    agg?.scored === count("scored") &&
    agg.notScorable === count("not-scorable") &&
    records.length === c.job.job.runs
  );
};
const closed = (c: Ctx) => {
  const report = c.job.report?.ok ? c.job.report.value : undefined;
  const closure = report && evals.checkIdentityClosure(report.closure);
  const end = terminal(c);
  const entry = closure?.ok
    ? closure.value.trials.find((t) => t.trial === c.trial.identity.trial)
    : undefined;
  return entry?.scoring.length === 1 && entry.scoring[0]?.causedBy.seq === end?.seq;
};
/** D-T26-1: the plan bound at seq 2 before the first model call, its artifact read back by its digest. */
const planBound = async (c: Ctx) => {
  type Bound = { binding?: { planDigest?: string; plan?: { digest?: string } } };
  const at = (k: string) => c.subject.findIndex((x) => x.kind === k);
  const { binding } = body<Bound>(c.subject[at("compose.plan.bound")]);
  const plan = binding?.plan && (await c.reader(binding.plan));
  return (
    c.subject[at("compose.plan.bound")]?.seq === 2 &&
    at("model.call.requested") > at("compose.plan.bound") &&
    binding?.planDigest === binding?.plan?.digest &&
    plan !== undefined
  );
};
/** D-T26-1: compose's lifecycle in the run, and each component's events produced under a placed instance. */
const composeLifecycle = (c: Ctx) => {
  const placed = of(c.subject, "compose.component.placed").map((x) => body(x).instance);
  return (
    of(c.subject, "compose.plan.resolved").length === 1 &&
    placed.length > 0 &&
    c.subject.every(
      (x) => x.producer.instance === undefined || placed.includes(x.producer.instance),
    )
  );
};
/** K3's C0 built-in set (REQ-KRN-427). */
const BUILTINS = ["read", "write", "edit", "glob", "grep", "shell", "submit"];
const toolOf = (x: contracts.EventEnvelope) => body<{ tool?: { id?: string } }>(x).tool?.id ?? "";
const builtins = (c: Ctx) =>
  of(c.subject, "effects.effect.intended").filter((x) => BUILTINS.includes(toolOf(x)));
/** D-T69-1: every built-in decided and settled mediated, through the run's sandbox at full enforcement. */
const throughExecHandle = (c: Ctx) => {
  const calls = builtins(c);
  if (calls.length === 0) {
    return undefined;
  }
  type Surface = { tools?: { tool: string }[] };
  const surface = body<Surface>(of(c.subject, "tools.surface.recorded")[0]).tools ?? [];
  const ids = calls.map((x) => body(x).correlationId);
  const settled = of(c.subject, "effects.effect.settled").filter((x) =>
    ids.includes(body(x).correlationId),
  );
  const decided = of(c.subject, "authority.decision.recorded").map(
    (x) => `e${String(body(x).effect)}`,
  );
  return (
    surface.length > 0 &&
    surface.every((t) => BUILTINS.includes(t.tool)) &&
    settled.length === calls.length &&
    settled.every((x) => body(x).mediation === "mediated") &&
    ids.every((id) => decided.includes(String(id))) &&
    of(c.subject, "sandbox.session.created").every((x) => body(x).enforcement === "full")
  );
};
/** D-T69-1: each `shell` call classed as its parser gives it, decided at that class, with a hard timeout. */
const shellClassed = async (c: Ctx) => {
  const shells = builtins(c).filter((x) => toolOf(x) === "shell");
  if (shells.length === 0) {
    return undefined;
  }
  const decided = new Map(
    of(c.subject, "authority.decision.recorded").map((x) => [
      `e${String(body(x).effect)}`,
      body(x).effectClass,
    ]),
  );
  for (const x of shells) {
    type Intended = { args?: unknown; correlationId?: string; delivery?: { class?: string } };
    const p = body<Intended>(x);
    const args = await c.reader(p.args);
    const parsed = args && (JSON.parse(new TextDecoder().decode(args)) as contracts.JsonObject);
    const cls = parsed && tools.classifyShell(parsed);
    const timed = Number(body(x).timeoutMs) > 0;
    if (!timed || cls !== p.delivery?.class || decided.get(String(p.correlationId)) !== cls) {
      return false;
    }
  }
  return true;
};

/** D-T66-1 and D-T33-1: each model request, of its assembly-bearing schema, rebuilt from the ledger alone. */
const readsBack = async (c: Ctx) => {
  const reader = {
    content: async (ref: unknown) => {
      const bytes = await c.reader(ref);
      return bytes ? { state: "ok", bytes } : { state: "missing" };
    },
  } as never;
  const calls = of(c.subject, "model.call.requested");
  for (const x of calls) {
    const got = await context.readRequest(reader, x);
    if (!got.ok || !context.requestParts(got.value.chunks, got.value.allowedTools).ok) {
      return false;
    }
  }
  return calls.length > 0;
};
const idOf = (x: contracts.EventEnvelope) => String(body(x).correlationId);
const decisions = (c: Ctx) =>
  new Map(
    of(c.subject, "authority.decision.recorded").map((x) => [
      `e${String(body(x).effect)}`,
      body<{ verdict?: string; grantIds?: string[]; effectClass?: string }>(x),
    ]),
  );
/** D-T87-1: the validator's effects in their own placement, under their own grants, one dispatch each. */
const validatorApart = (c: Ctx) => {
  const runs = of(c.subject, "effects.effect.intended").filter(
    (x) => toolOf(x) === "verify.test-command",
  );
  if (runs.length === 0) {
    return undefined;
  }
  const d = decisions(c);
  const theirs = builtins(c).flatMap((x) => d.get(idOf(x))?.grantIds ?? []);
  const sent = of(c.subject, "effects.effect.dispatched").map((x) => idOf(x).split(".")[0]);
  const lost = c.subject.findIndex(
    (x) => body<{ outcome?: { kind?: string } }>(x).outcome?.kind === "unknown",
  );
  const sessions = of(c.subject, "sandbox.session.created").map((x) => body(x).placement);
  return (
    new Set(sessions).size > 1 &&
    (lost < 0 || !c.subject.slice(lost).some((x) => x.kind === "effects.effect.dispatched")) &&
    runs.every((x) => {
      const mine = d.get(idOf(x));
      const shared = (mine?.grantIds ?? []).some((g) => theirs.includes(g));
      return (
        mine?.verdict === "permit" && !shared && sent.filter((s) => s === idOf(x)).length === 1
      );
    })
  );
};
type Verdict = { status?: string; code?: string; record?: Body & { outcome?: string } };
const verdicts = (c: Ctx) =>
  of(c.subject, "verify.requirement.verdict").map((x) => body<Verdict>(x));
/**
 * D-T87-1: each validator verdict's record is T86's score record: scored on its declared scale with its
 * value, or not-scorable or errored with its reason.
 */
const scoreRecords = (c: Ctx) =>
  verdicts(c).length > 0 &&
  verdicts(c).every(({ record: r }) => {
    const shaped = typeof r?.declaration === "string" && typeof r.scorer === "object";
    const reason = r?.outcome === "not-scorable" ? r.notScorable : r?.error;
    return shaped && (r.outcome === "scored" ? "scale" in r && "value" in r : reason !== undefined);
  });
/** D-T87-1: a verdict short of demonstrated or refuted keeps its own reason, never a behavioural failure. */
const reasonsApart = (c: Ctx) => {
  const open = verdicts(c).filter((v) => !["demonstrated", "refuted"].includes(String(v.status)));
  return open.length === 0
    ? undefined
    : open.every((v) => v.record?.outcome !== "scored" && typeof v.code === "string");
};
/** D-T34-2: each sent call's usage and cost records, read back. */
const records = async (c: Ctx) => {
  const json = async (ref: unknown) => {
    const bytes = await c.reader(ref);
    return bytes ? (JSON.parse(new TextDecoder().decode(bytes)) as Body) : undefined;
  };
  const out: { usage: Body | undefined; cost: Body | undefined }[] = [];
  for (const x of of(c.subject, "model.call.completed")) {
    const p = body<{ usage?: unknown; cost?: unknown }>(x);
    out.push({ usage: await json(p.usage), cost: await json(p.cost) });
  }
  return out;
};
type Value = { state?: string; value?: unknown; evidence?: unknown[]; basis?: string };
const values = (u: Body | undefined) =>
  ["input", "output"].flatMap((side) =>
    Object.values((u?.[side] ?? {}) as Body).filter(
      (v): v is Value => typeof v === "object" && v !== null && "state" in v,
    ),
  );
/** D-T34-2: every usage count typed with its evidence; an absent or suspect one missing or unknown, never 0. */
const typedUsage = async (c: Ctx) => {
  const rs = await records(c);
  return (
    rs.length > 0 &&
    rs.every((r) =>
      values(r.usage).every((v) =>
        v.state === "known"
          ? /^[0-9]+$/u.test(String(v.value)) && (v.evidence?.length ?? 0) > 0
          : ["missing", "unknown"].includes(String(v.state)) && v.value === undefined,
      ),
    )
  );
};
/** D-T34-2: each valuation exact money in one currency. */
const exactMoney = async (c: Ctx) => {
  type Money = { currency?: string; amount?: { coefficient?: string; scale?: number } };
  const rs = await records(c);
  const money = rs.flatMap((r) =>
    ["reported", "estimated", "billing"].flatMap((k) => {
      const v = r.cost?.[k] as Value | undefined;
      return v?.state === "known" ? [v.value as Money] : [];
    }),
  );
  return (
    rs.length > 0 &&
    rs.every((r) => r.cost !== undefined) &&
    new Set(money.map((m) => m.currency)).size <= 1 &&
    money.every(
      (m) =>
        /^-?[0-9]+$/u.test(String(m.amount?.coefficient)) && Number.isSafeInteger(m.amount?.scale),
    )
  );
};
/** D-T34-2: input classes counted once against the raw usage, kept as captured content. */
const countedOnce = async (c: Ctx) => {
  const rs = await records(c);
  return (
    rs.length > 0 &&
    rs.every(({ usage }) => {
      const input = (usage?.input ?? {}) as Record<string, Value>;
      const parts = [input.uncached, input.cacheRead, input.cacheWrite];
      const known = parts.every((v) => v?.state === "known");
      const sum = known ? parts.reduce((a, v) => a + BigInt(v?.value as string), 0n) : 0n;
      const raw = (usage?.rawUsage as { digestDomain?: string } | undefined)?.digestDomain;
      return (
        raw === "keyed-content@1" &&
        (known ? String(sum) === input.total?.value : input.total?.basis !== "derived")
      );
    })
  );
};
/** D-T34-2: one record's provenance read orthogonally, and its charge from its usage alone. */
const orthogonal = async (c: Ctx) => {
  const rs = await records(c);
  return (
    rs.length > 0 &&
    rs.every(({ usage }) => {
      const record = usage as unknown as contractsModel.UsageRecord;
      const p = contractsModel.usageProvenance(record);
      const fields = [p.channel, p.source, p.scope, p.accumulation, p.coverage, p.charge];
      return fields.every((f) => f !== undefined) && contractsModel.usageCharge(record).ok;
    })
  );
};
/** D-T34-2: bounded request parameters, the endpoint and `firstChunkMs`; the response only as content. */
const boundedCalls = (c: Ctx) => {
  type Requested = { params?: Body; endpoint?: { host?: unknown; port?: unknown } };
  type Completed = { timing?: { firstChunkMs?: unknown }; response?: { digestDomain?: string } };
  const asked = of(c.subject, "model.call.requested").map((x) => body<Requested>(x));
  const ended = of(c.subject, "model.call.completed").map((x) => body<Completed>(x));
  return (
    ended.length > 0 &&
    asked.every(
      (p) =>
        typeof p.endpoint?.host === "string" &&
        typeof p.endpoint.port === "number" &&
        Object.values(p.params ?? {}).every((v) => ["number", "boolean"].includes(typeof v)),
    ) &&
    ended.every((p) => {
      const first = p.timing?.firstChunkMs;
      const timed = first === "unknown" || (typeof first === "number" && first >= 0);
      return timed && p.response?.digestDomain === "keyed-content@1";
    })
  );
};
/** D-T24-1: the run's SQLite row read back durable (WAL, FULL, `fullfsync` on macOS), foreign keys on. */
const durableRow = (c: Ctx) => {
  const s = c.facts.row?.settings;
  return (
    (s?.sqliteVersion.length ?? 0) > 0 &&
    s?.journalMode === "wal" &&
    s.synchronous === "FULL" &&
    s.fullfsync === (process.platform === "darwin") &&
    s.durability === "durable" &&
    c.facts.settings?.foreignKeys === true
  );
};
/** D-T24-1: every record of the store qualified by its tenant and current StoreId. */
const scoped = (c: Ctx) =>
  c.facts.settings?.foreignKeys === true &&
  c.store.length > 0 &&
  c.store.every((x) => same((x.stream as { ref: { scope?: unknown } }).ref.scope, c.facts.scope));
/** D-T24-1: the run's chain verified up to its head. */
const chained = (c: Ctx) => {
  const chain = c.facts.chain;
  return chain?.kind === "verified" && chain.head.seq === c.subject.at(-1)?.seq;
};
/** D-T98-1: the job admitted at GATE-LIVE-0, a real model, the macOS sandbox, the durable ledger and one eval. */
const composedWitness = (c: Ctx) => {
  const plan = "code" in c.job.admitted ? undefined : c.job.admitted.plan;
  type Asked = { adapter?: { kind?: string }; endpointClass?: string };
  const real = of(c.subject, "model.call.requested").some((x) => {
    const p = body<Asked>(x);
    return p.adapter?.kind === MODEL_BACKEND && p.endpointClass === "provider";
  });
  const probes = of(c.subject, "sandbox.probe.recorded").map((x) => body(x));
  return (
    plan?.leg === "LV-01" &&
    plan.gate === "GATE-LIVE-0" &&
    real &&
    probes.length > 0 &&
    probes.every((p) => p.backend === sandboxMacos.MACOS_BACKEND_ID && p.enforcement === "full") &&
    c.facts.row?.settings.durability === "durable" &&
    of(c.scoring, "evals.score.recorded").length === 1
  );
};
/** The model route's real backend's adapter kind. */
const MODEL_BACKEND = "@heniochos/model-aisdk#createAiSdkBackend";
const DIGEST = {
  "keyed-content@1": /^hmac-sha256:[0-9a-f]{64}$/u,
  "structural@1": /^sha256:[0-9a-f]{64}$/u,
};
/** D-T33-1 and D-T32-1: every content reference keyed under its scope, every structural one plain `sha256`. */
const keyedRefs = async (c: Ctx) => {
  const refs: { digestDomain?: string; digest?: string; erasureScope?: unknown }[] = [];
  const walk = (v: unknown): void => {
    if (v !== null && typeof v === "object") {
      refs.push(...("digestDomain" in v ? [v as (typeof refs)[number]] : []));
      Object.values(v).forEach(walk);
    }
  };
  c.subject.forEach((x) => walk(x.payload));
  const task = body<{ task?: { digestDomain?: string } }>(c.subject[0]).task;
  const plan = body<{ binding?: { plan?: { digest?: string } } }>(
    of(c.subject, "compose.plan.bound")[0],
  ).binding?.plan;
  const bytes = plan && (await c.reader(plan));
  const parsed = bytes && (JSON.parse(new TextDecoder().decode(bytes)) as never);
  return (
    task?.digestDomain === "keyed-content@1" &&
    refs.every((r) => {
      const form = DIGEST[r.digestDomain as keyof typeof DIGEST] as RegExp | undefined;
      const scoped = r.digestDomain !== "keyed-content@1" || typeof r.erasureScope === "string";
      return form?.test(String(r.digest)) === true && scoped;
    }) &&
    parsed !== undefined &&
    contracts.unwrap(contracts.digest(parsed), "t101f") === plan?.digest
  );
};
/** The job's byte scan and checker clean: no plaintext captured content, secret or canary in the store. */
const scanClean = (c: Ctx) => {
  const { scan, violations } = c.checks;
  return [scan.found, scan.missed, scan.vacuous, violations].every((x) => x.length === 0);
};
/** D-T55-1: each effect decision records the run's integrity facts; each tool result carries its label. */
const integrityFacts = (c: Ctx) => {
  type Decided = {
    subject?: string;
    integrity?: { untrustedSinceTrustedInput?: unknown; labels?: Body };
  };
  const effects = of(c.subject, "authority.decision.recorded")
    .map((x) => body<Decided>(x))
    .filter((p) => p.subject === "effect");
  const ids = builtins(c).map(idOf);
  type Settled = { outcome?: { kind?: string; result?: { label?: { digestDomain?: string } } } };
  const results = of(c.subject, "effects.effect.settled")
    .filter((x) => ids.includes(idOf(x)))
    .map((x) => body<Settled>(x).outcome)
    .filter((o) => o?.kind === "ok");
  return (
    effects.length > 0 &&
    effects.every(
      (p) =>
        typeof p.integrity?.untrustedSinceTrustedInput === "boolean" &&
        ["endorsed", "untrusted", "unknown"].every(
          (k) => typeof p.integrity?.labels?.[k] === "number",
        ),
    ) &&
    results.every((o) => o?.result?.label?.digestDomain === "keyed-content@1")
  );
};

/** The profile and its override read apart (T101's plan-digest fact): `default@1`, at the job's ceiling. */
const profileApart = (c: Ctx) => {
  type Head = { effectiveEnvelope?: { profile?: string; budget?: { cost_usd?: unknown } } };
  const env = body<Head>(c.subject[0]).effectiveEnvelope;
  const bound = body<{ binding?: Body }>(of(c.subject, "compose.plan.bound")[0]).binding;
  const ceiling = "code" in c.job.admitted ? undefined : c.job.admitted.plan.ceiling;
  return (
    env?.profile === "default@1" &&
    same(env.budget?.cost_usd, ceiling?.amount) &&
    bound?.identified === true &&
    typeof bound.definitionDigest === "string"
  );
};
const check = (deferrals: string, reads: string, ...clauses: Clause[]): Check => ({
  deferrals: deferrals.split(" "),
  reads,
  clauses,
});
const holds = (rows: string, test: Test): Clause => ({ rows: rows.split(" "), test });
const bar = (rows: string, unelicited: string): Clause => ({ rows: rows.split(" "), unelicited });
const RESUME = "a resume or a compaction: no G0 run resumes or compacts";
const UNBUILT = "no fixture run's records reach it, so no check of it is built at this gate";
/** Each kind-V row the spine's `table` rows cite, as its how-to-verify reads, clause by clause. */
export const CHECKS: readonly Check[] = [
  check(
    "D-T93a-1",
    "compose.plan.bound, verify.task.verdict, ledger.run.completed",
    bar(
      "REQ-DX-303",
      "a verified definition missing its required verification refused, and the conversation definition's run completing not-run apart: no G0 run starts another definition",
    ),
  ),
  check(
    "D-T93-1",
    "ledger.run.created, compose.plan.bound, context.compaction.recorded",
    holds("REQ-DX-305", profileApart),
    bar("REQ-DX-305", `the compaction thresholds and the debt records: ${RESUME}`),
    bar("REQ-DX-307", "a spawn request refused spawn_refused: no G0 run asks a spawn"),
  ),
  check(
    "D-T91-1",
    "the scoring run's header, verifier start, decision, settle and score; the subject's sessions and terminal; every run's scores",
    holds("REQ-EVAL-117 REQ-EVAL-532 REQ-ARCH-819 REQ-EVAL-306", scoringRun),
    holds("REQ-EVAL-117 REQ-ARCH-819", verifierApart),
    holds("REQ-EVAL-117", staleClearFirst),
    bar(
      "REQ-EVAL-532",
      "a missing, malformed or timed-out reward recorded not-scorable: HOST-01s is held at G0 and no gate case misses its reward",
    ),
  ),
  check(
    "D-T92-1",
    "the local-task report's trials, aggregate and closure; each scoring run's header",
    holds("REQ-ARCH-1501 REQ-EVAL-501", trialIdentity),
    holds("REQ-ARCH-1501", aggregated),
    holds("REQ-EVAL-501", closed),
    bar("REQ-EVAL-506", "a bundle built from the runs holding no key: no G0 step builds one"),
  ),
  check(
    "D-T26-1",
    "compose.plan.bound and its plan artifact, model.call.requested, compose's lifecycle and each producer",
    holds("REQ-KRN-207", planBound),
    holds("REQ-KRN-232", composeLifecycle),
    bar("REQ-PLAT-408", "the census on the same run, with its mutants: a suite outside the run"),
  ),
  check(
    "D-T69-1",
    "tools.surface.recorded, each built-in's intent (its args read back), decision and settle, the sessions",
    holds("REQ-KRN-427", throughExecHandle),
    holds("REQ-KRN-430", shellClassed),
    bar("REQ-KRN-422", `an output handle resolving and paging after ${RESUME}`),
    bar("REQ-POS-705", `tool output over its threshold stored with a recap: ${UNBUILT}`),
  ),
  check(
    "D-T66-1",
    "model.call.requested, its stored assembly and chunks read back",
    holds("REQ-POS-204", readsBack),
    bar(
      "REQ-KRN-505",
      "K4's cache markers only at the boundaries: the run records the boundaries, not the markers",
    ),
  ),
  check(
    "D-T87-1",
    "the validator's intents, decisions, dispatches and settles, the sessions, verify.requirement.verdict",
    holds("REQ-KRN-618", validatorApart),
    holds("REQ-KRN-608", scoreRecords),
    holds("REQ-KRN-609", reasonsApart),
    bar(
      "REQ-KRN-600",
      "a contract missing its predicate version or oracle refused: no G0 run binds one",
    ),
    bar(
      "REQ-KRN-610",
      "the known-bad patch refuted, the known-good demonstrated: no G0 run stages them",
    ),
  ),
  check(
    "D-T87a-2",
    "verify.task.verdict, ledger.run.completed",
    bar(
      "REQ-KRN-612",
      "an edit after the verdict refused completion_stale: no G0 run edits after it",
    ),
  ),
  check(
    "D-T89-4 D-T89a-3",
    "the oracle controls' committed decisions (checkControl)",
    bar(
      "REQ-KRN-632",
      "the oracle controls (good and bad patches, a moved workspace, a failing submission, a patch that never passes, a protected entry changed, the oracle on the subject's placement): no G0 run stages them (FIX.14)",
    ),
  ),
  check(
    "D-T34-2",
    "model.call.requested and model.call.completed, each call's usage and cost records read back",
    holds("REQ-OBS-300", typedUsage),
    holds("REQ-OBS-301", exactMoney),
    holds("REQ-OBS-302", countedOnce),
    holds("REQ-OBS-303 REQ-OBS-302", orthogonal),
    holds("REQ-OBS-329", boundedCalls),
    bar("REQ-OBS-305", "a zero served spend with its no-new-call proof: no G0 call is served so"),
    bar("REQ-OBS-328", "the approval interval: no unattended G0 run is approved (no channel)"),
  ),
  check(
    "D-T85-1",
    "the composition's start (LiveCoreComposition.start)",
    bar(
      "REQ-PLAT-300 REQ-PLAT-323",
      "a refused profile, a refused limit and a degraded role: no G0 start takes another profile, and no record names the heniochos/deployment@1 profile the start takes",
    ),
  ),
  check(
    "D-T24-1",
    "the run's SQLite row, the connection's settings, the run's chain, every record's scope",
    holds("REQ-PLAT-303 REQ-PLAT-102 REQ-RUN-205", durableRow),
    holds("REQ-PLAT-501", scoped),
    holds("REQ-RUN-230", chained),
    bar("REQ-RUN-245", "memory and SQLite passing one suite: a suite outside the run"),
  ),
  check(
    "D-T98-1",
    "the job's admission, the model adapter, sandbox.probe.recorded, the SQLite row, the score",
    holds("REQ-PLAT-413", composedWitness),
  ),
  check(
    "D-T33-1",
    "every reference in the run's records, the plan artifact and the request read back, the byte scan",
    holds("REQ-RUN-220 REQ-RUN-208 REQ-RUN-224", keyedRefs),
    holds("REQ-RUN-220", scanClean),
    holds("REQ-RUN-218", readsBack),
    bar(
      "REQ-RUN-210 REQ-SCOPE-320",
      "an append with inline content, a secret or a delta refused: no G0 run makes one",
    ),
    bar("REQ-RUN-108", `a payload over its kind's inline cap stored as an artifact: ${UNBUILT}`),
  ),
  check(
    "D-T55-1",
    "authority.decision.recorded, each built-in's settle",
    holds("REQ-SEC-239", integrityFacts),
    bar(
      "REQ-SEC-202",
      "a forged, reused or mismatched authorization refused: no G0 run presents one",
    ),
  ),
  check(
    "D-T32-1",
    "every content reference in the run's records, the byte scan",
    holds("REQ-SEC-708", keyedRefs),
    holds("REQ-SEC-708", scanClean),
  ),
];

/** A row's predicate source. */
export type Source =
  | {
      readonly kind: "condition";
      readonly conditions: readonly string[];
      readonly seeds: readonly string[];
    }
  | { readonly kind: "seed"; readonly seeds: readonly string[] }
  | { readonly kind: "binding"; readonly line: number; readonly leg: string }
  | { readonly kind: "table"; readonly deferrals: readonly string[] }
  | { readonly kind: "not-run" };
/** One row's entry: its statement, its source, the records it reads, what meets it, and why it reads not-run at G0. */
export interface Lv01Predicate {
  readonly row: string;
  readonly spine: boolean;
  readonly statement: string;
  readonly source: Source;
  readonly reads: string;
  readonly observable: string;
  readonly notRun?: string;
}
export const NO_PREDICATE = `no per-row predicate at this gate; ${T121}`;
export const ARCH_910 =
  "NFT-3's cold start and NFT-4's kernel lines are not measured as defined in a gate job, so no LV-01 cell lists it (ruling 2 for T101, point 3, P2; D-T99-2)";

/** The `how to verify` text of each DEFERRALS row, by id. */
export function howToVerify(text = read("docs/tickets/DEFERRALS.md")): ReadonlyMap<string, string> {
  return new Map(
    text.split("\n").flatMap((l) => {
      const [, id = "", , , , how = ""] = l.split(/(?<!\\)\|/u).map((s) => s.trim());
      return /^D-[A-Za-z0-9.]+-[0-9]+$/u.test(id) ? [[id, how] as const] : [];
    }),
  );
}
/**
 * The composed rows only HOST conditions serve at G0, as T101c's `hostRows` leaves them off (the
 * drafter's notes § 8, item 5). HOST-01b's rows are not among them: HOST-01b runs after every run, its
 * cells read with the byte scan in every run (§3.3; the contract's spine table).
 */
export const composedOnly = (rows: readonly Lv01Row[]) => {
  const host = (c: string) =>
    c !== "HOST-01b" && CATALOGUE.find((e) => e.id === c)?.kind === "HOST";
  return rows
    .filter((r) => r.kind === "COMPOSED" && r.conditions.length > 0 && r.conditions.every(host))
    .filter((r) => r.seeds.length === 0 && r.binding === undefined)
    .map((r) => r.row);
};

/** The table over `rows`, its statements from `spec` and its observables from `deferrals`. */
export function lv01Predicates(
  rows: readonly Lv01Row[] = lv01Rows(),
  spec = read(SPEC),
  deferrals = howToVerify(),
  checks: readonly Check[] = CHECKS,
): ReadonlyMap<string, Lv01Predicate> {
  const lines = new Map(
    spec.split("\n").flatMap((l, i) => {
      const id = PART_ROW.exec(l)?.[1];
      return id ? [[id, i + 1] as const] : [];
    }),
  );
  const composed = composedOnly(rows);
  return new Map(
    rows.map((r): [string, Lv01Predicate] => {
      const head = { row: r.row, spine: r.spine, statement: `${SPEC}:${String(lines.get(r.row))}` };
      const check = checks.find((k) => k.clauses.some((c) => c.rows.includes(r.row)));
      if (r.binding) {
        const { line, leg } = r.binding;
        const observable = `its ${leg} cell (leg-amendments-r1.csv:${String(line)}), on no LV-01 cell`;
        const notRun = "until its evidencing leg's cell lands (T101d's LV01_BINDINGS)";
        return [
          r.row,
          {
            ...head,
            source: { kind: "binding", line, leg },
            reads: "its leg's cell",
            observable,
            notRun,
          },
        ];
      }
      if (r.conditions.length + r.seeds.length > 0) {
        const { conditions, seeds } = r;
        const source: Source = conditions.length
          ? { kind: "condition", conditions, seeds }
          : { kind: "seed", seeds };
        // A row each of its conditions' parts off at G0 records (T101a's `NOT_AT_G0`) is on no cell.
        const off = conditions.map((id) =>
          NOT_AT_G0.find((s) => s.condition === id && s.part && s.rows.includes(r.row)),
        );
        const notRun = composed.includes(r.row)
          ? "a composed row only HOST conditions serve, with no composed predicate at this gate: on one not-run cell, it never passes on its HOST cell alone (ruling 3 for T101, point 2)"
          : seeds.length === 0 && off.every((s) => s !== undefined)
            ? off.map((s) => `${s.condition}: ${s.why}`).join("; ")
            : undefined;
        const observable = [...conditions, ...seeds].map((c) => `${c}'s cell`).join(", ");
        return [
          r.row,
          { ...head, source, reads: "its cells' runs", observable, ...(notRun ? { notRun } : {}) },
        ];
      }
      if (check) {
        const why = check.clauses.filter((c) => c.unelicited && c.rows.includes(r.row));
        const observable = check.deferrals.map((d) => `${d}: ${deferrals.get(d) ?? ""}`).join(" ");
        const notRun = why.map((c) => c.unelicited).join("; ");
        const source = { kind: "table" as const, deferrals: check.deferrals };
        return [
          r.row,
          { ...head, source, reads: check.reads, observable, ...(notRun ? { notRun } : {}) },
        ];
      }
      const notRun = r.row === "REQ-ARCH-910" ? ARCH_910 : NO_PREDICATE;
      return [r.row, { ...head, source: { kind: "not-run" }, reads: "", observable: "", notRun }];
    }),
  );
}
export const LV01_PREDICATES: ReadonlyMap<string, Lv01Predicate> = lv01Predicates();

/** What the checks read of `run`: its scoring run's records, every run record of its store, and its content. */
export async function contextOf(run: PredicateRun): Promise<Ctx> {
  const e = run.job.engine;
  const live = e?.composition.store();
  const reader = async (ref: unknown) => {
    const got = live?.ok ? await live.value.ledger.reader.content(ref as never) : undefined;
    return got?.state === "ok" ? got.bytes : undefined;
  };
  const scoring = e ? await eventsOf(e, run.trial.scoring.run) : [];
  const ref = run.trial.attempts.at(-1)?.run;
  const facts =
    live?.ok && ref
      ? {
          row: live.value.store.runMetadata(ref),
          settings: live.value.store.settings(),
          chain: await live.value.ledger.verify({ kind: "run", ref }),
          scope: live.value.scope,
        }
      : {};
  return { ...run, scoring, store: e ? await storeRecords(e) : [], reader, facts };
}
/** One row's cell on one subject run. */
export interface PredicateCell {
  readonly row: string;
  readonly outcome: "passed" | "failed";
}
/**
 * The predicate cells of `run`: for each row a check's clauses bear on, none of them unelicited, a cell
 * when the run elicits every clause bearing on it or contradicts one; passed only when `general` and
 * each clause hold. A run that fails its general pass fails every such row's cell.
 */
export async function predicateCells(
  run: PredicateRun | Ctx,
  general: boolean,
  checks: readonly Check[] = CHECKS,
): Promise<PredicateCell[]> {
  const c = "reader" in run ? run : await contextOf(run);
  const out: PredicateCell[] = [];
  for (const check of checks) {
    const barred = check.clauses.flatMap((k) => (k.unelicited ? k.rows : []));
    const rows = [...new Set(check.clauses.flatMap((k) => k.rows))].filter(
      (r) => !barred.includes(r),
    );
    for (const row of rows) {
      const tests = check.clauses.filter((k) => k.rows.includes(row) && k.test);
      const results = await Promise.all(tests.map(async (k) => k.test?.(c)));
      // A clause the run does not elicit leaves the row off this run, unless another contradicts it.
      if (general && results.some((x) => x === undefined) && !results.includes(false)) {
        continue;
      }
      out.push({ row, outcome: general && results.every((x) => x === true) ? "passed" : "failed" });
    }
  }
  return out;
}

/** The custody sidecars this process has forked, by pid, with each one's resident set in bytes (`/bin/ps`). */
export function sidecars(): ReadonlyMap<number, number> {
  const ps = spawnSync("/bin/ps", ["-A", "-o", "pid=,ppid=,rss=,command="], { encoding: "utf8" });
  return new Map(
    String(ps.stdout)
      .split("\n")
      .flatMap((l) => {
        const [pid, ppid, rss, ...command] = l.trim().split(/\s+/u);
        const ours = Number(ppid) === process.pid && command.join(" ").includes("sidecar.mjs");
        return ours ? [[Number(pid), 1024 * Number(rss)] as const] : [];
      }),
  );
}
/** What the per-job reading takes: T20's clock, the sidecar reader and the samples it keeps. */
export interface NftDeps {
  readonly clock: TimingClock;
  readonly sidecars?: () => ReadonlyMap<number, number>;
  readonly samples?: number;
}
/** One job's reading: its composition's start to ready, and its new custody sidecar's resident sets. */
export interface NftReading {
  readonly readyMs: number;
  readonly custody: readonly number[];
  readonly basis: string;
  readonly host: TimingHost;
}
/** REQ-ARCH-910's per-job reading: `start` a composition over the job's store, then sample its new sidecar on each turn. */
export async function perJobNft(start: () => Promise<unknown>, d: NftDeps): Promise<NftReading> {
  const ps = d.sidecars ?? sidecars;
  const before = ps();
  const at = d.clock.now();
  await start();
  const readyMs = d.clock.now() - at;
  const custody: number[] = [];
  for (let i = 0; i < (d.samples ?? TIMING_MIN_SAMPLES); i += 1) {
    await new Promise<void>((r) => setImmediate(r));
    const fresh = [...ps()].filter(([pid]) => !before.has(pid));
    custody.push(...(fresh.length === 1 ? [fresh[0]?.[1] ?? Number.NaN] : []));
  }
  return { readyMs, custody, basis: d.clock.basis, host: timingHost() };
}
const MIB = 1_048_576;
/** The lines a gate job cannot measure as defined: each written not-run with its reason, never judged. */
const NOT_MEASURED: Readonly<Record<string, readonly [string, string]>> = {
  "cold-start": [
    "not-a-cold-start",
    "a vitest worker's composition start is not NFT-3's cold start of a fresh process; T99b's packed-box lines stand (D-T99-2)",
  ],
  "engine-rss-idle": [
    "kernel-shares-the-test-worker",
    "the job's kernel shares the vitest worker's process with vitest and the harness, where T99b read a fixture's own process on the packed box (test/nft34.test.ts:1-11)",
  ],
  "engine-rss-run": [
    "no-200-step-run-at-g0",
    "no G0 run reaches the 200 steps spec :4872 names, so the line is never judged over a shorter run",
  ],
  "custody-rss": [
    "custody-samples-insufficient",
    "fewer than five samples of one new custody sidecar",
  ],
};
/** `base`'s lines with the job's NFT-3 and NFT-4 lines on this host in place of T99b's. */
export function nftLines(r: NftReading, job: string, base: readonly NftLine[]): NftLine[] {
  const platform = { os: r.host.os, arch: r.host.arch, version: r.host.osVersion };
  const here = `${r.host.os}-${r.host.arch}`;
  const seen = new Set<string>();
  return base.flatMap((l): NftLine[] => {
    const { name } = l.target;
    if (!["NFT-3", "NFT-4"].includes(l.nft) || l.target.platform !== here || seen.has(name)) {
      return seen.has(name) && l.target.platform === here ? [] : [l];
    }
    seen.add(name);
    const cell = `${l.nft.toLowerCase()}.${name}.${here}.lv01-${job}`;
    const at = {
      cell,
      part: "reference-agent",
      target: l.target,
      source: `the ${job} job (T101f)`,
    };
    const n = r.custody.length;
    if (name === "custody-rss" && n >= TIMING_MIN_SAMPLES) {
      const observed = Math.max(...r.custody) / MIB;
      const limit = l.target.limit;
      return [
        {
          ...at,
          nft: l.nft,
          platform,
          samples: n,
          warmups: 0,
          observed,
          verdict: limit !== null && observed <= limit ? "met" : "held",
          qualification: [
            "the job's custody sidecar process at idle once its new composition reads ready: its RSS by /bin/ps on each turn sampled; observed the largest",
            "a record outside judgeNft in T99's line form, its verdict as nft4Verdict gives it (ADR-390 decision 5; worker ruling 1 for T101f)",
          ],
        },
      ];
    }
    const [reason, why] = NOT_MEASURED[l.nft === "NFT-3" ? "cold-start" : name] ?? ["", ""];
    const ready = `quoted, never judged: ${r.readyMs.toFixed(1)} ms from the start to ready (${r.basis})`;
    const qualification = [why, ...(l.nft === "NFT-3" ? [ready] : [])];
    return [judgeNft({ ...at, notRun: "skipped", reason, platform, qualification })];
  });
}
/** The job's dated NFT report over T99b's committed one, or the issues `checkNftReport` finds. */
export function perJobReport(
  r: NftReading,
  job: string,
  observedAt: string,
  base = JSON.parse(readFileSync(join(REPORTS, "T99b-nft-macos.json"), "utf8")) as NftReport,
): contracts.Result<NftReport, readonly contracts.Issue[]> {
  const subject = { leg: "LV-01", job, base: base.evidence.subjectDigest };
  const subjectDigest = contracts.unwrap(contracts.digest(subject), "t101f");
  const head = { observedAt: observedAt as NftReport["observedAt"], subjectDigest };
  return checkNftReport(nftReport(head, nftLines(r, job, base.lines)));
}
/** Writes `report` under `dir`, named by its job and its instant; returns the path. */
export function writeNft(dir: string, job: string, report: NftReport): string {
  const path = join(dir, `LV-01-${job}-nft-${report.observedAt.replace(/:/gu, "")}.json`);
  writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`, { flag: "wx" });
  return path;
}
