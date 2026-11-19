/**
 * The `instructions` part's records (T53; SD-134; K5 §3.2–§3.3, §7; REQ-KRN-701, -705, -719): K5's
 * `InstructionSet` over T12's `InstructionItem`, and the bounded bodies of the five registered
 * `instruction.*` kinds the part writes at C0 (X1r1 canonical-event-registry.csv:3222–3267, owner
 * `instructions`). Paths and instruction text are captured content, never metadata: a body names a
 * source by its opaque id and version digest, and content only from its declared slots. Every string
 * and array in a body is bounded (ADR-105). Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { FlowIntegritySchema } from "./flow.js";
import { instructionItem } from "./harness.js";
import { contentRef, digest, id, immutableRef, literals, object, safeUInt } from "./identity.js";

const code = () => Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$", maxLength: 64 });
const source = () => id("instruction-source");
const origin = () => literals(["repository", "principal"] as const);
const channel = () => Type.String({ pattern: "^[a-z0-9][a-z0-9._/-]{0,127}$" });
/** A compile-time version binding (REQ-KRN-719): the subject, the channel it was resolved from and the exact version, never re-resolved on resume. */
const versionBinding = () =>
  object({
    subject: literals(["prompt", "skill-catalogue", "memory-snapshot"] as const),
    channel: channel(),
    version: digest(),
  });
const ACTIONS = ["read", "write", "delete", "rename", "execute"] as const;

/**
 * K5's `InstructionSet`, the ordered instruction set a run binds (REQ-KRN-701): each entry is an
 * `InstructionItem` with its origin, its trust (the flow label's integrity) and the label itself as
 * captured content; the workspace decision seen at compile, which never changes a repository entry's
 * trust (REQ-SEC-328); and every compile-time version binding. Its digest enters the source
 * configuration and the plan identity.
 */
export const InstructionSetSchema = object(
  {
    items: Type.Array(
      object({
        item: instructionItem(),
        origin: origin(),
        integrity: Type.Union(FlowIntegritySchema.anyOf),
        label: contentRef(),
      }),
    ),
    profile: immutableRef(),
    workspace: literals(["trusted", "untrusted", "unknown"] as const),
    bindings: Type.Array(versionBinding()),
  },
  "heniochos/instruction-set@1",
);

/** `instruction.discovered`: the set a run bound, by digest and stored copy, and every file it loaded or excluded, by id and version (REQ-SCOPE-206). */
export const InstructionDiscoveredBodySchema = object(
  {
    set: digest(),
    stored: contentRef(),
    loaded: Type.Array(
      object({
        id: source(),
        version: digest(),
        origin: origin(),
        required: Type.Boolean(),
        state: literals(["bound", "excluded"] as const),
        reason: Type.Optional(code()),
      }),
      { maxItems: 80 },
    ),
    bindings: Type.Array(versionBinding(), { maxItems: 16 }),
  },
  "heniochos/instruction/discovered@1",
);
/** `instruction.selected`: one action's applicability receipt, the sources in precedence order with the targets (by index) each one covers. */
export const InstructionSelectedBodySchema = object(
  {
    set: digest(),
    action: literals(ACTIONS),
    targets: Type.Integer({ minimum: 1, maximum: 16 }),
    selected: Type.Array(
      object({
        id: source(),
        version: digest(),
        rank: safeUInt(),
        covers: Type.Array(Type.Integer({ minimum: 0, maximum: 15 }), { maxItems: 16 }),
      }),
      { maxItems: 80 },
    ),
  },
  "heniochos/instruction/selected@1",
);
/** `instruction.revealed`: already-bound bytes, named by the plan and set that bound them (REQ-KRN-705); it has no member for new content. */
export const InstructionRevealedBodySchema = object(
  { plan: digest(), set: digest(), id: source(), version: digest(), content: contentRef() },
  "heniochos/instruction/revealed@1",
);
/** `instruction.change_observed`: changed, added or removed guidance, pending the next run and never applied to this one (REQ-KRN-705). */
export const InstructionChangeObservedBodySchema = object(
  {
    set: digest(),
    change: literals(["changed", "added", "removed"] as const),
    id: source(),
    bound: Type.Optional(digest()),
    pending: Type.Optional(contentRef()),
  },
  "heniochos/instruction/change-observed@1",
);
/** `instruction.suppressed`: a bound source withdrawn at once (revoked, expired or erased); a required one makes the next dependent use refuse. */
export const InstructionSuppressedBodySchema = object(
  {
    set: digest(),
    id: source(),
    version: digest(),
    reason: literals(["revoked", "expired", "erased"] as const),
    required: Type.Boolean(),
  },
  "heniochos/instruction/suppressed@1",
);

export const instructionSources = {
  InstructionSet: InstructionSetSchema,
  InstructionDiscoveredBody: InstructionDiscoveredBodySchema,
  InstructionSelectedBody: InstructionSelectedBodySchema,
  InstructionRevealedBody: InstructionRevealedBodySchema,
  InstructionChangeObservedBody: InstructionChangeObservedBodySchema,
  InstructionSuppressedBody: InstructionSuppressedBodySchema,
} as const;
