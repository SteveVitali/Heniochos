// T82a AC2 (REQ-SEC-300; ADR-272): the core passes T82's `InteractiveExec` through, as the handle's
// `interactive`, over a fake local backend whose placement handle serves it. A long-lived start passes
// every check `exec` passes there, by the same pre-checks and with `exec`'s code for each: a closed
// handle, a file-only placement, the caller's authorization present and unexpired, no credential in the
// argv or the environment, no name in both the allowlist and the credential environment, the spawn
// guard, and the decision point's guard last, so a single-use authorization is consumed only by a start
// that passed the rest. A start that passes reaches the backend once; `start` and `features()` answer
// as before. The real backend's case is `session.core-admission` in test/macos/cases.ts.
import { type Refusal, fakeCredential } from "@heniochos/contracts";
import type { Command, ExecCompletion, InteractiveExec } from "@heniochos/contracts/compute";
import {
  type PlacementHandle,
  type SandboxAdmission,
  type SandboxHandle,
  createSandbox,
} from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import {
  CLOCK,
  FENCE,
  PLATFORM,
  RUN,
  authorization,
  execRequest,
  fakeProvider,
  profile,
  recorder,
} from "./fakes.js";

const ECHO: Command = { kind: "argv", argv: ["echo", "hello"] };
const COMPLETION = {
  ms: 1,
  environment: { placement: "placement-1", names: [], credentialNames: [], exposures: [] },
  exit: { kind: "code", code: 0 },
} as unknown as ExecCompletion;
const closedStream = () => new ReadableStream<Uint8Array>({ start: (c) => c.close() });

/** The fake provider with its placement handles serving `interactive` (or not), and every start that reached it. */
function sessions(options: Parameters<typeof fakeProvider>[0] & { readonly serve?: boolean } = {}) {
  const base = fakeProvider(options);
  const starts: Command[] = [];
  const interactive: InteractiveExec = {
    start: async (command) => {
      starts.push(command);
      return {
        kind: "started",
        command: {
          write: async () => undefined,
          stdout: closedStream(),
          stderr: closedStream(),
          exit: Promise.resolve(COMPLETION),
          kill: async () => undefined,
        },
      };
    },
  };
  const serve = (h: PlacementHandle | Refusal): PlacementHandle | Refusal =>
    "kind" in h || options.serve === false ? h : { ...h, interactive };
  const backend = {
    ...base,
    setup: async (...a: Parameters<typeof base.setup>) => serve(await base.setup(...a)),
    resume: async (...a: Parameters<typeof base.resume>) => serve(await base.resume(...a)),
  };
  return { backend, starts };
}

async function handleOver(
  options: Parameters<typeof sessions>[0] = {},
  deps: Partial<Parameters<typeof createSandbox>[1]> = {},
) {
  const s = sessions(options);
  const sandbox = createSandbox(
    { run: RUN },
    {
      record: recorder().record,
      macos: s.backend,
      platform: () => PLATFORM,
      clock: CLOCK,
      ...deps,
    },
  );
  const admission = (await sandbox.admit(profile())) as SandboxAdmission;
  const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
  return { handle, starts: s.starts };
}
/** The code `exec` and `interactive.start` each answer for the same command and request. */
async function codes(handle: SandboxHandle, command: Command, request = execRequest()) {
  const one = await handle.exec(command, request);
  const started = await handle.interactive.start(command, request);
  return [
    one.kind === "refused" ? one.code : one.kind,
    started.kind === "refused" ? started.code : started.kind,
  ];
}

describe("the core's pass-through of long-lived commands (AC2)", () => {
  it("passes a start that passes every check to the backend's interactive seam, once", async () => {
    const { handle, starts } = await handleOver();
    const r = await handle.interactive.start(ECHO, execRequest());
    expect(r.kind).toBe("started");
    expect(starts).toEqual([ECHO]);
  });

  it("refuses on a closed handle, with nothing started", async () => {
    const { handle, starts } = await handleOver();
    await handle.close();
    expect(await codes(handle, ECHO)).toEqual(["handle_closed", "handle_closed"]);
    expect(starts).toEqual([]);
  });

  it("refuses on a file-only placement, with nothing started", async () => {
    const { handle, starts } = await handleOver({ access: "file-only" });
    expect(await codes(handle, ECHO)).toEqual(["exec_not_capable", "exec_not_capable"]);
    expect(starts).toEqual([]);
  });

  it("refuses without the caller's authorization, or with an expired one", async () => {
    const { handle, starts } = await handleOver();
    const { authorization: _, ...bare } = execRequest();
    expect(await codes(handle, ECHO, bare as never)).toEqual(["unauthorized", "unauthorized"]);
    const expired = execRequest({ authorization: authorization("1970-01-01T00:00:00.000Z") });
    expect(await codes(handle, ECHO, expired)).toEqual(["unauthorized", "unauthorized"]);
    expect(starts).toEqual([]);
  });

  it("refuses a credential in the argv or the environment, and a name in both the allowlist and the credential environment", async () => {
    const { handle, starts } = await handleOver();
    const key = fakeCredential("anthropic-api-key", 2);
    expect(await codes(handle, { kind: "argv", argv: ["echo", key] })).toEqual([
      "credential_in_argv",
      "credential_in_argv",
    ]);
    const shaped = execRequest({ environment: { allowlist: { TOKEN: key }, exposures: [] } });
    expect(await codes(handle, ECHO, shaped)).toEqual([
      "credential_pattern_in_environment",
      "credential_pattern_in_environment",
    ]);
    const credentials = {
      placement: "placement-1",
      run: RUN,
      routeToken: "route-token-0123456789",
      routes: {},
      env: { HOME_DIR: "/fixture" },
      expiresAt: "1970-01-01T00:01:00.000Z",
    };
    const both = execRequest({
      environment: { allowlist: { HOME_DIR: "/w" }, credentials, exposures: [] } as never,
    });
    expect(await codes(handle, ECHO, both)).toEqual(["env_name_conflict", "env_name_conflict"]);
    expect(starts).toEqual([]);
  });

  it("defers to the spawn guard when one is given", async () => {
    const guard = (env: Readonly<Record<string, string>>) =>
      env.BOUND
        ? ({
            kind: "refused",
            code: "secret_in_environment",
            names: ["BOUND"],
            reason: "a bound secret's fingerprint",
          } as const)
        : ({ kind: "admitted", record: {} } as never);
    const { handle, starts } = await handleOver({}, { guard });
    const bound = execRequest({ environment: { allowlist: { BOUND: "opaque" }, exposures: [] } });
    expect(await codes(handle, ECHO, bound)).toEqual([
      "secret_in_environment",
      "secret_in_environment",
    ]);
    expect(starts).toEqual([]);
  });

  it("asks the decision point's guard last, so a single-use authorization is used once, and only by a start that passed the rest", async () => {
    const used: unknown[] = [];
    const authorizations = {
      use: (a: unknown) => (used.includes(a) ? "reused" : (used.push(a), null)),
    } as never;
    const { handle, starts } = await handleOver({}, { authorizations });
    const request = execRequest();
    const key = fakeCredential("anthropic-api-key", 3);
    const early = await handle.interactive.start({ kind: "argv", argv: ["echo", key] }, request);
    expect(early.kind === "refused" && early.code).toBe("credential_in_argv");
    expect(used).toEqual([]);
    expect((await handle.interactive.start(ECHO, request)).kind).toBe("started");
    const again = await handle.interactive.start(ECHO, request);
    expect(again).toMatchObject({
      kind: "refused",
      code: "unauthorized",
      path: ["request", "authorization", "reused"],
    });
    expect(starts).toEqual([ECHO]);
  });

  it("refuses a start on a backend that serves no long-lived command", async () => {
    const { handle } = await handleOver({ serve: false });
    expect(await handle.interactive.start(ECHO, execRequest())).toMatchObject({
      kind: "refused",
      code: "capability_unsupported",
      path: ["interactive"],
    });
  });

  it("keeps start's background-start refusal and the features it answers", async () => {
    const { handle, starts } = await handleOver();
    expect(handle.features().start).toEqual({
      kind: "n/a",
      reason: "background processes are a later slice",
    });
    expect(await handle.start(ECHO)).toMatchObject({
      kind: "refused",
      code: "capability_unsupported",
      path: ["start"],
    });
    expect(starts).toEqual([]);
  });
});
