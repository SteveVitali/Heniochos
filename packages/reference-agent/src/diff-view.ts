/**
 * The diff view (T95b; REQ-DX-311's C0 slice; U2 §3.3's `DiffView`). C0 serves no `runs/diff` (gap
 * MAP-MS G1), so the view is `recorded-effects` only, built through the Session from the run's
 * committed records (`runs/events`) and its captured content (`content/read`, presented to its
 * owner):
 * - **the effects:** each one that could write (its class neither `pure` nor `observe`), with its
 *   tool, the path its captured arguments name, the digest pair its dispatched marker recorded, and
 *   its settled outcome;
 * - **base and head:** the workspace manifest digest where the run recorded one, else each path's
 *   first recorded pre-image digest (`absent` for a create); a path's head is its last applied
 *   post;
 * - **completeness:** `complete` only when every effect that could write has its digest pair and a
 *   readable path; otherwise `incomplete`, naming each effect without one, a command among them;
 * - **stale and unknown:** stale when `runs/events` holds a record after the view's cursor; an
 *   effect whose outcome is unknown, or not yet settled, is flagged and never counted as applied.
 * The current workspace is never read: the view says so, and the call map refuses
 * `workspace-current`. The module reads no file, runs no process, and changes nothing: no
 * workspace, store or engine write.
 */
import { contracts, type contractsEngine } from "@heniochos/sdk";
import { payloadOf, recordsOf } from "./conversation-view.js";

type Session = contractsEngine.EngineClient;
type Event = contracts.EventEnvelope;

/** One recorded effect that could write. */
export interface DiffEffect {
  readonly effect: number;
  readonly tool: string;
  /**
   * The path its captured arguments name; none for a command, or for content the reader cannot
   * read.
   */
  readonly path?: string;
  /**
   * The digest pair its dispatched marker recorded; none for a command, which captures no patch.
   */
  readonly digests?: { readonly pre: string; readonly post: string };
  /** Its settled outcome's kind, or `unknown` while it has none. */
  readonly outcome: string;
}
/**
 * One changed path: its base and head identity, and the effects that changed it, in record order.
 */
export interface DiffPath {
  readonly path: string;
  readonly base: string;
  readonly head: string;
  readonly effects: readonly number[];
}
/** One run's recorded-effects diff. */
export interface DiffView {
  readonly mode: "recorded-effects";
  readonly run: contracts.RunRef;
  /** The last record the view read. */
  readonly cursor: number;
  /** The workspace manifest digest where the run recorded one; each path's `base` otherwise. */
  readonly base: { readonly workspaceManifest?: string };
  readonly paths: readonly DiffPath[];
  readonly changedPaths: number;
  readonly completeness: "complete" | "incomplete";
  /**
   * The effects that could write with no digest pair or readable path: each makes it incomplete.
   */
  readonly unpatched: readonly DiffEffect[];
  /** True when the run holds a record after `cursor`. */
  readonly stale: boolean;
  /** The effects whose outcome is unknown: flagged, never counted as applied. */
  readonly unknown: readonly number[];
  readonly effects: readonly DiffEffect[];
  /** The current workspace is not shown: C0 serves no `runs/diff`. */
  readonly workspace: "not-shown";
}

/** The effect classes that write nothing. */
const QUIET = new Set(["pure", "observe"]);

/** The captured JSON `ref` holds, presented to its owner; none when it is not readable. */
async function captured(
  session: Session,
  ref: unknown,
): Promise<Record<string, unknown> | undefined> {
  const reply = await session.content.read({ ref, present: true } as never);
  const data =
    reply.kind === "result" ? (reply.value as { readonly data?: string }).data : undefined;
  if (data === undefined) {
    return undefined;
  }
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  // Captured arguments are not policy text, which `sdk`'s reader alone parses (ADR-372). Content
  // that does not decode names no path, and its effect is counted unpatched.
  return (await new Response(bytes).json().catch(() => undefined)) as
    Record<string, unknown> | undefined;
}
/** Each effect of `records` that could write, with its path read from its captured arguments. */
async function effectsOf(session: Session, records: readonly Event[]): Promise<DiffEffect[]> {
  const byEffect = Map.groupBy(
    records.filter((r) => r.kind.startsWith("effects.effect.") && r.scope.effect !== undefined),
    (r) => Number(r.scope.effect),
  );
  const out: DiffEffect[] = [];
  for (const [effect, own] of byEffect) {
    const at = (kind: string) =>
      payloadOf(own.findLast((r) => r.kind === `effects.effect.${kind}`));
    const intended = at("intended") as {
      readonly tool?: { readonly id: string };
      readonly args?: unknown;
      readonly delivery?: { readonly class: string };
    };
    const { precondition } = at("dispatched") as {
      readonly precondition?: { readonly pre: string; readonly post: string };
    };
    const { outcome } = at("settled") as { readonly outcome?: { readonly kind: string } };
    if (intended.tool === undefined || QUIET.has(intended.delivery?.class ?? "")) {
      continue;
    }
    const args = precondition ? await captured(session, intended.args) : undefined;
    out.push({
      effect,
      tool: intended.tool.id,
      ...(typeof args?.path === "string" ? { path: args.path } : {}),
      ...(precondition ? { digests: { pre: precondition.pre, post: precondition.post } } : {}),
      outcome: outcome?.kind ?? "unknown",
    });
  }
  return out;
}
/** Each path's base (its first recorded pre-image) and head (its last applied post-image). */
function pathsOf(effects: readonly DiffEffect[]): DiffPath[] {
  const paths = new Map<string, DiffPath>();
  for (const { effect, path, digests, outcome } of effects) {
    if (path === undefined || digests === undefined) {
      continue;
    }
    const known = paths.get(path) ?? { path, base: digests.pre, head: digests.pre, effects: [] };
    const isApplied = outcome === "ok";
    paths.set(path, {
      ...known,
      head: isApplied ? digests.post : known.head,
      effects: isApplied ? [...known.effects, effect] : known.effects,
    });
  }
  return [...paths.values()];
}

/**
 * The recorded-effects diff of `run`, read through `session` only. Answers the Session's refusal
 * for a run the principal cannot observe.
 */
export async function diffView(
  session: Session,
  run: contracts.RunRef,
): Promise<contracts.Result<DiffView, contracts.Refusal>> {
  const records = await recordsOf(session, run);
  if (!records.ok) {
    return records;
  }
  const effects = await effectsOf(session, records.value);
  const paths = pathsOf(effects);
  const unpatched = effects.filter((e) => e.digests === undefined || e.path === undefined);
  const cursor = records.value.at(-1)?.seq ?? 0;
  const later = await session.runs.events({ run, after: cursor, limit: 1 });
  const { workspaceManifest } = payloadOf(
    records.value.findLast((r) => r.kind === "sandbox.workspace.materialized"),
  ) as { readonly workspaceManifest?: string };

  return contracts.ok(
    Object.freeze({
      mode: "recorded-effects",
      run,
      cursor,
      base: workspaceManifest ? { workspaceManifest } : {},
      paths,
      changedPaths: paths.filter((p) => p.base !== p.head).length,
      completeness: unpatched.length === 0 ? "complete" : "incomplete",
      unpatched,
      stale: later.kind === "result" && later.value.events.length > 0,
      unknown: effects.filter((e) => e.outcome === "unknown").map((e) => e.effect),
      effects,
      workspace: "not-shown",
    }),
  );
}

/** The view as plain lines; the interactive rendering is T110's. */
export function diffLines(view: DiffView): readonly string[] {
  const base = view.base.workspaceManifest ?? "each path's first recorded pre-image";
  const stale = view.stale ? ", stale" : "";
  return [
    `diff of run ${view.run.run} (${view.mode}), read to record ${view.cursor}${stale}`,
    `base: ${base}`,
    ...view.paths.map((p) => `  ${p.path}: ${p.base} -> ${p.head}`),
    `changed paths: ${view.changedPaths}; completeness: ${view.completeness}`,
    ...view.unpatched.map((e) => `  no captured patch: effect ${e.effect} (${e.tool})`),
    ...view.unknown.map((n) => `  outcome unknown, not counted as applied: effect ${n}`),
    "current workspace: not shown (C0 serves no runs/diff)",
  ];
}
