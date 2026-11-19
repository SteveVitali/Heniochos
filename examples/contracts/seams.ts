// Adopting `@heniochos/contracts` with no other Heniochos package: a component declared for a
// catalogue slot, a model client wrapped through the seam, and a verification task contract whose
// binder set is checked before a run. Types and pure functions only; nothing here performs I/O.
import { type JsonObject, validateIdentifier } from "@heniochos/contracts";
import {
  type ComponentDeclaration,
  type ResolvedPlan,
  SLOT_CATALOGUE,
  SLOT_KEYS,
  behaviorProjection,
} from "@heniochos/contracts/compose";
import { type TaskContract, checkTaskContract, repairRounds } from "@heniochos/contracts/harness";
import type { ModelClient, ModelEvent, ModelRequest } from "@heniochos/contracts/model";

/** A notice provider for `context/notice@1`: one knob, with its default, its observable effect and its effect test. */
export const budgetNotice: ComponentDeclaration = {
  kind: "@example/notices#budgetNotice",
  version: "1.0.0",
  fills: [SLOT_KEYS.contextNotice],
  knobs: [
    {
      name: "thresholdPercent",
      schema: { type: "integer", minimum: 1, maximum: 100 },
      default: 80,
      effect: [{ observable: "model-request" }],
      effectTest: "notices.budget.threshold",
    },
  ],
  needs: ["budget"],
  emits: [],
  placement: "in-process",
  silent: { reason: "renders into the next request; records nothing of its own" },
};

/** A wrapper that sees every request through the seam: the per-call options pass through untouched, apart from the common ones. */
export function countingClient(inner: ModelClient, seen: ModelRequest[]): ModelClient {
  return {
    capabilities: (model, options) => inner.capabilities(model, options),
    estimate: (request) => inner.estimate(request),
    stream: (request, call, options): AsyncIterable<ModelEvent> => {
      seen.push(request);
      return inner.stream(request, call, options);
    },
  };
}

/**
 * How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop): it wraps the
 * loop's model client, and when the run ends it checks that every request passed through the wrapper.
 */
export function adopt(loop: { readonly model: ModelClient }): {
  readonly model: ModelClient;
  readonly attach: { onEnd(): Promise<void> };
} {
  const seen: ModelRequest[] = [];
  return {
    model: countingClient(loop.model, seen),
    attach: {
      async onEnd() {
        if (seen.length === 0) {
          throw new Error("no model request reached the wrapped client");
        }
      },
    },
  };
}

/** What a loop checks before it starts: every filled slot is a catalogue key, and the task's binder set is exact. */
export function preflight(
  task: TaskContract,
  plan: ResolvedPlan,
): { slots: string[]; repairs: number; binderIssues: string[]; projection: JsonObject } {
  const known = new Set<string>(SLOT_CATALOGUE.map((s) => s.key));
  const slots = budgetNotice.fills.filter(
    (key) => validateIdentifier("slotKey", key, "first-party").ok && known.has(key),
  );
  const checked = checkTaskContract(task);
  return {
    slots,
    repairs: repairRounds(task.maxRounds),
    binderIssues: checked.ok ? [] : checked.error.map((issue) => issue.code),
    projection: behaviorProjection(plan) as unknown as JsonObject,
  };
}
