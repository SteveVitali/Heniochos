/**
 * Principal content release and its revalidation, the C0 slice (SD-121; REQ-SEC-241, -632, -711, -712,
 * -713, REQ-HST-238, REQ-PLAT-512; S5 §5.4; L6:357–370; ADR-240).
 * - **A principal action.** A content read or export is authorized through T31's principal boundary
 *   (`content.read`, `content.export`) and recorded as `content.disclosure.authorized` on the
 *   principal's authority journal before any byte is decrypted. The decision binds the immutable
 *   selection, the exact recipient with its route and model, the purpose, finite limits, an expiry and
 *   the generations current at the decision; no label is cleared.
 * - **Plaintext only by `plaintext:true`.** Delivery is plaintext only when the request says
 *   `plaintext: true` and the recipient's client handles every item; otherwise the decision is
 *   reference-only and nothing is decrypted. A plaintext decision yields T11's `ContentRelease`, which
 *   names the committed record.
 * - **Current authority at every step.** Dispatch (`open`), each controlled decrypt, each enqueue and
 *   each bounded handoff re-run the monitor in one serial order with revocation. A revocation ordered
 *   first refuses the step and zero-fills every queued byte; one ordered after a handoff began cannot
 *   recall it. The monitor sees digests, generations and counters, never a key or plaintext.
 * - **Secret use apart from export.** A content export decision is never secret-use authority, and
 *   `checkSecretUse` (secret.ts) never takes one as authority.
 */
import {
  type CallOptions,
  type Clock,
  type ContentRef,
  type Digest,
  type IdSource,
  type RecordRef,
  type Refusal,
  type Result,
  type StreamRef,
  digest,
  err,
  ok,
  randomIds,
  refusal,
  systemClock,
} from "@heniochos/contracts";
import {
  type ContentRelease,
  type DisclosureAuthorized,
  FLOW_LIMITS,
  type GenerationTuple,
} from "@heniochos/contracts/authority";
import type { AppendReceipt, EventDraft, ScopeJournal } from "@heniochos/contracts/run";
import { type FlowSignal, checkSignals, isImmutableContent, restrictVerdict } from "./flow.js";
import type { LocalIdentity } from "./identity.js";
import { AUTHORITY_EVENT_SCHEMAS } from "./kinds.js";

/** L6's C0 defaults: 2 MiB of returned content, 16 KiB a chunk, and a 30-minute expiry at most. */
export const RELEASE_LIMITS = Object.freeze({
  bytes: 2 * 1024 * 1024,
  chunkBytes: 16 * 1024,
  chunks: 128,
  ttlMs: 30 * 60_000,
});
export type ReleaseStep = "dispatch" | "decrypt" | "enqueue" | "handoff";
type Operation = DisclosureAuthorized["operation"];

/** The exact recipient: its identity, its route and, when relevant, the model; a wildcard is never one. `accepts` names the media types its client handles. */
export interface ReleaseRecipient {
  readonly id: string;
  readonly route: string;
  readonly model?: string;
  readonly accepts: readonly string[];
}
export interface ReleaseItem {
  readonly ref: ContentRef;
  readonly mediaType: string;
}
export interface ReleaseLimits {
  readonly bytes: number;
  readonly items: number;
  readonly chunks: number;
}
export interface ReleaseRequest {
  readonly operation: Operation;
  readonly selection: readonly ReleaseItem[];
  readonly recipient: ReleaseRecipient;
  /** A snake_case purpose code; free text never enters the record. */
  readonly purpose: string;
  readonly limits: ReleaseLimits;
  readonly expiresAt: string;
  /** Only an explicit `true` lets plaintext leave. */
  readonly plaintext?: boolean;
  readonly signals?: readonly FlowSignal[];
}
/** A committed decision: its record, and T11's `ContentRelease` when the delivery is plaintext. */
export interface ReleaseDecision {
  readonly body: DisclosureAuthorized;
  readonly record: RecordRef;
  readonly release?: ContentRelease;
}
/** What a use presents: every binding field again, so a change to any one refuses it. */
export interface ReleaseUse {
  readonly selection: readonly ContentRef[];
  readonly recipient: Omit<ReleaseRecipient, "accepts">;
  readonly purpose: string;
  readonly limits: ReleaseLimits;
  readonly expiresAt: string;
}
/** The monitor's whole input: digests, generations, epochs and counters. It never holds a key or a decrypted byte. */
export interface ReleaseCheck {
  readonly step: ReleaseStep;
  readonly decision: DisclosureAuthorized;
  readonly presented: Digest;
  readonly revoked: boolean;
  readonly now: number;
  readonly generation: GenerationTuple;
  readonly recordedEpochs: readonly number[];
  readonly epochs: readonly (number | "erased")[];
  readonly spent: { readonly bytes: number; readonly chunks: number };
  readonly adding: { readonly bytes: number; readonly chunks: number };
}
export type ReleaseMonitor = (check: ReleaseCheck) => Refusal | null;
/** One dispatched use: each step re-checks current authority in the barrier's order. */
export interface ReleaseChannel {
  decrypt(ref: ContentRef, options?: CallOptions): Promise<Result<Uint8Array, Refusal>>;
  /** Takes ownership of `chunk`: it is zero-filled when handed off or purged. */
  enqueue(chunk: Uint8Array): Promise<Result<number, Refusal>>;
  handoff(): Promise<Result<number, Refusal>>;
  /** A reference-only decision's selection, the only thing it lets leave. */
  references(): readonly ContentRef[];
}
export interface ReleaseDeps {
  readonly identity: Pick<LocalIdentity, "authorize">;
  /** The principal's authority journal and the control stream the decisions are recorded on. */
  readonly journal: ScopeJournal;
  readonly stream: StreamRef;
  /** The current generation tuple, and each content item's current epoch or `erased`. */
  readonly generations: {
    current(): GenerationTuple;
    epoch(ref: ContentRef): number | "erased";
  };
  /** The store's controlled decrypt, the only path to plaintext; `authority` never holds its key. */
  readonly decrypt: (
    ref: ContentRef,
    options?: CallOptions,
  ) => Promise<Result<Uint8Array, Refusal>>;
  /** The bounded transport handoff to the recipient. */
  readonly deliver: (recipient: ReleaseUse["recipient"], chunk: Uint8Array) => Promise<void>;
  readonly monitor?: ReleaseMonitor;
  readonly clock?: Clock;
  readonly ids?: IdSource;
}
export interface ContentReleaseAuthority {
  decide(
    credential: unknown,
    request: ReleaseRequest,
    options?: CallOptions,
  ): Promise<Result<ReleaseDecision, Refusal>>;
  /** Dispatch: the use's first current check. */
  open(decision: string, use: ReleaseUse): Promise<Result<ReleaseChannel, Refusal>>;
  /** Revokes in the barrier's order, purging the decision's queued bytes; returns how many chunks were purged. */
  revoke(decision: string): Promise<{ readonly purged: number }>;
  /** Whether a current plaintext export decision covers `ref` for this recipient and route. */
  covers(ref: ContentRef, to: { readonly recipient: string; readonly route: string }): boolean;
}

const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const CODE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u;
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/u;
const refuse = (code: string, reason: string, path: readonly (string | number)[] = []) =>
  err(refusal(code, reason, path));
const sure = (v: unknown): Digest => {
  const d = digest(v);
  if (!d.ok) {
    throw new Error("a release binding is canonical JSON");
  }
  return d.value;
};
const sameTuple = (a: GenerationTuple, b: GenerationTuple): boolean => sure(a) === sure(b);
const recipientDigest = (r: ReleaseUse["recipient"]): Digest =>
  sure({ id: r.id, route: r.route, model: r.model ?? null });
const selectionDigest = (refs: readonly ContentRef[]): Digest => sure(refs);
/** The digest over every binding field (REQ-SEC-713): one changed field gives another digest. */
const bindingOf = (
  d: Pick<
    DisclosureAuthorized,
    "operation" | "principal" | "authSession" | "generation" | "delivery"
  >,
  use: ReleaseUse,
): Digest =>
  sure({
    operation: d.operation,
    principal: d.principal,
    authSession: d.authSession,
    selection: selectionDigest(use.selection),
    recipient: recipientDigest(use.recipient),
    purpose: use.purpose,
    limits: { bytes: use.limits.bytes, items: use.limits.items, chunks: use.limits.chunks },
    expiresAt: use.expiresAt,
    generation: d.generation,
    delivery: d.delivery,
  });

/**
 * The release monitor (REQ-SEC-711, REQ-PLAT-512): pure over its check. Revoked, expired, a moved
 * binding, a moved generation or epoch, a limit passed, or a decrypt under a reference-only decision
 * each refuse; otherwise null.
 */
export function checkRelease(c: ReleaseCheck): Refusal | null {
  const fail = (code: string, reason: string) => refusal(code, reason, ["step", c.step]);
  if (c.revoked) {
    return fail("authority_revoked", "the decision was revoked before this step");
  }
  if (c.now >= Date.parse(c.decision.expiresAt)) {
    return fail("release_expired", "the decision's expiry has passed");
  }
  if (c.presented !== c.decision.binding) {
    return fail("binding_mismatch", "the use does not match every field the decision binds");
  }
  const epochsMoved = c.epochs.some((e, i) => e !== c.recordedEpochs[i]);
  if (!sameTuple(c.generation, c.decision.generation) || epochsMoved) {
    return fail(
      "generation_stale",
      "a generation or a selected item's epoch moved since the decision",
    );
  }
  if (c.step === "decrypt" && c.decision.delivery === "reference-only") {
    return fail("reference_only", "a reference-only decision decrypts nothing");
  }
  const bytes = c.spent.bytes + c.adding.bytes;
  const chunks = c.spent.chunks + c.adding.chunks;
  if (bytes > c.decision.limits.bytes || chunks > c.decision.limits.chunks) {
    return fail("limit_exceeded", "the use passes the decision's byte or chunk limit");
  }
  return null;
}

const isRecipient = (r: unknown): r is ReleaseRecipient => {
  const v = r as Partial<ReleaseRecipient> | null;
  return (
    typeof v?.id === "string" &&
    ID.test(v.id) &&
    typeof v.route === "string" &&
    ID.test(v.route) &&
    (v.model === undefined || (typeof v.model === "string" && ID.test(v.model))) &&
    Array.isArray(v.accepts) &&
    v.accepts.every((a) => typeof a === "string")
  );
};
/** The request's shape: an immutable selection, an exact recipient, a purpose code and finite limits. */
function checkRequest(r: ReleaseRequest, now: number): Refusal | null {
  const items = r.selection;
  const finite = (n: number, max: number) => Number.isSafeInteger(n) && n >= 1 && n <= max;
  const expiry = Date.parse(r.expiresAt);
  const isShaped = items.every((i) => isImmutableContent(i.ref) && typeof i.mediaType === "string");
  const isDistinct = isShaped && new Set(items.map((i) => i.ref.digest)).size === items.length;
  if (items.length === 0 || items.length > FLOW_LIMITS.selection || !isDistinct) {
    return refusal("selection_invalid", "an immutable selection of 1 to 32 distinct items", [
      "selection",
    ]);
  }
  if (!isRecipient(r.recipient)) {
    return refusal("recipient_unbound", "an exact recipient and route; a wildcard is none", [
      "recipient",
    ]);
  }
  if (!CODE.test(r.purpose) || r.purpose.length > 64) {
    return refusal("purpose_invalid", "the purpose is a snake_case code", ["purpose"]);
  }
  if (
    !finite(r.limits.bytes, RELEASE_LIMITS.bytes) ||
    !finite(r.limits.chunks, RELEASE_LIMITS.chunks) ||
    !finite(r.limits.items, FLOW_LIMITS.selection) ||
    r.limits.items < items.length
  ) {
    return refusal("limits_unbounded", "finite byte, item and chunk limits within L6's", [
      "limits",
    ]);
  }
  if (!INSTANT.test(r.expiresAt) || !(expiry > now && expiry <= now + RELEASE_LIMITS.ttlMs)) {
    return refusal("expiry_invalid", "an expiry after now and within 30 minutes", ["expiresAt"]);
  }
  return null;
}

/** A decision's draft on the principal's authority journal. */
const disclosureDraft = (body: DisclosureAuthorized): EventDraft =>
  ({
    kind: "content.disclosure.authorized",
    schema: { ...AUTHORITY_EVENT_SCHEMAS["content.disclosure.authorized"] },
    payload: body,
  }) as unknown as EventDraft;

interface Held {
  readonly decision: ReleaseDecision;
  readonly refs: readonly ContentRef[];
  revoked: boolean;
  readonly queues: Uint8Array[][];
  /** What every channel of the decision has spent: the limits bind the decision, not one use. */
  readonly spent: { bytes: number; chunks: number };
}

/** Principal content release over the principal boundary, the authority journal and the store's controlled decrypt. */
export function createContentRelease(deps: ReleaseDeps): ContentReleaseAuthority {
  const clock = deps.clock ?? systemClock;
  const ids = deps.ids ?? randomIds;
  const monitor = deps.monitor ?? checkRelease;
  const held = new Map<string, Held>();
  let barrier: Promise<unknown> = Promise.resolve();
  /** Runs `step` after every earlier step, alone: revocation and every check share this order. */
  const ordered = <T>(step: () => T | Promise<T>): Promise<T> => {
    const next = barrier.then(step);
    barrier = next.catch(() => undefined);
    return next;
  };
  const purge = (queue: Uint8Array[]): number => {
    const n = queue.length;
    for (const chunk of queue.splice(0)) {
      chunk.fill(0);
    }
    return n;
  };

  const commit = async (body: DisclosureAuthorized, options?: CallOptions) => {
    const expected = await deps.journal.head(deps.stream, options);
    const r = await deps.journal.commit(
      [{ to: { stream: deps.stream, expected }, group: [disclosureDraft(body)] }],
      options,
    );
    if (!r.ok) {
      return null;
    }
    const receipt = r.value[0] as AppendReceipt;
    return { stream: deps.stream, seq: receipt.last, hash: receipt.head.hash } as RecordRef;
  };

  const decide: ContentReleaseAuthority["decide"] = async (credential, request, options) => {
    const subject = deps.identity.authorize(credential, {
      method: request.operation,
      action: request.operation,
    });
    if (!subject.ok) {
      return subject;
    }
    const bad = checkRequest(request, clock.now());
    if (bad) {
      return err(bad);
    }
    const refs = request.selection.map((i) => i.ref);
    if (refs.some((r) => deps.generations.epoch(r) !== r.epoch)) {
      return refuse("generation_stale", "a selected item was erased or re-keyed", ["selection"]);
    }
    const malformed = checkSignals(request.signals);
    if (malformed) {
      return err(malformed);
    }
    const gate = restrictVerdict("permit", request.signals);
    if (gate.verdict !== "permit") {
      return refuse("restricted_by_signal", "a restriction denied the release", ["signals"]);
    }
    const handles = request.selection.every((i) => request.recipient.accepts.includes(i.mediaType));
    const fixed = {
      operation: request.operation,
      principal: subject.value.subject.principal,
      authSession: subject.value.session,
      generation: deps.generations.current(),
      delivery: request.plaintext === true && handles ? "plaintext" : "reference-only",
    } as const;
    const use: ReleaseUse = { ...request, selection: refs };
    const body = {
      decision: ids.next() as DisclosureAuthorized["decision"],
      ...fixed,
      selection: { items: refs.length, digest: selectionDigest(refs) },
      recipient: recipientDigest(request.recipient),
      purpose: request.purpose,
      limits: { ...request.limits },
      expiresAt: request.expiresAt,
      binding: bindingOf(fixed, use),
      signals: [...gate.signals],
    } as DisclosureAuthorized;
    const record = await commit(body, options);
    if (!record) {
      return refuse("release_commit_failed", "the decision was not recorded; nothing is released");
    }
    const release =
      body.delivery === "plaintext"
        ? ({
            plaintext: true,
            recipient: request.recipient.id as ContentRelease["recipient"],
            selection: { kind: "immutable", items: [...refs], digest: body.selection.digest },
            purpose: request.purpose,
            principal: body.principal,
            decision: record,
            retainUntil: body.expiresAt,
            byteCap: body.limits.bytes,
          } as ContentRelease)
        : undefined;
    const decision: ReleaseDecision = Object.freeze({
      body,
      record,
      ...(release ? { release } : {}),
    });
    held.set(body.decision, {
      decision,
      refs,
      revoked: false,
      queues: [],
      spent: { bytes: 0, chunks: 0 },
    });
    return ok(decision);
  };

  const channel = (h: Held, use: ReleaseUse, presented: Digest): ReleaseChannel => {
    const queue: Uint8Array[] = [];
    h.queues.push(queue);
    const spent = h.spent;
    const check = (step: ReleaseStep, adding = { bytes: 0, chunks: 0 }) =>
      monitor({
        step,
        decision: h.decision.body,
        presented,
        revoked: h.revoked,
        now: clock.now(),
        generation: deps.generations.current(),
        recordedEpochs: h.refs.map((r) => r.epoch),
        epochs: h.refs.map((r) => deps.generations.epoch(r)),
        spent: { ...spent },
        adding,
      });
    return Object.freeze({
      decrypt: (ref: ContentRef, options?: CallOptions) =>
        ordered(async (): Promise<Result<Uint8Array, Refusal>> => {
          if (!use.selection.some((r) => r.digest === ref.digest)) {
            return refuse("binding_mismatch", "the item is outside the decision's selection");
          }
          const no = check("decrypt", { bytes: ref.byteLength, chunks: 0 });
          if (no) {
            return err(no);
          }
          spent.bytes += ref.byteLength;
          return deps.decrypt(ref, options);
        }),
      enqueue: (chunk: Uint8Array) =>
        ordered((): Result<number, Refusal> => {
          const no =
            chunk.byteLength > RELEASE_LIMITS.chunkBytes
              ? refusal("limit_exceeded", "a chunk is at most 16 KiB", ["chunk"])
              : check("enqueue", { bytes: 0, chunks: 1 });
          if (no) {
            chunk.fill(0);
            return err(no);
          }
          spent.chunks += 1;
          queue.push(chunk);
          return ok(queue.length);
        }),
      handoff: () =>
        ordered(async (): Promise<Result<number, Refusal>> => {
          const no = check("handoff");
          if (no) {
            purge(queue);
            return err(no);
          }
          const out = queue.splice(0);
          for (const chunk of out) {
            await deps.deliver(use.recipient, chunk);
            chunk.fill(0);
          }
          return ok(out.length);
        }),
      references: () => (h.decision.body.delivery === "reference-only" ? [...h.refs] : []),
    });
  };

  const api: ContentReleaseAuthority = {
    decide,
    open: (id: string, use: ReleaseUse) =>
      ordered((): Result<ReleaseChannel, Refusal> => {
        const h = held.get(id);
        if (!h) {
          return refuse("release_undecided", "no recorded decision has this id", ["decision"]);
        }
        const presented = bindingOf(h.decision.body, use);
        const no = monitor({
          step: "dispatch",
          decision: h.decision.body,
          presented,
          revoked: h.revoked,
          now: clock.now(),
          generation: deps.generations.current(),
          recordedEpochs: h.refs.map((r) => r.epoch),
          epochs: h.refs.map((r) => deps.generations.epoch(r)),
          spent: { ...h.spent },
          adding: { bytes: 0, chunks: 0 },
        });
        return no ? err(no) : ok(channel(h, use, presented));
      }),
    revoke: (id: string) =>
      ordered(() => {
        const h = held.get(id);
        if (!h) {
          return { purged: 0 };
        }
        h.revoked = true;
        return { purged: h.queues.reduce((n, q) => n + purge(q), 0) };
      }),
    covers(ref, to) {
      const now = clock.now();
      return [...held.values()].some(
        (h) =>
          !h.revoked &&
          h.decision.body.operation === "content.export" &&
          h.decision.release?.recipient === to.recipient &&
          h.decision.body.recipient === recipientDigest({ id: to.recipient, route: to.route }) &&
          now < Date.parse(h.decision.body.expiresAt) &&
          sameTuple(deps.generations.current(), h.decision.body.generation) &&
          h.refs.some((r) => r.digest === ref.digest && deps.generations.epoch(r) === r.epoch),
      );
    },
  };
  return Object.freeze(api);
}
