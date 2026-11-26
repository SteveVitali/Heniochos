/**
 * The `ExecHandle` seam and the spawn-environment guard hook (SD-034, SD-176; ADR-054, ADR-055;
 * spec §4.1, §7.1; S2 §4.6, S4 §3.4), C0 slice: declared over the generated types of the records
 * they carry. A run's model-directed filesystem and shell effects execute only through an
 * `ExecHandle` (REQ-ARCH-102); `sandbox` and its backends implement it, and the broker and keystore
 * spawn under the same environment contract. Every call is a request and response, or a stream, so
 * the seam can cross a process boundary.
 */
import type { CallOptions } from "../cancellation.js";
import type {
  Command,
  Digest,
  ExecCompletion,
  ExecRequest,
  FileEntry,
  Refusal,
  RunRef,
  SandboxCapabilities,
  SpawnEnvironment,
  SpawnGuardVerdict,
  WorkspacePath,
} from "../generated/types.js";
import type { Id } from "../identity.js";
import type { ByteStream, EventStream } from "../streams.js";

/** A command's outcome: its recorded completion with its output streams, or a typed refusal (an unenforceable policy, a guard refusal, a stale fence). */
export type ExecResult =
  | {
      readonly kind: "completed";
      readonly completion: ExecCompletion;
      readonly stdout: ByteStream;
      readonly stderr: ByteStream;
    }
  | Refusal;
export type ReadFileResult =
  { readonly kind: "read"; readonly bytes: Uint8Array; readonly truncated: boolean } | Refusal;
/** A write's receipt: the file's digest after the write. With `expectPre`, a differing pre-image refuses and nothing is written. */
export type WriteFileResult = { readonly kind: "written"; readonly post: Digest } | Refusal;

/**
 * A handle on one placement's workspace. Its capability record states what its backend claims to
 * enforce; the probe re-checks each claim at admission, and an unenforceable requirement refuses.
 * Background processes, snapshots, terminals and port exposure are later slices.
 */
export interface ExecHandle {
  readonly placement: Id<"placement">;
  readonly capabilities: SandboxCapabilities;
  /** Runs one command under its spawn environment and holder generation. */
  exec(command: Command, request: ExecRequest, options?: CallOptions): Promise<ExecResult>;
  readFile(
    path: WorkspacePath,
    options?: CallOptions & { readonly maxBytes?: number },
  ): Promise<ReadFileResult>;
  writeFile(
    path: WorkspacePath,
    bytes: Uint8Array,
    options?: CallOptions & { readonly mode?: number; readonly expectPre?: Digest },
  ): Promise<WriteFileResult>;
  /** The entries under `path`; with `digests`, each file's digest (the digest-diff write-set source). */
  list(
    path: WorkspacePath,
    options?: CallOptions & { readonly recursive?: boolean; readonly digests?: boolean },
  ): EventStream<FileEntry>;
  close(): Promise<void>;
}

/**
 * One long-lived command a placement started (T82, ADR-270): its standard input, its output as it
 * arrives, its one exit and its stop. An MCP stdio server is such a peer, so it cannot run as an
 * `ExecHandle` command, which takes no input and answers at exit.
 */
export interface InteractiveCommand {
  /** Writes `bytes` to the command's standard input, in order; refused once the command has exited. */
  write(bytes: Uint8Array, options?: CallOptions): Promise<void>;
  /** Standard output as it arrives, closed at exit. */
  readonly stdout: ByteStream;
  /** Standard error as it arrives, closed at exit. */
  readonly stderr: ByteStream;
  /** Settles once with the command's recorded completion, its environment record among it. */
  readonly exit: Promise<ExecCompletion>;
  /** Stops the command by its request's stop kind; `exit` then settles. Later calls are no-ops. */
  kill(): Promise<void>;
}
/** A started command, or the typed refusal that started nothing (an unenforceable profile, a guard refusal, a stale fence). */
export type InteractiveStart =
  { readonly kind: "started"; readonly command: InteractiveCommand } | Refusal;
/**
 * The sandbox seam for long-lived commands, beside `ExecHandle` on the same placement: the same
 * profile, spawn environment, guard and fence, with standard input open (T82; ADR-270). A placement
 * that offers none refuses an MCP stdio server; the macOS backend implements it (T82a).
 */
export interface InteractiveExec {
  start(command: Command, request: ExecRequest, options?: CallOptions): Promise<InteractiveStart>;
}

/** What the guard knows besides the environment: the run, the placement and the names a `process-env` exposure grant admits. */
export interface SpawnGuardContext {
  readonly run: RunRef;
  readonly placement: Id<"placement">;
  readonly exposures: SpawnEnvironment["exposures"];
}

/**
 * The spawn-environment guard hook: synchronous and pure over the merged environment (the allowlist,
 * then the placement's credential environment). It refuses a value equal to a bound secret by the
 * broker's per-run keyed fingerprint, or matching a credential pattern, unless an exposure grant
 * admits that name (REQ-SEC-409); a verdict names variables, never values.
 */
export type SpawnGuard = (
  env: Readonly<Record<string, string>>,
  context: SpawnGuardContext,
) => SpawnGuardVerdict;
