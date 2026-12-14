/**
 * The public ModelClient-wrapper seam (SD-188; ADR-171; spec §3.4.1 deterministic elicitation,
 * G0-01t; INJ-10f's in-process responses). A leg harness scripts what a call's provider answers: a
 * tool call (a protected-file edit, say), a malformed tool call, or any provider response, each as a
 * recorded exchange served in-process. The scripted call runs the real path, the client's gate,
 * the backend's mapping and the normalizer, so it reaches the consumer as the typed events a real
 * answer would produce; it never reaches a network or a provider. A `scripted_response` warning
 * follows its `start`, an in-memory event only: no run record holds it. With `{ adapter: "scripted" }`
 * the scripted call's `start` carries the wrapper's own identity as its `adapter`, which the call's
 * `model.call.requested` records, so the run names the script by call and attempt (REQ-KRN-317,
 * REQ-ARCH-1301; ADR-392). Upstream faults, INJ-10f's 529 with `retry-after` among them, are
 * SD-190's fault hop (T59): this seam refuses them.
 */
import { type JsonObject, RefusedError, digest, refusal, unwrap } from "@heniochos/contracts";
import type { ModelClient, ModelEvent, ModelRequest } from "@heniochos/contracts/model";
import { type ModelClientConfig, type ModelClientDeps, createModelClient } from "./client.js";
import {
  EXCHANGE_FORMAT,
  type RecordedExchange,
  checkExchange,
  eventChunks,
  replayExchanges,
} from "./exchange.js";
import { WIRE_VERSION } from "./wire.js";

/** One scripted answer: the call (and attempt) it answers, and the exchange served for it. */
export interface ScriptStep {
  readonly call: number;
  readonly attempt?: number;
  readonly response: RecordedExchange;
}
/**
 * The identity a scripted call's `start` carries as its `adapter`: `"backend"` (the default) the wrapped
 * backend's, so its events equal an unscripted call's but for the warning; `"scripted"` the wrapper's
 * own, `@heniochos/model#scriptModelClient` at the package's version, its digest over the backend's.
 */
export interface ScriptModelOptions {
  readonly adapter?: "backend" | "scripted";
}
/** The scripted identity's kind: the wrapper's own export. */
const SCRIPTED_KIND = "@heniochos/model#scriptModelClient";

/**
 * A synthetic Anthropic Messages exchange answering with one tool call (`tool_use` stop). The
 * argument string is sent exactly as given, so a malformed one stays malformed. `usage` is the raw
 * usage the harness declares for the scripted answer; without it the call's usage stays missing,
 * never zero. Its `output_tokens` is also the `message_delta`'s usage, and `message_stop` ends the
 * stream, as model-aisdk's backend (the composed run's) needs to finish it (ADR-392). The other event
 * and field names are the wire tables' (`@heniochos/model/wire`).
 */
export function scriptedToolCall(input: {
  readonly call: string;
  readonly name: string;
  readonly argumentsJson: string;
  readonly model: string;
  readonly usage?: JsonObject;
}): RecordedExchange {
  return {
    format: EXCHANGE_FORMAT,
    dialect: "anthropic-messages",
    provenance: { kind: "synthetic", basis: "scripted tool call (SD-188)" },
    request: { method: "POST", path: "/v1/messages", headers: {} },
    response: {
      status: 200,
      headers: { "content-type": "text/event-stream" },
      chunks: eventChunks([
        {
          event: "message_start",
          data: {
            type: "message_start",
            message: { model: input.model, ...(input.usage ? { usage: input.usage } : {}) },
          },
        },
        {
          event: "content_block_start",
          data: {
            type: "content_block_start",
            index: 0,
            content_block: { type: "tool_use", id: input.call, name: input.name, input: {} },
          },
        },
        {
          event: "content_block_delta",
          data: {
            type: "content_block_delta",
            index: 0,
            delta: { type: "input_json_delta", partial_json: input.argumentsJson },
          },
        },
        {
          event: "message_delta",
          data: {
            type: "message_delta",
            delta: { stop_reason: "tool_use" },
            ...(input.usage?.output_tokens === undefined
              ? {}
              : { usage: { output_tokens: input.usage.output_tokens } }),
          },
        },
        { event: "message_stop", data: { type: "message_stop" } },
      ]),
    },
  };
}

/**
 * Wraps the client `createModelClient(config, deps)` builds: a call a step names is answered by its
 * exchange through a client over the same backend and an in-process replay; every other call goes to
 * the real transport. A step with status 529 or a `retry-after` header is refused at construction
 * (`fault_hop_not_scripted`), and so is an exchange that fails `checkExchange`. The warning that
 * follows a scripted call's `start` is in memory only; `options.adapter: "scripted"` names the call
 * in its `model.call.requested` instead, by the scripted identity (REQ-KRN-317).
 */
export function scriptModelClient(
  config: ModelClientConfig,
  deps: ModelClientDeps,
  steps: readonly ScriptStep[],
  options: ScriptModelOptions = {},
): ModelClient {
  for (const [i, s] of steps.entries()) {
    const bad = checkExchange(s.response);
    if (bad) {
      throw new RefusedError(
        "model",
        refusal(bad.code, bad.reason, ["steps", i, "response", ...(bad.path ?? [])]),
      );
    }
    const headers = Object.keys(s.response.response.headers).map((h) => h.toLowerCase());
    if (s.response.response.status === 529 || headers.includes("retry-after")) {
      throw new RefusedError(
        "model",
        refusal(
          "fault_hop_not_scripted",
          "an upstream fault with retry-after is the egress fault hop's (SD-190), not a scripted response",
          ["steps", i],
        ),
      );
    }
  }
  const real = createModelClient(config, deps);
  // Built after the real client, which refuses a backend that states no implementation digest.
  const identity = { kind: SCRIPTED_KIND, version: WIRE_VERSION } as const;
  const named: ModelClientConfig =
    options.adapter === "scripted"
      ? {
          ...config,
          backend: {
            ...config.backend,
            identity: {
              ...identity,
              implDigest: unwrap(
                digest({ ...identity, backend: config.backend.identity }),
                "model",
              ),
            },
          },
        }
      : config;
  const stepFor = (r: ModelRequest) =>
    steps.find((s) => s.call === r.call && (s.attempt === undefined || s.attempt === r.attempt));
  return {
    capabilities: (model, options) => real.capabilities(model, options),
    estimate: (request) => real.estimate(request),
    async *stream(request, call, options): AsyncGenerator<ModelEvent> {
      const step = stepFor(request);
      if (!step) {
        // The real stream returns nothing, so neither does this one.
        yield* real.stream(request, call, options);
        return;
      }
      const scripted = createModelClient(named, {
        ...deps,
        fetch: replayExchanges([step.response]).fetch,
      });
      for await (const e of scripted.stream(request, call, options)) {
        yield e;
        if (e.type === "start") {
          yield {
            type: "warning",
            warning: {
              code: "scripted_response",
              detail: { call: request.call, attempt: request.attempt },
            },
          };
        }
      }
    },
  };
}
