/**
 * The ledger-event envelope (SD-027; ADR-034; REQ-ARCH-107), C0 slice: X1's `RecordEnvelope`
 * (X1:76) with R2's reserved attributes (R2 §3.3 `attrs`, §3.5). `resource`, `provenance` and
 * `profile` are always present in a stored envelope: an attribute the producer did not supply is
 * recorded as `unknown`, and `not-applicable` is a distinct, explicit statement (A3 §7.3). Neither
 * is ever `0` or an empty value, and no attribute holds a bare number: a resource dimension is an
 * `accounting.Quantity`, whose absence is stated, never zero. X1's `evidence` member is the fact's
 * mediation evidence (REQ-ARCH-203; D-T5-5; ADR-057), added under the same schema id. T21 adds, under
 * the same id (ADR-034's consequence; ADR-104), the `producer` reference (REQ-RUN-216), the scope ids
 * and run-local ordinals (REQ-RUN-111, REQ-RUN-200) and the optional correlation keys. An event's
 * identity is its stream and `seq`; it carries no random per-event id. Off the export map; the public
 * types are derived by the schema pipeline (ADR-023).
 */
import { Type } from "typebox";
import { identifierPatterns } from "../identifiers.js";
import { mediationEvidence } from "./evidence.js";
import {
  ID_PATTERN,
  contentRef,
  digest,
  eventSeq,
  id,
  immutableRef,
  instant,
  object,
  ordinal,
  recordRef,
  schemaRef,
  streamRef,
} from "./identity.js";
import { QuantitySchema } from "./pairs.js";

const absence = () => [Type.Literal("unknown"), Type.Literal("not-applicable")] as const;
/** T3's `accounting.Quantity` members, nested without its schema id. */
const quantity = () => Type.Union(QuantitySchema.anyOf);

/** Resource usage the event accounts for, by dimension id; each dimension a stated quantity. */
const resource = () =>
  Type.Union([
    ...absence(),
    object({
      quantities: Type.Record(Type.String({ pattern: ID_PATTERN }), quantity(), {
        additionalProperties: false,
        minProperties: 1,
      }),
    }),
  ]);
/** The records the event's facts or content derive from. */
const provenance = () =>
  Type.Union([...absence(), object({ sources: Type.Array(recordRef(), { minItems: 1 }) })]);
/** The harness profile that conditioned the fact (A3 F16's "profile reference"). */
const profile = () => Type.Union([...absence(), object({ ref: immutableRef() })]);

const reserved = ($id?: string) =>
  object({ resource: resource(), provenance: provenance(), profile: profile() }, $id);
export const ReservedAttributesSchema = reserved("heniochos/reserved-attributes@1");

/** A first-party part id, or an extension owner `_<npm scope without @>` or `_<reverse-DNS name>` (REQ-RUN-215). */
export const PRODUCER_PART_PATTERN =
  "^(?:[a-z][a-z0-9]*(?:-[a-z0-9]+)*|_[a-z0-9][a-z0-9-]*(?:\\.[a-z0-9][a-z0-9-]*)*)$";
/**
 * Who appended the fact (REQ-RUN-216; R2 §3.3 `ProducerRef`): the part, the K7 component instance when
 * the producer is a composed component, its version and any participant reference.
 */
export const producerRef = ($id?: string) =>
  object(
    {
      part: Type.String({ pattern: PRODUCER_PART_PATTERN, maxLength: 128 }),
      instance: Type.Optional(id("component-instance")),
      version: Type.Optional(
        Type.String({
          pattern: "^[0-9]+\\.[0-9]+\\.[0-9]+(?:[-+][0-9A-Za-z.-]+)?$",
          maxLength: 64,
        }),
      ),
      participant: Type.Optional(id("participant")),
    },
    $id,
  );
export const ProducerRefSchema = producerRef("heniochos/producer-ref@1");
/** The run-local ordinals a producer assigns from the folded state (R2 §3.5): turn, step, effect, and a child run's id. */
export const ordinals = () => ({
  turn: Type.Optional(ordinal()),
  step: Type.Optional(ordinal()),
  effect: Type.Optional(ordinal()),
  childRun: Type.Optional(id("run")),
});
/** The fact's scope ids (REQ-RUN-111): its run's conversation and the run-local ordinals. */
export const eventScope = ($id?: string) =>
  object({ conversation: id("conversation"), ...ordinals() }, $id);
export const EventScopeSchema = eventScope("heniochos/event-scope@1");
/** Optional correlation keys a wide-row projection denormalizes (REQ-RUN-111; R2 §3.5 `correlate`). */
export const eventCorrelation = ($id?: string) =>
  object(
    {
      principal: Type.Optional(id("principal")),
      experiment: Type.Optional(id("experiment")),
      cell: Type.Optional(id("cell")),
      trial: Type.Optional(id("trial")),
      case: Type.Optional(id("case")),
    },
    $id,
  );
export const EventCorrelationSchema = eventCorrelation("heniochos/event-correlation@1");
/** Non-text media (images, files, audio) by artifact reference, never inline (REQ-POS-1407). */
export const MediaRefSchema = object(
  {
    mediaType: Type.String({ pattern: "^[a-z]+/[a-z0-9][a-z0-9.+-]*$", maxLength: 127 }),
    content: contentRef(),
  },
  "heniochos/media-ref@1",
);

export const EventEnvelopeSchema = object(
  {
    schema: schemaRef(),
    kind: Type.String({ pattern: identifierPatterns.eventKind }),
    stream: streamRef(),
    seq: eventSeq(),
    previous: digest(),
    hash: digest(),
    commit: id("commit"),
    at: instant(),
    producer: producerRef(),
    scope: eventScope(),
    correlate: Type.Optional(eventCorrelation()),
    causes: Type.Array(recordRef()),
    evidence: mediationEvidence(),
    attrs: reserved(),
    payload: Type.Unknown(),
  },
  "heniochos/event-envelope@1",
);

export const envelopeSources = {
  ReservedAttributes: ReservedAttributesSchema,
  ProducerRef: ProducerRefSchema,
  EventScope: EventScopeSchema,
  EventCorrelation: EventCorrelationSchema,
  MediaRef: MediaRefSchema,
  EventEnvelope: EventEnvelopeSchema,
} as const;
