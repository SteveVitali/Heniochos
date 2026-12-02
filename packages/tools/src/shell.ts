/**
 * The `shell` built-in (REQ-KRN-430, REQ-POS-211, REQ-SEC-409; SD-139; ADR-239; K3 §6.4, :1249). One
 * command per call through the injected `ExecHandle`, under the default-on sandbox: `argv` runs with no
 * shell, and `command` runs under `/bin/sh -c` inside the sandbox. The child gets the configured
 * environment allowlist and nothing else: no value is read from the harness process or from a
 * workspace file, so a `.env` is never a credential source. The stop is hard, at the clamped timeout,
 * and a non-zero exit is data. The class is `irreversible` unless the classifier proves an `argv` form
 * of `READONLY_COMMAND_FORMS`, the one list `heniochos/preset/readonly-commands@1` also reads.
 */
import type { JsonObject, JsonSchema } from "@heniochos/contracts";
import { type CapabilityRequirement, READONLY_COMMAND_FORMS } from "@heniochos/contracts/authority";
import type { Command, ExecRequest } from "@heniochos/contracts/compute";
import type { CallConcurrency } from "@heniochos/contracts/harness";
import type { EffectClass } from "@heniochos/contracts/run";
import type { BuiltinContext } from "./coding.js";
import { EXCLUSIVE } from "./concurrency.js";
import type { ToolRun } from "./dispatch.js";
import { drain, workspacePath } from "./files.js";
import { resolvePath } from "./requirements.js";
import { presenterOf } from "./spill.js";

/** The program a `command` call runs, its commands opaque to authority (K3:1244; `coding@1` grants it). */
export const SHELL_PROGRAM = "/bin/sh";
/** K3 §6.4's shell timeouts: 120 s by default, 30 minutes at most. */
export const SHELL_TIMEOUT_MS = Object.freeze({ default: 120_000, max: 1_800_000 });
const word = { type: "string", minLength: 1, maxLength: 4096 } as const;
export const SHELL_SCHEMA: JsonSchema = Object.freeze({
  type: "object",
  properties: {
    argv: { type: "array", items: word, minItems: 1, maxItems: 1024 },
    command: { type: "string", minLength: 1, maxLength: 16_384 },
    cwd: word,
    timeoutMs: { type: "integer", minimum: 1 },
  },
  oneOf: [{ required: ["argv"] }, { required: ["command"] }],
  additionalProperties: false,
}) as unknown as JsonSchema;

const argvOf = (args: JsonObject): readonly string[] | undefined =>
  Array.isArray(args.argv) && args.argv.every((w) => typeof w === "string")
    ? (args.argv as readonly string[])
    : undefined;

/**
 * Whether `argv` is one of the read-only forms: it starts with a form's words, as spelled, and no later
 * word is, or begins with, one the form excludes (`find`'s `-exec` and `-delete`, so `-execdir` too).
 * An `argv` has no redirection, pipe or substitution, because it never meets a shell.
 */
export function readOnlyForm(argv: readonly string[]): boolean {
  return READONLY_COMMAND_FORMS.some(
    (f) =>
      f.argv.every((w, i) => argv[i] === w) &&
      !argv.slice(f.argv.length).some((w) => (f.without ?? []).some((x) => w.startsWith(x))),
  );
}
/** The call's class: `observe` only for a proven read-only `argv`; a `command` string is opaque, so `irreversible`. */
export function classifyShell(args: JsonObject): EffectClass {
  const argv = argvOf(args);
  return argv !== undefined && readOnlyForm(argv) ? "observe" : "irreversible";
}
/** A read-only call shares with other reads; any other call is exclusive on everything (K3 §6.1). */
export const shellConcurrency = (args: JsonObject): CallConcurrency =>
  classifyShell(args) === "observe" ? { mode: "shared", keys: ["*-read"] } : EXCLUSIVE;

/**
 * The call's one `exec` requirement in `authority`'s normal form: an `argv` is one command word for
 * word under its own program (T29's `decomposeArgv`), and a `command` is `/bin/sh` with opaque
 * commands, which only an opaque grant matches. The working directory resolves under the root.
 */
export function shellRequirement(root: string, args: JsonObject): CapabilityRequirement {
  const argv = argvOf(args);
  const cwd = resolvePath(root, typeof args.cwd === "string" ? args.cwd : ".");
  return {
    kind: "exec",
    scope: {
      program: argv?.[0] ?? SHELL_PROGRAM,
      commands: argv ? [argv.map((w) => [w])] : "opaque",
      cwd: { include: [cwd], except: [] },
      network: "none",
      pty: false,
    },
  } as CapabilityRequirement;
}

/**
 * One `shell` call through the call's `ExecHandle`: the allowlisted environment and nothing else, a
 * hard stop at the clamped timeout, stdout and stderr labelled under the budget, and the exit code as
 * data. A refusal (an unenforceable sandbox, a guard verdict, a stale fence) is `sandbox_refused`.
 */
export async function runShell(
  ctx: BuiltinContext,
  args: JsonObject,
  timeoutMs: number,
): Promise<ToolRun> {
  const argv = argvOf(args);
  const cwd = workspacePath(ctx.root, typeof args.cwd === "string" ? args.cwd : ".");
  if (cwd === undefined) {
    return {
      kind: "error",
      errorClass: "sandbox_refused",
      message: "the working directory is outside the workspace",
    };
  }
  const command: Command = argv
    ? { kind: "argv", argv }
    : { kind: "shell", script: typeof args.command === "string" ? args.command : "" };
  const request: ExecRequest = {
    cwd,
    fence: ctx.fence,
    stop: "hard",
    timeoutMs,
    environment: { allowlist: { ...ctx.environment }, exposures: [] },
    writeSet: "none",
    ...(ctx.authorization ? { authorization: ctx.authorization } : {}),
  };
  const r = await ctx.exec.exec(command, request, ctx.options);
  if (r.kind === "refused") {
    return { kind: "error", errorClass: "sandbox_refused", message: `${r.code}: ${r.reason}` };
  }
  const [out, err] = await Promise.all([drain(r.stdout), drain(r.stderr)]);
  const exit = r.completion.exit;
  if (exit.kind === "killed" && exit.by === "timeout") {
    return { kind: "timeout", acknowledged: true };
  }
  const status =
    exit.kind === "code"
      ? `[exit code ${exit.code}]`
      : exit.kind === "signal"
        ? `[killed by signal ${exit.signal}]`
        : `[stopped by the ${exit.by}]`;
  const text = [out, ...(err === "" ? [] : [`[stderr]\n${err}`]), status]
    .filter((s) => s !== "")
    .map((s) => (s.endsWith("\n") ? s.slice(0, -1) : s))
    .join("\n");
  const shown = await presenterOf(ctx)(text, ctx.budget, ctx.spill);
  return {
    kind: "result",
    content: shown.text,
    structured: exit.kind === "code" ? { exitCode: exit.code } : { exit: exit.kind },
    spill: shown.spill,
  };
}
