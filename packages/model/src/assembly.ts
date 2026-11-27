/**
 * `withRequestChain` (SD-145; REQ-DX-146; U1 §5.4; K7 §3.3): the model part's binder from an `Assembly`.
 * It wraps a `ModelClient` so every streamed request first passes the `model/request@1` stages in their
 * sorted order. Pure: it reads the chain once; nothing runs until a stream is pulled. The capabilities
 * and the estimate are the client's own, over the request as the caller gives it.
 */
import { type Assembly, SLOT_KEYS } from "@heniochos/contracts/compose";
import type { ModelClient, ModelRequest } from "@heniochos/contracts/model";

/** `model` with the assembly's request chain in front of each stream (REQ-DX-146). */
export function withRequestChain(model: ModelClient, assembly: Assembly): ModelClient {
  const chain = assembly.chain<ModelRequest, ModelRequest>(SLOT_KEYS.modelRequest);
  return {
    capabilities: (ref, options) => model.capabilities(ref, options),
    estimate: (request) => model.estimate(request),
    async *stream(request, call, options) {
      yield* model.stream(await chain(request, options), call, options);
    },
  };
}
