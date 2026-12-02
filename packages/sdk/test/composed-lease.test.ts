import "./loopback.js";
// T94m deliverable 4 (REQ-SEC-413's lease gate and fail-closed refusal, REQ-SEC-418, REQ-OBS-319, bound on a
// fresh composed run; D-T59-5's `leases`, `estimate` and `renew` clauses; ADR-328), over the real SQLite
// store and the real sidecar child, the model's requests crossing its broker to a loopback stub:
// - covered: each forwarded call's decided record names its lease and the estimate of its body, no lease
//   forwards past its vector, and at the stub the lease is funded on the account and the attempt is live;
// - refused: an account too short to renew gets the provider-shaped 403, and the run ends fail closed;
// - charged once: the account's consumption is the guard's charge alone, and every lease is released, one
//   the broker moved past at the next renewal;
// - the broker gone: the model call fails with a typed transport error, and nothing else is dialled;
// - the `exec` lease is closed and reconciled at its dispatch's settle, its call's amount consumed;
// - an approval wait answered in place renews again; the option's check, and no public input reaches it.
// Two source mutants fail the `exec` case (T94m's run ledger). Fake credentials only.
import { type EventEnvelope, ok } from "@heniochos/contracts";
import type { AccountVector } from "@heniochos/contracts/run";
import * as sdk from "@heniochos/sdk";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { leaseFrames } from "../src/defaults/lease-frames.js";
import { closingWith, startRun } from "../src/defaults/composed-run.js";
import type { RunBudget } from "../src/defaults/run-budget.js";
import { runLeases } from "../src/defaults/run-leases.js";
import { ASKED, answerPending, startAsking, suspended, until } from "./approval-support.js";
import {
  CALLER,
  brokerWorld,
  credentialsOf,
  postVia,
  stub,
  stubGrants,
  stubPreset,
} from "./broker-support.js";
import {
  MODEL,
  backend,
  depsOf,
  eventsOf,
  ofKind,
  requestOf,
  runOf,
  runScripted,
  seamsFor,
} from "./composed-support.js";
import {
  FIXTURE_MODEL,
  accountOf,
  estimateOf,
  leaseWorld,
  leasesOf,
  modelStub,
  reservationOf,
  startLeased,
  stubModelPolicy,
  sumOf,
} from "./lease-support.js";
import { alive, until as turns } from "./live-support.js";

const FILES = { files: { "notes.txt": "hello" } };
const reads = (n: number) =>
  Array.from({ length: n }, (_, i) => [
    { tool: "read", id: `toolu_${String(i)}`, input: { path: "notes.txt" } },
  ]);
const shell = (id: string, program: string) => ({ tool: "shell", id, input: { argv: [program] } });
/** The guard's charge for each of the run's calls, as account vectors. */
const chargesOf = (events: readonly EventEnvelope[]): AccountVector[] =>
  ofKind(events, "budget.usage.consumed").map((e) => {
    const { charged } = e.payload as { charged: Record<string, number> };
    const { cost_usd: cost, ...counts } = charged as unknown as {
      cost_usd: { coefficient: string; scale: number };
    };
    const money = BigInt(cost.coefficient) * 10n ** BigInt(9 - cost.scale);
    const vector = Object.entries(counts).map(([key, n]) => [key, String(n)]);
    return { ...Object.fromEntries(vector), "money:USD": String(money) } as AccountVector;
  });
const completed = { kind: "ended", outcome: { kind: "completed" } };

describe("the lease gate on the composed run's model route (AC4)", () => {
  it("forwards a covered call under its lease: its record names the lease and its body's estimate, no lease forwards past its vector, and at the stub the attempt is reserved", async () => {
    const w = await leaseWorld("lease-covered");
    const s = await modelStub(reads(8));
    const run = runOf(11);
    const funded: boolean[] = [];
    const held: unknown[] = [];
    s.before = async (n) => {
      const { open } = await accountOf(w.k, run);
      funded.push(open.some((e) => e.reservation.startsWith("lease-")));
      if (n === 2) {
        // Another frame on the channel: the first lease has a live attempt in the child, the one now here.
        await w.k.brokers.at(-1)?.flush();
        const [first] = leasesOf(await eventsOf(w.k, run));
        held.push(await leaseFrames(w.channel)?.close(first?.id ?? ""));
      }
    };
    const r = await startLeased(w, 11, s, { backend: FILES });
    expect(await r.exit()).toMatchObject(completed);
    const leases = leasesOf(await eventsOf(w.k, run));
    expect(leases.map((l) => l.amount)).toEqual(s.bodies.map(estimateOf));
    expect([funded, held]).toMatchObject([
      s.bodies.map(() => true),
      [{ ok: false, error: { code: "lease_live" } }],
    ]);
    const { steps } = await accountOf(w.k, run);
    const ids = [...new Set(leases.map((l) => l.id))];
    expect(ids.length).toBeGreaterThan(1);
    for (const id of ids) {
      const granted = steps.find(
        (x) => x.kind === "reserve" && x.reservation === reservationOf(id, run),
      );
      const used = sumOf(leases.filter((l) => l.id === id).map((l) => l.amount));
      for (const [key, n] of Object.entries(used)) {
        expect(n <= BigInt(granted?.amount?.[key] ?? "0"), key).toBe(true);
      }
    }
  });

  it("refuses a call no lease can cover with the provider-shaped 403: nothing reaches the stub, and the run ends budget_unpriced", async () => {
    const w = await leaseWorld("lease-refused");
    const s = await modelStub([]);
    const d = referenceCodingDefinition({ model: MODEL });
    const envelope = { profile: "default@1", set: { budget: { model_calls: 1 } } };
    const definition = { ...d, plan: { ...d.plan, bindings: { ...d.plan.bindings, envelope } } };
    const r = await startLeased(w, 12, s, { definition: definition as typeof d });
    expect(await r.exit()).toMatchObject({
      kind: "ended",
      outcome: { kind: "failed", reason: "budget_unpriced" },
    });
    expect(w.answers).toMatchObject([{ status: 403, refusal: "budget_exhausted" }]);
    expect(JSON.parse(w.answers[0]?.body ?? "")).toEqual({
      type: "error",
      error: { type: "permission_error", message: "heniochos: budget_exhausted" },
    });
    const decided = ofKind(await eventsOf(w.k, r.run), "egress.request.decided");
    expect(decided.map((e) => e.payload)).toMatchObject([
      { verdict: "deny", basis: "budget_exhausted" },
    ]);
    expect(decided[0]?.payload).not.toHaveProperty("lease");
    expect(s.bodies).toEqual([]);
    const { steps } = await accountOf(w.k, r.run);
    expect(steps.filter((x) => x.reservation?.startsWith("lease-"))).toEqual([]);
  });

  it("charges the account once: its consumption is the guard's charge, and every lease is released, one the broker moved past at the next renewal", async () => {
    const w = await leaseWorld("lease-charged");
    const s = await modelStub(reads(12));
    const r = await startLeased(w, 13, s, { backend: FILES });
    expect(await r.exit()).toMatchObject(completed);
    const events = await eventsOf(w.k, r.run);
    const { steps, state, open } = await accountOf(w.k, r.run);
    expect(sumOf([state.committed])).toEqual(sumOf(chargesOf(events)));
    expect([state.reserved, open]).toEqual([{}, []]);
    const at = (kind: string, reservation: string) =>
      steps.findIndex((x) => x.kind === kind && x.reservation === reservation);
    const ids = [...new Set(leasesOf(events).map((l) => reservationOf(l.id, r.run)))];
    expect(ids.length).toBeGreaterThan(2);
    expect(ids.every((id) => at("release", id) > at("reserve", id))).toBe(true);
    expect(at("release", ids[0] as string)).toBeLessThan(at("reserve", ids[2] as string));
  });

  it("answers a renewal again once an approval wait was answered in place", async () => {
    const w = await leaseWorld("lease-in-place");
    const s = await modelStub([[shell("toolu_1", ASKED)], ...reads(1)]);
    const r = await startLeased(w, 14, s, { backend: FILES });
    await until(r, suspended);
    // The suspension closed the first lease: nothing is held through the wait.
    expect((await accountOf(w.k, r.run)).open).toEqual([]);
    await answerPending(r);
    expect(await r.exit()).toMatchObject(completed);
    const leases = leasesOf(await eventsOf(w.k, r.run)).map((l) => l.id);
    expect([leases.length, new Set(leases).size]).toEqual([s.bodies.length, 2]);
    expect((await accountOf(w.k, r.run)).open).toEqual([]);
  });

  it("with the broker gone, the next model call fails with a typed transport error and nothing is dialled directly", async () => {
    const w = await leaseWorld("lease-gone");
    const s = await modelStub(reads(1));
    let sent = 0;
    w.k.before = async () => {
      sent += 1;
      const pid = w.k.brokers.at(-1)?.pid;
      if (sent === 2 && pid !== undefined) {
        process.kill(pid, "SIGKILL");
        await turns(() => !alive(pid));
      }
    };
    const r = await startLeased(w, 15, s, { backend: FILES });
    expect(await r.exit()).toMatchObject({
      kind: "ended",
      outcome: { kind: "failed", reason: "budget_unpriced" },
    });
    const events = await eventsOf(w.k, r.run);
    expect(ofKind(events, "model.call.failed").map((e) => e.payload)).toMatchObject([
      { call: 2, error: { class: "transport" } },
    ]);
    // Both requests went to the broker's listener, and only the first reached the stub.
    const { port } = w.k.brokers.at(-1)?.endpoint as { readonly port: number };
    expect(w.k.sent.map((u) => new URL(u).port)).toEqual([String(port), String(port)]);
    expect(s.bodies).toHaveLength(1);
    // Its lease log is gone with the child, so the lease's reservation is settled without a close.
    const { steps, open } = await accountOf(w.k, r.run);
    expect(steps.some((x) => x.reservation?.startsWith("lease-"))).toBe(true);
    expect(open).toEqual([]);
  });

  it("leaves a lease with a live attempt to the broker's stop, which cuts it, and settles it then", async () => {
    const w = await leaseWorld("lease-live");
    const s = await modelStub([]);
    // The stub never answers; once the request is there, the call's own deadline ends it, and the run.
    s.before = () => new Promise<void>(() => w.time.fire());
    const r = await startLeased(w, 19, s);
    expect(await r.exit()).toMatchObject({ kind: "ended", outcome: { kind: "failed" } });
    const { steps, open } = await accountOf(w.k, r.run);
    expect(steps.filter((x) => x.reservation?.startsWith("lease-")).map((x) => x.kind)).toEqual([
      "reserve",
      "release",
    ]);
    expect(open).toEqual([]);
  });

  it("closes an exec lease at its dispatch's settle and consumes its call's amount", async () => {
    const { k, time } = await brokerWorld("lease-exec");
    const s = await stub();
    const body = JSON.stringify({
      model: MODEL.model,
      max_tokens: 64,
      messages: [{ role: "user", content: "hi" }],
    });
    const run = runOf(16);
    const between: unknown[] = [];
    const r = await startAsking(k, 16, [[shell("toolu_1", CALLER)], [shell("toolu_2", CALLER)]], {
      time,
      host: { programs: [CALLER], grants: stubGrants(s.port) },
      backend: {
        brokerHop: true,
        programs: {
          [CALLER]: async (_o, request, echo) => {
            between.push((await accountOf(k, run)).open);
            const credentials = credentialsOf(request);
            const got = credentials ? await postVia(credentials, body) : { status: 0 };
            return echo?.(String(got.status));
          },
        },
      },
      edit: (request, deps) => [
        {
          ...request,
          placement: { ...request.placement, presets: [stubPreset(s.port, FIXTURE_MODEL)] },
        },
        deps,
      ],
    });
    expect(await r.exit()).toMatchObject(completed);
    const events = await eventsOf(k, run);
    const leases = leasesOf(events);
    const amount = estimateOf(new TextEncoder().encode(body));
    expect(leases.map((l) => l.amount)).toEqual([amount, amount]);
    expect(new Set(leases.map((l) => l.id)).size).toBe(2);
    const { steps, state, open } = await accountOf(k, run);
    // No lease is open as a dispatch starts, nor after the run.
    expect([between, open]).toEqual([[[], []], []]);
    const of = leases.map((l) => {
      const own = steps.filter((x) => x.reservation === reservationOf(l.id, run));
      return own.map((x) => [x.event, x.kind, x.consumed]);
    });
    const reconciled = [
      ["budget.account.reconciled", "reserve", undefined],
      ["budget.reservation.held", undefined, undefined],
      ["budget.account.reconciled", "reconcile", amount],
    ];
    expect(of).toEqual([reconciled, reconciled]);
    // The account's consumption is the guard's charge and both calls' amounts.
    expect(sumOf([state.committed])).toEqual(
      sumOf([...chargesOf(events), ...leases.map((l) => l.amount)]),
    );
  });
});

describe("the leases a drive leaves (AC3)", () => {
  it("settles nothing after a suspended exit, and closes what an ended one left; an exit passes which it is", async () => {
    const run = runOf(20);
    const closing = async (exit: "suspended" | undefined) => {
      const closed: string[] = [];
      const meter = { reserve: async () => ({ kind: "accepted" }) };
      const request = { lease: "lease-1", vector: { model_calls: "1" }, run };
      const leases = runLeases({
        run,
        model: "model",
        exec: undefined,
        holds: () => false,
        flush: async () => undefined,
        frames: {
          inputs: async () => undefined,
          estimated: () => ({ model_calls: "1" }),
          grant: async (m, r, o) => (
            await m.reserve(r as never, o),
            ok({ lease: r.lease } as never)
          ),
          close: async (lease) => (closed.push(lease), ok({ released: {}, held: {} })),
          stop: () => undefined,
        },
      });
      const renew: RunBudget["renew"] = async (_, grant) => (
        await grant(meter as never, request as never, {} as never),
        "lease-1"
      );
      // The account cannot be read, so a lease that is closed stays to be settled, and is closed once.
      leases.bind({ budget: { renew } as never, principal: "p", inputs: {} as never });
      expect([await leases.renew("other"), await leases.renew("model")]).toEqual([null, "lease-1"]);
      await leases.close(exit === "suspended");
      return closed;
    };
    expect([await closing("suspended"), await closing(undefined)]).toEqual([[], ["lease-1"]]);
    const exits: unknown[] = [];
    for (const kind of ["suspended", "parked", "ended"]) {
      const handle = { exit: Promise.resolve({ kind }) };
      await closingWith(handle as never, { close: async (x) => void exits.push(x) }).exit;
    }
    expect(exits).toEqual(["suspended", "suspended", undefined]);
  });
});

describe("the test-only model policy option (AC4)", () => {
  it("is refused config_invalid for a route not from a model-provider preset", async () => {
    const w = await leaseWorld("lease-option");
    const r = await startRun(
      requestOf(w.k.w, 17, referenceCodingDefinition({ model: MODEL })),
      depsOf(w.k, seamsFor({ history: [] }), backend()),
      { modelPolicy: stubModelPolicy(9, "heniochos/egress-preset/fixture-stub@1") },
    );
    expect(r).toMatchObject({ ok: false, error: { code: "config_invalid" } });
  });

  it("is reached by no public input: set on the request, the deps or the seams it has no effect", async () => {
    expect(["startRun", "stubModelPolicy", "ModelPolicyOption"].filter((x) => x in sdk)).toEqual(
      [],
    );
    const w = await leaseWorld("lease-public");
    const s = await modelStub([]);
    const modelPolicy = stubModelPolicy(s.port);
    const { k } = await brokerWorld("lease-public-replay");
    const r = await runScripted(k, 18, [], {
      edit: (request, deps) => [
        { ...request, modelPolicy } as never,
        { ...deps, modelPolicy, seams: { ...deps.seams, modelPolicy } } as never,
      ],
    });
    expect([r.exit?.outcome, w.answers]).toMatchObject([{ kind: "completed" }, []]);
    expect(s.bodies).toEqual([]);
  });
});

describe("the lease frames (AC1)", () => {
  it("answers a child's meter frame once and only for its grant, with the amount, account and revision that were asked for", async () => {
    const listeners = new Set<(m: unknown) => void>();
    const sent: { id?: string; outcome?: unknown }[] = [];
    const channel = {
      send: (m: object) => void sent.push(m),
      on: (e: string, l: (m: unknown) => void) => void (e === "message" && listeners.add(l)),
      off: (_: string, l: (m: unknown) => void) => void listeners.delete(l),
    };
    const frames = leaseFrames(channel as never);
    const deliver = (m: object) =>
      listeners.forEach((l) => l({ channel: "heniochos/custody-sidecar@1", ...m }));
    const reserved: unknown[] = [];
    const meter = {
      reserve: async (request: unknown) => (reserved.push(request), { kind: "accepted" }),
    };
    const asked = {
      lease: "lease-1",
      account: { id: "acct" },
      run: { run: "r" },
      route: "m",
      vector: { model_calls: "1" },
      expectedRevision: 3,
    };
    const operation = { id: "op-1" };
    const granted = frames?.grant(meter as never, asked as never, operation as never);
    const id = sent[0]?.id ?? "";
    const request = { reservation: "lease-x", binding: "b", amount: { model_calls: "9" } };
    deliver({ id: "another", reserve: { request, operation: { id: "op-9" } } });
    deliver({ id, reserve: { request, operation: { id: "op-9" } } });
    deliver({ id, reserve: { request, operation } });
    await turns(() => sent.length > 1);
    expect(reserved).toEqual([
      {
        reservation: "lease-x",
        binding: "b",
        amount: { model_calls: "1" },
        account: asked.account,
        owner: asked.run,
        expectedRevision: 3,
      },
    ]);
    expect(sent.slice(1)).toMatchObject([{ id, outcome: { kind: "accepted" } }]);
    deliver({ id, result: ok({ lease: "lease-1" }) });
    expect(await granted).toEqual(ok({ lease: "lease-1" }));
    // A request with the frames stopped, as with a gone child, is refused, and no wait hangs.
    const waiting = frames?.close("lease-1");
    frames?.stop();
    expect([await waiting, await frames?.close("lease-1")]).toMatchObject([
      { ok: false, error: { code: "custody_unavailable" } },
      { ok: false, error: { code: "custody_unavailable" } },
    ]);
  });
});
