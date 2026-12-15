import "./no-network.js";
// T95c AC1 (REQ-DX-328's C0 slice; U2 §8; ADR-373): the package as shipped. The manifest keeps the
// Node floor and `files`; the target manifest names what the packed reference agent needs and claims,
// and recomputes to its recorded digest; the shipped definitions' plan digests are read from their
// compiled entries, never from the record. The preflight refuses, typed and before anything is
// compiled, read or constructed: a Node below the floor, a host outside the targets, a missing or
// untrusted helper, a custody provider other than `kek-file`, and a tampered target manifest.
// - **The mutants.** The floor removed (from the preflight, or `engines` from the manifest), the tamper
//   check removed, and a preflight that repairs a missing helper each fail a case here.
import { readFileSync } from "node:fs";
import {
  compileDefinition,
  contracts,
  contractsEngine,
  referenceCodingDefinition,
  referenceConversationDefinition,
  sandbox,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST, preflight } from "../src/index.js";
import {
  CONFIG,
  FACTS,
  MODEL,
  PROFILE,
  fakeComposition,
  reference,
  started,
  world,
} from "./support.js";

const PACKAGE = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  readonly [field: string]: unknown;
  readonly engines: { readonly node: string };
};
const DEPS = TARGET_DECLARATION.dependencies;
const cell = (platform: string) =>
  sandbox.supportStatement().platforms.find((p) => p.platform === platform);

describe("the manifest and the target manifest (AC1)", () => {
  it("declares the floor, files and version, and recomputes to the recorded digest", () => {
    expect(contracts.digest(TARGET_DECLARATION)).toEqual(contracts.ok(TARGET_DECLARATION_DIGEST));
    expect(TARGET_DECLARATION.reference).toEqual({ name: PACKAGE.name, version: PACKAGE.version });
    expect(PACKAGE.engines.node).toBe(`>=${TARGET_DECLARATION.node.floor}`);
    expect(PACKAGE).toMatchObject({ private: true, files: ["dist", "api", "LICENSE", "NOTICE"] });
    expect(PACKAGE).toHaveProperty("bin", { "heniochos-cli": "./bin/heniochos-cli.mjs" });
    expect(TARGET_DECLARATION.protocol).toEqual({
      engine: contractsEngine.ENGINE_PROTOCOL,
      revision: contractsEngine.ENGINE_REVISION,
    });
    expect(Object.isFrozen(DEPS.thirdParty)).toBe(true);
  });

  it("names the targets, helpers and custody as the support statement and the C0 profile give them", () => {
    expect(TARGET_DECLARATION.targets.refused).toEqual([
      { os: "win32", refusal: (cell("windows") as { refusal: string }).refusal },
    ]);
    expect(TARGET_DECLARATION.targets.declared).toEqual([
      { os: "linux", until: (cell("linux") as { until: string }).until },
    ]);
    // The sidecar's check is the supervisor's start, so the preflight claims no check it does not make.
    expect(TARGET_DECLARATION.helpers.map((h) => [h.helper, h.check])).toEqual([
      ["/usr/bin/sandbox-exec", "preflight"],
      ["@heniochos/sdk/child/sidecar.mjs", "supervisor-start"],
    ]);
    expect(TARGET_DECLARATION.custody.provider).toBe(PROFILE.roles.custody?.kind);
  });

  it("names no secret, no workspace path and no workspace package's version but its own", () => {
    const text = JSON.stringify(TARGET_DECLARATION);
    expect(text.match(/"\/[^"]*"/gu)).toEqual(['"/usr/bin/sandbox-exec"']);
    expect(text).not.toMatch(/packages\/|node_modules|\/Users\/|\/private\//u);
    expect(text).not.toMatch(/secret|token|password|credential/iu);
    expect(DEPS.workspace.filter((n) => !/^@heniochos\/[a-z0-9-]+$/u.test(n))).toEqual([]);
    expect(Object.keys(DEPS.thirdParty).filter((id) => !/^npm:(?!@heniochos\/)/u.test(id))).toEqual(
      [],
    );
  });

  it("reads the shipped definitions' plan digests from their compiled entries, never the record", async () => {
    const engine = await started(world("plans"));
    expect(engine.definitions.map((d) => d.key)).toEqual(TARGET_DECLARATION.definitions);
    // The world's installed release is empty, so each plan is compiled with no implementation digest.
    const shipped = [referenceCodingDefinition, referenceConversationDefinition];
    const plans = shipped.map((d) => compileDefinition(d({ model: MODEL }), { implDigests: {} }));
    expect(engine.definitions.map((d) => d.planDigest)).toEqual(
      plans.map((p) => (p.ok ? p.value.planDigest : p.error)),
    );
    for (const d of engine.definitions) {
      expect(JSON.stringify(TARGET_DECLARATION)).not.toContain(d.planDigest.slice(7));
    }
  });
});

describe("the preflight (AC1)", () => {
  const input = (node: string) => ({ node, host: world("preflight").host, profile: PROFILE });

  it("refuses a Node below the floor, and passes the floor", () => {
    for (const node of ["24.14.9", "22.20.0", "v24.15.0", "24.15"]) {
      expect(preflight(input(node))).toMatchObject({
        ok: false,
        error: { code: "unsupported_requirement", path: ["runtime", "node"] },
      });
    }
    expect(preflight(input("24.15.0"))).toEqual(
      contracts.ok({ digest: TARGET_DECLARATION_DIGEST, platform: "darwin", macos: FACTS }),
    );
    expect(preflight(input(process.versions.node)).ok).toBe(true);
  });

  it("refuses a tampered target manifest before it reads it, even one that would pass", () => {
    const floor = { ...TARGET_DECLARATION, node: { floor: "0.0.1" } };
    const extra = { ...DEPS.thirdParty, "npm:extra@1.0.0": `sha512:${"0".repeat(128)}` };
    const added = { ...TARGET_DECLARATION, dependencies: { ...DEPS, thirdParty: extra } };
    for (const [manifest, node] of [
      [floor, "0.0.2"],
      [added, "24.15.0"],
    ] as const) {
      expect(preflight(input(node), manifest)).toMatchObject({
        ok: false,
        error: { code: "digest_mismatch", path: ["manifest"] },
      });
    }
  });

  it("refuses Windows os_unsupported at the entry, before the layout, compiling and constructing nothing", async () => {
    const asked: string[] = [];
    const packageDir = (name: string) => void asked.push(name);
    const fake = fakeComposition();
    for (const platform of ["win32", "freebsd"]) {
      const r = await reference(
        world(`host-${platform}`, { platform: () => platform, packageDir }),
        {
          createComposition: fake.create,
        },
      );
      expect(r).toMatchObject({
        ok: false,
        error: {
          code: (cell("windows") as { refusal: string }).refusal,
          path: ["host", "platform"],
        },
      });
    }
    expect([asked, fake.constructed]).toEqual([[], []]);
    // The control: the same world on macOS compiles and constructs.
    await reference(world("host-darwin", { packageDir }), { createComposition: fake.create });
    expect([asked.length > 0, fake.constructed.length]).toEqual([true, 1]);
  });

  it("refuses a missing or untrusted helper, reading it once and repairing nothing", async () => {
    const fake = fakeComposition();
    for (const state of ["missing", "untrusted"] as const) {
      let reads = 0;
      const checkHelper = () => {
        reads += 1;
        return { state, reason: "a fixture helper state" };
      };
      const r = await reference(world(`helper-${state}`, { checkHelper }), {
        createComposition: fake.create,
      });
      expect(r).toMatchObject({
        ok: false,
        error: { code: "helper_missing", path: ["host", "helper"] },
      });
      expect(reads).toBe(1);
    }
    expect(fake.constructed).toEqual([]);
  });

  it("refuses a custody provider other than kek-file", async () => {
    const fake = fakeComposition();
    const profile = {
      ...PROFILE,
      roles: { ...PROFILE.roles, custody: { kind: "macos-keychain" } },
    };
    const r = await reference(
      world("custody"),
      { createComposition: fake.create },
      { ...CONFIG, profile },
    );
    expect(r).toMatchObject({
      ok: false,
      error: {
        code: "custody_provider_not_admitted",
        path: ["profile", "roles", "custody", "kind"],
      },
    });
    expect(fake.constructed).toEqual([]);
  });
});
