/**
 * The composed run's approval waits (T94j deliverable 5; D-T57-5's and D-T65-5's composition halves;
 * REQ-KRN-122, REQ-POS-118; ADR-316). `KernelDeps.approvals` on every composed run, built in `buildRun`
 * so a start and a resume both carry it:
 * - `suspend` is `ledger`'s `approvalWait` over the ask's committed approval request, in a
 *   `suspendedDraft` with the run's counters folded from its record. With no approval route serving the
 *   run (no channel), it refuses, so the kernel denies the call: nothing can answer it;
 * - `answered` is advisory: it settles once the approval has a committed resolution, read from the run's
 *   record on each of the store's commit notifications for the run's stream, never from a submission;
 * - `revalidator` is the run's (`runApprovals`', T63's over the decision point). An asked call it denies
 *   began its effect at its decision, so the gate answers that effect from the record (`gate.answer`,
 *   T42): `denied`, or past the deadline `abandoned`/`approval_expired`, so the call's answer is on the
 *   record before the kernel's next request. An approved one is issued first (stage B, ADR-317).
 */
import {
  type Clock,
  type EventEnvelope,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  err,
  refusal,
} from "@heniochos/contracts";
import type {
  DecisionContext,
  ProposedEffect,
  RevalidationRequest,
  Revalidator,
} from "@heniochos/contracts/authority";
import type { EffectGate, EventDraft, LedgerReader } from "@heniochos/contracts/run";
import { type ApprovalWaits, foldRun, kernelState } from "@heniochos/kernel";
import { approvalWait, suspendedDraft } from "@heniochos/ledger";

const REQUESTED = "authority.approval.requested";
const RESOLVED = "authority.approval.resolved";

/** What one run's approval waits read, each current at the call. */
export interface RunWaitsInputs {
  readonly run: RunRef;
  readonly reader: Pick<LedgerReader, "events">;
  /** The store's commit notification (`RunLedger.onCommit`): a wake-up that carries a head, never a fact. */
  readonly onCommit: (listener: (wake: { readonly stream: unknown }) => void) => () => void;
  /** The run's revalidator, over its handed writer (`runApprovals`), and its gate. */
  readonly revalidator: () => Revalidator | undefined;
  readonly gate: () => EffectGate | undefined;
  readonly context: () => DecisionContext;
  /** A begun call, by its gate ordinal, as its proposing step presents it now. */
  readonly proposed: (effect: number) => ProposedEffect | undefined;
  /** Whether an approval route serves the run now (T94h's approval methods over the engine that holds it). */
  readonly channel: () => boolean;
  /** Stage B's issuance of an approved answer, before its use (ADR-317). */
  readonly issue?: (approval: string) => Promise<void>;
  readonly clock?: Clock;
}
/** The run's approval waits, and the gate's answer of a begun ask that a later decision denies. */
export interface RunWaits extends ApprovalWaits {
  /** Answers begun effect `effect` from the record, through the gate's revalidator: denied, or expired. */
  answer(effect: number): Promise<void>;
}

const unavailable = (r: Refusal): never => {
  throw new RefusedError("sdk", r);
};

export function runWaits(inputs: RunWaitsInputs): RunWaits {
  const { run } = inputs;
  /** The approval's committed request and resolution, from the run's record. */
  const recorded = async (approval: string) => {
    const found: { request?: EventEnvelope; resolved?: EventEnvelope } = {};
    for await (const e of inputs.reader.events(run, { kinds: [REQUESTED, RESOLVED] })) {
      if ((e.payload as { approval?: unknown } | null)?.approval === approval) {
        found[e.kind === REQUESTED ? "request" : "resolved"] = e as EventEnvelope;
      }
    }
    return found;
  };
  async function answer(effect: number): Promise<void> {
    const gate = inputs.gate() ?? unavailable(refusal("not_admitted", "no run is open"));
    const presented = inputs.proposed(effect);
    const r = await gate.answer(effect, {
      context: inputs.context(),
      actions: {
        // The recorded call as its proposing step presents it; an answer here only ever settles a deny.
        propose: () =>
          presented ??
          unavailable(refusal("effect_unavailable", "no proposing step presents the effect")),
        execute: () =>
          Promise.reject(
            new RefusedError(
              "sdk",
              refusal("recovery_unsupported", "an answer here never dispatches", ["actions"]),
            ),
          ),
      },
    });
    if (!r.ok && r.error.code !== "not_pending_approval") {
      unavailable(r.error);
    }
  }
  const revalidator: Revalidator = {
    async revalidate(request, effect, context, options) {
      const inner = inputs.revalidator() ?? unavailable(refusal("not_admitted", "no run is open"));
      const d = await inner.revalidate(request, effect, context, options);
      const r = request.recorded;
      if (r.kind === "pending-approval") {
        if (d.verdict === "deny") {
          await answer(request.effect.ordinal);
        } else if (d.verdict === "permit") {
          await inputs.issue?.(r.approval);
        }
      }
      return d;
    },
  };
  return {
    revalidator,
    answer,
    async suspend(_run, ask): Promise<Result<EventDraft, Refusal>> {
      const { request } = await recorded(ask.approval);
      if (!request) {
        return err(refusal("binding_invalid", "the ask's approval request is not committed"));
      }
      if (!inputs.channel()) {
        // Nothing can answer it (REQ-SEC-221: an ask is kept only attended and with a channel), so the
        // run's revalidator settles the approval's typed system denial, and the gate answers the call
        // from the record, before the kernel denies it.
        const effect = (request.scope as { effect: number }).effect;
        const presented =
          inputs.proposed(effect) ??
          unavailable(refusal("effect_unavailable", "no proposing step presents the effect"));
        const d = await revalidator.revalidate(
          {
            purpose: "resume",
            effect: presented.effect,
            recorded: {
              kind: "pending-approval",
              approval: ask.approval,
              binding: ask.binding,
              deadline: ask.deadline,
            },
          } as RevalidationRequest,
          presented,
          inputs.context(),
        );
        if (d.verdict !== "deny") {
          await answer(effect);
        }
        return err(
          refusal(
            "route_unavailable",
            "no approval route serves this run, so its ask is denied rather than held",
            ["approvals", "channel"],
          ),
        );
      }
      const wait = approvalWait(request, `approval-${ask.approval}`);
      if (!wait.ok) {
        return wait;
      }
      const state = await foldRun(inputs.reader, run, kernelState(undefined));
      const counters = (state.ok && state.value?.counters) || {
        activeMs: 0,
        steps: 0,
        modelCalls: 0,
        effects: 0,
      };
      return suspendedDraft(
        { waits: [wait.value], counters },
        inputs.clock ? { clock: inputs.clock } : {},
      );
    },
    answered(_run, approval, options) {
      return new Promise<void>((resolve) => {
        let done = false;
        const finish = () => {
          if (!done) {
            done = true;
            off();
            options?.signal?.removeEventListener("abort", finish);
            resolve();
          }
        };
        const check = () =>
          void recorded(approval).then(
            (f) => f.resolved && finish(),
            () => finish(),
          );
        const off = inputs.onCommit((w) => {
          const s = w.stream as { kind?: string; ref?: { run?: string } };
          if (s.kind === "run" && s.ref?.run === run.run) {
            check();
          }
        });
        options?.signal?.addEventListener("abort", finish, { once: true });
        check();
      });
    },
  };
}
