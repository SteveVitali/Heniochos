/**
 * The contract registry's entry shapes (SD-029, SD-177; ADR-036, ADR-037) and the glossary's
 * (SD-030; ADR-038). Every entry is generated from an adopted source row and names it in `sources`
 * (`<path>:<line>`). A `KindSpec` field the adopted rows do not state is `unknown`, never a guessed
 * or zero value: its owner states it when it registers the kind's schema, and T21 refuses to load a
 * kind whose required field is still unknown. Off the export map; types derived by the pipeline.
 */
import { type TSchema, Type } from "typebox";
import { identifierPatterns } from "../identifiers.js";
import { literals, object, safeUInt } from "./identity.js";

const sources = () =>
  Type.Array(Type.String({ pattern: "^[^\\s:]+:[1-9][0-9]*$" }), { minItems: 1 });
const text = () => Type.String({ minLength: 1 });
const unknownOr = <T extends TSchema>(t: T) => Type.Union([t, Type.Literal("unknown")]);

/** One event kind of the kind table (R2 §3.3 `KindSpec`; X1 §11 `EventSpec`). */
export const KindSpecSchema = object(
  {
    kind: Type.String({ pattern: identifierPatterns.eventKind }),
    prefix: text(),
    owner: text(),
    category: literals([
      "durable-event",
      "ephemeral-delta",
      "durability-discriminated",
      "historical-projection",
    ] as const),
    durability: literals(["durable", "ephemeral", "unknown"] as const),
    streams: unknownOr(Type.Array(literals(["run", "control", "recovery"] as const))),
    status: text(),
    versions: unknownOr(
      Type.Array(Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }), { minItems: 1 }),
    ),
    retention: literals(["replay", "audit", "eval", "debug", "none", "unknown"] as const),
    contentSlots: unknownOr(Type.Array(text())),
    maxBodyBytes: unknownOr(safeUInt()),
    tier: literals(["C0", "C1", "C2", "C3", "unknown"] as const),
    intent: unknownOr(Type.Boolean()),
    sources: sources(),
    /**
     * The body positions of the policy-derived scope members the ledger's content-field name check
     * skips (T56a; ADR-207): each a JSON Pointer (RFC 6901) to the colliding member itself, its only
     * wildcard `*` for one array index. Only REQ-SEC-223's six authority kinds state it; a kind without
     * it has none. The binary, inline-media and slot checks still run on each member's value.
     */
    structuralPositions: Type.Optional(
      Type.Array(Type.String({ pattern: "^(?:/(?:[^~/]|~[01])+)+$" }), {
        minItems: 1,
        uniqueItems: true,
      }),
    ),
  },
  "heniochos/kind-spec@1",
);

/** A spelling the event registry refuses as a kind: an alias, a removed proposal, a method or a payload path. */
export const KindMigrationSchema = object(
  {
    spelling: text(),
    classification: literals([
      "payload-path",
      "legacy-shorthand",
      "legacy-alias",
      "rejected-event",
      "principal-action",
      "unregistered-display-term",
      "public-method",
    ] as const),
    mapping: text(),
    sources: sources(),
  },
  "heniochos/kind-migration@1",
);

/** One value of a closed domain, kept with the note that declares it (`qualifier`, the note id). */
export const ValueEntrySchema = object(
  {
    domain: text(),
    value: text(),
    role: literals(["reason", "action", "value"] as const),
    qualifier: text(),
    source: text(),
    sources: sources(),
  },
  "heniochos/value-entry@1",
);

/** One registered action, method or feature name. */
export const RegistryEntrySchema = object(
  {
    name: text(),
    registry: literals(["action", "method", "feature"] as const),
    sources: sources(),
  },
  "heniochos/registry-entry@1",
);

/** A glossary term and its definition (spec D.1, A3 §7.1). */
export const GlossaryTermSchema = object(
  { term: text(), definition: text(), owner: text(), sources: sources() },
  "heniochos/glossary-term@1",
);
/** A banned, qualified or rejected form (spec D.1, A3 §7.2 and §7.4), with its rule as the source states it. */
export const GlossaryFormSchema = object(
  { form: text(), rule: text(), useInstead: Type.String(), sources: sources() },
  "heniochos/glossary-form@1",
);

export const registrySources = {
  KindSpec: KindSpecSchema,
  KindMigration: KindMigrationSchema,
  ValueEntry: ValueEntrySchema,
  RegistryEntry: RegistryEntrySchema,
  GlossaryTerm: GlossaryTermSchema,
  GlossaryForm: GlossaryFormSchema,
} as const;
