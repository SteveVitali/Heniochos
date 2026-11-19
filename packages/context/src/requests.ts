/**
 * Recorded requests (SD-133; ADR-232): a request read back from the ledger alone (REQ-POS-204), the
 * lineage's last recorded request for reuse on resume (REQ-KRN-507), the prefix-stability conformance
 * check over a run's requests (REQ-KRN-503, REQ-POS-324), and the tool-set change rule (REQ-KRN-506).
 */
import {
  type CallOptions,
  type EventEnvelope,
  type EventRef,
  type Refusal,
  type Result,
  type RunRef,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import type { AssemblySegment, ContextEdit } from "@heniochos/contracts/harness";
import type {
  ArtifactRef,
  EventDraft,
  LedgerReader,
  RequestManifest,
} from "@heniochos/contracts/run";
import {
  ASSEMBLY_ARTIFACT,
  type AssemblyArtifact,
  type Chunk,
  type DialectLayout,
  type RecordedRequest,
  type RecordedSurface,
  isPrefix,
  prefixOf,
} from "./assemble.js";
import { type PrepareDeps, editDrafts } from "./edits.js";
import { eventRefOf } from "./handles.js";
import { refuse } from "./kinds.js";
import { type TranscriptView, foldLineage, liveContent } from "./transcript.js";

/** The schema of the call record whose `assembly` member references the request's stored assembly. */
export const REQUESTED_WITH_ASSEMBLY = "heniochos/model/call-requested@2";
/** What reading a recorded request needs: the content store's read, as the ledger part's reader serves it. */
export type RequestReader = Pick<PrepareDeps, "content">;
type Reader = RequestReader;
const decoder = new TextDecoder("utf-8", { fatal: false });
const unreadable = (reason: string): Result<never, Refusal> =>
  err(refuse("request_unreadable", reason));

async function readJson(
  reader: Reader,
  ref: ArtifactRef,
  options: CallOptions,
): Promise<Result<unknown, Refusal>> {
  const read = await reader.content(ref, options);
  if (read.state !== "ok") {
    return unreadable(`a recorded blob reads ${read.state}`);
  }
  try {
    return ok(JSON.parse(decoder.decode(read.bytes)) as unknown);
  } catch {
    // The stored assembly and the request's chunk list are JSON by construction; anything else is not theirs.
    return unreadable("a recorded blob is not JSON");
  }
}

/** Whether `bytes` are the chunk `segment` names: its keyed blob, or the canonical bytes of its structural value. */
function isChunkOf(segment: AssemblySegment, listed: string, bytes: Uint8Array): boolean {
  if (segment.class !== "structural") {
    return listed === segment.chunk;
  }
  try {
    const sum = digest(JSON.parse(decoder.decode(bytes)) as unknown);
    return sum.ok && sum.value === segment.chunk;
  } catch {
    // A structural chunk that does not parse is not the segment's.
    return false;
  }
}

/**
 * Reads `event`'s request back from the ledger alone (REQ-POS-204): its stored assembly and every
 * request-body chunk, each checked against the segment that names it. `requestParts` then rebuilds the
 * request byte for byte. Refused `request_unreadable` when anything does not read back or match.
 */
export async function readRequest(
  reader: Reader,
  event: EventEnvelope,
  options: CallOptions = {},
): Promise<Result<RecordedRequest, Refusal>> {
  const p = event.payload as { readonly assembly?: ArtifactRef; readonly request?: ArtifactRef };
  if (event.schema.id !== REQUESTED_WITH_ASSEMBLY || !p.assembly || !p.request) {
    return unreadable("the event is not a call record with an assembly");
  }
  const stored = await readJson(reader, p.assembly, options);
  const listed = stored.ok ? await readJson(reader, p.request, options) : stored;
  if (!stored.ok) {
    return stored;
  }
  if (!listed.ok) {
    return listed;
  }
  // Read as `unknown` first, so each shape check narrows a parsed value.
  const artifact = stored.value as AssemblyArtifact;
  const manifest = listed.value as RequestManifest;
  if (
    artifact.v !== ASSEMBLY_ARTIFACT ||
    !Array.isArray(manifest.chunks as unknown) ||
    manifest.chunks.length !== artifact.segments.length
  ) {
    return unreadable("the stored assembly and the request's chunk list disagree");
  }
  const chunks: Chunk[] = [];
  for (const [i, listedChunk] of manifest.chunks.entries()) {
    const segment = artifact.segments[i] as AssemblySegment;
    const ref = { ...p.request, digest: listedChunk.digest, byteLength: listedChunk.byteLength };
    const read = await reader.content(ref as ArtifactRef, options);
    if (read.state !== "ok" || !isChunkOf(segment, listedChunk.digest, read.bytes)) {
      return unreadable(`chunk ${i} does not read back as its segment names it`);
    }
    chunks.push({ segment, bytes: read.bytes });
  }
  return ok({
    from: eventRefOf(event),
    record: artifact.record,
    chunks,
    ...(artifact.allowedTools ? { allowedTools: artifact.allowedTools } : {}),
  });
}

/**
 * The lineage's last recorded `full` request, read back through `reader` alone, for reuse on resume
 * (REQ-KRN-507) and the prefix rule: `undefined` before the first. Another view's request renders a
 * different prompt in place of history, so it lends no prefix (T67). A fork's reuse of its parent's
 * chunks is C1's, so a forked lineage is refused `feature_unavailable`.
 */
export async function lastRequest(
  reader: Pick<LedgerReader, "events"> & RequestReader,
  run: RunRef,
  options: CallOptions = {},
): Promise<Result<RecordedRequest | undefined, Refusal>> {
  const requests: EventEnvelope[] = [];
  for await (const e of reader.events(run, options.signal ? { signal: options.signal } : {})) {
    const isFork =
      e.kind === "ledger.run.created" && (e.payload as { forkOf?: unknown }).forkOf !== undefined;
    if (isFork) {
      return err(refuse("feature_unavailable", "a fork's reuse of its parent's chunks is C1's"));
    }
    if (e.kind === "model.call.requested" && e.schema.id === REQUESTED_WITH_ASSEMBLY) {
      requests.push(e);
    }
  }
  for (const e of requests.reverse()) {
    const read = await readRequest(reader, e, options);
    if (!read.ok || read.value.record.need === "full") {
      return read;
    }
  }
  return ok(undefined);
}

/** One violation the conformance check found, by the request it found it in. */
export interface PrefixFinding {
  readonly request: EventRef;
  readonly code:
    | "prefix_changed_without_record"
    | "epoch_unrecorded"
    | "content_after_boundary"
    | "tool_result_recapped";
}
const opensEpoch = (e: EventEnvelope, epoch: number): boolean =>
  (e.kind === "context.compaction.recorded" || e.kind === "context.edit.recorded") &&
  (e.payload as { epoch?: unknown }).epoch === epoch;
const isOutOfPlace = (r: RecordedRequest): boolean =>
  r.chunks.some((c, i) => (c.segment.tier === "volatile") !== i >= r.record.boundaries.history);

/**
 * The kernel conformance check over a run's recorded requests, in order, and its lineage
 * (REQ-POS-324; REQ-KRN-503, REQ-KRN-505). Within an epoch each `full` request's non-volatile
 * chunks are a prefix of the next `full` request's (another view's request is a different prompt);
 * a new epoch coincides with a recorded compaction or edit opening it between the two; only
 * volatile notices follow the last boundary; and each tool result renders as its persisted blob, so
 * its cap is the one applied before persistence. Returns every violation; none means it holds.
 */
export function checkPrefixStability(
  requests: readonly RecordedRequest[],
  lineage: readonly EventEnvelope[],
): readonly PrefixFinding[] {
  const out: PrefixFinding[] = [];
  for (const [i, r] of requests.entries()) {
    const flag = (code: PrefixFinding["code"]) => out.push({ request: r.from, code });
    if (isOutOfPlace(r)) {
      flag("content_after_boundary");
    }
    const before = foldLineage(lineage.filter((e) => e.seq < r.from.seq)).transcript;
    const persisted = new Map(liveContent(before).map((x) => [x.item.item.event.seq, x.ref]));
    const isRecapped = r.chunks.some((c) => {
      const kept = persisted.get((c.segment.ref as EventRef).seq);
      return (
        c.segment.source === "tool" &&
        (kept?.digest !== c.segment.chunk || kept.byteLength !== c.bytes.length)
      );
    });
    if (isRecapped) {
      flag("tool_result_recapped");
    }
    // The prefix rule holds between `full` requests; another view's request is a different prompt.
    const prev = requests.slice(0, i).findLast((p) => p.record.need === "full");
    if (!prev || r.record.need !== "full") {
      continue;
    }
    if (r.record.epoch === prev.record.epoch) {
      if (!isPrefix(prefixOf(prev), prefixOf(r))) {
        flag("prefix_changed_without_record");
      }
      continue;
    }
    const between = lineage.filter((e) => e.seq > prev.from.seq && e.seq < r.from.seq);
    if (r.record.epoch < prev.record.epoch || !between.some((e) => opensEpoch(e, r.record.epoch))) {
      flag("epoch_unrecorded");
    }
  }
  return out;
}

/**
 * A mid-run tool-set change (K2 T5, REQ-KRN-506). Where the dialect renders it append-only there is
 * nothing more to record: the surface's own record is the fact, and the assembler appends additions
 * and restricts removals. Otherwise it is the `refresh_prefix` edit that re-renders the stable tier
 * with the new surface and starts a new epoch.
 */
export function toolSetChange(
  view: TranscriptView,
  surface: RecordedSurface,
  layout: DialectLayout,
): Result<readonly EventDraft[], Refusal> {
  if (layout.toolAppend) {
    return ok([]);
  }
  const edit = {
    op: "refresh_prefix",
    tiers: ["stable"],
    binding: { schema: surface.schema, digest: surface.surface },
    reason: "tool_set_change",
  } as ContextEdit;
  return editDrafts(view, [edit]);
}
