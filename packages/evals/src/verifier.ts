/**
 * The C0 scorer: the reward-file verifier (SD-162; ADR-290; REQ-EVAL-117, REQ-EVAL-304, REQ-EVAL-527,
 * REQ-ARCH-819, REQ-ARCH-820; E3:452–464, E1:647, E4:586, X2:911–912). `heniochos/verifier@1`, kind
 * `reward-file`, runs a case's protected test command after the subject's terminal, in a placement of
 * its own whose profile differs from the subject's. It receives only its declared subject artifacts
 * and the case's own instrument files, clears stale result files before it runs, and validates its
 * output before any score: the reward file wins over the exit code, `reward.json` (flat, finite) over
 * `reward.txt`, a declared key missing is `reward_key_missing`, and a timeout is instrument
 * not-scorable, never a zero. The instrument is a validated exact tuple: a spec or an instrument file
 * that differs from it runs nothing. The verifier holds no subject authority: its one effect per
 * attempt goes through the injected `EffectGate` under its own `DecisionContext`, on its own
 * `ExecHandle`. Every not-scorable reason is a value of `outcome.not-scorable-reason@1`, by value.
 * `evals` imports no `verify`: the two meet only through `contracts`.
 */
import {
  type CallOptions,
  type Digest,
  type JsonSchema,
  type OutcomeRecord,
  RUN_OUTCOMES,
  type Refusal,
  RefusedError,
  type Result,
  digest,
  refusal,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import type {
  CapabilityRequirement,
  DecisionContext,
  LabeledRef,
} from "@heniochos/contracts/authority";
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import {
  NOT_SCORABLE_REASONS,
  type NotScorableReason,
  type ScoreValue,
  type Scorer,
  type ScorerDeclaration,
  type ScoringSubject,
  VERIFIER_CONTRACT,
} from "@heniochos/contracts/measurement";
import type {
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EffectProposal,
  EffectSpec,
  EffectView,
  LedgerReader,
} from "@heniochos/contracts/run";
import { PART, checkDeclaration, checkValue, declarationDigest } from "./declaration.js";
import { MEASUREMENT_SCHEMAS } from "./record.js";

/** The reward-file verifier's component kind, the one a scorer declaration names. */
export const REWARD_FILE_KIND = "@heniochos/evals#rewardFile" as const;
/** The tool id the verifier's one effect per attempt is proposed and settled under. */
export const VERIFIER_TOOL = "evals.verifier";
/** A verifier's commands may write its own workspace only, so it is never re-run or presumed undone. */
export const VERIFIER_SPEC: EffectSpec = Object.freeze({
  class: "irreversible",
  idempotency: "none",
  boundary: "workspace",
});
/** C0 bounds: E3's per-verifier timeout cap, reward-file bytes read, declared artifacts and keys. */
export const VERIFIER_LIMITS = Object.freeze({
  timeoutMs: 600_000,
  rewardBytes: 65_536,
  artifactBytes: 1_048_576,
  artifacts: 32,
  keys: 8,
  files: 16,
});
/** The program that clears the stale result files, by absolute path with no shell (E3:463 rule 1). */
export const CLEAR_PROGRAM = ["/bin/rm", "-f", "--"] as const;

/** `heniochos/verifier@1`, kind `reward-file` (E3:452–461): the instrument, every member of its tuple. */
export interface RewardFileSpec {
  readonly contract: typeof VERIFIER_CONTRACT;
  readonly kind: "reward-file";
  /** The protected test command: an absolute program, then plain words. */
  readonly argv: readonly string[];
  /** The verifier workspace's root, where both commands run; every other path is relative to it. */
  readonly cwd: string;
  /** The result writer's two files. */
  readonly outputs: { readonly json: string; readonly txt: string };
  /** The declared reward keys, each mapped through the declaration's scale. */
  readonly keys: readonly string[];
  /** The executed-assertion receipt key, read from `reward.json` beside the rewards (ADR-290). */
  readonly receiptKey?: string;
  /** The subject artifacts the verifier receives, and nothing else of the subject's workspace. */
  readonly artifacts: readonly string[];
  /** The protected instrument files (the tests and their expected results), with their digests. */
  readonly instrument: readonly { readonly file: string; readonly digest: Digest }[];
  /** The clean environment: the only names the command sees, non-secret values only. */
  readonly environment: Readonly<Record<string, string>>;
  readonly timeoutMs: number;
}
export interface RewardFileConfig {
  readonly spec: RewardFileSpec;
  /** The validated tuple's digest: what the case's instrument was validated as (REQ-ARCH-819). */
  readonly instrument: Digest;
  /** The scorer's declaration: its scale maps the rewards. */
  readonly declaration: ScorerDeclaration;
}
/** One admitted placement as the verifier checks it: its id and its admitted profile's digest. */
export interface PlacementView {
  readonly placement: string;
  readonly profile: Digest;
}
/** What the verifier reads before its effect, none of it a writer: the seal, its placement, the subject's frozen workspace and the case's instrument files. */
export interface PrepareSeams {
  readonly reader: LedgerReader;
  /** The verifier's own placement, never the subject's. */
  readonly exec: ExecHandle;
  readonly placements: { readonly subject: PlacementView; readonly verifier: PlacementView };
  /** The subject's frozen workspace, read only for the declared artifacts. */
  readonly artifacts: Pick<ExecHandle, "readFile">;
  /** The case's own instrument bytes, never the subject's copy. */
  readonly instrument: (file: string, options?: CallOptions) => Promise<Uint8Array | undefined>;
}
/** The verifier's one effect, as its proposal names it. */
export interface VerifierIntent {
  readonly tool: typeof VERIFIER_TOOL;
  readonly argv: readonly string[];
  readonly clear: readonly string[];
  readonly requirement: CapabilityRequirement;
  readonly spec: EffectSpec;
  readonly timeoutMs: number;
  /** REQ-KRN-133's purpose: an offline score. */
  readonly purpose: "judge";
}
/** What the effect runs under, all of it the verifier's own: the gate, its decision context, its fence and its captures. */
export interface ExecuteSeams {
  readonly gate: Pick<EffectGate, "run">;
  readonly context: DecisionContext;
  readonly fence: HolderGeneration;
  readonly propose: (intent: VerifierIntent) => Promise<EffectProposal>;
  readonly capture: (bytes: Uint8Array) => Promise<Result<LabeledRef, Refusal>>;
}
/** A staged subject artifact: its index in the declared list, its bytes and their digest. */
export interface StagedFile {
  readonly index: number;
  readonly file: string;
  readonly bytes: Uint8Array;
  readonly digest: Digest;
}
/** A prepared verifier: ready to run, or settled before it starts with its not-scorable outcome. */
export type Prepared =
  | {
      readonly kind: "ready";
      readonly subject: ScoringSubject;
      readonly staged: readonly StagedFile[];
      readonly instrument: readonly { readonly file: string; readonly bytes: Uint8Array }[];
    }
  | { readonly kind: "settled"; readonly run: VerifierRun };
/** One verifier attempt's result: the outcome, its reason's note, whether any command ran, and its effect. */
export interface VerifierRun {
  readonly outcome: OutcomeRecord;
  readonly qualifier?: NotScorableReason["qualifier"];
  readonly executed: boolean;
  readonly staged: readonly { readonly index: number; readonly digest: Digest }[];
  readonly effect?: EffectView;
}
export interface RewardFileVerifier {
  readonly config: RewardFileConfig;
  /** The declaration's digest, which every score record carries. */
  readonly address: Digest;
  /** Checks the seal, the tuple, the placements and the instrument bytes, and reads the declared artifacts. */
  prepare(subject: ScoringSubject, seams: PrepareSeams, options?: CallOptions): Promise<Prepared>;
  /** Runs a ready verifier as one effect: stage, clear, run, read and validate. */
  execute(
    prepared: Prepared,
    seams: PrepareSeams & ExecuteSeams,
    options?: CallOptions,
  ): Promise<VerifierRun>;
  /** The `Scorer` port over one binding of the seams. */
  scorer(seams: PrepareSeams & ExecuteSeams): Scorer;
}

const FILE = {
  type: "string",
  pattern: "^[A-Za-z0-9_][A-Za-z0-9._-]*(?:/[A-Za-z0-9_][A-Za-z0-9._-]*)*$",
  maxLength: 256,
};
const WORD = { type: "string", minLength: 1, maxLength: 4096, pattern: "^[^\\u0000]*$" };
const ABSOLUTE = { ...WORD, pattern: "^/[^\\u0000]*$" };
const KEY = { type: "string", pattern: "^[a-z][a-z0-9_]{0,63}$" };
const SHA256 = { type: "string", pattern: "^sha256:[0-9a-f]{64}$" };
const SPEC_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "contract",
    "kind",
    "argv",
    "cwd",
    "outputs",
    "keys",
    "artifacts",
    "instrument",
    "environment",
    "timeoutMs",
  ],
  properties: {
    contract: { const: VERIFIER_CONTRACT },
    kind: { const: "reward-file" },
    argv: { type: "array", minItems: 1, maxItems: 64, prefixItems: [ABSOLUTE], items: WORD },
    cwd: ABSOLUTE,
    outputs: {
      type: "object",
      additionalProperties: false,
      required: ["json", "txt"],
      properties: { json: FILE, txt: FILE },
    },
    keys: {
      type: "array",
      minItems: 1,
      maxItems: VERIFIER_LIMITS.keys,
      uniqueItems: true,
      items: KEY,
    },
    receiptKey: KEY,
    artifacts: {
      type: "array",
      maxItems: VERIFIER_LIMITS.artifacts,
      uniqueItems: true,
      items: FILE,
    },
    instrument: {
      type: "array",
      minItems: 1,
      maxItems: VERIFIER_LIMITS.files,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["file", "digest"],
        properties: { file: FILE, digest: SHA256 },
      },
    },
    environment: {
      type: "object",
      maxProperties: 64,
      propertyNames: { pattern: "^[A-Z_][A-Z0-9_]{0,63}$" },
      additionalProperties: { type: "string", maxLength: 4096 },
    },
    timeoutMs: { type: "integer", minimum: 1, maximum: VERIFIER_LIMITS.timeoutMs },
  },
} as unknown as JsonSchema;
const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["spec", "instrument", "declaration"],
  properties: { spec: SPEC_SCHEMA, instrument: SHA256, declaration: { type: "object" } },
} as unknown as JsonSchema;

/** REQ-ARCH-819: the validated exact tuple's digest, over every member of the spec. */
export const instrumentDigest = (spec: RewardFileSpec): Result<Digest, Refusal> => digest(spec);

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (bytes: Uint8Array): Promise<Digest> =>
  `sha256:${hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)))}` as Digest;
const enc = new TextEncoder();
const TOOL = VERIFIER_TOOL as EffectOutcome["tool"];
const TERMINALS: readonly string[] = RUN_OUTCOMES.map((o) => `ledger.run.${o}`);
/**
 * Whether `terminal` is its run's committed terminal event and the last event of the run: a sealed
 * subject (REQ-EVAL-117, REQ-EVAL-532). The verifier and the scoring runs share this one check.
 */
export async function sealed(
  reader: LedgerReader,
  terminal: ScoringSubject["subject"]["terminal"],
  options: CallOptions = {},
): Promise<boolean> {
  const event = await reader.get(terminal, options);
  const head = await reader.head(terminal.run, options);
  return (
    event !== undefined &&
    TERMINALS.includes(event.kind) &&
    head.kind === "committed" &&
    head.seq === terminal.seq
  );
}

type ReasonValue = NotScorableReason["value"];
/** A reason's entry: its note and the cause that note declares, or the cause given for a K6 value (module-internal: `scoring.ts` settles a refused admission with it). */
export function notScorable(
  subject: ScoringSubject,
  value: ReasonValue,
  qualifier: NotScorableReason["qualifier"],
  cause?: Extract<OutcomeRecord, { readonly kind: "not-scorable" }>["cause"],
): Pick<VerifierRun, "outcome" | "qualifier"> {
  const entry = NOT_SCORABLE_REASONS.find((r) => r.value === value && r.qualifier === qualifier);
  const declared = entry && "cause" in entry ? entry.cause : undefined;
  return {
    outcome: {
      kind: "not-scorable",
      target: subject.case,
      cause: declared ?? cause ?? "instrument",
      reason: { code: value, schema: MEASUREMENT_SCHEMAS.notScorable },
    },
    qualifier,
  };
}

/** What the result writer's files say, before the scale (E3:463 rules 2–4). */
export type RewardReading =
  | {
      readonly kind: "rewards";
      readonly file: "reward.json" | "reward.txt";
      readonly rewards: Readonly<Record<string, number>>;
      readonly executed?: number;
    }
  | {
      readonly kind: "not-scorable";
      readonly reason: ReasonValue;
      readonly qualifier: "E3" | "K6";
    };

/**
 * REQ-EVAL-304's reading of the result files: `reward.json` when present, a flat object of finite
 * numbers holding every declared key and the receipt key, else `reward.txt`, one finite number for a
 * spec with one key and no receipt key. A missing file is `reward_missing`, a malformed one
 * `reward_invalid`, a non-finite number `reward_non_finite`, an absent declared key
 * `reward_key_missing`, and zero executed assertions `evidence_incomplete` (REQ-ARCH-820). The exit
 * code is never read.
 */
export function readRewards(
  spec: Pick<RewardFileSpec, "keys" | "receiptKey">,
  json: Uint8Array | undefined,
  txt: Uint8Array | undefined,
): RewardReading {
  const no = (reason: ReasonValue, qualifier: "E3" | "K6" = "E3") =>
    ({ kind: "not-scorable", reason, qualifier }) as const;
  const wanted = [...spec.keys, ...(spec.receiptKey ? [spec.receiptKey] : [])];
  let rewards: Record<string, number>;
  let file: "reward.json" | "reward.txt";
  if (json) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(json));
    } catch {
      return no("reward_invalid");
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return no("reward_invalid");
    }
    const entries = Object.entries(parsed);
    if (entries.some(([, v]) => typeof v !== "number")) {
      return no("reward_invalid");
    }
    if (entries.some(([, v]) => !Number.isFinite(v))) {
      return no("reward_non_finite");
    }
    rewards = Object.fromEntries(entries) as Record<string, number>;
    file = "reward.json";
  } else if (txt) {
    const text = new TextDecoder().decode(txt).trim();
    if (!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/u.test(text)) {
      return no("reward_invalid");
    }
    const n = Number(text);
    if (!Number.isFinite(n)) {
      return no("reward_non_finite");
    }
    if (wanted.length !== 1) {
      return no("reward_key_missing");
    }
    rewards = { [wanted[0] as string]: n };
    file = "reward.txt";
  } else {
    return no("reward_missing");
  }
  if (wanted.some((k) => !Object.hasOwn(rewards, k))) {
    return no("reward_key_missing");
  }
  const executed = spec.receiptKey ? rewards[spec.receiptKey] : undefined;
  if (executed !== undefined && !(Number.isSafeInteger(executed) && executed >= 0)) {
    return no("reward_invalid");
  }
  if (executed === 0) {
    return no("evidence_incomplete", "K6");
  }
  const kept = Object.fromEntries(spec.keys.map((k) => [k, rewards[k] as number]));
  return { kind: "rewards", file, rewards: kept, ...(executed === undefined ? {} : { executed }) };
}

/** The rewards as a score value of `declaration`'s scale, or undefined when one does not fit it. */
export function rewardValue(
  declaration: ScorerDeclaration,
  rewards: Readonly<Record<string, number>>,
): ScoreValue | undefined {
  const scalar = (n: number) =>
    declaration.scale.kind === "binary"
      ? n === 0 || n === 1
        ? ({ kind: "assertion", value: n === 1 } as const)
        : undefined
      : declaration.scale.kind === "numeric"
        ? ({ kind: "number", value: n } as const)
        : undefined;
  const entries = Object.entries(rewards).map(([k, n]) => [k, scalar(n)] as const);
  if (entries.some(([, v]) => v === undefined)) {
    return undefined;
  }
  const [only] = entries;
  const value: ScoreValue =
    entries.length === 1 && only
      ? (only[1] as ScoreValue)
      : { kind: "mapping", values: Object.fromEntries(entries) as never };
  return checkValue(declaration, value).ok ? value : undefined;
}

/**
 * A read refusal that means no regular file is there to read: `not_found` for an absent file
 * (testkit's workspace and the macOS backend, ADR-360), and the macOS backend's `entry_unreachable`
 * for a link in the path, a path through a file, a non-regular entry or another failed open
 * (ADR-361).
 */
const ABSENT = new Set(["not_found", "entry_unreachable"]);
/** Reads a file of the verifier's workspace up to `max`: its bytes, or none. */
async function readOutput(
  exec: ExecHandle,
  file: string,
  max: number,
  options: CallOptions,
): Promise<{ readonly bytes?: Uint8Array; readonly over: boolean }> {
  const r = await exec.readFile(file as never, { ...options, maxBytes: max });
  return r.kind === "read" ? { bytes: r.bytes, over: r.truncated } : { over: false };
}

/**
 * `createRewardFileVerifier`: a configuration outside its schema refuses `config_invalid`; a spec whose
 * instrument file is also a declared artifact refuses `protected_file_shared`; a receipt key that is
 * also a reward key, or a declaration that does not hold, refuses with its code. Each throws
 * `RefusedError`.
 */
export function createRewardFileVerifier(config: RewardFileConfig): RewardFileVerifier {
  const c = validateConfig<RewardFileConfig>(PART, CONFIG_SCHEMA, config);
  function refuse(code: string, reason: string, path: readonly (string | number)[]): never {
    throw new RefusedError(PART, refusal(code, reason, path));
  }
  const { spec } = c;
  if (spec.instrument.some((f) => spec.artifacts.includes(f.file))) {
    refuse("protected_file_shared", "an instrument file is never a subject artifact", [
      "spec",
      "artifacts",
    ]);
  }
  if (spec.receiptKey && spec.keys.includes(spec.receiptKey)) {
    refuse("receipt_key_invalid", "the receipt key counts assertions and is no reward", [
      "spec",
      "receiptKey",
    ]);
  }
  const outputs = [spec.outputs.json, spec.outputs.txt];
  if (
    outputs.some((o) => spec.artifacts.includes(o) || spec.instrument.some((f) => f.file === o))
  ) {
    refuse("output_shared", "a result file is neither an artifact nor an instrument file", [
      "spec",
      "outputs",
    ]);
  }
  const declared = checkDeclaration(c.declaration);
  if (!declared.ok) {
    throw new RefusedError(PART, {
      ...declared.error,
      path: ["declaration", ...(declared.error.path ?? [])],
    });
  }
  const address = unwrap(declarationDigest(c.declaration), PART);
  const settled = (
    r: Pick<VerifierRun, "outcome" | "qualifier">,
    extra: Partial<VerifierRun> = {},
  ): VerifierRun => ({ executed: false, staged: [], ...r, ...extra });

  async function prepare(
    subject: ScoringSubject,
    seams: PrepareSeams,
    options: CallOptions = {},
  ): Promise<Prepared> {
    // REQ-EVAL-117: only after the subject's terminal, the last event of its run.
    if (!(await sealed(seams.reader, subject.subject.terminal, options))) {
      refuse("subject_unsealed", "a verifier runs only after the subject's terminal event", [
        "subject",
        "terminal",
      ]);
    }
    const done = (r: Pick<VerifierRun, "outcome" | "qualifier">): Prepared => ({
      kind: "settled",
      run: settled(r),
    });
    // REQ-ARCH-819: the instrument is the validated exact tuple, or nothing runs.
    const tuple = instrumentDigest(spec);
    if (!tuple.ok || tuple.value !== c.instrument) {
      return done(notScorable(subject, "evidence_tampered", "K6", "instrument"));
    }
    // REQ-EVAL-117, -527: a sandboxed placement of the verifier's own, its profile not the subject's.
    const { subject: s, verifier: v } = seams.placements;
    if (
      (seams.exec.capabilities?.isolation ?? "none") === "none" ||
      v.placement !== seams.exec.placement ||
      v.placement === s.placement ||
      v.profile === s.profile
    ) {
      return done(notScorable(subject, "sandbox_unavailable", "E3"));
    }
    const instrument: { file: string; bytes: Uint8Array }[] = [];
    for (const f of spec.instrument) {
      const bytes = await seams.instrument(f.file, options);
      if (!bytes || (await sha256(bytes)) !== f.digest) {
        return done(notScorable(subject, "evidence_tampered", "K6", "instrument"));
      }
      instrument.push({ file: f.file, bytes });
    }
    const staged: StagedFile[] = [];
    for (const [index, file] of spec.artifacts.entries()) {
      const r = await seams.artifacts.readFile(file as never, {
        ...options,
        maxBytes: VERIFIER_LIMITS.artifactBytes,
      });
      if (r.kind === "read" && !r.truncated) {
        staged.push({ index, file, bytes: r.bytes, digest: await sha256(r.bytes) });
      } else if (r.kind === "read" || !ABSENT.has(r.code)) {
        return done(notScorable(subject, "verifier_infrastructure", "E3"));
      }
    }
    return { kind: "ready", subject, staged, instrument };
  }

  async function execute(
    prepared: Prepared,
    seams: PrepareSeams & ExecuteSeams,
    options: CallOptions = {},
  ): Promise<VerifierRun> {
    if (prepared.kind === "settled") {
      return prepared.run;
    }
    const { subject } = prepared;
    const staged = prepared.staged.map((f) => ({ index: f.index, digest: f.digest }));
    const clear = [...CLEAR_PROGRAM, ...outputs];
    const intent: VerifierIntent = {
      tool: VERIFIER_TOOL,
      argv: spec.argv,
      clear,
      requirement: {
        kind: "exec",
        scope: {
          program: spec.argv[0] as string,
          commands: [spec.argv.map((w) => [w]), clear.map((w) => [w])],
          cwd: { include: [spec.cwd], except: [] },
          network: "none",
          pty: false,
        },
      } as CapabilityRequirement,
      spec: VERIFIER_SPEC,
      timeoutMs: spec.timeoutMs,
      purpose: "judge",
    };
    const facts: {
      stage?: boolean;
      stale?: boolean;
      json?: Uint8Array;
      txt?: Uint8Array;
      over?: boolean;
    } = {};
    // The clean environment: the spec's names only, never the host's or the subject's (REQ-EVAL-527).
    const req = {
      cwd: spec.cwd as never,
      fence: seams.fence,
      stop: "hard" as const,
      timeoutMs: spec.timeoutMs,
      environment: { allowlist: { ...spec.environment }, exposures: [] },
      writeSet: "none" as const,
    };
    const said = async (text: string) => {
      const ref = await seams.capture(enc.encode(text));
      return ref.ok ? ref.value : undefined;
    };
    const failed = async (
      errorClass: "sandbox_refused" | "execution_failed",
      text: string,
    ): Promise<EffectOutcome> => {
      const m = await said(text);
      return m
        ? { kind: "tool_error", tool: TOOL, errorClass, message: m.content }
        : { kind: "unknown", tool: TOOL, reason: "output_not_captured" };
    };
    const attempt = async (permit: DispatchPermit): Promise<EffectOutcome> => {
      const call: CallOptions = { signal: permit.signal };
      // Only the declared artifacts, then the case's own instrument files over any subject copy.
      for (const f of [
        ...prepared.staged,
        ...prepared.instrument.map((x) => ({ ...x, index: -1 })),
      ]) {
        const w = await seams.exec.writeFile(f.file as never, f.bytes, call);
        if (w.kind !== "written") {
          facts.stage = false;
          return failed("sandbox_refused", `${w.code}: ${w.reason}`);
        }
      }
      facts.stage = true;
      const cleared = await seams.exec.exec({ kind: "argv", argv: clear }, req, call);
      if (cleared.kind === "completed") {
        for await (const _ of cleared.stdout) {
          // drained
        }
        for await (const _ of cleared.stderr) {
          // drained
        }
      }
      const left = await Promise.all(outputs.map((o) => readOutput(seams.exec, o, 1, call)));
      // Cleared means no byte of either file can be read afterwards: never a read of the old file.
      if (cleared.kind !== "completed" || left.some((l) => l.bytes !== undefined)) {
        facts.stale = true;
        return failed("execution_failed", "stale result files were not cleared");
      }
      const ran = await seams.exec.exec({ kind: "argv", argv: spec.argv }, req, call);
      if (ran.kind !== "completed") {
        return failed("sandbox_refused", `${ran.code}: ${ran.reason}`);
      }
      for await (const _ of ran.stdout) {
        // The exit code and the output are recorded, never read as the reward (E3:463 rule 2).
      }
      for await (const _ of ran.stderr) {
        // drained
      }
      const exit = ran.completion.exit;
      if (exit.kind === "killed" && exit.by === "timeout") {
        return { kind: "timeout", tool: TOOL, stop: "hard", acknowledged: true };
      }
      const [json, txt] = await Promise.all(
        outputs.map((o) => readOutput(seams.exec, o, VERIFIER_LIMITS.rewardBytes, call)),
      );
      facts.over = Boolean(json?.over || txt?.over);
      if (json?.bytes) {
        facts.json = json.bytes;
      }
      if (txt?.bytes) {
        facts.txt = txt.bytes;
      }
      const out = await said(
        JSON.stringify({ exit, json: Boolean(json?.bytes), txt: Boolean(txt?.bytes) }),
      );
      return out
        ? { kind: "ok", tool: TOOL, result: out }
        : { kind: "unknown", tool: TOOL, reason: "output_not_captured" };
    };
    const proposal = await seams.propose(intent);
    const view = await seams.gate.run(proposal, seams.context, attempt, options);
    if (!view.ok) {
      // The gate refused the effect before any decision (a lease or a recheck): infrastructure.
      return settled(notScorable(subject, "verifier_infrastructure", "E3"), { staged });
    }
    const o = view.value.outcome;
    const ran = { staged, effect: view.value, executed: facts.stage === true };
    if (
      view.value.state === "pending_approval" ||
      o.kind === "denied" ||
      o.kind === "abandoned" ||
      o.kind === "cancelled"
    ) {
      return settled(notScorable(subject, "oracle_unavailable", "K6", "policy"), ran);
    }
    if (o.kind === "unknown" || (o.kind === "timeout" && !o.acknowledged)) {
      return settled(notScorable(subject, "oracle_unavailable", "K6", "unknown"), ran);
    }
    if (o.kind === "timeout") {
      return settled(notScorable(subject, "verifier_timeout", "E3"), ran);
    }
    if (facts.stale) {
      return settled(notScorable(subject, "stale_clear_failed", "E3"), ran);
    }
    if (o.kind !== "ok") {
      return settled(notScorable(subject, "verifier_infrastructure", "E3"), ran);
    }
    // REQ-EVAL-117: the output is validated before any score; nothing invalid becomes a value.
    const reading = facts.over
      ? ({ kind: "not-scorable", reason: "reward_invalid", qualifier: "E3" } as const)
      : readRewards(spec, facts.json, facts.txt);
    if (reading.kind === "not-scorable") {
      return settled(notScorable(subject, reading.reason, reading.qualifier, "instrument"), ran);
    }
    const value = rewardValue(c.declaration, reading.rewards);
    if (!value) {
      return settled(notScorable(subject, "reward_invalid", "E3"), ran);
    }
    return settled(
      {
        outcome: {
          kind: "scored",
          target: subject.case,
          scale: { schema: MEASUREMENT_SCHEMAS.declaration, digest: address },
          raw: value,
          evidence: [],
        },
      },
      ran,
    );
  }

  return {
    config: c,
    address,
    prepare,
    execute,
    scorer: (seams) => ({
      identity: { kind: c.declaration.scorer.id, version: c.declaration.scorer.version },
      score: async (subject, options = {}) =>
        (await execute(await prepare(subject, seams, options), seams, options)).outcome,
    }),
  };
}
