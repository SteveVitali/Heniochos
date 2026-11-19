/**
 * The producer-side commit-group rule (REQ-RUN-204; R2 §3.5 "Commit groups"; ADR-113): every event
 * that must precede an external action (model dispatch, tool dispatch, exec, notification, a reply
 * to a participant) is in a group that is durable before the action starts, and the events emitted
 * between two external actions are one commit group. `traceActions` records a producer's appends and
 * actions over any `EventSink`; `checkActionBoundaries` judges the trace. A producer's kit runs both.
 */
import { type Refusal, refusal } from "@heniochos/contracts";
import type { EventSink } from "@heniochos/contracts/run";

/** One step of a producer's trace: an append began or became durable, or an external action started. */
export type ActionStep =
  | { readonly kind: "append" | "durable"; readonly group: number }
  | { readonly kind: "action"; readonly name: string };

/** A sink that records each append's start and durable return, and the producer's `action` calls. */
export function traceActions(sink: EventSink): {
  readonly sink: EventSink;
  action(name: string): void;
  trace(): readonly ActionStep[];
} {
  const steps: ActionStep[] = [];
  let groups = 0;
  return {
    sink: {
      async append(group, options) {
        const n = (groups += 1);
        steps.push({ kind: "append", group: n });
        const receipt = await sink.append(group, options);
        steps.push({ kind: "durable", group: n });
        return receipt;
      },
    },
    action: (name) => void steps.push({ kind: "action", name }),
    trace: () => [...steps],
  };
}

/**
 * Findings for a trace, empty when it keeps the rule: `action_before_durable` for an action started
 * while an earlier append was not yet durable, and `group_split` for a second group between two
 * actions (or before the first, or after the last).
 */
export function checkActionBoundaries(trace: readonly ActionStep[]): readonly Refusal[] {
  const out: Refusal[] = [];
  const pending = new Set<number>();
  let since = 0;
  for (const [i, s] of trace.entries()) {
    if (s.kind === "append") {
      pending.add(s.group);
      if ((since += 1) > 1) {
        out.push(
          refusal("group_split", "the events between two external actions are one commit group", [
            i,
          ]),
        );
      }
    } else if (s.kind === "durable") {
      pending.delete(s.group);
    } else {
      if (pending.size) {
        out.push(
          refusal(
            "action_before_durable",
            "an external action starts only after the group before it is durable",
            [i],
          ),
        );
      }
      since = 0;
    }
  }
  return out;
}
