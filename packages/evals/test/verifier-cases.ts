// T91's kit-ready cases (deliverable 6; SD-161, SD-162; ADR-290), written so T92's `evals` kit runs them
// in S3: AC1 to AC5, over stand-ins of the `contracts` seams. The subject's and the scoring runs' store
// is testkit's fake ledger; the verifier's placement is a stand-in over testkit's fake workspace whose
// clear program and protected test command are scripted per case; the effect gate is a stand-in that
// records each decision context; and `OpenScoringRun` is a stand-in that records each header and its
// causes. The real ledger's header causes and refusals, and the real macOS sandbox, are in
// `tooling/test/` (scoring-runs.test.mjs, verifier-sandbox.test.mjs). Imports only public entry
// points, and reads no file.
import {
  type Digest,
  type EventEnvelope,
  type RecordRef,
  type RunRef,
  type StoreScope,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { DecisionContext } from "@heniochos/contracts/authority";
import {
  NOT_SCORABLE_REASONS,
  type ScorerDeclaration,
  type ScoringSubject,
  VERIFIER_CONTRACT,
} from "@heniochos/contracts/measurement";
import type { EffectView, RunHeader, RunWriter } from "@heniochos/contracts/run";
import {
  type AttemptSeams,
  REWARD_FILE_KIND,
  type RewardFileSpec,
  type ScoringAttempt,
  type TrialRecord,
  aggregate,
  createRewardFileVerifier,
  createScoringRuns,
  instrumentDigest,
  readRewards,
} from "@heniochos/evals";
import { type Scenario, createFakeExec, createFakeLedger } from "@heniochos/testkit";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t91",
  storeEpoch: 0,
} as StoreScope;
export const SUBJECT: RunRef = { scope: SCOPE, run: "run-subject" } as RunRef;
const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
const FENCE = { holder: "holder-verifier", generation: 1 } as never;
const PROGRAM = "/fixture/bin/run-tests";
const JSON_OUT = "logs/verifier/reward.json";
const TXT_OUT = "logs/verifier/reward.txt";
const TEST = "tests/clamp.test.ts";
const EXPECTED = "tests/expected.json";
const INSTRUMENT: Readonly<Record<string, string>> = {
  [TEST]: 'import { clamp } from "../src/clamp.ts";\n',
  [EXPECTED]: '{"clamp":[3,0,2]}\n',
};
const DECLARATION: ScorerDeclaration = {
  scorer: { id: REWARD_FILE_KIND, version: "0.2.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
/** The verifier's own decision context, never the subject's. */
const VERIFIER_CONTEXT = {
  run: SUBJECT,
  principal: "principal-scorer",
} as unknown as DecisionContext;
const utf8 = (s: string) => new TextEncoder().encode(s);
const text = (b: Uint8Array | undefined) => (b ? new TextDecoder().decode(b) : undefined);
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) =>
  `sha256:${hex(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(s))))}` as Digest;

/** The case's spec, with every instrument file's digest. */
async function specOf(over: Partial<RewardFileSpec> = {}): Promise<RewardFileSpec> {
  return {
    contract: VERIFIER_CONTRACT,
    kind: "reward-file",
    argv: [PROGRAM, TEST],
    cwd: "/verifier/ws",
    outputs: { json: JSON_OUT, txt: TXT_OUT },
    keys: ["reward"],
    receiptKey: "assertions_executed",
    artifacts: ["src/clamp.ts", "tests/generated.test.ts"],
    instrument: await Promise.all(
      Object.entries(INSTRUMENT).map(async ([file, t]) => ({ file, digest: await sha(t) })),
    ),
    environment: { PATH: "/usr/bin:/bin" },
    timeoutMs: 30_000,
    ...over,
  };
}

/** What the scripted test command writes, its exit, or its timeout. */
interface Script {
  readonly json?: string;
  readonly txt?: string;
  readonly code?: number;
  readonly timeout?: boolean;
}
interface WorldOptions {
  readonly script?: Script | ((files: ReadonlyMap<string, Uint8Array>) => Script);
  readonly sealed?: boolean;
  /** Result files present in the verifier's workspace before it runs. */
  readonly stale?: boolean;
  /** Result files the clear program cannot remove. */
  readonly locked?: boolean;
  readonly deny?: boolean;
  /** The gate refuses the effect before any decision. */
  readonly refuse?: boolean;
  readonly sameProfile?: boolean;
  readonly spec?: Partial<RewardFileSpec>;
  /** A spec with no executed-assertion receipt key. */
  readonly noReceipt?: boolean;
  /** The validated tuple, when it differs from the spec's own. */
  readonly validated?: Digest;
  /** The instrument bytes the case supplies, when they differ from the declared ones. */
  readonly instrument?: Readonly<Record<string, string>>;
}

/** One trial's world: the subject run and its frozen workspace, the verifier's placement, gate and scoring runs. */
export async function world(o: WorldOptions = {}) {
  const ledger = createFakeLedger({ scope: SCOPE, conversation: "conv-t91" });
  const sink = ledger.sink(SUBJECT);
  await sink.append([
    {
      kind: "ledger.run.created",
      schema: { id: "heniochos/ledger/run-created@1", digest: H("1") },
      payload: { conversation: "conv-t91" },
    },
    {
      kind: "ledger.run.started",
      schema: { id: "heniochos/ledger/run-started@1", digest: H("2") },
      payload: { fence: 1 },
    },
  ] as never);
  const seal = async () => {
    const r = await sink.append([
      {
        kind: "ledger.run.completed",
        schema: { id: "heniochos/terminal-outcome@1", digest: H("3") },
        payload: { kind: "completed" },
      },
    ] as never);
    return { run: SUBJECT, seq: r.last, hash: r.head.hash };
  };
  const terminal = o.sealed === false ? { run: SUBJECT, seq: 2, hash: H("0") } : await seal();
  const declared = await specOf(o.spec);
  const { receiptKey: _, ...noReceipt } = declared;
  const spec: RewardFileSpec = o.noReceipt ? noReceipt : declared;
  const verifier = createRewardFileVerifier({
    spec,
    instrument: o.validated ?? (instrumentDigest(spec) as { value: Digest }).value,
    declaration: DECLARATION,
  });
  // The subject's frozen workspace: its solution, a test it generated, its own edit of the protected
  // test, a planted reward file and a file nobody declared.
  const subjectFiles = createFakeExec({
    placement: "placement-subject",
    fence: FENCE,
    files: {
      "src/clamp.ts": "export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));\n",
      "tests/generated.test.ts": "// written by the subject\n",
      [TEST]: "// the subject's edit of the protected test\n",
      [JSON_OUT]: '{"reward":1,"assertions_executed":99}',
      "notes/undeclared.txt": "not declared\n",
    },
  });
  const base = createFakeExec({
    placement: "placement-verifier",
    fence: FENCE,
    files: o.stale ? { [JSON_OUT]: '{"reward":1,"assertions_executed":7}', [TXT_OUT]: "1" } : {},
  });
  const files = base.files as Map<string, Uint8Array>;
  const log = {
    commands: [] as string[][],
    envNames: [] as string[][],
    sawAtEntry: new Map<string, Uint8Array>(),
  };
  const placement = {
    ...base,
    async exec(
      command: { readonly kind: string; readonly argv?: readonly string[] },
      request: { readonly environment: { readonly allowlist: Readonly<Record<string, string>> } },
    ) {
      const argv = command.argv ?? [];
      log.commands.push([...argv]);
      log.envNames.push(Object.keys(request.environment.allowlist).sort());
      const done = (code: number, killed = false) => ({
        kind: "completed" as const,
        completion: {
          exit: killed
            ? ({ kind: "killed", by: "timeout" } as const)
            : ({ kind: "code", code } as const),
          ms: 1,
          environment: {
            placement: "placement-verifier",
            names: [],
            credentialNames: [],
            exposures: [],
          },
        },
        stdout: new ReadableStream({ start: (c) => c.close() }),
        stderr: new ReadableStream({ start: (c) => c.close() }),
      });
      if (argv[0] === "/bin/rm") {
        if (!o.locked) {
          for (const f of argv.slice(3)) {
            files.delete(f);
          }
        }
        return done(o.locked ? 1 : 0);
      }
      log.sawAtEntry = new Map(files);
      const s = typeof o.script === "function" ? o.script(files) : (o.script ?? {});
      if (s.timeout) {
        return done(0, true);
      }
      if (s.json !== undefined) {
        files.set(JSON_OUT, utf8(s.json));
      }
      if (s.txt !== undefined) {
        files.set(TXT_OUT, utf8(s.txt));
      }
      return done(s.code ?? 0);
    },
  } as unknown as typeof base;
  const decisions: { context: DecisionContext; proposal: unknown }[] = [];
  const gate = {
    async run(
      proposal: unknown,
      context: DecisionContext,
      exec: (permit: never) => Promise<EffectView["outcome"]>,
    ) {
      decisions.push({ context, proposal });
      if (o.refuse) {
        return err(refusal("lease_lost", "the scoring run's lease is lost"));
      }
      const outcome = o.deny
        ? ({ kind: "denied", tool: "evals.verifier" } as unknown as EffectView["outcome"])
        : await exec({ signal: new AbortController().signal } as never);
      return ok({
        effect: { run: SUBJECT, ordinal: decisions.length },
        state: "settled",
        attempts: 1,
        outcome,
      } as unknown as EffectView);
    },
  };
  const opened: { header: RunHeader; causes: readonly RecordRef[] }[] = [];
  const open = async (header: RunHeader, _producers: unknown, causes: readonly RecordRef[]) => {
    opened.push({ header, causes });
    const run = { scope: SCOPE, run: `run-scoring-${opened.length}` } as RunRef;
    const s = ledger.sink(run);
    const r = await s.append([
      {
        kind: "ledger.run.created",
        schema: { id: "heniochos/ledger/run-created@1", digest: H("1") },
        causes,
        payload: { conversation: header.conversation },
      },
      {
        kind: "ledger.run.started",
        schema: { id: "heniochos/ledger/run-started@1", digest: H("2") },
        causes,
        payload: { fence: 1 },
      },
    ] as never);
    const append: RunWriter["append"] = (group, options) => s.append(group, options);
    return ok({ run, fence: 1, head: r.head, append } as unknown as RunWriter);
  };
  const scoring = createScoringRuns({ principal: "principal-scorer" }, { reader: ledger, open });
  const subject = (attempts = 0): ScoringSubject =>
    ({
      trial: {
        scope: SCOPE,
        trial: "trial-1",
        subject: SUBJECT,
        scoring: Array.from({ length: attempts }, (_, i) => ({
          run: { scope: SCOPE, run: `run-scoring-${i + 1}` },
          causedBy: terminal,
        })),
      },
      case: { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("d") },
      subject: { run: SUBJECT, terminal },
      evidence: [],
    }) as unknown as ScoringSubject;
  const instrumentBytes = { ...INSTRUMENT, ...o.instrument };
  const seams: AttemptSeams = {
    prepare: {
      reader: ledger,
      exec: placement,
      placements: {
        subject: { placement: "placement-subject", profile: H("5") },
        verifier: { placement: "placement-verifier", profile: o.sameProfile ? H("5") : H("6") },
      },
      artifacts: subjectFiles,
      instrument: async (file) =>
        instrumentBytes[file] === undefined ? undefined : utf8(instrumentBytes[file]),
    },
    bind: () => ({
      gate,
      context: VERIFIER_CONTEXT,
      fence: FENCE,
      propose: async (intent) =>
        ({
          tool: { id: intent.tool, version: "0.2.0" },
          requirements: [intent.requirement],
        }) as never,
      capture: async () => ok({ content: H("7"), label: H("8") } as never),
    }),
  };
  const events = async (run: RunRef) => {
    const out: EventEnvelope[] = [];
    for await (const e of ledger.events(run)) {
      out.push(e);
    }
    return out;
  };
  const attempt = (attempts = 0, s: AttemptSeams = seams) =>
    scoring.attempt(subject(attempts), verifier, s);
  return {
    verifier,
    seams,
    subject,
    attempt,
    opened,
    decisions,
    log,
    files,
    events,
    terminal,
    ledger,
  };
}

/** The recorded not-scorable reason of an attempt, or `scored:<value>`. */
export const reading = (a: ScoringAttempt) =>
  a.record.notScorable
    ? `${a.record.notScorable.value}/${a.record.outcome.kind === "not-scorable" ? a.record.outcome.cause : "?"}`
    : a.record.outcome.kind === "scored"
      ? `scored:${JSON.stringify((a.record.outcome.raw as { value: unknown }).value)}`
      : a.record.outcome.kind;
export const passing = { json: '{"reward":1,"assertions_executed":3}' };
const failing = { json: '{"reward":0,"assertions_executed":3}', code: 1 };
const refused = async (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e: unknown) => (e as { refusal?: { code?: string } }).refusal?.code ?? "threw",
  );
const registered = (a: ScoringAttempt) =>
  !a.record.notScorable ||
  NOT_SCORABLE_REASONS.some(
    (r) =>
      r.value === a.record.notScorable?.value && r.qualifier === a.record.notScorable.qualifier,
  );

export const VERIFIER_CASES: readonly Scenario[] = [
  {
    id: "evals.verifier.isolated",
    async run() {
      const early = await world({ sealed: false, script: passing });
      const unsealed = await refused(early.attempt());
      const w = await world({ script: passing, stale: true });
      const a = await w.attempt();
      const same = await world({ script: passing, sameProfile: true });
      const s = await same.attempt();
      const invalid = await world({ script: { json: '{"reward":0.5,"assertions_executed":3}' } });
      const v = await invalid.attempt();
      const body = (await invalid.events(v.run)).find((e) => e.kind === "evals.score.recorded")
        ?.payload as { value?: unknown };
      return [
        {
          name: "no verifier runs and no scoring run opens before the subject's terminal",
          holds:
            unsealed === "subject_unsealed" &&
            early.log.commands.length === 0 &&
            early.opened.length === 0,
        },
        {
          name: "after the terminal the verifier runs in its own placement and scores",
          holds: reading(a) === "scored:true" && a.verifier.executed,
        },
        {
          name: "a placement whose profile is the subject's runs nothing and is not-scorable",
          holds:
            reading(s) === "sandbox_unavailable/infrastructure" && same.log.commands.length === 0,
        },
        {
          name: "the verifier sees its declared artifacts and the case's instrument only",
          holds:
            w.log.sawAtEntry.has("src/clamp.ts") &&
            w.log.sawAtEntry.has(TEST) &&
            !w.log.sawAtEntry.has("notes/undeclared.txt"),
        },
        {
          name: "a planted stale result file is cleared before the test command runs",
          holds:
            !w.log.sawAtEntry.has(JSON_OUT) &&
            !w.log.sawAtEntry.has(TXT_OUT) &&
            w.log.commands[0]?.[0] === "/bin/rm",
        },
        {
          name: "output failing validation records no score value",
          holds:
            reading(v) === "reward_invalid/instrument" &&
            body !== undefined &&
            body.value === undefined,
        },
      ];
    },
  },
  {
    id: "evals.verifier.reward-file",
    async run() {
      const run = async (o: WorldOptions) => (await world(o)).attempt();
      const locked = await world({ script: passing, stale: true, locked: true });
      const l = await locked.attempt();
      const both = readRewards({ keys: ["reward"] }, utf8('{"reward":1}'), utf8("0"));
      const cases = await Promise.all([
        run({ script: { ...passing, code: 1 } }),
        run({ script: { json: '{"reward":0,"assertions_executed":3}', code: 0 } }),
        run({ script: { json: '{"reward":{"nested":1},"assertions_executed":3}' } }),
        run({ script: { json: '{"reward":1e999,"assertions_executed":3}' } }),
        run({ script: { json: '{"assertions_executed":3}' } }),
        run({ script: { timeout: true } }),
        run({ script: { txt: "1" }, noReceipt: true }),
      ]);
      const [exitDisagrees, rewardZero, nested, infinite, keyMissing, timedOut, txtOnly] = cases;
      return [
        {
          name: "a stale reward file that cannot be cleared is stale_clear_failed, and the test command never runs",
          holds: reading(l) === "stale_clear_failed/instrument" && locked.log.commands.length === 1,
        },
        {
          name: "the reward file wins over a failing exit code",
          holds: reading(exitDisagrees as ScoringAttempt) === "scored:true",
        },
        {
          name: "the reward file wins over a passing exit code",
          holds: reading(rewardZero as ScoringAttempt) === "scored:false",
        },
        {
          name: "with both files present reward.json is read",
          holds:
            both.kind === "rewards" && both.file === "reward.json" && both.rewards.reward === 1,
        },
        {
          name: "reward.txt alone is read for one key with no receipt key",
          holds: reading(txtOnly as ScoringAttempt) === "scored:true",
        },
        {
          name: "a nested reward.json is reward_invalid",
          holds: reading(nested as ScoringAttempt) === "reward_invalid/instrument",
        },
        {
          name: "a non-finite reward.json is reward_non_finite",
          holds: reading(infinite as ScoringAttempt) === "reward_non_finite/instrument",
        },
        {
          name: "a missing declared key is reward_key_missing",
          holds: reading(keyMissing as ScoringAttempt) === "reward_key_missing/instrument",
        },
        {
          name: "a timeout is instrument not-scorable verifier_timeout, under E3's note",
          holds:
            reading(timedOut as ScoringAttempt) === "verifier_timeout/instrument" &&
            timedOut?.record.notScorable?.qualifier === "E3",
        },
        {
          name: "every reason is a value of outcome.not-scorable-reason@1",
          holds: [l, ...cases].every((a) => registered(a as ScoringAttempt)),
        },
      ];
    },
  },
  {
    id: "evals.verifier.protected-instruments",
    async run() {
      const w = await world({ script: passing });
      const a = await w.attempt();
      const started = (await w.events(a.run)).find((e) => e.kind === "evals.verifier.started")
        ?.payload as { artifacts: { index: number }[]; verifier: { instrument: Digest } };
      const spec = w.verifier.config.spec;
      const tampered = await world({ script: passing, validated: H("9") });
      const t = await tampered.attempt();
      const swapped = await world({ script: passing, instrument: { [TEST]: "// another test\n" } });
      const x = await swapped.attempt();
      return [
        {
          name: "the verifier's one decision is under its own context, never the subject's",
          holds:
            w.decisions.length === 1 &&
            w.decisions[0]?.context.principal === ("principal-scorer" as never),
        },
        {
          name: "the protected test in the verifier's workspace is the case's, not the subject's edit",
          holds: text(w.log.sawAtEntry.get(TEST)) === INSTRUMENT[TEST],
        },
        {
          name: "a test the subject generated is staged as a subject artifact, never as an instrument file",
          holds:
            started.artifacts.some((f) => spec.artifacts[f.index] === "tests/generated.test.ts") &&
            !spec.instrument.some((f) => f.file === "tests/generated.test.ts"),
        },
        {
          name: "the started record binds the validated instrument tuple",
          holds:
            started.verifier.instrument === (instrumentDigest(spec) as { value: Digest }).value,
        },
        {
          name: "a spec that differs from its validated tuple runs nothing and is evidence_tampered",
          holds:
            reading(t) === "evidence_tampered/instrument" &&
            tampered.log.commands.length === 0 &&
            tampered.decisions.length === 0,
        },
        {
          name: "an instrument file whose bytes differ runs nothing and is evidence_tampered",
          holds: reading(x) === "evidence_tampered/instrument" && swapped.log.commands.length === 0,
        },
        {
          name: "the command sees the clean environment's names only",
          holds: w.log.envNames.every((n) => n.join() === "PATH"),
        },
      ];
    },
  },
  {
    id: "evals.scoring.runs",
    async run() {
      const w = await world({ script: passing });
      const before = JSON.stringify(await w.events(SUBJECT));
      const first = await w.attempt(0);
      const second = await w.attempt(1);
      const kinds = async (a: ScoringAttempt) => (await w.events(a.run)).map((e) => e.kind).join();
      const cause = {
        stream: { kind: "run", ref: SUBJECT },
        seq: w.terminal.seq,
        hash: w.terminal.hash,
      };
      const score = (await w.events(first.run)).find((e) => e.kind === "evals.score.recorded");
      const denied = await world({ script: passing, deny: true });
      const d = await denied.attempt();
      const refusedGate = await world({ script: passing, refuse: true });
      const g = await refusedGate.attempt();
      const tampered = await world({ script: passing, validated: H("9") });
      const t = await tampered.attempt();
      return [
        {
          name: "two scoring attempts open two scoring runs, numbered 1 and 2",
          holds:
            first.run.run !== second.run.run &&
            first.attempt === 1 &&
            second.attempt === 2 &&
            w.opened.length === 2,
        },
        {
          name: "each header is caused by the subject's terminal",
          holds: w.opened.every((o) => JSON.stringify(o.causes) === JSON.stringify([cause])),
        },
        {
          name: "each header carries the trial's correlate keys",
          holds: w.opened.every((o) => o.header.correlate?.trial === ("trial-1" as never)),
        },
        {
          name: "each scoring run holds the verifier's start, one score and its terminal",
          holds:
            (await kinds(first)) ===
              "ledger.run.created,ledger.run.started,evals.verifier.started,evals.score.recorded,ledger.run.completed" &&
            (await kinds(second)) === (await kinds(first)),
        },
        {
          name: "the score judges the subject's terminal",
          holds:
            JSON.stringify((score?.payload as { target?: unknown })?.target) ===
            JSON.stringify(w.terminal),
        },
        {
          name: "the subject run is unchanged by scoring",
          holds: JSON.stringify(await w.events(SUBJECT)) === before,
        },
        {
          name: "a verifier settled before it starts records its score with no start event",
          holds:
            (await tampered.events(t.run)).every((e) => e.kind !== "evals.verifier.started") &&
            t.started === undefined,
        },
        {
          name: "a denied verifier is policy missingness, never a score",
          holds: reading(d) === "oracle_unavailable/policy",
        },
        {
          name: "a gate that refuses the effect is infrastructure missingness, and nothing runs",
          holds:
            reading(g) === "verifier_infrastructure/infrastructure" &&
            refusedGate.log.commands.length === 0,
        },
      ];
    },
  },
  {
    id: "evals.missingness.by-cause",
    async run() {
      const run = async (script: Script) => (await world({ script })).attempt();
      const [missing, malformed, timeout, zero, fail, pass] = await Promise.all([
        run({ code: 0 }),
        run({ json: "{not json" }),
        run({ timeout: true }),
        run({ json: '{"reward":1,"assertions_executed":0}' }),
        run(failing),
        run(passing),
      ]);
      const all = [missing, malformed, timeout, zero, fail, pass] as ScoringAttempt[];
      const trials: TrialRecord[] = all.map((a, i) => ({
        trial: `trial-${i}`,
        case: "ts-01-clamp",
        replicate: 1,
        attempt: 1,
        cause: "subject",
        answered: true,
        results: [a.record],
      }));
      const [agg] = aggregate(trials, [DECLARATION]);
      const noZero = all.slice(0, 4).every((a) => a.record.outcome.kind === "not-scorable");
      return [
        {
          name: "a missing reward is not-scorable reward_missing",
          holds: reading(missing as ScoringAttempt) === "reward_missing/instrument",
        },
        {
          name: "a malformed reward is not-scorable reward_invalid",
          holds: reading(malformed as ScoringAttempt) === "reward_invalid/instrument",
        },
        {
          name: "a timeout is not-scorable verifier_timeout",
          holds: reading(timeout as ScoringAttempt) === "verifier_timeout/instrument",
        },
        {
          name: "zero executed assertions is not-scorable evidence_incomplete, an instrument failure",
          holds: reading(zero as ScoringAttempt) === "evidence_incomplete/instrument",
        },
        { name: "no instrument failure is a score of zero", holds: noZero },
        {
          name: "a subject that fails its tests is a scored failure",
          holds: reading(fail as ScoringAttempt) === "scored:false",
        },
        {
          name: "aggregates keep the four not-scorable results out of the denominator",
          holds:
            agg?.scored === 2 &&
            agg.notScorable === 4 &&
            agg.denominator === 2 &&
            agg.passRate === 0.5,
        },
      ];
    },
  },
];
