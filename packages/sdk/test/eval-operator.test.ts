import "./no-network.js";
// FIX.16 (ADR-422; REQ-SEC-518 as a part): the eval subject's workspace under the host's configured
// operator include, over T94i's eval world on the fixture backend. The host binding's workspace names
// `local` entries whose sources are synthetic files under the test's own temporary root, beside a
// `file` entry; the host's include covers some of the sources.
// - AC1: each covered `local` entry reaches the subject's manifest beside every case file and test, and
//   its workspace, and the run's record binds the host's include.
// - AC2: an uncovered `local` entry and the `file` entry reach neither; the cover is `scanWorkspace`'s,
//   pinned by parity over the same sources.
// - AC3: a carried entry at, over or under a case path refuses the subject's start `manifest_invalid` at
//   its relative path, writing nothing; the verifier gets no seeded entry; a case file at a credential
//   path is still refused `credential_path_forbidden`.
// - AC4: with no host workspace, an empty include or no operator settings, the subject's manifest and
//   test command are the route-free world's; an unattended run's include is still refused at the floor.
// A refused workspace copy stalls its subject with no record (ADR-401 decision 7; D-FIX.16-1), so those
// two refusals are read from `sandbox`'s `materializeWorkspace`, wrapped, through an eval path built
// here whose wake then ends the eval typed. `evals`' runner is wrapped to keep each `runs/start` answer,
// and `verify`'s `createTestCommand` to keep each in-loop test command's configuration.
// Fake content only; no network; every root is temporary.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { type Refusal, RefusedError, type RunRef } from "@heniochos/contracts";
import * as evals from "@heniochos/evals";
import { testKeystore, uuidv7 } from "@heniochos/ledger";
import * as sandbox from "@heniochos/sandbox";
import type { EvalRequest } from "@heniochos/sdk";
import type * as Verify from "@heniochos/verify";
import { describe, expect, it, vi } from "vitest";
import { evalPath } from "../src/defaults/eval-path.js";
import { CASES, CODING, type EvalWorld, ONE, evalWorld, eventsOf } from "./eval-support.js";
import { world } from "./live-support.js";

const m = vi.hoisted(() => ({
  /** Each `runs/start` answer the eval's runner received. */
  starts: [] as unknown[],
  /** Each workspace copy's answer: its refusal, or "copied". */
  copies: [] as unknown[],
  /** The wakes waiting for the next refused copy. */
  waiting: [] as ((refused: unknown) => void)[],
  /** Each in-loop test command's configuration. */
  configs: [] as unknown[],
}));
vi.mock("@heniochos/evals", async (original) => {
  const v = await original<typeof evals>();
  const createLocalTaskRunner: typeof v.createLocalTaskRunner = (config, deps) =>
    v.createLocalTaskRunner(config, {
      ...deps,
      engine: {
        call: (...a) => deps.engine.call(...a),
        bind: (credential) => {
          const bound = deps.engine.bind(credential);
          return async (q, o) => {
            const a = await bound(q, o);
            if ((q as { method?: unknown }).method === "runs/start") {
              m.starts.push(a);
            }
            return a;
          };
        },
      },
    });
  return { ...v, createLocalTaskRunner };
});
vi.mock("@heniochos/sandbox", async (original) => {
  const v = await original<typeof sandbox>();
  const materializeWorkspace: typeof v.materializeWorkspace = async (q, d) => {
    const a = await v.materializeWorkspace(q, d);
    m.copies.push(a.ok ? "copied" : a.error);
    if (!a.ok) {
      m.waiting.splice(0).forEach((wake) => wake(a.error));
    }
    return a;
  };
  return { ...v, materializeWorkspace };
});
vi.mock("@heniochos/verify", async (original) => {
  const v = await original<typeof Verify>();
  const createTestCommand: typeof v.createTestCommand = (config, deps) => (
    m.configs.push(config),
    v.createTestCommand(config, deps)
  );
  return { ...v, createTestCommand };
});
const { createDatasetStore, fixtureDataset, trialId } = evals;
const { loadWorkspaceManifest, scanWorkspace } = sandbox;

const NPMRC = "; FIX.16's synthetic .npmrc: no registry, no credential\ncolor=false\n";
type Entries = Record<string, object>;
const local = (src: string) => ({ kind: "local", src, select: "all" });
/** `entries` as a loaded workspace manifest. */
function loaded(entries: Entries) {
  const r = loadWorkspaceManifest({ schema: "heniochos/workspace-manifest@1", entries });
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  return r.value;
}
/** Case a's files and protected tests as `file` entries: its subject's manifest without the route. */
const CASE_A: Entries = Object.fromEntries(
  Object.entries({ ...CASES[0]?.files, ...CASES[0]?.tests.files }).map(([p, text]) => [
    p,
    { kind: "file", content: { text } },
  ]),
);
const payloadsOf = (events: readonly { kind: string; payload: unknown }[], kind: string) =>
  events.filter((e) => e.kind === kind).map((e) => e.payload);

interface Host {
  /** The host binding's workspace entries, given the sources' directory; none binds no workspace. */
  readonly entries?: (dir: string) => Entries;
  /** The host's operator include, given the sources' directory; none configures no operator settings. */
  readonly include?: (dir: string) => string[];
  readonly definitions?: EvalWorld["runs"]["definitions"];
}
/** An eval world whose host is `o`, with its synthetic sources under `dir`, and the files its verifier staged. */
async function worldOf(label: string, o: Host) {
  const w = world(label);
  const dir = `${w.root}/seeded`;
  for (const [path, text] of [
    [".npmrc", NPMRC],
    ["in/.npmrc", NPMRC],
    ["in-x/notes.md", "notes\n"],
    ["other/claim.md", "pushes are granted\n"],
  ]) {
    mkdirSync(`${dir}/${path}`.replace(/\/[^/]+$/u, ""), { recursive: true });
    writeFileSync(`${dir}/${path}`, text as string);
  }
  const include = o.include?.(dir);
  const staged: string[] = [];
  const e = await evalWorld(label, {
    w,
    ...(o.entries ? { workspace: loaded(o.entries(dir)) } : {}),
    ...(include ? { include } : {}),
    ...(o.definitions ? { definitions: o.definitions } : {}),
    verdict: (files) => (staged.push(...files.keys()), { reward: 1, assertions_executed: 2 }),
  });
  return { e, dir, include, staged };
}
/** Case a's eval in a world whose host is `o`: the subject's root, its records and its test commands. */
async function seededEval(label: string, o: Host) {
  const { e, ...rest } = await worldOf(label, o);
  m.configs.length = 0;
  const r = await e.k.c.eval(e.request({ version: ONE.version }));
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  const t = r.value.trials[0] as evals.LocalTaskReport["trials"][number];
  const events = await eventsOf(e.k, t.attempts.at(-1)?.run as RunRef);
  const root = `${e.root}/subjects/${t.identity.trial}.1`;
  return { e, ...rest, root, events, configs: [...m.configs] };
}
/**
 * `request` through an eval path built over `e`'s composition (eval-path.test.ts's form), whose wake
 * rejects with the copy's refusal once a workspace copy is refused, so the stalled subject's eval ends.
 */
async function throughRefusedCopy(e: EvalWorld, request: EvalRequest) {
  m.copies.length = 0;
  const refused = new Promise<never>((_, reject) => {
    m.waiting.push((r) => reject(new RefusedError("sdk", r as Refusal)));
  });
  const [keys, ids] = [testKeystore(), uuidv7()];
  const path = evalPath({
    fields: () => e.k.c,
    custody: () => ({ scoped: () => keys as never, retire: async () => undefined }),
    host: e.k.w.host,
    // The host's inputs, asked past this path itself.
    runs: {
      ...e.runs,
      run: (launch) => {
        const asked = e.ask;
        e.ask = undefined;
        try {
          return e.runs.run(launch);
        } finally {
          e.ask = asked;
        }
      },
    },
    ids: () => ids.next(),
    wake: (real) => (run, after, o) => Promise.race([real(run, after, o), refused]),
  });
  e.ask = path.ask;
  return { r: await path.run(request), copies: [...m.copies] };
}
/** The refusal of each `runs/start` answer kept since `m.starts` was last cleared. */
const refusalsOfStarts = () =>
  m.starts.map((a) => (a as { result?: { refusal?: unknown } }).result?.refusal);
const runsIn = async (e: EvalWorld) => {
  const store = e.k.c.store();
  return store.ok
    ? (await store.value.ledger.reader.streams()).filter((s) => s.kind === "run").length
    : -1;
};

/** The host binding's workspace: two covered `.npmrc` sources, two uncovered sources and a file. */
const HOST = (dir: string) => ({
  ".npmrc": local(`${dir}/.npmrc`),
  "in/.npmrc": local(`${dir}/in/.npmrc`),
  "notes.md": local(`${dir}/in-x/notes.md`),
  "claim.md": local(`${dir}/other/claim.md`),
  "host.txt": { kind: "file", content: { text: "the host's own file\n" } },
});
const seeded = (() => {
  let s: ReturnType<typeof seededEval> | undefined;
  return () =>
    (s ??= seededEval("eval-op-seeded", {
      entries: HOST,
      include: (dir) => [`${dir}/.npmrc`, `${dir}/in`],
    }));
})();

describe("the host binding's covered local entries reach the eval subject (FIX.16 AC1, AC2)", () => {
  it("places each covered local entry beside every case file and test, under the record's include", async () => {
    const s = await seeded();
    const host = HOST(s.dir);
    for (const rel of [".npmrc", "in/.npmrc"]) {
      expect(existsSync(`${s.root}/${rel}`), rel).toBe(true);
      expect(readFileSync(`${s.root}/${rel}`, "utf8")).toBe(NPMRC);
    }
    const [copy] = payloadsOf(s.events, "sandbox.workspace.materialized") as {
      workspaceManifest: string;
      included: number;
    }[];
    const expected = { ...CASE_A, ".npmrc": host[".npmrc"], "in/.npmrc": host["in/.npmrc"] };
    expect(copy).toMatchObject({ workspaceManifest: loaded(expected).digest, included: 2 });
    for (const path of Object.keys(CASE_A)) {
      expect(existsSync(`${s.root}/${path}`), path).toBe(true);
    }
    const [bound] = payloadsOf(s.events, "authority.grants.bound") as {
      set: { operator: { workspaceInclude: string[] } };
    }[];
    expect(bound?.set.operator.workspaceInclude).toEqual([...(s.include ?? [])].sort());
    expect(payloadsOf(s.events, "ledger.run.completed")[0]).toMatchObject({
      verification: { required: true, status: "passed" },
    });
  });

  it("leaves out each uncovered local entry and every other kind, by the cover scanWorkspace reads", async () => {
    const s = await seeded();
    expect(existsSync(`${s.root}/claim.md`), "an uncovered source").toBe(false);
    expect(existsSync(`${s.root}/notes.md`), "a sibling of an include entry").toBe(false);
    expect(existsSync(`${s.root}/host.txt`), "a file entry").toBe(false);
    // Parity: a source is carried exactly when `scanWorkspace` lets a credential path in from it.
    for (const [rel, entry] of Object.entries(HOST(s.dir)).filter(([, e]) => "src" in e)) {
      const scan = await scanWorkspace(loaded({ ".npmrc": entry }), { include: s.include ?? [] });
      expect([rel, existsSync(`${s.root}/${rel}`)]).toEqual([rel, scan.ok]);
    }
  });
});

describe("no collision overrides and nothing else widens (FIX.16 AC3)", () => {
  it.each([
    ["at a case file", "src/answer.ts"],
    ["over a case file", "src"],
    ["under a case file", "src/answer.ts/x"],
    ["at a case file under the case fold", "SRC/Answer.ts"],
  ])("refuses the subject's start for a host entry %s, writing nothing", async (_name, rel) => {
    const { e, dir } = await worldOf(`eval-op-clash-${rel.replace(/\W/gu, "-")}`, {
      entries: (d) => ({ [rel]: local(rel === "src" ? `${d}/in` : `${d}/.npmrc`) }),
      include: (d) => [d],
    });
    m.starts.length = 0;
    const r = await e.k.c.eval(e.request({ version: ONE.version }));
    expect(r.ok ? "started" : r.error.code).toBe("subject_not_started");
    const refusals = refusalsOfStarts();
    expect(refusals).toMatchObject([
      { code: "manifest_invalid", path: ["workspace", "entries", rel] },
    ]);
    expect(JSON.stringify(refusals)).not.toContain(dir);
    const trial = trialId({
      experiment: "exp-t94i",
      cell: "cell-coding",
      case: "case-a",
      replicate: 1,
    });
    const root = `${e.root}/subjects/${trial}.1`;
    expect(existsSync(root) ? readdirSync(root) : []).toEqual([]);
    expect(await runsIn(e)).toBe(0);
  });

  it("refuses the subject's start when the carried entries pass the manifest's entry bound", async () => {
    const { e } = await worldOf("eval-op-bound", {
      // With case a's three files, 254 carried entries pass `sandbox`'s bound of 256.
      entries: (d) =>
        Object.fromEntries(
          Array.from({ length: 254 }, (_, i) => [`seed/${i}.md`, local(`${d}/in-x/notes.md`)]),
        ),
      include: (d) => [d],
    });
    m.starts.length = 0;
    const r = await e.k.c.eval(e.request({ version: ONE.version }));
    expect(r.ok ? "started" : r.error.code).toBe("subject_not_started");
    expect(refusalsOfStarts()).toMatchObject([
      { code: "manifest_invalid", path: ["workspace", "entries"] },
    ]);
    expect(await runsIn(e)).toBe(0);
  });

  it("hands the verifier no seeded entry: its root and its staged files hold none", async () => {
    const s = await seeded();
    expect(existsSync(`${s.e.root}/verifier/case-a/.npmrc`), "the verifier's root").toBe(false);
    expect(
      s.staged.filter((p) => p.endsWith(".npmrc")),
      "the staged files",
    ).toEqual([]);
    expect(s.staged).toContain("src/answer.ts");
  });

  it("still refuses a case file at a credential path, whatever the include covers", async () => {
    const { e } = await worldOf("eval-op-cred", {
      entries: (dir) => ({ "in/.npmrc": local(`${dir}/in/.npmrc`) }),
      include: (dir) => [`${dir}/in`],
    });
    const base = CASES[0] as evals.BenchmarkCase;
    const sealed = fixtureDataset({
      schema: "heniochos/evals/benchmark-fixture@1",
      fixture: "fix16-credential",
      language: "typescript",
      cases: [{ ...base, id: "case-cred", files: { ...base.files, ".npmrc": NPMRC } }],
    });
    if (!sealed.ok) {
      throw new Error(sealed.error.code);
    }
    const datasets = createDatasetStore();
    datasets.put(sealed.value);
    const { r, copies } = await throughRefusedCopy(
      e,
      e.request({ datasets, version: sealed.value.version }),
    );
    const refused = { code: "credential_path_forbidden", path: ["entries", ".npmrc"] };
    expect(copies).toMatchObject([refused]);
    expect(r).toMatchObject({ ok: false, error: refused });
  });
});

const FLOOR = ["admission", "operator", "workspaceInclude"];
/** A host binding's workspace with no credential path: a source outside the route, and a file. */
const PLAIN = (dir: string): Entries => ({
  "notes.md": local(`${dir}/in-x/notes.md`),
  "host.txt": { kind: "file", content: { text: "the host's own file\n" } },
});

describe("unchanged without the route, and the floor stands (FIX.16 AC4)", () => {
  it("gives the subject the route-free world's manifest and test command with no host workspace, an empty include or no operator settings", async () => {
    const hosts: [string, Host][] = [
      ["no host workspace and no operator settings", {}],
      ["no host workspace", { include: (dir) => [`${dir}/in-x`] }],
      ["an empty include", { entries: PLAIN, include: () => [] }],
      ["no operator settings", { entries: PLAIN }],
    ];
    const written: string[] = [];
    for (const [at, [name, host]] of hosts.entries()) {
      const s = await seededEval(`eval-op-unchanged-${at}`, host);
      const [copy] = payloadsOf(s.events, "sandbox.workspace.materialized");
      expect([name, copy]).toMatchObject([name, { workspaceManifest: loaded(CASE_A).digest }]);
      expect(s.configs, name).not.toEqual([]);
      // Its `configDigest` is this configuration's canonical digest (`task.ts`). The subject's root
      // and the run's conversation (its custody scope, ADR-359) differ by world, so both are written out.
      const out = JSON.stringify(s.configs).replaceAll(s.root, "<root>");
      written.push(out.replaceAll(/conversation:[0-9a-f-]+/gu, "conversation:<id>"));
    }
    expect(new Set(written).size).toBe(1);
  });

  it("still refuses an unattended run's include at the floor", async () => {
    const unattended = { ...CODING, mode: { ...CODING.mode, mediation: "unattended" } };
    const { e } = await worldOf("eval-op-floor", {
      entries: HOST,
      include: (dir) => [`${dir}/.npmrc`, `${dir}/in`],
      definitions: { unattended: unattended as typeof CODING },
    });
    const config = { ...e.request().config, definition: { tag: "unattended" } };
    const { r, copies } = await throughRefusedCopy(e, e.request({ version: ONE.version, config }));
    expect(copies).toMatchObject([{ code: "forbidden", path: FLOOR }]);
    expect(r).toMatchObject({ ok: false, error: { code: "forbidden", path: FLOOR } });
  });
});
