// T26 (SD-046, SD-052; ADR-120, ADR-123): the composition-census gate over a synthetic composition
// (AC7), and `compose.plan.bound` in the ledger's header group before any later event (AC4), on the
// built compose and ledger packages. The census module is tooling/test/fixtures/census/census.ts.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { NOT_RUN_CLASSES } from "../kits/evidence.mjs";
import { CENSUS, callSites, compositionCensusCheck, compositionsOf } from "../kits/census.mjs";
import { CENSUS_CHILD_TIMEOUT_MS } from "../graph/example-run.mjs";
import { gateInputs } from "../graph/gate.mjs";
import { manifest, workspace } from "./graph-fixtures.mjs";
import { COMPOSITION_CENSUS_TIMEOUT_MS } from "./whole-tree.mjs";

const MODULE = readFileSync(join(REPO_ROOT, "tooling/test/fixtures/census/census.ts"), "utf8");
const SRC =
  'import { codingTools } from "@heniochos/tools";\nimport { progress } from "@heniochos/trace";\nimport { wire } from "./wire.js";\nexport const compose = () => wire(codingTools);\nexport { progress };\n';
const WIRE =
  'import { progress } from "@heniochos/trace";\nexport const wire = (t: unknown) => [t, progress];\n';
/**
 * The census fixture with its mode set. The declaration is found exactly once, whatever its layout and
 * whether or not it carries its `: string` annotation, so a mutation never runs vacuously (T65a).
 */
const withMode = (mode) => {
  const declaration = /const MODE(?:\s*:\s*string)?\s*=\s*"pass"\s*;/gu;
  expect(MODULE.match(declaration), "the census fixture declares its mode once").toHaveLength(1);
  return MODULE.replace(declaration, `const MODE: string = ${JSON.stringify(mode)};`);
};
/** A workspace with `contracts` and one composition (`reference-agent`) carrying the census module in `mode`, or none. */
const tree = ({ mode = "pass", census = true, src = SRC } = {}) =>
  workspace({
    contracts: {},
    "reference-agent": {
      manifest: manifest("reference-agent", {
        peerDependencies: undefined,
        devDependencies: undefined,
      }),
      files: {
        "src/index.ts": src,
        "src/wire.ts": WIRE,
        ...(census ? { [CENSUS]: withMode(mode) } : {}),
      },
    },
  });
const check = (root) => compositionCensusCheck.run({ root, workspace: REPO_ROOT });
const codes = (r) => r.findings?.map((f) => `${f.rule} ${f.code}`) ?? [`not-run ${r.notRun}`];

/** The census runs one child process per census, each assembling the composition eleven times: seconds under the parallel suite. */
describe("the composition-census gate (krn-224.composition-census)", { timeout: 60_000 }, () => {
  it(
    "is not-run while no composition has landed, with a classified reason",
    async () => {
      const root = workspace({ contracts: {} });
      expect(compositionsOf(gateInputs(root))).toEqual([]);
      expect(codes(await check(root))).toEqual(["not-run composition-not-landed"]);
      expect(NOT_RUN_CLASSES["composition-not-landed"]).toBe("blocked");
      // The real tree, read as an invariant rather than pinned (BM-TEST-01): never a vacuous pass, but not-run with a classified reason, or every census run clean.
      const real = await check(REPO_ROOT);
      if (real.notRun) {
        expect(NOT_RUN_CLASSES[real.notRun]).toBe("blocked");
      } else {
        expect(real.findings).toEqual([]);
      }
    },
    COMPOSITION_CENSUS_TIMEOUT_MS,
  );

  it("passes a synthetic composition whose census passes, whose every mutant fails and whose entries have production call sites", async () => {
    const r = await check(tree());
    expect(r.findings).toEqual([]);
    expect(r.details["@heniochos/reference-agent"]).toEqual({
      composition: "synthetic",
      passed: true,
      mutants: 8,
      entries: [
        { entry: "codingTools", class: "tool", callSites: 1 },
        { entry: "progress", class: "surface", callSites: 1 },
      ],
    });
  });

  it("fails a composition with no census, a failing census, a surviving mutant, or a registered entry with no call site", async () => {
    expect(codes(await check(tree({ census: false })))).toEqual(["REQ-ARCH-917 census-missing"]);
    // An unpublished composition may land before its census: never run or passed, the gate is not-run (ADR-193).
    const unpublished = workspace({
      contracts: {},
      "reference-agent": {
        manifest: {
          ...manifest("reference-agent", {
            peerDependencies: undefined,
            devDependencies: undefined,
          }),
          private: true,
        },
        files: { "src/index.ts": SRC, "src/wire.ts": WIRE },
      },
    });
    expect(codes(await check(unpublished))).toEqual(["not-run census-not-landed"]);
    expect(NOT_RUN_CLASSES["census-not-landed"]).toBe("blocked");
    expect(codes(await check(tree({ mode: "gap" })))).toEqual(["REQ-KRN-224 census-failed"]);
    expect(codes(await check(tree({ mode: "forged" })))).toEqual(["REQ-ARCH-917 mutant-survived"]);
    expect(
      codes(
        await check(
          tree({
            src: 'import { codingTools } from "@heniochos/tools";\nexport const compose = () => codingTools;\n',
          }),
        ),
      ),
    ).toEqual(["REQ-SCOPE-301 entry-without-call-site"]);
  });

  it("hands each census the built compose module, so a composition with no compose edge imports none of it (T90; ADR-287)", async () => {
    const injected =
      'export const census = { composition: "injected", registered: [], async run(compose: { runCensus?: unknown; checkCensus?: unknown }) {\n  if (typeof compose?.runCensus !== "function" || typeof compose.checkCensus !== "function") { throw new Error("no compose"); }\n  return { passed: true, report: { passed: true, rows: [], seams: [], invariants: [] }, mutants: [{ removed: { seam: "sink" }, failed: true }] };\n} };\n';
    const root = workspace({
      contracts: {},
      "reference-agent": {
        manifest: manifest("reference-agent", {
          peerDependencies: undefined,
          devDependencies: undefined,
        }),
        files: { "src/index.ts": SRC, "src/wire.ts": WIRE, [CENSUS]: injected },
      },
    });
    const r = await check(root);
    expect(r.findings).toEqual([]);
    expect(r.details["@heniochos/reference-agent"]).toMatchObject({
      composition: "injected",
      passed: true,
      mutants: 1,
    });
  });

  it(
    "runs the kernel's census on the real tree: it passes, every missing-binder mutant fails, and every registered entry has a production call site (T90; D-T51-5)",
    async () => {
      const real = await check(REPO_ROOT);
      expect(real.findings).toEqual([]);
      const kernel = real.details["@heniochos/kernel"];
      expect(kernel).toMatchObject({ composition: "kernel", passed: true });
      expect(kernel.mutants).toBeGreaterThan(0);
      expect(kernel.entries.length).toBeGreaterThan(0);
      expect(kernel.entries.every((e) => e.callSites > 0)).toBe(true);
    },
    COMPOSITION_CENSUS_TIMEOUT_MS,
  );

  it(
    "runs every census the real tree carries: each passes, every missing-binder mutant fails, and every registered entry has a production call site (T94k.3; BM-TEST-01)",
    async () => {
      // The complement of the pending list below, derived from the tree, never named (krn-224's conversion).
      const carried = compositionsOf(gateInputs(REPO_ROOT))
        .filter((m) => existsSync(join(m.dir, CENSUS)))
        .map((m) => m.name);
      expect(carried.length).toBeGreaterThan(0);
      const real = await check(REPO_ROOT);
      expect(real.findings).toEqual([]);
      for (const name of carried) {
        const census = real.details[name];
        expect(census, name).toMatchObject({ passed: true });
        expect(census.mutants, name).toBeGreaterThan(0);
        expect(census.entries.length, name).toBeGreaterThan(0);
        expect(
          census.entries.every((e) => e.callSites > 0),
          name,
        ).toBe(true);
      }
    },
    COMPOSITION_CENSUS_TIMEOUT_MS,
  );

  it(
    "lists each unpublished composition with no census as pending on the real tree, never run or passed (D-T51-5's note; T93)",
    async () => {
      const pending = compositionsOf(gateInputs(REPO_ROOT))
        .filter((m) => m.private && !existsSync(join(m.dir, CENSUS)))
        .map((m) => m.name);
      const real = await check(REPO_ROOT);
      expect(real.details?.pending ?? []).toEqual(pending);
      for (const name of pending) {
        expect(real.details?.[name], name).toBeUndefined();
      }
    },
    COMPOSITION_CENSUS_TIMEOUT_MS,
  );

  it("names a crashed census child's cause in the details, and carries none of its output (ADR-268)", async () => {
    const root = workspace({
      contracts: {},
      "reference-agent": {
        manifest: manifest("reference-agent", {
          peerDependencies: undefined,
          devDependencies: undefined,
        }),
        files: {
          "src/index.ts": SRC,
          "src/wire.ts": WIRE,
          [CENSUS]:
            'declare const process: { stdout: { write(s: string): void }; exit(code: number): never };\nprocess.stdout.write("an output line");\nprocess.exit(5);\nexport const census = {};\n',
        },
      },
    });
    const r = await check(root);
    expect(codes(r)).toEqual(["REQ-KRN-224 census-run-crashed"]);
    expect(r.details["@heniochos/reference-agent"]).toMatchObject({
      status: "fail",
      reason: "census-run-crashed",
      cause: { code: null, signal: null, status: 5, cap: CENSUS_CHILD_TIMEOUT_MS },
    });
    expect(JSON.stringify(r)).not.toContain("an output line");
  });

  it("counts a call site only for a value use of an imported export in a file reachable from src/index.ts: never a type-only import, a re-export, a property name or an unreachable file", () => {
    const root = tree({
      src: 'import { codingTools as t } from "@heniochos/tools";\nimport type { progress } from "@heniochos/trace";\nexport const compose = (o: { progress: unknown }) => [t, o.progress, { progress: 1 }];\nexport type P = typeof progress;\nexport { t as codingTools };\n',
    });
    const [m] = compositionsOf(gateInputs(root));
    const sites = callSites(root, m.dir, [
      { entry: "codingTools", module: "@heniochos/tools", export: "codingTools" },
      { entry: "progress", module: "@heniochos/trace", export: "progress" },
    ]);
    expect(sites.map((s) => s.callSites)).toEqual([
      ["packages/reference-agent/src/index.ts:3"],
      [],
    ]);
  });
});

describe("compose.plan.bound in the ledger's header group (AC4; T23's order)", () => {
  it("commits created, then plan.bound with the stored plan's binding, then started; and refuses a later plan.bound", async () => {
    const L = await import(join(REPO_ROOT, "packages/ledger/dist/index.js"));
    const C = await import(join(REPO_ROOT, "packages/compose/dist/index.js"));
    const scope = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 1 };
    const ids = L.runIds(L.uuidv7());
    const run = { scope, run: ids.run() };
    const H = (c) => `sha256:${c.repeat(64)}`;
    const decl = (kind, slot) => ({
      declaration: {
        kind,
        version: "0.1.0",
        fills: [slot],
        knobs: [],
        needs: [],
        emits: [],
        placement: "in-process",
      },
      implDigest: H("1"),
    });
    const envelope = {
      profile: "fixture@1",
      budget: {
        steps: 4,
        model_calls: 8,
        input_tokens: 1,
        output_tokens: 1,
        total_tokens: 2,
        cost_usd: "not-enforced",
        turn_wall_ms: 1,
        run_wall_ms: 1,
        sandbox_ms: 1,
        tool_calls: 1,
        spawns: 0,
        recursion_depth: 1,
        ledger_events: "not-enforced",
      },
      onExhausted: "end",
      guards: {
        maxConsecutiveMalformed: 1,
        maxConsecutiveToolErrors: 1,
        maxIdenticalToolErrors: 1,
        noProgressMs: 1,
        maxParallelCalls: 1,
      },
      timeouts: {
        modelFirstChunkMs: 1,
        modelCallMs: 1,
        toolCallMs: 1,
        stepMs: 1,
        approvalDeadlineMs: 1,
      },
      retry: {
        retryable: [],
        maxAttempts: 1,
        backoff: { initialMs: 1, factor: 1, capMs: 1, jitter: false, honorRetryAfter: false },
      },
      validation: { maxRepairAttempts: 0 },
      steering: { maxQueued: 0, followUpWhenIdle: false },
      streamRecovery: "retry_step",
    };
    const resolved = C.toPlan({
      components: [
        decl("@heniochos/context#a", "context/assemble@1"),
        decl("@heniochos/tools#o", "tools/output@1"),
      ],
      bindings: {
        model: {
          ref: { endpoint: "e", model: "m" },
          adapter: { kind: "@heniochos/model#a", version: "0.1.0", implDigest: H("2") },
        },
        authority: { policyDigest: H("3"), vocabulary: "heniochos/capability@2" },
        sandbox: { backend: "local", configDigest: H("4") },
        envelope,
        effects: { policyDigest: H("5") },
        secrets: [],
      },
    });
    expect(resolved.ok).toBe(true);
    const texts = new Map();
    const plans = {
      // The plan's structural ref: plain `sha256:` over its canonical text (ADR-402).
      put: async (p) => (
        texts.set(p.planDigest, p.canonical),
        {
          digest: `sha256:${createHash("sha256").update(p.canonical).digest("hex")}`,
          digestDomain: "structural@1",
          byteLength: Buffer.byteLength(p.canonical),
        }
      ),
      get: async (d) => texts.get(d),
    };
    const bound = await C.createPlanBinder({}, { plans }).bind(run, resolved.value);
    const ledger = L.createLedger({}, { store: L.createMemoryStore({ scope }) });
    const header = {
      run: run.run,
      conversation: ids.conversation(),
      principal: "unknown",
      participantClass: "native",
      plan: bound.value.binding,
      start: "started",
    };
    const writer = await ledger.createRun(header, [{ part: "_fixture" }, { part: "compose" }]);
    expect(writer.ok ? "ok" : JSON.stringify(writer.error)).toBe("ok");
    const events = [];
    for await (const e of ledger.reader.events(run)) {
      events.push(e);
    }
    expect(events.map((e) => e.kind)).toEqual([
      "ledger.run.created",
      "compose.plan.bound",
      "ledger.run.started",
    ]);
    expect(events[1].producer.part).toBe("compose");
    expect(events[1].payload).toEqual({ run, binding: bound.value.binding });
    expect(events[1].schema).toEqual(C.COMPOSE_EVENT_SCHEMAS["compose.plan.bound"]);
    expect(await texts.get(events[1].payload.binding.planDigest)).toBeDefined();
    const later = await writer.value.tryAppend([C.planBoundDraft(bound.value)]);
    expect(later.ok ? null : later.error).toMatchObject({
      code: "refused",
      reason: "header_order",
    });
  });
});
