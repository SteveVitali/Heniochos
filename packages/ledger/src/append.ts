/**
 * Envelope and identity validation at append (SD-056; ADR-104; REQ-RUN-200, REQ-RUN-111,
 * REQ-RUN-211, REQ-RUN-216, REQ-RUN-223, REQ-POS-1407; R2 §3.1's boundary rule). The ledger
 * validates the envelope, not the payload's meaning: the kind is an exact loaded entry, durable,
 * appended under its owner and at a supported version; the draft has no member beyond the envelope's
 * (so no random per-event id); the run-local ordinals, causes, attributes, producer and correlation
 * keys are well formed; the body is JSON metadata within its cap, carrying captured content and media
 * only by reference in its declared slots (an extension kind's body otherwise opaque, REQ-RUN-215);
 * and provider identifiers stay `surface` fields, never join keys. Each refusal is an `AppendError` naming the draft's index, the rule and the field, never the
 * content. The commit path's checks (header order, intent uniqueness, reference resolution) are T23's.
 */
import {
  type EventCorrelation,
  type EventScope,
  type JsonValue,
  type ProducerRef,
  type RecordRef,
  type Refusal,
  type ReservedAttributes,
  type Result,
  type SchemaRef,
  canonicalize,
  checkIJson,
  err,
  findCredentials,
  identifierPatterns,
  ok,
  refusal,
  reserveAttributes,
} from "@heniochos/contracts";
import type { AppendError } from "@heniochos/contracts/run";
import type { KindRegistry, LoadedKind } from "./registry.js";

/** What the writer supplies for every draft it appends: the registry, its producer, the run's conversation and its correlation keys. */
export interface AppendContext {
  readonly registry: KindRegistry;
  readonly producer: ProducerRef;
  readonly conversation: string;
  readonly correlate?: EventCorrelation;
  /** The store's per-record limit, which also bounds the work validation does on a body. */
  readonly maxRecordBytes?: number;
}
/**
 * The number of values in `v` read as a tree, each shared object counted at every occurrence, in
 * time linear in its distinct objects: each object's count is kept once. A cycle counts once here,
 * and `checkIJson` refuses it after.
 */
function treeSize(v: unknown, sizes: Map<object, number>, path: Set<object>): number {
  if (typeof v !== "object" || v === null) {
    return 1;
  }
  const known = sizes.get(v);
  if (known !== undefined || path.has(v)) {
    return known ?? 1;
  }
  path.add(v);
  let n = 1;
  for (const x of Object.values(v)) {
    n += treeSize(x, sizes, path);
  }
  path.delete(v);
  sizes.set(v, n);
  return n;
}
/** A draft that passed validation: the envelope members the ledger records, before the store assigns stream, position, chain, commit and time. */
export interface AdmittedDraft {
  readonly kind: LoadedKind;
  readonly schema: SchemaRef;
  readonly version: number;
  readonly producer: ProducerRef;
  readonly scope: EventScope;
  readonly correlate?: EventCorrelation;
  readonly causes: readonly RecordRef[];
  readonly attrs: ReservedAttributes;
  readonly payload: JsonValue;
}

type RefusalReason = Extract<AppendError, { readonly code: "refused" }>["reason"];
type Path = readonly (string | number)[];
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const PART = /^(?:[a-z][a-z0-9]*(?:-[a-z0-9]+)*|_[a-z0-9][a-z0-9-]*(?:\.[a-z0-9][a-z0-9-]*)*)$/u;
const VERSION = /^[0-9]+\.[0-9]+\.[0-9]+(?:[-+][0-9A-Za-z.-]+)?$/u;
const SCHEMA_ID = new RegExp(identifierPatterns.schemaId, "u");
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const DRAFT_MEMBERS = ["schema", "kind", "scope", "causes", "attrs", "payload"];
const SCOPE_MEMBERS = ["turn", "step", "effect", "childRun"];
const CORRELATE_MEMBERS = ["principal", "experiment", "cell", "trial", "case"];
const ATTRS = ["resource", "provenance", "profile"];
/** Members that hold captured content (REQ-RUN-223, REQ-RUN-210): error bodies, command lines, paths, arguments and outputs. */
export const CONTENT_FIELDS: readonly string[] = [
  "errorBody",
  "commandLine",
  "command",
  "argv",
  "args",
  "arguments",
  "path",
  "paths",
  "cwd",
  "output",
  "outputs",
  "stdout",
  "stderr",
];
/** Provider and participant identifiers (R2 §3.5): unique only within their producer, recorded as `surface` fields. */
export const PROVIDER_ID_FIELDS: readonly string[] = [
  "toolCallId",
  "threadId",
  "sessionId",
  "generationId",
];

const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const refused = (
  index: number,
  reason: RefusalReason,
  code: string,
  why: string,
  path: Path = [],
): Result<never, AppendError> =>
  err({ code: "refused", reason, index, detail: refusal(code, why, path) });
const ordinal = (v: unknown): boolean => Number.isSafeInteger(v) && (v as number) >= 1;
const isContentRef = (v: unknown): boolean =>
  isObject(v) &&
  v.digestDomain === "keyed-content@1" &&
  typeof v.digest === "string" &&
  /^hmac-sha256:[0-9a-f]{64}$/u.test(v.digest);
const isMediaRef = (v: unknown): boolean =>
  isObject(v) &&
  typeof v.mediaType === "string" &&
  isContentRef(v.content) &&
  Object.keys(v).length === 2;
const isBinary = (v: unknown): boolean => v instanceof ArrayBuffer || ArrayBuffer.isView(v);
const INLINE_MEDIA = /^data:[^,]*;base64,/iu;

/** The schema version an event is written at: the major of its schema id (`heniochos/<name>@<major>`), or null. */
export function schemaVersion(id: unknown): number | null {
  if (typeof id !== "string" || !SCHEMA_ID.test(id)) {
    return null;
  }
  const major = Number(id.slice(id.lastIndexOf("@") + 1));
  return Number.isSafeInteger(major) ? major : null;
}

const POINTER = /^(?:\/(?:[^~/]|~[01])+)+$/u;
/** The unescaped tokens of a structural position, a JSON Pointer (RFC 6901) whose `*` matches one array index; null when it is malformed or empty, the whole body (T56a; ADR-207). */
export function parsePosition(pointer: unknown): readonly string[] | null {
  if (typeof pointer !== "string" || !POINTER.test(pointer)) {
    return null;
  }
  return pointer
    .slice(1)
    .split("/")
    .map((t) => t.replaceAll("~1", "/").replaceAll("~0", "~"));
}
const atPosition = (path: Path, tokens: readonly string[]): boolean =>
  path.length === tokens.length &&
  tokens.every((t, i) => (t === "*" ? typeof path[i] === "number" : String(path[i]) === t));

/**
 * Findings for captured content carried as metadata (REQ-RUN-223, REQ-POS-1407), empty when the body
 * is clean: inline binary, a declared slot holding an inline value, a reference outside the kind's
 * closed slot list, and, unless `opaque`, a content field (error body, command line, path, argument,
 * output) or a base64 data URI held inline. A slot holds a `ContentRef`, or a `MediaRef` for non-text
 * media. An extension kind's body is opaque at append (REQ-RUN-215): only its structure and its own
 * declared slots are checked. The conformance kit runs the full check and fails a kind with a finding.
 *
 * `positions` are the kind's structural positions (T56a; ADR-207): only the exact member each names
 * skips the content-field name check, and its value is still walked, so inline binary, inline media, a
 * stray reference and a content field inside it are still found. A malformed position skips nothing.
 * The walk is linear. Below a path that is no proper prefix of a declared position, the verdict does
 * not depend on where an object sits, so such an object is walked once, at its first and strictest
 * occurrence (a global seen-set). Only an object on the way to a declared position is walked again at
 * each occurrence, and the ancestor chain stops a cycle.
 */
export function checkMetadataBody(
  body: unknown,
  slots: readonly string[],
  options: { readonly opaque?: boolean; readonly positions?: readonly string[] } = {},
): readonly Refusal[] {
  const interpret = options.opaque !== true;
  const positions = (options.positions ?? [])
    .map(parsePosition)
    .filter((p): p is readonly string[] => p !== null);
  const declared = (at: Path): boolean => positions.some((p) => atPosition(at, p));
  const prefix = (at: Path): boolean =>
    positions.some((p) => at.length < p.length && atPosition(at, p.slice(0, at.length)));
  const out: Refusal[] = [];
  const ancestors = new Set<object>();
  const seen = new WeakSet<object>();
  const visit = (v: unknown, path: (string | number)[]): void => {
    if (isBinary(v)) {
      out.push(
        refusal(
          "inline_binary",
          "binary content is never inline; it is stored and referenced",
          path,
        ),
      );
    } else if (typeof v === "string") {
      if (interpret && INLINE_MEDIA.test(v)) {
        out.push(
          refusal(
            "inline_media",
            "media is carried by artifact reference, never as a data URI",
            path,
          ),
        );
      }
    } else if (Array.isArray(v) || isObject(v)) {
      if (ancestors.has(v)) {
        return;
      }
      if (!prefix(path)) {
        if (seen.has(v)) {
          return;
        }
        seen.add(v);
      }
      ancestors.add(v);
      if (Array.isArray(v)) {
        for (const [i, x] of v.entries()) {
          if (isContentRef(x) || isMediaRef(x)) {
            out.push(
              refusal(
                "slot_undeclared",
                "content is referenced only from the kind's declared content slots",
                [...path, i],
              ),
            );
          } else {
            visit(x, [...path, i]);
          }
        }
      } else {
        for (const [key, value] of Object.entries(v)) {
          const at = [...path, key];
          if (isBinary(value)) {
            out.push(
              refusal(
                "inline_binary",
                "binary content is never inline; it is stored and referenced",
                at,
              ),
            );
          } else if ((isContentRef(value) || isMediaRef(value)) && !slots.includes(key)) {
            out.push(
              refusal(
                "slot_undeclared",
                "content is referenced only from the kind's declared content slots",
                at,
              ),
            );
          } else if (isContentRef(value) || isMediaRef(value)) {
            // A reference in a declared slot is what the kind allows; it is not visited.
          } else if (slots.includes(key)) {
            out.push(
              refusal(
                "slot_inline",
                "a content slot holds a content reference, never the content",
                at,
              ),
            );
          } else if (interpret && CONTENT_FIELDS.includes(key) && !declared(at)) {
            out.push(
              refusal(
                "content_field_inline",
                "error bodies, command lines, paths, arguments and outputs are content, never metadata",
                at,
              ),
            );
          } else {
            visit(value, at);
          }
        }
      }
      ancestors.delete(v);
    }
  };
  visit(body, []);
  return out;
}

/**
 * Findings for a provider or participant identifier used as anything but a `surface` field (REQ-RUN-200):
 * one outside a `surface` object, or one whose value is reused as a join key (a correlation key, the
 * child run, or a body's `callId` or `correlationId`).
 */
export function checkJoinKeys(
  body: unknown,
  scope: Partial<EventScope> = {},
  correlate: EventCorrelation = {},
): readonly Refusal[] {
  const out: Refusal[] = [];
  const surface = new Set<string>();
  const keys: [unknown, Path][] = [
    [scope.childRun, ["scope", "childRun"]],
    ...Object.entries(correlate).map(([k, v]): [unknown, Path] => [v, ["correlate", k]]),
  ];
  const visit = (v: unknown, path: (string | number)[], inSurface: boolean): void => {
    if (Array.isArray(v)) {
      v.forEach((x, i) => visit(x, [...path, i], inSurface));
    } else if (isObject(v)) {
      for (const [key, value] of Object.entries(v)) {
        if (PROVIDER_ID_FIELDS.includes(key) && !inSurface) {
          out.push(
            refusal(
              "provider_id_outside_surface",
              "a provider or participant identifier is a surface field",
              [...path, key],
            ),
          );
        }
        if (inSurface && typeof value === "string") {
          surface.add(value);
        }
        if (key === "callId" || key === "correlationId") {
          keys.push([value, ["payload", ...path, key]]);
        }
        visit(value, [...path, key], inSurface || key === "surface");
      }
    }
  };
  visit(body, [], false);
  for (const [value, path] of keys) {
    if (typeof value === "string" && surface.has(value)) {
      out.push(
        refusal(
          "provider_id_as_join_key",
          "a provider or participant identifier is never a join key",
          path,
        ),
      );
    }
  }
  return out;
}

function checkProducer(p: unknown): Refusal | null {
  if (!isObject(p) || typeof p.part !== "string" || !PART.test(p.part)) {
    return refusal("producer_invalid", "the producer names its part, or an extension's _<owner>", [
      "producer",
      "part",
    ]);
  }
  for (const key of Object.keys(p)) {
    if (!["part", "instance", "version", "participant"].includes(key)) {
      return refusal(
        "member_unknown",
        "the producer carries part, instance, version and participant only",
        ["producer", key],
      );
    }
  }
  for (const key of ["instance", "participant"]) {
    if (p[key] !== undefined && !(typeof p[key] === "string" && ID.test(p[key]))) {
      return refusal("producer_invalid", "an instance or participant reference is a bounded id", [
        "producer",
        key,
      ]);
    }
  }
  if (p.version !== undefined && !(typeof p.version === "string" && VERSION.test(p.version))) {
    return refusal("producer_invalid", "the producer's version is a semantic version", [
      "producer",
      "version",
    ]);
  }
  return null;
}

/** Validates one draft of a commit group (at `index`) against the registry and the writer's context. */
export function validateDraft(
  draft: unknown,
  context: AppendContext,
  index = 0,
): Result<AdmittedDraft, AppendError> {
  const invalid = (code: string, why: string, path: Path) =>
    refused(index, "envelope_invalid", code, why, path);
  const producer = checkProducer(context.producer);
  if (producer) {
    return refused(index, "envelope_invalid", producer.code, producer.reason, producer.path);
  }
  if (typeof context.conversation !== "string" || !ID.test(context.conversation)) {
    return invalid("scope_invalid", "the run's conversation is a bounded id", [
      "scope",
      "conversation",
    ]);
  }
  const correlate = context.correlate ?? {};
  for (const [k, v] of Object.entries(correlate)) {
    if (!CORRELATE_MEMBERS.includes(k) || typeof v !== "string" || !ID.test(v)) {
      return invalid(
        "correlate_invalid",
        "correlation keys are principal, experiment, cell, trial and case, each a bounded id",
        ["correlate", k],
      );
    }
  }
  if (!isObject(draft)) {
    return invalid("draft_invalid", "a draft is an object", []);
  }
  for (const key of Object.keys(draft)) {
    if (!DRAFT_MEMBERS.includes(key)) {
      return invalid(
        "member_unknown",
        "a draft carries only the envelope's members; an event has no id of its own",
        [key],
      );
    }
  }
  const schema = draft.schema;
  if (
    !isObject(schema) ||
    typeof schema.id !== "string" ||
    !SCHEMA_ID.test(schema.id) ||
    typeof schema.digest !== "string" ||
    !DIGEST.test(schema.digest) ||
    Object.keys(schema).length !== 2
  ) {
    return invalid("schema_invalid", "the schema is a registered schema id and its digest", [
      "schema",
    ]);
  }
  const admitted = context.registry.admit(draft.kind);
  if (!admitted.ok) {
    return refused(index, "unknown_kind", admitted.error.code, admitted.error.reason, ["kind"]);
  }
  const kind = admitted.value;
  if (kind.durability === "ephemeral") {
    return refused(
      index,
      "ephemeral_kind",
      "ephemeral_kind",
      "an ephemeral kind is published on P-live only, never appended",
      ["kind"],
    );
  }
  const part = context.producer.part;
  if (
    kind.ownerPart.startsWith("_")
      ? part !== kind.ownerPart
      : part !== kind.ownerPart && !part.startsWith("_")
  ) {
    return refused(
      index,
      "owner_mismatch",
      "owner_mismatch",
      "a kind is appended by its owner's producer, or a hand-rolled loop's",
      ["producer", "part"],
    );
  }
  const version = schemaVersion(schema.id) as number;
  if (!kind.versions.includes(version)) {
    return refused(
      index,
      "version_unsupported",
      version > Math.max(...kind.versions) ? "version_newer" : "version_unlisted",
      "the event's schema version is not one the kind registers",
      ["schema", "id"],
    );
  }
  const scope = draft.scope ?? {};
  if (!isObject(scope)) {
    return invalid("scope_invalid", "the scope holds the run-local ordinals", ["scope"]);
  }
  for (const [k, v] of Object.entries(scope)) {
    if (!SCOPE_MEMBERS.includes(k)) {
      return invalid("member_unknown", "the scope holds turn, step, effect and childRun only", [
        "scope",
        k,
      ]);
    }
    if (k === "childRun" ? !(typeof v === "string" && ID.test(v)) : !ordinal(v)) {
      return invalid(
        "scope_invalid",
        "turn, step and effect are run-local ordinals from 1; a child run is its id",
        ["scope", k],
      );
    }
  }
  const causes = draft.causes ?? [];
  if (!Array.isArray(causes)) {
    return invalid("causes_invalid", "causes are record references", ["causes"]);
  }
  for (const [i, c] of causes.entries()) {
    if (
      !isObject(c) ||
      !isObject(c.stream) ||
      !ordinal(c.seq) ||
      typeof c.hash !== "string" ||
      !DIGEST.test(c.hash)
    ) {
      return invalid("causes_invalid", "a cause names its stream, position and hash", [
        "causes",
        i,
      ]);
    }
  }
  const attrs = draft.attrs ?? {};
  if (!isObject(attrs)) {
    return invalid("attrs_invalid", "the attributes are resource, provenance and profile", [
      "attrs",
    ]);
  }
  for (const k of Object.keys(attrs)) {
    if (!ATTRS.includes(k)) {
      return invalid("member_unknown", "the attributes are resource, provenance and profile", [
        "attrs",
        k,
      ]);
    }
  }
  const content = checkMetadataBody(draft.payload, kind.contentSlots, {
    opaque: kind.ownerPart.startsWith("_"),
    positions: kind.structuralPositions,
  });
  if (content.length) {
    return refused(
      index,
      "content_inline",
      (content[0] as Refusal).code,
      (content[0] as Refusal).reason,
      ["payload", ...((content[0] as Refusal).path ?? [])],
    );
  }
  // Every later step walks the body as a tree, so a body whose shared sub-objects expand past the
  // cap is refused first, in time linear in its distinct objects: a value takes at least one
  // canonical byte, so such a body is over the cap anyway (T72; ADR-245).
  const values = treeSize(draft.payload, new Map(), new Set());
  if (values > kind.maxBodyBytes || values > (context.maxRecordBytes ?? values)) {
    const record = values <= kind.maxBodyBytes;
    return refused(
      index,
      "body_too_large",
      record ? "record_over_limit" : "body_too_large",
      record
        ? "the record exceeds the store's per-record limit"
        : "the body's canonical bytes exceed the kind's cap",
      ["payload"],
    );
  }
  const json = checkIJson(draft.payload);
  if (!json.ok) {
    return invalid("payload_not_json", "the body is I-JSON metadata", [
      "payload",
      ...(json.error[0]?.path ?? []),
    ]);
  }
  const joins = checkJoinKeys(json.value, scope as Partial<EventScope>, correlate);
  if (joins.length) {
    return invalid(
      (joins[0] as Refusal).code,
      (joins[0] as Refusal).reason,
      (joins[0] as Refusal).path ?? [],
    );
  }
  const text = canonicalize(json.value);
  if (!text.ok) {
    return invalid("payload_not_canonical", "the body has a canonical JSON form", [
      "payload",
      ...(text.error.path ?? []),
    ]);
  }
  // The persistence policy excludes secret values (REQ-SCOPE-320): a body matching the credential-pattern set writes nothing.
  if (findCredentials(text.value).length) {
    return refused(
      index,
      "content_inline",
      "secret_value_inline",
      "a secret value is never persisted; it is redacted at capture or held by the keystore",
      ["payload"],
    );
  }
  if (new TextEncoder().encode(text.value).length > kind.maxBodyBytes) {
    return refused(
      index,
      "body_too_large",
      "body_too_large",
      "the body's canonical bytes exceed the kind's cap",
      ["payload"],
    );
  }
  return ok({
    kind,
    schema: schema as unknown as SchemaRef,
    version,
    producer: context.producer,
    scope: { conversation: context.conversation, ...scope } as EventScope,
    ...(context.correlate ? { correlate: context.correlate } : {}),
    causes: causes as RecordRef[],
    attrs: reserveAttributes(attrs as Partial<ReservedAttributes>),
    payload: json.value,
  });
}

/** Validates a commit group: every draft, in order; the first refusal refuses the whole group, which writes nothing. */
export function validateGroup(
  group: readonly unknown[],
  context: AppendContext,
): Result<readonly AdmittedDraft[], AppendError> {
  if (group.length === 0) {
    return refused(
      0,
      "envelope_invalid",
      "group_empty",
      "a commit group holds at least one draft",
      [],
    );
  }
  const out: AdmittedDraft[] = [];
  for (const [i, d] of group.entries()) {
    const r = validateDraft(d, context, i);
    if (!r.ok) {
      return r;
    }
    out.push(r.value);
  }
  return ok(out);
}
