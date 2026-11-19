// T31 AC5 and AC6 (REQ-ARCH-1500, REQ-SEC-615, REQ-ARCH-806, REQ-PLAT-522, REQ-POS-522; SD-111): C0
// admits no presence verifier. `human-interactive` is refused with the code that names the missing
// verifier; absent, client-asserted and the six never-presence signals are refused as presence, and so
// is a well-formed proof; resolution records `not-required` and never `consumed`. Every weaker sandbox
// mode, an unsandboxed command and a provenance exception are refused for want of the verifier, and a
// request to disable per-call approval of an unsandboxed command is refused with and without an unsafe
// acknowledgement; each refusal is recorded on the run, and none is a prompt. No layer of policy can
// grant, request or auto-approve a weaker mode or offer the human-interactive class.
import type { RecordRef } from "@heniochos/contracts";
import { PRESENCE_VERIFIER_NOT_ADMITTED, WEAKER_MODES } from "@heniochos/contracts/authority";
import {
  PRESENCE_NEGATIVES,
  POLICY_SCHEMA,
  type WeakeningRefused,
  checkApprovalClass,
  checkPresenceEvidence,
  fromCapabilityV1,
  refuseWeakening,
  resolvePolicy,
  resolvePresence,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { PRESENCE_NEGATIVE_CASES } from "./fixtures/presence-negative.fixture.js";

const H = (c: string) => `sha256:${c.repeat(64)}`;
const ELIGIBILITY = {
  schema: { id: "heniochos/eligibility-fixture@1", digest: H("a") },
  digest: H("b"),
} as never;
const W = { include: ["/work/**"], except: [] };
const EXEC = {
  kind: "exec",
  scope: { program: "bash", commands: "opaque", cwd: W, network: "none", pty: false },
} as const;
const weaken = (mode: string) =>
  ({ kind: "sandbox.weaken", scope: { mode, placement: "exec" } }) as const;
const ref = (seq: number): RecordRef =>
  ({
    stream: {
      kind: "run",
      ref: {
        scope: { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 },
        run: "run-1",
      },
    },
    seq,
    hash: `sha256:${seq.toString(16).padStart(64, "0")}`,
  }) as RecordRef;
const recorder = () => {
  const log: WeakeningRefused[] = [];
  return { log, record: async (f: WeakeningRefused) => (log.push(f), ref(log.length)) };
};
const FACTS = {
  mode: "interactive",
  channel: true,
  principal: "p-1",
  writableRoots: ["/work"],
} as const;

describe("no presence verifier at C0 (AC5; REQ-ARCH-1500, REQ-SEC-615)", () => {
  it("refuses the human-interactive class with the code naming the missing verifier, and admits routine and principal", () => {
    expect(checkApprovalClass("human-interactive")).toMatchObject({
      ok: false,
      error: { code: PRESENCE_VERIFIER_NOT_ADMITTED, path: ["approvalClass"] },
    });
    expect(PRESENCE_VERIFIER_NOT_ADMITTED).toBe("presence_verifier_not_admitted");
    expect([checkApprovalClass("routine"), checkApprovalClass("principal")]).toEqual([
      { ok: true, value: "routine" },
      { ok: true, value: "principal" },
    ]);
    expect(checkApprovalClass("operator")).toMatchObject({
      ok: false,
      error: { code: "invalid_params" },
    });
  });

  it("refuses absent, client-asserted and the six signals as presence, and a well-formed proof for want of an admitted verifier", () => {
    expect(
      [
        ...new Set(
          PRESENCE_NEGATIVE_CASES.filter((c) => c.code === "presence_not_evidence").map((c) =>
            typeof c.evidence === "string" ? c.evidence : (c.evidence as { kind: string }).kind,
          ),
        ),
      ].sort(),
    ).toEqual([...PRESENCE_NEGATIVES].sort());
    expect([...PRESENCE_NEGATIVES]).toEqual([
      "tty",
      "keystroke",
      "accessibility-automation",
      "active-socket",
      "peer-flag",
      "cookie",
    ]);
    for (const c of PRESENCE_NEGATIVE_CASES) {
      const r = checkPresenceEvidence(c.evidence);
      expect(r.ok, c.name).toBe(false);
      expect(r.ok ? null : r.error.code, c.name).toBe(c.code);
    }
  });

  it("resolves presence as not-required when no admitted requirement applies, never consuming offered evidence, and refuses human-interactive", () => {
    const proof = PRESENCE_NEGATIVE_CASES.find(
      (c) => c.code === PRESENCE_VERIFIER_NOT_ADMITTED,
    )?.evidence;
    for (const approvalClass of ["routine", "principal"] as const) {
      for (const evidence of [undefined, proof, { kind: "tty" }]) {
        const r = resolvePresence({
          approvalClass,
          eligibility: ELIGIBILITY,
          ...(evidence === undefined ? {} : { evidence }),
        });
        expect(r).toEqual({ ok: true, value: { kind: "not-required", eligibility: ELIGIBILITY } });
        expect(r.ok && r.value.kind).not.toBe("consumed");
      }
    }
    expect(
      resolvePresence({
        approvalClass: "human-interactive",
        eligibility: ELIGIBILITY,
        evidence: proof,
      }),
    ).toMatchObject({ ok: false, error: { code: PRESENCE_VERIFIER_NOT_ADMITTED } });
    expect(
      resolvePresence({ approvalClass: "routine", eligibility: { digest: H("c") } as never }),
    ).toMatchObject({ ok: false, error: { code: "invalid_params", path: ["eligibility"] } });
  });
});

describe("weaker modes, unsandboxed commands and provenance exceptions (AC6; REQ-ARCH-1500, REQ-PLAT-522, REQ-POS-522)", () => {
  it("refuses every weaker sandbox mode, an unsandboxed command and both provenance exceptions with the missing-verifier code, recorded, never asked", async () => {
    const { log, record } = recorder();
    const v1 = fromCapabilityV1({ kind: "exec.unsandboxed", scope: EXEC.scope });
    if (!v1.ok) {
      throw new Error(v1.error.code);
    }
    const requests = [
      ...WEAKER_MODES.map((m) => ({ kind: "weaker-mode", requirement: weaken(m) })),
      { kind: "unsandboxed-command", execution: { exec: v1.value[0], weaken: v1.value[1] } },
      { kind: "provenance-exception", exception: "downgrade" },
      { kind: "provenance-exception", exception: "absence" },
    ];
    for (const [i, q] of requests.entries()) {
      const out = await refuseWeakening(q, record);
      expect(Object.keys(out).sort()).toEqual(["record", "refusal"]);
      expect(out.refusal).toMatchObject({ kind: "refused", code: PRESENCE_VERIFIER_NOT_ADMITTED });
      expect(out.record).toEqual(ref(i + 1));
      expect(log[i]?.refusal).toEqual(out.refusal);
    }
    expect(log.map((f) => f.mode ?? f.exception)).toEqual([
      ...WEAKER_MODES,
      "none",
      "downgrade",
      "absence",
    ]);
    expect(JSON.stringify(log)).not.toContain("bash");
  });

  it("refuses disabling per-call approval of an unsandboxed host-shell command, without and with an unsafe acknowledgement, and records both", async () => {
    const { log, record } = recorder();
    const without = await refuseWeakening(
      { kind: "approval-disable", backend: "host-shell" },
      record,
    );
    const withAck = await refuseWeakening(
      { kind: "approval-disable", backend: "host-shell", acknowledgement: "unsafe" },
      record,
    );
    for (const out of [without, withAck]) {
      expect(out.refusal).toMatchObject({ kind: "refused", code: "approval_disable_refused" });
    }
    expect(log.map((f) => [f.request, f.acknowledged, f.refusal.code])).toEqual([
      ["approval-disable", false, "approval_disable_refused"],
      ["approval-disable", true, "approval_disable_refused"],
    ]);
    expect([without.record, withAck.record]).toEqual([ref(1), ref(2)]);
  });

  it("refuses an unknown request too, and still refuses when the recorder fails, reporting no record", async () => {
    const { log, record } = recorder();
    expect(
      (await refuseWeakening({ kind: "sandbox.weaken", mode: "none" }, record)).refusal.code,
    ).toBe("invalid_params");
    expect(
      (await refuseWeakening({ kind: "weaker-mode", requirement: EXEC }, record)).refusal.code,
    ).toBe("invalid_params");
    expect(log.map((f) => f.request)).toEqual(["invalid", "invalid"]);
    const failing = await refuseWeakening(
      { kind: "weaker-mode", requirement: weaken("none") },
      async () => Promise.reject(new Error("store unavailable")),
    );
    expect(failing).toEqual({
      refusal: expect.objectContaining({ code: PRESENCE_VERIFIER_NOT_ADMITTED }) as unknown,
      record: null,
    });
  });

  it("refuses a weaker mode granted, asked for or requested in any layer, and the human-interactive class, so policy never yields such an ask or an auto-approval", () => {
    const refusedAt = (layers: { layer: string; document: unknown }[]) => {
      const r = resolvePolicy(layers, FACTS);
      return r.ok ? null : { code: r.error.code, path: r.error.path };
    };
    const op = (grants: unknown[]) => ({
      layer: "operator",
      document: { schema: POLICY_SCHEMA, grants },
    });
    for (const m of WEAKER_MODES) {
      for (const mode of ["permit", "ask"]) {
        expect(refusedAt([op([{ ...weaken(m), mode }])]), `${m} ${mode}`).toEqual({
          code: PRESENCE_VERIFIER_NOT_ADMITTED,
          path: ["layers", 0, "document", "grants", 0],
        });
      }
    }
    expect(
      refusedAt([
        op([{ ...EXEC, mode: "permit" }]),
        {
          layer: "user",
          document: { schema: POLICY_SCHEMA, grants: [{ ...weaken("none"), mode: "ask" }] },
        },
      ]),
    ).toEqual({
      code: PRESENCE_VERIFIER_NOT_ADMITTED,
      path: ["layers", 1, "document", "grants", 0],
    });
    expect(
      refusedAt([
        op([]),
        {
          layer: "definition",
          document: {
            schema: POLICY_SCHEMA,
            requests: [{ ...weaken("network-direct"), required: false }],
          },
        },
      ]),
    ).toEqual({
      code: PRESENCE_VERIFIER_NOT_ADMITTED,
      path: ["layers", 1, "document", "requests", 0],
    });
    expect(refusedAt([op([{ ...EXEC, mode: "ask", approvalClass: "human-interactive" }])])).toEqual(
      {
        code: PRESENCE_VERIFIER_NOT_ADMITTED,
        path: ["layers", 0, "document", "grants", 0, "approvalClass"],
      },
    );
    const allowed = resolvePolicy(
      [
        op([{ ...EXEC, mode: "ask", approvalClass: "principal" }]),
        { layer: "repository", document: { schema: POLICY_SCHEMA, forbid: [weaken("none")] } },
      ],
      FACTS,
    );
    expect(
      allowed.ok && allowed.value.grants.map((g) => [g.capability.kind, g.mode, g.approvalClass]),
    ).toEqual([["exec", "ask", "principal"]]);
    expect(allowed.ok && allowed.value.forbids.map((f) => f.capability.kind)).toEqual([
      "sandbox.weaken",
    ]);
  });
});
