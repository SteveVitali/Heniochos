/**
 * The headless client's process entry (D-T96b-3; ADR-399): `runHeadlessProcess` binds `runHeadless` to
 * the one process its embedder hands it, as the shipped `bin` does.
 * - **The triggers.** The process's SIGINT and SIGTERM, and its stdout's broken pipe (`EPIPE`), are
 *   reported through `HeadlessIO.triggers`, whose alarm is the host's timer; the client installs
 *   nothing itself. `--wait-ms` reaches the dispatcher through the command line.
 * - **The pipes.** Stdin is the prompt (`--prompt-file -`); each record is written to stdout and
 *   awaited, and each diagnostic to stderr.
 * - **The start.** The engine starts through `entry.start` over `entry.host` and the operator's
 *   configuration. With no reference-agent configuration handed, it is read from the
 *   installation's `trust/reference-agent.json`, which binds the production `identity` and `run`
 *   (ADR-404); with no document the configuration stands as handed. A configuration that names no production
 *   `identity`, `run` or `fetch` binding, or no configuration of the reference agent, is refused
 *   `config_invalid` at that path before any
 *   engine starts: no fallback, default or stub stands in (worker ruling 1 for T100e, point 2). A start
 *   refusal writes T96's records, a diagnostic and the result, and exits by `exitCodeOf`: 2 for the
 *   configuration's refusals, 3 for any other.
 * - **The exit** is the result's `exitCode`, once its writes have settled.
 * It reads no process member itself: the process is its embedder's argument.
 */
import { contracts, kernel } from "@heniochos/sdk";
import type { ReferenceBindings, ReferenceConfig, ReferenceEngine } from "./engine.js";
import type { HeadlessTrigger } from "./headless-dispatch.js";
import { type OperationSummary, exitCodeOf, usageOf, verificationOf } from "./headless-exit.js";
import { createOutput } from "./headless-output.js";
import { formatOf } from "./headless-request.js";
import { type HeadlessIO, runHeadless } from "./headless.js";
import { configuredStart } from "./production.js";

/** One of the process's writable pipes: written with a completion callback, its errors observed. */
export interface HeadlessPipe {
  write(text: string, done: (error?: Error | null) => void): unknown;
  on(event: "error", listener: (error: Error & { readonly code?: string }) => void): unknown;
}
/** The process the entry binds: its command line, its pipes, its two signals and its exit. */
export interface HeadlessProcess {
  /** The whole command line: the client reads the words after the program and its script. */
  readonly argv: readonly string[];
  readonly stdin: AsyncIterable<Uint8Array>;
  readonly stdout: HeadlessPipe;
  readonly stderr: HeadlessPipe;
  on(signal: "SIGINT" | "SIGTERM", listener: () => void): unknown;
  off(signal: "SIGINT" | "SIGTERM", listener: () => void): unknown;
  exit(code: number): unknown;
}
/** The production bindings the operator's configuration supplies; the entry supplies the host. */
export type HeadlessBindings = Pick<ReferenceBindings, "fetch" | "identity" | "run">;
/** The operator's configuration of the entry: the reference agent's, and the bindings it names. */
export interface HeadlessConfiguration {
  readonly config?: ReferenceConfig;
  readonly bindings?: Partial<HeadlessBindings>;
}
/** What the `bin` hands the binding: `createReferenceEngine`, `createCompositionHost()` and the configuration. */
export interface HeadlessEntry {
  readonly start: (
    config: ReferenceConfig,
    bindings: ReferenceBindings,
  ) => Promise<contracts.Result<ReferenceEngine, contracts.Refusal>>;
  readonly host: ReferenceBindings["host"];
  readonly configuration: HeadlessConfiguration;
}
const SIGNALS = ["SIGINT", "SIGTERM"] as const;
/** The production bindings the start requires, in the order it checks them. */
const REQUIRED = ["identity", "run", "fetch"] as const;
/** The start refusals that name the configuration: an invalid invocation's exit. */
const INVALID: readonly string[] = ["config_invalid", "seam_missing"];

/** Runs one headless invocation over `proc` and exits it with the result's code, which it returns. */
export async function runHeadlessProcess(
  proc: HeadlessProcess,
  entry: HeadlessEntry,
): Promise<number> {
  const argv = proc.argv.slice(2);
  let fire: ((trigger: HeadlessTrigger) => void) | undefined;
  const broken = (e: { readonly code?: string } | null | undefined) =>
    e?.code === "EPIPE" && fire?.("pipe");
  proc.stdout.on("error", broken);
  const writer = (pipe: HeadlessPipe, isStdout: boolean) => (text: string) =>
    new Promise<void>((resolve, reject) =>
      pipe.write(text, (e) => {
        if (e && isStdout) {
          broken(e as { readonly code?: string });
          reject(e);
        } else {
          resolve();
        }
      }),
    );
  const io: HeadlessIO = {
    stdout: writer(proc.stdout, true),
    stderr: writer(proc.stderr, false),
    clock: contracts.systemClock,
    triggers: {
      bind(f) {
        fire = f;
        const on = SIGNALS.map((s) => [s, () => f(s)] as const);
        on.forEach(([s, h]) => proc.on(s, h));
        return () => {
          fire = undefined;
          on.forEach(([s, h]) => proc.off(s, h));
        };
      },
      timer: kernel.hostTimer,
    },
  };
  const started = await startOf(entry);
  const code = started.ok
    ? (await runHeadless(started.value, argv, { stdin: proc.stdin }, io)).exitCode
    : await refusedAtStart(argv, io, started.error);
  proc.exit(code);
  return code;
}

/** The engine `entry` starts, or the refusal of its configuration before any engine starts. */
async function startOf(
  entry: HeadlessEntry,
): Promise<contracts.Result<ReferenceEngine, contracts.Refusal>> {
  // With no configuration in code, the operator's document configures the start (FIX.11a; ADR-404).
  const configured =
    entry.configuration.config === undefined
      ? configuredStart(entry.host, entry.configuration)
      : contracts.ok(entry.configuration);
  if (!configured.ok) {
    return configured;
  }
  const { config, bindings = {} } = configured.value;
  const missing = REQUIRED.find((k) => bindings[k] === undefined);
  const why = (path: string[], what: string) =>
    contracts.err(
      contracts.refusal("config_invalid", `the operator's configuration names no ${what}`, path),
    );
  if (missing !== undefined) {
    return why(["bindings", missing], `production ${missing} binding`);
  }
  if (config === undefined) {
    return why(["config"], "configuration of the reference agent");
  }
  return entry.start(config, { ...(bindings as HeadlessBindings), host: entry.host });
}
/** Writes a start refusal's diagnostic and result, T96's records, and returns its exit code. */
async function refusedAtStart(
  argv: readonly string[],
  io: HeadlessIO,
  r: contracts.Refusal,
): Promise<number> {
  const out = createOutput(formatOf(argv), io, false);
  const operation: OperationSummary = {
    status: INVALID.includes(r.code) ? "invalid" : "refused",
    refusal: { code: r.code, reason: r.reason, ...(r.path ? { path: r.path } : {}) },
  };
  await out.diagnose(r.code);
  const result = await out.end((complete) => ({
    operation,
    observed: "not_admitted",
    verification: verificationOf(undefined, false),
    usage: usageOf(undefined),
    content: [],
    outputComplete: complete,
    exitCode: exitCodeOf({
      operation: operation.status,
      observed: "not_admitted",
      outputComplete: complete,
    }),
  }));
  return result.exitCode;
}
