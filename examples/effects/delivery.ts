// Adopting the `effects` part's delivery vocabulary with no other Heniochos part: before each tool call,
// a hand-rolled loop has the registry rule admit the tool's effect spec (an `idempotent` tool without a
// mode is refused), derives the call's delivery record (its idempotency key bound to the argument
// digest, and its recovery plan) and takes the next attempt from the durable count of the run's
// dispatch markers, so a call cut off before its outcome still counts against the cap. A `key`-mode
// tool receives the key to forward to its target. No kernel, composer or server is loaded. The loop
// that also adopts `ledger`, with every call one durable effect through the gate, is on the part's
// docs page (R3 §3.5; packages/effects/README.md), and the part's kit runs it.
import {
  type JsonObject,
  type Refusal,
  type RunRef,
  keyedDigest,
  refusal,
} from "@heniochos/contracts";
import type { EffectSpec, LedgerReader } from "@heniochos/contracts/run";
import { admitAttempt, effectDelivery, keyForwarding } from "@heniochos/effects";

interface Call {
  readonly call: string;
  readonly name: string;
  readonly args: JsonObject;
}
const RUN = {
  scope: { deployment: "local", tenant: "local", store: "local", storeEpoch: 0 },
  run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60",
} as RunRef;
/** The loop's tools, each with its effect spec; an unlisted tool is `irreversible`. */
const SPECS: Readonly<Record<string, EffectSpec>> = {
  send_email: { class: "idempotent", idempotency: "key", boundary: "external" } as EffectSpec,
};
const UNLISTED = { class: "irreversible", idempotency: "none", boundary: "external" } as EffectSpec;
const ARGS_KEY = new Uint8Array(32).fill(7);

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export async function adopt(seams: {
  readonly reader: LedgerReader;
}): Promise<{ readonly attach: { beforeTool(call: Call): Promise<Call | Refusal> } }> {
  let ordinal = 0;
  const beforeTool = async (call: Call): Promise<Call | Refusal> => {
    const spec = SPECS[call.name] ?? UNLISTED;
    ordinal += 1;
    const args = keyedDigest(ARGS_KEY, call.args);
    if (!args.ok) {
      return args.error;
    }
    const delivery = effectDelivery({
      runId: RUN.run,
      effect: ordinal,
      argsDigest: args.value,
      spec,
    });
    if (!delivery.ok) {
      return delivery.error;
    }
    const next = await admitAttempt(seams.reader, RUN, ordinal, delivery.value.recovery);
    if (next.kind === "capped") {
      return refusal("attempt_cap_reached", "the effect's durable attempts reached its cap");
    }
    return keyForwarding(spec) === "required"
      ? { ...call, args: { ...call.args, idempotencyKey: delivery.value.key } }
      : call;
  };
  const probe = await beforeTool({
    call: "c-1",
    name: "send_email",
    args: { to: "a@example.com" },
  });
  if ("code" in probe || probe.args["idempotencyKey"] === undefined) {
    throw new Error("a key-mode call is admitted with its key");
  }
  return { attach: { beforeTool } };
}
