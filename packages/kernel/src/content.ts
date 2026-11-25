/**
 * The engine's content methods (spec §9.6 REQ-DX-213, -214, REQ-POS-215; §4.1 REQ-ARCH-809; U4 §3.3's
 * ContentApi; SD-121, SD-071). Both are principal actions behind the router.
 * - **`content/read`.** The content's owner reads with no per-read decision; any other principal's
 *   read goes to the injected read decision (C1's P-audit slot) before any byte, and a deny answers
 *   `denied` with its decision. `erased`, `redacted`, `expired` and `missing` pass through. Bytes are
 *   decrypted only in this process, by the store's controlled read, and leave only base64 in the
 *   explicitly presented result; the read buffer is zero-filled after.
 * - **`content/export`.** Only to a destination the engine is explicitly configured with (none by
 *   default, REQ-POS-215). It is always T70's recorded `content.export` decision over the immutable,
 *   bounded selection for the exact recipient; reference-only, so holding no content, unless the
 *   call says `plaintext: true`. A plaintext export goes item by item through the decision's channel,
 *   which re-checks current authority before each decrypt, each enqueue and each handoff. Then the
 *   export and its destination are recorded through the injected provenance recorder (T71's index).
 */
import {
  type CallOptions,
  type Clock,
  type ContentRef,
  type RecordRef,
  type Refusal,
  RefusedError,
  type Result,
  refusal,
  systemClock,
} from "@heniochos/contracts";
import type {
  EngineCall,
  EngineHandled,
  EngineHandler,
  EnginePrincipal,
} from "@heniochos/contracts/engine";
import type { ContentResult } from "@heniochos/contracts/run";
import { accepted, refused, value } from "./methods.js";

const PART = "kernel";
/** L6's chunk bound for a handoff (T70's `RELEASE_LIMITS.chunkBytes`). */
export const EXPORT_CHUNK_BYTES = 16 * 1024;
/** An export decision's expiry: five minutes, inside T70's 30-minute bound. */
export const EXPORT_TTL_MS = 5 * 60_000;
/** The media type an export presents each item as: the bytes as stored. */
const OCTETS = "application/octet-stream";
/** The route an export decision binds its recipient to. */
const ROUTE = "content.export";

/** T70's decision as the engine reads it: its body's id and delivery, and the committed record. */
export interface ExportDecision {
  readonly body: { readonly decision: string; readonly delivery: "plaintext" | "reference-only" };
  readonly record: RecordRef;
}
/** One dispatched use of a decision (T70's `ReleaseChannel`): each step re-checks current authority. */
export interface ExportChannel {
  decrypt(ref: ContentRef, options?: CallOptions): Promise<Result<Uint8Array, Refusal>>;
  enqueue(chunk: Uint8Array): Promise<Result<number, Refusal>>;
  handoff(): Promise<Result<number, Refusal>>;
}
/** What a use presents again: every field the decision binds. */
interface ExportUse {
  readonly selection: readonly ContentRef[];
  readonly recipient: { readonly id: string; readonly route: string };
  readonly purpose: string;
  readonly limits: { readonly bytes: number; readonly items: number; readonly chunks: number };
  readonly expiresAt: string;
}
/** The two members of T70's `ContentReleaseAuthority` the export uses, with the principal's credential. */
/** The decision's request (T70's `ReleaseRequest`): each item with a media type, the recipient with what it accepts. */
export interface ExportRequest extends Omit<ExportUse, "selection" | "recipient"> {
  readonly operation: "content.export";
  readonly selection: readonly { readonly ref: ContentRef; readonly mediaType: string }[];
  readonly recipient: ExportUse["recipient"] & { readonly accepts: readonly string[] };
  readonly plaintext?: boolean;
}
export interface ReleasePort {
  decide(
    credential: unknown,
    request: ExportRequest,
    options?: CallOptions,
  ): Promise<Result<ExportDecision, Refusal>>;
  open(decision: string, use: ExportUse): Promise<Result<ExportChannel, Refusal>>;
}
/** One export as the provenance index records it (T71's `data.copy.published`, which T94 binds). */
export interface ExportRecord {
  readonly decision: RecordRef;
  readonly destination: string;
  readonly delivery: "plaintext" | "reference-only";
  readonly selection: readonly ContentRef[];
  /** The items whose plaintext was handed off. */
  readonly items: number;
  readonly by: string;
  readonly purpose: string;
}
export interface ContentMethodDeps {
  /** The store's controlled read: the only path to plaintext, in this process (T33's `ContentResult`). */
  read(ref: ContentRef, options?: CallOptions): Promise<ContentResult>;
  /** The principal that owns the content: its run's principal. */
  owner(ref: ContentRef): string | undefined;
  /** A non-owner read's decision, recorded before any byte (C1's P-audit); absent at C0. */
  decideRead?(
    principal: EnginePrincipal,
    ref: ContentRef,
    options?: CallOptions,
  ): Promise<{ readonly permit: boolean; readonly decision: RecordRef }>;
  readonly release: ReleasePort;
  /** The principal's own credential, as the router authorized it (`credentialed`). */
  credential(principal: EnginePrincipal): unknown;
  /** The explicitly configured export destinations; none by default, so nothing leaves (REQ-POS-215). */
  readonly exports?: readonly string[];
  /** T71's provenance index: records an export with its destination. */
  provenance(record: ExportRecord, options?: CallOptions): Promise<Result<RecordRef, Refusal>>;
  readonly clock?: Clock;
}
export type ContentMethods = Readonly<Record<"content/read" | "content/export", EngineHandler>>;

const PASSED: ReadonlySet<string> = new Set(["erased", "redacted", "expired", "missing"]);
const chunksOf = (ref: ContentRef) => Math.max(1, Math.ceil(ref.byteLength / EXPORT_CHUNK_BYTES));

/** Base64 of `bytes`, with web globals only. */
function base64(bytes: Uint8Array): string {
  let text = "";
  for (let at = 0; at < bytes.byteLength; at += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return btoa(text);
}
/** Hands one decrypted item off in bounded chunks; the first step a re-check refuses stops it. */
async function handOff(channel: ExportChannel, bytes: Uint8Array): Promise<Refusal | undefined> {
  for (let at = 0; at < Math.max(bytes.byteLength, 1); at += EXPORT_CHUNK_BYTES) {
    const queued = await channel.enqueue(bytes.slice(at, at + EXPORT_CHUNK_BYTES));
    if (!queued.ok) {
      return queued.error;
    }
  }
  const handed = await channel.handoff();
  return handed.ok ? undefined : handed.error;
}
/** Delivers the selection item by item through the channel: how many left, and the step that stopped it. */
async function deliver(
  channel: ExportChannel,
  selection: readonly ContentRef[],
  options?: CallOptions,
): Promise<{ readonly items: number; readonly stopped?: Refusal }> {
  for (const [items, ref] of selection.entries()) {
    const bytes = await channel.decrypt(ref, options);
    if (!bytes.ok) {
      return { items, stopped: bytes.error };
    }
    const stopped = await handOff(channel, bytes.value);
    bytes.value.fill(0);
    if (stopped) {
      return { items, stopped };
    }
  }
  return { items: selection.length };
}

/** Creates the content handlers over the store's controlled read, T70's release and T71's index. */
export function contentMethods(deps: ContentMethodDeps): ContentMethods {
  const clock = deps.clock ?? systemClock;

  async function read(call: EngineCall, options?: CallOptions): Promise<EngineHandled> {
    const p = call.params as { ref: ContentRef };
    const principal = call.principal as EnginePrincipal;
    if (deps.owner(p.ref) !== principal.subject.principal) {
      if (!deps.decideRead) {
        return refused("forbidden", "a non-owner read is decided only on a team server (C1)");
      }
      const d = await deps.decideRead(principal, p.ref, options);
      if (!d.permit) {
        return value({ ref: p.ref, state: "denied", decision: d.decision });
      }
    }
    const r = await deps.read(p.ref, options);
    if (PASSED.has(r.state)) {
      return value({ ref: p.ref, state: r.state });
    }
    if (r.state !== "ok") {
      throw new RefusedError(PART, refusal("content_unreadable", `the content is ${r.state}`));
    }
    const data = call.presentation === "content" ? base64(r.bytes) : "";
    r.bytes.fill(0);
    return value({ ref: p.ref, state: "available", ...(data ? { data } : {}) });
  }

  /** The decision's use: the selection, the exact recipient, the purpose, its limits and expiry. */
  const useOf = (selection: readonly ContentRef[], destination: string): ExportUse => ({
    selection,
    recipient: { id: destination, route: ROUTE },
    purpose: "export",
    limits: {
      bytes: selection.reduce((n, r) => n + r.byteLength, 0),
      items: selection.length,
      chunks: selection.reduce((n, r) => n + chunksOf(r), 0),
    },
    expiresAt: new Date(clock.now() + EXPORT_TTL_MS).toISOString(),
  });

  async function exportOf(call: EngineCall, options?: CallOptions): Promise<EngineHandled> {
    const p = call.params as {
      selection: readonly ContentRef[];
      destination: string;
      plaintext?: boolean;
    };
    const principal = call.principal as EnginePrincipal;
    if (!(deps.exports ?? []).includes(p.destination)) {
      return refused("export_unconfigured", "the destination is not configured for export", [
        "destination",
      ]);
    }
    if (p.selection.some((ref) => deps.owner(ref) !== principal.subject.principal)) {
      return refused("forbidden", "an export needs current read authority over every item", [
        "selection",
      ]);
    }
    const use = useOf(p.selection, p.destination);
    const decided = await deps.release.decide(
      deps.credential(principal),
      {
        ...use,
        operation: "content.export",
        selection: p.selection.map((ref) => ({ ref, mediaType: OCTETS })),
        recipient: { ...use.recipient, accepts: [OCTETS] },
        ...(p.plaintext === true ? { plaintext: true } : {}),
      },
      options,
    );
    if (!decided.ok) {
      // T70 records nothing for a refused decision.
      return { kind: "refused", refusal: decided.error };
    }
    const { body, record } = decided.value;
    let sent: { readonly items: number; readonly stopped?: Refusal } = { items: 0 };
    if (body.delivery === "plaintext") {
      const opened = await deps.release.open(body.decision, use);
      sent = opened.ok
        ? await deliver(opened.value, p.selection, options)
        : { items: 0, stopped: opened.error };
    }
    const by = principal.subject.principal;
    const entry = { decision: record, destination: p.destination, delivery: body.delivery };
    const index = { ...entry, selection: p.selection, items: sent.items, by, purpose: use.purpose };
    const recorded = await deps.provenance(index, options);
    if (!recorded.ok) {
      // The decision is committed, and plaintext may have left: the outcome is unknown.
      throw new RefusedError(PART, recorded.error);
    }
    const result = { decision: record, delivery: body.delivery, items: sent.items };
    const stopped = sent.stopped ? { stopped: sent.stopped.code } : {};
    return accepted(recorded.value, { ...result, ...stopped }, [record]);
  }

  return Object.freeze({ "content/read": read, "content/export": exportOf });
}
