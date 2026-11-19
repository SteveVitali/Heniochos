// Fixtures for T63's revalidator, resume and recovery-operation tests and kit cases: a run admitted
// through `createAuthority` (T49's support), its decision point counted per call, testkit's fake ledger as
// its record, the mediator over T57's stage deps (T62), and a stand-in of the effect gate's calls into the
// revalidate seam (authority has no effects edge; the two meet on T94's composed run). A "restart" builds
// a new decision point, mediator and revalidator over the same record: the state after a process loss.
// Every id, digest, path and principal is fictitious.
import type { EventEnvelope, RecordRef } from "@heniochos/contracts";
import type {
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
  RevalidationRequest,
  Revalidator,
} from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  type ApprovalMediator,
  type AuthorityDecisions,
  type RunAuthority,
  createApprovalMediator,
  createDecisionPoint,
  createRevalidator,
} from "@heniochos/authority";
import { type FakeLedger, createFakeLedger } from "@heniochos/testkit";
import { STORE } from "./admission-support.js";
import { BOUND, CONFIG, RUN, admitRun, context, cref, effect } from "./decide-support.js";
import { localIdentity } from "./mediator-support.js";
import { ASKED, ROUTE, waitStandIn } from "./stage-support.js";

/** Calls into the decision point: a revalidation must reach `decide`, never stand on `revalidate` or `verify`. */
export interface Calls {
  decide: number;
  revalidate: number;
  verify: number;
}
export const counted = (point: DecisionPoint, calls: Calls): DecisionPoint => ({
  decide: (...a) => ((calls.decide += 1), point.decide(...a)),
  revalidate: (...a) => ((calls.revalidate += 1), point.revalidate(...a)),
  verify: (...a) => ((calls.verify += 1), point.verify(...a)),
});

/** What the stand-in gate did with a revalidation: dispatched under the permit, held pending, refused, or found no decision. */
export type Gated =
  | { readonly ran: true; readonly decision: Decision }
  | {
      readonly ran: false;
      readonly why: "recheck_pending" | "recheck_denied" | "decision_unavailable";
      readonly decision?: Decision;
    };
/**
 * The effect gate's calls into the seam, as `effects` 0.5.1 makes them: recovery's resume and redispatch
 * with `recorded: none` (`recovering` in packages/effects/src/gate.ts), T42's answer with the recorded approval
 * (:638), and a compensation helper with its own effect. A permit runs the executor once; an ask holds the
 * effect pending; a deny or a fault runs nothing.
 */
export function gateStandIn(revalidator: () => Revalidator, executions: { count: number }) {
  const through = async (
    request: RevalidationRequest,
    effect: ProposedEffect,
    ctx: DecisionContext,
  ): Promise<Gated> => {
    let d: Decision;
    try {
      d = await revalidator().revalidate(request, effect, ctx);
    } catch {
      return { ran: false, why: "decision_unavailable" };
    }
    if (d.verdict !== "permit") {
      return {
        ran: false,
        why: d.verdict === "ask" ? "recheck_pending" : "recheck_denied",
        decision: d,
      };
    }
    executions.count += 1;
    return { ran: true, decision: d };
  };
  return {
    recover: (purpose: "resume" | "redispatch", e: ProposedEffect, ctx: DecisionContext) =>
      through(
        { purpose, effect: e.effect, recorded: { kind: "none" } } as RevalidationRequest,
        e,
        ctx,
      ),
    answer: (
      e: ProposedEffect,
      ask: { readonly approval: string; readonly binding: string; readonly deadline: string },
      ctx: DecisionContext,
    ) =>
      through(
        {
          purpose: "resume",
          effect: e.effect,
          recorded: { kind: "pending-approval", ...ask },
        } as RevalidationRequest,
        e,
        ctx,
      ),
    compensate: (helper: ProposedEffect, ctx: DecisionContext) =>
      through(
        {
          purpose: "compensation",
          effect: helper.effect,
          recorded: { kind: "none" },
        } as RevalidationRequest,
        helper,
        ctx,
      ),
    recorded: (
      purpose: RevalidationRequest["purpose"],
      e: ProposedEffect,
      recorded: RevalidationRequest["recorded"],
      ctx: DecisionContext,
    ) => through({ purpose, effect: e.effect, recorded } as RevalidationRequest, e, ctx),
  };
}

const intent = (n: number): EventDraft =>
  ({
    kind: "effects.effect.intended",
    schema: { id: "heniochos/effect-intended@1", digest: `sha256:${"7".repeat(64)}` },
    scope: { effect: n },
    payload: { tool: { id: "read", version: "1.0.0" }, args: cref("a") },
  }) as unknown as EventDraft;
/** A read of `path` as effect `n` of run-1. */
export const readAt = (n: number, path = "/fixture/data/a.txt", cls = "observe") =>
  effect([{ kind: "fs.read", scope: { paths: { include: [path], except: [] } } } as never], cls, n);
/** The context of a resume `ms` after the ask, attached unless `over` says otherwise. */
export const at = (ms: number, over: Partial<Record<keyof DecisionContext, unknown>> = {}) =>
  context({ evaluatedAt: new Date(ASKED + ms).toISOString(), ...over });

export interface Process {
  readonly decisions: AuthorityDecisions;
  readonly calls: Calls;
  readonly mediator: ApprovalMediator;
  readonly revalidator: Revalidator;
}
export interface ResumeWorld {
  readonly run: RunAuthority;
  readonly ledger: FakeLedger;
  readonly clock: { now: number };
  readonly channel: { bound: boolean };
  readonly executions: { count: number };
  readonly proposals: Map<number, ProposedEffect>;
  readonly session: unknown;
  /** The current process: its decision point, mediator and revalidator. */
  process: Process;
  readonly gate: ReturnType<typeof gateStandIn>;
  /** Decides `e` under the current process and commits its decide group, as the gate's begin does. */
  ask(e: ProposedEffect, ctx?: DecisionContext): Promise<Decision>;
  /** A process loss: a new decision point, mediator and revalidator over the same record and grants. */
  restart(): Process;
  resolutions(): Promise<readonly EventEnvelope[]>;
}
/** One admitted run under `grants` (default: an ask grant over `/fixture/data/**`; an unmatched requirement denied) and its first process. */
export async function resumeWorld(
  grants: readonly object[] = [
    {
      kind: "fs.read",
      scope: { paths: { include: ["/fixture/data/**"], except: [] } },
      mode: "ask",
      id: "read-ask",
    },
  ],
  o: {
    readonly facts?: Parameters<typeof createDecisionPoint>[1]["facts"];
    readonly unmatched?: "ask" | "deny";
  } = {},
): Promise<ResumeWorld> {
  const run = await admitRun(grants, { unmatched: o.unmatched ?? "deny" });
  const ledger = createFakeLedger({ scope: STORE });
  const clock = { now: ASKED + 60_000 };
  const channel = { bound: true };
  const executions = { count: 0 };
  const proposals = new Map<number, ProposedEffect>();
  const { identity, session } = localIdentity();
  const start = (): Process => {
    const made = createDecisionPoint(CONFIG, {
      grants: () => run.view(),
      bound: BOUND as RecordRef,
      requirements: () => cref("9"),
      ...(o.facts ? { facts: o.facts } : {}),
    });
    if (!made.ok) {
      throw new Error(made.error.code);
    }
    const calls: Calls = { decide: 0, revalidate: 0, verify: 0 };
    const point = counted(made.value.point, calls);
    const m = createApprovalMediator({
      run: RUN,
      sink: ledger.sink(RUN),
      reader: ledger,
      route: ROUTE as never,
      point,
      current: () => context({ evaluatedAt: new Date(clock.now).toISOString() }),
      wait: waitStandIn,
      clock: { now: () => clock.now },
      identity,
      proposed: (n) => proposals.get(n),
      channel: () => channel.bound,
    });
    if (!m.ok) {
      throw new Error(m.error.code);
    }
    const r = createRevalidator({
      point,
      approved: made.value.approved,
      approvals: m.value.resume,
      channel: () => channel.bound,
      bound: BOUND as RecordRef,
      clock: { now: () => clock.now },
    });
    if (!r.ok) {
      throw new Error(r.error.code);
    }
    return { decisions: { ...made.value, point }, calls, mediator: m.value, revalidator: r.value };
  };
  const world: ResumeWorld = {
    run,
    ledger,
    clock,
    channel,
    executions,
    proposals,
    session,
    process: start(),
    gate: gateStandIn(() => world.process.revalidator, executions),
    async ask(e, ctx = context()) {
      proposals.set(e.effect.ordinal, e);
      const d = await world.process.decisions.point.decide(e, ctx);
      const group = world.process.decisions.drafts(d, e, ctx);
      if (d.verdict === "ask" && group.length > 0) {
        await ledger.sink(RUN).append([intent(e.effect.ordinal), ...group]);
      }
      return d;
    },
    restart: () => (world.process = start()),
    async resolutions() {
      const out: EventEnvelope[] = [];
      for await (const e of ledger.events(RUN, { kinds: ["authority.approval.resolved"] })) {
        out.push(e);
      }
      return out;
    },
  };
  return world;
}
export const askOf = (d: Decision) => d as Extract<Decision, { readonly verdict: "ask" }>;
/** The id of the run's first grant in `mode`, as its table holds it. */
export const grantOf = (run: RunAuthority, mode: "permit" | "ask") =>
  run
    .view()
    .grants()
    .find((g) => g.mode === mode)?.id.id as string;
