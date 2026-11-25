import "./no-network.js";
// T79's approvals and content methods (spec §9.6 REQ-DX-210, -213, -214, REQ-POS-215, -412; §4.1
// REQ-ARCH-809): approvals as resources with an `eligible` flag per principal, answered by binding
// digest through the mediator and never pushed as a request (AC3); owner and denied reads and the
// four states, plaintext only in process (AC4); exports as T70's recorded decision, plaintext only
// when explicit, re-checked at each step, recorded with their destination, and none by default
// (AC5); and the router's credentials held in memory only (ruling 1). Stand-ins in c0-support.ts.
import type { EngineFrame } from "@heniochos/contracts/engine";
import type { ContentResult } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import { credentialed } from "../src/index.js";
import { DENIAL, PLAINTEXT, type World, c0World, ref, until, viewOf } from "./c0-support.js";
import { OWNER } from "./engine-support.js";
import { RUN } from "./support.js";

const H = (c: string) => `sha256:${c.repeat(64)}`;
const plain = (text = PLAINTEXT): ContentResult => ({
  state: "ok",
  bytes: new TextEncoder().encode(text),
  mediaType: "text/plain",
  losses: [],
});
const base64 = Buffer.from(PLAINTEXT).toString("base64");
/** Everything that left the engine other than the presented read: what no plaintext may reach. */
const outbound = (w: World, more: unknown[] = []) =>
  JSON.stringify([w.receipts.receipts, w.world.provenance, w.world.decisions, w.trail, ...more]);
async function withApproval(cls: "routine" | "human-interactive" = "routine") {
  const w = await c0World();
  w.started.push(RUN);
  w.world.views.push(viewOf("approval-1", RUN, cls));
  return w;
}
const answer = (w: World, binding: string, choice: "approve" | "deny", as: unknown = w.owner) =>
  w.call(
    "approvals/answer",
    { operationId: `op-${choice}`, approval: "approval-1", binding, answer: choice },
    as,
  );
const eligibleOf = (f: EngineFrame | undefined) =>
  f?.type === "delta"
    ? (f.delta as { approvals: { eligible: boolean }[] }).approvals[0]
    : undefined;

describe("approvals as resources (AC3; REQ-DX-210, REQ-POS-412)", () => {
  it("lists a pending approval and pushes it to two clients, each marked eligible for its own principal", async () => {
    const w = await withApproval();
    const reviewer = w.open(undefined, "reviewer-2");
    const listed = await w.call("approvals/list", {});
    const byReviewer = await w.call("approvals/list", {}, reviewer);
    expect(listed.result?.approvals).toMatchObject([{ approval: "approval-1", eligible: true }]);
    expect(byReviewer.result?.approvals).toMatchObject([{ eligible: false }]);
    const pushed = [];
    for (const as of [w.owner, reviewer]) {
      const s = await w.call("approvals/watch", {}, as);
      const id = (s.result as { subscription: string }).subscription;
      pushed.push((await w.framesOf(id, (f) => f.length > 0))[0]);
      w.streams.close(id);
    }
    expect(pushed.map((f) => f?.type)).toEqual(["delta", "delta"]);
    expect(pushed.map((f) => eligibleOf(f)?.eligible)).toEqual([true, false]);
  });
  it("refuses an answer with the wrong binding digest through the mediator, and commits the right one", async () => {
    const w = await withApproval();
    const wrong = await answer(w, H("0"), "deny");
    expect(wrong.result).toMatchObject({
      class: "refused-before-mutation",
      refusal: { code: "answer_binding_mismatch" },
    });
    expect(w.world.resolved).toEqual([]);
    const right = await answer(w, H("b"), "deny");
    expect(right.result?.class).toBe("success");
    expect(w.trail.filter((t) => t.startsWith("mediator.answer"))).toEqual([
      "mediator.answer:op-deny",
      "mediator.answer:op-deny",
    ]);
  });
  it("sends no server-initiated request: every push is a frame of the closed set, never a JSON-RPC request", async () => {
    const w = await withApproval();
    const s = await w.call("approvals/watch", {});
    const id = (s.result as { subscription: string }).subscription;
    const reading = w.framesOf(id, (f) => f.length >= 2);
    await answer(w, H("b"), "deny");
    const frames = await reading;
    w.streams.close(id);
    expect(frames.map((f) => f.type)).toEqual(["delta", "delta"]);
    expect(frames.some((f) => "method" in f || "id" in f)).toBe(false);
    expect(frames.map((f) => f.type === "delta" && f.delta)).toEqual([
      { approvals: [expect.objectContaining({ state: "pending" })] },
      { approvals: [expect.objectContaining({ state: "denied", eligible: false })] },
    ]);
  });
  it("refuses a sandbox-widening approval from a non-interactive decider in the authority service; the decider kind is on its resolution", async () => {
    const w = await withApproval("human-interactive");
    const rule = w.open(undefined, OWNER.principal, "policy");
    const approved = await answer(w, H("b"), "approve", rule);
    expect(approved.result).toMatchObject({
      class: "refused-before-mutation",
      refusal: { code: "ineligible_answerer" },
    });
    expect(w.world.resolved).toEqual([]);
    const denied = await answer(w, H("b"), "deny", rule);
    expect(denied.result?.class).toBe("success");
    expect(w.world.resolved).toEqual([
      { approval: "approval-1", resolution: "denied", decider: { kind: "policy" } },
    ]);
  });
});

describe("content/read (AC4; REQ-DX-213)", () => {
  it("lets the owner read with no per-read decision, presenting bytes only on an explicit request", async () => {
    const w = await c0World();
    w.contents.set(ref("1").digest, plain());
    const meta = await w.call("content/read", { ref: ref("1") });
    expect(meta.result).toEqual({ ref: ref("1"), state: "available" });
    const shown = await w.call("content/read", { ref: ref("1"), present: true });
    expect(shown.result).toEqual({ ref: ref("1"), state: "available", data: base64 });
    expect(w.trail.some((t) => t.startsWith("decideRead"))).toBe(false);
    expect(outbound(w)).not.toContain(PLAINTEXT);
    expect(outbound(w)).not.toContain(base64);
  });
  it("answers a denied non-owner read denied with its decision, before any byte is read", async () => {
    const w = await c0World();
    w.contents.set(ref("2", "x").digest, plain());
    const denied = await w.call("content/read", { ref: ref("2", "x"), present: true });
    expect(denied.result).toEqual({
      ref: ref("2", "x"),
      state: "denied",
      decision: DENIAL,
    });
    expect(w.world.reads).toEqual([]);
  });
  it.each([
    ["erased", { state: "erased", scope: {}, by: {} }],
    ["redacted", { state: "redacted", by: {} }],
    ["expired", { state: "expired", by: {} }],
    ["missing", { state: "missing" }],
  ] as const)("passes the %s state through", async (state, result) => {
    const w = await c0World();
    w.contents.set(ref("3").digest, result as unknown as ContentResult);
    const read = await w.call("content/read", { ref: ref("3"), present: true });
    expect(read.result).toEqual({ ref: ref("3"), state });
  });
});

describe("content/export (AC5; REQ-DX-214, REQ-ARCH-809, REQ-POS-215)", () => {
  const exporting = async (revokeBefore?: "decrypt" | "enqueue" | "handoff") => {
    const w = await c0World({ exports: ["file:out"] });
    w.contents.set(ref("1").digest, plain());
    w.contents.set(ref("4").digest, plain("second-item"));
    w.world.revokeBefore = revokeBefore;
    return w;
  };
  const run = (w: World, plaintext?: boolean) =>
    w.call("content/export", {
      operationId: `op-export-${String(plaintext)}`,
      selection: [ref("1"), ref("4")],
      destination: "file:out",
      ...(plaintext === undefined ? {} : { plaintext }),
    });

  it("records one content.export decision, holds no content by default, and records the export with its destination", async () => {
    const w = await exporting();
    const res = await run(w);
    expect(res.result?.receipt?.result).toMatchObject({ delivery: "reference-only", items: 0 });
    expect(w.world.decisions).toMatchObject([
      { operation: "content.export", delivery: "reference-only", recipient: { id: "file:out" } },
    ]);
    expect(w.trail.filter((t) => t.startsWith("release.decrypt"))).toEqual([]);
    expect(w.world.delivered).toEqual([]);
    expect(w.world.provenance).toMatchObject([
      { destination: "file:out", delivery: "reference-only", items: 0, by: OWNER.principal },
    ]);
  });
  it("lets plaintext leave only with plaintext: true, through each re-checked step", async () => {
    const w = await exporting();
    await run(w, false);
    expect(w.world.delivered).toEqual([]);
    const res = await run(w, true);
    expect(res.result?.receipt?.result).toMatchObject({ delivery: "plaintext", items: 2 });
    expect(w.world.delivered.map((b) => new TextDecoder().decode(b))).toEqual([
      PLAINTEXT,
      "second-item",
    ]);
    const steps = w.trail.filter((t) => /^release\.(decrypt|enqueue|handoff)/u.test(t));
    expect(steps).toEqual([
      "release.decrypt",
      "release.enqueue",
      "release.handoff",
      "release.decrypt",
      "release.enqueue",
      "release.handoff",
    ]);
    expect(w.world.provenance.at(-1)).toMatchObject({ delivery: "plaintext", items: 2 });
    expect(outbound(w)).not.toContain(PLAINTEXT);
  });
  it.each(["decrypt", "enqueue", "handoff"] as const)(
    "stops at the %s step when authority is revoked before it, and nothing more leaves",
    async (step) => {
      const w = await exporting(step);
      const res = await run(w, true);
      expect(res.result?.receipt?.result).toMatchObject({ items: 0, stopped: "authority_revoked" });
      expect(w.world.delivered).toEqual([]);
      const after = w.trail.slice(w.trail.indexOf(`release.${step}`) + 1);
      expect(after.filter((t) => /^release\.(decrypt|enqueue|handoff)/u.test(t))).toEqual([]);
      expect(w.world.provenance).toMatchObject([{ items: 0 }]);
    },
  );
  it("with the default configuration, exports nothing and records nothing: no telemetry or content leaves", async () => {
    const w = await c0World();
    w.contents.set(ref("1").digest, plain());
    const res = await w.call("content/export", {
      operationId: "op-x",
      selection: [ref("1")],
      destination: "file:out",
      plaintext: true,
    });
    expect(res.result).toMatchObject({
      class: "refused-before-mutation",
      refusal: { code: "export_unconfigured" },
    });
    expect(w.world.decisions).toEqual([]);
    expect(w.world.provenance).toEqual([]);
    expect(w.world.delivered).toEqual([]);
    expect(w.world.reads).toEqual([]);
  });
  it("refuses an export of an item the principal cannot read, before any decision", async () => {
    const w = await exporting();
    const res = await w.call("content/export", {
      operationId: "op-y",
      selection: [ref("5", "x")],
      destination: "file:out",
    });
    expect(res.result).toMatchObject({ refusal: { code: "forbidden" } });
    expect(w.world.decisions).toEqual([]);
  });
});

describe("the router's credentials (ruling 1)", () => {
  it("hands each handler its principal's own credential, which no frame, body, receipt or error carries", async () => {
    const w = await withApproval();
    w.contents.set(ref("1").digest, plain());
    const s = await w.call("runs/start", { operationId: "op-1", definition: { inline: { a: 1 } } });
    await until(async () => (await w.r.ledger.reader.head(RUN)).kind === "committed");
    const sub = await w.call("approvals/watch", {});
    const id = (sub.result as { subscription: string }).subscription;
    const frames = await w.framesOf(id, (f) => f.length > 0);
    w.streams.close(id);
    const errors = [
      await w.call("runs/get", {}),
      await w.call("content/read", { ref: ref("9", "x") }),
      await w.call("runs/send", { operationId: "op-2", run: { ...RUN, run: "x" }, input: {} }),
    ];
    const records: unknown[] = [];
    for await (const e of w.r.ledger.reader.events(RUN)) {
      records.push(e);
    }
    const all = JSON.stringify([s, frames, errors, records, w.receipts.receipts, w.authority]);
    expect(all).not.toContain("credential-marker");
    expect(JSON.stringify(w.authority)).toBe("{}");
  });
  it("drops a credential when its auth session closes, or when the authority no longer authorizes it", () => {
    const sessions = new Map<object, boolean>();
    const inner = {
      authorize: (c: unknown) =>
        sessions.get(c as object)
          ? ({ ok: true, value: { session: "s-1", subject: {} } } as never)
          : ({ ok: false, error: { code: "not_authenticated" } } as never),
    };
    const a = credentialed(inner);
    const cred = {};
    sessions.set(cred, true);
    a.authorize(cred, { method: "runs/get", action: "run.observe" });
    expect(a.credential({ session: "s-1" } as never)).toBe(cred);
    sessions.set(cred, false);
    a.authorize(cred, { method: "runs/get", action: "run.observe" });
    expect(a.credential({ session: "s-1" } as never)).toBeUndefined();
    sessions.set(cred, true);
    a.authorize(cred, { method: "runs/get", action: "run.observe" });
    a.drop("s-1");
    expect(a.credential({ session: "s-1" } as never)).toBeUndefined();
  });
});
