// T89's crash fixture world (AC2; INJ-02t's branch at fixture layer), over the built packages: a run's
// record kept as one JSON line per committed fact in a file of the test's own temporary directory, so
// it outlives a process killed mid-command; a stand-in of T37's effect gate committing an effect's
// intent and marker before its command runs, as CG-1 and CG-2 do, and its settle after; and verify's
// real test-command validator and completion gate reading that record back. The crash child and the
// resuming test share it. Synthetic values only.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "../lib/common.mjs";

const load = (p) => import(join(REPO_ROOT, `packages/${p}/dist/index.js`));
export const contracts = await load("contracts");
export const testkit = await load("testkit");
export const verify = await load("verify");

export const H = (c) => `sha256:${c.repeat(64)}`;
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t89", storeEpoch: 0 };
export const RUN = { scope: SCOPE, run: "run-t89-crash" };
const content = (n) => ({
  digest: `hmac-sha256:${n.toString(16).padStart(64, "0")}`,
  origin: SCOPE,
  erasureScope: "es-1",
  epoch: 1,
  digestDomain: "keyed-content@1",
  byteLength: 8,
});
const ref = (c) => ({ schema: { id: "heniochos/case@1", digest: H("c") }, digest: H(c) });
const VALIDATOR = {
  declaration: {
    scorer: { id: verify.TEST_COMMAND_KIND, version: "0.1.0" },
    scale: { kind: "binary" },
    direction: "higher",
    gating: true,
    threshold: true,
  },
  onNotScorable: "retry",
};
export const CONFIG = {
  instance: "tests-pass",
  version: "0.1.0",
  implDigest: H("9"),
  argv: ["/opt/fixture/bin/run-tests", "--all"],
  cwd: "/workspace",
  timeoutMs: 30_000,
  receipt: { executed: "executed", failed: "failed" },
  minExecuted: 1,
  validator: VALIDATOR,
  onFail: "retry",
};
/** A task contract whose one required predicate's exact oracle is `CONFIG`. */
export const TASK = {
  id: "task-t89",
  revision: 0,
  instruction: content(1),
  authoredBy: { kind: "principal", principal: "principal-operator" },
  scope: { workspace: ref("b"), exclusions: [] },
  requirements: [
    {
      id: "tests",
      statement: content(2),
      predicate: { kind: "assertion-group", definition: ref("f") },
      oracle: {
        component: { kind: verify.TEST_COMMAND_KIND, version: "0.1.0", implDigest: H("9") },
        configDigest: contracts.digest(CONFIG).value,
        instance: "tests-pass",
      },
      evidence: [ref("e")],
      trigger: "pre-finish",
      coverage: {
        domain: content(3),
        exclusions: [],
        adequacy: "bounded-fixture",
        acceptedLimitations: [content(4)],
      },
      freshness: { workspace: "exact-generation" },
      onFail: "retry",
      onNotScorable: "retry",
    },
  ],
  acceptance: { required: ["tests"], mode: "all", class: "verified" },
  binding: { stopOn: ["tests-pass"], aggregation: ref("a") },
  maxRounds: 3,
};
export const CANDIDATE = { run: RUN, reason: "submitted", result: content(50), head: 7 };

/** The run's record in `path`: each fact one line, appended at once, read back as the ledger reader would serve it. */
export function fileRecord(path) {
  const read = () =>
    existsSync(path)
      ? readFileSync(path, "utf8")
          .split("\n")
          .filter(Boolean)
          .map((l, i) => ({ ...JSON.parse(l), seq: i + 1 }))
      : [];
  return {
    read,
    append(effect, kind, payload) {
      const fact = { kind, at: "1970-01-01T00:00:00.000Z", scope: { effect }, payload };
      appendFileSync(path, `${JSON.stringify(fact)}\n`);
    },
    commit(drafts) {
      for (const d of drafts) {
        appendFileSync(
          path,
          `${JSON.stringify({ ...d, at: "1970-01-01T00:00:00.000Z", scope: {} })}\n`,
        );
      }
    },
    async *events(_run, options = {}) {
      for (const e of read()) {
        if (!options.kinds || options.kinds.includes(e.kind)) {
          yield e;
        }
      }
    },
    effects: () => Math.max(0, ...read().map((e) => e.scope?.effect ?? 0)),
  };
}

/**
 * The validator's world over `record`: its own decision point; a stand-in effect gate that commits
 * each effect's intent and marker before it runs the command and its settle after; the placement
 * `exec` (an emulated sandbox); and a budget spy. The gate reads the record back as its history.
 */
export function validatorWorld(record, exec) {
  const decide = testkit.createFakeDecisionPoint({ permit: ["exec"] });
  const admits = [];
  let ordinal = record.effects();
  const tool = verify.TEST_COMMAND_TOOL;
  const gate = {
    async run(proposal, context, run) {
      const n = (ordinal += 1);
      record.append(n, "effects.effect.intended", {
        correlationId: `e${n}`,
        tool: proposal.tool,
        delivery: { class: proposal.spec.class },
      });
      const effect = { run: context.run, ordinal: n };
      const decision = await decide.decide(
        { effect, requirements: proposal.requirements },
        context,
      );
      if (decision.verdict !== "permit") {
        return contracts.ok({
          effect,
          state: "settled_denied",
          outcome: { kind: "denied", tool },
          attempts: 0,
        });
      }
      record.append(n, "effects.effect.dispatched", { correlationId: `e${n}.a1`, attempt: 1 });
      const stop = new AbortController();
      const outcome = await run({
        effect: n,
        attempt: 1,
        key: H("7"),
        signal: stop.signal,
        kill: stop.signal,
      });
      record.append(n, "effects.effect.settled", { correlationId: `e${n}`, attempt: 1, outcome });
      return contracts.ok({ effect, state: "settled", outcome, attempts: 1 });
    },
  };
  const context = {
    run: RUN,
    principal: "principal-validator",
    generation: {
      storeEpoch: 0,
      session: 1,
      placement: 1,
      principalPolicy: 1,
      grants: 1,
      writer: 1,
      scopeFreeze: 0,
    },
    policy: ref("4"),
    residency: "unattended",
    approverEligibility: "unattended-deny",
    evaluatedAt: "1970-01-01T00:00:00.000Z",
    budgetAccount: { scope: SCOPE, id: "acct-validation" },
    taintFacts: [],
  };
  let captured = 0;
  const command = verify.createTestCommand(CONFIG, {
    gate,
    context,
    exec,
    fence: { holder: "holder-validator", generation: 1 },
    budget: { admit: async (intent) => (admits.push(intent), { kind: "admit" }) },
    propose: async (intent) => ({
      origin: "kernel",
      tool: { id: intent.tool, version: "0.1.0" },
      args: content(10),
      timeoutMs: intent.timeoutMs,
      requirements: [intent.requirement],
      preview: content(11),
      mediation: {
        origin: "mediated",
        missing: [],
        placement: "workload",
        coverage: [],
        completeness: "complete",
      },
      spec: intent.spec,
    }),
    capture: async () =>
      contracts.ok({ content: content(100 + (captured += 1)), label: content(200 + captured) }),
  });
  const completion = verify.createCompletionGate(
    { task: TASK },
    // The record's commit times and the gate's clock are one fixture time, so no deadline passes.
    {
      run: RUN,
      validator: command,
      snapshot: async () => H("1"),
      history: record,
      clock: { now: () => 0 },
    },
  );
  return { gate: completion, admits };
}

/** An emulated placement: each `exec` call is logged, then answers `answer()` (a promise that never settles hangs it). */
export function placement(answer) {
  const calls = [];
  return {
    calls,
    exec: {
      placement: "placement-validator",
      capabilities: { isolation: "emulated" },
      async exec(command) {
        calls.push(command.argv.join(" "));
        return answer();
      },
    },
  };
}
/** A completed command's result with the suite's receipt. */
export const passing = () => {
  const text = `ran the suite\n${JSON.stringify({ executed: 3, failed: 0 })}\n`;
  const stream = () =>
    new ReadableStream({ start: (c) => (c.enqueue(new TextEncoder().encode(text)), c.close()) });
  return {
    kind: "completed",
    completion: { exit: { kind: "code", code: 0 }, ms: 5 },
    stdout: stream(),
    stderr: new ReadableStream({ start: (c) => c.close() }),
  };
};
