/**
 * The backend plug-in point and the declared-knob registry (SD-085, SD-087; ADR-167, ADR-169;
 * REQ-KRN-300, -312; K4 §3.3, §3.8, §3.15). A backend renders one request in its dialect, sends it
 * through the transport the client hands it, exactly once, and reports what the provider sent as
 * `BackendPart`s: raw facts, never values it normalized itself. The client owns everything else:
 * the dispatch gate, the credential, the request digest, the normalized events and the records.
 * `providerOptions` keys are the backend's declared knobs; anything else is refused.
 */
import {
  type JsonObject,
  type JsonValue,
  type Refusal,
  type Result,
  check,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  type ComponentIdentity,
  type KnobRegistration,
  knobParity,
} from "@heniochos/contracts/compose";
import type { CallContent, ModelRequest } from "@heniochos/contracts/model";
import type { ModelDialect, RawFailure } from "./dialects.js";

/** A part of one provider answer, as the backend read it. */
export type BackendPart =
  /** The message opened: the model the provider reported and the usage it sent so far (Anthropic `message_start`). */
  | { readonly type: "message"; readonly responseModel?: string; readonly usage?: JsonObject }
  /** A content block opened at the provider's index. `other` is a block the dialect does not map at C0. */
  | {
      readonly type: "block";
      readonly block: number;
      readonly kind: "text" | "reasoning" | "tool" | "other";
      readonly call?: string;
      readonly name?: string;
      readonly input?: JsonValue;
      readonly label?: string;
    }
  | {
      readonly type: "text" | "reasoning" | "continuation" | "tool_input";
      readonly block: number;
      readonly delta: string;
    }
  /** The message-level stop: the raw stop value, its detail and the usage sent with it (Anthropic `message_delta`). */
  | {
      readonly type: "stop";
      readonly raw?: string;
      readonly detail?: JsonObject;
      readonly usage?: JsonObject;
    }
  /** A provider or transport failure; `body` is the provider's error text, which the client redacts and captures. */
  | { readonly type: "failure"; readonly failure: RawFailure; readonly body?: string }
  /** A request the backend cannot carry, found before it sent anything. */
  | { readonly type: "refused"; readonly refusal: Refusal }
  /** A provider payload as read, forwarded only with `capture.raw`. */
  | { readonly type: "raw"; readonly value: JsonValue };

/** What the client hands a backend for one attempt. */
export interface BackendContext {
  /** The client's dispatch gate. One call per attempt: a second is refused. */
  readonly fetch: typeof fetch;
  /** Where the request goes: the endpoint's base URL, or a brokered handle's route. */
  readonly baseUrl: string;
  /** `providerOptions` read through the backend's registry, with declared defaults applied. */
  readonly knobs: JsonObject;
  /** Declares content the backend adds beyond the request (a knob's rendering, a profile rule); it is listed on `start`. */
  declare(kind: string, value: JsonValue): void;
  /** A warning about the request as rendered (a setting not applied); before dispatch it rides on `start`. */
  warn(code: string, detail?: JsonObject): void;
  /** Reads stored continuation data back for a replayed reasoning block. */
  readonly content?: CallContent;
  readonly signal: AbortSignal;
}

/** A dialect backend: its identity, its declared transport and knobs, and one attempt per `open`. */
export interface ModelBackend {
  /** `AdapterIdentity` (K4 §3.3; K7 §4.3): kind, version and the required implementation digest. */
  readonly identity: ComponentIdentity;
  readonly dialect: ModelDialect;
  /** The request headers the backend sends besides the credential slot; the gate refuses any other. */
  readonly headers: readonly string[];
  /** The header a credential goes in; the gate sets it at dispatch and strips any value the backend set. */
  readonly credentialSlot: string;
  /** The `providerOptions` keys the backend accepts, each a declared knob (K7 §5.6). */
  readonly knobs: KnobRegistration;
  /** A typed refusal for a request the backend cannot carry, checked before anything is rendered or sent. */
  check(request: ModelRequest, knobs: JsonObject): Refusal | undefined;
  open(request: ModelRequest, context: BackendContext): AsyncIterable<BackendPart>;
}

/** A registration with no knobs: nothing in `providerOptions` is accepted. */
export const NO_KNOBS: KnobRegistration = Object.freeze({
  knobs: Object.freeze([]),
  readers: Object.freeze({}),
  effectTests: Object.freeze([]),
});

/**
 * Reads `providerOptions` through a backend's knob registration (SD-087; REQ-KRN-312): every key a
 * declared knob, refused `knob_undeclared` otherwise; every value inside its knob's schema, refused
 * `knob_value_invalid` otherwise; each unset knob at its declared default. Nothing undeclared passes.
 */
export function readProviderOptions(
  registration: KnobRegistration,
  options: ModelRequest["providerOptions"],
): Result<JsonObject, Refusal> {
  if (knobParity(registration).length > 0) {
    return err(
      refusal(
        "knob_registration_invalid",
        "a backend's knobs each have a reader and an effect test",
        ["knobs"],
      ),
    );
  }
  const given = (options ?? {}) as JsonObject;
  const declared = new Map(registration.knobs.map((k) => [k.name, k]));
  for (const key of Object.keys(given)) {
    if (!declared.has(key)) {
      return err(
        refusal("knob_undeclared", "every providerOptions key is a declared knob", [
          "providerOptions",
          key,
        ]),
      );
    }
  }
  const out: Record<string, JsonValue> = {};
  for (const k of registration.knobs) {
    const read = registration.readers[k.name] as (c: JsonObject) => JsonValue | undefined;
    const value = read(given);
    if (value !== undefined && !check(k.schema, value).ok) {
      return err(
        refusal("knob_value_invalid", "a knob's value is inside its declared schema", [
          "providerOptions",
          k.name,
        ]),
      );
    }
    out[k.name] = value === undefined ? (k.default as JsonValue) : value;
  }
  return ok(out);
}
