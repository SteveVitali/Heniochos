/**
 * A skill script as a per-call `sandboxed-exec` effect (T81; K5 §4.2 `scripts/`; REQ-KRN-711,
 * REQ-SEC-321). The skills loader never runs a script while it parses, discovers, activates or reads.
 * A script call names a file of the freshly verified tree, an absolute interpreter and a bounded
 * timeout. It is refused without a sandboxing placement or the budget's admission, then decided per
 * call by the injected effect gate, whose decision point alone confers authority. `allowed-tools`
 * plays no part, and the call's one requirement is the exact command it runs. The command runs
 * through the injected `ExecHandle`, the placement's sandbox, with the allowlisted environment only.
 */
import { createHash } from "node:crypto";
import {
  type ByteStream,
  type CallOptions,
  type ContentRef,
  type Digest,
  type Refusal,
  type Result,
  canonicalize,
  err,
  ok,
} from "@heniochos/contracts";
import type {
  CapabilityRequirement,
  DecisionContext,
  LabeledRef,
} from "@heniochos/contracts/authority";
import type {
  Command,
  ExecHandle,
  ExecRequest,
  HolderGeneration,
} from "@heniochos/contracts/compute";
import type { ComponentPlacement } from "@heniochos/contracts/compose";
import type { SkillIndexItem } from "@heniochos/contracts/harness";
import type {
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EffectProposal,
  EffectSpec,
  EffectView,
  EventDraft,
} from "@heniochos/contracts/run";
import { segments } from "./files.js";
import { refuseSkill } from "./kinds.js";
import type { TreeFile } from "./trust.js";

/** The tool id a script effect is proposed and settled under. */
export const SKILL_SCRIPT_TOOL = "skill.script";
/** A script may change anything its placement lets it touch, so it is never retried or presumed undone. */
export const SKILL_SCRIPT_SPEC: EffectSpec = Object.freeze({
  class: "irreversible",
  idempotency: "none",
  boundary: "workspace",
});
/** The longest timeout a script call may ask for, in milliseconds. */
export const SCRIPT_TIMEOUT_MS = 600_000;

/** One script call: a file of the skill, the absolute interpreter it runs under, its arguments and its timeout. */
export interface ScriptRequest {
  readonly path: string;
  readonly interpreter: readonly string[];
  readonly args?: readonly string[];
  readonly timeoutMs: number;
}
/** What the call's effect names: the skill, tree and script by digest, the exact command and its one requirement. */
export interface ScriptIntent {
  readonly tool: typeof SKILL_SCRIPT_TOOL;
  /** The placement class every script runs in: never in-process (`COMPONENT_PLACEMENTS`). */
  readonly placement: Extract<ComponentPlacement, "sandboxed-exec">;
  readonly skill: SkillIndexItem["id"];
  readonly tree: Digest;
  readonly script: Digest;
  readonly argv: readonly string[];
  readonly requirement: CapabilityRequirement;
  readonly spec: EffectSpec;
  readonly timeoutMs: number;
}
/** Admits the budget a script call needs before it is decided; the composition binds it to the run's guard. */
export interface ScriptBudget {
  admit(intent: ScriptIntent, options?: CallOptions): Promise<Result<void, Refusal>>;
}
/** What one script call runs under, all of it the run's own: the gate, its decision context, the placement's handle and the budget. */
export interface ScriptRun {
  readonly gate: Pick<EffectGate, "run">;
  readonly context: DecisionContext;
  readonly exec: ExecHandle;
  readonly budget: ScriptBudget;
  /** The gate proposal for the intent, with the intent stored as its arguments and preview. */
  readonly propose: (intent: ScriptIntent) => Promise<EffectProposal>;
  /** Where the placement shows the admitted tree, read-only: an absolute path in the box. */
  readonly mount: string;
  readonly fence: HolderGeneration;
  readonly environment?: Readonly<Record<string, string>>;
}
export interface ScriptOutcome {
  readonly intent: ScriptIntent;
  readonly view: EffectView;
  readonly drafts: readonly EventDraft[];
}
interface ScriptInput {
  readonly skill: SkillIndexItem["id"];
  readonly tree: Digest;
  readonly file: TreeFile;
  readonly request: ScriptRequest;
  readonly run: ScriptRun;
  labelled(bytes: Uint8Array): Promise<Result<LabeledRef, Refusal>>;
  capture(bytes: Uint8Array): Promise<Result<ContentRef, Refusal>>;
}

const enc = new TextEncoder();
const TOOL = SKILL_SCRIPT_TOOL as EffectOutcome["tool"];
const canon = (v: unknown): string => (canonicalize(v) as { readonly value: string }).value;
const isWord = (w: unknown): boolean => typeof w === "string" && w.length > 0 && !w.includes("\0");
const isAbsolute = (p: unknown): boolean =>
  typeof p === "string" && p.startsWith("/") && !p.split("/").includes("..");

async function bytesOf(stream: ByteStream): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  for await (const c of stream) {
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

/** A resource path as its key: relative to the skill root, contained, never absolute or a URL. */
export function relative(path: unknown): Result<string, Refusal> {
  const given = typeof path === "string" ? path : "";
  const parts = segments(given);
  const isExternal = /^[A-Za-z][A-Za-z0-9+.-]*:/u.test(given) || given.startsWith("/");
  return !isExternal && parts.ok && parts.value.length > 0
    ? ok(parts.value.join("/"))
    : err(
        refuseSkill("path_escape", "a resource is a relative path inside the skill root", ["path"]),
      );
}

/**
 * The one requirement of script call `request` under the run's `mount` (T94n.5; ADR-352): its exact
 * command, the interpreter, the script's path in the mounted tree and the arguments, run in the mount with
 * no network. The path is the file lookup's key, so for a well-formed call it is the requirement
 * `scriptEffect` checks; a malformed call refuses `script_invalid`, and a path the lookup refuses,
 * `path_escape`. The `skill.script` definition's `requires(args)` builds through it.
 */
export function scriptRequirement(
  request: ScriptRequest,
  mount: string,
): Result<CapabilityRequirement, Refusal> {
  const interpreter: readonly string[] = request?.interpreter ?? [];
  const args: readonly string[] = request?.args ?? [];
  const isWellFormed =
    interpreter.length > 0 &&
    isAbsolute(interpreter[0]) &&
    [...interpreter, ...args].every(isWord) &&
    Number.isInteger(request.timeoutMs) &&
    request.timeoutMs >= 1 &&
    request.timeoutMs <= SCRIPT_TIMEOUT_MS &&
    isAbsolute(mount);
  if (!isWellFormed) {
    return err(
      refuseSkill(
        "script_invalid",
        "a script call names an absolute interpreter, plain arguments, a timeout up to 600 s and an absolute mount",
        ["request"],
      ),
    );
  }
  const key = relative(request.path);
  if (!key.ok) {
    return key;
  }
  const argv = [...interpreter, `${mount}/${key.value}`, ...args];
  return ok({
    kind: "exec",
    scope: {
      // `isWellFormed` checked the interpreter has an absolute first word.
      program: interpreter[0] as string,
      commands: [argv.map((w) => [w])],
      cwd: { include: [mount], except: [] },
      network: "none",
      pty: false,
    },
  } as CapabilityRequirement);
}

/** The intent of a well-formed call, or why it is malformed; its requirement is `scriptRequirement`'s. */
function intentOf(input: ScriptInput): Result<ScriptIntent, Refusal> {
  const { request, run } = input;
  const requirement = scriptRequirement(request, run.mount);
  if (!requirement.ok) {
    return requirement;
  }
  const { commands } = (requirement.value as Extract<CapabilityRequirement, { kind: "exec" }>)
    .scope;
  const argv = commands === "opaque" ? [] : (commands[0] ?? []).map((w) => w[0] ?? "");
  // The requirement names the file the lookup found, or the call fails closed.
  if (argv[request.interpreter.length] !== [run.mount, ...input.file.path].join("/")) {
    return err(
      refuseSkill("script_invalid", "the requirement names the script the lookup found", [
        "request",
      ]),
    );
  }
  return ok({
    tool: SKILL_SCRIPT_TOOL,
    placement: "sandboxed-exec",
    skill: input.skill,
    tree: input.tree,
    script: `sha256:${createHash("sha256").update(input.file.bytes).digest("hex")}`,
    argv,
    requirement: requirement.value,
    spec: SKILL_SCRIPT_SPEC,
    timeoutMs: request.timeoutMs,
  });
}

/** One dispatched attempt: the exact command through the placement's handle, its result as the effect's outcome. */
async function attempt(
  input: ScriptInput,
  intent: ScriptIntent,
  permit: DispatchPermit,
): Promise<EffectOutcome> {
  const { run } = input;
  const command: Command = { kind: "argv", argv: intent.argv };
  const request: ExecRequest = {
    cwd: run.mount,
    fence: run.fence,
    stop: "hard",
    timeoutMs: intent.timeoutMs,
    environment: { allowlist: { ...run.environment }, exposures: [] },
    writeSet: "none",
  };
  // The injected placement handle runs the command in its sandbox; the part spawns nothing itself.
  const result = await run.exec.exec(command, request, { signal: permit.signal });
  const message = async (bytes: Uint8Array, errorClass: "sandbox_refused" | "execution_failed") => {
    const m = await input.capture(bytes);
    return m.ok
      ? ({ kind: "tool_error", tool: TOOL, errorClass, message: m.value } as const)
      : ({ kind: "unknown", tool: TOOL, reason: "output_not_captured" } as const);
  };
  if (result.kind === "refused") {
    return message(enc.encode(`${result.code}: ${result.reason}`), "sandbox_refused");
  }
  const [stdout, stderr] = await Promise.all([bytesOf(result.stdout), bytesOf(result.stderr)]);
  const exit = result.completion.exit;
  if (exit.kind === "killed" && exit.by === "timeout") {
    return { kind: "timeout", tool: TOOL, stop: "hard", acknowledged: true };
  }
  if (exit.kind !== "code" || exit.code !== 0) {
    return message(stderr, "execution_failed");
  }
  const out = await input.labelled(stdout);
  return out.ok
    ? { kind: "ok", tool: TOOL, result: out.value }
    : { kind: "unknown", tool: TOOL, reason: "output_not_captured" };
}

/**
 * Runs one script call as its own effect: the placement must sandbox, the budget must admit it, the
 * proposal must be this call exactly, and the gate decides it per call. A denial is refused
 * `script_denied`; any other settled view is the outcome.
 */
export async function scriptEffect(
  input: ScriptInput,
  options: CallOptions = {},
): Promise<Result<Omit<ScriptOutcome, "drafts">, Refusal>> {
  const { run } = input;
  const seams = [run?.gate, run?.context, run?.exec, run?.budget, run?.propose, run?.fence];
  if (seams.some((s) => s === undefined)) {
    return err(
      refuseSkill("seam_missing", "a script call runs under the run's gate, handle and budget", [
        "run",
      ]),
    );
  }
  const intent = intentOf(input);
  if (!intent.ok) {
    return intent;
  }
  if ((run.exec.capabilities?.isolation ?? "none") === "none") {
    return err(
      refuseSkill("sandbox_unavailable", "the placement does not sandbox the command", ["exec"]),
    );
  }
  const budget = await run.budget.admit(intent.value, options);
  if (!budget.ok) {
    return budget;
  }
  const proposal = await run.propose(intent.value);
  const isThisCall =
    proposal?.tool?.id === SKILL_SCRIPT_TOOL &&
    proposal.timeoutMs === intent.value.timeoutMs &&
    canon(proposal.spec) === canon(SKILL_SCRIPT_SPEC) &&
    canon(proposal.requirements) === canon([intent.value.requirement]);
  if (!isThisCall) {
    return err(
      refuseSkill(
        "script_invalid",
        "the proposal is the skill.script effect of exactly this call",
        ["propose"],
      ),
    );
  }
  const view = await run.gate.run(
    proposal,
    run.context,
    (permit) => attempt(input, intent.value, permit),
    options,
  );
  if (!view.ok) {
    return view;
  }
  return view.value.state === "settled_denied" || view.value.outcome.kind === "denied"
    ? err(refuseSkill("script_denied", "the decision point denied this call", ["decision"]))
    : ok({ intent: intent.value, view: view.value });
}
