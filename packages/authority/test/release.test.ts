// T70 AC5 to AC7 (SD-121; REQ-HST-238, REQ-PLAT-512, REQ-SEC-241, -632, -711, -712, -713; ADR-240):
// a content read and export recorded as authority decisions that bind every field, plaintext only by a
// recipient-specific `plaintext:true`, reference-only headless content, and no plaintext at rest; current
// authority at dispatch, decrypt, enqueue and handoff, with queued bytes purged after a revocation and
// no key in the monitor's inputs; and the secret-use route kept apart from export, its predicates conjunctive.
import "./no-network.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check } from "@heniochos/contracts";
import type { CapabilityRequirement } from "@heniochos/contracts/authority";
import {
  type ReleaseCheck,
  checkRelease,
  checkSecretUse,
  createDecisionPoint,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { BOUND, CONFIG, admitRun, context, effect } from "./decide-support.js";
import { T0, boundInputs, exportOf, flowWorld, holds, useOf, utf8 } from "./flow-support.js";

const SCHEMAS = fileURLToPath(new URL("../../contracts/schemas/", import.meta.url));
const DISCLOSURE = JSON.parse(
  readFileSync(`${SCHEMAS}authority/disclosure-authorized.1.json`, "utf8"),
) as object;
const value = <T>(r: { ok: true; value: T } | { ok: false; error: { code: string } }): T => {
  if (!r.ok) {
    throw new Error(r.error.code);
  }
  return r.value;
};
const codeOf = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);
const CANARY = utf8("canary-7f3a private note body");

async function exported(over: Parameters<typeof exportOf>[1] = {}) {
  const w = await flowWorld();
  const ref = await w.put(CANARY);
  const release = w.release();
  const request = exportOf([ref], over);
  const decision = value(await release.decide(w.credential, request));
  return { w, ref, release, request, decision };
}

describe("principal content release (AC5; REQ-SEC-241, -632, -713, REQ-HST-238)", () => {
  it("records a content read and a content-bearing export each as an authority decision", async () => {
    const { w, ref, release, decision } = await exported();
    const read = value(
      await release.decide(w.credential, exportOf([ref], { operation: "content.read" })),
    );
    const records = w.journal.records(w.stream);
    expect(records.map((e) => [e.kind, (e.payload as { operation: string }).operation])).toEqual([
      ["content.disclosure.authorized", "content.export"],
      ["content.disclosure.authorized", "content.read"],
    ]);
    expect(records.every((e) => check(DISCLOSURE, JSON.parse(JSON.stringify(e.payload))).ok)).toBe(
      true,
    );
    expect(decision.body.principal).toBe(w.identity.owner.principal);
    expect(decision.release).toMatchObject({
      plaintext: true,
      recipient: "rcpt-1",
      decision: { seq: 1, hash: records[0]?.hash },
      byteCap: 4096,
    });
    expect(read.body.operation).toBe("content.read");
  });

  it("binds selection, recipient, route, model, purpose, limits, expiry and generations: a change to any one refuses the use", async () => {
    const { w, release, request, decision } = await exported();
    const id = decision.body.decision;
    const use = useOf(request);
    const other = await w.put(utf8("another item"));
    const changed = [
      { ...use, selection: [other] },
      { ...use, recipient: { ...use.recipient, id: "rcpt-2" } },
      { ...use, recipient: { ...use.recipient, route: "route-2" } },
      { ...use, recipient: { ...use.recipient, model: "model-2" } },
      { ...use, purpose: "train_model" },
      { ...use, limits: { ...use.limits, bytes: 8192 } },
      { ...use, expiresAt: new Date(T0 + 20 * 60_000).toISOString() },
    ];
    for (const u of changed) {
      expect(codeOf(await release.open(id, u))).toBe("binding_mismatch");
    }
    expect(codeOf(await release.open(id, use))).toBe("ok");
    w.gen.session = 2;
    expect(codeOf(await release.open(id, use))).toBe("generation_stale");
    w.gen.session = 1;
    w.clock.at = T0 + 11 * 60_000;
    expect(codeOf(await release.open(id, use))).toBe("release_expired");
  });

  it("lets plaintext leave only under a recorded recipient-specific plaintext:true, and keeps headless content the client cannot handle reference-only", async () => {
    const without = await exported({ plaintext: false });
    expect([without.decision.body.delivery, without.decision.release]).toEqual([
      "reference-only",
      undefined,
    ]);
    const channel = value(
      await without.release.open(without.decision.body.decision, useOf(without.request)),
    );
    expect(codeOf(await channel.decrypt(without.ref))).toBe("reference_only");
    expect(channel.references()).toEqual([without.ref]);
    const headless = await exported({
      selection: [{ ref: without.ref, mediaType: "image/png" }],
      recipient: { id: "rcpt-1", route: "route-1", accepts: [] },
    });
    expect([headless.decision.body.delivery, headless.decision.release]).toEqual([
      "reference-only",
      undefined,
    ]);
    const { release, request, decision, ref } = await exported();
    const open = value(await release.open(decision.body.decision, useOf(request)));
    expect(value(await open.decrypt(ref))).toEqual(CANARY);
  });

  it("refuses a release that is not a principal's own bounded, exact and expiring decision", async () => {
    const w = await flowWorld();
    const ref = await w.put(CANARY);
    const release = w.release();
    const narrow = value(w.identity.openAuthSession(["content.read"]));
    const cases: [unknown, Parameters<typeof exportOf>[1], string][] = [
      [{ ...w.credential }, {}, "not_authenticated"],
      [{ kind: "run", run: { scope: {}, run: "run-1" } }, {}, "forbidden"],
      [narrow, {}, "forbidden"],
      [
        w.credential,
        { recipient: { id: "*", route: "route-1", accepts: [] } },
        "recipient_unbound",
      ],
      [w.credential, { limits: { bytes: 1e9, items: 1, chunks: 4 } }, "limits_unbounded"],
      [w.credential, { expiresAt: new Date(T0 + 31 * 60_000).toISOString() }, "expiry_invalid"],
      [w.credential, { expiresAt: "2026-11-20T00:10:00+00:00" }, "expiry_invalid"],
      [w.credential, { purpose: "free text purpose" }, "purpose_invalid"],
      [
        w.credential,
        { signals: [{ by: "model", kind: "signal", code: "x" }] as never },
        "signal_malformed",
      ],
      [w.credential, { selection: [] }, "selection_invalid"],
    ];
    for (const [credential, over, code] of cases) {
      expect(codeOf(await release.decide(credential, exportOf([ref], over))), code).toBe(code);
    }
    w.epochs.set(ref.digest, "erased");
    expect(codeOf(await release.decide(w.credential, exportOf([ref])))).toBe("generation_stale");
    expect(w.journal.records()).toEqual([]);
  });

  it("holds no plaintext captured content at rest: the byte scan over the fixture store and both record streams finds none", async () => {
    const { w, release, request, decision } = await exported();
    await boundInputs(w);
    const channel = value(await release.open(decision.body.decision, useOf(request)));
    value(await channel.enqueue(value(await channel.decrypt(request.selection[0]?.ref as never))));
    expect(await w.scan(CANARY)).toBe(false);
    expect(await w.scan(utf8("report body"))).toBe(false);
    expect(await w.scan(utf8("summarize the report"))).toBe(false);
  });
});

describe("revalidation at every step (AC6; REQ-PLAT-512, REQ-SEC-711)", () => {
  it("binds the limits to the decision across all its channels, and refuses an oversized chunk zero-filled", async () => {
    const { ref, release, request, decision } = await exported({
      limits: { bytes: CANARY.byteLength, items: 1, chunks: 4 },
    });
    const id = decision.body.decision;
    const [first, second] = [
      value(await release.open(id, useOf(request))),
      value(await release.open(id, useOf(request))),
    ];
    value(await first.decrypt(ref));
    expect(codeOf(await second.decrypt(ref))).toBe("limit_exceeded");
    const big = new Uint8Array(16 * 1024 + 1).fill(7);
    expect([codeOf(await first.enqueue(big)), big.every((x) => x === 0)]).toEqual([
      "limit_exceeded",
      true,
    ]);
  });

  it("refuses dispatch, decrypt, enqueue and handoff once authority is revoked, and purges the queued bytes", async () => {
    const at = async (step: "dispatch" | "decrypt" | "enqueue" | "handoff") => {
      const { w, ref, release, request, decision } = await exported();
      const id = decision.body.decision;
      if (step === "dispatch") {
        await release.revoke(id);
        return { result: codeOf(await release.open(id, useOf(request))), w, purged: 0, queued: [] };
      }
      const channel = value(await release.open(id, useOf(request)));
      const plain = step === "decrypt" ? undefined : value(await channel.decrypt(ref));
      const queued = step === "handoff" ? [plain as Uint8Array, utf8("second chunk")] : [];
      for (const q of queued) {
        value(await channel.enqueue(q));
      }
      const { purged } = await release.revoke(id);
      const result =
        step === "decrypt"
          ? await channel.decrypt(ref)
          : step === "enqueue"
            ? await channel.enqueue(plain as Uint8Array)
            : await channel.handoff();
      return { result: codeOf(result), w, purged, queued };
    };
    for (const step of ["dispatch", "decrypt", "enqueue", "handoff"] as const) {
      const { result, w, purged, queued } = await at(step);
      expect([step, result, w.delivered.length]).toEqual([step, "authority_revoked", 0]);
      expect([purged, queued.every((b) => b.every((x) => x === 0))]).toEqual([queued.length, true]);
    }
  });

  it("orders a revocation with the handoff: one ordered after a handoff began cannot recall it, and a session revocation refuses the next step", async () => {
    const { w, ref, release, request, decision } = await exported();
    const channel = value(await release.open(decision.body.decision, useOf(request)));
    value(await channel.enqueue(value(await channel.decrypt(ref))));
    const [handed, revoked] = await Promise.all([
      channel.handoff(),
      release.revoke(decision.body.decision),
    ]);
    expect([value(handed), revoked.purged, w.delivered.length]).toEqual([1, 0, 1]);
    expect(holds(w.delivered[0] as Uint8Array, CANARY)).toBe(true);
    const second = await exported();
    const open = value(
      await second.release.open(second.decision.body.decision, useOf(second.request)),
    );
    second.w.gen.session = 2;
    expect(codeOf(await open.decrypt(second.ref))).toBe("generation_stale");
  });

  it("gives the monitor digests, generations and counters only: no key, no plaintext and no function", async () => {
    const seen: ReleaseCheck[] = [];
    const w = await flowWorld();
    const ref = await w.put(CANARY);
    const release = w.release((c) => (seen.push(c), checkRelease(c)));
    const request = exportOf([ref]);
    const decision = value(await release.decide(w.credential, request));
    const channel = value(await release.open(decision.body.decision, useOf(request)));
    value(await channel.enqueue(value(await channel.decrypt(ref))));
    value(await channel.handoff());
    expect(seen.map((c) => c.step)).toEqual(["dispatch", "decrypt", "enqueue", "handoff"]);
    const walk = (v: unknown): boolean =>
      v instanceof CryptoKey ||
      v instanceof Uint8Array ||
      typeof v === "function" ||
      (typeof v === "object" && v !== null && Object.values(v).some(walk));
    expect(seen.some(walk)).toBe(false);
    expect(holds(utf8(JSON.stringify(seen)), CANARY)).toBe(false);
    expect([w.keys.aes.extractable, w.keys.mac.extractable]).toEqual([false, false]);
  });
});

describe("the secret-use route apart from export (AC7; REQ-SEC-712)", () => {
  const SECRET = {
    kind: "secret.use",
    scope: { name: "API_TOKEN", destination: ["api.example.org:443"], exposure: "header" },
  } as unknown as CapabilityRequirement;
  const ROUTE = { secret: "API_TOKEN", destination: "api.example.org:443", recipient: "rcpt-1" };

  async function secretWorld() {
    const run = await admitRun([{ ...SECRET, mode: "permit", id: "secret" }]);
    const point = value(createDecisionPoint(CONFIG, { grants: () => run.view(), bound: BOUND }));
    const use = effect([SECRET], "observe");
    const decision = await point.point.decide(use, context());
    const flow = await exported({
      recipient: { id: "rcpt-1", route: "api.example.org:443", accepts: ["text/plain"] },
    });
    const { tool } = await boundInputs(flow.w);
    return { point, use, decision, flow, request: tool };
  }

  it("records the secret-use decision and the content export decision as separate records, neither standing in for the other", async () => {
    const { point, use, decision, flow, request } = await secretWorld();
    expect(decision.verdict).toBe("permit");
    const drafts = point.drafts(decision, use, context());
    expect(drafts.map((d) => d.kind)).toEqual(["authority.decision.recorded"]);
    expect(flow.w.journal.records().map((e) => e.kind)).toEqual(["content.disclosure.authorized"]);
    const authorization = (decision as { authorization?: never }).authorization;
    const deps = {
      verify: (...a: Parameters<typeof point.point.verify>) => point.point.verify(...a),
      facts: flow.w.facts,
      releases: flow.release,
    };
    const base = { effect: use, generation: context().generation, route: ROUTE, request };
    expect(checkSecretUse({ ...base, authorization }, deps).verdict).toBe("permit");
    expect(checkSecretUse({ ...base, authorization: undefined }, deps)).toMatchObject({
      verdict: "deny",
      failed: ["authority"],
      code: "secret_use_unauthorized",
    });
    expect(codeOf(await flow.release.open(authorization as never, useOf(flow.request)))).toBe(
      "release_undecided",
    );
  });

  it("refuses a secret use that passes authority but fails an integrity or a flow predicate, and a waiver changes neither", async () => {
    const { point, use, decision, flow, request } = await secretWorld();
    const authorization = (decision as { authorization?: never }).authorization;
    const deps = {
      verify: (...a: Parameters<typeof point.point.verify>) => point.point.verify(...a),
      facts: flow.w.facts,
      releases: flow.release,
    };
    const base = { authorization, effect: use, generation: context().generation, route: ROUTE };
    const waive = [{ by: "hook", kind: "waive", check: "flow", code: "allow_it" }] as const;
    const forged = checkSecretUse({ ...base, request: { ...request }, signals: waive }, deps);
    expect([forged.verdict, forged.failed, forged.code, forged.signals[0]?.effect]).toEqual([
      "deny",
      ["integrity"],
      "flow_fact_unauthenticated",
      "ignored",
    ]);
    const undecided = await flow.w.put(utf8("another private note"));
    const leaked = checkSecretUse({ ...base, request, exports: [undecided] }, deps);
    expect([leaked.verdict, leaked.failed]).toEqual(["deny", ["flow"]]);
    expect(checkSecretUse({ ...base, request, exports: [flow.ref] }, deps).verdict).toBe("permit");
    await flow.release.revoke(flow.decision.body.decision);
    expect(checkSecretUse({ ...base, request, exports: [flow.ref] }, deps).failed).toEqual([
      "flow",
    ]);
    const elsewhere = { ...ROUTE, destination: "other.example.org:443" };
    expect(checkSecretUse({ ...base, request, route: elsewhere }, deps).failed).toEqual(
      expect.arrayContaining(["authority"]),
    );
  });
});

// T99a (REQ-ARCH-911, NFT-6; ADR-389): a decision's chunk count, five times past it by a different amount.
describe("the chunk count past its bound (T99a)", () => {
  it("refuses 1 to 5 chunks past the decision's 4 each limit_exceeded, zero-filled, and delivers the 4 admitted intact", async () => {
    const { w, release, request, decision } = await exported({
      limits: { bytes: CANARY.byteLength, items: 1, chunks: 4 },
    });
    const channel = value(await release.open(decision.body.decision, useOf(request)));
    const admitted = [1, 2, 3, 4].map((n) => `chunk ${n}`);
    for (const [n, text] of admitted.entries()) {
      expect(value(await channel.enqueue(utf8(text)))).toBe(n + 1);
    }
    for (const over of [1, 2, 3, 4, 5]) {
      for (let n = 0; n < over; n += 1) {
        const chunk = utf8(`past ${over}.${n}`);
        expect([over, codeOf(await channel.enqueue(chunk)), chunk.every((x) => x === 0)]).toEqual([
          over,
          "limit_exceeded",
          true,
        ]);
      }
    }
    expect(value(await channel.handoff())).toBe(4);
    expect(w.delivered.map((b) => new TextDecoder().decode(b))).toEqual(admitted);
  });
});
