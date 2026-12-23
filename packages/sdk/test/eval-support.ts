// Shared fixtures for T94i's eval-path tests (ADR-313): T94h's composed engine over T94c's world (a
// per-test temporary home and root, injected host readers, the scope's SQLite store, T94a's one sidecar
// child, T94e's scripted exchanges), a two-case benchmark fixture sealed by `fixtureDataset`, and each
// case's validated reward-file verifier. Every subject and every verifier runs on the fixture backend:
// the subjects through `LiveRunInputs.sandbox`, the verifiers through the eval request's `sandbox`.
// The frozen-workspace reader reads the subject placement's fixture files; the verifier's workspace is
// made under the temporary home. Fake credentials only; no network; each child is stopped by its drain.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Clock, Digest, RunRef } from "@heniochos/contracts";
import { VERIFIER_CONTRACT } from "@heniochos/contracts/measurement";
import type { LocalIdentity } from "@heniochos/authority";
import { defaultLayout } from "@heniochos/deployment";
import {
  type BenchmarkCase,
  type CaseRecord,
  REWARD_FILE_KIND,
  type RewardFileConfig,
  type RewardFileSpec,
  createDatasetStore,
  type LocalTaskReport,
  fixtureDataset,
  instrumentDigest,
} from "@heniochos/evals";
import type { RecordedExchange } from "@heniochos/model";
import type { LoadedWorkspace } from "@heniochos/sandbox";
import {
  type ComposedRunDeps,
  type ComposedRunSeams,
  type EvalRequest,
  type LiveRuns,
  createLiveCoreComposition,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import type { EvalRunInputs } from "../src/defaults/composed-engine.js";
import {
  type Backend,
  type Composed,
  MODEL,
  PLACEMENT,
  ROUTE_PATH,
  authorityOf,
  backend,
  composed,
  depsOf,
  exchange,
  install,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import { localIdentity, world } from "./live-support.js";

export const CODING = referenceCodingDefinition({ model: MODEL });
/** The verifier's protected test program, and the subject's in-loop test command. */
export const VERIFY = "/fixture/bin/verify";
export const EVAL_CHECK = "/fixture/bin/eval-check";
const OUT = { json: "logs/verifier/reward.json", txt: "logs/verifier/reward.txt" } as const;
const utf8 = (s: string) => new TextEncoder().encode(s);
const text = (b: Uint8Array | undefined) => (b ? new TextDecoder().decode(b) : undefined);
const sha = (s: string) => `sha256:${createHash("sha256").update(s).digest("hex")}` as Digest;

/** The two public synthetic cases: a starting file, a protected test and the command that runs it. */
export const CASES: readonly BenchmarkCase[] = ["a", "b"].map((n) => ({
  id: `case-${n}`,
  title: `Case ${n}`,
  instruction: `Make src/answer.ts export the answer for case ${n}.`,
  // Case a also starts with a generated file, which case b's workspace never holds.
  files: {
    "src/answer.ts": `export const answer = "${n}";\n`,
    ...(n === "a" ? { "src/gen.ts": "export const generated = true;\n" } : {}),
  },
  tests: {
    files: { [`tests/${n}.test.ts`]: `// the protected test of case ${n}\n` },
    command: [EVAL_CHECK, `tests/${n}.test.ts`],
    receiptKey: "assertions_executed",
  },
}));
const sealOf = (cases: readonly BenchmarkCase[], fixture: string) => {
  const sealed = fixtureDataset({
    schema: "heniochos/evals/benchmark-fixture@1",
    fixture,
    language: "typescript",
    cases,
  });
  if (!sealed.ok) {
    throw new Error(sealed.error.code);
  }
  return sealed.value;
};
/** The two-case fixture dataset, and a one-case version of case a. */
export const DATASET = sealOf(CASES, "t94i-fixture");
export const ONE = sealOf(CASES.slice(0, 1), "t94i-one");
export const testFileOf = (record: CaseRecord) =>
  Object.keys((record.data as unknown as BenchmarkCase).tests.files)[0] as string;

export interface EvalWorld {
  readonly k: Composed;
  readonly b: Backend;
  /** How many times the verifier's protected test program ran. */
  readonly verified: () => number;
  /** Asked before the host's run inputs (a test-built eval path's `ask`). */
  ask: EvalRunInputs | undefined;
  /** The host's run placement id, for the next start. */
  placement: string;
  /** The world's engine inputs, as the composition was given them. */
  readonly runs: LiveRuns;
  /** The eval root under the world's layout. */
  readonly root: string;
  readonly identity: LocalIdentity;
  /** Each case's verifier, with `over` applied to its spec. */
  verifier(
    over?: Partial<RewardFileSpec>,
    instrument?: Digest,
  ): (r: CaseRecord) => RewardFileConfig;
  /** An eval request over the fixture dataset, K = 1, and `over`. */
  request(over?: Partial<EvalRequest>): EvalRequest;
  /** FIX.18: the request bound at the composition's construction, if any. */
  readonly bound: EvalRequest | undefined;
}
/** What a verifier's run writes: its reward, by what it was staged. */
export type Verdict = (files: ReadonlyMap<string, Uint8Array>) => Record<string, number>;
const passed: Verdict = () => ({ reward: 1, assertions_executed: 2 });

/** A started composition with the eval path over the fixture backend. */
export async function evalWorld(
  label: string,
  o: {
    readonly w?: Composed["w"];
    readonly clock?: Clock;
    readonly before?: (init?: RequestInit) => Promise<void>;
    readonly exchanges?: readonly RecordedExchange[];
    readonly verdict?: Verdict;
    /** The verifiers' sandbox field: the subjects' backend, or one of its own. */
    readonly verifiers?: Backend;
    /** FIX.8: each command's request, as the fixture backend received it. */
    readonly seen?: unknown[];
    /** FIX.8: the host user layer's further grants, given the eval root. */
    readonly grants?: (root: string) => readonly object[];
    /** FIX.8: the subjects' seams over the stand-ins (the real case's host-clock contexts). */
    readonly seams?: Partial<ComposedRunSeams>;
    /** FIX.8: the subjects' sandbox field, given the started composition, in place of the fixture's. */
    readonly subjects?: (k: Composed) => ComposedRunDeps["composition"]["sandbox"];
    /** FIX.16: the host's operator include (`workspace.include`); none states none. */
    readonly include?: readonly string[];
    /** FIX.16: the host binding's workspace manifest, at the host's own workspace root. */
    readonly workspace?: LoadedWorkspace;
    /** FIX.16: further shipped definitions, beside the coding one. */
    readonly definitions?: LiveRuns["definitions"];
    /** FIX.17: the fixture backend's record states a loopback broker hop, for subjects and verifiers. */
    readonly brokerHop?: boolean;
    /** FIX.18: binds `request(bind)` at the composition's construction (`LiveCoreDeps.eval`). */
    readonly bind?: Partial<EvalRequest>;
    /** FIX.18: the subjects' engine inputs, given the world's, in their place. */
    readonly runs?: (runs: LiveRuns) => LiveRuns;
  } = {},
): Promise<EvalWorld> {
  const verdict = o.verdict ?? passed;
  let verified = 0;
  const self: { k?: Composed; ask?: EvalRunInputs | undefined; placement: string } = {
    placement: PLACEMENT,
  };
  const scripts = {
    // The in-loop test command: its receipt counts the protected test it found in the materialised workspace.
    [EVAL_CHECK]: (_files: Map<string, Uint8Array>, argv: readonly string[], cwd: string) =>
      JSON.stringify({
        assertions_executed: existsSync(join(cwd, argv[1] as string)) ? 2 : 0,
        assertions_failed: 0,
      }),
    // The verifier's protected test program: it writes the reward file from what was staged.
    [VERIFY]: (files: Map<string, Uint8Array>) => {
      verified += 1;
      files.set(OUT.json, utf8(JSON.stringify(verdict(files))));
      return "";
    },
  };
  // Each placement lists the cases' protected tests, as the oracle's protection check reads them
  // (ADR-365).
  const files = Object.fromEntries(CASES.flatMap((c) => Object.entries(c.tests.files)));
  const b = backend({
    scripts,
    files,
    ...(o.seen ? { seen: o.seen } : {}),
    ...(o.brokerHop ? { brokerHop: true } : {}),
  });
  const verifiers = o.verifiers ?? b;
  const w = o.w ?? world(label);
  const layout = defaultLayout(w.host.facts());
  const root = `${layout.ok ? layout.value.root : w.home}/evals`;
  const identity = localIdentity();
  const host = {
    grants: [
      grant(EVAL_CHECK, `${root}/subjects/**`),
      grant(VERIFY, `${root}/verifier/**`),
      ...(o.grants?.(root) ?? []),
    ],
    ...(o.include ? { include: o.include } : {}),
  };
  const runs = (wd: Composed["w"]): LiveRuns => ({
    identity,
    authority: authorityOf({ w: wd }, host),
    definitions: { coding: CODING, ...o.definitions },
    run(launch) {
      const asked = self.ask?.(launch);
      if (asked?.ok) {
        return asked.value;
      }
      const k = self.k as Composed;
      const r = requestOf(k.w, 0, launch.definition);
      const seams = seamsFor({ history: [] }, o.seams);
      return {
        request: {
          limits: r.limits,
          placement: { ...r.placement, id: self.placement },
          admission: r.admission,
          ...(r.verification ? { verification: r.verification } : {}),
          ...(o.workspace
            ? { workspace: { manifest: o.workspace, root: r.placement.workspace?.[0] as string } }
            : {}),
        },
        seams,
        sandbox: o.subjects ? o.subjects(k) : depsOf(k, seams, b, host).composition.sandbox,
      };
    },
  });
  const verifier =
    (over: Partial<RewardFileSpec> = {}, instrument?: Digest) =>
    (record: CaseRecord): RewardFileConfig => {
      const data = record.data as unknown as BenchmarkCase;
      const file = testFileOf(record);
      const spec: RewardFileSpec = {
        contract: VERIFIER_CONTRACT,
        kind: "reward-file",
        argv: [VERIFY, file],
        cwd: `${root}/verifier/${record.case}`,
        outputs: OUT,
        keys: ["reward"],
        receiptKey: "assertions_executed",
        artifacts: ["src/answer.ts", "src/gen.ts"],
        instrument: [{ file, digest: sha(data.tests.files[file] as string) }],
        environment: { PATH: "/usr/bin:/bin" },
        timeoutMs: 30_000,
        ...over,
      };
      const tuple = instrumentDigest(spec);
      return {
        spec,
        instrument: instrument ?? (tuple.ok ? tuple.value : (undefined as never)),
        declaration: {
          scorer: { id: REWARD_FILE_KIND, version: "0.3.0" },
          scale: { kind: "binary" },
          direction: "higher",
          gating: true,
          threshold: true,
        },
      };
    };
  const datasets = createDatasetStore();
  datasets.put(DATASET);
  datasets.put(ONE);
  const requestFor = (
    over: Partial<EvalRequest>,
    sandbox: NonNullable<EvalRequest["sandbox"]>,
  ): EvalRequest => ({
    config: {
      runner: "local-task",
      experiment: "exp-t94i",
      cell: "cell-coding",
      replicates: 1,
      definition: { tag: "coding" },
      principal: "principal-eval",
    },
    version: DATASET.version,
    datasets,
    verifier: verifier(),
    sandbox,
    ...over,
  });
  // The verifiers' sandbox over the started composition, read at each scoring run (a bound
  // request's).
  const lazy: NonNullable<EvalRequest["sandbox"]> = (r) =>
    depsOf(self.k as Composed, seamsFor({ history: [] }), verifiers).composition.sandbox(r);
  const bound = o.bind ? requestFor(o.bind, lazy) : undefined;
  let given: LiveRuns | undefined;
  const k = await composed(label, {
    w,
    ...(o.clock ? { clock: o.clock } : {}),
    ...(o.before ? { before: o.before } : {}),
    runs: (wd) => (given = o.runs ? o.runs(runs(wd)) : runs(wd)),
    ...(bound
      ? {
          create: ((c, d) =>
            createLiveCoreComposition(c, {
              ...d,
              eval: bound,
            })) as typeof createLiveCoreComposition,
        }
      : {}),
  });
  self.k = k;
  install(
    k.w,
    CODING.plan.components.map((c) => c.declaration.kind),
  );
  k.script(o.exchanges ?? Array.from({ length: 12 }, () => exchange(ROUTE_PATH)));
  return {
    k,
    b,
    verified: () => verified,
    runs: given as LiveRuns,
    get ask() {
      return self.ask;
    },
    set ask(f) {
      self.ask = f;
    },
    get placement() {
      return self.placement;
    },
    set placement(id) {
      self.placement = id;
    },
    root,
    identity,
    verifier,
    request: (over = {}) =>
      requestFor(over, depsOf(k, seamsFor({ history: [] }), verifiers).composition.sandbox),
    bound,
  };
}

/** The host user layer's grant of `program` under `cwd`: the in-loop test command, and the verifier's. */
function grant(program: string, cwd: string) {
  return {
    kind: "exec",
    scope: {
      program,
      commands: "opaque",
      cwd: { include: [cwd], except: [] },
      network: "none",
      pty: false,
    },
    mode: "permit",
  };
}

/**
 * Case a's eval in its own cell (T94o AC4; ADR-365): its subject's workspace root, the placements
 * its run probed in order, and the verification its run completed with.
 */
export async function caseRun(e: EvalWorld, cell: string) {
  const r = await e.k.c.eval(
    e.request({ version: ONE.version, config: { ...e.request().config, cell } }),
  );
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  const t = r.value.trials[0] as LocalTaskReport["trials"][number];
  const events = await eventsOf(e.k, t.attempts.at(-1)?.run as RunRef);
  const payloads = (kind: string) => events.filter((x) => x.kind === kind).map((x) => x.payload);
  return {
    root: `${e.root}/subjects/${t.identity.trial}.1`,
    probed: payloads("sandbox.probe.recorded").map((p) => (p as { placement: string }).placement),
    end: (payloads("ledger.run.completed")[0] as { verification?: unknown } | undefined)
      ?.verification,
  };
}

/** Every committed event of `run`. */
export async function eventsOf(k: Composed, run: RunRef) {
  const store = k.c.store();
  const out: { kind: string; seq: number; payload: unknown; causes?: unknown }[] = [];
  if (store.ok) {
    for await (const e of store.value.ledger.reader.events(run)) {
      out.push(e as never);
    }
  }
  return out;
}
export { text };
