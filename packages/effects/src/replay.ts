/**
 * The replay part's C0 slice (`@heniochos/effects/replay`; SD-070; ADR-157; spec §5.2; R4 §5;
 * REQ-RUN-440, -441, -442, -447, REQ-POS-902, REQ-SCOPE-319): `heniochos/replay-mode@1` with every
 * column R4 §5.2 gives, the C0 admission of a replay request, and `inspect`.
 * - **Served at C0:** `inspect` and `resume` (the Resumer's, T41). `verify`, `fork`, `counterfactual`,
 *   `counterfactual-gated`, restart-from-step and time travel are refused with typed reasons: each of
 *   the last five makes a new run linked to the source (C1, C2), and no mode rewrites a source record.
 * - **Never re-executed.** Inside a recorded run nothing is re-executed against the world except R3's
 *   in-doubt recovery during resume (T39). `inspect` serves recorded model responses and effect
 *   outcomes from the record and holds no model client, tool or gate: it reads through the injected
 *   `LedgerReader`, chain check and content read, and appends nothing. Durability is event
 *   reconstruction, never a deterministic re-run of a model call.
 * - **The same on every call.** Each fold is a `Projection` applied through `projectEvent`, the
 *   effect table is T37's fold, and nothing reads a clock or randomness.
 * - **`resume`** is the Resumer (T41; SD-073, SD-079; `./resume.ts`), re-exported here.
 */
import {
  type CallOptions,
  type EventEnvelope,
  type EventSeq,
  type Head,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  type ArtifactRef,
  type ContentResult,
  type EffectView,
  type LedgerReader,
  type Projection,
  REPLAY_MODES,
  type ReplayMode,
  projectEvent,
} from "@heniochos/contracts/run";
import { type EffectRecord, FOLD_KINDS, foldEvent, viewOf } from "./fold.js";

/** One row of `heniochos/replay-mode@1`: a mode (or the hosted row) and each of REQ-RUN-440's columns (R4 §5.2). */
export interface ReplayModeEntry {
  readonly mode: ReplayMode | "hosted";
  readonly newRun: string;
  readonly served: string;
  readonly recomputed: string;
  readonly effectClasses: string;
  readonly identical: string;
  readonly divergence: string;
  /** The typed refusal and divergence codes the mode returns once it is served. */
  readonly refusals: readonly string[];
  readonly erased: string;
  readonly tier: "C0" | "C1" | "C2";
  /** Whether C0 serves the mode; every other request is refused `replay_mode_not_served`. */
  readonly c0: "served" | "refused";
}
const row = (e: ReplayModeEntry): ReplayModeEntry =>
  Object.freeze({ ...e, refusals: Object.freeze([...e.refusals]) });
/** `heniochos/replay-mode@1`, published from this constant (R4 §5.2; the docs page generated from it is C1, REQ-RUN-490). */
export const REPLAY_MODE_TABLE: readonly ReplayModeEntry[] = Object.freeze([
  row({
    mode: "inspect",
    newRun: "no",
    served: "every event and every content reference, read lazily under the reader's authority",
    recomputed: "projections only (the P-replay, P-transcript and effect folds)",
    effectClasses: "none",
    identical:
      "the projected state at a position is the same on every read with the same fold; the chain verifies from position 1",
    divergence:
      "refusals only; an unavailable item is a typed placeholder (erased, redacted, expired, missing, corrupt, unavailable)",
    refusals: ["chain_broken", "position_unavailable", "run_unknown"],
    erased: "metadata-only inspect remains",
    tier: "C0",
    c0: "served",
  }),
  row({
    mode: "verify",
    newRun: "no: a ReplayReport artifact",
    served:
      "model outputs, tool results of every class, principal inputs at their boundary, approval answers, clock readings, ids, prices and environment chunks",
    recomputed:
      "the deterministic shell: directives, guard admissions, assembled requests, tool intake, decision verdicts, code-mode cells, compaction plans; pure results compared",
    effectClasses: "none: nothing is dispatched",
    identical:
      "every recomputed directive, request digest, intent and decision up to the first divergence, reported with its position",
    divergence: "ReplayDivergence",
    refusals: ["participant_opaque", "content_erased", "content_redacted"],
    erased: "refused content_erased",
    tier: "C1",
    c0: "refused",
  }),
  row({
    mode: "resume",
    newRun: "no: the same run under a new fence",
    served: "the whole prefix: settled effects and completed model calls",
    recomputed:
      "in-doubt effects by R3's recorded plan only (recompute pure, re-execute observe and idempotent with the same key or precondition, probe or compensate at-most-once classes, else unknown); a cut-off model call re-sent only by the retry policy",
    effectClasses: "R3's recovery actions, then live effects under the run's own grants",
    identical:
      "no settled effect is re-dispatched; the refolded state equals the last committed state; the fence lineage is continuous",
    divergence:
      "failed/nondeterminism when the refold check is on (C1); the Resumer's typed refusals; parked",
    refusals: [
      "closed",
      "held",
      "parked",
      "schema_version_unsupported",
      "resume_code_mismatch",
      "history_unavailable",
    ],
    erased: "refused content_erased",
    tier: "C0",
    c0: "served",
  }),
  row({
    mode: "fork",
    newRun: "yes, linked to the source run and position",
    served: "the prefix, as inherited facts",
    recomputed:
      "everything after the fork point is live: new model calls, new effects with new keys",
    effectClasses:
      "any class the fork's own authority permits (replay@1 by default for time travel)",
    identical:
      "the lineage equals the source's prefix; the first request equals the source's at the fork point",
    divergence: "non-fatal prefix render mismatch; ForkRefusal",
    refusals: ["fork_refused", "content_erased"],
    erased: "refused content_erased",
    tier: "C1",
    c0: "refused",
  }),
  row({
    mode: "counterfactual",
    newRun: "yes, with the declared changes",
    served: "the prefix",
    recomputed: "everything from the fork point, with the declared change applied",
    effectClasses:
      "replay@1 by default: no external effect above observe; workspace writes only in the fork's copy",
    identical:
      "the prefix; the first request equals the source's except where the change touches it",
    divergence: "factor_alters_prefix; ForkRefusal",
    refusals: ["factor_alters_prefix", "fork_refused", "content_erased"],
    erased: "refused content_erased",
    tier: "C1",
    c0: "refused",
  }),
  row({
    mode: "counterfactual-gated",
    newRun: "yes",
    served:
      "the prefix, then each later source call or effect whose recomputed request or intent matches the source's at the same ordinal",
    recomputed:
      "workspace-bounded effects re-executed in the fork's copy and compared; everything after the first divergence live",
    effectClasses:
      "before divergence, workspace-bounded effects inside the copy only; after it, as counterfactual",
    identical: "the source up to the first divergence, whose position and cause are recorded",
    divergence: "effects.replay.diverged (expected, not an error); refusals as counterfactual",
    refusals: ["factor_alters_prefix", "fork_refused", "content_erased"],
    erased: "refused content_erased",
    tier: "C2",
    c0: "refused",
  }),
  row({
    mode: "hosted",
    newRun: "as the mode",
    served: "the mediated facts (box, egress, decisions, meter) and the reported ones",
    recomputed:
      "inspect's projections; resume through the participant's own resume by handle; fork only through its own fork at its head",
    effectClasses: "whatever the participant does; only the requests Heniochos routes are gated",
    identical:
      "nothing beyond the recorded facts; a participant's own history replay is a reported claim",
    divergence:
      "verify and counterfactual-gated refused participant_opaque; historical forks refused participant_fork_at_head_only",
    refusals: ["participant_opaque", "participant_fork_at_head_only"],
    erased: "as the mode",
    tier: "C1",
    c0: "refused",
  }),
]);

/** Every code a replay request or `inspect` refuses with. */
export const REPLAY_REFUSALS = [
  "replay_mode_unknown",
  "replay_mode_not_served",
  "restart_not_served",
  "time_travel_not_served",
  "run_unknown",
  "position_unavailable",
  "chain_broken",
] as const;
/** A replay request: a mode, or a restart from a step, or time travel to a position (both make a new run). */
export interface ReplayRequest {
  readonly mode?: string;
  readonly restartFromStep?: number;
  readonly timeTravelTo?: number;
}
const refuse = (
  code: (typeof REPLAY_REFUSALS)[number],
  why: string,
  path: readonly (string | number)[],
) => err(refusal(code, why, path));

/** C0's admission of a replay request: `inspect` and `resume` are admitted with their table entry; anything else is refused with its typed reason. Pure. */
export function admitReplay(request: ReplayRequest): Result<ReplayModeEntry, Refusal> {
  if (request?.restartFromStep !== undefined) {
    return refuse(
      "restart_not_served",
      "restart-from-step makes a new run linked to the source run and step, which C1's fork serves",
      ["restartFromStep"],
    );
  }
  if (request?.timeTravelTo !== undefined) {
    return refuse(
      "time_travel_not_served",
      "time travel makes a new run linked to the source run and position, which C1's fork serves",
      ["timeTravelTo"],
    );
  }
  const entry = (REPLAY_MODES as readonly unknown[]).includes(request?.mode)
    ? REPLAY_MODE_TABLE.find((e) => e.mode === request.mode)
    : undefined;
  if (!entry) {
    return refuse("replay_mode_unknown", "a replay mode is a value of heniochos/replay-mode@1", [
      "mode",
    ]);
  }
  if (entry.c0 !== "served") {
    return refuse(
      "replay_mode_not_served",
      `${entry.mode} is served from ${entry.tier}; C0 serves inspect and resume`,
      ["mode"],
    );
  }
  return ok(entry);
}

/** T37's effect-state fold on the projection contract: one row per run, its effect records in ordinal order. */
export const EFFECTS_PROJECTION: Projection<readonly EffectRecord[]> = Object.freeze({
  declaration: Object.freeze({
    id: "P-effects",
    schemaVersion: 1,
    sources: Object.freeze([...FOLD_KINDS]),
    ephemeral: false,
    drops: Object.freeze(["evidence", "attrs", "causes", "producer", "correlate"] as const),
    maxLagMs: "synchronous",
    rows: "per-run",
    update: "on-demand",
  } as const),
  apply(
    e: EventEnvelope,
    cur: readonly EffectRecord[] | undefined,
  ): readonly EffectRecord[] | undefined {
    const effect = (e.scope as { readonly effect?: number } | undefined)?.effect;
    if (effect === undefined) {
      return undefined;
    }
    const before = cur?.find((r) => r.effect === effect);
    // The fold writes into its record, so it folds into a copy: the previous row is never changed.
    const table = new Map(before ? [[effect, { ...before, markers: [...before.markers] }]] : []);
    foldEvent(table, e);
    const next = table.get(effect) as EffectRecord;
    return [...(cur ?? []).filter((r) => r.effect !== effect), next].sort(
      (a, b) => a.effect - b.effect,
    );
  },
});

/** The ledger's chain check of a run stream from its genesis (`RunLedger.verify`, T24). */
export type ChainVerdict =
  { readonly kind: "verified" } | { readonly kind: "broken"; readonly firstBad: number };
export interface InspectDeps {
  readonly reader: LedgerReader;
  readonly verify: (run: RunRef, options?: CallOptions) => Promise<ChainVerdict>;
  /** The content store's read (the ledger reader's `content`, T33); captured content opens only through the `Keystore` port injected there. */
  readonly content?: (ref: ArtifactRef, options?: CallOptions) => Promise<ContentResult>;
  /** The folds shown beside the effect table, each its owner's reducer on the projection contract: P-replay's state (T78), P-transcript and the handle table (T52), the budget view. */
  readonly projections?: {
    readonly state?: Projection;
    readonly transcript?: Projection;
    readonly handles?: Projection;
    readonly budget?: Projection;
  };
}
/** A content reference an event up to the position holds, with its read: the bytes, or the typed placeholder that stands in for them. */
export interface ServedContent {
  readonly at: number;
  readonly path: readonly (string | number)[];
  readonly ref: ArtifactRef;
  readonly read: ContentResult | { readonly state: "not-read" };
}
/** M0 at one position (R4 §5.8 `RunView`). */
export interface RunView {
  readonly run: RunRef;
  readonly at: number;
  readonly head: Head;
  readonly chain: ChainVerdict;
  readonly state?: unknown;
  readonly transcript?: unknown;
  readonly handles?: unknown;
  readonly budget?: unknown;
  readonly effects: readonly EffectView[];
  readonly content: readonly ServedContent[];
  readonly contentState: "complete" | "partial" | "metadata-only";
}

const isRef = (v: unknown): v is ArtifactRef =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as ArtifactRef).digest === "string" &&
  Number.isSafeInteger((v as ArtifactRef).byteLength) &&
  ["keyed-content@1", "structural@1"].includes((v as { digestDomain?: string }).digestDomain ?? "");
function refsIn(
  value: unknown,
  path: (string | number)[],
  out: { path: (string | number)[]; ref: ArtifactRef }[],
): typeof out {
  if (isRef(value)) {
    out.push({ path, ref: value });
  } else if (Array.isArray(value)) {
    value.forEach((x, i) => refsIn(x, [...path, i], out));
  } else if (typeof value === "object" && value !== null) {
    for (const [k, x] of Object.entries(value)) {
      refsIn(x, [...path, k], out);
    }
  }
  return out;
}
const fold = (p: Projection, events: readonly EventEnvelope[]): unknown => {
  const rows = new Map<string, unknown>();
  for (const e of events) {
    const out = projectEvent(p, e, (key) => rows.get(key));
    if (out) {
      rows.set(out.key, out.row);
    }
  }
  return p.declaration.rows === "per-run"
    ? rows.get("")
    : Object.fromEntries([...rows].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
};

/**
 * `inspect` (M0; REQ-RUN-442): the run at position `at` (default: its head) as every fold projects
 * it, after the chain verifies through `at`. With `content: true` each referenced artifact is read
 * through `deps.content`, and an unreadable one is its typed `ContentResult` placeholder; otherwise
 * the view is metadata-only. It appends nothing and calls nothing that acts on the world.
 */
export async function inspect(
  deps: InspectDeps,
  run: RunRef,
  options: CallOptions & { readonly at?: number; readonly content?: boolean } = {},
): Promise<Result<RunView, Refusal>> {
  const head = await deps.reader.head(run, options);
  if (head.seq === 0) {
    return refuse("run_unknown", "the store holds no committed event of the run", ["run"]);
  }
  const at = options.at ?? head.seq;
  if (!Number.isSafeInteger(at) || at < 1 || at > head.seq) {
    return refuse(
      "position_unavailable",
      `a position of this run is between 1 and its head, ${head.seq}`,
      ["at"],
    );
  }
  const chain = await deps.verify(run, options);
  if (chain.kind !== "verified" && chain.firstBad <= at) {
    return refuse("chain_broken", `the run's chain breaks first at position ${chain.firstBad}`, [
      "chain",
      chain.firstBad,
    ]);
  }
  const events: EventEnvelope[] = [];
  for await (const e of deps.reader.events(run, {
    until: at as EventSeq,
    ...(options.signal ? { signal: options.signal } : {}),
  })) {
    events.push(e);
  }
  const records = (fold(EFFECTS_PROJECTION, events) as readonly EffectRecord[] | undefined) ?? [];
  const read = options.content === true && deps.content !== undefined;
  const content: ServedContent[] = [];
  for (const e of events) {
    for (const { path, ref } of refsIn(e.payload, ["payload"], [])) {
      content.push({
        at: e.seq,
        path,
        ref,
        read: read
          ? await (deps.content as NonNullable<InspectDeps["content"]>)(ref, options)
          : { state: "not-read" },
      });
    }
  }
  const p = deps.projections ?? {};
  return ok({
    run,
    at,
    head,
    chain,
    ...(p.state ? { state: fold(p.state, events) } : {}),
    ...(p.transcript ? { transcript: fold(p.transcript, events) } : {}),
    ...(p.handles ? { handles: fold(p.handles, events) } : {}),
    ...(p.budget ? { budget: fold(p.budget, events) } : {}),
    effects: records.map((r) => viewOf(run, r, false)),
    content,
    contentState: !read
      ? "metadata-only"
      : content.every((c) => c.read.state === "ok")
        ? "complete"
        : "partial",
  });
}

export {
  type ChainVerdict as ResumeChainVerdict,
  type JournalAnswer,
  type JournalEntry,
  PROGRESS_KINDS,
  type Position,
  RESUMER_ERRORS,
  RESUME_SCHEMAS,
  type ReaderVersions,
  type ReconstructedCall,
  type ReplayFold,
  type ReplayJournal,
  type ResumeOptions,
  type ResumeOutcome,
  type ResumeReport,
  type ResumeSnapshot,
  type ResumeStep,
  type Resumer,
  type ResumerConfig,
  type ResumerDeps,
  type UnparkRequest,
  checkCode,
  createResumer,
  inactivity,
} from "./resume.js";
