// T63's recovery operations and `repeatOf` (SD-120; ADR-219): AC4 (REQ-SEC-634's five typed operations
// under current authority, with no effect retried; the unpark repeat deduplicated; a `repeatOf` proposal
// without fresh authority and fencing refused; an unattended external unknown failing) and AC6's INJ-02i
// and INJ-02s branches at fixture layer. Every fixture is fictitious; nothing is executed.
import "./no-network.js";
import type { RecordRef } from "@heniochos/contracts";
import type { Authorization, ProposedEffect } from "@heniochos/contracts/authority";
import {
  DECIDE_VERSION,
  RECOVERY_OPERATIONS,
  type RecoveryOperationRequest,
  createRecoveryOperations,
  decideEffect,
  monitorVersionRecord,
  unknownPolicy,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { GR, R, RUN, context, cref, effect } from "./decide-support.js";
import { localIdentity } from "./mediator-support.js";
import { askOf, grantOf, readAt, resumeWorld } from "./revalidate-support.js";
import { submission } from "./stage-support.js";

const EVIDENCE = {
  stream: { kind: "run", ref: RUN },
  seq: 7,
  hash: `sha256:${"e".repeat(64)}`,
} as unknown as RecordRef;
const requests = (): readonly RecoveryOperationRequest[] => [
  { kind: "cancel", operation: "op-c", reason: cref("r") },
  { kind: "compensation", operation: "op-k", of: 1, proposal: readAt(5) },
  { kind: "undo", operation: "op-n", of: 1, proposal: readAt(6) },
  { kind: "attest", operation: "op-a", effect: 1, attestation: "applied", evidence: EVIDENCE },
  { kind: "unpark", operation: "op-u" },
];
async function opsWorld(grants: readonly object[] = [GR.read]) {
  const w = await resumeWorld(grants);
  const { identity } = localIdentity();
  const made = createRecoveryOperations({
    run: RUN,
    identity,
    point: w.process.decisions.point,
    revalidator: w.process.revalidator,
    current: () => context(),
  });
  if (!made.ok) {
    throw new Error(made.error.code);
  }
  const owner = identity.openAuthSession();
  const narrow = identity.openAuthSession(["approval.answer"]);
  if (!owner.ok || !narrow.ok) {
    throw new Error("sessions");
  }
  return { w, ops: made.value, owner: owner.value, narrow: narrow.value };
}
const codeOf = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);

describe("AC4: REQ-SEC-634's five operations under current authority", () => {
  it("each has its own typed request and record, appends nothing and runs no effect", async () => {
    const { w, ops, owner } = await opsWorld();
    const out = [];
    for (const r of requests()) {
      out.push(await ops.request(owner, r));
    }
    const left = await ops.request(owner, {
      kind: "attest",
      operation: "op-l",
      effect: 1,
      attestation: "unknown",
    });
    expect(RECOVERY_OPERATIONS).toEqual(["cancel", "compensation", "undo", "attest", "unpark"]);
    expect(out.map((r) => (r.ok ? r.value.kind : r.error.code))).toEqual([...RECOVERY_OPERATIONS]);
    const [cancel, comp, undo, attest, unpark] = out.map((r) =>
      r.ok ? r.value : undefined,
    ) as never[];
    expect(cancel).toMatchObject({
      operation: "op-c",
      principal: "p-1",
      terminal: { kind: "cancelled", by: "principal", reason: cref("r"), cause: "operator" },
    });
    expect(comp).toMatchObject({
      of: 1,
      proposal: { effect: { ordinal: 5 } },
      decision: { verdict: "permit" },
    });
    expect(undo).toMatchObject({
      of: 1,
      proposal: { effect: { ordinal: 6 } },
      decision: { verdict: "permit" },
    });
    expect(attest).toMatchObject({
      effect: 1,
      resolution: { resolution: "applied", by: "principal", evidence: EVIDENCE },
    });
    expect(left.ok && "resolution" in left.value).toBe(false);
    expect(unpark).toMatchObject({
      unpark: { by: { kind: "principal", id: "p-1" }, operation: "op-u" },
    });
    expect(w.process.calls).toEqual({ decide: 2, revalidate: 0, verify: 0 });
    expect(w.executions.count).toBe(0);
    const events = [];
    for await (const e of w.ledger.events(RUN)) {
      events.push(e);
    }
    expect(events).toHaveLength(0);
  });

  it("each is refused without current authority, deciding nothing", async () => {
    const { w, ops, narrow } = await opsWorld();
    for (const [credential, code] of [
      [undefined, "not_authenticated"],
      [{ kind: "run", run: RUN }, "forbidden"],
      [narrow, "forbidden"],
    ] as const) {
      for (const r of requests()) {
        expect(codeOf(await ops.request(credential, r)), `${r.kind} with ${code}`).toBe(code);
      }
    }
    expect(w.process.calls.decide).toBe(0);
  });

  it("INJ-02i: a repeated unpark with one operation id is deduplicated, after the current check", async () => {
    const { ops, owner } = await opsWorld();
    const first = await ops.request(owner, { kind: "unpark", operation: "op-u" });
    const again = await ops.request(owner, { kind: "unpark", operation: "op-u" });
    expect(first.ok && again.ok && again.value === first.value).toBe(true);
    expect(
      codeOf(await ops.request(owner, { kind: "cancel", operation: "op-u", reason: cref("r") })),
    ).toBe("operation_conflict");
    expect(
      codeOf(await ops.request({ kind: "run", run: RUN }, { kind: "unpark", operation: "op-u" })),
    ).toBe("forbidden");
    const cancel = { kind: "cancel", operation: "op-c", reason: cref("r") } as const;
    const c1 = await ops.request(owner, cancel);
    expect(c1.ok && (await ops.request(owner, cancel)).ok && c1.value.kind).toBe("cancel");
  });

  it("a compensation and an undo are new effects: a revoked grant denies the compensation, and the original's approval never covers the undo", async () => {
    const { w, ops, owner } = await opsWorld();
    expect(
      codeOf(
        await ops.request(owner, {
          kind: "compensation",
          operation: "op-k",
          of: 1,
          proposal: readAt(5),
        }),
      ),
    ).toBe("ok");
    expect(
      codeOf(
        await ops.request(owner, {
          kind: "compensation",
          operation: "op-same",
          of: 5,
          proposal: readAt(5),
        }),
      ),
    ).toBe("invalid_params");
    expect(
      codeOf(
        await ops.request(owner, {
          kind: "undo",
          operation: "op-rep",
          of: 1,
          proposal: { ...readAt(6), repeatOf: 1 } as ProposedEffect,
        }),
      ),
    ).toBe("invalid_params");
    expect((await w.run.revoke(grantOf(w.run, "permit"), "operator")).ok).toBe(true);
    expect(
      codeOf(
        await ops.request(owner, {
          kind: "compensation",
          operation: "op-k2",
          of: 1,
          proposal: readAt(5),
        }),
      ),
    ).toBe("default_deny");
    // A compensation granted before the revocation is decided again on its repeat, never replayed.
    expect(
      codeOf(
        await ops.request(owner, {
          kind: "compensation",
          operation: "op-k",
          of: 1,
          proposal: readAt(5),
        }),
      ),
    ).toBe("default_deny");
    const asked = await opsWorld([GR.readAsk]);
    const d = askOf(await asked.w.ask(readAt(1)));
    expect(
      (
        await asked.w.process.mediator.answer(
          asked.w.session,
          "op-1",
          submission(d.approval, d.binding),
        )
      ).ok,
    ).toBe(true);
    const undo = await asked.ops.request(asked.owner, {
      kind: "undo",
      operation: "op-n",
      of: 1,
      proposal: readAt(2),
    });
    expect(undo.ok && undo.value.kind === "undo" && undo.value.decision).toMatchObject({
      verdict: "ask",
    });
    expect(
      undo.ok &&
        undo.value.kind === "undo" &&
        undo.value.decision.verdict === "ask" &&
        undo.value.decision.approval,
    ).not.toBe(d.approval);
  });
});

describe("AC4: REQ-SEC-635, a repeat after an unknown and the unattended default", () => {
  const view = async () => (await resumeWorld([GR.read, GR.write])).run.view();
  const repeat = (cls: string, over: object = {}) =>
    effect([cls === "observe" ? R.read() : R.write()], cls, 2, { repeatOf: 1, ...over });
  const fenced = { repeatFence: EVIDENCE };
  const unattended = context({ residency: "unattended", approverEligibility: "unattended-deny" });

  it("a repeat is denied until its unknown effect's last attempt is fenced", async () => {
    const grants = await view();
    for (const cls of ["observe", "irreversible"]) {
      expect(
        decideEffect({ effect: repeat(cls), context: context(), grants, facts: {} }),
      ).toMatchObject({
        verdict: "deny",
        basis: "revalidation-failed",
        code: "stop_evidence_unrecorded",
      });
    }
    expect(
      decideEffect({ effect: repeat("observe"), context: context(), grants, facts: fenced }),
    ).toMatchObject({ verdict: "permit", basis: "grant" });
  });

  it("a fenced compensable or irreversible repeat needs fresh principal review: asked attended, denied unattended", async () => {
    const grants = await view();
    expect(
      decideEffect({
        effect: effect([R.write()], "irreversible", 2),
        context: context(),
        grants,
        facts: {},
      }),
    ).toMatchObject({ verdict: "permit", singleUse: true });
    expect(
      decideEffect({ effect: repeat("irreversible"), context: context(), grants, facts: fenced }),
    ).toMatchObject({ verdict: "ask", approval: { class: "principal" } });
    expect(
      decideEffect({
        effect: repeat("compensable"),
        context: context(),
        grants,
        facts: { ...fenced, compensation: [R.read()] },
      }),
    ).toMatchObject({
      verdict: "ask",
      effectClass: "compensable",
      approval: { class: "principal" },
    });
    expect(
      decideEffect({ effect: repeat("irreversible"), context: unattended, grants, facts: fenced }),
    ).toMatchObject({ verdict: "deny", basis: "no-approver" });
    expect(monitorVersionRecord().decide).toBe(DECIDE_VERSION);
    expect(DECIDE_VERSION).toBe("heniochos/authority-decide@2");
  });

  it("the unknown effect's own permit never authorizes its repeat", async () => {
    const w = await resumeWorld([GR.read]);
    const { point, guard } = w.process.decisions;
    const original = (await point.decide(readAt(1), context())) as { authorization: Authorization };
    const again = { ...readAt(2), repeatOf: 1 } as ProposedEffect;
    expect(
      point.verify(original.authorization, {
        effect: again,
        generation: original.authorization.generation,
      }),
    ).toBe(false);
    expect(guard.use(original.authorization, { run: RUN, effect: again.effect })).toBe(
      "mismatched",
    );
    expect(await point.decide(again, context())).toMatchObject({
      verdict: "deny",
      reason: { code: "stop_evidence_unrecorded" },
    });
  });

  it("an unattended run's external unknown fails its continuation by default", () => {
    expect(unknownPolicy("unattended")).toEqual({ external: "fail" });
    expect(unknownPolicy("attached")).toEqual({ external: "surface" });
    expect(unknownPolicy("elsewhere" as never)).toEqual({ external: "fail" });
  });
});
