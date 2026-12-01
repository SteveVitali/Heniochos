import "./no-network.js";
// T94j deliverable 6 (D-T57-5; D-T62-4's other deps and `createPolicyAuthoring`; REQ-SEC-219,
// REQ-SEC-603, REQ-SEC-610, REQ-SEC-614; ADR-317) on the composed run: stage A runs only through the
// run's mediator, which `runApprovals` builds with the run's writer; an approve with the request's
// binding digest commits `authority.approval.resolved` on the SQLite store and is re-decided through
// stage A before its dispatch; a mismatched digest and an ineligible answerer are refused; the mediator's
// route, clock and enforcement holds each refuse their call through `runApprovals`' inputs; and policy
// authoring refuses a preview whose bound workspace moved, `binding_changed`, before its write.
import { POLICY_SCHEMA } from "@heniochos/authority";
import type { RunRef } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { runApprovals } from "../src/defaults/run-approvals.js";
import {
  ASKED,
  answerPending,
  approvalWorld,
  kindsOf,
  sessionOf,
  startAsking,
  submissionOf,
  suspended,
  until,
} from "./approval-support.js";
import { contextOf, eventsOf } from "./composed-support.js";

const shell = (id: string, program: string) => ({ tool: "shell", id, input: { argv: [program] } });
const DOCUMENT = { schema: POLICY_SCHEMA, grants: [], forbid: [] };
/** A decision point no listing, hold or preview reaches: each of these refuses before stage A decides. */
const UNREACHED = {
  decide: () => Promise.reject(new Error("not reached")),
  revalidate: () => Promise.reject(new Error("not reached")),
  verify: () => false,
} as never;

describe("stage A through the run's mediator (AC4)", () => {
  it("commits the approve with the request's binding digest on SQLite, from the human principal, before the call's re-decided dispatch", async () => {
    const k = await approvalWorld("mediator-approve");
    const r = await startAsking(k, 61, [[shell("toolu_1", ASKED)]]);
    const before = await until(r, suspended);
    const decided = kindsOf(before, "authority.decision.recorded").at(-1)?.payload as {
      approval: { binding: string };
    };
    const { view, answer } = await answerPending(r);
    expect(view.binding).toBe(decided.approval.binding);
    expect(answer).toMatchObject({ ok: true, value: { kind: "committed" } });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    const resolved = kindsOf(events, "authority.approval.resolved")[0];
    expect(resolved?.payload).toMatchObject({
      resolution: "approved",
      bindingDigest: decided.approval.binding,
      decider: { kind: "human", id: "principal-1" },
    });
    const marker = kindsOf(events, "effects.effect.dispatched")[0];
    expect(marker && resolved && marker.seq > resolved.seq).toBe(true);
  });

  it("refuses a mismatched binding digest and an ineligible answerer, resolving nothing", async () => {
    const k = await approvalWorld("mediator-refused");
    const r = await startAsking(k, 62, [[shell("toolu_1", ASKED)]]);
    await until(r, suspended);
    const { answer } = await answerPending(r, { binding: `sha256:${"9".repeat(64)}` });
    expect(answer).toMatchObject({
      ok: true,
      value: { kind: "submission-refused", reason: { code: "answer-binding-mismatch" } },
    });
    expect(kindsOf(await eventsOf(k, r.run), "authority.approval.resolved")).toEqual([]);
    await answerPending(r, { approve: false });
    await r.exit();

    // A run whose principal is another: the owner's session is not an eligible answerer.
    const other = await approvalWorld("mediator-ineligible");
    const theirs = await startAsking(other, 63, [[shell("toolu_1", ASKED)]], {
      edit: (q, d) => [{ ...q, spec: { ...q.spec, principal: "principal-2" } as never }, d],
    });
    await until(theirs, suspended);
    const refused = await answerPending(theirs);
    expect(refused.answer).toMatchObject({
      ok: true,
      value: { kind: "submission-refused", reason: { code: "ineligible-answerer" } },
    });
    expect(kindsOf(await eventsOf(other, theirs.run), "authority.approval.resolved")).toEqual([]);
    theirs.time.advance(15 * 60_000 + 1000);
    theirs.time.fire();
    await theirs.exit();
  });

  it("holds an approval on the route, the clock and the enforcement each, refusing its answer", async () => {
    const k = await approvalWorld("mediator-holds");
    const r = await startAsking(k, 64, [[shell("toolu_1", ASKED)]]);
    await until(r, suspended);
    const session = sessionOf(r);
    const views = await r.started.approvals()?.mediator.list(session);
    const view = views?.ok ? views.value[0] : undefined;
    expect(view?.controls).toEqual({ deny: true, approve: true });
    // Each source, through `runApprovals`' inputs over the run's own record.
    const store = k.c.store();
    const built = r.started.approvals();
    if (!store.ok || !built || !view) {
      throw new Error("not started");
    }
    const at = (o: { channel?: boolean; uncertainty?: number; enforcement?: boolean }) => {
      const a = runApprovals({
        run: r.run as RunRef,
        writer: {} as never,
        reader: store.value.ledger.reader,
        point: UNREACHED,
        approved: (() => undefined) as never,
        authority: built.authority,
        context: (run) =>
          ({
            ...(contextOf(run, "principal-1") as object),
            residency: "attached",
            approverEligibility: "human",
          }) as never,
        principal: "principal-1",
        identity: r.identity,
        proposed: (n) => r.started.run.tools()?.proposed(n),
        channel: () => o.channel ?? true,
        uncertainty: () => o.uncertainty ?? 0,
        enforcement: () => o.enforcement ?? true,
        clock: r.time.clock,
      });
      if (!a.ok) {
        throw new Error(a.error.code);
      }
      return a.value.mediator;
    };
    const deadline = Date.parse(view.deadline);
    for (const [hold, o] of [
      ["route_unavailable", { channel: false }],
      ["clock_uncertain", { uncertainty: deadline - r.time.clock.now() + 1 }],
      ["enforcement_unavailable", { enforcement: false }],
    ] as const) {
      const m = at(o);
      const listed = await m.list(session);
      expect(listed.ok && listed.value[0]?.controls, hold).toMatchObject({
        approve: false,
        reason: hold,
      });
      expect(await m.answer(session, `op-${hold}`, submissionOf(view)), hold).toMatchObject({
        ok: true,
        value: { kind: "unavailable", reason: { code: hold } },
      });
    }
    expect(kindsOf(await eventsOf(k, r.run), "authority.approval.resolved")).toEqual([]);
    await answerPending(r, { approve: false });
    await r.exit();
  });
});

describe("policy authoring on the composed run (AC4; D-T62-4)", () => {
  it("binds a preview to the run's workspace and admitted backend, refuses one whose workspace moved, and refuses the write typed at C0", async () => {
    const k = await approvalWorld("authoring");
    const r = await startAsking(k, 65, [[shell("toolu_1", ASKED)]]);
    await until(r, suspended);
    const authoring = r.started.approvals()?.authoring;
    const preview = authoring?.preview(DOCUMENT);
    if (!preview?.ok || !authoring) {
      throw new Error("no preview");
    }
    expect(preview.value.binding.workspace).toBe(r.started.run.planDigest);
    expect(preview.value.binding.fidelity).toMatch(/^sha256:/u);
    // The policy write at C0: the host's policy files are its home, and the composition writes none.
    expect(await authoring.commit(preview.value, DOCUMENT)).toMatchObject({
      ok: false,
      error: { code: "feature_unavailable" },
    });
    // A workspace that moved between the preview and its commit: refused before the write.
    const store = k.c.store();
    const built = r.started.approvals();
    if (!store.ok || !built) {
      throw new Error("not started");
    }
    let workspace = preview.value.binding.workspace;
    const moved = runApprovals({
      run: r.run as RunRef,
      writer: {} as never,
      reader: store.value.ledger.reader,
      point: UNREACHED,
      approved: (() => undefined) as never,
      authority: built.authority,
      context: (run) => contextOf(run, "principal-1"),
      principal: "principal-1",
      authoring: {
        workspace: () => workspace,
        fidelity: () => preview.value.binding.fidelity,
      },
    });
    const a = moved.ok ? moved.value.authoring : undefined;
    const shown = a?.preview(DOCUMENT);
    workspace = `sha256:${"8".repeat(64)}`;
    const before = (await eventsOf(k, r.run)).length;
    expect(shown?.ok && (await a?.commit(shown.value, DOCUMENT))).toMatchObject({
      ok: false,
      error: { code: "binding_changed", path: ["binding", "workspace"] },
    });
    expect((await eventsOf(k, r.run)).length).toBe(before);
    await answerPending(r, { approve: false });
    await r.exit();
  });
});
