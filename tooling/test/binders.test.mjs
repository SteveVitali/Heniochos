// T90 D1 (REQ-DX-146; SD-145; ADR-287), over the built packages: one `Assembly`, built by compose from
// one bound plan, is consumed through the exported pure binders by the kernel (`createKernelFromAssembly`
// over the plan's `PlanBinding`, with the completion gate's composition: verify's real gate over the
// validator the assembly binds, the run's ledger reader as `history`, `{ part: "effects" }` among the
// run's producers and the run's writer handed over), by a hand-rolled loop (testkit's bare loop) and by
// an experiment cell (a participant factory injected into a cell). A static check holds each binder
// free of side effects, and `Assembly` declared in `contracts` alone.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import * as kr from "./kernel-run.mjs";

const load = (p) => import(join(REPO_ROOT, `packages/${p}/dist/index.js`));
const [compose, tools, context, model, verify, instructions] = await Promise.all(
  ["compose", "tools", "context", "model", "verify", "instructions"].map(load),
);
const { SLOT_KEYS } = await import(join(REPO_ROOT, "packages/contracts/dist/compose/index.js"));
const { H, SCOPE, testkit } = kr;
const { createKernelFromAssembly } = kr.kernel;

const declare = (kind, slot) => ({
  kind,
  version: "0.1.0",
  fills: [slot],
  knobs: [],
  needs: [],
  emits: [],
  placement: "in-process",
});
const STRATEGY = { id: "@heniochos/kernel-run#finish", version: "1.0.0", knobs: {} };
const writers = new Map();
/** The validator the plan binds: it commits one effect intent through the run's writer, as the run's effect gate would, then passes. */
const validator = {
  binding: kr.BINDING,
  async validate(requirement, target) {
    const at = writers.get(target.run.run);
    await at.append([
      {
        kind: "effects.effect.intended",
        schema: { id: "heniochos/effect-intended@1", digest: H("0") },
        scope: { effect: 1 },
        payload: {
          correlationId: "e1",
          tool: { id: "verify.test-command", version: "0.1.0" },
          args: { ...SCOPE_CONTENT, digest: `hmac-sha256:${"e".repeat(64)}` },
          delivery: { class: "irreversible" },
          timeoutMs: 30_000,
        },
      },
    ]);
    const record = verify.shareRecord(kr.DECLARATION, verify.judged(target), {
      kind: "scored",
      value: { kind: "assertion", value: true },
    }).value;
    const verdict = verify.verdictOf(requirement, kr.DECLARATION, { record });
    return { verdict, handling: verify.handlingOf(verdict, kr.BINDING), record };
  },
};
const SCOPE_CONTENT = {
  origin: SCOPE,
  erasureScope: "conv-1",
  epoch: 1,
  digestDomain: "keyed-content@1",
  byteLength: 8,
};
const staged = [];
/** One filler per slot the parts' binders read, the strategy kernel-run's own. */
const FILLERS = [
  [declare(STRATEGY.id, SLOT_KEYS.controlStrategy), kr.strategy()],
  [
    declare("@heniochos/binder-test#assemble", SLOT_KEYS.contextAssemble),
    async () => ({ ok: false }),
  ],
  [
    declare("@heniochos/binder-test#notice", SLOT_KEYS.contextNotice),
    { id: "notice", render: () => null },
  ],
  [
    declare("@heniochos/binder-test#output", SLOT_KEYS.toolsOutput),
    async (text) => ({ text, spill: [] }),
  ],
  [
    declare("@heniochos/binder-test#provider", SLOT_KEYS.toolsProvider),
    { provider: "p", tools: [] },
  ],
  [declare("@heniochos/binder-test#args", SLOT_KEYS.toolsArgs), (call) => call],
  // A strategy-form chain: the compaction slot's filler is a strategy object (ADR-300).
  [
    declare("@heniochos/binder-test#compact", SLOT_KEYS.contextCompact),
    { id: "compact", instance: "binder-compact", plan: () => null },
  ],
  [
    declare("@heniochos/binder-test#request", SLOT_KEYS.modelRequest),
    (q) => (staged.push(q.call), q),
  ],
  [declare(kr.BINDING.component.kind, SLOT_KEYS.verifyValidator), validator],
  [
    declare("@heniochos/binder-test#source", SLOT_KEYS.instructionsSource),
    { digest: H("b"), sources: [] },
  ],
];
const BINDINGS = {
  model: {
    ref: { endpoint: "fixture-endpoint", model: "fixture-model" },
    adapter: { kind: "@heniochos/model#fixtureAdapter", version: "0.1.0", implDigest: H("3") },
  },
  authority: { policyDigest: H("4"), vocabulary: "heniochos/capability@2" },
  sandbox: { backend: "local", configDigest: H("5") },
  effects: { policyDigest: H("7") },
  secrets: [],
};

/** One bound plan, assembled once: `{ binding, assembly, ids }` (ids by slot). */
async function assembled() {
  const budget = await load("budget");
  const resolved = compose.toPlan({
    components: FILLERS.map(([declaration]) => ({ declaration, implDigest: H("1") })),
    bindings: {
      ...BINDINGS,
      envelope: budget.resolveExecutionEnvelope("default@1", {
        budget: { cost_usd: "not-enforced" },
      }),
    },
  });
  expect(resolved.ok ? "ok" : JSON.stringify(resolved.error)).toBe("ok");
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
  const run = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a00" };
  const bound = await compose.createPlanBinder({}, { plans }).bind(run, resolved.value);
  expect(bound.ok).toBe(true);
  const a = await compose.assemble(bound.value, {
    components: FILLERS.map(([declaration, value]) => ({
      declaration,
      create: () => ({ value, dispose: () => undefined }),
    })),
    seams: {},
  });
  expect(a.ok ? "ok" : JSON.stringify(a.error)).toBe("ok");
  const ids = Object.fromEntries(bound.value.plan.instances.map((i) => [i.slot, i.id]));
  return { binding: bound.value.binding, assembly: a.value, ids };
}

/** The kernel from the assembly, with the completion gate's composition (D-T87a-6, D-T89-5): what T94 binds on its composed run. */
const kernelFrom = (w, binding, assembly) => (definition, deps) =>
  createKernelFromAssembly(binding, assembly, {
    ...deps,
    definition: { ...definition, strategy: STRATEGY },
    producers: [{ part: "effects" }],
    opened: (writer) => writers.set(writer.run.run, writer),
    completion: (run, seams) =>
      verify.createCompletionGate(
        { task: kr.TASK },
        {
          run,
          validator: verify.validatorsFromAssembly(assembly)[0],
          snapshot: async () => H("1"),
          head: seams.head,
          history: w.ledger.reader,
          clock: testkit.steppedClock(0, 1),
        },
      ),
  });
/** An experiment cell (fixture only, P4's shape): an assembly and an injected participant factory, one trial, and its plan identity with the typed outcome. */
async function cell(assembly, participant) {
  const w = kr.world({
    producers: (p) => p,
    build: (d, deps) => participant(assembly, w)(d, deps),
  });
  const trial = await w.run(91, {}, STRATEGY);
  return { planDigest: assembly.planDigest, exit: trial.exit, events: await w.events(trial.run) };
}

describe("one Assembly through the exported binders (T90 AC1; REQ-DX-146)", () => {
  it("builds the kernel, a hand-rolled loop and an experiment cell from the same assembly value", async () => {
    const { binding, assembly, ids } = await assembled();
    expect(assembly.planDigest).toBe(binding.planDigest);

    // The kernel: `createKernelFromAssembly` over the binding; the gate is verify's, its validator the assembly's.
    const w = kr.world({
      producers: (p) => p,
      build: (d, deps) => kernelFrom(w, binding, assembly)(d, deps),
    });
    const k = await w.run(90, {}, STRATEGY);
    expect(k.exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed", verification: { required: true, status: "passed" } },
    });
    const events = await w.events(k.run);
    const intent = events.find((e) => e.kind === "effects.effect.intended");
    expect(intent?.producer.part).toBe("effects");
    expect(writers.get(k.run.run)?.run).toEqual(k.run);
    expect(events.some((e) => e.kind === "verify.task.verdict")).toBe(true);
    expect(assembly.calls(ids[SLOT_KEYS.controlStrategy])).toBeGreaterThan(0);
    expect(assembly.calls(ids[SLOT_KEYS.verifyValidator])).toBe(1);

    // The hand-rolled loop: testkit's bare loop, its model through `withRequestChain` and its calls through the tools binder.
    const t = tools.toolsFromAssembly(assembly);
    expect(t.ok && t.value.registry.tools).toEqual([]);
    const f = testkit.createLoopFixture();
    const loop = testkit.createBareLoop(f.config, {
      ...f.seams,
      ...f.deps,
      model: model.withRequestChain(f.seams.model, assembly),
      attach: { beforeTool: (call) => t.value.args(call) },
    });
    expect((await loop.run(f.task, { maxSteps: 4 })).outcome).toBe("completed");
    expect(staged.length).toBeGreaterThan(0);
    expect(assembly.calls(ids[SLOT_KEYS.modelRequest])).toBe(staged.length);
    const c = context.contextFromAssembly(assembly);
    expect([typeof c.assemble, c.notices.map((n) => n.id), c.compaction.map((s) => s.id)]).toEqual([
      "function",
      ["notice"],
      ["compact"],
    ]);
    expect(instructions.instructionsFromAssembly(assembly).map((s) => s.digest)).toEqual([H("b")]);

    // The experiment cell: the same assembly and a participant factory injected into it.
    const trial = await cell(assembly, (a, at) => kernelFrom(at, binding, a));
    expect(trial.planDigest).toBe(binding.planDigest);
    expect(trial.exit).toMatchObject({ outcome: { kind: "completed" } });
    const plan = trial.events.find((e) => e.kind === "compose.plan.bound");
    expect(plan?.payload.binding.planDigest).toBe(binding.planDigest);
    expect(assembly.calls(ids[SLOT_KEYS.verifyValidator])).toBe(2);
    await assembly.stop();
  });
});

const BINDERS = [
  ["packages/kernel/src/assembly.ts", "createKernelFromAssembly"],
  ["packages/tools/src/assembly.ts", "toolsFromAssembly"],
  ["packages/context/src/assembly.ts", "contextFromAssembly"],
  ["packages/model/src/assembly.ts", "withRequestChain"],
  ["packages/verify/src/assembly.ts", "validatorsFromAssembly"],
  ["packages/instructions/src/assembly.ts", "instructionsFromAssembly"],
];
const AMBIENT = new Set([
  "process",
  "globalThis",
  "Date",
  "Math",
  "performance",
  "fetch",
  "setTimeout",
  "setInterval",
  "setImmediate",
  "queueMicrotask",
  "console",
  "crypto",
  "require",
]);
const isFunction = (n) =>
  ts.isFunctionDeclaration(n) ||
  ts.isFunctionExpression(n) ||
  ts.isArrowFunction(n) ||
  ts.isMethodDeclaration(n) ||
  ts.isGetAccessor(n);
/**
 * A binder module's side-effect issues (AC1): an import other than `contracts` or a module of its own
 * package, a top-level statement that runs code, an ambient global, a dynamic import, a construction
 * other than a thrown error's, the binder awaiting anything itself, or the binder stopping its assembly.
 */
export function binderIssues(text, name) {
  const sf = ts.createSourceFile("binder.ts", text, ts.ScriptTarget.Latest, true);
  const issues = [];
  const runs = (e) =>
    e !== undefined &&
    !ts.isArrowFunction(e) &&
    !ts.isFunctionExpression(e) &&
    !ts.isLiteralExpression(e);
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st)) {
      const spec = st.moduleSpecifier.text;
      if (!spec.startsWith("./") && !/^@heniochos\/contracts(\/|$)/u.test(spec)) {
        issues.push(`import ${spec}`);
      }
    } else if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        if (runs(d.initializer)) {
          issues.push(`top-level ${d.name.getText(sf)}`);
        }
      }
    } else if (
      !ts.isInterfaceDeclaration(st) &&
      !ts.isTypeAliasDeclaration(st) &&
      !ts.isFunctionDeclaration(st) &&
      !ts.isExportDeclaration(st)
    ) {
      issues.push(`top-level ${ts.SyntaxKind[st.kind]}`);
    }
  }
  const binder = sf.statements.find((s) => ts.isFunctionDeclaration(s) && s.name?.text === name);
  if (!binder) {
    issues.push(`binder ${name} missing`);
  }
  const param = binder?.parameters
    .find((p) => p.type?.getText(sf) === "Assembly")
    ?.name.getText(sf);
  if (binder && !param) {
    issues.push("no Assembly parameter");
  }
  const visit = (node, depth) => {
    if (
      ts.isIdentifier(node) &&
      AMBIENT.has(node.text) &&
      !ts.isPropertyAccessExpression(node.parent)
    ) {
      issues.push(`ambient ${node.text}`);
    }
    if (ts.isPropertyAccessExpression(node) && AMBIENT.has(node.expression.getText(sf))) {
      issues.push(`ambient ${node.expression.getText(sf)}`);
    }
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      issues.push("dynamic import");
    }
    if (ts.isNewExpression(node) && !/Error$/u.test(node.expression.getText(sf))) {
      issues.push(`new ${node.expression.getText(sf)}`);
    }
    if (node === binder) {
      depth = 0;
    } else if (depth >= 0 && isFunction(node)) {
      depth += 1;
    }
    if (depth === 0 && ts.isAwaitExpression(node)) {
      issues.push("binder awaits");
    }
    if (
      depth >= 0 &&
      ts.isPropertyAccessExpression(node) &&
      node.expression.getText(sf) === param &&
      !["slot", "chain", "planDigest"].includes(node.name.text)
    ) {
      issues.push(`assembly.${node.name.text}`);
    }
    ts.forEachChild(node, (c) => visit(c, depth));
  };
  visit(sf, -1);
  return issues;
}
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : /\.ts$/u.test(e.name) ? [join(dir, e.name)] : [],
  );

describe("the binders' static check (T90 AC1)", () => {
  it("finds every binder free of side effects, and fails each seeded one", () => {
    for (const [file, name] of BINDERS) {
      expect(binderIssues(readFileSync(join(REPO_ROOT, file), "utf8"), name), file).toEqual([]);
    }
    const text = readFileSync(join(REPO_ROOT, BINDERS[1][0]), "utf8");
    const body = "const sources = assembly.slot";
    const seeded = [
      ['import { readFileSync } from "node:fs";\n', "import node:fs"],
      ["export const loaded = Date.now();\n", "top-level loaded"],
      ["", "ambient Date", (t) => t.replace(body, `Date.now();\n  ${body}`)],
      ["", "binder awaits", (t) => t.replace(body, `void (await Promise.resolve());\n  ${body}`)],
      ["", "assembly.stop", (t) => t.replace(body, `void assembly.stop();\n  ${body}`)],
      ["", "dynamic import", (t) => t.replace(body, `void import("./spill.js");\n  ${body}`)],
    ];
    for (const [prefix, issue, edit = (t) => t] of seeded) {
      const mutant = prefix + edit(text);
      expect(mutant, issue).not.toBe(text);
      expect(binderIssues(mutant, BINDERS[1][1]), issue).toContain(issue);
    }
  });

  it("finds the Assembly type declared in contracts alone", () => {
    const declared = walk(join(REPO_ROOT, "packages"))
      .filter((f) => f.includes("/src/") && !f.includes("/node_modules/"))
      .filter((f) => {
        const sf = ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest);
        return sf.statements.some(
          (s) =>
            (ts.isInterfaceDeclaration(s) ||
              ts.isTypeAliasDeclaration(s) ||
              ts.isClassDeclaration(s)) &&
            s.name?.text === "Assembly",
        );
      })
      .map((f) => f.slice(REPO_ROOT.length + 1));
    expect(declared).toEqual(["packages/contracts/src/compose/seams.ts"]);
  });
});
