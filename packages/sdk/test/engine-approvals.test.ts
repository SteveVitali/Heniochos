import "./no-network.js";
// T94j deliverable 9 (D-T79-8's and D-T79-6's answer case; REQ-DX-210; ADR-317) over T94h's approval
// methods (ADR-311 decision 10): a composed run the engine holds, whose ask is pending, is listed to its
// principal with `eligible`; `approvals/answer` with the binding digest resolves it through the run's
// mediator under the principal's own credential; another principal's credential is refused before the
// mediator is asked; and no frame, body, receipt or error carries a credential. The run starts through
// `launch`, one live run at a time; its clock is the host's, its timer the host's.
import { describe, expect, it } from "vitest";
import { ASKED, asking, controlledTime, suspended } from "./approval-support.js";
import { KEY, ROUTE_PATH, exchange } from "./composed-support.js";
import { engineWorld, recordsOf, runOf, terminalOf, until } from "./engine-support.js";

const shell = (id: string, program: string) => ({ tool: "shell", id, input: { argv: [program] } });

describe("the answer case over the engine's approval methods (AC6)", () => {
  it("lists the pending approval with eligible, resolves it under the principal's own credential, and refuses another principal's before the mediator", async () => {
    const e = await engineWorld("approvals-answer", { clock: controlledTime().clock });
    e.host = asking(e.k);
    e.k.script([
      exchange(ROUTE_PATH, [shell("toolu_1", ASKED)]),
      ...Array.from({ length: 6 }, () => exchange(ROUTE_PATH)),
    ]);
    const started = await e.call("runs/start", {
      operationId: "op-s",
      definition: { tag: "coding" },
    });
    const run = runOf(started);
    await until(e.k, run, suspended);
    e.asked.length = 0;
    const listed = await e.call("approvals/list", {});
    const [view] = (listed.result as { approvals: { approval: string; binding: string }[] })
      .approvals;
    expect(view).toMatchObject({ state: "pending", eligible: true });
    expect(e.asked).toEqual(["approvals/list", "approvals.list"]);

    // Another principal's credential: refused by the boundary, before the run's mediator is asked.
    e.asked.length = 0;
    const owner = e.identity.openAuthSession();
    if (!owner.ok) {
      throw new Error(owner.error.code);
    }
    const forged = {
      ...(owner.value as object),
      subject: { ...(owner.value as { subject: object }).subject, principal: "principal-2" },
    };
    const theirs = e.engine().connect(forged);
    const refused = theirs.ok
      ? await e.call(
          "approvals/answer",
          {
            operationId: "op-x",
            approval: view?.approval,
            binding: view?.binding,
            answer: "approve",
          },
          theirs.value,
        )
      : undefined;
    expect(
      refused === undefined || refused.error !== undefined || refused.result === undefined,
    ).toBe(true);
    expect(e.asked).not.toContain("approvals.answer");
    expect(
      (await recordsOf(e.k, run)).filter((x) => x.kind === "authority.approval.resolved"),
    ).toEqual([]);

    // The principal's own answer, with the binding digest, through the run's mediator.
    e.asked.length = 0;
    const answered = await e.call("approvals/answer", {
      operationId: "op-a",
      approval: view?.approval,
      binding: view?.binding,
      answer: "approve",
    });
    expect(answered.result).toMatchObject({
      class: "success",
      receipt: { result: { result: "approved" } },
    });
    // The router's own check, then the run's mediator under the principal's credential.
    expect([e.asked[0], e.asked.includes("approvals.answer")]).toEqual(["approvals/answer", true]);
    expect((await terminalOf(e.k, run)).kind).toBe("ledger.run.completed");
    const records = await recordsOf(e.k, run);
    expect(records.find((x) => x.kind === "authority.approval.resolved")?.payload).toMatchObject({
      resolution: "approved",
      decider: { kind: "human", id: "principal-1" },
    });
    // The byte scan: no credential in any frame, body, receipt or error the engine answered.
    const seen = JSON.stringify([started, listed, refused, answered, records]);
    expect(seen.includes(KEY)).toBe(false);
    expect(seen.includes(JSON.stringify(owner.value))).toBe(false);
  });
});
