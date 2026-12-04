import "./no-network.js";
// T94n.1 deliverable 3 (ADR-336, replacing ADR-321 decision 16): a resumed run's MCP servers, over SQLite
// with `tools-mcp`'s stub through the fixture provider's local-child stand-in. The resume reopens authority
// over the start's MCP placements, which R21's check holds to the start's, and `finish` reconnects the
// run's servers through its gate after the rebind, their tools joining the plane before the first request;
// they close before the group that ends the resumed drive. A required server whose start is denied refuses
// the resume typed, after those already connected are closed, with the lease released and the run open.
import { mkdirSync } from "node:fs";
import { type EventEnvelope, type RunRef, ok } from "@heniochos/contracts";
import {
  type ComposedRunDeps,
  type ComposedRunRequest,
  referenceCodingDefinition,
  resumeComposedRun,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { type StartedRun, startRun } from "../src/defaults/composed-run.js";
import {
  type Composed,
  type HostOptions,
  MODEL,
  ROUTE_PATH,
  backend,
  composed,
  depsOf,
  eventsOf,
  exchange,
  ofKind,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import { childExec, interactive, server } from "./mcp-support.js";
import { writersWith } from "./recovery-support.js";

type Server = NonNullable<ComposedRunRequest["mcp"]>["servers"][number];
const TERMINAL = /^ledger\.run\.(completed|failed|cancelled)$/u;
const placed = (events: readonly EventEnvelope[], kind: string, placement: string) =>
  events.filter(
    (e) => e.kind === kind && (e.payload as { placement?: string }).placement === placement,
  );
const starts = (events: readonly EventEnvelope[]) =>
  events.filter(
    (e) =>
      e.kind === "effects.effect.intended" &&
      (e.payload as { tool?: { id?: string } }).tool?.id === "mcp.server.start",
  );
/** An `exec` grant of the stub's interpreter in `dir` only, so each server's start has its own grant. */
const interpreterIn = (dir: string) => ({
  kind: "exec",
  scope: {
    program: process.execPath,
    commands: "opaque",
    cwd: { include: [`${dir}/**`], except: [] },
    network: "none",
    pty: false,
  },
  mode: "permit",
});
/**
 * Starts run `n` over `k` with `servers` through `src`'s `startRun` and stops it `evicted` at its start,
 * before any server starts; `stopping` runs through the run before its suspension commits.
 */
async function stoppedAtStart(
  k: Composed,
  n: number,
  servers: (root: string) => readonly Server[],
  host: HostOptions,
  stopping?: (s: StartedRun) => Promise<void>,
) {
  const stand = childExec();
  const { b } = interactive(backend(), stand);
  const base = requestOf(k.w, n, referenceCodingDefinition({ model: MODEL }));
  const request = { ...base, mcp: { servers: servers(`${k.w.root}/workspace`) } };
  const deps = depsOf(k, seamsFor({ history: [] }), b, host);
  const held: { s?: StartedRun } = {};
  let done = false;
  const given = stopping
    ? writersWith(deps, async (g) => {
        if (!done && g.some((d) => d.kind === "ledger.run.suspended")) {
          done = true;
          await stopping(held.s as StartedRun);
        }
        return "append" as const;
      })
    : deps;
  const started = await startRun(request, given);
  if (!started.ok) {
    throw new Error(JSON.stringify(started.error));
  }
  held.s = started.value;
  started.value.run.handle.stop("evicted");
  expect(await started.value.run.handle.exit).toMatchObject({ kind: "suspended" });
  const before = await eventsOf(k, request.run as RunRef);
  expect(starts(before)).toEqual([]);
  return { request, deps, stand, before };
}
/** `d` with its broker's state kept in `w`. */
function watched(d: ComposedRunDeps, w: { state?: () => string }): ComposedRunDeps {
  return {
    ...d,
    composition: {
      ...d.composition,
      egress: async (start, deps) => {
        const h = await d.composition.egress(start, deps);
        if (h.ok) {
          w.state = () => h.value.state();
        }
        return h.ok ? ok(h.value) : h;
      },
    },
  };
}

describe("a resumed run's MCP servers (AC3; REQ-KRN-434)", () => {
  it("reconnects a required server through the run's gate before the first request, whose surface holds its tools, and revokes it before the terminal", async () => {
    const k = await composed("mcp-reconnect");
    const r = await stoppedAtStart(k, 58, (root) => [server("stub", root, { required: true })], {
      programs: [process.execPath],
    });
    k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const resumed = await resumeComposedRun(r.request, r.deps);
    const exit = resumed.ok ? await resumed.value.handle.exit : resumed.error;
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    const since = (await eventsOf(k, r.request.run as RunRef)).slice(r.before.length);
    const at = (e: EventEnvelope | undefined) => since.indexOf(e as EventEnvelope);
    const [taken, sent] = ["ledger.run.resumed", "model.call.requested"].map((kind) =>
      since.findIndex((e) => e.kind === kind),
    ) as [number, number];
    // One start, its effect through the gate and its placement minted, after the takeover and before
    // the first request; the request's surface holds the server's tool.
    const [start] = starts(since);
    const [minted] = placed(since, "secrets.placement.minted", "mcp-stub");
    expect([taken < at(start), at(start) < at(minted), at(minted) < sent]).toEqual([
      true,
      true,
      true,
    ]);
    expect(r.stand.starts).toHaveLength(1);
    expect(new TextDecoder().decode(k.bodies[0])).toContain('"mcp__stub__echo"');
    const terminal = since.findIndex((e) => TERMINAL.test(e.kind));
    const revoked = placed(since, "secrets.placement.revoked", "mcp-stub");
    expect(revoked.map((e) => (e.payload as { cause: string }).cause)).toEqual(["run-closed"]);
    expect(at(revoked[0])).toBeLessThan(terminal);
  });

  it("refuses the resume unsupported_requirement when a required server's revoked grant denies its start, after closing the optional one already reconnected; the lease released, no terminal", async () => {
    const k = await composed("mcp-reconnect-refused");
    const root = `${k.w.root}/workspace`;
    for (const dir of ["one", "two"]) {
      mkdirSync(`${root}/${dir}`, { recursive: true });
    }
    // Two servers, each under its own grant: the optional one listed first.
    const host: HostOptions = {
      grants: [interpreterIn(`${root}/one`), interpreterIn(`${root}/two`)],
      unmatched: "deny",
    };
    const revoked: unknown[] = [];
    // Before the stop commits, the operator revokes the required server's grant on the run's stream.
    const r = await stoppedAtStart(
      k,
      59,
      () => [
        server("opt", `${root}/one`, { required: false }),
        server("req", `${root}/two`, { required: true }),
      ],
      host,
      async (s) => {
        const authority = s.approvals()?.authority;
        const grant = authority
          ?.view()
          .grants({ kind: "exec" })
          .find((g) => JSON.stringify(g.scope).includes(`${root}/two/`));
        revoked.push(
          await authority?.revoke((grant?.id as unknown as { id: string }).id, "operator"),
        );
      },
    );
    expect(revoked).toMatchObject([{ ok: true }]);
    expect(ofKind(r.before, "authority.grant.revoked")).toHaveLength(1);
    const w: { state?: () => string } = {};
    const resumed = await resumeComposedRun(r.request, watched(r.deps, w));
    const exit = resumed.ok ? await resumed.value.handle.exit : resumed.error;
    expect(exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "unsupported_requirement" },
    });
    const { path } = (exit as { refusal: { path: readonly unknown[] } }).refusal;
    expect(path.slice(0, 3)).toEqual(["mcp", "servers", 1]);
    const events = await eventsOf(k, r.request.run as RunRef);
    const since = events.slice(r.before.length);
    expect(since[0]?.kind).toBe("ledger.run.resumed");
    expect(since.some((e) => TERMINAL.test(e.kind))).toBe(false);
    // The optional server reconnected, then closed and its placement revoked before the refusal was
    // answered; the required one was denied and never started.
    expect(r.stand.starts.map((x) => (x.request as { cwd?: string }).cwd)).toEqual([`${root}/one`]);
    expect(placed(since, "secrets.placement.minted", "mcp-req")).toEqual([]);
    expect(
      placed(since, "secrets.placement.revoked", "mcp-opt").map(
        (e) => (e.payload as { cause: string }).cause,
      ),
    ).toEqual(["run-closed"]);
    expect(w.state?.()).toBe("unavailable");
    // The lease was released: the next takeover reads `released`, and is refused the same way.
    const again = await resumeComposedRun(r.request, r.deps);
    expect(again.ok ? await again.value.handle.exit : again.error).toMatchObject({
      kind: "resume_refused",
    });
    expect(
      ofKind(await eventsOf(k, r.request.run as RunRef), "ledger.run.resumed").map(
        (e) => (e.payload as { reason: string }).reason,
      ),
    ).toEqual(["released", "released"]);
  });
});
