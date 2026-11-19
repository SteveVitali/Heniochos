// T18 AC1 and AC2 (SD-047; REQ-POS-1305): the bare loop stays about 100 lines, imports only
// `contracts`, loads no kernel, `compose` or composition module at run time (a module-load probe),
// and runs a synthetic task end to end over the six fakes into a deterministic transcript (golden).
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { RefusedError, refusal } from "@heniochos/contracts";
import type { Scorer } from "@heniochos/contracts/measurement";
import type { ModelClient, ModelEvent } from "@heniochos/contracts/model";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import {
  type LoopAttachment,
  type LoopFixtureOptions,
  type LoopTool,
  createBareLoop,
  createLoopFixture,
  seededRandom,
  sequentialIds,
  steppedClock,
} from "../src/index.js";

const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));
const SOURCE = readFileSync(`${PACKAGE_DIR}src/loop.ts`, "utf8");
const GOLDEN = `${PACKAGE_DIR}test/fixtures/bare-loop.golden.json`;
/** A child process, a build read or a full run: seconds under the parallel suite. */
const HEAVY = 60_000;

/** One run of the standard fixture (with `options` and `attachment`), and everything it recorded. */
async function transcript(
  options: LoopFixtureOptions = {},
  attachment: LoopAttachment = {},
  maxSteps = 4,
) {
  const f = createLoopFixture(options);
  const result = await createBareLoop(f.config, { ...f.seams, ...f.deps, ...attachment }).run(
    f.task,
    { maxSteps },
  );
  const events = [];
  for await (const e of f.ledger.events(f.config.run)) {
    events.push(e);
  }
  return {
    result,
    events,
    decisions: f.seams.decisions.journal,
    budget: await f.seams.meter.view(f.config.account),
    exposure: await f.seams.meter.exposure(f.config.account),
    requests: f.seams.model.requests.length,
  };
}

describe("the bare loop's size and imports (AC1)", () => {
  it("is about 100 lines of implementation, importing only contracts entry points and no ambient context", () => {
    // Implementation lines: the lines spanned by top-level statements other than imports, interfaces and type aliases.
    const sf = ts.createSourceFile("loop.ts", SOURCE, ts.ScriptTarget.Latest, true);
    const line = (pos: number) => sf.getLineAndCharacterOfPosition(pos).line;
    const code = sf.statements.filter(
      (s) =>
        !ts.isImportDeclaration(s) &&
        !ts.isInterfaceDeclaration(s) &&
        !ts.isTypeAliasDeclaration(s),
    );
    const lines = code.reduce((n, s) => n + line(s.getEnd()) - line(s.getStart(sf)) + 1, 0);
    expect(lines).toBeGreaterThan(0);
    // "About 100 lines" is measured on formatted, linted code, at 280 or fewer (ADR-227).
    expect(lines).toBeLessThanOrEqual(280);
    const specifiers = sf.statements.flatMap((s) =>
      ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier)
        ? [s.moduleSpecifier.text]
        : [],
    );
    expect(specifiers.length).toBeGreaterThan(0);
    for (const s of specifiers) {
      expect(s, s).toMatch(/^@heniochos\/contracts(\/(run|model|compute|authority|measurement))?$/);
    }
    for (const file of ["loop.ts", "fakes.ts", "fixture.ts", "adoption.ts"]) {
      expect(readFileSync(`${PACKAGE_DIR}src/${file}`, "utf8"), file).not.toMatch(
        /AsyncLocalStorage|AsyncResource|AsyncContext|async_hooks|diagnostics_channel/,
      );
    }
  });
});

describe("the bare loop at run time (AC1: the module-load probe)", () => {
  const graph = readFileSync(
    `${PACKAGE_DIR}../../docs/2_canonical_spec_artifacts/package-graph.csv`,
    "utf8",
  )
    .trim()
    .split("\n")
    .slice(1)
    .map((l) => l.split(","));
  /** The kernel, `compose` and every composition package of the normative graph. */
  const FORBIDDEN = graph
    .filter(([pkg, , , , cls]) => cls === "composition" || pkg === "kernel" || pkg === "compose")
    .map(([pkg]) => pkg as string);
  const forbidden = (urls: readonly string[]) =>
    urls.filter(
      (u) =>
        FORBIDDEN.some((p) => u.includes(`/packages/${p}/`) || u.includes(`@heniochos/${p}/`)) ||
        /^node:(async_hooks|diagnostics_channel)$/.test(u),
    );
  /** Every module URL a fresh process loads after `script`'s hook is registered, and what it printed. */
  const probe = (script: string, cwd = PACKAGE_DIR) => {
    const r = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `import { registerHooks } from "node:module";\nconst loaded = [];\nregisterHooks({ load(url, context, next) { loaded.push(url); return next(url, context); } });\n${script}\nprocess.stdout.write(JSON.stringify({ loaded, out: globalThis.out ?? null }));`,
      ],
      { cwd, encoding: "utf8" },
    );
    return JSON.parse(r.stdout) as { loaded: string[]; out: unknown };
  };

  it(
    "runs the loop over the fakes with only testkit, contracts and TypeBox modules loaded",
    () => {
      const dist = pathToFileURL(`${PACKAGE_DIR}dist/index.js`).href;
      const { loaded, out } = probe(
        `const { createBareLoop, createLoopFixture } = await import(${JSON.stringify(dist)});\nconst f = createLoopFixture();\nglobalThis.out = (await createBareLoop(f.config, { ...f.seams, ...f.deps }).run(f.task, { maxSteps: 4 })).outcome;`,
      );
      expect(out).toBe("completed");
      const files = loaded.filter((u) => u.startsWith("file:"));
      expect(files.some((u) => u.includes("/packages/testkit/dist/loop.js"))).toBe(true);
      expect(files.some((u) => u.includes("/packages/contracts/dist/"))).toBe(true);
      for (const u of files) {
        expect(u, u).toMatch(/\/packages\/(testkit|contracts)\/dist\/|\/typebox\//);
      }
      expect(forbidden(loaded)).toEqual([]);
    },
    HEAVY,
  );

  it(
    "would see a composition module loaded (the probe's own control)",
    () => {
      const dir = mkdtempSync(join(tmpdir(), "heniochos-probe-"));
      try {
        mkdirSync(join(dir, "packages", "compose", "dist"), { recursive: true });
        writeFileSync(
          join(dir, "packages", "compose", "dist", "index.mjs"),
          "export const planted = true;\n",
        );
        const { loaded } = probe(
          `await import(${JSON.stringify(pathToFileURL(join(dir, "packages", "compose", "dist", "index.mjs")).href)});\nawait import("node:diagnostics_channel");`,
          dir,
        );
        expect(forbidden(loaded)).toEqual([
          expect.stringContaining("/packages/compose/dist/index.mjs"),
          "node:diagnostics_channel",
        ]);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
    HEAVY,
  );
});

describe("the bare loop over the six fakes (AC2)", () => {
  it("runs the synthetic task end to end: model, exec under a permit, budget, ledger, reader and scorer", async () => {
    const t = await transcript();
    expect(t.result.outcome).toBe("completed");
    expect(t.result.steps).toBe(2);
    expect(t.events.map((e) => e.kind)).toEqual([
      "_app.model.completed",
      "_app.tool.completed",
      "_app.model.completed",
      "_app.run.ended",
    ]);
    expect(t.events[1]?.payload).toMatchObject({
      name: "exec",
      result: { exit: 0, stdout: "hello\n", stderr: "" },
    });
    expect(t.result.terminal).toEqual({
      run: createLoopFixture().config.run,
      seq: 4,
      hash: t.events[3]?.hash,
    });
    expect(t.result.score).toMatchObject({
      kind: "scored",
      raw: { greeted: true },
      evidence: [{ seq: 4, hash: t.events[3]?.hash }],
    });
    expect(t.decisions.map((d) => d.verdict)).toEqual(["permit"]);
    expect(t.budget).toMatchObject({ committed: { model_calls: "2" }, reserved: {} });
  });

  it("scores the run it read back: the subject is the terminal event, with every committed event as evidence", async () => {
    const f = createLoopFixture();
    const subjects: Parameters<Scorer["score"]>[0][] = [];
    const scorer: Scorer = {
      identity: f.seams.scorer.identity,
      score: (subject, options) => (subjects.push(subject), f.seams.scorer.score(subject, options)),
    };
    const result = await createBareLoop(f.config, { ...f.seams, ...f.deps, scorer }).run(f.task, {
      maxSteps: 4,
    });
    const events = [];
    for await (const e of f.ledger.events(f.config.run)) {
      events.push({ stream: e.stream, seq: e.seq, hash: e.hash });
    }
    expect(subjects).toHaveLength(1);
    expect(subjects[0]?.subject).toEqual({ run: f.config.run, terminal: result.terminal });
    expect(subjects[0]?.evidence).toEqual(events);
    expect(subjects[0]?.case).toEqual(f.config.case);
  });

  it("is deterministic under the injected clock, ids and randomness, and matches its golden transcript", async () => {
    const [a, b] = [await transcript(), await transcript()];
    expect(a).toEqual(b);
    expect(JSON.parse(JSON.stringify(a))).toEqual(JSON.parse(readFileSync(GOLDEN, "utf8")));
    // Each injected source shows in the transcript: another seed, clock or id source changes it.
    expect((await transcript({ seed: 2 })).events[1]?.payload).not.toEqual(a.events[1]?.payload);
    expect(
      (await transcript({ deps: { clock: steppedClock(5_000, 1000) } })).events[0]?.at,
    ).not.toBe(a.events[0]?.at);
    expect(
      (await transcript({ deps: { ids: sequentialIds("other") } })).events[0]?.commit,
    ).not.toBe(a.events[0]?.commit);
    expect((await transcript({ deps: { random: seededRandom(1) } })).events).toEqual(a.events);
  });
});

describe("the bare loop's outcomes and attachment points", () => {
  it("ends budget_exhausted when the meter refuses, and at the step limit", async () => {
    const refused = await transcript({ allocation: { model_calls: "1" } });
    expect([refused.result.outcome, refused.result.steps]).toEqual(["budget_exhausted", 2]);
    expect(refused.requests).toBe(1);
    const limited = await transcript({}, {}, 1);
    expect([limited.result.outcome, limited.result.steps]).toEqual(["budget_exhausted", 1]);
  });

  it("denies an undecided tool by default: the command never runs", async () => {
    const t = await transcript({ permit: [] });
    expect(t.decisions.map((d) => d.verdict)).toEqual(["deny"]);
    expect(t.events[1]?.payload).toMatchObject({ result: { decision: "deny" } });
    expect(t.result.outcome).toBe("completed");
  });

  it("ends refused when a hook refuses a request, before any reservation is held", async () => {
    const t = await transcript(
      {},
      { attach: { beforeModel: async () => refusal("held", "refused by the hook") } },
    );
    expect([t.result.outcome, t.requests]).toEqual(["refused", 0]);
    expect(t.exposure).toMatchObject({ exposures: [] });
  });

  it("ends failed on a model error and cancelled on an aborted stream", async () => {
    expect((await transcript({ turns: [{ error: "overloaded" }] })).result.outcome).toBe("failed");
    const abort = (inner: ModelClient): ModelClient => ({
      ...inner,
      stream: (r, call) => inner.stream(r, call, { signal: AbortSignal.abort() }),
    });
    const f = createLoopFixture();
    const r = await createBareLoop(f.config, {
      ...f.seams,
      ...f.deps,
      model: abort(f.seams.model),
    }).run(f.task, { maxSteps: 4 });
    expect(r.outcome).toBe("cancelled");
  });

  it("lets a part wrap the model client, add a tool, and observe or refuse calls through the hooks", async () => {
    const seen: ModelEvent["type"][] = [];
    const calls: string[] = [];
    const note: LoopTool = {
      description: "Records a note.",
      requires: () => ({ kind: "state.write", scope: { store: "notes", owner: "fixture" } }),
      run: async (args) => ({ noted: args }),
    };
    const turns = [
      {
        toolCalls: [
          { name: "note", args: { text: "hi" } },
          { name: "exec", args: { argv: ["echo", "x"] } },
        ],
      },
      { text: "done" },
    ];
    const t = await transcript(
      { turns, permit: ["exec", "state.write"] },
      {
        tools: { note },
        attach: {
          afterModel: async (events) => void seen.push(...events.map((e) => e.type)),
          beforeTool: async (call) =>
            call.name === "exec" ? refusal("not-now", "the part holds exec") : call,
          afterTool: async (call) => void calls.push(call.name),
          onEnd: async (result) => void calls.push(`end:${result.outcome}`),
        },
      },
    );
    expect(t.result.outcome).toBe("completed");
    expect(t.events[1]?.payload).toMatchObject({ name: "note", result: { noted: { text: "hi" } } });
    expect(t.events[2]?.payload).toMatchObject({ name: "exec", result: { refused: "not-now" } });
    expect(calls).toEqual(["note", "exec", "end:completed"]);
    expect(seen).toContain("tool_call");
  });

  it("refuses at construction without a seam or with invalid configuration", () => {
    const f = createLoopFixture();
    const { meter: _meter, ...withoutMeter } = f.seams;
    expect(() => createBareLoop(f.config, withoutMeter as never)).toThrow(RefusedError);
    expect(() => createBareLoop({ ...f.config, maxTokens: 0 }, { ...f.seams })).toThrow(
      /configuration is invalid/,
    );
  });
});
