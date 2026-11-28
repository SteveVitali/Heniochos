// T90b deliverable 3 (T90 AC4 (moved); REQ-KRN-446 at fixture layer; ADR-289), over the built packages:
// T90a's `commandWorld` run, `verify-retry` around `tool-loop`, each declaring K1's `any`, its kernel
// built by `createKernelFromAssembly`, extended through `codingWorld` (coding-run.mjs). The scripted
// model reads a file, runs the case's test program and sees it fail, edits the file, sees it pass,
// calls the stdio MCP stub's `echo` (a local child, its revision fixed by the test), runs a `shell`
// call that never completes, which the kernel's deadline hard-stops, calls `echo` again, and finishes;
// the real gate's test command passes. Every outcome is read back from the store.
import { readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { REPO_ROOT, isInside } from "../lib/common.mjs";
import { CHECK, ECHO, HANG, REVISION, codingWorld, strategies, tools } from "./coding-run.mjs";

const TERMINAL = /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused)$/u;
const call = (name, args) => ({ toolCalls: [{ name, args }] });
const STEPS = [
  call("read", { path: "src/answer.txt" }),
  call("shell", { argv: [CHECK] }),
  call("edit", { path: "src/answer.txt", edits: [{ old_text: "4\n", new_text: "42\n" }] }),
  call("shell", { argv: [CHECK] }),
  call(ECHO, { q: "ping" }),
  call("shell", { argv: [HANG] }),
  call(ECHO, { q: "after" }),
  { text: "fixed" },
];
const worlds = [];
afterEach(async () => {
  for (const w of worlds.splice(0)) {
    await w.close();
  }
});
/** One run of the case in a world of its own. */
async function runCase(n, options = {}) {
  const w = await codingWorld({ steps: STEPS, ...options });
  worlds.push(w);
  const r = await w.run(n);
  const events = await w.events(r.run);
  return { w, r, events };
}
const of = (events, kind) => events.filter((e) => e.kind === kind);
/** The effect intents by tool id, each with its settle, from the run's records. */
function effectsOf(events) {
  const settled = new Map(of(events, "effects.effect.settled").map((e) => [e.scope.effect, e]));
  return of(events, "effects.effect.intended").map((e) => ({
    ordinal: e.scope.effect,
    tool: e.payload.tool,
    delivery: e.payload.delivery,
    outcome: settled.get(e.scope.effect)?.payload.outcome,
    producer: e.producer.part,
  }));
}
/** What fails the hard stop: the kernel's record, the typed settle, and the command's own record of its signal. */
function hardStopIssues({ w, events }) {
  const issues = [];
  const interrupts = of(events, "kernel.interrupt.applied").map((e) => e.payload);
  if (JSON.stringify(interrupts) !== JSON.stringify([{ target: "tool", stop: "hard" }])) {
    issues.push(`interrupt ${JSON.stringify(interrupts)}`);
  }
  const shells = effectsOf(events).filter((e) => e.tool.id === "shell");
  const timeouts = shells.filter((e) => e.outcome?.kind === "timeout");
  const expected = { kind: "timeout", tool: "shell", stop: "hard", acknowledged: false };
  if (JSON.stringify(timeouts.map((e) => e.outcome)) !== JSON.stringify([expected])) {
    issues.push(`settle ${JSON.stringify(timeouts.map((e) => e.outcome))}`);
  }
  const hang = w.log.filter((l) => l.program === HANG);
  if (hang.length !== 1 || hang[0].aborted !== true) {
    issues.push("the command's own signal did not abort");
  }
  if (w.log.some((l) => l.program !== HANG && l.signal?.aborted)) {
    issues.push("another command's signal aborted");
  }
  return issues;
}

describe("the tools C0 acceptance fixture (T90b AC2; REQ-KRN-446)", () => {
  it("edits and tests the repository through the built-ins, calls the MCP stub with its revision recorded, and hard-stops one shell call, all typed on the ledger", async () => {
    const c = await runCase(61);
    const { w, r, events } = c;
    expect(w.binding).toMatchObject({ id: "@heniochos/strategies#VerifyRetry", version: "0.1.0" });
    expect([strategies.toolLoop, strategies.verifyRetry].map((x) => x.requires.tools)).toEqual([
      "any",
      "any",
    ]);
    expect(r.exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed", verification: { required: true, status: "passed" } },
    });
    // The terminal is the one read back from the store.
    expect(events.filter((e) => TERMINAL.test(e.kind)).map((e) => e.kind)).toEqual([
      "ledger.run.completed",
    ]);
    expect(of(events, "ledger.run.completed")[0].payload).toMatchObject({
      verification: { required: true, status: "passed" },
    });

    // Edit and test: the check fails before the edit and passes after it, each a built-in under the fake.
    const fx = effectsOf(events);
    expect(fx.map((e) => e.tool.id)).toEqual([
      "read",
      "shell",
      "edit",
      "shell",
      "mcp:stub:echo",
      "shell",
      "mcp:stub:echo",
      "verify.test-command",
    ]);
    const builtins = fx.filter((e) => !/^(mcp:|verify\.)/u.test(e.tool.id)).map((e) => e.tool.id);
    expect(builtins.every((id) => tools.BUILTIN_TOOLS.includes(id))).toBe(true);
    expect(fx.filter((e) => e.tool.id === "shell").map((e) => e.outcome.kind)).toEqual([
      "ok",
      "ok",
      "timeout",
    ]);
    // The check fails before the edit and passes after it, and the gate's test command passes on it.
    const checks = w.log.filter((l) => l.program === CHECK);
    expect(checks.map((l) => l.exit)).toEqual([1, 0, 0]);
    expect(new TextDecoder().decode(w.fake.files.get("src/answer.txt"))).toBe("42\n");
    // Each of the run's own commands carries its permit's Authorization; the test command's runs on the gate's handle (ADR-288).
    const auths = w.plane.permits.map((p) => JSON.stringify(p.authorization));
    const own = w.log.filter((l) => l.authorization !== undefined);
    expect(own.map((l) => l.program)).toEqual([CHECK, CHECK, HANG]);
    expect(own.every((l) => auths.includes(JSON.stringify(l.authorization)))).toBe(true);
    expect(w.plane.permits.every((p) => p.exec !== undefined && p.effects !== undefined)).toBe(
      true,
    );
    // The test command's effect records are on the subject run under producer effects.
    expect(fx.every((e) => e.producer === "effects")).toBe(true);
    expect(fx.at(-1).outcome.kind).toBe("ok");
    // Each identity the plane minted at proposal maps to the ordinal the gate assigned it.
    expect([...w.plane.ordinals.values()]).toEqual(fx.slice(0, 7).map((e) => e.ordinal));

    // The MCP call: the revision in tools.mcp.connected and in each MCP intent's tool version, the effect irreversible.
    const connected = of(events, "tools.mcp.connected");
    expect(connected.map((e) => [e.producer.part, e.payload.revision])).toEqual([
      ["tools", REVISION],
    ]);
    const echoes = fx.filter((e) => e.tool.id === "mcp:stub:echo");
    expect(echoes.map((e) => e.tool.version)).toEqual([`0.0.0-${REVISION}`, `0.0.0-${REVISION}`]);
    expect(echoes.map((e) => [e.delivery.class, e.outcome.kind])).toEqual([
      ["irreversible", "ok"],
      ["irreversible", "ok"],
    ]);

    // The hard stop: the kernel's record, the typed settle and the command's own record agree.
    expect(hardStopIssues(c)).toEqual([]);
    // The kill reached that call's command alone: the stub's child still answered, then closed cleanly.
    expect(w.children).toHaveLength(1);
    expect(w.children[0].exitCode).toBeNull();
    await w.close();
    expect(w.children.every((x) => x.exitCode !== null || x.signalCode !== null)).toBe(true);

    // The checkout: every root, state and working directory the run used is outside the repository,
    // and the stub's own writes (its call counts) landed in the test's temp root.
    for (const p of [w.root, w.state]) {
      expect(isAbsolute(p) && !isInside(REPO_ROOT, p)).toBe(true);
    }
    expect(readFileSync(join(w.state, "echo.calls"), "utf8")).toBe("xx");
  });

  it("fails the hard-stop check when the handle drops the call's signal, so the kill never reaches the command", async () => {
    const c = await runCase(62, { dropSignal: true });
    // The kernel records its hard stop whether or not the kill reached the command, so only the command's own record shows it.
    expect(of(c.events, "kernel.interrupt.applied").map((e) => e.payload)).toEqual([
      { target: "tool", stop: "hard" },
    ]);
    expect(hardStopIssues(c)).toContain("the command's own signal did not abort");
  });

  it("fails the hard-stop check when the kernel's cooperative stop is passed to the command: the stop is recorded cooperative", async () => {
    const c = await runCase(63, { passStop: true });
    expect(of(c.events, "kernel.interrupt.applied").map((e) => e.payload)).toEqual([
      { target: "tool", stop: "cooperative" },
    ]);
    expect(hardStopIssues(c).length).toBeGreaterThan(0);
  });
});
