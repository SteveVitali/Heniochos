import "./loopback.js";
// T94j.1 deliverables 1 and 2 (D-T59-5's decider clause; REQ-SEC-420, REQ-SEC-421; ADR-318), over the real
// SQLite store and T94a's sidecar: a stand-in command reaches the broker's listener with its dispatch's
// route token, and sends a tunnel `CONNECT` to a loopback listener. Only the host's `ask` grant for that
// tunnel names it, an origin-scoped `net.connect` grant (test-only policy, `broker-support`'s `egressAsk`),
// so stage B carves its run grant out of that matched grant (an unmatched ask mints its own: T94n.4a).
// - The broker's decider is bound on every composed run: the miss's decision commits on the run's
//   writer, with `net.connect`'s normalized facts only and the host clock's instant, before the 403.
// - An asked miss is refused at once with its approval id and holds no connection. Its approval
//   request is the ordinal's latest proposing step, folded afresh from the record through the
//   decider's builder; a tool's ask on the same ordinal folds as before it. Approved, the egress
//   approval takes stage B through the run's one continuation, with no waited call, and the version
//   carrying B's grant is pushed; the retry's decision permits on B's grant at that version.
// - With no approval route, the egress approval takes its system denial before the 403.
// - A grant revoked before the push denies the retry.
// The loopback grant is test-only policy (`broker-support`). Fake credentials only.
import net from "node:net";
import type { ContentRef, EventEnvelope } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import type { ComposedRunDeps, ComposedRunRequest } from "@heniochos/sdk";
import { foldPresented } from "../src/defaults/run-egress.js";
import {
  ASKED,
  answerPending,
  kindsOf,
  startAsking,
  suspended,
  until,
} from "./approval-support.js";
import {
  CALLER,
  brokerWorld,
  connectVia,
  credentialsOf,
  egressAsk,
  journalOf,
  listenerOf,
  stub,
  stubGrants,
  stubPreset,
  whenJournal,
} from "./broker-support.js";
import { type Composed, eventsOf, runOf } from "./composed-support.js";
import { later } from "./live-support.js";

const shell = (id: string, program: string) => ({ tool: "shell", id, input: { argv: [program] } });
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
const egressDecisions = (events: readonly EventEnvelope[]) =>
  kindsOf(events, "authority.decision.recorded").filter(
    (e) => (e.payload as { origin?: string }).origin === "egress",
  );
const store = (k: Composed) => {
  const s = k.c.store();
  if (!s.ok) {
    throw new Error(s.error.code);
  }
  return s.value.ledger.reader;
};
/** The run's options with the stub's preset on its exec placement and the host's grants for it. */
const over = async (k: Composed) => {
  const s = await stub();
  return {
    host: { programs: [CALLER], grants: stubGrants(s.port) },
    edit: (
      request: ComposedRunRequest,
      deps: ComposedRunDeps,
    ): readonly [ComposedRunRequest, ComposedRunDeps] => [
      { ...request, placement: { ...request.placement, presets: [stubPreset(s.port)] } },
      deps,
    ],
    k,
  };
};

describe("the broker's decider on the composed run (AC1)", () => {
  it("commits a denied miss's decision, facts only and at the host's instant, before its 403", async () => {
    const { k, time } = await brokerWorld("egress-deny");
    const t = await target();
    const o = await over(k);
    const seen: { answer?: unknown; before: number; after: number; decided: number }[] = [];
    const r = await startAsking(k, 33, [[shell("toolu_1", CALLER)]], {
      time,
      host: { ...o.host, unmatched: "deny" },
      edit: o.edit,
      backend: {
        brokerHop: true,
        programs: {
          [CALLER]: async (_o, request, echo) => {
            const before = Date.now();
            const answer = await connectVia(
              listenerOf(k),
              credentialsOf(request)?.routeToken ?? "",
              t.at,
            );
            const after = Date.now();
            // At the 403, the decision is committed.
            seen.push({
              answer,
              before,
              after,
              decided: egressDecisions(await eventsOf(k, r.run)).length,
            });
            return echo?.("called");
          },
        },
      },
    });
    await r.exit();
    const events = await eventsOf(k, r.run);
    const [call] = seen;
    expect(call?.answer).toEqual({ status: 403, refusal: "default_deny" });
    expect(call?.decided).toBe(1);
    expect(t.accepted()).toBe(0);
    const [decision] = egressDecisions(events);
    const shellIntent = kindsOf(events, "effects.effect.intended")[0];
    const body = decision?.payload as {
      verdict: string;
      effect: number;
      kinds: string[];
      evaluatedAt: string;
    };
    expect([body.verdict, body.kinds, body.effect]).toEqual([
      "deny",
      ["net.connect"],
      (shellIntent?.scope as { effect: number }).effect,
    ]);
    expect((decision?.scope as { effect?: number }).effect).toBe(body.effect);
    const at = Date.parse(body.evaluatedAt);
    expect(at >= (call?.before ?? 0) && at <= (call?.after ?? 0)).toBe(true);
  });
});

describe("an egress ask answered by the approval flows (AC1)", () => {
  it("refuses an asked miss at once, folds it as its ordinal's latest step, issues it through stage B and pushes the version its retry passes on", async () => {
    const { k, time } = await brokerWorld("egress-ask");
    const t = await target();
    const o = await over(k);
    const seen: Record<string, unknown> = {};
    const reader = store(k);
    const r = await startAsking(k, 34, [[shell("toolu_1", ASKED)]], {
      time,
      // The call's gate ordinal is 1: no effect precedes it.
      host: { ...o.host, grants: [...o.host.grants, egressAsk(runOf(34), 1, t.at)] },
      edit: o.edit,
      backend: {
        brokerHop: true,
        programs: {
          [ASKED]: async (_o, request, echo) => {
            const token = credentialsOf(request)?.routeToken ?? "";
            seen.asked = await connectVia(listenerOf(k), token, t.at);
            seen.accepted = t.accepted();
            seen.egress = await foldPresented(reader, r.run, undefined);
            seen.answer = await answerPending(r, { scope: "run", operation: "op-2" });
            await r.started.egress?.idle();
            seen.retry = await connectVia(listenerOf(k), token, t.at);
            return echo?.("called");
          },
        },
      },
    });
    // The tool's own ask first: folded afresh, it presents the call as T94j folds it.
    const pending = await until(r, suspended);
    const toolFold = await foldPresented(reader, r.run, undefined);
    const intent = kindsOf(pending, "effects.effect.intended")[0];
    const n = (intent?.scope as { effect: number }).effect;
    expect(toolFold.get(n)).toMatchObject({
      origin: "model",
      argsDigest: (intent?.payload as { delivery: { argsDigest: string } }).delivery.argsDigest,
    });
    await answerPending(r);
    const exit = await r.exit();
    expect(exit.outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    // Refused at once with its id, no connection made.
    const asked = seen.asked as { status: number; refusal?: string; approval?: string };
    expect([asked.status, asked.refusal, seen.accepted]).toEqual([403, "approval_required", 0]);
    const requests = kindsOf(events, "authority.approval.requested");
    const q = requests.find((e) => (e.payload as { approval: string }).approval === asked.approval)
      ?.payload as { effect: { ordinal: number }; argsDigest: string; preview: ContentRef };
    expect(q.effect.ordinal).toBe(n);
    // Its arguments are the normalized facts only.
    const read = await reader.content(q.preview);
    expect(JSON.parse(new TextDecoder().decode((read as { bytes: Uint8Array }).bytes))).toEqual({
      kind: "net.connect",
      scope: {
        host: "127.0.0.1",
        port: Number(t.at.split(":")[1]),
        protocol: "https",
        sni: "127.0.0.1",
        origin: { ordinal: n },
      },
    });
    // Folded afresh while pending, the ordinal's latest proposing step is the egress ask, with the
    // argument digest its request recorded.
    expect((seen.egress as Map<number, unknown>).get(n)).toMatchObject({
      origin: "egress",
      argsDigest: q.argsDigest,
      effect: { ordinal: n },
    });
    // Stage B for each approval on the one ordinal, each on its own effect, the egress one with no waited call.
    const journal = await journalOf(k);
    const issued = kindsOf(journal, "authority.issuance.issued").map(
      (e) => e.payload as { key: { approval: string }; effect: number },
    );
    expect(issued.map((i) => [i.key.approval, i.effect]).sort()).toEqual(
      requests.map((e) => [(e.payload as { approval: string }).approval, n]).sort(),
    );
    expect(kindsOf(journal, "authority.issuance.refused")).toEqual([]);
    // Then the version carrying B's grant, recorded and pushed to the dispatch that holds the placement.
    const resolved = kindsOf(events, "authority.approval.resolved").find(
      (e) => (e.payload as { approval: string }).approval === asked.approval,
    );
    const loads = kindsOf(events, "egress.policy.loaded").filter(
      (e) => (e.payload as { placement: string }).placement === "exec-t94c",
    );
    const push = loads.find((e) => e.seq > (resolved?.seq ?? Infinity));
    const pushed = push?.payload as { version: number };
    expect(pushed.version).toBeGreaterThan((loads[0]?.payload as { version: number }).version);
    // The retry passes on that version: its decision now permits on B's grant, at the pushed version,
    // after the push and inside the asking dispatch, before its settle.
    expect(seen.retry).toMatchObject({ status: 200 });
    expect(t.accepted()).toBe(1);
    const decided = egressDecisions(events);
    expect(
      decided.map((e) => {
        const d = e.payload as { verdict: string; grantSetVersion: number };
        return [d.verdict, d.grantSetVersion];
      }),
    ).toEqual([
      ["ask", 1],
      ["permit", pushed.version],
    ]);
    const settled = kindsOf(events, "effects.effect.settled").find(
      (e) => (e.scope as { effect?: number }).effect === n,
    );
    expect((push?.seq ?? Infinity) < (decided[1]?.seq ?? 0)).toBe(true);
    expect((decided[1]?.seq ?? Infinity) < (settled?.seq ?? 0)).toBe(true);
  });

  it("with no approval route, settles the egress approval's system denial before the 403", async () => {
    const { k, time } = await brokerWorld("egress-no-route");
    const t = await target();
    const o = await over(k);
    const seen: { answer?: unknown; ms: number; resolved: unknown[] }[] = [];
    const r = await startAsking(k, 35, [[shell("toolu_1", CALLER)]], {
      time,
      channel: false,
      host: o.host,
      edit: o.edit,
      backend: {
        brokerHop: true,
        programs: {
          [CALLER]: async (_o, request, echo) => {
            const at = Date.now();
            const answer = await connectVia(
              listenerOf(k),
              credentialsOf(request)?.routeToken ?? "",
              t.at,
            );
            const ms = Date.now() - at;
            const resolved = kindsOf(await eventsOf(k, r.run), "authority.approval.resolved").map(
              (e) => e.payload,
            );
            seen.push({ answer, ms, resolved });
            return echo?.("called");
          },
        },
      },
    });
    await r.exit();
    const [call] = seen;
    // The decider's own path, never its deadline's deny (503 `decider_unavailable`), inside 2 s.
    const answer = call?.answer as { status: number; refusal?: string; approval?: string };
    expect([answer.status, answer.refusal]).toEqual([403, "approval_required"]);
    expect(call?.resolved).toEqual([
      expect.objectContaining({ approval: answer.approval, resolution: "system-denied" }),
    ]);
    expect(call?.ms).toBeLessThan(2000);
    expect(t.accepted()).toBe(0);
  });

  it("denies the retry when B's grant is revoked before the push", async () => {
    const { k, time } = await brokerWorld("egress-revoked");
    const t = await target();
    const o = await over(k);
    const seen: Record<string, unknown> = {};
    let release = () => undefined as void;
    const held = new Promise<void>((resolve) => (release = resolve));
    const edit = o.edit;
    const r = await startAsking(k, 36, [[shell("toolu_1", CALLER)]], {
      time,
      host: { ...o.host, grants: [...o.host.grants, egressAsk(runOf(36), 1, t.at)] },
      backend: {
        brokerHop: true,
        programs: {
          [CALLER]: async (_o, request, echo) => {
            const token = credentialsOf(request)?.routeToken ?? "";
            const asked = await connectVia(listenerOf(k), token, t.at);
            await answerPending(r, { scope: "run" });
            const journal = await whenJournal(k, (es) =>
              es.some(
                (e) =>
                  e.kind.startsWith("authority.issuance.") &&
                  e.kind !== "authority.issuance.pending",
              ),
            );
            seen.journal = journal.map((e) => [e.kind, e.payload]);
            const grant = (
              kindsOf(journal, "authority.issuance.issued")[0]?.payload as { grants?: string[] }
            )?.grants?.[0];
            seen.revoked = await r.started.approvals()?.authority.revoke(grant ?? "", "operator");
            seen.retry = await connectVia(listenerOf(k), token, t.at);
            seen.asked = asked;
            release();
            await r.started.egress?.idle();
            return echo?.("called");
          },
        },
      },
      edit: (request, deps) => {
        const [req, d] = edit(request, deps);
        return [
          req,
          {
            ...d,
            composition: {
              ...d.composition,
              // The push's `load` waits until the case releases it.
              egress: async (start, cd) => {
                const h = await d.composition.egress(start, cd);
                if (!h.ok) {
                  return h;
                }
                let first = true;
                return {
                  ...h,
                  value: {
                    ...h.value,
                    load: async (p, policy) => {
                      if (p.id === "exec-t94c" && !first) {
                        await held;
                      }
                      first = p.id === "exec-t94c" ? false : first;
                      return h.value.load(p, policy);
                    },
                  },
                };
              },
            },
          },
        ];
      },
    });
    await r.exit();
    expect(seen.revoked).toMatchObject({ ok: true });
    expect(seen.retry).toMatchObject({ status: 403 });
    expect(t.accepted()).toBe(0);
  });
});
