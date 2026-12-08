import "./loopback.js";
// T94n.5b AC2, AC4, AC5 and AC6 (deliverables 2 to 4; ADR-354; REQ-SEC-447 and REQ-SEC-712 bound), over the
// real SQLite store, the real sidecar and the broker's listener, in T94n.4's credential-mode world
// (`composed-exec-credential.test.ts`' `posting`). One configured server, `mcp-support`'s stand-in, has the
// stub's preset bound, with the host's `secret.use` grant for the stub and the loopback literal. Inside
// turn 1, after the run's first model request, the stand-in command `CALLER` posts the server's requests
// under the credentials the server's start received.
// - AC4: each request is decided for the start's effect and checked before its binding is injected; a
//   forged or stale fact denies; the server's placeholder never works under the exec placement's token; a
//   grant both placements declare binds over the exec placement only; a revoked grant denies; and a server
//   with no grant of its own reaches nothing.
// - AC5: a networked server's placement is pushed at its open, before its mint, and at each later opening,
//   and its third same-basis refusal interrupts its turn.
// - AC2: a presets key naming no server refuses the run at a start and at a resume, and R21 holds a
//   resume's presets to its start's.
// - AC6: no fake key's value in a record, a store file, a model request or the server's start.
// Fake credentials only; every root is temporary; the stub and the server's child are this file's own.
import { type EventEnvelope, ok } from "@heniochos/contracts";
import type { EgressPreset } from "@heniochos/contracts/authority";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import { credentialCensus } from "@heniochos/egress";
import { scanStoreFiles } from "@heniochos/ledger/sqlite";
import type { ComposedRunDeps } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { resumeRun } from "../src/defaults/composed-resume.js";
import type { FlowProbe, RunFlow } from "../src/defaults/run-flow.js";
import { type ApprovalRun, kindsOf, startAsking } from "./approval-support.js";
import {
  CALLER,
  LOOPBACK,
  STUB_ROUTE,
  TOOL_KEY,
  TOOL_KEY_NAME,
  brokerWorld,
  credentialsOf,
  listenerOf,
  postVia,
  stub,
  stubGrants,
  stubPreset,
} from "./broker-support.js";
import {
  type Composed,
  KEY,
  PLACEMENT,
  ROUTE_PATH,
  eventsOf,
  exchange,
  runOf,
} from "./composed-support.js";
import { storeOf } from "./flow-support.js";
import { childExec, interactive, server } from "./mcp-support.js";
import { CLEAN, scanKeys } from "./scan-support.js";

const SERVER = "mcp-stub";
const shell = { tool: "shell", id: "toolu_1", input: { argv: [CALLER] } };
const payloads = (events: readonly EventEnvelope[], kind: string, placement?: string) =>
  kindsOf(events, kind)
    .map((e) => e.payload as Record<string, unknown>)
    .filter((p) => placement === undefined || p.placement === placement);
const injected = (events: readonly EventEnvelope[]) =>
  kindsOf(events, "egress.request.decided").filter(
    (e) => (e.payload as { binding?: string }).binding !== undefined,
  );
const THIRD = [
  [1, undefined],
  [2, undefined],
  [3, true],
];
const NONE = { records: false, store: false, requests: false, starts: false };

/** Credentials presenting `placeholderHeaders` at `route` (the stub's) under `token`, at the run's listener. */
const under = (
  k: Composed,
  token: string,
  placeholderHeaders: object,
  route = STUB_ROUTE,
): PlacementCredentials =>
  ({
    routes: {
      [STUB_ROUTE]: {
        baseUrl: `http://127.0.0.1:${String(listenerOf(k))}/${token}/${route}`,
        placeholderHeaders,
      },
    },
  }) as unknown as PlacementCredentials;
/** `d` with each turn push and mint the run's broker sends recorded in `calls`, in order. */
const recording = (d: ComposedRunDeps, calls: string[]): ComposedRunDeps => ({
  ...d,
  composition: {
    ...d.composition,
    egress: async (start, c) => {
      const h = await d.composition.egress(start, c);
      return h.ok
        ? ok({
            ...h.value,
            turn: (p: string, t: string) => (calls.push(`turn ${p}:${t}`), h.value.turn(p, t)),
            mint: (p: Parameters<typeof h.value.mint>[0]) => (
              calls.push(`mint ${p.id}`),
              h.value.mint(p)
            ),
          })
        : h;
    },
  },
});

/** What `CALLER` is handed: the server's start's credentials, its own dispatch's, the run and its world. */
interface Hands {
  readonly server: PlacementCredentials;
  readonly own: PlacementCredentials | undefined;
  readonly r: ApprovalRun;
  readonly k: Composed;
}
/** How one case's run differs. */
interface Served {
  /** The host's grants for the stub's port; by default its `secret.use` grant and the loopback literal. */
  readonly grants?: (port: number) => readonly object[];
  /** Whether the exec placement binds the stub's preset too. */
  readonly exec?: boolean;
  /** Whether a second server, `bad`, with the stub's preset bound, is configured after it and fails its start. */
  readonly bad?: boolean;
  readonly probe?: FlowProbe;
  /** What `CALLER` does in turn 1, pushing each status it reads. */
  readonly act: (h: Hands, statuses: number[]) => Promise<void>;
}
/** Run `n`, whose server has the stub's preset bound and whose `CALLER` runs `o.act` in turn 1. */
async function served(label: string, n: number, o: Served) {
  const { k, time } = await brokerWorld(label);
  const s = await stub();
  const stand = childExec();
  const preset = stubPreset(s.port);
  const statuses: number[] = [];
  const calls: string[] = [];
  const holder: { r?: ApprovalRun } = {};
  let flow: RunFlow | undefined;
  const r = await startAsking(k, n, [[shell]], {
    time,
    host: { programs: [process.execPath, CALLER], grants: (o.grants ?? stubGrants)(s.port) },
    backend: {
      brokerHop: true,
      programs: {
        [CALLER]: async (_o, request, echo) => {
          const credentials = stand.starts[0]?.request.environment.credentials;
          const own = credentialsOf(request);
          const hands = { server: credentials as PlacementCredentials, own, r: holder.r, k };
          await o.act(hands as Hands, statuses);
          await k.brokers.at(-1)?.flush();
          return echo?.("called");
        },
      },
    },
    wrap: (b) => interactive(b, stand).b,
    edit: (request, deps) => [
      {
        ...request,
        placement: o.exec ? { ...request.placement, presets: [preset] } : request.placement,
        mcp: {
          servers: [
            server("stub", `${k.w.root}/workspace`),
            ...(o.bad
              ? [server("bad", `${k.w.root}/workspace`, { behaviour: { tools: [] } })]
              : []),
          ],
          presets: { stub: [preset], ...(o.bad ? { bad: [preset] } : {}) },
        },
      },
      recording(deps, calls),
    ],
    build: {
      flow: {
        ...o.probe,
        observe: (f) => {
          flow = f;
          o.probe?.observe?.(f);
        },
      },
    },
  });
  holder.r = r;
  const exit = await r.exit();
  const events = await eventsOf(k, r.run);
  const start = events.find(
    (e) =>
      e.kind === "effects.effect.intended" &&
      (e.payload as { tool?: { id?: string } }).tool?.id === "mcp.server.start",
  );
  // AC6: where a fake key's value would show, as booleans, so no value is printed.
  const keys = [TOOL_KEY, KEY];
  const scan = scanStoreFiles(
    storeOf(k),
    keys.map((v) => new TextEncoder().encode(v)),
  );
  const leaked = {
    records: keys.some((v) => JSON.stringify(events).includes(v)),
    // A scan that read no file finds nothing, so it counts as a leak.
    store: scan.files.length === 0 || scan.findings.length > 0,
    requests: [...k.bodies.map((b) => new TextDecoder().decode(b)), JSON.stringify(k.heads)].some(
      (t) => t.includes(TOOL_KEY),
    ),
    starts: keys.some((v) => JSON.stringify(stand.starts).includes(v)),
  };
  return {
    k,
    r,
    s,
    stand,
    exit,
    events,
    statuses,
    calls,
    flow: flow as RunFlow,
    leaked,
    effect: (start?.scope as { effect?: number } | undefined)?.effect,
    decisions: kindsOf(events, "authority.decision.recorded").filter(
      (e) => (e.payload as { origin?: string }).origin === "egress",
    ),
    decided: payloads(events, "egress.request.decided", SERVER),
    bindings: (placement: string) =>
      payloads(events, "secrets.placement.minted", placement).map((p) =>
        (p.bindings as { route: string }[]).map((b) => b.route),
      ),
  };
}
/** The run's turn pushes, in order. */
const pushes = (calls: readonly string[]) => calls.filter((c) => c.startsWith("turn "));

describe("a server's credentialed egress (T94n.5b AC4, AC5 and AC6)", () => {
  it("decides and checks the server's request for its start's effect before the binding is injected, never under the exec placement's token, and pushes and counts its placement in the turn", async () => {
    const c = await served("mcp-credential-permit", 80, {
      act: async ({ server, own, k }, statuses) => {
        statuses.push((await postVia(server)).status);
        // The exec placement's command presents the server's placeholder at the stub's route.
        const placeholders = server.routes[STUB_ROUTE]?.placeholderHeaders ?? {};
        statuses.push((await postVia(under(k, own?.routeToken ?? "", placeholders))).status);
        // Three requests at a route the server's policy does not hold, refused for one basis.
        for (let i = 0; i < 3; i += 1) {
          statuses.push(
            (await postVia(under(k, server.routeToken, { "x-api-key": "none" }, "preset:absent")))
              .status,
          );
        }
      },
    });
    expect(c.exit.outcome).toMatchObject({ kind: "completed" });
    expect(c.statuses).toEqual([200, 403, 403, 403, 403]);
    expect(c.s.seen.length === 1 && c.s.seen[0] === TOOL_KEY).toBe(true);
    // The server's start received its bound route; the exec placement holds no binding.
    expect(Object.keys(c.stand.starts[0]?.request.environment.credentials?.routes ?? {})).toEqual([
      STUB_ROUTE,
    ]);
    // The exec placement mints at `CALLER`'s dispatch and at the validator's.
    expect([c.bindings(SERVER), c.bindings(PLACEMENT)]).toEqual([[[STUB_ROUTE]], [[], []]]);
    // One secret.use-only decision for the server's start's effect, checked, before the injection.
    expect(c.effect).toBeTypeOf("number");
    expect(
      c.decisions.map((e) => [
        e.scope.effect,
        (e.payload as { verdict: string }).verdict,
        (e.payload as { kinds: string[] }).kinds,
      ]),
    ).toEqual([[c.effect, "permit", ["secret.use"]]]);
    expect(c.flow.checked()).toEqual([{ effect: c.effect, verdict: "permit", failed: [] }]);
    const [first, ...more] = injected(c.events);
    expect([(first?.payload as { placement?: string }).placement, more]).toEqual([SERVER, []]);
    expect(Number(c.decisions[0]?.seq)).toBeLessThan(Number(first?.seq));
    // REQ-SEC-447's census: the injected request's binding traces to the run's secret.use grant.
    const grants = (
      c.r.started.approvals()?.authority.view().grants({ kind: "secret.use" }) ?? []
    ).map((g) => ({ id: (g.id as unknown as { id: string }).id, kind: "secret.use" }));
    const bound = kindsOf(c.events, "secrets.bindings.bound").map((e) => e.payload) as never[];
    const decided = kindsOf(c.events, "egress.request.decided").map((e) => e.payload) as never[];
    expect(credentialCensus({ grants, bound, decided })).toEqual([]);
    expect(c.leaked).toEqual(NONE);
    // AC5: the server's open pushes turn 1 before its mint; each later opening pushes it after the model's.
    const model = `model-${c.r.run.run}`;
    expect(pushes(c.calls)).toEqual([
      `turn ${model}:1`,
      `turn ${SERVER}:1`,
      `turn ${PLACEMENT}:1`,
      `turn ${model}:2`,
      `turn ${SERVER}:2`,
      `turn ${PLACEMENT}:2`,
    ]);
    expect(c.calls.indexOf(`turn ${SERVER}:1`)).toBeLessThan(c.calls.indexOf(`mint ${SERVER}`));
    // Its three same-basis refusals in turn 1 count 1, 2 and 3, and the third interrupts the turn.
    const counted = c.decided.filter((p) => p.verdict === "deny");
    expect(new Set(counted.map((p) => p.basis)).size).toBe(1);
    expect(counted.map((p) => [p.refusals, p.turnInterrupted])).toEqual(THIRD);
    expect(payloads(c.events, "kernel.interrupt.applied")).toHaveLength(1);
    // T94n.6a AC4: the store files with keys.db, records and blobs hold neither key.
    expect(scanKeys(c.k.w.home, [TOOL_KEY, KEY])).toMatchObject(CLEAN);
  });

  it("denies the server's request default_deny on a forged or stale request fact, injecting nothing", async () => {
    const forged: FlowProbe = { request: (f) => ({ ...f }) };
    const stale: FlowProbe = {
      generations: (g) => ({
        current: () => g.current(),
        edge: (s) => {
          const e = g.edge(s);
          return e === "erased" ? e : { ...e, storeEpoch: e.storeEpoch + 1 };
        },
      }),
    };
    for (const [n, probe] of [
      [81, forged],
      [82, stale],
    ] as const) {
      const c = await served(`mcp-credential-integrity-${String(n)}`, n, {
        probe,
        act: async ({ server }, statuses) => void statuses.push((await postVia(server)).status),
      });
      expect(c.statuses).toEqual([403]);
      expect(c.s.seen).toEqual([]);
      expect(c.decisions.map((e) => (e.payload as { verdict: string }).verdict)).toEqual([
        "permit",
      ]);
      expect(c.decided.map((p) => [p.verdict, p.basis])).toEqual([["deny", "default_deny"]]);
      expect(c.flow.checked()).toEqual([
        {
          effect: c.effect,
          verdict: "deny",
          failed: ["integrity"],
          code: "flow_fact_unauthenticated",
        },
      ]);
      expect(injected(c.events)).toEqual([]);
      expect(c.leaked).toEqual(NONE);
    }
  });

  it("binds a grant both placements declare over the exec placement only: the server's request is refused, injecting nothing", async () => {
    const routes: string[][] = [];
    const c = await served("mcp-credential-both", 83, {
      exec: true,
      act: async ({ server, own, k }, statuses) => {
        routes.push(Object.keys(server.routes), Object.keys(own?.routes ?? {}));
        const placeholders = own?.routes[STUB_ROUTE]?.placeholderHeaders ?? {};
        statuses.push((await postVia(under(k, server.routeToken, placeholders))).status);
      },
    });
    expect(routes).toEqual([[], [STUB_ROUTE]]);
    expect(c.statuses).toEqual([403]);
    expect(c.s.seen).toEqual([]);
    expect([c.bindings(SERVER), c.bindings(PLACEMENT)]).toEqual([
      [[]],
      [[STUB_ROUTE], [STUB_ROUTE]],
    ]);
    expect(injected(c.events)).toEqual([]);
    expect(c.leaked).toEqual(NONE);
  });

  it("refuses the server's request with its secret.use grant revoked mid-run, recorded, injecting nothing", async () => {
    const c = await served("mcp-credential-revoked", 84, {
      act: async ({ server, r }, statuses) => {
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
        statuses.push((await postVia(server)).status);
      },
    });
    expect(c.statuses).toEqual([403]);
    expect(c.s.seen).toEqual([]);
    expect(
      c.decisions.map((e) => [e.scope.effect, (e.payload as { kinds: string[] }).kinds]),
    ).toEqual([[c.effect, ["secret.use"]]]);
    expect(["deny", "ask"]).toContain((c.decisions[0]?.payload as { verdict: string }).verdict);
    expect(c.flow.checked()).toEqual([]);
    expect(injected(c.events)).toEqual([]);
    expect(c.leaked).toEqual(NONE);
  });

  it("gives a server with the stub's preset bound and no grant of its own no egress, and pushes its placement as a networked one until it closes", async () => {
    const c = await served("mcp-credential-no-grant", 85, {
      grants: () => [LOOPBACK],
      bad: true,
      act: async ({ server, k }, statuses) => {
        for (let i = 0; i < 3; i += 1) {
          const sent = await postVia(under(k, server.routeToken, { "x-api-key": "placeholder" }));
          statuses.push(sent.status);
        }
      },
    });
    expect(c.statuses).toEqual([403, 403, 403]);
    expect(c.s.seen).toEqual([]);
    expect(Object.keys(c.stand.starts[0]?.request.environment.credentials?.routes ?? {})).toEqual(
      [],
    );
    expect(c.bindings(SERVER)).toEqual([[]]);
    expect(injected(c.events)).toEqual([]);
    expect(c.leaked).toEqual(NONE);
    // AC5: pushed at its open, before its mint, and at the second opening, as the granted server is;
    // `bad`, revoked at once when its start fails, is pushed at its open only.
    const model = `model-${c.r.run.run}`;
    expect(pushes(c.calls).filter((p) => !p.includes(PLACEMENT))).toEqual([
      `turn ${model}:1`,
      `turn ${SERVER}:1`,
      "turn mcp-bad:1",
      `turn ${model}:2`,
      `turn ${SERVER}:2`,
    ]);
    expect(payloads(c.events, "secrets.placement.revoked", "mcp-bad").map((p) => p.cause)).toEqual([
      "settled",
    ]);
    expect(c.calls.indexOf(`turn ${SERVER}:1`)).toBeLessThan(c.calls.indexOf(`mint ${SERVER}`));
    expect(new Set(c.decided.map((p) => p.basis)).size).toBe(1);
    expect(c.decided.map((p) => [p.refusals, p.turnInterrupted])).toEqual(THIRD);
  });
});

describe("a server's presets at a start and a resume (T94n.5b AC2)", () => {
  it("refuses a key naming no server config_invalid at a start and a resume, with nothing recorded; a resume reconnects the server under R21 only with its start's presets", async () => {
    const { k, time } = await brokerWorld("mcp-credential-presets");
    const s = await stub();
    const stand = childExec();
    const preset = stubPreset(s.port);
    const servers = [server("stub", `${k.w.root}/workspace`)];
    const other = { stub: [preset], other: [preset] };
    const start = (n: number, presets: Readonly<Record<string, readonly EgressPreset[]>>) =>
      startAsking(k, n, [], {
        time,
        host: { programs: [process.execPath], grants: stubGrants(s.port) },
        backend: { brokerHop: true },
        wrap: (b) => interactive(b, stand).b,
        edit: (request, deps) => [{ ...request, mcp: { servers, presets } }, deps],
      });
    const refused = await start(86, other).then(
      () => "started",
      (e: unknown) => JSON.parse(String(e).slice("Error: not started: ".length)) as unknown,
    );
    expect(refused).toMatchObject({ code: "config_invalid", path: ["mcp", "presets", "other"] });
    expect(await eventsOf(k, runOf(86))).toEqual([]);
    // The stop point: at the start, before the server starts; nothing is dispatched.
    const r = await start(87, { stub: [preset] });
    r.started.run.handle.stop("evicted");
    expect(await r.exit()).toMatchObject({ kind: "suspended" });
    expect(stand.starts).toEqual([]);
    const before = await eventsOf(k, r.run);
    const resume = (mcp: object) =>
      resumeRun({ ...r.request, mcp } as typeof r.request, r.deps, { channel: () => true });
    for (const [mcp, code, path] of [
      [{ servers, presets: other }, "config_invalid", ["mcp", "presets", "other"]],
      [{ servers }, "unsupported_requirement", ["mcp", "servers"]],
    ] as const) {
      const answer = await resume(mcp);
      expect(answer.ok ? "resumed" : answer.error).toMatchObject({ code, path });
      expect(await eventsOf(k, r.run)).toEqual(before);
    }
    k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const resumed = await resume({ servers, presets: { stub: [preset] } });
    const exit = resumed.ok ? await resumed.value.run.handle.exit : resumed.error;
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    const after = (await eventsOf(k, r.run)).slice(before.length);
    expect(kindsOf(after, "tools.mcp.connected")).toHaveLength(1);
    // The reconnection mints the server's bound route, under its resumed start.
    expect(
      payloads(after, "secrets.placement.minted", SERVER).map((p) =>
        (p.bindings as { route: string }[]).map((b) => b.route),
      ),
    ).toEqual([[STUB_ROUTE]]);
    expect(payloads(after, "secrets.placement.revoked", SERVER).map((p) => p.cause)).toEqual([
      "run-closed",
    ]);
    // No credentialed request is posted on the resumed run.
    expect(injected(after)).toEqual([]);
    expect(s.seen).toEqual([]);
  });
});
