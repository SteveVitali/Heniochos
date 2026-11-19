// Fixtures for T57's approval stage A tests and kit cases: a run admitted through `createAuthority` (T49's
// support), its decision point (T55), testkit's fake ledger as the run's record, and a stand-in of
// `ledger`'s `approvalWait` (authority has no ledger edge; the composition binds the real one). An ask is
// decided by the real point, and its intent, decision and request commit as one group, as the gate's
// decide group does. Every id, digest and principal is fictitious.
import {
  type EventEnvelope,
  type RecordRef,
  type Refusal,
  type Result,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  AuthenticatedSubmission,
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { EventDraft, EventSink, OperationRef, WaitRecord } from "@heniochos/contracts/run";
import {
  type ApprovalStage,
  type ApprovalStageDeps,
  type Approver,
  type RunAuthority,
  createApprovalStage,
  createDecisionPoint,
} from "@heniochos/authority";
import { type FakeLedger, createFakeLedger, seededRandom } from "@heniochos/testkit";
import { BOUND, CONFIG, RUN, admitRun, context, cref, effect } from "./decide-support.js";
import { STORE } from "./admission-support.js";

/** The ask's recorded instant and the original deadline the point derives from it (CONFIG.approvalDeadlineMs). */
export const ASKED = Date.parse("2026-11-16T12:00:00.000Z");
export const DEADLINE = ASKED + CONFIG.approvalDeadlineMs;
export const ROUTE = { principal: "p-1", eligibility: "human" } as const;
/** The mediator's authentication of each fictitious principal. */
export const APPROVERS: Readonly<Record<string, Approver>> = {
  "p-1": { kind: "human", principal: "p-1" },
  "p-2": { kind: "human", principal: "p-2" },
  "rev-1": { kind: "reviewer", principal: "rev-1" },
  "pol-1": { kind: "policy", principal: "pol-1" },
  "hi-1": { kind: "human-interactive", principal: "hi-1" },
};
export const op = (id: string, principal = "p-1"): OperationRef =>
  ({ scope: STORE, principal, id }) as unknown as OperationRef;
export const commitment = (c = "1", scope: object = STORE) =>
  ({
    domain: "scoped-request@1",
    scope,
    epoch: 1,
    digest: `hmac-sha256:${c.repeat(64)}`,
  }) as AuthenticatedSubmission["request"];
export const submission = (
  approval: string,
  binding: string,
  o: { readonly approve?: boolean; readonly scope?: string; readonly request?: string } = {},
): AuthenticatedSubmission =>
  ({
    approval: { scope: STORE, id: approval },
    binding,
    request: commitment(o.request),
    choice: { approve: o.approve ?? true, scope: o.scope ?? "once" },
  }) as unknown as AuthenticatedSubmission;

/** The stand-in of `ledger`'s `approvalWait(request, id)`: the wait a committed approval request leaves, its TTL the request's deadline. */
export function waitStandIn(request: EventEnvelope, id: string): Result<WaitRecord, Refusal> {
  const p = request?.payload as { approval?: string; deadline?: string } | null;
  if (
    request?.kind !== "authority.approval.requested" ||
    typeof p?.approval !== "string" ||
    typeof p.deadline !== "string"
  ) {
    return err(
      refusal("binding_invalid", "an approval wait binds a committed approval request", [
        "request",
      ]),
    );
  }
  return ok({
    id,
    source: {
      kind: "hitl_response",
      approval: p.approval,
      effect: request.scope.effect,
      request: { seq: request.seq, hash: request.hash },
    },
    tier: "wait",
    ttl: { kind: "deadline", at: p.deadline },
  } as unknown as WaitRecord);
}
/** An intent fixture for the decide group: the gate's kind, its tool and its arguments by reference. */
const intent = (n: number): EventDraft =>
  ({
    kind: "effects.effect.intended",
    schema: { id: "heniochos/effect-intended@1", digest: `sha256:${"7".repeat(64)}` },
    scope: { effect: n },
    payload: { tool: { id: "read", version: "1.0.0" }, args: cref("a") },
  }) as unknown as EventDraft;

/** A sink that yields `turns()` microtasks before each append, so concurrent calls interleave; no clock is involved. */
export function yielding(sink: EventSink, turns: () => number): EventSink {
  return {
    async append(group, options) {
      for (let i = turns(); i > 0; i -= 1) {
        await Promise.resolve();
      }
      return sink.append(group, options);
    },
  };
}

export interface StageWorld {
  readonly ledger: FakeLedger;
  readonly stage: ApprovalStage;
  /** The authoritative clock the stage reads, which a test moves. */
  readonly clock: { now: number };
  /** Principals whose current rights the mediator has withdrawn. */
  readonly revoked: Set<string>;
  /** Decides `e` under `ctx` and commits its decide group; resolves with the decision. */
  ask(e?: ProposedEffect, ctx?: DecisionContext): Promise<Decision>;
  /** A second stage over the same record: the state after a process loss. */
  restart(): ApprovalStage;
  /** The committed resolutions of the run. */
  resolutions(): Promise<readonly EventEnvelope[]>;
}
export interface StageRig extends StageWorld {
  readonly point: DecisionPoint;
  /** Swaps the grant set the point decides over (a revocation or a new forbid between answer and dispatch). */
  regrant(run: RunAuthority): void;
  /** A fresh record and stage over the same admitted run and point; `seed` makes its sink yield a seeded number of microtasks per append. */
  world(seed?: number): StageWorld;
}
const stageDeps = new WeakMap<FakeLedger, ApprovalStageDeps>();
/** The deps a world's stage was built over, for a test that varies one of them. */
export const STAGE_DEPS = (w: StageWorld): ApprovalStageDeps =>
  stageDeps.get(w.ledger) as ApprovalStageDeps;
const READ_ASK = {
  kind: "fs.read",
  scope: { paths: { include: ["/fixture/data/**"], except: [] } },
  mode: "ask",
  id: "read-ask",
};
/** One admitted run with an ask grant over `/fixture/data/**`, its point, its record and its stage. */
export async function rig(
  o: {
    readonly grants?: readonly object[];
    readonly unmatched?: "ask" | "deny";
    readonly route?: { principal: string; eligibility: string };
  } = {},
): Promise<StageRig> {
  let run = await admitRun(o.grants ?? [READ_ASK], o.unmatched ? { unmatched: o.unmatched } : {});
  const made = createDecisionPoint(CONFIG, {
    grants: () => run.view(),
    bound: BOUND as RecordRef,
    requirements: () => cref("9"),
  });
  if (!made.ok) {
    throw new Error(made.error.code);
  }
  const { point, drafts } = made.value;
  const world = (seed?: number): StageWorld => {
    const ledger = createFakeLedger({ scope: STORE });
    const clock = { now: ASKED + 60_000 };
    const revoked = new Set<string>();
    const random = seed === undefined ? undefined : seededRandom(seed);
    const sink = random
      ? yielding(ledger.sink(RUN), () => Math.floor(random.next() * 8))
      : ledger.sink(RUN);
    const deps: ApprovalStageDeps = {
      run: RUN,
      sink,
      reader: ledger,
      route: (o.route ?? ROUTE) as never,
      approver: (x) => (revoked.has(x.principal) ? undefined : APPROVERS[x.principal]),
      point,
      current: () => context({ evaluatedAt: new Date(clock.now).toISOString() }),
      wait: waitStandIn,
      clock: { now: () => clock.now },
    };
    stageDeps.set(ledger, deps);
    const build = () => {
      const s = createApprovalStage(deps);
      if (!s.ok) {
        throw new Error(s.error.code);
      }
      return s.value;
    };
    let n = 0;
    return {
      ledger,
      stage: build(),
      clock,
      revoked,
      async ask(
        e = effect(
          [
            {
              kind: "fs.read",
              scope: { paths: { include: ["/fixture/data/a.txt"], except: [] } },
            } as never,
          ],
          "observe",
          (n += 1),
        ),
        ctx = context(),
      ) {
        const d = await point.decide(e, ctx);
        const group = drafts(d, e, ctx);
        if (d.verdict === "ask" && group.length > 0) {
          await ledger.sink(RUN).append([intent(e.effect.ordinal), ...group]);
        }
        return d;
      },
      restart: build,
      async resolutions() {
        const out: EventEnvelope[] = [];
        for await (const e of ledger.events(RUN, { kinds: ["authority.approval.resolved"] })) {
          out.push(e);
        }
        return out;
      },
    };
  };
  return {
    ...world(),
    point,
    regrant: (r) => {
      run = r;
    },
    world,
  };
}
export const askOf = (d: Decision) => d as Extract<Decision, { readonly verdict: "ask" }>;
