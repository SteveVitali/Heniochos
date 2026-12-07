import "./loopback.js";
// T94n.4 AC6 (deliverables 2 and 5; D-T70-3; REQ-SEC-712, REQ-SEC-447; ADR-346), through the real sidecar
// and the broker's listener: the stub preset's credentialed route permits on the `exec` placement, with
// no `net.connect` grant, so before ADR-346 its binding was injected with no check. Each request on it is
// now consulted: the decider decides an effect for its origin that requires only the binding's
// `secret.use`, records it, and runs the run's secret-use check before the binding returns. With the
// grant revoked mid-run (T94l.1's form) the request is refused and the stub sees nothing. AC7: the key's
// value is in no record, no store file, no model request and no frame the sidecar sent. Fake credentials
// only; every root is temporary; the stub is this file's own.
import { scanStoreFiles } from "@heniochos/ledger/sqlite";
import { describe, expect, it } from "vitest";
import type { RunFlow } from "../src/defaults/run-flow.js";
import { kindsOf, startAsking } from "./approval-support.js";
import {
  CALLER,
  TOOL_KEY,
  TOOL_KEY_NAME,
  brokerWorld,
  credentialsOf,
  postVia,
  stub,
  stubGrants,
  stubPreset,
} from "./broker-support.js";
import { eventsOf } from "./composed-support.js";
import { storeOf } from "./flow-support.js";

type Run = Awaited<ReturnType<typeof startAsking>>;
const shell = { tool: "shell", id: "toolu_1", input: { argv: [CALLER] } };

/** Run `n` whose `CALLER` runs `before`, then posts once to the stub's permitting route. */
async function posting(label: string, n: number, before?: (r: Run) => Promise<void>) {
  const { k, time } = await brokerWorld(label);
  const s = await stub();
  let flow: RunFlow | undefined;
  const statuses: number[] = [];
  const holder: { r?: Run } = {};
  const r = await startAsking(k, n, [[shell]], {
    time,
    host: { programs: [CALLER], grants: stubGrants(s.port) },
    backend: {
      brokerHop: true,
      programs: {
        [CALLER]: async (_o, request, echo) => {
          await before?.(holder.r as Run);
          const credentials = credentialsOf(request);
          statuses.push(credentials ? (await postVia(credentials)).status : 0);
          await k.brokers.at(-1)?.flush();
          return echo?.("called");
        },
      },
    },
    edit: (request, deps) => [
      { ...request, placement: { ...request.placement, presets: [stubPreset(s.port)] } },
      deps,
    ],
    build: { flow: { observe: (f) => void (flow = f) } },
  });
  holder.r = r;
  await r.exit();
  const events = await eventsOf(k, r.run);
  const egress = kindsOf(events, "authority.decision.recorded").filter(
    (e) => (e.payload as { origin?: string }).origin === "egress",
  );
  const decided = kindsOf(events, "egress.request.decided");
  // AC7: where the key's value would show, as booleans, so no value is printed.
  const scan = scanStoreFiles(storeOf(k), [new TextEncoder().encode(TOOL_KEY)]);
  const leaked = {
    records: JSON.stringify(events).includes(TOOL_KEY),
    // A scan that read no file finds nothing, so it counts as a leak.
    store: scan.files.length === 0 || scan.findings.length > 0,
    requests: [...k.bodies.map((b) => new TextDecoder().decode(b)), JSON.stringify(k.heads)].some(
      (t) => t.includes(TOOL_KEY),
    ),
  };
  return { statuses, seen: s.seen, egress, decided, flow: flow as RunFlow, leaked };
}
const NONE = { records: false, store: false, requests: false };

describe("the exec placement's permitted credentialed route (T94n.4 AC6)", () => {
  it("checks the request against a recorded secret.use decision for its origin before the binding is injected", async () => {
    const c = await posting("exec-credential-permit", 47);
    expect(c.statuses).toEqual([200]);
    expect(c.seen.length === 1 && c.seen[0] === TOOL_KEY).toBe(true);
    expect(
      c.egress.map((e) => [
        e.scope.effect,
        (e.payload as { verdict: string }).verdict,
        (e.payload as { kinds: string[] }).kinds,
      ]),
    ).toEqual([[1, "permit", ["secret.use"]]]);
    expect(c.flow.checked()).toEqual([{ effect: 1, verdict: "permit", failed: [] }]);
    const injected = c.decided.find((e) => (e.payload as { binding?: string }).binding);
    expect(Number(c.egress[0]?.seq)).toBeLessThan(Number(injected?.seq));
    expect(c.leaked).toEqual(NONE);
  });

  it("refuses the request with the stub's secret.use grant revoked mid-run, injecting nothing", async () => {
    const c = await posting("exec-credential-revoked", 48, async (r) => {
      const authority = r.started.approvals()?.authority;
      const use = authority
        ?.view()
        .grants({ kind: "secret.use" })
        .find((g) => (g.scope as { name?: string }).name === TOOL_KEY_NAME);
      const revoked = await authority?.revoke(
        (use?.id as unknown as { id: string }).id,
        "operator",
      );
      expect(revoked).toMatchObject({ ok: true });
    });
    expect(c.statuses).toEqual([403]);
    expect(c.seen).toEqual([]);
    expect(c.egress).toHaveLength(1);
    expect(["deny", "ask"]).toContain((c.egress[0]?.payload as { verdict: string }).verdict);
    expect((c.egress[0]?.payload as { kinds: string[] }).kinds).toEqual(["secret.use"]);
    expect(c.flow.checked()).toEqual([]);
    expect(c.decided.some((e) => (e.payload as { binding?: string }).binding)).toBe(false);
    expect(c.leaked).toEqual(NONE);
  });
});
