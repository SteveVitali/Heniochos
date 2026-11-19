// AC5 (SD-034, SD-176; ADR-054, ADR-055; REQ-ARCH-102, REQ-SEC-108, -408, -409): `ExecHandle`, its
// capability record, the spawn-environment contract and `PlacementCredentials` each have one TypeBox
// source and a committed schema and sit in the `compute` subpath; the spawn environment admits only
// an explicit allowlist plus the placement's credential environment, and what it records, or a guard
// refusal reports, is names, never values. No compute module imports an implementation.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  Command,
  ExecHandle,
  ExecRequest,
  ExecResult,
  FileEntry,
  PlacementCredentials,
  SandboxCapabilities,
  SpawnEnvironment,
  SpawnGuard,
  SpawnGuardVerdict,
  WorkspacePath,
} from "../src/compute/index.js";
import {
  type CallOptions,
  type Refusal,
  check,
  findCredentials,
  seamTypeHomes,
} from "../src/index.js";
import { schemaSources } from "../src/schemas.js";
import {
  ExecCompletionSchema,
  ExecRequestSchema,
  PlacementCredentialsSchema,
  SandboxCapabilitiesSchema,
  SpawnEnvironmentRecordSchema,
  SpawnEnvironmentSchema,
  SpawnGuardVerdictSchema,
  WorkspacePathSchema,
} from "../src/sources/compute.js";
import { PACKAGE_DIR } from "./support/node.js";
import { runRef } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const report = (entry: string) =>
  JSON.parse(readFileSync(`${PACKAGE_DIR}api/${entry}.api.json`, "utf8")) as {
    exports: Record<string, { kind: string }>;
  };
const token = (c: string) => `heniochos-ph-${c.repeat(26)}`;

const credentials = {
  placement: "placement-1",
  run: runRef,
  routeToken: token("a"),
  routes: {
    anthropic: {
      baseUrl: "http://127.0.0.1:41000/r/anthropic",
      placeholderHeaders: { "x-api-key": token("b") },
    },
  },
  env: {
    ANTHROPIC_BASE_URL: "http://127.0.0.1:41000/r/anthropic",
    ANTHROPIC_API_KEY: token("b"),
    HTTPS_PROXY: "http://127.0.0.1:41001",
  },
  expiresAt: "2026-11-12T22:00:00Z",
};
const environment = {
  allowlist: { PATH: "/usr/bin:/bin", LANG: "C.UTF-8" },
  credentials,
  exposures: [],
};
const capabilities = {
  backend: { id: "sandbox-macos", version: "1", location: "local" },
  isolation: "os-sandbox",
  enforcement: {
    fsRead: { roots: true, denyBelowRoot: false },
    fsWrite: { roots: true, protectedPaths: true },
    net: { denyAll: true, brokerHop: "loopback" },
    proc: { killTree: true, noNewPrivs: false },
    env: { allowlistOnly: true },
  },
  features: { snapshot: [], writeSet: "digest-diff", fence: "process-group", pty: false },
};

describe("the compute records and seams (AC5)", () => {
  it("each record has one TypeBox source with a committed schema, and every compute type is reported from the compute subpath", () => {
    const sources = schemaSources as unknown as Record<string, { $id: string }>;
    for (const name of [
      "SandboxCapabilities",
      "SpawnEnvironment",
      "SpawnEnvironmentRecord",
      "SpawnGuardVerdict",
      "PlacementCredentials",
      "Command",
      "ExecRequest",
      "ExecCompletion",
      "WriteSet",
      "FileEntry",
      "WorkspacePath",
    ]) {
      const id = sources[name]?.$id;
      expect(id, name).toMatch(/^heniochos\/[a-z-]+@1$/);
      expect(
        existsSync(`${PACKAGE_DIR}schemas/${(id as string).slice("heniochos/".length, -2)}.1.json`),
        name,
      ).toBe(true);
      expect(Object.keys(report("compute").exports), name).toContain(name);
      expect(Object.keys(report("index").exports), name).not.toContain(name);
    }
    expect(sources.SandboxCapabilities?.$id).toBe("heniochos/sandbox-capabilities@1");
    for (const name of ["ExecHandle", "ExecResult", "SpawnGuard", "SpawnGuardContext"]) {
      expect(Object.keys(report("compute").exports), name).toContain(name);
    }
    expect(seamTypeHomes.ExecHandle).toBe("./compute");
  });

  it("no compute module imports an implementation: only records, T2's conventions and T3's id brand", () => {
    for (const file of ["src/compute/index.ts", "src/compute/seams.ts", "src/sources/compute.ts"]) {
      const specifiers = [
        ...readFileSync(`${PACKAGE_DIR}${file}`, "utf8").matchAll(/from "([^"]+)"/g),
      ].map((m) => m[1] as string);
      // T11's `./authority.js` is the record source of `ExecRequest.authorization` (D-T10-4): records, not an implementation.
      // T49's compute vocabulary module holds the probe report's literal lists only (ADR-188).
      // T61's `./run.js` is the record source of T9's `HolderGeneration`, which the fence body composes (ADR-217): records, not an implementation.
      for (const s of specifiers) {
        expect(
          [
            "typebox",
            "./identity.js",
            "./authority.js",
            "./run.js",
            "../generated/types.js",
            "../cancellation.js",
            "../streams.js",
            "../identity.js",
            "./seams.js",
            "./vocabulary.js",
            "../compute/vocabulary.js",
          ],
          `${file} ${s}`,
        ).toContain(s);
      }
    }
  });

  it("types: the ExecHandle seam follows T2's conventions, and its results are outcomes, not throws", () => {
    type Exec = Parameters<ExecHandle["exec"]>;
    expectTypeOf<Exec[0]>().toEqualTypeOf<Command>();
    expectTypeOf<Exec[1]>().toEqualTypeOf<ExecRequest>();
    expectTypeOf<Exec[2]>().toEqualTypeOf<CallOptions | undefined>();
    expectTypeOf<ReturnType<ExecHandle["exec"]>>().toEqualTypeOf<Promise<ExecResult>>();
    expectTypeOf<Extract<ExecResult, { readonly kind: "refused" }>>().toEqualTypeOf<Refusal>();
    expectTypeOf<ReturnType<ExecHandle["list"]>>().toMatchTypeOf<AsyncIterable<FileEntry>>();
    expectTypeOf<ExecHandle["capabilities"]>().toEqualTypeOf<SandboxCapabilities>();
    expectTypeOf<ExecRequest["environment"]>().toEqualTypeOf<SpawnEnvironment>();
    expectTypeOf<Parameters<ExecHandle["readFile"]>[0]>().toEqualTypeOf<WorkspacePath>();
    expectTypeOf<ReturnType<SpawnGuard>>().toEqualTypeOf<SpawnGuardVerdict>();
    // The guard is synchronous: a promise is not a verdict.
    // @ts-expect-error a guard returns its verdict, never a promise of one
    const asyncGuard: SpawnGuard = async () => ({
      kind: "refused",
      code: "env_name_conflict",
      names: ["X"],
      reason: "x",
    });
    expect(asyncGuard).toBeDefined();
  });

  it("the capability record states claims per dimension, closed", () => {
    expect(valid(SandboxCapabilitiesSchema, capabilities)).toBe(true);
    expect(valid(SandboxCapabilitiesSchema, { ...capabilities, isolation: "strong" })).toBe(false);
    expect(valid(SandboxCapabilitiesSchema, { ...capabilities, safetyScore: 9 })).toBe(false);
    expect(
      valid(SandboxCapabilitiesSchema, {
        ...capabilities,
        enforcement: { ...capabilities.enforcement, env: {} },
      }),
    ).toBe(false);
  });
});

describe("the spawn-environment contract and PlacementCredentials (AC5; SD-176)", () => {
  it("an environment is an explicit allowlist by name plus the placement's credentials, the one merge point", () => {
    expect(valid(SpawnEnvironmentSchema, environment)).toBe(true);
    expect(valid(SpawnEnvironmentSchema, { ...environment, credentials: undefined })).toBe(true);
    for (const extra of [{ inherit: true }, { parent: "process.env" }, { patterns: ["*_KEY"] }]) {
      expect(
        valid(SpawnEnvironmentSchema, { ...environment, ...extra }),
        JSON.stringify(extra),
      ).toBe(false);
    }
    expect(valid(SpawnEnvironmentSchema, { ...environment, allowlist: { "BAD-NAME": "1" } })).toBe(
      false,
    );
    expect(valid(SpawnEnvironmentSchema, { ...environment, allowlist: ["PATH"] })).toBe(false);
    expect(
      valid(SpawnEnvironmentSchema, {
        ...environment,
        exposures: [{ name: "GH_TOKEN", grant: "grant-1" }],
      }),
    ).toBe(true);
    const request = {
      environment,
      timeoutMs: 1000,
      stop: "hard",
      fence: { holder: "holder-1", generation: 2 },
      writeSet: "diff",
    };
    expect(valid(ExecRequestSchema, request)).toBe(true);
    expect(valid(ExecRequestSchema, { ...request, env: { PATH: "/bin" } })).toBe(false);
  });

  it("PlacementCredentials carries run capabilities and placeholder environment only: its fixture holds no credential", () => {
    expect(valid(PlacementCredentialsSchema, credentials)).toBe(true);
    expect(findCredentials(JSON.stringify(credentials))).toEqual([]);
    expect(valid(PlacementCredentialsSchema, { ...credentials, routeToken: "short" })).toBe(false);
    expect(valid(PlacementCredentialsSchema, { ...credentials, secret: "x" })).toBe(false);
    expect(valid(PlacementCredentialsSchema, { ...credentials, env: { "NOT A NAME": "1" } })).toBe(
      false,
    );
    expectTypeOf<PlacementCredentials["routeToken"]>().toEqualTypeOf<
      string & { readonly runCapability: true }
    >();
  });

  it("a spawn records names only, and a guard refusal names variables, never values", () => {
    const record = {
      placement: "placement-1",
      names: ["LANG", "PATH"],
      credentialNames: ["ANTHROPIC_API_KEY", "ANTHROPIC_BASE_URL", "HTTPS_PROXY"],
      exposures: [],
    };
    expect(valid(SpawnEnvironmentRecordSchema, record)).toBe(true);
    expect(valid(SpawnEnvironmentRecordSchema, { ...record, values: { PATH: "/bin" } })).toBe(
      false,
    );
    expect(valid(SpawnEnvironmentRecordSchema, { ...record, names: ["PATH", "PATH"] })).toBe(false);
    expect(valid(SpawnGuardVerdictSchema, { kind: "admitted", record })).toBe(true);
    for (const code of [
      "secret_in_environment",
      "credential_pattern_in_environment",
      "env_name_conflict",
    ]) {
      expect(
        valid(SpawnGuardVerdictSchema, {
          kind: "refused",
          code,
          names: ["ANTHROPIC_API_KEY"],
          reason: "a value equals a bound secret",
        }),
        code,
      ).toBe(true);
    }
    expect(
      valid(SpawnGuardVerdictSchema, {
        kind: "refused",
        code: "secret_in_environment",
        names: [],
        reason: "x",
      }),
    ).toBe(false);
    expect(
      valid(SpawnGuardVerdictSchema, {
        kind: "refused",
        code: "secret_in_environment",
        names: ["K"],
        reason: "x",
        value: "sk-123",
      }),
    ).toBe(false);
    expect(
      valid(ExecCompletionSchema, { exit: { kind: "code", code: 0 }, ms: 12, environment: record }),
    ).toBe(true);
    expect(
      valid(ExecCompletionSchema, {
        exit: { kind: "killed", by: "deadline" },
        ms: 12,
        environment: record,
      }),
    ).toBe(false);
  });

  it("a workspace path is relative and stays inside the workspace", () => {
    for (const p of [".", "src/a.ts", "a/b/c", ".github/x", "a..b", "..a/b"]) {
      expect(valid(WorkspacePathSchema, p), p).toBe(true);
    }
    for (const p of [
      "",
      "/etc/passwd",
      "..",
      "../x",
      "a/../b",
      "a/..",
      "a//b",
      "a/",
      "./a",
      "a/./b",
      "a\u0000b",
    ]) {
      expect(valid(WorkspacePathSchema, p), JSON.stringify(p)).toBe(false);
    }
  });
});
