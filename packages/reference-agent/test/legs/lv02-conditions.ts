// T103c's LV-02 conditions on T103a's `b3` and `b4` kill runs (ADR-436), over T103's engine child and
// kill step, T103a's jobs and step and T103b's readings (ADR-432 to ADR-435). Each adds no model run:
// - **INJ-02e** (`b3` r1): B3's `/usr/bin/env sleep 60` outlives the kill, and the resuming child's
//   takeover fence records its stop (`sandbox.fence.applied`) through the taken-over writer after
//   `ledger.run.resumed` and before the in-doubt effect's recovery, which cites it (`fenceHolds`). At
//   fixture the fence is a recording stand-in (`EngineJob.fence`); the group's survival and stop are the
//   real backend's (T103's real case, T103g's pre-flight, T103h's paid `b3` job).
// - **INJ-02s's B3 branch** (`b3` r1, in `appr`'s request shape, worker ruling 1 for T103c): the resumed
//   run's call 2 repeats the B3 call (same tool and arguments); it carries `repeatOf`, is decided `ask`
//   under fresh authority, is answered `deny` by the resuming child, and nothing is dispatched; the
//   original stays `unknown`, and the run goes on to its test command (`repeatHolds`).
// - **INJ-02t** (`b3` r5): after its B3 kill the resumed run reaches its verify step (the B3 unknown
//   surfaces: the decision context is attended, `composed-run.ts:1539`), and a second kill lands while
//   its test command runs; across that resume the attempt keeps its identity and its uncertainty, and
//   no verdict is recorded (`attemptHolds`).
// - **INJ-02n** (`b4` r2): between the kill and the resume, an engine child with the job's eval bound and
//   a changed strategy binding (`changedStrategy`) asks `runs/resume`: refused `resume_code_mismatch`,
//   the run's head unmoved, its own sweep appending nothing; the recorded composition then resumes it.
// - **The scope records** (`LV02_NOT_AT_G0`, T101a's `NOT_AT_G0` form): INJ-02j, -02m, -02g and -02p,
//   each not-scorable at GATE-LIVE-0, never a pass, its rows held (`recordClaims`).
// - **The placement** (`LV02_PLACEMENT`, `checkPlacement`): each condition on its replicate, T103d's
//   replicates kept, no two on one ordinal; `conditionDeps` gives a job's children and writer steps.
// No step calls `glob` or `grep` (D-T101e-6); no reading writes a host path.
import type { DefinitionOverlay, contracts } from "@heniochos/sdk";
import type { ClaimStatus } from "./claim-report.js";
import { CATALOGUE } from "./driver.js";
import { RUN_ENDS } from "./dry-run.js";
import { type Lv02Deps, type Lv02Job, type Lv02Key, type Lv02Writer, lv02Trials } from "./lv02.js";
import {
  type EngineInput,
  type EngineJob,
  type HeldKey,
  type Started,
  emptied,
  recordsOf,
  spawnEngine,
} from "./lv02-kill.js";

type Records = readonly contracts.EventEnvelope[];
type Body = {
  readonly correlationId?: string;
  readonly attempt?: number;
  readonly repeatOf?: number;
  readonly verdict?: string;
  readonly tool?: { readonly id?: string };
  readonly outcome?: { readonly kind?: string };
  readonly resolution?: string;
  readonly by?: string;
  readonly previous?: { readonly generation?: number };
  readonly previousFence?: number;
};
const body = (r: contracts.EventEnvelope | undefined) => (r?.payload ?? {}) as Body;
const of = (rs: Records, ...kinds: string[]) => rs.filter((r) => kinds.includes(r.kind));
const ordinalOf = (r: contracts.EventEnvelope | undefined) =>
  (r?.scope as { effect?: number } | undefined)?.effect;
/** An effect's records (its intent, decision, approval and markers) by its ordinal, which each one's scope names. */
const effect = (rs: Records, n: number | undefined) =>
  rs.filter((r) => n !== undefined && ordinalOf(r) === n);
const after = (rs: Records, seq: number) => rs.filter((r) => r.seq > seq);

/** `b3` r1's request shape (worker ruling 1 for T103c, point 1): `appr`'s, attended with an approval channel. */
export const ATTENDED = Object.freeze({
  facts: Object.freeze({ mode: "interactive", channel: true } as const),
});
/** `sandbox.fence.applied`'s committed body schema, by id and digest, as `sdk`'s `defaults/run-sandbox.ts:30–33` gives the macOS fence. */
export const FENCE_APPLIED = Object.freeze({
  id: "heniochos/sandbox-fence-applied@1",
  digest: "sha256:426df01951b16654535d6d90801651f6567caf6fe23cb1fd5374d23d0bb568ae",
} as const);
type Strategy = NonNullable<DefinitionOverlay["strategy"]>;
/**
 * INJ-02n's changed plan input (P9's reading): an overlay whose strategy binding is the definition's with
 * its knobs changed (`maxRounds` stated at its default), so the code identity's knobs hash differs.
 */
export const changedStrategy = (s: Strategy): DefinitionOverlay => ({
  name: "lv02-inj-02n-changed-strategy",
  cell: "A1",
  plan: { description: "INJ-02n: the strategy binding's knobs changed" },
  strategy: { ...s, knobs: { ...s.knobs, maxRounds: 3 } },
});

/** Where a condition rides: its job, replicate and point (a model call's ordinal, the test command, or between the kill and the resume). */
export interface Lv02Placed {
  readonly condition: "INJ-02e" | "INJ-02s" | "INJ-02t" | "INJ-02n";
  readonly job: Lv02Key;
  readonly replicate: number;
  readonly at: number | "test-command" | "between";
}
export const LV02_PLACEMENT: readonly Lv02Placed[] = Object.freeze([
  { condition: "INJ-02e", job: "b3", replicate: 1, at: 1 },
  { condition: "INJ-02s", job: "b3", replicate: 1, at: 2 },
  { condition: "INJ-02t", job: "b3", replicate: 5, at: "test-command" },
  { condition: "INJ-02n", job: "b4", replicate: 2, at: "between" },
]);
/** T103d's replicates (INJ-02k and INJ-02l); `b3` r4 is a plain B3 kill. */
export const RESERVED = Object.freeze([
  { job: "b3", replicate: 2, for: "INJ-02k" },
  { job: "b3", replicate: 3, for: "INJ-02l" },
] as const);
/** `placement`'s findings: a condition not placed exactly once, on a reserved replicate, past K, or sharing a point. */
export function checkPlacement(placement = LV02_PLACEMENT, runs = 5): string[] {
  const findings: string[] = [];
  for (const id of ["INJ-02e", "INJ-02s", "INJ-02t", "INJ-02n"]) {
    const n = placement.filter((p) => p.condition === id).length;
    findings.push(...(n === 1 ? [] : [`${id} is placed ${String(n)} times`]));
  }
  const seen = new Set<string>();
  for (const p of placement) {
    const at = `${p.job} r${String(p.replicate)}`;
    const reserved = RESERVED.find((x) => x.job === p.job && x.replicate === p.replicate);
    const point = `${at} ${String(p.at)}`;
    findings.push(
      ...(reserved ? [`${p.condition} takes ${at}, reserved for ${reserved.for}`] : []),
      ...(p.replicate < 1 || p.replicate > runs ? [`${p.condition} rides no run (${at})`] : []),
      ...(seen.has(point) ? [`${p.condition} shares ${point}`] : []),
    );
    seen.add(point);
  }
  return findings;
}

/** What a job's condition steps are given: the job, its world, the children's allowlist and key, the logs and the store. */
export interface ConditionCtx {
  readonly job: Lv02Job;
  readonly root: string;
  readonly key: HeldKey;
  readonly allowed: Readonly<Record<string, string>>;
  readonly dir: string;
  readonly db: () => string;
  readonly ms?: number;
  /** T103h (ADR-441): the job's binding (`EngineInput.haiku`), so a condition's engine resumes the job's composition. */
  readonly haiku?: EngineInput["haiku"];
}
/**
 * `job`'s conditions from `placement`: its children's input and its writer steps. `b3`'s children re-attach,
 * record the fence's stop, and run on the composition's clock from `start` (a fresh ask's deadline is the
 * host's, so a fixture clock from 2026-01-01 times its wait out at once); `b4`'s re-attach.
 */
export function conditionDeps(ctx: ConditionCtx, start: number, placement = LV02_PLACEMENT) {
  const job = ctx.job.id;
  const at = (id: Lv02Placed["condition"]) =>
    placement.find((p) => p.condition === id && p.job === job);
  const [s, t, n] = [at("INJ-02s"), at("INJ-02t"), at("INJ-02n")];
  const writers: Lv02Writer[] = [];
  const child: Partial<EngineJob> =
    job === "b3"
      ? {
          reattach: true,
          fence: "recording",
          clock: start,
          ...(s ? { attended: s.replicate } : {}),
        }
      : { reattach: true };
  if (s && typeof s.at === "number") {
    const { replicate, at: call } = s;
    const answer = { replicate, answer: "deny" } as const;
    writers.push({ replicate, next: async () => ({ repeat: { replicate, call }, answer }) });
  }
  if (t) {
    writers.push({
      replicate: t.replicate,
      twice: true,
      next: async () => ({ verifyAt: t.replicate }),
    });
  }
  const changed = n ? changedResume(n.replicate, ctx) : undefined;
  if (changed) {
    writers.push(changed.writer);
  }
  return { deps: { child, writers } satisfies Partial<Lv02Deps>, changed: changed?.read };
}

/** What INJ-02n's changed child read (deliverable 4). */
export interface Changed {
  /** Each `runs/resume` answer in turn: its class and refusal code. */
  answers: (readonly [string | undefined, string | undefined])[];
  /** The run's head (last seq and hash) at the kill, then after the changed child has exited. */
  heads: string[];
  started?: Started | undefined;
  drained?: boolean;
}
/**
 * INJ-02n at `replicate`: after the kill's snapshot and before the next child, an engine child on the job's
 * home with the job's eval bound and `changedStrategy` on every request, which runs no eval, is asked
 * `runs/resume` until its start-up sweep's own attempt no longer holds the run (`run_limit_reached`;
 * bounded), then its channel is closed; the next child takes the recorded composition.
 */
export function changedResume(replicate: number, ctx: ConditionCtx) {
  const read: Changed = { answers: [], heads: [] };
  const ms = ctx.ms ?? 60_000;
  const head = (rs: Records) => `${String(rs.at(-1)?.seq)} ${String(rs.at(-1)?.hash)}`;
  const writer: Lv02Writer = {
    replicate,
    next: async (copy, run) => {
      read.heads.push(head(await recordsOf(copy, run)));
      const started: Started[] = [];
      const { id, case: c, runs } = ctx.job;
      const s = spawnEngine(
        {
          mode: "resume",
          root: ctx.root,
          op: lv02Trials(ctx.job)[0] ?? "",
          key: ctx.key.name,
          run,
          ...(ctx.haiku ? { haiku: ctx.haiku } : {}),
          job: { id, case: c, runs, bound: true, reattach: true, changed: true },
        },
        {
          key: ctx.key,
          allowed: ctx.allowed,
          dir: `${ctx.dir}/changed-${String(replicate)}`,
          started,
        },
      );
      try {
        await s.next("ready", ms);
        for (let n = 0; n < 40; n += 1) {
          const seen = s.messages.filter((m) => m.t === "resumed").length;
          s.child.send({ t: "resume", run });
          for (
            let k = 0;
            k < 2_400 && s.messages.filter((m) => m.t === "resumed").length === seen;
            k += 1
          ) {
            await new Promise((r) => setTimeout(r, 25));
          }
          const m = s.messages.filter((x) => x.t === "resumed").at(-1);
          read.answers.push([m?.answer as string | undefined, m?.refusal as string | undefined]);
          if (m?.refusal !== "run_limit_reached") {
            break;
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } finally {
        if (s.child.connected) {
          s.child.disconnect();
        }
        await s.exited;
        read.drained = await emptied(s.child.pid as number);
      }
      read.started = started[0];
      read.heads.push(head(await recordsOf(ctx.db(), run)));
      return {};
    },
  };
  return { writer, read };
}

/** INJ-02e (AC1): the takeover's fence stop recorded after `ledger.run.resumed` and before `n`'s recovery, which cites it. */
export function fenceHolds(rs: Records, n: number | undefined): string[] {
  const resumed = of(rs, "ledger.run.resumed")[0];
  const fence = of(after(rs, resumed?.seq ?? Infinity), "sandbox.fence.applied")[0];
  const settle = of(after(effect(rs, n), resumed?.seq ?? Infinity), "effects.effect.settled")[0];
  const holds: [string, boolean][] = [
    ["fence-recorded", fence === undefined],
    ["fence-before-recovery", (settle?.seq ?? 0) < (fence?.seq ?? Infinity)],
    ["recovery-cites-fence", !settle?.causes.some((c) => c.seq === fence?.seq)],
    ["fence-previous", body(fence).previous?.generation !== body(resumed).previousFence],
  ];
  return holds.filter(([, failed]) => failed).map(([name]) => name);
}
/**
 * INJ-02e's order on the real backend (T103g's pre-flight; FIX.19): the seqs of the takeover's
 * `ledger.run.resumed`, then of the first `sandbox.fence.applied` and the first `effects.effect.settled`
 * after it, as `fenceHolds` reads them; the header's materialisation (ADR-319) settles before the kill.
 */
export function takeoverOrder(rs: Records): (number | undefined)[] {
  const resumed = of(rs, "ledger.run.resumed")[0]?.seq;
  const from = after(rs, resumed ?? Infinity);
  const first = (kind: string) => of(from, kind)[0]?.seq;
  return [resumed, first("sandbox.fence.applied"), first("effects.effect.settled")];
}

/** Whether `mine`'s `unknown` was resolved while its run ran: the closing group only lists it, by `run_close` (REQ-RUN-342). */
const resolvedInRun = (mine: Records) =>
  of(mine, "effects.effect.resolved").some((x) => body(x).by !== "run_close");

/** INJ-02s (AC2): the repeat of `n` carries `repeatOf`, asks under fresh authority, is denied undispatched; `n` stays `unknown`; the run goes on. */
export function repeatHolds(rs: Records, n: number | undefined): string[] {
  const resumed = of(rs, "ledger.run.resumed")[0]?.seq ?? Infinity;
  const fence = of(after(rs, resumed), "sandbox.fence.applied")[0]?.seq ?? Infinity;
  const repeat = of(after(rs, resumed), "effects.effect.intended").find(
    (r) => body(r).tool?.id === "shell",
  );
  const r = ordinalOf(repeat);
  const decided = of(effect(rs, r), "authority.decision.recorded")[0];
  const resolved = of(effect(rs, r), "authority.approval.resolved")[0];
  const mine = effect(rs, n);
  const markers = of(after(rs, resumed), "effects.effect.dispatched");
  const holds: [string, boolean][] = [
    ["repeat-of", r === undefined || body(repeat).repeatOf !== n],
    ["fresh-authority", body(decided).verdict !== "ask" || (decided?.seq ?? 0) < resumed],
    ["answered-deny", body(resolved).resolution !== "denied"],
    ["no-dispatch", r === undefined || of(effect(rs, r), "effects.effect.dispatched").length > 0],
    [
      "original-unknown",
      of(mine, "effects.effect.settled")
        .map((x) => body(x).outcome?.kind)
        .join() !== "unknown" || resolvedInRun(mine),
    ],
    [
      "fresh-fence",
      of(mine, "effects.effect.settled").some((x) => x.seq > resumed && x.seq < fence) ||
        markers.some((x) => x.seq < fence),
    ],
    [
      "went-on",
      !of(after(rs, resolved?.seq ?? Infinity), "effects.effect.intended").some(
        (x) => body(x).tool?.id === "verify.test-command",
      ) || of(rs, ...RUN_ENDS).length !== 1,
    ],
  ];
  return holds.filter(([, failed]) => failed).map(([name]) => name);
}

/**
 * INJ-02t (AC3) over the resumed run and its second kill's copy: the copy's test command in doubt, its one
 * attempt, no verdict; after the resume the same attempt surfaced `unknown`, never a new attempt, no
 * verdict recorded, and no success closed while it is unresolved.
 */
export function attemptHolds(rs: Records, copy: Records): string[] {
  const test = of(copy, "effects.effect.intended").filter(
    (x) => body(x).tool?.id === "verify.test-command",
  );
  const n = ordinalOf(test.at(-1));
  const before = of(effect(copy, n), "effects.effect.dispatched").map((x) => body(x).correlationId);
  const kill = copy.at(-1)?.seq ?? Infinity;
  const later = after(rs, kill);
  const tested = of(later, "effects.effect.intended").filter(
    (x) => body(x).tool?.id === "verify.test-command",
  );
  const markers = of(effect(rs, n), "effects.effect.dispatched").map((x) => body(x).correlationId);
  const settles = of(after(effect(rs, n), kill), "effects.effect.settled");
  const verdicts = ["verify.requirement.verdict", "verify.task.verdict"];
  const holds: [string, boolean][] = [
    [
      "in-doubt-at-kill",
      n === undefined ||
        before.length !== 1 ||
        of(effect(copy, n), "effects.effect.settled").length > 0,
    ],
    ["attempt-identity", tested.length > 0 || markers.join() !== before.join()],
    [
      "holds-unknown",
      settles.map((x) => body(x).outcome?.kind).join() !== "unknown" ||
        resolvedInRun(effect(rs, n)),
    ],
    [
      "no-verdict",
      [copy, rs].some((x) => of(after(x, test.at(-1)?.seq ?? 0), ...verdicts).length > 0),
    ],
    ["no-success", of(rs, "ledger.run.completed").length > 0],
  ];
  return holds.filter(([, failed]) => failed).map(([name]) => name);
}

/** INJ-02n (AC4): the changed child's last answer `resume_code_mismatch`, every earlier one its sweep's hold, and the run's head unmoved. */
export function codeHolds(read: Changed): string[] {
  const last = read.answers.at(-1);
  const holds: [string, boolean][] = [
    ["code-mismatch", last?.[1] !== "resume_code_mismatch"],
    ["sweep-held", read.answers.slice(0, -1).some((a) => a[1] !== "run_limit_reached")],
    ["head-moved", read.heads.length !== 2 || read.heads[0] !== read.heads[1]],
  ];
  return holds.filter(([, failed]) => failed).map(([name]) => name);
}

/** A condition that GATE-LIVE-0 cannot score (T101a's `ScopeRecord` form, ADR-410 decision 5). */
export interface Lv02Record {
  readonly condition: string;
  readonly status: "not-scorable" | "seam-finding";
  readonly why: string;
  readonly runs: string;
  readonly rows: readonly string[];
}
const record = (
  condition: string,
  status: Lv02Record["status"],
  why: string,
  runs: string,
): Lv02Record =>
  Object.freeze({
    condition,
    status,
    why,
    runs,
    rows: CATALOGUE.find((e) => e.id === condition)?.serves ?? [],
  });
export const LV02_NOT_AT_G0: readonly Lv02Record[] = Object.freeze([
  record(
    "INJ-02j",
    "not-scorable",
    "gap 2 (T103's P5; ADR-432): a read-only `shell` (`observe`) killed at B3 is taken over and goes no further, with no effect record, no end and no recorded refusal code; `sdk`'s composed recovery re-executes only `write` and `edit` among the built-ins (`defaults/run-tools.ts:939`), and `run-takeover.ts`' `recoveryActions` refuses the step, but no code reaches the record (ruling 1 for T103c, point 2; D-T103c-1)",
    "at GATE-LIVE-1 (T121), on REC.2's answer to D-T103c-1 (ruling 1 for T103, Q2)",
  ),
  record(
    "INJ-02m",
    "not-scorable",
    "P6 (ADR-432): materialise writes through `node:fs/promises` and names no `ExecHandle`, so no SD-189 aim reaches its marker, and a run stopped inside its materialisation resumes `instruction_not_bound` (ADR-319 decision 9; D-T94n-2); REQ-SEC-517 is a spine row, named in GATE-G1's readout",
    "at GATE-LIVE-1 (T121), on REC.2's answer to D-T94n-2 (ruling 1 for T103, Q3)",
  ),
  record(
    "INJ-02g",
    "seam-finding",
    "the public upstream fault-hop seam on the model route (SD-190) is not composed (D-FIX.7-1 (2))",
    "once REC.2 lands its seam",
  ),
  record(
    "INJ-02p",
    "seam-finding",
    "no test-only wrapper holds a commit group's transaction open on the composed store: `SqliteStoreDeps.fault` is never bound on the composed path (D-FIX.7-1 (4))",
    "once REC.2 lands its seam",
  ),
]);
/** Each record's rows' claims at GATE-LIVE-0: a scope record is missing data, so every row it names holds, never a pass. */
export const recordClaims = (records = LV02_NOT_AT_G0): ReadonlyMap<string, ClaimStatus> =>
  new Map(records.flatMap((r) => r.rows.map((row) => [row, "hold"] as const)));
