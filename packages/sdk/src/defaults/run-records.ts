/**
 * The composed run's sandbox records (D-T46-7; D-T87a-6; ADR-301). The sandbox core's recorder maps
 * each fact to its kind and commits it on the run before the core answers:
 * - an admission is `sandbox.probe.recorded`, and a placement's reference `sandbox.session.created`
 *   (sandbox's draft builders);
 * - a materialised workspace is `sandbox.workspace.materialized`;
 * - a refused weakening is authority's `authority.decision.recorded` deny with the refusal's code
 *   (D-T31-4's form), appended through the run's writer, never the part sink, which takes only the
 *   sandbox's own kinds.
 * The sandbox's kinds, and the fence recorder's, go through the run's part sink, except while the
 * completion section is open: then the kernel's part sink waits on that section, so they go through
 * the writer `opened` handed over, as the validator's own records do.
 */
import type { RecordRef, RunRef } from "@heniochos/contracts";
import type { WorkspaceMaterializedBody } from "@heniochos/contracts/compute";
import type { AppendReceipt, EventDraft, EventSink, RunWriter } from "@heniochos/contracts/run";
import { weakeningDecisionDraft } from "@heniochos/authority";
import {
  type SandboxAdmission,
  type SandboxFact,
  type SandboxRecorder,
  probeRecordedDraft,
  placementCreatedDraft,
} from "@heniochos/sandbox";

/** The committed body schema of `sandbox.workspace.materialized`, by id and its committed file's digest (a test holds it equal). */
const MATERIALIZED = Object.freeze({
  id: "heniochos/workspace-materialized@1",
  digest: "sha256:180896c265324efa6f43d23ab7fdd8cd5f1af1c658a4b04d6c8ae8b96f2c5b2e",
} as const);

/** Where the run's sandbox records go: the part sink, or the handed writer while the completion section is open. */
export interface RunRecordRoute {
  /** The run's part sink, which appends once the header commits (T64a). */
  readonly sink: EventSink;
  /** The writer `opened` handed over, once the header committed. */
  readonly writer: () => RunWriter | undefined;
  /** Whether the records take the handed writer: in the completion section or the start's wrap. */
  readonly completing: () => boolean;
}

const refOf = (run: RunRef, receipt: AppendReceipt): RecordRef =>
  ({ stream: { kind: "run", ref: run }, seq: receipt.last, hash: receipt.head.hash }) as RecordRef;

/** The sink the sandbox's own kinds take on `run`: the part sink, or the handed writer while the completion section is open. */
export function recordSink(route: RunRecordRoute): EventSink {
  return {
    append(group, options) {
      const writer = route.writer();
      return route.completing() && writer
        ? writer.append(group, options)
        : route.sink.append(group, options);
    },
  };
}

/** The sandbox core's recorder over `run`: each fact committed as its kind, answered with its record. */
export function runRecorder(run: RunRef, route: RunRecordRoute): SandboxRecorder {
  const sink = recordSink(route);
  const admissions = new Map<string, SandboxAdmission>();
  const commit = async (to: EventSink, draft: EventDraft) => refOf(run, await to.append([draft]));
  return async (fact: SandboxFact): Promise<RecordRef> => {
    switch (fact.kind) {
      case "admission": {
        const draft = probeRecordedDraft(fact.admission);
        if (!draft.ok) {
          throw new RangeError(draft.error.reason);
        }
        const ref = await commit(sink, draft.value);
        admissions.set(fact.admission.placement, fact.admission);
        return ref;
      }
      case "reference": {
        const admission = admissions.get(fact.reference.placement);
        if (!admission) {
          throw new RangeError("a placement's reference follows its recorded admission");
        }
        return commit(sink, placementCreatedDraft(fact.reference, admission));
      }
      case "materialized":
        return commit(sink, {
          kind: "sandbox.workspace.materialized",
          schema: { ...MATERIALIZED },
          payload: fact.body satisfies WorkspaceMaterializedBody,
        } as unknown as EventDraft);
      case "weakening-refused": {
        const writer = route.writer();
        if (!writer) {
          throw new RangeError("a weakening is refused on a run whose header committed");
        }
        return commit(
          writer,
          weakeningDecisionDraft({
            request: fact.mode === "invalid" ? "invalid" : "weaker-mode",
            ...(fact.mode === "invalid" ? {} : { mode: fact.mode }),
            acknowledged: fact.acknowledged,
            refusal: fact.refusal,
          }),
        );
      }
    }
  };
}
