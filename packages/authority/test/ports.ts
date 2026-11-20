// T74 AC3's consumer (REQ-SEC-608, REQ-SEC-709; S7:666, S5:458; ADR-250): authority's standalone ports,
// each imported by name from `@heniochos/authority` alone and exercised through the kit with no kernel,
// reference client or model SDK. Policy authoring and approval mediation (T62's contracts), and the
// flow-fact port and its guard (T70's): the restrict-only signal check and the release monitor. Their
// seams are the package's test fixtures: testkit's fake ledger as the record and the stage rig's deps.
import { ok } from "@heniochos/contracts";
import type { ApprovalView } from "@heniochos/contracts/authority";
import {
  POLICY_SCHEMA,
  checkRelease,
  checkSignals,
  createApprovalMediator,
  createFlowFacts,
  createPolicyAuthoring,
  restrictVerdict,
} from "@heniochos/authority";
import { type Scenario, createFakeLedger } from "@heniochos/testkit";
import { STORE } from "./admission-support.js";
import { GR, RUN, cref } from "./decide-support.js";
import { GEN, policy } from "./flow-support.js";
import { localIdentity, readAt } from "./mediator-support.js";
import { STAGE_DEPS, askOf, rig, submission } from "./stage-support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;

export const PORT_CASES: readonly Scenario[] = [
  {
    id: "standalone-port-policy-authoring",
    run: async () => {
      const writes: unknown[] = [];
      const a = createPolicyAuthoring({
        workspace: () => H("a") as never,
        fidelity: () => H("b") as never,
        commit: async (w) => (writes.push(w), ok({} as never)),
      });
      const doc = { schema: POLICY_SCHEMA, grants: [{ ...GR.read }] };
      const p = a.ok ? a.value.preview(doc) : undefined;
      const c = p?.ok && a.ok ? await a.value.commit(p.value, doc) : undefined;
      return [
        { name: "a preview shows the policy's scopes", holds: !!p?.ok && p.value.lines.length > 0 },
        {
          name: "its commit writes once through the injected seam",
          holds: !!c?.ok && writes.length === 1,
        },
      ];
    },
  },
  {
    id: "standalone-port-approval-mediation",
    run: async () => {
      const w = await rig();
      const { approver: _approver, ...stage } = STAGE_DEPS(w);
      const { identity, session } = localIdentity();
      const e = readAt(1);
      const m = createApprovalMediator({
        ...stage,
        identity,
        proposed: (n) => (n === 1 ? e : undefined),
      });
      if (!m.ok) {
        return [{ name: "the mediator is built", holds: false }];
      }
      const d = askOf(await w.ask(e));
      const listed = await m.value.list(session);
      const answered = await m.value.answer(session, "op-1", submission(d.approval, d.binding));
      const views: readonly ApprovalView[] = listed.ok ? listed.value : [];
      return [
        {
          name: "list shows the pending approval with its exact scope and live controls",
          holds: views.length === 1 && views[0]?.scope.length === 1 && views[0].controls.approve,
        },
        {
          name: "answer commits the authenticated principal's answer",
          holds: answered.ok && answered.value.kind === "committed",
        },
      ];
    },
  },
  {
    id: "standalone-port-flow-facts-and-guard",
    run: async () => {
      const ledger = createFakeLedger({ scope: STORE });
      const facts = createFlowFacts({
        sink: ledger.sink(RUN),
        labels: { seal: async () => ok(cref("1")) },
        generations: { current: () => ({ ...GEN }), edge: (s) => s.generation },
      });
      const bound = await facts.bind({ kind: "principal" }, cref("2"), {
        readers: [policy("1")],
        provenance: cref("3"),
      });
      const derived = bound.ok ? await facts.derive("summary", [bound.value], cref("4")) : bound;
      const kinds: string[] = [];
      for await (const x of ledger.events(RUN)) {
        kinds.push(x.kind);
      }
      const restricted = restrictVerdict("permit", [
        { by: "classifier", kind: "restrict", code: "flagged", verdict: "deny" },
        { by: "hook", kind: "waive", check: "authority", code: "trust_me" } as never,
      ]);
      return [
        {
          name: "a bound input and its derivation each commit their record before the fact is returned",
          holds: derived.ok && kinds.join() === "flow.label.bound,flow.derivation.recorded",
        },
        {
          name: "the guard lets a signal only restrict, ignores a waiver, and refuses an unknown source",
          holds:
            restricted.verdict === "deny" &&
            checkSignals([{ by: "model", kind: "signal", code: "x" } as never])?.code !== undefined,
        },
        {
          name: "the release monitor refuses a step after a revocation",
          holds:
            checkRelease({ step: "decrypt", revoked: true } as never)?.code === "authority_revoked",
        },
      ];
    },
  },
];
