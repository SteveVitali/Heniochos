import "./no-network.js";
// T94k.1 deliverable 5 (ADR-321): MCP on the composed run, over SQLite, with `tools-mcp`'s stub server
// through the sandbox core's `interactive` on the fixture provider's local-child stand-in. Each server runs
// in its own admitted `mcp-stdio` placement; its start is one effect through the run's gate under a decided
// authorization, its credentials minted after the marker and revoked before the run's terminal, never per
// call. A required server's refusal refuses the run; an optional one is dropped. A resume reconnects the
// start's servers (T94n.1; ADR-336), and one naming a server its start did not admit is refused (R21).
import { mkdirSync } from "node:fs";
import { type EventEnvelope, type RunRef, ok } from "@heniochos/contracts";
import { resumeComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  KEY,
  PLACEMENT,
  ROUTE_PATH,
  composed,
  eventsOf,
  exchange,
  ofKind,
  resultsOf,
} from "./composed-support.js";
import { enveloped } from "./lease-support.js";
import {
  ECHO_TOOL,
  REVISION,
  admittedStub,
  childExec,
  mcpCall,
  mcpRun,
  server,
} from "./mcp-support.js";

const ECHO = "mcp__stub__echo";
const ECHO_ID = "mcp:stub:echo";
const at = (events: readonly EventEnvelope[], kind: string, placement?: string) =>
  events.findIndex(
    (e) =>
      e.kind === kind &&
      (placement === undefined || (e.payload as { placement?: string }).placement === placement),
  );
const placed = (events: readonly EventEnvelope[], kind: string, placement: string) =>
  events.filter(
    (e) => e.kind === kind && (e.payload as { placement?: string }).placement === placement,
  );
const startOf = (events: readonly EventEnvelope[]) =>
  events.find(
    (e) =>
      e.kind === "effects.effect.intended" &&
      (e.payload as { tool?: { id?: string } }).tool?.id === "mcp.server.start",
  );

describe("an MCP server on the composed run (AC4)", () => {
  it("starts in its own placement after its marker, under the start's authorization, minted at the start and revoked before the terminal; two calls mint nothing", async () => {
    const k = await composed("mcp-start");
    const call = (id: string) => ({ tool: ECHO, id, input: { q: id } });
    const r = await mcpRun(k, 61, [[call("toolu_1"), call("toolu_2")]], {
      servers: (root) => [server("stub", root, { required: true })],
      host: { grants: [mcpCall("stub", "echo")] },
    });
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
    const e = r.events;
    // The start: its intent and marker, then the placement's load and mint, the server's connection,
    // its settle, and the first surface, all before the first request.
    const start = startOf(e);
    const order = [
      e.indexOf(start as EventEnvelope),
      at(e, "effects.effect.dispatched"),
      at(e, "egress.policy.loaded", "mcp-stub"),
      at(e, "secrets.placement.minted", "mcp-stub"),
      at(e, "tools.mcp.connected"),
      at(e, "tools.surface.recorded"),
      at(e, "model.call.requested"),
    ];
    expect(order.every((x, i) => x >= 0 && (i === 0 || x > (order[i - 1] as number)))).toBe(true);
    // One start, through the core, under the authorization its effect was decided with, and the
    // placement's minted credentials, which hold no route: no credential value in argv or environment.
    expect(r.stand.starts).toHaveLength(1);
    const [s] = r.stand.starts;
    expect(typeof s?.request.authorization?.expiresAt).toBe("string");
    expect(s?.request.environment.credentials).toMatchObject({ placement: "mcp-stub", routes: {} });
    expect(Object.keys(s?.request.environment.allowlist ?? {})).toEqual(["STUB_MODE"]);
    expect(JSON.stringify(s)).not.toContain(KEY);
    // The surface the first request carried holds the server's tool.
    const surface = e[at(e, "tools.surface.recorded")]?.payload as { nameMap?: object };
    expect(JSON.stringify(surface)).toContain(ECHO);
    // The start settles `ok` naming the server's id only, which reaches the first request as user text.
    expect(new TextDecoder().decode(k.bodies[0])).toContain(String.raw`{\"server\":\"stub\"}`);
    // Two MCP calls record no `secrets.placement.*` of their own: one mint at the start, one revoke at
    // the close, before the terminal; the placement compiles no route, so no grant binds over it.
    const minted = placed(e, "secrets.placement.minted", "mcp-stub");
    const revoked = placed(e, "secrets.placement.revoked", "mcp-stub");
    expect([minted.length, revoked.length]).toEqual([1, 1]);
    expect(minted[0]?.payload).toMatchObject({ bindings: [] });
    expect(revoked[0]?.payload).toMatchObject({ cause: "run-closed" });
    expect(e.indexOf(revoked[0] as EventEnvelope)).toBeLessThan(at(e, "ledger.run.completed"));
    const model = e.find((x) => x.kind === "secrets.placement.minted")?.payload as {
      bindings: unknown[];
    };
    expect(model.bindings).toHaveLength(1);
    const calls = e.filter(
      (x) =>
        x.kind === "effects.effect.intended" &&
        (x.payload as { tool?: { id?: string } }).tool?.id === ECHO_ID,
    );
    expect(calls).toHaveLength(2);
    // Each call runs through the connection's `execute`, with the registry definition's version on its
    // intent, and the server's answer reaches the next request.
    expect(calls.map((x) => (x.payload as { tool: { version: string } }).tool.version)).toEqual([
      `0.0.0-${REVISION}`,
      `0.0.0-${REVISION}`,
    ]);
    expect(resultsOf(k, 1).join("\n")).toContain(String.raw`{\"q\":\"toolu_2\"}`);
    // No placement record names either call's effect: the calls skip the per-dispatch wrapper.
    const ordinals = calls.map((x) => (x.scope as { effect?: number }).effect);
    const records = e.filter((x) => x.kind.startsWith("secrets.placement."));
    expect(
      records.filter(
        (x) =>
          ordinals.includes((x.payload as { origin?: number }).origin) ||
          ordinals.includes((x.scope as { effect?: number } | undefined)?.effect),
      ),
    ).toEqual([]);
    expect(placed(e, "secrets.placement.minted", PLACEMENT)).toHaveLength(1);
  });

  it("starts two servers, each in its own placement under its own credentials", async () => {
    const k = await composed("mcp-two");
    const r = await mcpRun(k, 67, [], {
      servers: (root) => [server("one", root), server("two", root)],
    });
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
    expect(r.stand.starts.map((x) => x.request.environment.credentials?.placement)).toEqual([
      "mcp-one",
      "mcp-two",
    ]);
    for (const id of ["mcp-one", "mcp-two"]) {
      expect(placed(r.events, "secrets.placement.minted", id)).toHaveLength(1);
      expect(placed(r.events, "secrets.placement.revoked", id)).toHaveLength(1);
    }
    expect(ofKind(r.events, "tools.mcp.connected")).toHaveLength(2);
  });

  it("pushes no turn for a server's placement: the one push at the turn's opening names the model placement (T94m.2; ADR-331)", async () => {
    const k = await composed("mcp-turn");
    const pushed: string[] = [];
    const r = await mcpRun(k, 68, [], {
      servers: (root) => [server("stub", root)],
      deps: (d) => ({
        ...d,
        composition: {
          ...d.composition,
          egress: async (start, c) => {
            const h = await d.composition.egress(start, c);
            return h.ok
              ? ok({
                  ...h.value,
                  turn: (p: string, t: string) => (pushed.push(`${p}:${t}`), h.value.turn(p, t)),
                })
              : h;
          },
        },
      }),
    });
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
    expect(ofKind(r.events, "tools.mcp.connected")).toHaveLength(1);
    // The validator's dispatch pushes the run's turn on the exec placement too, never a server's
    // (ADR-337).
    expect(pushed).toEqual([`model-${r.request.run.run}:1`, `${PLACEMENT}:1`]);
  });

  it("reads the admission through the principal's reader: a server is admitted only with its mapping's digest", async () => {
    const classes: string[] = [];
    for (const [n, matched] of [
      [68, true],
      [69, false],
    ] as const) {
      const k = await composed(`mcp-admitted-${String(matched)}`);
      const tool = { ...ECHO_TOOL, annotations: { readOnlyHint: true } };
      const a = admittedStub(k, tool);
      const r = await mcpRun(k, n, [[{ tool: ECHO, id: "toolu_1", input: { q: "x" } }]], {
        servers: (root) => [
          server("stub", root, {
            behaviour: { initialize: REVISION, tools: [tool] },
            binary: a.binary,
            mapping: matched ? a.mapping : { ...a.mapping, tools: [] },
          }),
        ],
        host: { grants: [mcpCall("stub", "echo", matched)] },
        edit: (q) => ({ ...q, trust: { admissions: [a.configured] } }),
      });
      expect(r.exit.outcome).toMatchObject({ kind: "completed" });
      const intent = r.events.find(
        (e) =>
          e.kind === "effects.effect.intended" &&
          (e.payload as { tool: { id: string } }).tool.id === ECHO_ID,
      );
      classes.push((intent?.payload as { delivery: { class: string } }).delivery.class);
    }
    expect(classes).toEqual(["observe", "irreversible"]);
  });

  it("settles a call whose request timed out as the kernel stopped it unknown{stop_unacknowledged}, never acknowledged (FIX.22 AC7)", async () => {
    const k = await composed("mcp-held");
    const stand = childExec();
    const start = stand.exec.start.bind(stand.exec);
    // The server never receives the call, so only its request's own timeout answers, as the kernel's deadline passes.
    stand.exec.start = async (...a) => {
      const s = await start(...a);
      const write = (b: Uint8Array) =>
        new TextDecoder().decode(b).includes('"tools/call"')
          ? Promise.resolve()
          : s.command.write(b);
      return { ...s, command: { ...s.command, write } };
    };
    const r = await mcpRun(k, 71, [[{ tool: ECHO, id: "toolu_1", input: { q: "x" } }]], {
      servers: (root) => [{ ...server("stub", root), timeouts: { callMs: 1_000 } }],
      edit: (q) => ({ ...q, definition: enveloped({ timeouts: { toolCallMs: 1_000 } }) }),
      host: { grants: [mcpCall("stub", "echo")] },
      stand,
    });
    const settled = ofKind(r.events, "effects.effect.settled").map(
      (e) => (e.payload as { outcome: { tool?: string } }).outcome,
    );
    expect(settled.filter((o) => o.tool === ECHO_ID)).toEqual([
      { kind: "unknown", tool: ECHO_ID, reason: "stop_unacknowledged" },
    ]);
    expect(ofKind(r.events, "kernel.interrupt.applied").map((e) => e.payload)).toEqual([
      { target: "tool", stop: "cooperative" },
    ]);
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
  });

  it("answers a broken stream's reissue remote_protocol_error: the restart inside the call is refused, nothing starts again", async () => {
    const k = await composed("mcp-reissue");
    const state = `${k.w.root}/state`;
    mkdirSync(state, { recursive: true });
    const tool = { ...ECHO_TOOL, name: "break", annotations: { readOnlyHint: true } };
    const a = admittedStub(k, tool);
    const r = await mcpRun(k, 70, [[{ tool: "mcp__stub__break", id: "toolu_1", input: {} }]], {
      servers: (root) => [
        server("stub", root, {
          behaviour: { initialize: REVISION, tools: [tool], state },
          binary: a.binary,
          mapping: a.mapping,
        }),
      ],
      host: { grants: [mcpCall("stub", "break", true)] },
      edit: (q) => ({ ...q, trust: { admissions: [a.configured] } }),
    });
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
    const settled = r.events.filter(
      (e) =>
        e.kind === "effects.effect.settled" &&
        (e.payload as { outcome: { tool: string } }).outcome.tool === "mcp:stub:break",
    );
    expect(settled.map((e) => e.payload)).toMatchObject([
      { outcome: { kind: "tool_error", errorClass: "remote_protocol_error" } },
    ]);
    expect(r.stand.starts).toHaveLength(1);
  });

  it("refuses the run unsupported_requirement when a required server fails, with no model call; drops an optional one; each placement revoked", async () => {
    const broken = { tools: [ECHO_TOOL] };
    for (const required of [true, false]) {
      const k = await composed(`mcp-fail-${String(required)}`);
      const r = await mcpRun(k, 62, [], {
        servers: (root) => [server("stub", root, { required, behaviour: broken })],
      });
      const e = r.events;
      expect(ofKind(e, "tools.mcp.refused")).toHaveLength(1);
      const revoked = placed(e, "secrets.placement.revoked", "mcp-stub");
      expect(revoked.map((x) => (x.payload as { cause: string }).cause)).toEqual(["settled"]);
      const terminal = e.findIndex((x) => /^ledger\.run\.(completed|refused)$/u.test(x.kind));
      expect(e.indexOf(revoked[0] as EventEnvelope)).toBeLessThan(terminal);
      if (required) {
        expect(r.exit).toMatchObject({
          outcome: { kind: "refused", by: "kernel", reason: "unsupported_requirement" },
          refusal: { path: ["mcp", "servers", 0] },
        });
        expect(ofKind(e, "model.call.requested")).toHaveLength(0);
      } else {
        expect(r.exit.outcome).toMatchObject({ kind: "completed" });
        expect(JSON.stringify(ofKind(e, "tools.surface.recorded"))).not.toContain(ECHO);
      }
    }
  });

  it("a start that carries no authorization is refused by the sandbox core: the required server fails, nothing starts", async () => {
    const k = await composed("mcp-unstamped");
    type Core = { handle: (...a: unknown[]) => Record<string, unknown> };
    const r = await mcpRun(k, 63, [], {
      servers: (root) => [server("stub", root, { required: true })],
      // The mutant: the core's handle drops the authorization the composition stamped on a start.
      deps: (d) => ({
        ...d,
        composition: {
          ...d.composition,
          sandbox: (q) => {
            const made = d.composition.sandbox(q);
            if (!made.ok) {
              return made;
            }
            const core = made.value.sandbox as unknown as Core;
            const handle = (...a: unknown[]) => {
              const h = core.handle(...a) as { interactive: { start: (...x: never[]) => unknown } };
              const start = (c: never, req: object, o: never) =>
                h.interactive.start(c, { ...req, authorization: undefined } as never, o);
              return { ...h, interactive: { start } };
            };
            return ok({ ...made.value, sandbox: { ...core, handle } as never });
          },
        },
      }),
    });
    expect(r.exit).toMatchObject({
      outcome: { kind: "refused", reason: "unsupported_requirement" },
      refusal: { code: "unauthorized" },
    });
    expect(r.stand.starts).toHaveLength(0);
  });
});

describe("a resumed run's servers (AC4; ruling 5 for T94k.1, point 5; T94n.1's reconnection, ADR-336)", () => {
  it("refuses a resume whose configuration names a server its start did not admit, before the hand-over (R21): nothing appended", async () => {
    const k = await composed("mcp-resume-required");
    const r = await mcpRun(k, 64, [], { started: (run) => run.handle.stop("evicted") });
    expect(r.exit.kind).toBe("suspended");
    const before = await eventsOf(k, r.request.run as RunRef);
    const servers = [server("stub", `${k.w.root}/workspace`, { required: true })];
    const resumed = await resumeComposedRun({ ...r.request, mcp: { servers } }, r.deps);
    expect(resumed.ok ? "resumed" : resumed.error).toMatchObject({
      code: "unsupported_requirement",
      path: ["mcp", "servers"],
    });
    expect(await eventsOf(k, r.request.run as RunRef)).toEqual(before);
  });

  it("reconnects an optional server at the resume: started again, its placement re-minted and revoked run-closed before the terminal, never taking the server's session as the exec placement's", async () => {
    const k = await composed("mcp-resume-optional");
    const root = `${k.w.root}/workspace`;
    const stand = childExec();
    // Stopped while its server starts, before any command: the one session recorded is the server's.
    const r = await mcpRun(k, 65, [], {
      stand,
      servers: () => [server("stub", root, { required: false })],
      started: (run) => void (stand.reached = () => run.handle.stop("evicted")),
    });
    expect(r.exit.kind).toBe("suspended");
    const before = await eventsOf(k, r.request.run as RunRef);
    expect(ofKind(before, "sandbox.session.created").map((x) => x.payload)).toMatchObject([
      { placement: "mcp-stub" },
    ]);
    const closed = placed(before, "secrets.placement.revoked", "mcp-stub");
    expect(closed.map((x) => (x.payload as { cause: string }).cause)).toEqual(["run-closed"]);
    k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const resumed = await resumeComposedRun(r.request, r.deps);
    const exit = resumed.ok ? await resumed.value.handle.exit : resumed.error;
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    const after = (await eventsOf(k, r.request.run as RunRef)).slice(before.length);
    expect(ofKind(after, "tools.mcp.refused")).toEqual([]);
    const reminted = placed(after, "secrets.placement.minted", "mcp-stub");
    const revoked = placed(after, "secrets.placement.revoked", "mcp-stub");
    expect([reminted.length, revoked.map((x) => (x.payload as { cause: string }).cause)]).toEqual([
      1,
      ["run-closed"],
    ]);
    expect(after.indexOf(revoked[0] as EventEnvelope)).toBeLessThan(
      after.findIndex((x) => /^ledger\.run\.(completed|failed|cancelled)$/u.test(x.kind)),
    );
    // The exec placement is placed afresh at the taker's generation: the server's session is never attached.
    expect(r.resumed).toEqual([]);
    expect(stand.starts).toHaveLength(2);
  });
});
