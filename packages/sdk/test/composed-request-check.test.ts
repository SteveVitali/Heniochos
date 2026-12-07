import "./loopback.js";
// T94n.4c AC3 and AC6 (deliverables 4, 5 and 8; D-T94n.4b-1; REQ-SEC-712, REQ-SEC-202, REQ-SEC-203,
// REQ-RUN-208; ADR-351), over the real SQLite store and the real sidecar child, the model's requests
// crossing its broker to a loopback stub on a fresh run's test policy (`stubModelPolicy`):
// - each credentialed model request is decided in the recorder's hook: its `model-request` permit commits
//   through the run's writer after its `flow.context.bound` and before its `model.call.requested`, the
//   broker's consult passes the request check, and the stub receives the fake key;
// - a body no decision binds, posted on the model route under the run's own token and placeholder, is
//   refused `default_deny`, and so is a completed request's exact replay, its authorization consumed;
// - with the run's `secret.use` grant revoked mid-run, the next request is denied in the hook, recorded,
//   and never sent;
// - AC6: no key value in a record, a store file, or a model request's body or headers.
// Fake credentials only; every root is temporary; the stub is this file's own.
import { describe, expect, it } from "vitest";
import type { RunFlow } from "../src/defaults/run-flow.js";
import type { ApprovalRun } from "./approval-support.js";
import { KEY, NAME, ofKind } from "./composed-support.js";
import { leaseWorld, modelStub, overHttp, startLeased } from "./lease-support.js";
import { NONE, payloadOf, recordsOf, utf8 } from "./request-check-support.js";

const FILES = { files: { "notes.txt": "hello" } };
const reads = (n: number) =>
  Array.from({ length: n }, (_, i) => [
    { tool: "read", id: `toolu_${String(i)}`, input: { path: "notes.txt" } },
  ]);

describe("the model route's request check on the composed run (T94n.4c AC3, AC6)", () => {
  it("decides and records each request before it is sent, permits its consult once, and refuses an undecided body and a replay default_deny", async () => {
    const posts: { status: number; refusal: string | null }[] = [];
    // After the run's first request is answered: under its own token and placeholder, a body no decision
    // binds, then that request's exact replay.
    const w = await leaseWorld(
      "request-check",
      (f) =>
        (async (url: string, init?: RequestInit) => {
          const r = await f(url, init);
          if (posts.length === 0) {
            const body = utf8(init?.body);
            for (const b of [`${body} `, body]) {
              const p = await overHttp(url, {
                method: "POST",
                headers: init?.headers ?? {},
                body: new TextEncoder().encode(b),
              });
              posts.push({ status: p.status, refusal: p.headers.get("heniochos-refusal") });
              await p.text();
            }
          }
          return r;
        }) as typeof fetch,
    );
    const s = await modelStub(reads(2));
    let flow: RunFlow | undefined;
    const r = await startLeased(w, 31, s, {
      backend: FILES,
      build: { flow: { observe: (f) => void (flow = f) } },
    });
    expect(await r.exit()).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const c = await recordsOf(w.k, r.run);
    expect(posts).toEqual([
      { status: 403, refusal: "default_deny" },
      { status: 403, refusal: "default_deny" },
    ]);
    // Each request: its flow fact, then its recorded permit, then its record, in that order.
    expect(c.order).toEqual(w.k.bodies.flatMap(() => ["context", "permit", "requested"]));
    expect(c.decided).toEqual(c.requested);
    // Only the run's own requests reached the stub, each with the key; each consult passed the check.
    expect(s.bodies).toHaveLength(w.k.bodies.length);
    expect(s.heads.every((h) => h["x-api-key"] === KEY)).toBe(true);
    expect(flow?.checked()).toEqual(
      c.requested.map((q) => ({ call: q.call, attempt: q.attempt, verdict: "permit", failed: [] })),
    );
    const refused = ofKind(c.events, "egress.request.decided")
      .map(payloadOf)
      .filter((p) => p.verdict === "deny");
    expect(refused.map((p) => p.basis)).toEqual(["default_deny", "default_deny"]);
    expect(c.leaked).toEqual(NONE);
  });

  it("denies in the hook, records, and never sends a request after the run's secret.use grant is revoked mid-run", async () => {
    const w = await leaseWorld("request-check-revoked");
    const s = await modelStub(reads(2));
    const holder: { r?: ApprovalRun; revoked?: unknown } = {};
    // As the first request reaches the stub, the operator revokes the model key's grant.
    s.before = async (n) => {
      for (let m = 0; n === 1 && m < 2_000 && !holder.r; m += 1) {
        await new Promise((resolve) => setImmediate(resolve));
      }
      const authority = holder.r?.started.approvals()?.authority;
      const use = authority
        ?.view()
        .grants({ kind: "secret.use" })
        .find((g) => (g.scope as { name?: string }).name === NAME);
      const id = (use?.id as unknown as { id: string } | undefined)?.id;
      if (n === 1 && authority && id !== undefined) {
        holder.revoked = await authority.revoke(id, "operator");
      }
    };
    const r = await startLeased(w, 32, s, { backend: FILES });
    holder.r = r;
    await r.exit();
    const c = await recordsOf(w.k, r.run);
    expect(holder.revoked).toMatchObject({ ok: true });
    expect(s.bodies).toHaveLength(1);
    expect(c.requested.map((q) => q.call)).toHaveLength(1);
    // The first request's permit, then every later request's deny, each recorded and none sent.
    expect(c.verdicts[0]).toBe("permit");
    expect(c.verdicts.length).toBeGreaterThan(1);
    expect(c.verdicts.slice(1).every((v) => v === "deny")).toBe(true);
    expect(c.order.slice(0, 3)).toEqual(["context", "permit", "requested"]);
    expect(c.order.filter((t) => t === "requested")).toHaveLength(1);
    expect(c.leaked).toEqual(NONE);
  });
});
