// T46 AC1, AC2 and part of AC4 (REQ-POS-503, REQ-SEC-500, REQ-POS-623, REQ-SCOPE-111, -310): the
// ExecHandle contract over a fake local backend. Creation is lazy, attach is by reference, the
// reference is recorded before any fallible setup step and survives a failing one, exit codes are
// data, refusals are typed transient or permanent, file-only versus execution-capable is declared, a
// command runs only with the caller's authorization, and every unsupported operation is a typed
// refusal with its n/a reason. Close tears the placement down (the design row governs run end).
import { fakeCredential } from "@heniochos/contracts";
import {
  type Sandbox,
  type SandboxAdmission,
  type SandboxHandle,
  SANDBOX_FEATURES,
  createSandbox,
  refusalClass,
} from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import {
  CLOCK,
  FENCE,
  PLATFORM,
  RUN,
  authorization,
  decode,
  execRequest,
  fakeProvider,
  profile,
  recorder,
} from "./fakes.js";

const ECHO = { kind: "argv", argv: ["echo", "hello"] } as const;

async function admitted(options: Parameters<typeof fakeProvider>[0] = {}, rec = recorder()) {
  const backend = fakeProvider(options);
  const sandbox: Sandbox = createSandbox(
    { run: RUN },
    { record: rec.record, macos: backend, platform: () => PLATFORM, clock: CLOCK },
  );
  const admission = (await sandbox.admit(profile())) as SandboxAdmission;
  expect((admission as { kind?: string }).kind).toBeUndefined();
  return { backend, sandbox, admission, rec };
}

describe("the ExecHandle contract (REQ-POS-503, REQ-SEC-500)", () => {
  it("creates the placement lazily: no backend call until the first operation", async () => {
    const { backend, sandbox, admission } = await admitted();
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    expect(backend.calls).toEqual(["probe"]);
    expect(handle.reference()).toBeNull();
    const r = await handle.exec(ECHO, execRequest());
    expect(backend.calls).toEqual(["probe", "create", "setup", "exec"]);
    expect(r.kind === "completed" && (await decode(r.stdout))).toBe("hello\n");
  });

  it("records the reference before the fallible setup, and a failed setup leaves it recorded and attachable", async () => {
    const { backend, sandbox, admission, rec } = await admitted({
      setup: { kind: "refused", code: "backend_unreachable", reason: "the helper did not start" },
    });
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    const r = await handle.exec(ECHO, execRequest());
    expect(r.kind === "refused" && [r.code, refusalClass(r)]).toEqual([
      "backend_unreachable",
      "transient",
    ]);
    const ref = rec.facts.findIndex((f) => f.kind === "reference");
    expect(ref).toBeGreaterThan(-1);
    expect(backend.calls.indexOf("setup")).toBeGreaterThan(backend.calls.indexOf("create"));
    expect(rec.facts[ref]).toEqual({ kind: "reference", reference: handle.reference() });
    // Attach by reference: the placement resumes, and nothing is created again.
    const attached = sandbox.attach(
      handle.reference() as NonNullable<ReturnType<SandboxHandle["reference"]>>,
      admission,
    ) as SandboxHandle;
    expect((await attached.exec(ECHO, execRequest())).kind).toBe("completed");
    expect(backend.calls.filter((c) => c === "create")).toHaveLength(1);
    expect(backend.calls).toContain("resume");
  });

  it("runs no setup when the reference cannot be recorded", async () => {
    const backend = fakeProvider();
    const good = recorder();
    const sandbox = createSandbox(
      { run: RUN },
      {
        record: async (f) =>
          f.kind === "reference" ? Promise.reject(new Error("store down")) : good.record(f),
        macos: backend,
        platform: () => PLATFORM,
        clock: CLOCK,
      },
    );
    const handle = sandbox.handle((await sandbox.admit(profile())) as SandboxAdmission, {
      fence: FENCE,
    }) as SandboxHandle;
    const r = await handle.exec(ECHO, execRequest());
    expect(r.kind === "refused" && [r.code, refusalClass(r)]).toEqual([
      "not_recorded",
      "transient",
    ]);
    expect(backend.calls).not.toContain("setup");
  });

  it("gives exit codes as data, never as errors", async () => {
    const { sandbox, admission } = await admitted();
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    for (const [argv, code] of [
      [["true"], 0],
      [["false"], 1],
      [["exit", "3"], 3],
      [["missing-program"], 127],
    ] as const) {
      const r = await handle.exec({ kind: "argv", argv: [...argv] }, execRequest());
      expect(r.kind === "completed" && r.completion.exit).toEqual({ kind: "code", code });
    }
  });

  it("declares file-only versus execution-capable: a file-only placement refuses every command, permanently, and spawns nothing", async () => {
    const { backend, sandbox, admission } = await admitted({
      access: "file-only",
      files: { "notes.txt": "kept" },
    });
    expect(admission.access).toBe("file-only");
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    const r = await handle.exec(ECHO, execRequest());
    expect(r.kind === "refused" && [r.code, refusalClass(r)]).toEqual([
      "exec_not_capable",
      "permanent",
    ]);
    expect(backend.spawns()).toBe(0);
    const read = await handle.readFile("notes.txt" as never);
    expect(read.kind === "read" && new TextDecoder().decode(read.bytes)).toBe("kept");
  });

  it("refuses a command without the caller's authorization, or with an expired one, and runs it with one (REQ-POS-623)", async () => {
    const { backend, sandbox, admission } = await admitted();
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    const { authorization: _, ...bare } = execRequest();
    for (const r of [
      await handle.exec(ECHO, bare as never),
      await handle.exec(
        ECHO,
        execRequest({ authorization: authorization("1970-01-01T00:00:00.000Z") }),
      ),
    ]) {
      expect(r.kind === "refused" && r.code).toBe("unauthorized");
    }
    expect(backend.spawns()).toBe(0);
    expect((await handle.exec(ECHO, execRequest())).kind).toBe("completed");
  });

  it("keeps secrets off the command line and out of the environment", async () => {
    const { backend, sandbox, admission } = await admitted();
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    const key = fakeCredential("anthropic-api-key", 1);
    const argv = await handle.exec({ kind: "argv", argv: ["echo", key] }, execRequest());
    const env = await handle.exec(
      ECHO,
      execRequest({ environment: { allowlist: { TOKEN: key }, exposures: [] } }),
    );
    expect([argv, env].map((r) => r.kind === "refused" && r.code)).toEqual([
      "credential_in_argv",
      "credential_pattern_in_environment",
    ]);
    expect(JSON.stringify([argv, env])).not.toContain(key);
    const credentials = {
      placement: admission.placement,
      run: RUN,
      routeToken: "route-token-0123456789",
      routes: {},
      env: { HOME_DIR: "/fixture" },
      expiresAt: "1970-01-01T00:01:00.000Z",
    };
    const conflict = await handle.exec(
      ECHO,
      execRequest({
        environment: { allowlist: { HOME_DIR: "/w" }, credentials, exposures: [] } as never,
      }),
    );
    expect(conflict.kind === "refused" && conflict.code).toBe("env_name_conflict");
    expect(backend.spawns()).toBe(0);
  });

  it("defers to the broker's spawn guard when one is given, passing it the merged environment and naming only variables", async () => {
    const backend = fakeProvider();
    const seen: string[][] = [];
    const guard = (env: Readonly<Record<string, string>>) => (
      seen.push(Object.keys(env).sort()),
      env.BOUND
        ? ({
            kind: "refused",
            code: "secret_in_environment",
            names: ["BOUND"],
            reason: "a bound secret's fingerprint",
          } as const)
        : ({
            kind: "admitted",
            record: {
              placement: "placement-1",
              names: Object.keys(env),
              credentialNames: [],
              exposures: [],
            },
          } as never)
    );
    const sandbox = createSandbox(
      { run: RUN },
      { record: recorder().record, macos: backend, platform: () => PLATFORM, clock: CLOCK, guard },
    );
    const handle = sandbox.handle((await sandbox.admit(profile())) as SandboxAdmission, {
      fence: FENCE,
    }) as SandboxHandle;
    const r = await handle.exec(
      ECHO,
      execRequest({
        environment: { allowlist: { BOUND: "opaque", PATH_LIKE: "/bin" }, exposures: [] },
      }),
    );
    expect(r).toMatchObject({
      kind: "refused",
      code: "secret_in_environment",
      path: ["request", "environment", "BOUND"],
    });
    expect(
      (
        await handle.exec(
          ECHO,
          execRequest({ environment: { allowlist: { PATH_LIKE: "/bin" }, exposures: [] } }),
        )
      ).kind,
    ).toBe("completed");
    expect(seen).toEqual([["BOUND", "PATH_LIKE"], ["PATH_LIKE"]]);
    expect(backend.spawns()).toBe(1);
  });

  it("refuses reads and writes of a workspace credential file, and lists one without its digest", async () => {
    const { sandbox, admission } = await admitted({ files: { ".env": "x", "src/a.ts": "y" } });
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    for (const r of [
      await handle.readFile(".env" as never),
      await handle.writeFile("keys/server.pem" as never, new Uint8Array(1)),
    ]) {
      expect(r.kind === "refused" && r.code).toBe("credential_path_forbidden");
    }
    const listed = [];
    for await (const e of handle.list("." as never, { digests: true })) {
      listed.push(e);
    }
    expect(listed.find((e) => e.path === ".env")?.digest).toBeUndefined();
    expect(listed.find((e) => e.path === "src/a.ts")?.digest).toBeDefined();
  });

  it("answers every operation the C0 slice does not serve with a typed refusal and its n/a reason, never a fabricated result", async () => {
    const { sandbox, admission } = await admitted();
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    const features = handle.features();
    expect(Object.keys(features).sort()).toEqual([...SANDBOX_FEATURES].sort());
    for (const f of ["start", "snapshot", "pty", "ports"] as const) {
      expect(features[f]).toEqual({ kind: "n/a", reason: expect.any(String) as unknown });
    }
    expect(features.resume).toEqual({ kind: "supported" });
    for (const r of [
      await handle.start(ECHO),
      await handle.snapshot("fs"),
      await handle.pty(),
      await handle.exposePort(8080),
      await sandbox.deleteSnapshot("s-1"),
    ]) {
      expect(r).toMatchObject({ kind: "refused", code: "capability_unsupported" });
    }
  });

  it("tears the placement down on close, refuses every later call, and lists the run's placements by run", async () => {
    const { backend, sandbox, admission } = await admitted();
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    await handle.exec(ECHO, execRequest());
    await handle.close();
    await handle.close();
    expect(backend.calls.filter((c) => c === "close")).toHaveLength(1);
    expect((await handle.exec(ECHO, execRequest())).kind === "refused").toBe(true);
    const listed = [];
    for await (const r of sandbox.list()) {
      listed.push(r);
    }
    expect(listed.map((r) => r.run)).toEqual([RUN]);
  });

  it("hands out handles only over its own recorded admissions", async () => {
    const { sandbox, admission } = await admitted();
    expect(sandbox.handle({ ...admission }, { fence: FENCE })).toMatchObject({
      kind: "refused",
      code: "not_admitted",
    });
    expect(
      sandbox.attach(
        { backend: "other", provider: "p", run: RUN, placement: admission.placement, fence: FENCE },
        admission,
      ),
    ).toMatchObject({ kind: "refused", code: "not_admitted" });
  });
});
