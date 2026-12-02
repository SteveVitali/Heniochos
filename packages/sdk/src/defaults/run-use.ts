/**
 * An approved call's issuance and use on the composed run (T94j deliverable 7; D-T58-5, D-T55-6's
 * `approved`, D-T62-4's `mediator.approver`; REQ-SEC-220, REQ-SEC-613; ADR-317). Stages B and C are
 * `authority`'s (`createApprovalContinuation`); this binds when each runs:
 * - **B, issuance**, when the run's revalidator first permits an asked call under its approved answer
 *   (the kernel's wake, `run-waits.ts`): `continue` over the issuance key the committed resolution names,
 *   so a `run` or `standing` answer's grant is minted, and its B group committed, before the use;
 * - **C, use**, at the call's dispatch through the tools plane's adapter: `consume` over the use command
 *   for the call's begun effect, whose `dispatch` is the gate's dispatch of that effect's ticket with
 *   stage C's hook, so the use's current decision commits in the dispatch marker's group. A refused use
 *   is recorded by `consume` (`authority.authorization.use_refused`) and its call is never dispatched.
 */
import {
  type Digest,
  type EventEnvelope,
  type Refusal,
  type Result,
  type RunRef,
  err,
  keyedDigest,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { IssuanceKey, ProposedEffect, UseCommand } from "@heniochos/contracts/authority";
import type { DispatchPermit, LedgerReader, MarkerHook } from "@heniochos/contracts/run";
import type { ApprovalContinuationStage, UseDispatch } from "@heniochos/authority";
import type { UseRefusal } from "./run-tools.js";

const REQUESTED = "authority.approval.requested";
/** A v4 use refusal's code: its reason's own, or its kebab-case value in snake case. */
const codeOf = (r: string | { readonly code: string }): string =>
  (typeof r === "string" ? r : r.code).replaceAll("-", "_");
const RESOLVED = "authority.approval.resolved";
const INTENDED = "effects.effect.intended";

/** What one run's uses are built over, each current at the call. */
export interface RunUseInputs {
  readonly run: RunRef;
  /** The run's designated principal, whose operation each use is. */
  readonly principal: string;
  readonly reader: Pick<LedgerReader, "events">;
  readonly continuation: () => ApprovalContinuationStage | undefined;
  /** A begun call, by its gate ordinal, as its proposing step presents it. */
  readonly proposed: (effect: number) => ProposedEffect | undefined;
  /** The conversation scope's MAC key, which keys each use's request commitment. */
  readonly key: () => Uint8Array | undefined;
}
/** An approved call's issuance, its use at dispatch, and the continuation's dispatch of a use. */
export interface RunUse {
  /**
   * Stage B for approval `approval`, once its answer is committed approved. A use follows unless `use`
   * is false: an egress approval's use is the broker's retry, so its key is not kept by ordinal (ADR-318).
   */
  issue(approval: string, use?: boolean): Promise<void>;
  /** The tools plane's `use`: the call's use through stage C, dispatched by `send` with C's hook. */
  use(
    effect: number,
    send: (hook: MarkerHook) => Promise<Result<DispatchPermit, Refusal>>,
  ): Promise<Result<DispatchPermit, UseRefusal>>;
  readonly dispatch: UseDispatch;
}

export function runUse(inputs: RunUseInputs): RunUse {
  const { run } = inputs;
  const scope = run.scope;
  const keys = new Map<number, IssuanceKey>();
  const sending = new Map<number, (hook: MarkerHook) => Promise<Result<DispatchPermit, Refusal>>>();
  const sent = new Map<number, Result<DispatchPermit, Refusal>>();
  /** The run's records of `kinds`, those `match` keeps. */
  const recordsOf = async (kinds: readonly string[], match: (e: EventEnvelope) => boolean) => {
    const out: EventEnvelope[] = [];
    for await (const e of inputs.reader.events(run, { kinds })) {
      if (match(e as EventEnvelope)) {
        out.push(e as EventEnvelope);
      }
    }
    return out;
  };
  const approvalOf = (e: EventEnvelope) => (e.payload as { approval?: unknown } | null)?.approval;

  async function issue(approval: string, use = true): Promise<void> {
    const found = await recordsOf([REQUESTED, RESOLVED], (e) => approvalOf(e) === approval);
    const request = found.find((e) => e.kind === REQUESTED)?.payload as
      { readonly effect: { readonly ordinal: number } } | undefined;
    const resolved = found.find((e) => e.kind === RESOLVED)?.payload as
      { readonly resolution?: string; readonly answerId?: string } | undefined;
    const c = inputs.continuation();
    if (!request || resolved?.resolution !== "approved" || !resolved.answerId || !c) {
      return;
    }
    const key = {
      approval: { scope, id: approval },
      winningAnswer: { scope, id: resolved.answerId },
      ordinal: 1,
    } as unknown as IssuanceKey;
    if (use) {
      keys.set(request.effect.ordinal, key);
    }
    // A refused issuance commits its refusal; the use then reads it and is refused before any marker.
    await c.continue(key);
  }

  /** The use command for begun effect `effect` under issuance `key`, from the run's committed records. */
  async function commandOf(effect: number, key: IssuanceKey): Promise<UseCommand | undefined> {
    const approval = (key as unknown as { approval: { id: string } }).approval.id;
    const [intent] = await recordsOf(
      [INTENDED],
      (e) => (e.scope as { effect?: number }).effect === effect,
    );
    const [request] = await recordsOf([REQUESTED], (e) => approvalOf(e) === approval);
    const presented = inputs.proposed(effect);
    const mac = inputs.key();
    const commitment = mac ? keyedDigest(mac, { use: effect, approval }) : undefined;
    if (!intent || !request || !presented || !commitment?.ok) {
      return undefined;
    }
    const q = request.payload as {
      readonly argsDigest: string;
      readonly requirementDigest: Digest;
      readonly requirements: unknown;
    };
    const ref = {
      kind: INTENDED,
      record: { stream: intent.stream, seq: intent.seq, hash: intent.hash },
    };
    const target = { run, ordinal: effect };
    return {
      operation: { scope, principal: inputs.principal, id: `use-${String(effect)}` },
      request: { domain: "scoped-request@1", scope, epoch: 1, digest: commitment.value },
      key,
      use: { issuance: key, effect: target, intent: ref, attempt: 1, round: 0 },
      target: {
        effect: target,
        intent: ref,
        attempt: 1,
        args: q.argsDigest,
        requirements: q.requirementDigest,
        requirementsRef: q.requirements,
        effectClass: presented.effectClass,
        dispatchScope: { kind: "initial", round: 0 },
      },
    } as unknown as UseCommand;
  }

  const refused = (code: string, reason: string, record?: unknown): Result<never, UseRefusal> =>
    err({
      ...refusal(code, reason, ["use"]),
      ...(record ? { record } : {}),
    } as UseRefusal);

  return {
    issue,
    async use(effect, send) {
      const c = inputs.continuation();
      const key = keys.get(effect);
      const command = c && key ? await commandOf(effect, key) : undefined;
      if (!c || !command) {
        return refused("issuance_not_found", "an approved call is used only under its issuance");
      }
      sending.set(effect, send);
      let r;
      try {
        r = await c.consume(command);
      } finally {
        sending.delete(effect);
      }
      const done = sent.get(effect);
      sent.delete(effect);
      if (r.kind === "committed" && r.receipt.result === "dispatched" && done?.ok) {
        return ok(done.value);
      }
      if (r.kind === "committed" && r.receipt.result === "use-refused") {
        return refused(
          codeOf(r.receipt.reason),
          "stage C refused the use",
          r.receipt.refusal.record,
        );
      }
      if (r.kind === "pre-use-refused") {
        return refused(
          codeOf(r.refusal.reason),
          "the use was refused before it began",
          r.refusal.refusal.record,
        );
      }
      return done && !done.ok
        ? err(done.error)
        : refused(
            r.kind === "unavailable" ? r.reason.code : "use_unavailable",
            "the use was not dispatched",
          );
    },
    async dispatch(command, hook) {
      const n = command.target.effect.ordinal;
      const send = sending.get(n);
      if (!send) {
        return err(refusal("dispatch_unbound", "a use is dispatched only at its call's dispatch"));
      }
      const r = await send(hook);
      sent.set(n, r);
      return r.ok ? ok(undefined) : r;
    },
  };
}
