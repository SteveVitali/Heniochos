// The effects part's conformance kit, T28's slice (SD-048; ADR-101, ADR-127, ADR-128). S2 adopts the
// smallest adopter over the bare loop: a `beforeTool` hook that admits each tool's effect spec, derives
// the call's delivery record and takes the next attempt from the durable count. S3 runs T28's store-free
// cases; those over a ledger store run in the package suite until T73 (D-T28-3).
// Its construction is the attempt cap over the run's injected `LedgerReader`, refused without the
// reader or the cap. The EffectGate is T37's, and T73 completes the kit with the crash matrix, so a
// stage this slice gives nothing for is not-run, never a pass. CI-11a runs it from a
// transpiled copy, so it imports only public entry points (S1).
import { type JsonObject, type RunRef, keyedDigest, refusal } from "@heniochos/contracts";
import type { EffectSpec } from "@heniochos/contracts/run";
import {
  type AttemptCapConfig,
  type AttemptCapDeps,
  admitAttempt,
  createAttemptCap,
  effectDelivery,
  keyForwarding,
} from "@heniochos/effects";
import type { KitAdoption, LoopSeams, StandaloneKit } from "@heniochos/testkit";
import { EFFECTS_CASES } from "./cases.js";

const RUN = {
  scope: { deployment: "local", tenant: "local", store: "local", storeEpoch: 0 },
  run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61",
} as RunRef;
const SPEC = { class: "idempotent", idempotency: "key", boundary: "external" } as EffectSpec;

/** The smallest adopter: each call is admitted with its key and plan, at the attempt its durable count allows. */
function adopt(seams: LoopSeams): KitAdoption {
  let ordinal = 0;
  return {
    attach: {
      beforeTool: async (call) => {
        ordinal += 1;
        const args = keyedDigest(new Uint8Array(32).fill(7), call.args);
        const delivery = args.ok
          ? effectDelivery({ runId: RUN.run, effect: ordinal, argsDigest: args.value, spec: SPEC })
          : args;
        if (!delivery.ok) {
          return delivery.error;
        }
        const next = await admitAttempt(seams.reader, RUN, ordinal, delivery.value.recovery);
        if (next.kind === "capped") {
          return refusal("attempt_cap_reached", "the effect's durable attempts reached its cap");
        }
        return keyForwarding(SPEC) === "required"
          ? { ...call, args: { ...call.args, idempotencyKey: delivery.value.key } as JsonObject }
          : call;
      },
    },
  };
}

export const kit: StandaloneKit<AttemptCapConfig, AttemptCapDeps> = {
  part: "effects",
  tier: "C0",
  config: { maxAttempts: 3 },
  deps: (seams) => ({ reader: seams.reader }),
  construct: (config, deps) => createAttemptCap(config, deps),
  required: { config: ["maxAttempts"], seams: ["reader"] },
  adopt,
  scenarios: EFFECTS_CASES,
};
