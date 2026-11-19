/**
 * The validating sink (SD-056; ADR-104): the ledger's append-time validation in front of any
 * `EventSink`, which is how a hand-rolled loop adopts the registry before T23's store exists. It
 * loads the kind registry once, at construction, with the adopter's own `_` kinds, and refuses a
 * commit group whose draft fails validation; a refused group never reaches the inner sink, so it
 * writes nothing.
 */
import {
  type EventCorrelation,
  type JsonSchema,
  type KindSpec,
  type ProducerRef,
  RefusedError,
  refusal,
  requireSeams,
  validateConfig,
} from "@heniochos/contracts";
import type { AppendError, AppendReceipt, EventSink } from "@heniochos/contracts/run";
import { validateGroup } from "./append.js";
import { type KindRegistry, type Tier, loadKindRegistry } from "./registry.js";

const PART = "ledger";
export interface ValidatingSinkConfig {
  /** The producer every draft is appended under. */
  readonly producer: ProducerRef;
  /** The run's conversation. */
  readonly conversation: string;
  readonly correlate?: EventCorrelation;
  readonly tier?: Tier;
  /** The adopter's own `_<owner>.<noun>.<verb>` kinds. */
  readonly extensions?: readonly KindSpec[];
}
export interface ValidatingSinkDeps {
  readonly sink: EventSink;
}
const SCHEMA: JsonSchema = {
  type: "object",
  required: ["producer", "conversation"],
  additionalProperties: false,
  properties: {
    producer: { type: "object", required: ["part"] },
    conversation: { type: "string", minLength: 1 },
    correlate: { type: "object" },
    tier: { enum: ["C0", "C1", "C2", "C3"] },
    extensions: { type: "array", items: { type: "object" } },
  },
};

/** The thrown form of an `AppendError`: its reason (or code), its rule and the field, at the draft's index. */
const thrown = (e: AppendError): RefusedError =>
  e.code === "refused"
    ? new RefusedError(
        PART,
        refusal(e.reason, e.detail.reason, ["group", e.index, ...(e.detail.path ?? [])]),
      )
    : new RefusedError(PART, refusal(e.code, "the append was refused"));

/** An `EventSink` that validates each commit group before `deps.sink` sees it, and exposes the registry it loaded. */
export function createValidatingSink(
  config: ValidatingSinkConfig,
  deps: ValidatingSinkDeps,
): EventSink & { readonly registry: KindRegistry } {
  const c = validateConfig<ValidatingSinkConfig>(PART, SCHEMA, config);
  requireSeams(PART, deps, ["sink"]);
  const registry = loadKindRegistry({ tier: c.tier ?? "C0", extensions: c.extensions ?? [] });
  const context = {
    registry,
    producer: c.producer,
    conversation: c.conversation,
    ...(c.correlate ? { correlate: c.correlate } : {}),
  };
  return {
    registry,
    append(group, options): Promise<AppendReceipt> {
      const checked = validateGroup(group, context);
      return checked.ok ? deps.sink.append(group, options) : Promise.reject(thrown(checked.error));
    },
  };
}
