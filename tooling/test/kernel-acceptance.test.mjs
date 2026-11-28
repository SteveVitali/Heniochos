// T90b deliverable 2 (T90 AC3 (moved); REQ-KRN-129 at fixture layer; ADR-289), over the built packages:
// one coding case through the kernel, built only by `createKernelFromAssembly` through `codingWorld`
// (coding-run.mjs) under `tool-loop`, with testkit's scripted model, the sandbox fake under a `full`
// probe and the ledger's memory store. It reads a file, edits it, runs the case's test program through
// `shell` and finishes `completed`; one eval scores it into a scoring run of its own; the same case
// under a step ceiling of 1 ends `budget_exhausted` through budget's real guard. Both terminals are
// read back from the store. AC6's source scan finds no direct `createKernel` call in the new tooling files.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { CHECK, codingWorld, strategies } from "./coding-run.mjs";
import { H, SCOPE, contracts, ledgers, testkit } from "./kernel-run.mjs";

const evals = await import(join(REPO_ROOT, "packages/evals/dist/index.js"));
const TERMINAL = /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused)$/u;
const call = (name, args) => ({ toolCalls: [{ name, args }] });
/** The case: read the file, fix it, run its test program, then finish. */
const STEPS = [
  call("read", { path: "src/answer.txt" }),
  call("edit", { path: "src/answer.txt", edits: [{ old_text: "4\n", new_text: "42\n" }] }),
  call("shell", { argv: [CHECK] }),
  { text: "fixed" },
];
const TOOL_LOOP = { id: strategies.TOOL_LOOP_ID, version: "0.1.0", knobs: {} };
const worlds = [];
afterEach(async () => {
  for (const w of worlds.splice(0)) {
    await w.close();
  }
});
/** One run of the case under `tool-loop` in a world of its own, its events read back from the store. */
async function runCase(n, options = {}) {
  const w = await codingWorld({ binding: TOOL_LOOP, steps: STEPS, completion: false, ...options });
  worlds.push(w);
  const r = await w.run(n);
  return { w, r, events: await w.events(r.run) };
}
const terminals = (events) => events.filter((e) => TERMINAL.test(e.kind));
/** What fails the tiny budget: its exit, its stored terminal, and a model call or command past the ceiling. */
function tinyBudgetIssues({ w, r, events }) {
  const issues = [];
  const o = r.exit.outcome ?? {};
  const got = [r.exit.kind, o.kind, o.dimension, o.limit, o.cause];
  if (
    JSON.stringify(got) !== JSON.stringify(["ended", "budget_exhausted", "steps", 1, "subject"])
  ) {
    issues.push(`exit ${JSON.stringify(r.exit)}`);
  }
  const stored = terminals(events);
  const body = stored[0]?.payload ?? {};
  if (stored.length !== 1 || stored[0].kind !== "ledger.run.budget_exhausted") {
    issues.push(`terminal ${stored.map((e) => e.kind)}`);
  } else if (JSON.stringify([body.dimension, body.cause]) !== '["steps","subject"]') {
    issues.push(`stored ${JSON.stringify(body)}`);
  }
  if (w.model.requests.length !== 1 || w.log.length !== 0) {
    issues.push(`past the ceiling: ${w.model.requests.length} calls, ${w.log.length} commands`);
  }
  return issues;
}

describe("the kernel C0 acceptance fixture (T90b AC1; REQ-KRN-129)", () => {
  it("runs one coding case through the kernel to its typed completed outcome, recorded as the run's terminal event, every command through the permit's handle", async () => {
    const { w, r, events } = await runCase(71);
    expect(w.binding).toMatchObject({ id: strategies.TOOL_LOOP_ID, version: "0.1.0" });
    expect(r.exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const stored = terminals(events);
    expect(stored.map((e) => e.kind)).toEqual(["ledger.run.completed"]);
    expect(stored[0]).toBe(events.at(-1));
    expect(stored[0].payload).toMatchObject({ reason: r.exit.outcome.reason });
    // The edit landed in the fake's workspace, and the case's test program passed on it.
    expect(new TextDecoder().decode(w.fake.files.get("src/answer.txt"))).toBe("42\n");
    expect(w.log.map((l) => [l.program, l.exit])).toEqual([[CHECK, 0]]);
    // Every command reached the fake through a permit's handle, with that permit's Authorization.
    const auths = w.plane.permits.map((p) => JSON.stringify(p.authorization));
    expect(w.plane.permits.map((p) => p.exec !== undefined)).toEqual([true, true, true]);
    expect(w.log.every((l) => auths.includes(JSON.stringify(l.authorization)))).toBe(true);
    const settled = events.filter((e) => e.kind === "effects.effect.settled");
    expect(settled.map((e) => [e.payload.outcome.tool, e.payload.outcome.kind])).toEqual([
      ["read", "ok"],
      ["edit", "ok"],
      ["shell", "ok"],
    ]);
  });

  it("scores the case into a scoring run of its own, targeting the subject run and its judged step, the subject's records byte-identical", async () => {
    const { w, r, events } = await runCase(72);
    const judgedStep = events.filter((e) => e.kind === "ledger.step.closed").at(-2);
    const end = terminals(events)[0];
    const judged = { run: r.run, seq: judgedStep.seq, hash: judgedStep.hash };
    const before = events.map((e) => contracts.digest(e).value);
    const declaration = {
      scorer: { id: "@heniochos/evals#caseFixed", version: "1.0.0" },
      scale: { kind: "binary" },
      direction: "higher",
      gating: true,
      threshold: true,
    };
    const scoring = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4ab1" };
    const fake = testkit.createFakeLedger({ scope: SCOPE });
    const sink = ledgers.createValidatingSink(
      { producer: { part: "evals" }, conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4ab2" },
      { sink: fake.sink(scoring) },
    );
    const measurement = evals.createMeasurement(
      { declarations: [declaration] },
      { reader: w.ledger.reader, sink },
    );
    const subject = {
      trial: { scope: SCOPE, trial: "trial-1", subject: r.run, scoring: [] },
      case: { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("1") },
      subject: { run: r.run, terminal: { run: r.run, seq: end.seq, hash: end.hash } },
      evidence: [],
    };
    // The scorer judges the case's outcome: the file the edit fixed.
    const fixed = new TextDecoder().decode(w.fake.files.get("src/answer.txt")) === "42\n";
    const scorer = {
      identity: { kind: declaration.scorer.id, version: "1.0.0" },
      score: async (sub) => ({
        kind: "scored",
        target: sub.case,
        scale: {
          schema: evals.MEASUREMENT_SCHEMAS.declaration,
          digest: evals.declarationDigest(declaration).value,
        },
        raw: { kind: "assertion", value: fixed },
        evidence: [],
      }),
    };
    await measurement.record(await measurement.score(scorer, subject, { qualifier: "K6" }), judged);
    const scores = [];
    for await (const e of fake.events(scoring)) {
      scores.push(e);
    }
    expect(scores.map((e) => e.kind)).toEqual(["evals.score.recorded"]);
    expect(scores[0].payload).toMatchObject({
      target: judged,
      outcome: "scored",
      value: { kind: "assertion", value: true },
    });
    expect(scoring.run).not.toBe(r.run.run);
    expect((await w.events(r.run)).map((e) => contracts.digest(e).value)).toEqual(before);
  });

  it("ends the same case under a step ceiling of 1 budget_exhausted (steps, subject) through budget's real guard, with no model call or command past it", async () => {
    expect(tinyBudgetIssues(await runCase(73, { budget: { steps: 1 } }))).toEqual([]);
  });

  it("fails the tiny-budget assertion with the guard swapped for one that admits everything", async () => {
    const c = await runCase(74, { budget: { steps: 1 }, guard: false });
    expect(terminals(c.events).map((e) => e.kind)).toEqual(["ledger.run.completed"]);
    expect(tinyBudgetIssues(c).length).toBeGreaterThan(0);
  });

  it("builds every fixture kernel through createKernelFromAssembly: the new tooling files make no direct createKernel call (AC6)", () => {
    const call = new RegExp(`\\bcreateKernel${"\\("}`, "u");
    const files = [
      "tooling/test/coding-run.mjs",
      "tooling/test/kernel-acceptance.test.mjs",
      "tooling/test/tools-acceptance.test.mjs",
      "tooling/test/vector-index.test.mjs",
      "tooling/test/linux-record.test.mjs",
      "tooling/scan/vector-index.mjs",
    ];
    const hits = files.filter((f) => call.test(readFileSync(join(REPO_ROOT, f), "utf8")));
    expect(hits).toEqual([]);
    const binder = readFileSync(join(REPO_ROOT, "tooling/test/kernel-run.mjs"), "utf8");
    expect(binder).toMatch(
      /build: \(definition, deps\) =>\n\s+kernel\.createKernelFromAssembly\(/u,
    );
  });
});
