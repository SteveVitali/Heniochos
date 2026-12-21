// T94d's real-backend harness (deliverable 8, T94c's cut 1; deliverable 6's command path; ADR-303):
// `startComposedRun` on the composition's own per-run macOS sandbox, through real
// `/usr/bin/sandbox-exec`, in T89a's pattern, over the built packages and `sdk`'s composed-run test
// support (one world per case: a per-test temporary root and home, T94a's sidecar child, the scope's
// SQLite store, T94b's model route replaying scripted exchanges with fake credentials).
// - **Admission** (T94c AC4's second clause): the run is admitted under the real probe, whose report
//   reads every custody target unreachable; the `any` run's permits carry the run's command handle, and
//   the gate's test command runs in the real sandbox. A `none` probe is refused at admission, no command.
// - **The command path** (D-T90a-2): `verify-retry` around `tool-loop` runs the model's built-in
//   commands through the permit's handle in the sandbox.
// - **The imported secret** (T94c AC8; D-T61-4): with an imported name put back into the injected
//   environment after start-up, the run's next command is refused `secret_in_environment` naming it,
//   with no fence-registry row and no process.
// Binaries are named by absolute path; the test's own process dials nothing; teardown signals only the
// process groups the fence registry recorded, by their own ids, and asserts each gone.
import "../../packages/sdk/test/no-network.ts";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  MODEL,
  composed,
  contextOf,
  install,
  ofKind,
  runOf,
  runScripted,
} from "../../packages/sdk/test/composed-support.ts";
import { FIELDS, configOf } from "../../packages/sdk/test/support.ts";
import { retryingProvider } from "../../packages/sandbox/test/macos/runtime-abort.ts";

const dist = (path) => import(join(REPO_ROOT, "packages", path));
const { ok } = await dist("contracts/dist/index.js");
const { FenceRegistry } = await dist("sandbox/dist/macos/index.js");
const { createFakeProbe } = await dist("testkit/dist/index.js");
const { referenceCodingDefinition } = await dist("sdk/dist/index.js");

const ECHO = "/bin/echo";
const RECEIPT = JSON.stringify({ executed: 1, failed: 0 });
const NAME = "FIXTURE_PROVIDER_KEY";
const kinds = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
const durations = [];
afterEach((ctx) => void durations.push([ctx.task.name, ctx.task.result?.duration]));

/** The process groups the fence registry recorded for `run`, under the world's state root. */
const groups = (k, run) =>
  (new FenceRegistry(join(k.w.home, ".heniochos", "state", "fence")).read(run) ?? []).flatMap(
    (x) => (x.pgid ? [x.pgid] : []),
  );
const alive = (pgid) => {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
};
/** The test process's own children, read by /bin/ps at its fixed path (less that read itself). */
const children = () =>
  execFileSync("/bin/ps", ["-axo", "pid=,ppid=,comm="], { encoding: "utf8", env: { LC_ALL: "C" } })
    .split("\n")
    .map((l) => l.trim().split(/\s+/u))
    .filter(
      ([pid, ppid, comm]) => Number(ppid) === process.pid && Number(pid) > 0 && comm !== "/bin/ps",
    )
    .map(([pid]) => Number(pid));
/** One run on the composition's real macOS sandbox, its test command `/bin/echo` printing a passing receipt. */
async function real(label, n, turns, o = {}) {
  const k = await composed(label);
  install(k.w, kinds);
  const root = `${k.w.root}/workspace`;
  mkdirSync(join(root, "src"), { recursive: true });
  const sandbox = (r) => {
    const s = k.c.sandbox(r);
    // FIX.15 (ADR-408): the provider's handles run a runtime abort once more, before the probe's copy.
    if (s.ok) {
      retryingProvider(s.value.provider);
    }
    return s.ok && o.probe
      ? ok({ ...s.value, provider: { ...s.value.provider, probe: o.probe } })
      : s;
  };
  // The stand-in decision contexts (T94f's) are recorded now: the real sandbox reads a permit's expiry on the host's clock.
  const now = (r, principal) => ({
    ...contextOf(r, principal),
    evaluatedAt: new Date().toISOString(),
  });
  let before = [];
  const r = await runScripted(k, n, turns, {
    host: { programs: [ECHO] },
    seams: {
      decisions: { context: (q) => now(q, "principal-subject") },
      validationContext: (q) => now(q, "principal-validator"),
    },
    started: (s) => {
      before = children();
      o.started?.(k)?.(s);
    },
    edit: (q, d) => [
      {
        ...q,
        verification: { config: configOf({ argv: [ECHO, RECEIPT], cwd: root }), task: FIELDS },
      },
      { ...d, composition: { ...d.composition, sandbox } },
    ],
  });
  const left = groups(k, runOf(n)).filter(alive);
  for (const g of left) {
    process.kill(-g, "SIGKILL");
  }
  expect(left).toEqual([]);
  // No process of the run outlives it: the test's own children are those it had once the run started.
  return { k, r, spawned: children().filter((p) => !before.includes(p)) };
}
const effectsOf = (events) =>
  ofKind(events, "effects.effect.intended").map((e) => ({
    tool: e.payload.tool.id,
    settle: ofKind(events, "effects.effect.settled").find((s) => s.scope.effect === e.scope.effect)
      ?.payload.outcome,
  }));

describe("the composed run on real sandbox-exec (T94d deliverables 6 and 8)", () => {
  it("is admitted under the real probe, runs the model's command and the gate's test command in the sandbox, and completes", async () => {
    const { k, r } = await real("macos-admit", 74, [
      [{ tool: "shell", id: "toolu_1", input: { argv: [ECHO, "composed"] } }],
    ]);
    expect(r.exit?.outcome).toMatchObject({
      kind: "completed",
      verification: { required: true, status: "passed" },
    });
    const fx = effectsOf(r.events ?? []);
    expect(fx.map((e) => [e.tool, e.settle?.kind])).toEqual([
      ["shell", "ok"],
      ["verify.test-command", "ok"],
    ]);
    // Both commands ran in the sandbox: the fence registry recorded their process groups.
    expect(groups(k, runOf(74)).length).toBeGreaterThanOrEqual(2);
    const probe = ofKind(r.events ?? [], "sandbox.probe.recorded")[0]?.payload;
    expect(JSON.stringify(probe)).toContain("unreachable");
    expect(JSON.stringify(probe)).not.toMatch(/"(reachable|readable)"/u);
  });

  it("refuses a run whose probe reads none at admission, with no command", async () => {
    const none = createFakeProbe({ level: "none" });
    const { r, spawned } = await real("macos-none", 75, [], { probe: (p) => none.probe(p) });
    expect(r.exit?.outcome).toMatchObject({ kind: "refused" });
    expect(ofKind(r.events ?? [], "effects.effect.dispatched")).toEqual([]);
    expect(spawned).toEqual([]);
  });

  it("refuses the run's next command secret_in_environment once an imported name is back, with no fence row and no process", async () => {
    const { k, r, spawned } = await real(
      "macos-imported",
      76,
      [[{ tool: "shell", id: "toolu_1", input: { argv: [ECHO, "never"] } }]],
      // After start-up, the imported name is put back into the injected environment.
      { started: (w) => () => void (w.w.env[NAME] = "fixture-placeholder") },
    );
    const shell = effectsOf(r.events ?? []).find((e) => e.tool === "shell");
    expect(shell?.settle).toMatchObject({ kind: "tool_error", errorClass: "sandbox_refused" });
    const store = k.c.store();
    const message = store.ok
      ? await store.value.ledger.reader.content(shell?.settle?.message)
      : undefined;
    const text = message && "bytes" in message ? new TextDecoder().decode(message.bytes) : "";
    expect(text).toContain("secret_in_environment");
    expect(text).toContain(NAME);
    expect(groups(k, runOf(76))).toEqual([]);
    expect(spawned).toEqual([]);
  });
});
