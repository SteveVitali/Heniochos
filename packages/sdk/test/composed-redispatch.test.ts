import "./no-network.js";
// T94n deliverable 3, "Re-dispatch" (ADR-335; D-T63-3's re-dispatch clause; REQ-RUN-307, REQ-RUN-309;
// T94f's mutants list, "a gate with no revalidator"). A run's test command is permitted; before its marker
// the operator revokes the `exec` grant it was decided under, recorded on the run's stream, and the host
// crashes. A fresh composition takes the run over: recovery re-dispatches the command through the run's
// revalidator under current authority, whose re-check denies it, so it settles `abandoned` with
// `recheck_denied` in recovery and no command runs.
import { referenceCodingDefinition } from "@heniochos/sdk";
import { TEST_COMMAND_TOOL } from "@heniochos/verify";
import { describe, expect, it } from "vitest";
import { type StartedRun, startRun } from "../src/defaults/composed-run.js";
import {
  CHECK,
  MODEL,
  ROUTE_PATH,
  backend,
  composed,
  depsOf,
  exchange,
  install,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import { markerOf, resumedBy, writersWith } from "./recovery-support.js";

const KINDS = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
/** A requirement no grant covers is denied, never asked: the re-check of a revoked grant's effect denies it. */
const HOST = { unmatched: "deny" } as const;
const scoped = (e: { scope?: unknown }) => (e.scope as { effect?: number } | undefined)?.effect;

describe("a permitted, never-dispatched command re-dispatched under current authority (AC3)", () => {
  it("is re-checked through the revalidator: its grant revoked meanwhile, it settles abandoned recheck_denied in recovery, and no command runs", async () => {
    const k = await composed("redispatch");
    install(k.w, KINDS);
    k.script([exchange(ROUTE_PATH)]);
    const seen: unknown[] = [];
    const b = backend({ seen });
    const request = requestOf(k.w, 79, referenceCodingDefinition({ model: MODEL }));
    const held: { s?: StartedRun; revoked?: unknown } = {};
    let crashed = () => undefined as void;
    const until = new Promise<void>((resolve) => (crashed = resolve));
    const at = markerOf(TEST_COMMAND_TOOL);
    let done = false;
    // At the command's marker: the operator revokes its grant, on the run's stream; then the host crashes.
    const deps = writersWith(
      depsOf(k, seamsFor({ history: [] }), b, HOST),
      async (group) => {
        if (done || !at(group)) {
          return "append";
        }
        done = true;
        const authority = held.s?.approvals()?.authority;
        const grant = authority
          ?.view()
          .grants({ kind: "exec" })
          .find((g) => (g.scope as { program?: string }).program === CHECK);
        held.revoked = await authority?.revoke(
          (grant?.id as unknown as { id: string }).id,
          "operator",
        );
        return "crash";
      },
      crashed,
    );
    const started = await startRun(request, deps);
    if (!started.ok) {
      throw new Error(JSON.stringify(started.error));
    }
    held.s = started.value;
    await until;
    expect(held.revoked).toMatchObject({ ok: true });
    const commands = seen.length;

    const r = await resumedBy(
      { label: "redispatch", k, b, seen, request, deps, exit: undefined },
      [],
      {
        host: HOST,
      },
    );
    const events = r.events;
    const intent = events.find(
      (e) =>
        e.kind === "effects.effect.intended" &&
        (e.payload as { tool: { id: string } }).tool.id === TEST_COMMAND_TOOL,
    );
    const n = scoped(intent ?? {});
    const taken = events.findIndex((e) => e.kind === "ledger.run.resumed");
    const revoked = events.findIndex((e) => e.kind === "authority.grant.revoked");
    expect([revoked > 0, revoked < taken]).toEqual([true, true]);
    const settles = events.filter((e) => e.kind === "effects.effect.settled" && scoped(e) === n);
    expect(settles.map((e) => e.payload)).toMatchObject([
      { outcome: { kind: "abandoned", reason: "recheck_denied" } },
    ]);
    expect(events.indexOf(settles[0] as never)).toBeGreaterThan(taken);
    expect(events.filter((e) => e.kind === "effects.effect.dispatched" && scoped(e) === n)).toEqual(
      [],
    );
    expect(seen.length).toBe(commands);
  });
});
