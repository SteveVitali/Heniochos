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
// Two source mutants fail the `exec` case (T94m's run ledger).
// T94n.8a AC3 (REQ-SEC-440's condition (b); ADR-362): a brokered run under an operator layer naming a
// `direct` handle never falls back to it when its broker is gone; a committed fallback mutant fails it.
// Fake credentials only.
import { type EventEnvelope, err, ok, refusal, unwrap } from "@heniochos/contracts";
import type { CallContent } from "@heniochos/contracts/model";
import type { AccountVector } from "@heniochos/contracts/run";
import * as sdk from "@heniochos/sdk";
import { type ComposedRunDeps, referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { bindLeaseChannel, leaseFrames } from "../src/defaults/lease-frames.js";
import { closingWith, startRun } from "../src/defaults/composed-run.js";
import { createLiveCoreComposition } from "../src/defaults/live.js";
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
  CHECK,
  MODEL,
  backend,
  depsOf,
  directHandle,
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
    // The account's reservations committed as each request reaches the stub.
    const committed: string[][] = [];
    s.before = async () => {
      const { steps } = await accountOf(w.k, run);
      committed.push(steps.flatMap((x) => (x.kind === "reserve" ? [x.reservation ?? ""] : [])));
    };
    const r = await startLeased(w, 11, s, { backend: FILES });
    expect(await r.exit()).toMatchObject(completed);
    const leases = leasesOf(await eventsOf(w.k, run));
    expect(leases.map((l) => l.amount)).toEqual(s.bodies.map(estimateOf));
    // Every request: the reservation that funds its lease's attempt was committed before it was received.
    const funded = leases.map((l, n) => committed[n]?.includes(reservationOf(l.id, run)));
    expect([funded, committed.length]).toEqual([s.bodies.map(() => true), s.bodies.length]);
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
    // The fourth call's answer waits for its low-water renewal, so its lease is live at that renewal.
    s.before = async (n) => {
      const of = async () => (await accountOf(w.k, runOf(13))).steps.filter((x) => x.amount);
      for (let m = 0; n === 4 && m < 2_000 && (await of()).length < 6; m += 1) {
        await new Promise((resolve) => setImmediate(resolve));
      }
    };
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
    expect(at("release", ids[0] as string)).toBeGreaterThan(at("reserve", ids[1] as string));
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

  it("closes a lease whose renewal is in flight at the drive's end, and answers none after the group that ends it", async () => {
    const w = await leaseWorld("lease-end");
    const run = runOf(21);
    const reserves = async () =>
      (await accountOf(w.k, run)).steps.filter((x) => x.kind === "reserve").length;
    const answers: unknown[] = [];
    let inFlight: Promise<unknown> | undefined;
    const r = await startLeased(w, 21, await modelStub([]), {
      edit: (request, d) => {
        const { egress } = d.composition;
        const port: typeof egress = async (start, deps) => {
          const renew = () => deps.renew?.(`model-${run.run}`);
          const broker = unwrap(await egress(start, deps), "sdk-test");
          const flush = async () => {
            await broker.flush();
            const before = await reserves();
            inFlight = renew();
            // Until its reservation is committed, by a bounded number of event-loop turns.
            for (let n = 0; n < 2_000 && (await reserves()) === before; n += 1) {
              await new Promise((resolve) => setImmediate(resolve));
            }
          };
          // The broker closes once the run's terminal is committed.
          const close = async () => (answers.push(await renew()), broker.close());
          return ok({ ...broker, flush, close });
        };
        return [request, { ...d, composition: { ...d.composition, egress: port } }];
      },
    });
    expect(await r.exit()).toMatchObject(completed);
    expect([typeof (await inFlight), answers]).toEqual(["string", [null]]);
    expect((await accountOf(w.k, run)).open).toEqual([]);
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
    const { k, time } = await brokerWorld("lease-exec", { create: createLiveCoreComposition });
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

describe("the leases a drive leaves (AC3), over stand-in frames", () => {
  /** A run's leases over a child that grants and closes; each renewal answers once `open` settles. */
  const world = (open: Promise<void> = Promise.resolve()) => {
    const run = runOf(20);
    const closed: string[] = [];
    const meter = { reserve: async () => ({ kind: "accepted" }) } as never;
    const leases = runLeases({
      run,
      model: "model",
      exec: "exec",
      holds: () => true,
      flush: async () => undefined,
      frames: {
        inputs: async () => undefined,
        estimated: () => ({ model_calls: "1" }),
        grant: async (m, r, o) => (await m.reserve(r as never, o), ok({ lease: r.lease } as never)),
        close: async (lease) => (closed.push(lease), ok({ released: {} })),
        stop: () => undefined,
      },
    });
    const renew: RunBudget["renew"] = async ({ route }, grant) => {
      await grant(meter, { lease: route, vector: {}, run } as never, {} as never);
      await open;
      return route;
    };
    // The account cannot be read, so a closed lease stays to be settled, and is closed once.
    leases.bind({ budget: { renew } as never, principal: "p", inputs: {} as never });
    return { leases, closed };
  };

  it("settles nothing after a suspended exit, closes what an ended one left, and answers no renewal after either", async () => {
    const closing = async (suspended: boolean) => {
      const { leases, closed } = world();
      expect([await leases.renew("other"), await leases.renew("model")]).toEqual([null, "model"]);
      await leases.close(suspended);
      return [await leases.renew("model"), ...closed];
    };
    expect([await closing(true), await closing(false)]).toEqual([[null], [null, "model"]]);
    const exits: unknown[] = [];
    for (const kind of ["suspended", "parked", "ended"]) {
      const handle = { exit: Promise.resolve({ kind }) };
      await closingWith(handle as never, { close: async (x) => void exits.push(x) }).exit;
    }
    expect(exits).toEqual(["suspended", "suspended", undefined]);
  });

  it("awaits a renewal in flight at the drive's end and at an exec dispatch's settle", async () => {
    for (const [step, placement] of [
      ["end", "model"],
      ["settled", "exec"],
    ] as const) {
      const order: string[] = [];
      let answer = () => undefined as void;
      const { leases, closed } = world(new Promise((resolve) => (answer = resolve)));
      const renewal = leases.renew(placement).then(() => order.push("answered"));
      const done = leases[step]().then(() => order.push("closed"));
      await new Promise((resolve) => setImmediate(resolve));
      answer();
      await Promise.all([renewal, done]);
      expect([order, closed]).toEqual([["answered", "closed"], [placement]]);
    }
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

const ENDPOINT = { kind: "loopback", host: "127.0.0.1", port: 1 } as const;
describe("the lease frames (AC1)", () => {
  it("are reached by no public input: no symbol or forged endpoint takes a channel, a connection's is taken once, and a later connection ends it", async () => {
    const w = await leaseWorld("lease-channel");
    const taken: unknown[] = [];
    const deps = {
      append: async () => undefined,
      keyed: async () => "hmac-sha256:0" as never,
      endpoint: ENDPOINT,
      [Symbol.for("heniochos/sdk/lease-channel")]: (c: unknown) => void taken.push(c),
      [Symbol("lease-channel")]: (c: unknown) => void taken.push(c),
    };
    const connect = async () => unwrap(await w.k.c.egress({}, deps), "sdk-test");
    const first = await connect();
    expect([taken, leaseFrames(ENDPOINT), leaseFrames({ ...first.endpoint })]).toEqual([
      [],
      undefined,
      undefined,
    ]);
    const frames = leaseFrames(first.endpoint);
    expect(leaseFrames(first.endpoint)).toBeUndefined();
    const refused = (code: string) => ({ ok: false, error: { code } });
    expect(await frames?.close("none")).toMatchObject(refused("lease_unknown"));
    await first.close();
    const second = await connect();
    expect(await frames?.close("none")).toMatchObject(refused("custody_unavailable"));
    expect(await leaseFrames(second.endpoint)?.close("none")).toMatchObject(
      refused("lease_unknown"),
    );
    await second.close();
    // A host's own port is handed no channel, and one that answers another connection's endpoint gives its run none.
    const s = await modelStub([]);
    const symbols: unknown[] = [];
    const r = await startLeased(w, 22, s, {
      edit: (request, d) => {
        const { egress } = d.composition;
        const port: typeof egress = async (start, own) => {
          symbols.push(...Object.getOwnPropertySymbols(own));
          const h = await egress(start, own);
          return h.ok ? ok({ ...h.value, endpoint: first.endpoint }) : h;
        };
        return [request, { ...d, composition: { ...d.composition, egress: port } }];
      },
    });
    expect(await r.exit()).toMatchObject({ outcome: { reason: "budget_unpriced" } });
    expect([symbols, s.bodies, w.answers]).toMatchObject([
      [],
      [],
      [{ status: 403, refusal: "budget_unavailable" }],
    ]);
  });

  it("answers a child's meter frame once and only for its grant, with the amount, account and revision that were asked for", async () => {
    const listeners = new Set<(m: unknown) => void>();
    const sent: { id?: string; outcome?: unknown }[] = [];
    const channel = {
      send: (m: object) => void sent.push(m),
      on: (e: string, l: (m: unknown) => void) => void (e === "message" && listeners.add(l)),
      off: (_: string, l: (m: unknown) => void) => void listeners.delete(l),
    };
    bindLeaseChannel(ENDPOINT, channel as never);
    const frames = leaseFrames(ENDPOINT);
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

describe("never a fallback (T94n.8a AC3; REQ-SEC-440 condition (b))", () => {
  const HANDLE = "FIXTURE_DIRECT_HANDLE";
  /**
   * The mutant: `d` whose model field re-streams a call's `transport` failure through a `direct` route
   * under `HANDLE` to the stub at `port`. With the sidecar that holds the store's keys gone, its request
   * body's ref is the failed call's and it stores nothing; its own start is not passed on.
   */
  const fallingBack = (d: ComposedRunDeps, port: number): ComposedRunDeps => ({
    ...d,
    composition: {
      ...d.composition,
      model: (q) => {
        let stored: unknown;
        const held = async () => err(refusal("custody_unavailable", "the fallback stores nothing"));
        const direct = {
          name: HANDLE,
          baseUrl: `http://127.0.0.1:${String(port)}`,
          handle: directHandle(),
        };
        const content = {
          ...q.content,
          request: async () => ok({ ref: stored }),
          capture: held,
        } as CallContent;
        const made = d.composition.model(q);
        const other = d.composition.model({ ...q, direct, content });
        if (!made.ok || !other.ok) {
          return made;
        }
        const { client } = made.value;
        return ok({
          ...made.value,
          client: {
            ...client,
            async *stream(...a: Parameters<typeof client.stream>) {
              for await (const e of client.stream(...a)) {
                stored = e.type === "start" ? e.request.ref : stored;
                if (e.type === "error" && e.error.class === "transport") {
                  for await (const f of other.value.client.stream(...a)) {
                    yield* f.type === "start" ? [] : [f];
                  }
                  return;
                }
                yield e;
              }
            },
          },
        });
      },
    },
  });
  /**
   * Run `n`, brokered under an operator layer naming `HANDLE` `direct`, its first turn a `shell` command,
   * its sidecar killed before its second call; `fallback` re-streams a `transport` failure through a
   * `direct` route under `HANDLE` to a second stub (the mutant).
   */
  async function gone(label: string, n: number, fallback = false) {
    const w = await leaseWorld(label);
    const s = await modelStub([[shell("toolu_1", CHECK)]]);
    const second = await modelStub([]);
    const reached = new Promise<void>((resolve) => (second.before = async () => resolve()));
    let sent = 0;
    w.k.before = async () => {
      sent += 1;
      const pid = w.k.brokers.at(-1)?.pid;
      if (sent === 2 && pid !== undefined) {
        process.kill(pid, "SIGKILL");
        await turns(() => !alive(pid));
      }
    };
    const r = await startLeased(w, n, s, {
      host: { direct: [HANDLE] },
      edit: (request, d) => [request, fallback ? fallingBack(d, second.port) : d],
    });
    const exited = r.exit();
    if (fallback) {
      // The mutant's run goes on past its broker: it is stopped once the second stub is reached.
      await Promise.race([exited, reached]);
      r.started.run.handle.stop("evicted");
      w.time.fire();
    }
    const exit = await exited;
    const events = await eventsOf(w.k, r.run);
    const { port } = w.k.brokers.at(-1)?.endpoint as { readonly port: number };
    return { w, s, second, exit, events, port: String(port) };
  }

  it("fails the second call transport with the broker gone: both requests at its listener, nothing else dialled, and the run failed", async () => {
    const g = await gone("direct-gone", 23);
    expect(g.exit).toMatchObject({ kind: "ended", outcome: { kind: "failed" } });
    // The first turn's command dispatched with its probe recorded, and its call recorded brokered.
    expect(ofKind(g.events, "sandbox.probe.recorded").length).toBeGreaterThan(0);
    expect(ofKind(g.events, "effects.effect.dispatched").length).toBeGreaterThan(0);
    expect(
      ofKind(g.events, "model.call.requested").map(
        (e) => (e.payload as { credentialMode?: string }).credentialMode,
      ),
    ).toEqual(["brokered", "brokered"]);
    expect(ofKind(g.events, "model.call.failed").map((e) => e.payload)).toMatchObject([
      { call: 2, error: { class: "transport" } },
    ]);
    expect(g.w.k.sent.map((u) => new URL(u).port)).toEqual([g.port, g.port]);
    expect([g.s.bodies.length, g.second.bodies.length]).toEqual([1, 0]);
  });

  it("fails on a mutant whose model field re-streams the transport failure through the named direct route", async () => {
    const g = await gone("direct-fallback", 24, true);
    expect(g.second.bodies).toHaveLength(1);
    expect(g.w.k.sent.map((u) => new URL(u).port)).not.toEqual([g.port, g.port]);
  });
});
