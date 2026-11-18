/**
 * The ledger-event envelope (SD-027; ADR-034; REQ-ARCH-107), C0 slice: X1's `RecordEnvelope`
 * (X1:76) with R2's reserved attributes (R2 §3.3 `attrs`, §3.5). `resource`, `provenance` and
 * `profile` are always present in a stored envelope: an attribute the producer did not supply is
 * recorded as `unknown`, and `not-applicable` is a distinct, explicit statement (A3 §7.3). Neither
 * is ever `0` or an empty value, and no attribute holds a bare number: a resource dimension is an
 * `accounting.Quantity`, whose absence is stated, never zero. X1's `evidence` member is the fact's
 * mediation evidence (REQ-ARCH-203; D-T5-5; ADR-057), added under the same schema id. Off the export
 * map; the public types are derived by the schema pipeline (ADR-023).
 */
import { Type } from "typebox";
import { identifierPatterns } from "../identifiers.js";
import { mediationEvidence } from "./evidence.js";
import { ID_PATTERN, digest, eventSeq, id, immutableRef, instant, object, recordRef, schemaRef, streamRef } from "./identity.js";
import { QuantitySchema } from "./pairs.js";

const absence = () => [Type.Literal("unknown"), Type.Literal("not-applicable")] as const;
/** T3's `accounting.Quantity` members, nested without its schema id. */
const quantity = () => Type.Union(QuantitySchema.anyOf);

/** Resource usage the event accounts for, by dimension id; each dimension a stated quantity. */
const resource = () => Type.Union([...absence(), object({ quantities: Type.Record(Type.String({ pattern: ID_PATTERN }), quantity(), { additionalProperties: false, minProperties: 1 }) })]);
/** The records the event's facts or content derive from. */
const provenance = () => Type.Union([...absence(), object({ sources: Type.Array(recordRef(), { minItems: 1 }) })]);
/** The harness profile that conditioned the fact (A3 F16's "profile reference"). */
const profile = () => Type.Union([...absence(), object({ ref: immutableRef() })]);

const reserved = ($id?: string) => object({ resource: resource(), provenance: provenance(), profile: profile() }, $id);
export const ReservedAttributesSchema = reserved("heniochos/reserved-attributes@1");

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
    producer: id("part-instance"),
    causes: Type.Array(recordRef()),
    evidence: mediationEvidence(),
    attrs: reserved(),
    payload: Type.Unknown(),
  },
  "heniochos/event-envelope@1",
);

export const envelopeSources = { ReservedAttributes: ReservedAttributesSchema, EventEnvelope: EventEnvelopeSchema } as const;
