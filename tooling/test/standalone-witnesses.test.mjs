// T98a (REQ-KRN-223; ADR-385): the standalone witnesses. Each witness under `examples/witnesses/` is
// compiled under R9's options and run once through `runInChild`, in an environment its case builds
// (L7 §6.1's allowlist, never Node's own) and under the no-network trap, and its child reports what it
// loaded, what it returned and, for S-HR1, the store it left. The loaded modules are matched against
// S2's rule over the witness's adopted parts (ADR-101, ADR-247), and a positive control that loads the
// kernel reads `kernel-module-loaded`. AC3 binds the S-HR1 that T98's job list names to the witness
// AC1 runs. A built entry a case needs is checked first, and a missing one fails by name.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { REPO_ROOT, SCOPE } from "../lib/common.mjs";
import { entryPoints, entryUrls, runInChild } from "../graph/example-run.mjs";
import { gateInputs } from "../graph/gate.mjs";
import { unscope } from "../graph/graph.mjs";
import { forbiddenModules, partsOf } from "../kits/standalone.mjs";

/** The witnesses by id, and the parts each adopts (REQ-KRN-223; K7:1039). */
const WITNESSES = {
  "S-HR1": "examples/witnesses/s-hr1.ts",
  "S-HR2": "examples/witnesses/s-hr2.ts",
};
const PARTS = { "S-HR1": ["ledger", "sandbox", "evals"], "S-HR2": ["budget", "authority"] };
/** R9's compile (`tooling/graph/example-run.mjs`): strict, NodeNext, no ambient Node types. */
const OPTIONS = {
  strict: true,
  noEmit: true,
  target: ts.ScriptTarget.ES2024,
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  exactOptionalPropertyTypes: true,
  noUncheckedIndexedAccess: true,
  verbatimModuleSyntax: true,
  skipLibCheck: true,
  types: [],
};
const ENTRIES = entryPoints(REPO_ROOT);
/** Each built entry a case loads: the witnesses' parts and the control's kernel in the children, `model`'s `checkExchange`, `contracts`' modes and `testkit`'s job list here. */
const NEEDED = [
  ...Object.keys(ENTRIES).filter((s) => s.startsWith(`${SCOPE}/contracts`)),
  ...["ledger", "ledger/sqlite", "sandbox", "evals", "budget", "authority", "kernel"],
  ...["model", "testkit"],
].map((s) => (s.startsWith(SCOPE) ? s : `${SCOPE}/${s}`));
const TRAP = pathToFileURL(join(REPO_ROOT, "tooling/test/fixtures/deny-network.mjs")).href;
const EXCHANGES = JSON.parse(
  readFileSync(join(REPO_ROOT, "tooling/test/fixtures/witnesses/s-hr1.exchanges.json"), "utf8"),
);
const EPOCH = Date.parse("2026-12-01T00:00:00.000Z");
const INPUTS = gateInputs(REPO_ROOT);
const ROOTS = [];
/** A case's own root under the system temp directory, resolved (`/private/var` on macOS), with its HOME and TMPDIR. */
function caseRoot() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "heniochos-witness-")));
  ROOTS.push(root);
  mkdirSync(join(root, "home"));
  mkdirSync(join(root, "tmp"));
  return root;
}
/** L7 §6.1's allowlist, built by hand (ADR-384 decision 6's form): never Node's own environment. */
const childEnv = (root) => ({
  PATH: "/usr/bin:/bin",
  HOME: join(root, "home"),
  TMPDIR: join(root, "tmp"),
  LANG: "C",
  LC_ALL: "C",
});

/** The child's body: the trap, then the witness's run with its seams, reported on every path with the trap's attempts. */
const body = (input, run) => `
const input = ${JSON.stringify(input)};
let report;
try {
  await import(${JSON.stringify(TRAP)});
  if (input.control) await import("@heniochos/kernel");
  const os = await import("node:os");
  let tick = 0;
  const clock = { now: () => input.epoch + (tick += 1) };
  const mod = await import(MAIN);
  ${run}
  report = { status: "ran", id: mod.id, home: os.homedir() === input.home, options: process.execArgv.filter((a, i, all) => all[i - 1] !== "-e"), ...out };
} catch (e) {
  report = { status: "threw", error: String(e?.message ?? e).slice(0, 400) };
}
say({ ...report, attempts: [...(globalThis.__network ?? [])] });
`;
/** S-HR1's run: the runner's replay of the synthetic exchange, then the store it left, read back here. */
const S_HR1_RUN = `
const replayed = [];
const fetch = async (url, init) => {
  const x = input.exchanges[replayed.length];
  const u = new URL(url);
  replayed.push({ origin: u.origin, path: u.pathname, method: init.method });
  if (!x || init.method !== x.request.method || u.pathname !== x.request.path) throw new TypeError("no matching exchange");
  return new Response(x.response.chunks.join(""), { status: x.response.status, headers: x.response.headers });
};
const result = await mod.run({ fetch, directory: input.directory, clock });
const { openSqliteStore } = await import("@heniochos/ledger/sqlite");
const { createLedger } = await import("@heniochos/ledger");
const store = openSqliteStore({ scope: result.run.scope, path: input.directory + "/ledger.sqlite" });
const reader = createLedger({ extensions: mod.APP_KINDS }, { store }).reader;
const runs = [];
for (const s of await reader.streams()) {
  if (s.kind !== "run") continue;
  const events = [];
  for await (const e of reader.events(s.ref)) events.push({ seq: e.seq, hash: e.hash, kind: e.kind, producer: e.producer, evidence: e.evidence, payload: e.payload });
  runs.push({ run: s.ref, events });
}
store.close();
const out = { result, replayed, runs };
`;

/** Compiles `file` under R9's options and runs it in a child with `input`; the report, or the crash's cause. */
function runWitness(file, input, run) {
  const main = join(REPO_ROOT, file);
  const program = ts.createProgram([main], {
    ...OPTIONS,
    paths: Object.fromEntries(Object.entries(ENTRIES).map(([s, e]) => [s, [e.types]])),
  });
  const diagnostics = ts
    .getPreEmitDiagnostics(program)
    .map((d) => ts.flattenDiagnosticMessageText(d.messageText, " "));
  if (diagnostics.length) {
    return { status: "compile-failed", diagnostics };
  }
  const root = caseRoot();
  const directory = join(root, "store");
  mkdirSync(directory);
  let cause = null;
  const report = runInChild({
    program,
    main,
    urls: entryUrls(ENTRIES),
    body: body({ ...input, directory, home: join(root, "home"), epoch: EPOCH }, run),
    env: childEnv(root),
    onCrash: (c) => {
      cause = c;
    },
  });
  return { ...(report ?? { status: "crashed", cause }), directory };
}

/** S2's codes over what a child loaded (`tooling/kits/standalone.mjs`' probe), for `parts`' members. */
function loadCodes(loaded, parts) {
  const all = partsOf(INPUTS);
  const forbidden = forbiddenModules(
    INPUTS,
    parts.flatMap((p) => all.get(p) ?? []),
  );
  const hits = new Set();
  for (const u of loaded) {
    for (const f of forbidden) {
      if (u.startsWith(f.prefix)) {
        hits.add(f.code);
      }
    }
    if (/^node:(async_hooks|diagnostics_channel)$/.test(u)) {
      hits.add("ambient-context-loaded");
    }
  }
  return [...hits].sort();
}
/** The first-party packages a child loaded, by name. */
const firstParty = (loaded) =>
  INPUTS.members
    .filter(
      (m) =>
        m.name?.startsWith(`${SCOPE}/`) &&
        loaded.some((u) => u.startsWith(`${pathToFileURL(m.dir).href}/`)),
    )
    .map((m) => unscope(m.name))
    .sort();

let testkit;
let modes;
let checked;
beforeAll(async () => {
  const missing = NEEDED.filter((s) => !ENTRIES[s] || !existsSync(ENTRIES[s].js));
  if (missing.length) {
    throw new Error(`built entries missing (build them first): ${missing.join(", ")}`);
  }
  testkit = await import(pathToFileURL(ENTRIES[`${SCOPE}/testkit`].js).href);
  modes = (await import(pathToFileURL(ENTRIES[`${SCOPE}/contracts/authority`].js).href))
    .WEAKER_MODES;
  const { checkExchange } = await import(pathToFileURL(ENTRIES[`${SCOPE}/model`].js).href);
  checked = EXCHANGES.map((x) => checkExchange(x)?.code ?? "passed");
});
afterAll(() => {
  for (const root of ROOTS) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe("S-HR1: ledger, sandbox and evals adopted alone over a synthetic exchange (AC1, AC3)", () => {
  let named;
  let file;
  let r;
  beforeAll(() => {
    named = testkit.ROUND_ONE_JOBS.witnesses.standalone;
    file = WITNESSES[named];
    if (checked.some((c) => c !== "passed")) {
      throw new Error(`the exchange is refused before the child gets it: ${checked.join(", ")}`);
    }
    r = runWitness(file, { exchanges: EXCHANGES }, S_HR1_RUN);
  });
  const events = (run) => r.runs.find((x) => isDeepStrictEqual(x.run, run))?.events ?? [];
  const facts = () =>
    events(r.result.run)
      .filter((e) => e.kind === "_app.sandbox.recorded")
      .map((e) => ({ seq: e.seq, ...e.payload }));

  it("runs over the synthetic exchange checkExchange passes, in the environment its case builds, with no network attempt", () => {
    expect(checked).toEqual(["passed", "passed"]);
    expect(r).toMatchObject({ status: "ran", home: true, attempts: [] });
    // Its options are runInChild's own, with nothing from the parent's `execArgv`.
    expect(r.options).toEqual(["--input-type=module", "-e"]);
    expect(r.replayed).toEqual(
      [1, 2].map(() => ({ origin: "https://provider.test", path: "/v1/messages", method: "POST" })),
    );
    expect(r.result.answer).toBe("The command printed hello.");
  });
  it("binds the S-HR1 that T98's job list names to the witness this child ran (AC3)", () => {
    expect(named).toBe("S-HR1");
    expect(file).toBe("examples/witnesses/s-hr1.ts");
    expect([r.id, r.result.id]).toEqual(["S-HR1", "S-HR1"]);
  });
  it("loads exactly contracts, ledger, sandbox and evals: no kernel, composer, composition or ambient context", () => {
    expect(loadCodes(r.loaded, PARTS["S-HR1"])).toEqual([]);
    expect(firstParty(r.loaded)).toEqual(["contracts", "evals", "ledger", "sandbox"]);
  });
  it("refuses exactly the twelve weakening requests presence_verifier_not_admitted, each fact durable before its answer and the admission", () => {
    const refused = facts().filter((f) => f.kind === "weakening-refused");
    const want = [
      ...modes.flatMap((mode) => [
        [mode, false],
        [mode, true],
      ]),
      ["network-direct", false],
      ["network-direct", false],
    ];
    expect(r.result.requests).toHaveLength(12);
    expect(refused.map((f) => [f.mode, f.acknowledged])).toEqual(want);
    expect(
      new Set([...refused.map((f) => f.refusal.code), ...r.result.requests.map((q) => q.code)]),
    ).toEqual(new Set(["presence_verifier_not_admitted"]));
    refused.forEach((f, i) => {
      expect(f.seq).toBeLessThanOrEqual(r.result.requests[i].head);
      expect(f.seq).toBeGreaterThan(r.result.requests[i - 1]?.head ?? 0);
    });
    const admission = facts().find((f) => f.kind === "admission");
    expect(Math.max(...refused.map((f) => f.seq))).toBeLessThan(admission.seq);
  });
  it("holds one admission, with no net, no extensions and workspace-only write roots, and runs the command under it", () => {
    const admissions = facts().filter((f) => f.kind === "admission");
    expect(admissions).toHaveLength(1);
    const { profile } = admissions[0].admission;
    expect([Object.hasOwn(profile, "net"), Object.hasOwn(profile, "extensions")]).toEqual([
      false,
      false,
    ]);
    expect(profile.fs.write.allow).toEqual([
      { match: "subtree", path: `${r.directory}/workspace` },
    ]);
    const reference = facts().find((f) => f.kind === "reference");
    expect(reference.reference.placement).toBe(admissions[0].admission.placement);
    const tool = events(r.result.run).filter((e) => e.kind === "_app.tool.completed");
    expect(tool.map((e) => [e.payload.exit, e.payload.stdout])).toEqual([[0, "hello\n"]]);
    expect(tool[0].seq).toBeGreaterThan(reference.seq);
  });
  it("records authority absent first, and every _app event read back carries its mediation value", () => {
    const run = events(r.result.run);
    const app = run.filter((e) => e.kind.startsWith("_app."));
    expect(app[0]).toMatchObject({
      kind: "_app.authority.declared",
      payload: { authority: "absent" },
    });
    expect(run.slice(0, run.indexOf(app[0])).every((e) => e.kind.startsWith("ledger.run."))).toBe(
      true,
    );
    expect(app.every((e) => e.evidence?.origin === "reported" && e.producer?.part === "_app")).toBe(
      true,
    );
  });
  it("records exactly one evals.score.recorded in the store, its target the witness run's terminal event", () => {
    const scores = r.runs.flatMap((x) => x.events).filter((e) => e.kind === "evals.score.recorded");
    expect(scores).toHaveLength(1);
    const run = events(r.result.run);
    const last = run.at(-1);
    expect(last.kind).toBe("_app.run.ended");
    expect(scores[0].payload.target).toEqual({ run: r.result.run, seq: last.seq, hash: last.hash });
    expect(scores[0].producer).toEqual({ part: "evals" });
    expect(events(r.result.scoring)).toContain(scores[0]);
  });
});

describe("the module-load check's positive control (AC1)", () => {
  it("reads kernel-module-loaded when the same run loads @heniochos/kernel in the child", () => {
    const r = runWitness(WITNESSES["S-HR1"], { exchanges: EXCHANGES, control: true }, S_HR1_RUN);
    expect(r.status).toBe("ran");
    expect(loadCodes(r.loaded, PARTS["S-HR1"])).toContain("kernel-module-loaded");
  });
});

describe("S-HR2: budget and authority adopted alone, with fixtures (AC2)", () => {
  let r;
  beforeAll(() => {
    r = runWitness(WITNESSES["S-HR2"], {}, "const out = { result: await mod.run({ clock }) };");
  });

  it("loads exactly contracts, budget and authority, in the environment its case builds, with no network attempt", () => {
    expect(r).toMatchObject({ status: "ran", id: "S-HR2", home: true, attempts: [] });
    expect(loadCodes(r.loaded, PARTS["S-HR2"])).toEqual([]);
    expect(firstParty(r.loaded)).toEqual(["authority", "budget", "contracts"]);
  });
  it("denies the undecided tool with a typed reason, with no approval channel bound, and never runs it", () => {
    expect(r.result.tools).toEqual([
      { tool: "read", verdict: "permit" },
      { tool: "write", verdict: "deny", reason: "default_deny" },
      { tool: "read", verdict: "permit" },
    ]);
    expect(r.result.ran).toEqual(["1:read", "3:read"]);
  });
  it("ends the run budget_exhausted at the ceiling, with no model call after the stop and each call's reservation recorded", () => {
    expect(r.result.exit).toMatchObject({
      kind: "budget_exhausted",
      dimension: "model_calls",
      limit: 3,
    });
    expect(r.result.calls).toEqual(["call-1", "call-2", "call-3"]);
    const steps = ["reserve", "account", "release"].map((s) => `budget.account.reconciled ${s}`);
    expect(r.result.journal).toEqual([
      "budget.account.opened",
      ...r.result.calls.flatMap(() => steps),
    ]);
    expect(r.result.recorded.filter((k) => k === "budget.usage.consumed")).toHaveLength(3);
  });
});
