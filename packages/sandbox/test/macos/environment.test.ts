import "./no-network.js";
// T61 AC4 (REQ-SEC-108, -408, -409; SD-095) at the fixture layer, on the real `sandbox-exec`: a command
// sees exactly its allowlisted names plus its placement's placeholder names, recorded on the run; an
// imported secret leaves the orchestrator's environment first; a bound secret (by the run's keyed
// fingerprint) or a credential-shaped value refuses the placement at C0, an exposure grant or not; and a
// workspace file is never a source. Every orchestrator environment here is a fake object, every secret a
// fake built at run time, and no test prints a value.
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { type RunRef, credentialFingerprint, unwrap } from "@heniochos/contracts";
import type { PlacementCredentials, SpawnEnvironment } from "@heniochos/contracts/compute";
import { buildEnvironment, spawnGuard, takeImportedSecrets } from "@heniochos/sandbox/macos";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  PLACEMENT,
  RUN,
  type World,
  backend,
  dispose,
  fakeKey,
  outcome,
  placement,
  profileOf,
  request,
  world,
} from "./support.js";

let w: World;
beforeEach(() => {
  w = world();
});
afterEach(() => dispose(w));

const PLACEHOLDER = `heniochos-ph-${"abcdefgh234567".repeat(2).slice(0, 26)}`;
const credentials = (env: Record<string, string>, placement = PLACEMENT): PlacementCredentials =>
  ({
    run: RUN as RunRef,
    placement,
    expiresAt: "2026-12-01T00:00:00.000Z",
    routeToken: `heniochos-rt-${"q".repeat(26)}`,
    routes: {},
    env,
  }) as PlacementCredentials;
const env = (
  allowlist: Record<string, string>,
  over: Partial<SpawnEnvironment> = {},
): SpawnEnvironment => ({ allowlist, exposures: [], ...over }) as SpawnEnvironment;
const names = (out: string) =>
  out
    .split("\n")
    .filter(Boolean)
    .map((l) => l.slice(0, l.indexOf("=")))
    .sort();
const BOUND = "fixture-bound-secret-value";
const fingerprints = () => {
  const key = new Uint8Array(randomBytes(32));
  return { key, fingerprints: [unwrap(credentialFingerprint(key, BOUND), "test")] };
};
const marker = () => join(w.ws, "started.marker");
const touch = () => ({ kind: "shell" as const, script: `: > '${marker()}'` });

describe("the spawn environment (AC4)", () => {
  it("gives a command exactly its allowlisted and placeholder names, recorded on the run, and none of the parent's", async () => {
    const h = await placement(backend(w).backend, profileOf(w));
    const r = await h.exec(
      { kind: "argv", argv: ["/usr/bin/env"] },
      request({
        environment: env(
          { PATH: "/usr/bin:/bin", FIXTURE_MODE: "1" },
          { credentials: credentials({ FIXTURE_TOKEN: PLACEHOLDER }) },
        ),
      }),
    );
    if (r.kind === "refused") {
      throw new Error(r.code);
    }
    const o = await outcome(r);
    expect(o.code).toBe(0);
    expect(names(o.out)).toEqual(["FIXTURE_MODE", "FIXTURE_TOKEN", "PATH"]);
    expect(o.out.split("\n")).toContain(`FIXTURE_TOKEN=${PLACEHOLDER}`);
    expect(r.completion.environment).toEqual({
      placement: PLACEMENT,
      names: ["FIXTURE_MODE", "PATH"],
      credentialNames: ["FIXTURE_TOKEN"],
      exposures: [],
    });
  });

  it("never imports a workspace file: a seeded .env reaches no command", async () => {
    const h = await placement(backend(w).backend, profileOf(w));
    const o = await outcome(
      await h.exec(
        { kind: "argv", argv: ["/usr/bin/env"] },
        request({ environment: env({ PATH: "/usr/bin:/bin" }) }),
      ),
    );
    expect(names(o.out)).toEqual(["PATH"]);
    expect(o.out).not.toContain("fake-workspace-secret");
  });

  it("refuses every command while an imported secret is in the orchestrator's environment, and runs once it is taken", async () => {
    const orchestrator: Record<string, string | undefined> = {
      FIXTURE_IMPORTED: fakeKey(1),
      FIXTURE_KEEP: "1",
    };
    const h = await placement(
      backend(w, { importedSecrets: ["FIXTURE_IMPORTED"] }, { environment: orchestrator }).backend,
      profileOf(w),
    );
    const before = await h.exec(touch(), request());
    expect(before.kind === "refused" && before.code).toBe("secret_in_environment");
    expect(existsSync(marker())).toBe(false);
    const taken = takeImportedSecrets(["FIXTURE_IMPORTED", "FIXTURE_ABSENT"], orchestrator);
    expect([...taken.keys()]).toEqual(["FIXTURE_IMPORTED"]);
    expect(Object.keys(orchestrator)).toEqual(["FIXTURE_KEEP"]);
    expect((await outcome(await h.exec(touch(), request()))).code).toBe(0);
    expect(existsSync(marker())).toBe(true);
  });

  it("refuses a bound secret by keyed fingerprint and a credential-shaped value, always at C0, and starts nothing", async () => {
    const f = fingerprints();
    const h = await placement(backend(w, {}, { fingerprints: () => f }).backend, profileOf(w));
    const exposed = [
      { name: "FIXTURE_VALUE", grant: "grant-1" },
    ] as unknown as SpawnEnvironment["exposures"];
    const cases: [Record<string, string>, SpawnEnvironment["exposures"], string][] = [
      [{ FIXTURE_VALUE: BOUND }, [], "secret_in_environment"],
      [{ FIXTURE_VALUE: fakeKey(2) }, [], "credential_pattern_in_environment"],
      // A fixture process-env exposure grant changes nothing: that mode is C1 (REQ-SEC-412).
      [{ FIXTURE_VALUE: BOUND }, exposed, "secret_in_environment"],
      [{ FIXTURE_VALUE: fakeKey(3) }, exposed, "credential_pattern_in_environment"],
      [{ FIXTURE_VALUE: "plain" }, exposed, "feature_unavailable"],
    ];
    for (const [allowlist, exposures, code] of cases) {
      const r = await h.exec(touch(), request({ environment: env(allowlist, { exposures }) }));
      expect(r.kind === "refused" && r.code).toBe(code);
      if (r.kind === "refused") {
        expect(JSON.stringify(r)).not.toContain(allowlist.FIXTURE_VALUE as string);
      }
    }
    // A placeholder in the credential environment is checked the same way, and a bound value there refuses too.
    const viaCredentials = await h.exec(
      touch(),
      request({ environment: env({}, { credentials: credentials({ FIXTURE_TOKEN: BOUND }) }) }),
    );
    expect(viaCredentials.kind === "refused" && viaCredentials.code).toBe("secret_in_environment");
    expect(existsSync(marker())).toBe(false);
    expect(
      (
        await outcome(
          await h.exec(touch(), request({ environment: env({ FIXTURE_VALUE: "plain" }) })),
        )
      ).code,
    ).toBe(0);
  });

  it("refuses a name both maps hold, a name that is not portable, and another placement's credentials", () => {
    expect(
      buildEnvironment(
        PLACEMENT,
        env({ A: "1" }, { credentials: credentials({ A: PLACEHOLDER }) }),
      ),
    ).toMatchObject({ code: "env_name_conflict" });
    expect(buildEnvironment(PLACEMENT, env({ "A-B": "1" }))).toMatchObject({
      code: "invalid_params",
    });
    expect(
      buildEnvironment(
        PLACEMENT,
        env({}, { credentials: credentials({ T: PLACEHOLDER }, "placement-2" as never) }),
      ),
    ).toMatchObject({ code: "invalid_params" });
    expect(buildEnvironment(PLACEMENT, { exposures: [] } as never)).toMatchObject({
      code: "invalid_params",
    });
  });

  it("gives the core a guard with the same check and no exposure exception", () => {
    const f = fingerprints();
    const guard = spawnGuard(() => f);
    const ctx = {
      run: RUN,
      placement: PLACEMENT,
      exposures: [{ name: "X", grant: "grant-1" }],
    } as never;
    expect(guard({ X: BOUND }, ctx)).toMatchObject({
      kind: "refused",
      code: "secret_in_environment",
      names: ["X"],
    });
    expect(guard({ X: fakeKey(4) }, ctx)).toMatchObject({
      kind: "refused",
      code: "credential_pattern_in_environment",
      names: ["X"],
    });
    expect(guard({ X: "plain", PATH: "/usr/bin" }, ctx)).toEqual({
      kind: "admitted",
      record: { placement: PLACEMENT, names: ["PATH", "X"], credentialNames: [], exposures: [] },
    });
  });
});
