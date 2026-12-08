import "./loopback.js";
// T94n.4a deliverable 5 (decision 1, the operator's addendum 21, item 30; ADR-348), over the real SQLite
// store and T94a's sidecar, with the host's unmatched default `ask` and no `ask` grant for any target. Each
// ask is answered only once the broker's record of it is committed on the run's stream, since stage B
// mints from that record only.
// - A command's tunnel to a loopback listener is refused 403 `approval_required` at once. Answered `run`,
//   B commits its group with the grant at `grant-issued@2`, and the pushed version carries it. The retry
//   and the run's next command pass with no new egress decision and no consult; another port is still
//   asked; a second run over the same store asks again (AC6).
// - A route-mode ask (the stub's route narrowed to `ask`, its credential removed) is refused
//   `mint_without_ask` by B: nothing is minted, and the retry is asked again under the same approval.
// - AC7: the tool key's value is in no record, no store file and no model request, and no broker record
//   names a binding. Fake credentials only; every listener is this file's own.
import http from "node:http";
import net from "node:net";
import { type EventEnvelope, digest, unwrap } from "@heniochos/contracts";
import type { EgressPreset } from "@heniochos/contracts/authority";
import { scanStoreFiles } from "@heniochos/ledger/sqlite";
import { describe, expect, it } from "vitest";
import {
  type ControlledTime,
  answerPending,
  kindsOf,
  startAsking,
  until,
} from "./approval-support.js";
import {
  CALLER,
  LOOPBACK,
  STUB_PATH,
  STUB_ROUTE,
  TOOL_KEY,
  brokerWorld,
  connectVia,
  credentialsOf,
  journalOf,
  listenerOf,
  stub,
  stubGrants,
  stubPreset,
} from "./broker-support.js";
import { type Composed, KEY, eventsOf } from "./composed-support.js";
import { storeOf } from "./flow-support.js";
import { later } from "./live-support.js";
import { CLEAN, scanKeys } from "./scan-support.js";

type Run = Awaited<ReturnType<typeof startAsking>>;
type Answer = { readonly status: number; readonly refusal?: string; readonly approval?: string };
const shell = (n: number) => [
  { tool: "shell", id: `toolu_${String(n)}`, input: { argv: [CALLER] } },
];
/** A loopback listener no rule names, counting the connections it accepts. */
async function target(): Promise<{ readonly at: string; readonly accepted: () => number }> {
  let n = 0;
  const server = net.createServer((s) => ((n += 1), s.destroy()));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  later(() => new Promise((resolve) => server.close(resolve)));
  return {
    at: `127.0.0.1:${String((server.address() as net.AddressInfo).port)}`,
    accepted: () => n,
  };
}
/** The stub's preset, its route narrowed to `ask` and its credential removed (as `askingPreset` narrows it). */
function routeAsk(port: number): EgressPreset {
  const { digest: _d, ...body } = stubPreset(port) as unknown as {
    readonly digest: string;
    readonly routes: readonly { readonly credential?: object }[];
  };
  const routes = body.routes.map(({ credential: _c, ...r }) => ({ ...r, verdict: "ask" }));
  const narrowed = { ...body, routes };
  return { ...narrowed, digest: unwrap(digest(narrowed), "sdk-test") } as unknown as EgressPreset;
}
/** A POST to the stub's route through the listener at `port` under `token`, presenting no credential. */
function routePost(port: number, token: string): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      `http://127.0.0.1:${String(port)}/${token}/${STUB_ROUTE}${STUB_PATH}`,
      { method: "POST" },
      (res) =>
        res.resume().on("end", () => {
          const [refusal, approval] = ["heniochos-refusal", "heniochos-approval"].map((h) =>
            res.headers[h] === undefined ? undefined : String(res.headers[h]),
          );
          resolve({
            status: res.statusCode ?? 0,
            ...(refusal ? { refusal } : {}),
            ...(approval ? { approval } : {}),
          });
        }),
    );
    req.on("error", reject);
    req.end("{}");
  });
}
/** Run `n` over `k`, `calls` scripted calls of `CALLER`, each running `body` with its route token; the stub's preset and grants by default. */
async function asking(
  k: Composed,
  time: ControlledTime,
  n: number,
  calls: number,
  body: (r: Run, token: string, call: number) => Promise<void>,
  preset = stubPreset,
  grants = stubGrants,
) {
  const s = await stub();
  const holder: { r?: Run } = {};
  let call = 0;
  const r = await startAsking(
    k,
    n,
    Array.from({ length: calls }, (_, i) => shell(i + 1)),
    {
      time,
      host: { programs: [CALLER], grants: grants(s.port), unmatched: "ask" },
      backend: {
        brokerHop: true,
        programs: {
          [CALLER]: async (_o, request, echo) => {
            call += 1;
            await body(holder.r as Run, credentialsOf(request)?.routeToken ?? "", call);
            return echo?.("called");
          },
        },
      },
      edit: (request, deps) => [
        { ...request, placement: { ...request.placement, presets: [preset(s.port)] } },
        deps,
      ],
    },
  );
  holder.r = r;
  const exit = await r.exit();
  return { exit, seen: s.seen, events: await eventsOf(k, r.run) };
}
/** The run's events once the broker's record of `approval`'s ask is committed on its stream. */
const recorded = (r: Run, approval: string | undefined) =>
  until(r, (es) =>
    kindsOf(es, "egress.request.decided").some(
      (e) => (e.payload as { approval?: string }).approval === approval,
    ),
  );
const egressDecisions = (events: readonly EventEnvelope[]) =>
  kindsOf(events, "authority.decision.recorded")
    .filter((e) => (e.payload as { origin?: string }).origin === "egress")
    .map((e) => {
      const d = e.payload as { verdict: string; kinds: string[] };
      return [d.verdict, d.kinds];
    });
const ofApproval = (events: readonly EventEnvelope[], kind: string, approval?: string) =>
  kindsOf(events, kind).filter(
    (e) => (e.payload as { key?: { approval?: string } }).key?.approval === approval,
  );
const loads = (events: readonly EventEnvelope[]) =>
  kindsOf(events, "egress.policy.loaded").map((e) => (e.payload as { version: number }).version);

describe("decision 1's grant on the composed run (AC5, AC6, AC7; REQ-SEC-220)", () => {
  it("mints the approved tunnel through stage B: the retry and the next command pass with no new decision, another port and a second run still ask", async () => {
    const { k, time } = await brokerWorld("default-ask");
    const [t, other] = [await target(), await target()];
    const seen: Record<string, Answer | number> = {};
    const one = await asking(k, time, 61, 2, async (r, token, call) => {
      if (call === 2) {
        seen.next = await connectVia(listenerOf(k), token, t.at);
        return;
      }
      const asked = await connectVia(listenerOf(k), token, t.at);
      seen.asked = asked;
      seen.accepted = t.accepted();
      await recorded(r, asked.approval);
      await answerPending(r, { scope: "run", operation: "op-1" });
      await r.started.egress?.idle();
      seen.retry = await connectVia(listenerOf(k), token, t.at);
      seen.other = await connectVia(listenerOf(k), token, other.at);
    });
    expect(one.exit.outcome).toMatchObject({ kind: "completed" });
    const approval = (seen.asked as Answer).approval;
    expect([seen.asked, seen.accepted]).toEqual([
      { status: 403, refusal: "approval_required", approval },
      0,
    ]);
    expect([seen.retry, seen.next, t.accepted()]).toEqual([{ status: 200 }, { status: 200 }, 2]);
    // Another port is still asked, under its own approval, and holds no connection.
    expect(seen.other).toMatchObject({ status: 403, refusal: "approval_required" });
    expect([(seen.other as Answer).approval === approval, other.accepted()]).toEqual([false, 0]);
    // B's one group, the grant at revision 2, and the version carrying it pushed.
    const journal = await journalOf(k);
    const grant = kindsOf(journal, "authority.grant.issued");
    expect([
      ofApproval(journal, "authority.issuance.issued", approval).length,
      grant.map((e) => [e.schema.id, (e.payload as { basis?: string }).basis]),
      kindsOf(journal, "authority.issuance.refused"),
    ]).toEqual([1, [["heniochos/authority/grant-issued@2", "default-ask"]], []]);
    const versions = loads(one.events);
    expect(Math.max(...versions)).toBe((grant[0]?.payload as { version: number }).version);
    // The ask's decision only: the retry, the next command and the other port's tunnel decide nothing more
    // than the other port's ask, and no credential is consulted.
    expect(egressDecisions(one.events)).toEqual([
      ["ask", ["net.connect"]],
      ["ask", ["net.connect"]],
    ]);
    // AC7: the tool key's value nowhere, as booleans, and no broker record names a binding.
    const scan = scanStoreFiles(storeOf(k), [new TextEncoder().encode(TOOL_KEY)]);
    expect([
      JSON.stringify([...one.events, ...journal]).includes(TOOL_KEY),
      scan.files.length === 0 || scan.findings.length > 0,
      [...k.bodies.map((b) => new TextDecoder().decode(b)), JSON.stringify(k.heads)].some((s) =>
        s.includes(TOOL_KEY),
      ),
      kindsOf(one.events, "egress.request.decided").some(
        (e) => (e.payload as { binding?: string }).binding,
      ),
    ]).toEqual([false, false, false, false]);
    // AC6: a second run over the same store and host policy asks again for the same destination.
    const again: Answer[] = [];
    await asking(k, time, 62, 1, async (_r, token) => {
      again.push(await connectVia(listenerOf(k), token, t.at));
    });
    expect([again[0]?.status, again[0]?.refusal, t.accepted()]).toEqual([
      403,
      "approval_required",
      2,
    ]);
    // T94n.6a AC4: both runs' store files with keys.db, records and blobs hold neither key.
    expect(scanKeys(k.w.home, [KEY, TOOL_KEY])).toMatchObject(CLEAN);
  });

  it("refuses a route-mode ask's mint: nothing is minted, and the retry is asked again under the same approval", async () => {
    const { k, time } = await brokerWorld("default-ask-route");
    const seen: Answer[] = [];
    const run = await asking(
      k,
      time,
      63,
      1,
      async (r, token) => {
        const asked = await routePost(listenerOf(k), token);
        seen.push(asked);
        await recorded(r, asked.approval);
        await answerPending(r, { scope: "run", operation: "op-1" });
        await r.started.egress?.idle();
        seen.push(await routePost(listenerOf(k), token));
      },
      routeAsk,
      // No `secret.use` grant: the narrowed route declares no credential slot.
      () => [LOOPBACK],
    );
    expect(run.exit).toMatchObject({ outcome: { kind: "completed" } });
    const approval = seen[0]?.approval;
    const ask = { status: 403, refusal: "approval_required", approval };
    expect([seen, run.seen]).toEqual([[ask, ask], []]);
    const journal = await journalOf(k);
    expect([
      ofApproval(journal, "authority.issuance.refused", approval).map(
        (e) => (e.payload as { code: string }).code,
      ),
      kindsOf(journal, "authority.grant.issued"),
      new Set(loads(run.events)).size,
    ]).toEqual([["mint_without_ask"], [], 1]);
  });
});
