// FIX.15 (ADR-408): the macOS sandbox runtime's abort, classified and run once more, in the real-backend
// test harnesses only. Under host load the OS sandbox runtime sometimes aborts a sandboxed command
// before its program answers: the command dies by SIGABRT with the runtime's one assertion line as its
// whole standard error. `retrying` runs that one command once more, at once, through the same placement
// handle, so beneath the sandbox core's single-use guard; `retryingProvider` patches a provider's own
// `setup` and `resume` in place, since a core keeps the provider it was built with. Each such attempt is
// kept and printed, and a second abort is returned as the handle answered it, so its case fails as it
// did. Only types are imported, from public entry points, so the sandbox kit's S1 holds.
import type { CallOptions, Refusal } from "@heniochos/contracts";
import type { Command, ExecRequest, ExecResult } from "@heniochos/contracts/compute";
import type { PlacementHandle, SandboxProvider } from "@heniochos/sandbox";

/** The OS sandbox runtime's own assertion line, exactly as the run ledgers keep it; never a pattern. */
export const RUNTIME_ABORT =
  "Assertion failed: (bytes_end <= buffer_end), function is_interned, file intern.c, line 63.";

/**
 * One kept attempt that died by the runtime's abort: the program only (`argv[0]`, or `/bin/sh` for a
 * shell command), never the rest of the command, its environment or its output. `startedAt` is
 * `Date.now()` before the attempt and `endedAt` as its answer arrives, in epoch milliseconds.
 */
export interface RuntimeAbort {
  readonly attempt: 1 | 2;
  readonly placement: string;
  readonly program: string;
  readonly signal: "SIGABRT";
  readonly stderr: string;
  readonly startedAt: number;
  readonly endedAt: number;
}

/** One execution as the backend's fence registry reads it back: the fields `abortedRows` matches. */
interface RegistryRow {
  readonly id: string;
  readonly placement: string;
  readonly at: number;
  readonly exited: boolean;
}

const LINES = {
  1: "attempt 1 of 2 died SIGABRT with the runtime's assertion and no output; retried once",
  2: "attempt 2 of 2 died SIGABRT again; not retried, the case fails",
} as const;

const streamOf = (bytes: Uint8Array) =>
  new ReadableStream<Uint8Array>({
    start: (controller) => (bytes.length > 0 && controller.enqueue(bytes), controller.close()),
  });
const bytesOf = async (stream: ReadableStream<Uint8Array>) =>
  new Uint8Array(await new Response(stream).arrayBuffer());
const programOf = (command: Command) =>
  command.kind === "argv" ? (command.argv[0] ?? "") : "/bin/sh";
const bound = (target: object, key: string | symbol): unknown => {
  const value: unknown = Reflect.get(target, key, target);
  return typeof value === "function" ? (value as () => unknown).bind(target) : value;
};

/**
 * Whether `result` is the runtime's abort: completed by SIGABRT, with no standard output, standard
 * error exactly `RUNTIME_ABORT` with at most one trailing newline, and no path in any write set. Only a
 * SIGABRT result's streams are read, and `result` is then a copy over fresh streams of the same bytes;
 * any other result is returned untouched, its streams unread.
 */
export async function classify(
  result: ExecResult,
): Promise<{ readonly result: ExecResult; readonly abort: boolean }> {
  const exit = result.kind === "completed" ? result.completion.exit : null;
  const isSigabrt = exit?.kind === "signal" && exit.signal === "SIGABRT";
  if (result.kind !== "completed" || !isSigabrt) {
    return { result, abort: false };
  }
  const [out, err] = await Promise.all([bytesOf(result.stdout), bytesOf(result.stderr)]);
  const text = new TextDecoder().decode(err);
  const sets = result.completion.writeSet;
  const wrote = sets ? [sets.created, sets.modified, sets.deleted, sets.modeChanged].flat() : [];
  const isAbort =
    out.length === 0 && wrote.length === 0 && [RUNTIME_ABORT, `${RUNTIME_ABORT}\n`].includes(text);
  return { result: { ...result, stdout: streamOf(out), stderr: streamOf(err) }, abort: isAbort };
}

/**
 * `handle`, its `exec` running a command once more, at once, with the same command, request and
 * options, when the first attempt is the runtime's abort and its stop is not already aborted. Each such
 * attempt is pushed to `seen` and printed with `console.warn`; the second answer is returned as it is.
 * Every other member passes through, bound to `handle`.
 */
export function retrying<H extends PlacementHandle>(handle: H, seen: RuntimeAbort[]): H {
  const run = async (
    attempt: 1 | 2,
    command: Command,
    request: ExecRequest,
    options?: CallOptions,
  ) => {
    const startedAt = Date.now();
    const answer = await handle.exec(command, request, options);
    const endedAt = Date.now();
    const { result, abort } = await classify(answer);
    const isAbort = abort && options?.signal?.aborted !== true;
    if (isAbort) {
      const program = programOf(command);
      const placement = handle.placement;
      seen.push({
        attempt,
        placement,
        program,
        signal: "SIGABRT",
        stderr: RUNTIME_ABORT,
        startedAt,
        endedAt,
      });
      console.warn(`sandbox runtime abort (ADR-408): ${program} ${LINES[attempt]}`);
    }
    return { result, isAbort };
  };
  const exec = async (command: Command, request: ExecRequest, options?: CallOptions) => {
    const first = await run(1, command, request, options);
    return first.isAbort ? (await run(2, command, request, options)).result : first.result;
  };
  return new Proxy(handle, { get: (target, key) => (key === "exec" ? exec : bound(target, key)) });
}

const PATCHED = new WeakSet<SandboxProvider>();

/**
 * `provider` itself, its own `setup` and `resume` replaced in place so each answers its handle through
 * `retrying` (a refusal untouched), for a core built over it before its first open. A frozen provider
 * throws; one already patched is returned as it is, so the retries never nest. `seen` defaults to a
 * list no one reads, the printed line then the only record.
 */
export function retryingProvider<P extends SandboxProvider>(
  provider: P,
  seen: RuntimeAbort[] = [],
): P {
  if (PATCHED.has(provider)) {
    return provider;
  }
  const setup = provider.setup.bind(provider);
  const resume = provider.resume.bind(provider);
  const through = (answer: PlacementHandle | Refusal) =>
    "kind" in answer ? answer : retrying(answer, seen);
  const patch: Pick<SandboxProvider, "setup" | "resume"> = {
    setup: async (reference, request, options) => through(await setup(reference, request, options)),
    resume: async (reference, options) => through(await resume(reference, options)),
  };
  Object.assign(provider, patch);
  PATCHED.add(provider);
  return provider;
}

/**
 * The ids of the registry's executions that were retried attempts: for each attempt-1 record, the one
 * exited execution of its placement whose `at` lies in `[startedAt, endedAt)`. The window is half-open
 * because the retry's own `starting` row can share `endedAt`'s millisecond; none or more than one in
 * it names none, so a count fails visibly beside the printed line.
 */
export function abortedRows(rows: readonly RegistryRow[], seen: readonly RuntimeAbort[]): string[] {
  return seen.flatMap((record) => {
    const inside = rows.filter(
      (row) =>
        row.placement === record.placement &&
        row.exited &&
        row.at >= record.startedAt &&
        row.at < record.endedAt,
    );
    const [only, ...more] = inside;
    return record.attempt === 1 && only && more.length === 0 ? [only.id] : [];
  });
}
