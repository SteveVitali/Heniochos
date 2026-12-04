/**
 * STATE-PRES-1's recorded-run oracle (T75a; SD-143; ADR-252; K2-C §5.4, K2:933–976; REQ-KRN-539):
 * for each applied compaction of a recorded lineage, the checks that one recorded run supports, read
 * from the ledger, its content and the recorded requests (`readRequest`) alone, never from a
 * strategy's own report. C1 to C4 and C6 to C8 compare the last request before the compaction with
 * the first after it, and the epoch's requests; C5 is a fresh re-fold of the serialised lineage
 * through the injected renderer; R1 runs where the lineage holds a resume. F1, F2 and X need a fork
 * or a crash twin that one run does not hold, so they are reported not-applicable, never passed. The
 * battery's runner calls it per cell and adds the grid-level checks; T116's LV-06 reads it.
 */
import {
  type CallOptions,
  type EventEnvelope,
  type EventRef,
  type Refusal,
  type Result,
  canonicalize,
  err,
  ok,
} from "@heniochos/contracts";
import type { ContextCompactionRecordedBody, ContextItemRef } from "@heniochos/contracts/harness";
import type { Chunk, RecordedRequest } from "./assemble.js";
import { checkPrinted, printHandle, resolveHandle } from "./handles.js";
import {
  REQUESTED_WITH_ASSEMBLY,
  type RequestReader,
  checkPrefixStability,
  readRequest,
} from "./requests.js";
import { foldTaskState, stateLines } from "./state.js";
import { foldLineage, liveContent } from "./transcript.js";

/** STATE-PRES-1's checks, as K2 names them (K2:955–968). */
export const STATE_CHECKS = Object.freeze([
  "C1",
  "C2",
  "C3",
  "C4",
  "C5",
  "C6",
  "C7",
  "C8",
  "R1",
  "F1",
  "F2",
  "X",
] as const);
export type StateCheckId = (typeof STATE_CHECKS)[number];
/** One check's verdict: `not-applicable` is never a pass. A reason names what failed by position, never by content. */
export interface StateCheck {
  readonly id: StateCheckId;
  readonly outcome: "passed" | "failed" | "not-applicable";
  readonly reason?: string;
}
/** One applied compaction's checks. */
export interface CompactionChecks {
  readonly compaction: EventRef;
  readonly epoch: number;
  readonly checks: readonly StateCheck[];
}
/** The renderer of the request a lineage's next step sends (at C0, T66's assembler); only its chunks are compared. */
export type RequestRenderer = (
  lineage: readonly EventEnvelope[],
  options?: CallOptions,
) => Promise<Result<{ readonly chunks: readonly Chunk[] }, Refusal>>;
export interface StateOracleDeps extends RequestReader {
  readonly render: RequestRenderer;
}

type Body = ContextCompactionRecordedBody;
type Verdict = StateCheck["outcome"] | { readonly outcome: "failed"; readonly reason: string };
interface Scope {
  readonly lineage: readonly EventEnvelope[];
  readonly at: EventEnvelope;
  readonly body: Body;
  readonly prev: RecordedRequest | undefined;
  readonly next: RecordedRequest;
  readonly epoch: readonly RecordedRequest[];
  /** The next applied compaction's seq (or past the end), and the resumes before it and after this one. */
  readonly until: number;
  readonly resumes: readonly EventEnvelope[];
  readonly full: readonly RecordedRequest[];
  readonly deps: StateOracleDeps;
  readonly options: CallOptions;
}
const decoder = new TextDecoder("utf-8", { fatal: false });
const failed = (reason: string): Verdict => ({ outcome: "failed", reason });
const verdict = (holds: boolean, reason: string): Verdict => (holds ? "passed" : failed(reason));
const before = (lineage: readonly EventEnvelope[], seq: number) =>
  lineage.filter((e) => e.seq < seq);
const textOf = (r: Pick<RecordedRequest, "chunks">): string =>
  r.chunks.map((c) => decoder.decode(c.bytes)).join("\n");
const tier = (r: RecordedRequest, name: "stable" | "context" | "history") =>
  r.chunks.slice(
    r.record.tiers[name].first,
    r.record.tiers[name].first + r.record.tiers[name].chunks,
  );
const keyOf = (v: unknown): string => {
  const c = canonicalize(v);
  return c.ok ? c.value : "";
};
/** A request as C5 and R1 compare it: each chunk's tier, role, source and bytes, in order. */
const shape = (chunks: readonly Chunk[]): string =>
  keyOf(
    chunks.map((x) => [x.segment.tier, x.segment.role, x.segment.source, decoder.decode(x.bytes)]),
  );
const sameItem = (a: ContextItemRef, b: ContextItemRef) =>
  a.item === b.item && a.event.seq === b.event.seq && a.event.hash === b.event.hash;
/** The text of each overflow listing (T76) of the compaction that the request after it names. */
async function listings(s: Scope): Promise<readonly string[]> {
  const text = textOf(s.next);
  const out: string[] = [];
  for (const id of s.body.state?.overflow ?? []) {
    const b = s.body.handles.find((x) => printHandle(x.id) === printHandle(id));
    const read = b?.content ? await s.deps.content(b.content, s.options) : null;
    if (read?.state === "ok" && text.includes(printHandle(id))) {
      out.push(decoder.decode(read.bytes));
    }
  }
  return out;
}
/** Whether a fresh re-render from `lineage` before `r` gives `r`'s bytes. */
async function reRenders(s: Scope, r: RecordedRequest, serialise: boolean): Promise<Verdict> {
  const prior = before(s.lineage, r.from.seq);
  const text = serialise ? canonicalize(prior) : null;
  if (text && !text.ok) {
    return failed("the lineage does not serialise");
  }
  const replayed = text ? (JSON.parse(text.value) as EventEnvelope[]) : prior;
  const fresh = await s.deps.render(replayed, s.options);
  return !fresh.ok
    ? failed(`the re-render was refused ${fresh.error.code}`)
    : verdict(shape(fresh.value.chunks) === shape(r.chunks), `request ${r.from.seq} differs`);
}

const CHECKS: Readonly<Record<StateCheckId, (s: Scope) => Verdict | Promise<Verdict>>> = {
  // Every manifest line before the compaction is in the one after it, and verbatim in the request.
  async C1(s) {
    const pre = foldTaskState(before(s.lineage, s.at.seq));
    const post = foldTaskState(before(s.lineage, s.next.from.seq));
    const keys = new Set(post.items.map(keyOf));
    const lost = pre.items.findIndex((i) => !keys.has(keyOf(i)));
    if (lost >= 0) {
      return failed(`state item ${lost} is not in the post-compaction state`);
    }
    const lines = await stateLines(pre, s.deps, s.options);
    if (!lines.ok) {
      return failed(`the state lines read ${lines.error.code}`);
    }
    const text = textOf(s.next);
    // A line the block's budget moved counts when the request names the listing that holds it.
    const listed = (await listings(s)).flatMap((l) => l.split("\n"));
    const missing = lines.value.findIndex((l) => !text.includes(l) && !listed.includes(l));
    return verdict(missing < 0, `state line ${missing} is neither in the request nor listed`);
  },
  // No orphan tool result, and no call without its result, in the request after the compaction.
  C2(s) {
    const items = foldLineage(before(s.lineage, s.next.from.seq)).transcript.items;
    const shown = new Set<number>(
      tier(s.next, "history").map((c) => (c.segment.ref as EventRef).seq),
    );
    let owner: number | null = null;
    for (const i of items) {
      const seq = i.item.event.seq;
      if (i.source === "model") {
        owner = seq;
      } else if (i.source === "tool" && shown.has(seq) !== (owner !== null && shown.has(owner))) {
        return failed(`the tool result at ${seq} is parted from its call`);
      }
    }
    return "passed";
  },
  // Every handle printed before is printed after; each printed handle resolves ok; none is bound twice.
  async C3(s) {
    const table = foldLineage(before(s.lineage, s.next.from.seq)).handles;
    const after = checkPrinted(table, textOf(s.next));
    // A handle the block's budget moved to a listing the request names is still listed for the model.
    const listed = checkPrinted(table, (await listings(s)).join("\n"));
    if (!after.ok || !listed.ok) {
      return failed(after.ok ? "a listing prints an unbound handle" : after.error.code);
    }
    const prior = s.prev ? checkPrinted(table, textOf(s.prev)) : ok([]);
    const shown = [...after.value, ...listed.value];
    const lost = (prior.ok ? prior.value : []).find((h) => !shown.includes(h));
    if (lost !== undefined || table.conflicts.length > 0) {
      return failed(lost ? `${lost} is no longer printed` : "a handle is bound twice");
    }
    for (const h of after.value) {
      const r = await resolveHandle(table, h, s.deps, s.options);
      if (!r.ok || r.value.kind !== "available") {
        return failed(`${h} does not resolve ok`);
      }
    }
    return "passed";
  },
  // The stable and context tiers' chunk digests are unchanged across the compaction.
  C4(s) {
    if (!s.prev) {
      return "not-applicable";
    }
    const digests = (r: RecordedRequest) =>
      [...tier(r, "stable"), ...tier(r, "context")].map((c) => c.segment.chunk).join(" ");
    return verdict(digests(s.prev) === digests(s.next), "a stable or context chunk changed");
  },
  // A fresh process folding the serialised log renders a byte-identical request.
  C5: (s) => reRenders(s, s.next, true),
  // History tokens at or below the target, once the request's other tiers are counted.
  C6(s) {
    const { tiers } = s.next.record;
    const others =
      tiers.stable.tokens.value + tiers.context.tokens.value + tiers.volatile.tokens.value;
    return verdict(
      tiers.history.tokens.value <= s.body.tokens.target - others,
      "history is above the target",
    );
  },
  // Within the new epoch, each request's non-volatile chunks are a prefix of the next's.
  C7(s) {
    if (s.epoch.length < 2) {
      return "not-applicable";
    }
    const found = checkPrefixStability(s.epoch, s.lineage).filter(
      (f) => f.code === "prefix_changed_without_record",
    );
    return verdict(found.length === 0, `request ${found[0]?.request.seq ?? 0} breaks the prefix`);
  },
  // Every item no longer shown verbatim is inside a handle the request names, but a response the
  // fold withdrew between the compaction and the request: its call retried, or its step closed
  // `error` (ADR-337).
  C8(s) {
    const prior = foldLineage(before(s.lineage, s.at.seq)).transcript;
    const now = foldLineage(before(s.lineage, s.next.from.seq));
    const printed = checkPrinted(now.handles, textOf(s.next));
    const names = new Set(printed.ok ? printed.value : []);
    const shown = new Set(tier(s.next, "history").map((c) => c.segment.chunk));
    const hist = new Map(
      s.lineage
        .filter((e) => e.seq < s.next.from.seq && e.kind === "context.compaction.recorded")
        .map((e) => e.payload as Body)
        .filter((b) => b.outcome === "applied" && b.handles[0])
        .map((b) => [b.epoch, printHandle((b.handles[0] as Body["handles"][number]).id)]),
    );
    const between = s.lineage.filter((e) => e.seq > s.at.seq && e.seq < s.next.from.seq);
    const withdrew = (call: number) =>
      between.some((e) => {
        const p = e.payload as { readonly call?: unknown; readonly stop?: unknown };
        return e.kind === "kernel.retry.scheduled"
          ? p.call === call
          : e.kind === "ledger.step.closed" &&
              p.stop === "error" &&
              foldLineage(before(s.lineage, e.seq)).transcript.openCall === call;
      });
    for (const { item, ref } of liveContent(prior)) {
      const later = now.transcript.items.find((i) => sameItem(i.item, item.item));
      if (item.source === "model" && !later && item.call !== undefined && withdrew(item.call)) {
        continue;
      }
      const held = [
        item.handle,
        later?.covered === undefined ? undefined : hist.get(later.covered),
      ];
      if (!shown.has(ref.digest) && !held.some((h) => h !== undefined && names.has(h))) {
        return failed(`item ${item.item.event.seq}.${item.item.item} is neither shown nor named`);
      }
    }
    return "passed";
  },
  // After each resume, a fresh re-render gives the request the resumed process sent, and no handle collides.
  async R1(s) {
    if (s.resumes.length === 0) {
      return "not-applicable";
    }
    for (const resume of s.resumes) {
      const r = s.full.find((x) => x.from.seq > resume.seq);
      const v = r ? await reRenders(s, r, false) : "passed";
      if (v !== "passed") {
        return v;
      }
    }
    const table = foldLineage(before(s.lineage, s.until)).handles;
    return verdict(table.conflicts.length === 0, "a handle bound after the resume collides");
  },
  F1: () => "not-applicable",
  F2: () => "not-applicable",
  X: () => "not-applicable",
};

/**
 * The recorded-run oracle (REQ-KRN-539, LV-06's "STATE-PRES-1 holds on every compaction"): every
 * applied `context.compaction.recorded` of `lineage` (in seq order) with its checks, `options.checks`
 * (default every check) in K2's order. A check with no request after the compaction to read is
 * not-applicable. Refused when a recorded request does not read back (`request_unreadable`).
 */
export async function checkStatePreservation(
  lineage: readonly EventEnvelope[],
  deps: StateOracleDeps,
  options: CallOptions & { readonly checks?: readonly StateCheckId[] } = {},
): Promise<Result<readonly CompactionChecks[], Refusal>> {
  const full: RecordedRequest[] = [];
  for (const e of lineage.filter((x) => x.schema.id === REQUESTED_WITH_ASSEMBLY)) {
    const r = await readRequest(deps, e, options);
    if (!r.ok) {
      return err(r.error);
    }
    if (r.value.record.need === "full") {
      full.push(r.value);
    }
  }
  const compactions = lineage.filter(
    (e) => e.kind === "context.compaction.recorded" && (e.payload as Body).outcome === "applied",
  );
  const ids = options.checks ?? STATE_CHECKS;
  const out: CompactionChecks[] = [];
  for (const [n, at] of compactions.entries()) {
    const body = at.payload as Body;
    const until = compactions[n + 1]?.seq ?? Number.MAX_SAFE_INTEGER;
    const next = full.find((r) => r.from.seq > at.seq && r.from.seq < until);
    const scope = next && {
      lineage,
      at,
      body,
      prev: full.findLast((r) => r.from.seq < at.seq),
      next,
      epoch: full.filter((r) => r.from.seq > at.seq && r.record.epoch === body.epoch),
      until,
      resumes: lineage.filter(
        (e) => e.kind === "ledger.run.resumed" && e.seq > at.seq && e.seq < until,
      ),
      full,
      deps,
      options,
    };
    const checks: StateCheck[] = [];
    for (const id of STATE_CHECKS.filter((c) => ids.includes(c))) {
      const v = scope ? await CHECKS[id](scope) : "not-applicable";
      checks.push(typeof v === "string" ? { id, outcome: v } : { id, ...v });
    }
    const compaction = { run: at.stream.ref, seq: at.seq, hash: at.hash } as EventRef;
    out.push({ compaction, epoch: body.epoch, checks });
  }
  return ok(out);
}
