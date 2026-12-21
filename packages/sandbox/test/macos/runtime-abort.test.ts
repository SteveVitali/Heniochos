import "./no-network.js";
// FIX.15 AC1 to AC6 (ADR-408): the runtime abort's classification and its one retry, over a fake child.
// The child is a scripted `Spawner` (the form `fakeProvider`'s `spawn` takes): each step writes its
// standard error and any standard output, then raises a signal or exits, answered in the form the
// backend gives a child's death. It keeps each call's command, request and signal. No process starts
// and no `sandbox-exec` runs, so no real abort is raised on the host.
import type { Id, Refusal } from "@heniochos/contracts";
import type {
  Command,
  ExecCompletion,
  ExecResult,
  InteractiveExec,
  WriteSet,
} from "@heniochos/contracts/compute";
import {
  type PlacementHandle,
  type SandboxAdmission,
  type SandboxCreateRequest,
  type SandboxHandle,
  type SandboxSessionRef,
  createSandbox,
} from "@heniochos/sandbox";
import { type MockInstance, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CLOCK,
  FENCE,
  PLATFORM,
  RUN,
  type Spawner,
  execRequest,
  fakeProvider,
  profile,
  recorder,
} from "../fakes.js";
import {
  RUNTIME_ABORT,
  type RuntimeAbort,
  abortedRows,
  retrying,
  retryingProvider,
} from "./runtime-abort.js";

type Step =
  | Refusal
  | {
      readonly out?: string;
      readonly err?: string;
      readonly exit: ExecCompletion["exit"];
      readonly writeSet?: WriteSet;
    };
const PLACEMENT = "placement-1" as Id<"placement">;
const ENVIRONMENT = {
  placement: PLACEMENT,
  names: [],
  credentialNames: [],
  exposures: [],
} as unknown as ExecCompletion["environment"];
const ECHO: Command = { kind: "argv", argv: ["/bin/echo", "ok"] };
const SIGABRT = { kind: "signal", signal: "SIGABRT" } as const;
const ABORT: Step = { err: `${RUNTIME_ABORT}\n`, exit: SIGABRT };
const ANSWER: Step = { out: "ok\n", exit: { kind: "code", code: 0 } };
const LINE_1 = `sandbox runtime abort (ADR-408): /bin/echo attempt 1 of 2 died SIGABRT with the runtime's assertion and no output; retried once`;
const LINE_2 = `sandbox runtime abort (ADR-408): /bin/echo attempt 2 of 2 died SIGABRT again; not retried, the case fails`;
const streamOf = (s: string) =>
  new ReadableStream<Uint8Array>({
    start: (c) => (s && c.enqueue(new TextEncoder().encode(s)), c.close()),
  });

/** One step's answer: a refusal as it is, else the completion a child's exit or death gives. */
const answerOf = (step: Step): ExecResult =>
  "kind" in step
    ? step
    : {
        kind: "completed",
        completion: {
          exit: step.exit,
          ms: 1,
          environment: ENVIRONMENT,
          ...(step.writeSet ? { writeSet: step.writeSet } : {}),
        },
        stdout: streamOf(step.out ?? ""),
        stderr: streamOf(step.err ?? ""),
      };
/** The fake child over `steps`, one per call, with each call and each answer it gave. */
function child(...steps: Step[]) {
  const calls: { command: Command; request: unknown; signal: AbortSignal | undefined }[] = [];
  const answers: ExecResult[] = [];
  const spawn: Spawner = async (command, request, signal) => {
    calls.push({ command, request, signal });
    const step = steps[calls.length - 1];
    if (!step) {
      throw new Error("the fake child has no step left");
    }
    answers.push(answerOf(step));
    return answers.at(-1) as ExecResult;
  };
  return { spawn, calls, answers };
}
const CREATE: SandboxCreateRequest = {
  run: RUN,
  placement: PLACEMENT,
  fence: FENCE,
  profile: profile(),
};
/** A placement handle the fake provider sets up over `spawn`, not yet retrying. */
async function placed(spawn: Spawner): Promise<PlacementHandle> {
  const p = fakeProvider({ spawn });
  const ref = (await p.create(CREATE)) as SandboxSessionRef;
  return (await p.setup(ref, CREATE)) as PlacementHandle;
}
/** A fake provider whose handles also carry an `interactive` seam, as the real backend's do. */
function serving(spawn: Spawner, interactive: InteractiveExec) {
  const p = fakeProvider({ spawn });
  const [setup, resume] = [p.setup.bind(p), p.resume.bind(p)];
  const seamed = (h: PlacementHandle | Refusal) => ("kind" in h ? h : { ...h, interactive });
  return Object.assign(p, {
    setup: async (...a: Parameters<typeof setup>) => seamed(await setup(...a)),
    resume: async (...a: Parameters<typeof resume>) => seamed(await resume(...a)),
  });
}
/** A result's exit (or refusal code) and both streams' text. */
async function read(r: ExecResult) {
  if (r.kind === "refused") {
    return { refused: r.code };
  }
  const [out, err] = [await new Response(r.stdout).text(), await new Response(r.stderr).text()];
  return { exit: r.completion.exit, out, err };
}

let warn: MockInstance<typeof console.warn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the sandbox runtime's abort, run once more beneath the core (FIX.15; ADR-408)", () => {
  it("runs the command once more at once after a classified abort, answers the retry, and keeps and prints the first attempt (AC1)", async () => {
    const c = child(ABORT, ANSWER);
    const seen: RuntimeAbort[] = [];
    const r = execRequest();
    const o = { signal: new AbortController().signal };
    const answer = await retrying(await placed(c.spawn), seen).exec(ECHO, r, o);
    expect(await read(answer)).toEqual({ exit: { kind: "code", code: 0 }, out: "ok\n", err: "" });
    expect(c.calls).toHaveLength(2);
    for (const call of c.calls) {
      expect(call.command).toBe(ECHO);
      expect(call.request).toBe(r);
      expect(call.signal).toBe(o.signal);
    }
    expect(seen).toEqual([
      {
        attempt: 1,
        placement: PLACEMENT,
        program: "/bin/echo",
        signal: "SIGABRT",
        stderr: RUNTIME_ABORT,
        startedAt: expect.any(Number) as number,
        endedAt: expect.any(Number) as number,
      },
    ]);
    expect(seen[0]?.startedAt).toBeLessThanOrEqual(seen[0]?.endedAt ?? 0);
    expect(warn.mock.calls).toEqual([[LINE_1]]);
  });

  it("returns a second abort as the handle answered it, never a third attempt (AC2)", async () => {
    const c = child(ABORT, ABORT, ANSWER);
    const seen: RuntimeAbort[] = [];
    const answer = await retrying(await placed(c.spawn), seen).exec(ECHO, execRequest());
    expect(await read(answer)).toEqual({ exit: SIGABRT, out: "", err: `${RUNTIME_ABORT}\n` });
    expect(c.calls).toHaveLength(2);
    expect(seen.map((s) => [s.attempt, s.program, s.stderr])).toEqual([
      [1, "/bin/echo", RUNTIME_ABORT],
      [2, "/bin/echo", RUNTIME_ABORT],
    ]);
    expect(warn.mock.calls).toEqual([[LINE_1], [LINE_2]]);
  });

  const LINE = `${RUNTIME_ABORT}\n`;
  const made: WriteSet = {
    method: "digest-diff",
    created: ["made.txt"],
    modified: [],
    deleted: [],
    modeChanged: [],
  };
  it.each<[string, Step, boolean?]>([
    ["(a) the program's own abort", { err: "my own abort\n", exit: SIGABRT }],
    ["(b) an abort without the line", { err: "", exit: SIGABRT }],
    ["(c) the line under SIGSEGV", { err: LINE, exit: { kind: "signal", signal: "SIGSEGV" } }],
    [
      "(c) the line under SIGKILL, a fence's kill",
      { err: LINE, exit: { kind: "signal", signal: "SIGKILL" } },
    ],
    ["(d) the line with output", { out: "x", err: LINE, exit: SIGABRT }],
    ["(e) the line after another line", { err: `x\n${LINE}`, exit: SIGABRT }],
    ["(f) the backend's own kill", { err: LINE, exit: { kind: "killed", by: "timeout" } }],
    ["(g) a shell's exit for its child's abort", { err: LINE, exit: { kind: "code", code: 134 } }],
    [
      "(h) a refusal",
      { kind: "refused", code: "stale_fence", reason: "a stale holder generation" },
    ],
    ["(i) a write", { err: LINE, exit: SIGABRT, writeSet: made }],
    ["(j) a stop", ABORT, true],
  ])("answers %s unchanged, once, keeping and printing nothing (AC3)", async (_, step, stop) => {
    const c = child(step, ANSWER);
    const seen: RuntimeAbort[] = [];
    const ac = new AbortController();
    if (stop) {
      ac.abort();
    }
    const answer = await retrying(await placed(c.spawn), seen).exec(ECHO, execRequest(), {
      signal: ac.signal,
    });
    const first = c.answers[0] as ExecResult;
    const exit = first.kind === "completed" ? first.completion.exit : null;
    const wasSigabrt = exit?.kind === "signal" && exit.signal === "SIGABRT";
    if (!wasSigabrt) {
      expect(answer).toBe(first);
    }
    const sent =
      "kind" in step
        ? { refused: step.code }
        : { exit: step.exit, out: step.out ?? "", err: step.err ?? "" };
    expect(await read(answer)).toEqual(sent);
    expect(c.calls).toHaveLength(1);
    expect(seen).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });

  const record = (over: Partial<RuntimeAbort> = {}): RuntimeAbort => ({
    attempt: 1,
    placement: PLACEMENT,
    program: "/bin/echo",
    signal: "SIGABRT",
    stderr: RUNTIME_ABORT,
    startedAt: 100,
    endedAt: 200,
    ...over,
  });
  const row = (id: string, at: number, over: { placement?: string; exited?: boolean } = {}) => ({
    id,
    placement: PLACEMENT,
    at,
    exited: true,
    ...over,
  });
  it.each<[string, ReturnType<typeof row>[], RuntimeAbort, string[]]>([
    [
      "exactly the record's own, beside the retry's and an earlier one",
      [row("before", 50), row("own", 150), row("retry", 250)],
      record(),
      ["own"],
    ],
    [
      "none for two exited executions inside the window",
      [row("own", 120), row("twin", 150)],
      record(),
      [],
    ],
    [
      "none for another placement's",
      [row("other", 150, { placement: "placement-2" })],
      record(),
      [],
    ],
    ["none for one outside the window", [row("late", 250)], record(), []],
    ["none for one that has not exited", [row("running", 150, { exited: false })], record(), []],
    ["none for an attempt-2 record", [row("own", 150)], record({ attempt: 2 }), []],
    [
      "the record's own beside the retry's at its endedAt",
      [row("own", 150), row("retry", 200)],
      record(),
      ["own"],
    ],
  ])("names %s (AC5)", (_, rows, seen, ids) => {
    expect(abortedRows(rows, [seen])).toEqual(ids);
  });

  it("runs the retry beneath the core's single-use guard, so the guard is asked once (AC4)", async () => {
    const c = child(ABORT, ANSWER);
    const asked: unknown[] = [];
    const used: unknown[] = [];
    const authorizations = {
      use: (a: unknown) => (asked.push(a), used.includes(a) ? "reused" : (used.push(a), null)),
    } as never;
    const p = fakeProvider({ spawn: c.spawn });
    const deps = { record: recorder().record, macos: p, platform: () => PLATFORM, clock: CLOCK };
    const sandbox = createSandbox({ run: RUN }, { ...deps, authorizations });
    // The composition harnesses' order: the core is built over the provider first, then it is patched.
    retryingProvider(p);
    const admission = (await sandbox.admit(profile())) as SandboxAdmission;
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    const answer = await handle.exec(ECHO, execRequest());
    expect(await read(answer)).toEqual({ exit: { kind: "code", code: 0 }, out: "ok\n", err: "" });
    expect(asked).toHaveLength(1);
    expect(c.calls).toHaveLength(2);
  });

  it("patches the provider itself, keeps its handles' other members, and never nests (AC6)", async () => {
    const interactive: InteractiveExec = { start: async () => ({ kind: "refused" }) as never };
    const c = child(ABORT, ABORT, ANSWER);
    const p = serving(c.spawn, interactive);
    const ref = (await p.create(CREATE)) as SandboxSessionRef;
    expect(retryingProvider(retryingProvider(p))).toBe(p);
    const handles = [await p.setup(ref, CREATE), await p.resume(ref)] as PlacementHandle[];
    for (const h of handles) {
      expect(h.interactive).toBe(interactive);
      expect(await h.writeFile("a.txt", new Uint8Array([1]))).toMatchObject({ kind: "written" });
      expect(await h.readFile("a.txt")).toMatchObject({ kind: "read", bytes: new Uint8Array([1]) });
    }
    const answer = (await handles[0]?.exec(ECHO, execRequest())) as ExecResult;
    expect((await read(answer)).exit).toEqual(SIGABRT);
    expect(c.calls).toHaveLength(2);
    const refusal = { kind: "refused", code: "capability_unsupported", reason: "none" } as Refusal;
    const refusing = retryingProvider(fakeProvider({ setup: refusal }));
    expect(await refusing.setup(ref, CREATE)).toBe(refusal);
    expect(() => retryingProvider(Object.freeze(fakeProvider()))).toThrow(TypeError);
  });
});
