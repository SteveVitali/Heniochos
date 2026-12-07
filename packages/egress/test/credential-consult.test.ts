import "./no-network.js";
// T94n.4 AC1 (deliverable 1; D-T70-3; REQ-SEC-712; ADR-346): the broker's consult on a permitted
// credentialed route. A request whose loaded rule permits and whose route's binding is held is decided
// once, after its body is read and before any credential is injected: the decider sees the binding and
// the body's `sha256` digest, never a route id, header value, body or path. A deny, an ask, a silent
// decider and an unpaired permit each inject nothing and dial nothing. On a metered route the lease gate
// runs first, so a request it refuses consults nothing, and a lease taken before a refused consult is
// settled unused. A route whose binding is not held, a revoked binding and a tunnel consult nothing.
import { createHash } from "node:crypto";
import {
  BROKER_LIMITS,
  mintPlaceholder,
  EGRESS_PRESET_IDS,
  type EgressDecider,
  type EgressRequestFacts,
  type EgressVerdict,
} from "@heniochos/egress";
import { afterEach, describe, expect, it } from "vitest";
import { dest } from "./cases.js";
import { SECRET, secretWorld, viaTunnel } from "./secret-cases.js";
import { httpRoute, manualWaits, standInLeases, teardown } from "./support.js";

afterEach(teardown);
const BODY = '{"model":"fixture"}';
const sha256 = (s: string) => `sha256:${createHash("sha256").update(s).digest("hex")}`;
/** A decider keeping each consult's facts, answering `answer`. */
function deciding(answer: (facts: EgressRequestFacts) => EgressVerdict | Promise<EgressVerdict>): {
  readonly decider: EgressDecider;
  readonly consults: EgressRequestFacts[];
} {
  const consults: EgressRequestFacts[] = [];
  return { consults, decider: { decide: async (f) => (consults.push(f), answer(f)) } };
}
const pairing = (f: EgressRequestFacts): EgressVerdict => ({
  verdict: "permit",
  ...(f.credential ? { binding: f.credential.binding } : {}),
});
/** Whether the upstream saw the key in any request: a boolean, so no value is printed. */
const sawKey = (w: Awaited<ReturnType<typeof secretWorld>>) =>
  w.up.seen.some((s) => JSON.stringify(s.headers).includes(SECRET));
const model = () =>
  httpRoute("svc", "https://api.example.com", {
    from: { preset: EGRESS_PRESET_IDS.anthropicMessages },
    credential: { slot: "x-api-key" },
  });

describe("the broker's consult on a permitted credentialed route (T94n.4 AC1)", () => {
  it("decides the request once before injecting, on the binding and the body's digest alone", async () => {
    const d = deciding(pairing);
    const w = await secretWorld({ client: { decider: d.decider } });
    const r = await w.call("/v1/messages", { "x-api-key": w.ph }, BODY);
    expect(r.status).toBe(200);
    expect(w.up.seen.length === 1 && w.up.seen[0]?.headers["x-api-key"] === SECRET).toBe(true);
    expect(d.consults).toEqual([
      {
        placement: "pl-1",
        origin: 1,
        mode: "route",
        host: "api.example.com",
        port: 443,
        protocol: "https",
        sni: "api.example.com",
        credential: { binding: w.bindingId, request: sha256(BODY) },
      },
    ]);
    expect(JSON.stringify(d.consults)).not.toMatch(/svc|v1|messages|fixture/u);
  });

  it("refuses a deny with its basis, counted, and an ask approval_required; an unpaired permit injects nothing", async () => {
    const answers: EgressVerdict[] = [
      { verdict: "deny", basis: "default_deny" },
      { verdict: "ask", approval: "ap-0001" },
      { verdict: "permit", binding: "another-binding" },
      { verdict: "permit" },
    ];
    const d = deciding(() => answers[d.consults.length - 1] as EgressVerdict);
    const w = await secretWorld({ client: { decider: d.decider } });
    const out = [];
    for (const _ of answers) {
      out.push(await w.call("/v1/messages", { "x-api-key": w.ph }, BODY));
    }
    await w.handle.flush();
    expect(out.map((r) => [r.status, r.headers["heniochos-refusal"]])).toEqual([
      [403, "default_deny"],
      [403, "approval_required"],
      [403, "placeholder_misplaced"],
      [403, "placeholder_misplaced"],
    ]);
    expect(out[1]?.headers["heniochos-approval"]).toBe("ap-0001");
    expect(w.decided()[0]).toMatchObject({ verdict: "deny", basis: "default_deny", refusals: 1 });
    expect([d.consults.length, w.up.seen.length, sawKey(w)]).toEqual([4, 0, false]);
  });

  it("refuses decider_unavailable when no answer comes within the 2,000 ms deadline, injecting and dialling nothing", async () => {
    const waits = manualWaits();
    const asked: number[] = [];
    const d = deciding(() => new Promise<EgressVerdict>(() => undefined));
    const w = await secretWorld({
      client: { decider: d.decider },
      broker: { wait: (ms) => (asked.push(ms), waits.wait(ms)) },
    });
    const r = w.call("/v1/messages", { "x-api-key": w.ph }, BODY);
    await waits.next();
    waits.elapse();
    const answer = await r;
    expect([answer.status, answer.headers["heniochos-refusal"]]).toEqual([
      503,
      "decider_unavailable",
    ]);
    expect([asked, d.consults.length, w.up.seen.length]).toEqual([[BROKER_LIMITS.decideMs], 1, 0]);
  });

  it("runs the lease gate first on a metered route: a refused lease consults nothing, and a lease before a refused consult is settled unused", async () => {
    const refused = deciding(pairing);
    const leases = standInLeases({ L1: { model_calls: "3" } });
    const broker = { leases, estimate: () => ({ model_calls: "1" }) };
    const none = await secretWorld({
      routes: [model()],
      broker,
      client: { decider: refused.decider },
    });
    const r = await none.call("/v1/messages", { "x-api-key": none.ph }, BODY);
    expect([r.status, r.headers["heniochos-refusal"], refused.consults.length]).toEqual([
      403,
      "budget_exhausted",
      0,
    ]);
    const denied = deciding(() => ({ verdict: "deny", basis: "default_deny" }));
    const w = await secretWorld({
      routes: [model()],
      broker,
      client: { decider: denied.decider, renew: async () => "L1" },
    });
    const a = await w.call("/v1/messages", { "x-api-key": w.ph }, BODY);
    expect([a.status, a.headers["heniochos-refusal"], denied.consults.length]).toEqual([
      403,
      "default_deny",
      1,
    ]);
    const [reserved, settled] = leases.log;
    expect([leases.log.length, reserved?.kind, settled?.kind, settled?.amount]).toEqual([
      2,
      "reserved",
      "settled",
      {},
    ]);
    expect([settled?.attempt === reserved?.attempt, w.up.seen.length]).toEqual([true, 0]);
  });

  it("consults nothing for a binding not held, a binding revoked by its third reflection, or a tunnel", async () => {
    const d = deciding(pairing);
    // Custody holds nothing, so the binding is not held and the placement is minted no placeholder for it.
    const unheld = await secretWorld({ client: { decider: d.decider }, custody: {} });
    const base = unheld.handle.routeBase("pl-1", "svc");
    const ph = mintPlaceholder();
    const r = await unheld.call(
      "/v1/messages",
      { "x-api-key": ph },
      BODY,
      base.ok ? base.value : "",
    );
    expect([r.status, d.consults.length, unheld.up.seen.length]).toEqual([403, 0, 0]);
    const reflecting = await secretWorld({
      client: { decider: d.decider },
      reply: (s) => ({ status: 200, chunks: [String(s.headers["x-api-key"])] }),
    });
    for (let i = 0; i < 4; i++) {
      await reflecting.call("/v1/messages", { "x-api-key": reflecting.ph }, BODY);
    }
    expect([d.consults.length, reflecting.up.seen.length]).toEqual([3, 3]);
    const tunnelled = await secretWorld({
      client: { decider: d.decider },
      extra: { destinations: [dest("api", "api.example.com", "permit")] },
    });
    const port = tunnelled.handle.endpoint.kind === "loopback" ? tunnelled.handle.endpoint.port : 0;
    const line = await viaTunnel(
      port,
      tunnelled.creds.routeToken,
      "api.example.com",
      tunnelled.ca.ca,
      `x-api-key: ${tunnelled.ph}\r\n`,
    );
    expect([line.startsWith("HTTP/1.1"), d.consults.length, sawKey(tunnelled)]).toEqual([
      true,
      3,
      false,
    ]);
  });
});
