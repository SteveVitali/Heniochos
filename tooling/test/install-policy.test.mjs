// T15 AC4–AC8: the install-execution policy (SD-013) and its refusal-only C0 slice, package-manager
// isolation, the release-group rules, and the LV-11 registration with each check's mutant. Installs
// run the verified pnpm offline on fixture packages in temporary directories, with HOME pointed at a
// fixture: the operator's own configuration is never read or written.
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, readJson, run } from "../lib/common.mjs";
import { jsonDigest } from "../lib/canonical.mjs";
import { POLICY_FILE, TRUSTED_POLICY_DIGEST } from "../admission/admit.mjs";
import { writeAudit } from "../admission/audit.mjs";
import {
  INSTALL_SCRIPT,
  admitExtensionInstall,
  checkInstallHooks,
  checkInstaller,
  checkPmIsolation,
  decideInstallStep,
  installSteps,
} from "../admission/install.mjs";
import {
  installExecutionCheck,
  installHooksCheck,
  pmIsolationCheck,
  provenanceCheck,
  releaseOutcomeCheck,
  signaturesFeedsCheck,
} from "../admission/supply-checks.mjs";
import { TRIGGERS, checkRollback, nextProposalDue, planUpdate } from "../admission/updates.mjs";
import registry from "../lv11/registry.mjs";
import { pnpmBin } from "../pack/harness.mjs";
import { copyFromRepo, tempDir, writeTree } from "./helpers.mjs";
import { childEnv } from "./repo.mjs";
import { closure, fixtureRoot, supplyBundle } from "./supply-fixtures.mjs";

const POLICY = readJson(join(REPO_ROOT, POLICY_FILE));
const RULES = POLICY.rules.install;
const UPDATES = POLICY.rules.updates;
const codes = (findings) => findings.map((f) => f.code);
const script = (marker) =>
  `node -e "require('fs').writeFileSync(process.env.MARKER + '${marker}', 'ran')"`;

describe("AC4 — lifecycle execution off, no Heniochos install hook, `trust/install_script` (REQ-PLAT-213, REQ-SEC-308, REQ-DX-513)", () => {
  it("spells the refusal exactly as the spec reserves it, for a lifecycle script and for a native build step", () => {
    const row = readFileSync(join(REPO_ROOT, "docs/2_canonical_spec.md"), "utf8")
      .split("\n")
      .find((l) => l.includes('id="req-req-sec-308"'));
    expect(row).toContain(`\`${INSTALL_SCRIPT}\``);
    expect(INSTALL_SCRIPT).toBe(RULES.refusalCode);
    const pkg = (id, manifest, files = ["package.json"]) => ({ id, manifest, files });
    const r = admitExtensionInstall(
      {
        installer: { name: "pnpm", version: "10.32.1" },
        packages: [
          pkg("npm:fixture-clean@1.0.0", {
            name: "fixture-clean",
            scripts: { test: "x", prepare: "x" },
          }),
          pkg("npm:fixture-hook@1.0.0", { name: "fixture-hook", scripts: { postinstall: "x" } }),
          pkg("npm:fixture-native@1.0.0", { name: "fixture-native" }, [
            "package.json",
            "binding.gyp",
          ]),
          pkg("npm:fixture-gyp@1.0.0", { name: "fixture-gyp", gypfile: true }),
        ],
      },
      RULES,
    );
    expect(r.ok).toBe(false);
    expect(r.refusals).toEqual([
      {
        kind: "refused",
        code: "trust/install_script",
        reason: "lifecycle-script",
        package: "npm:fixture-hook@1.0.0",
        hook: "postinstall",
      },
      {
        kind: "refused",
        code: "trust/install_script",
        reason: "native-build-step",
        package: "npm:fixture-native@1.0.0",
        hook: "binding.gyp",
      },
      {
        kind: "refused",
        code: "trust/install_script",
        reason: "native-build-step",
        package: "npm:fixture-gyp@1.0.0",
        hook: "binding.gyp",
      },
    ]);
    expect(
      admitExtensionInstall(
        {
          installer: { name: "pnpm", version: "10.32.1" },
          packages: [pkg("npm:fixture-clean@1.0.0", { name: "fixture-clean" })],
        },
        RULES,
      ),
    ).toMatchObject({ ok: true, value: { lifecycleScripts: "off" } });
  });

  it("finds no install hook in any Heniochos manifest or packed artifact, and finds each mutant", () => {
    expect(checkInstallHooks(REPO_ROOT, [], RULES)).toEqual([]);
    for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
      const root = writeTree(tempDir(), {
        "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
        "package.json": { name: "heniochos-workspace", private: true },
        "packages/a/package.json": { name: "@heniochos/a", scripts: { [hook]: "node x" } },
      });
      expect(checkInstallHooks(root, [], RULES), hook).toEqual([
        {
          rule: "REQ-PLAT-213",
          code: "install-hook-declared",
          path: "packages/a/package.json",
          line: expect.any(Number),
          column: null,
        },
      ]);
    }
    const gyp = writeTree(tempDir(), {
      "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
      "package.json": { name: "heniochos-workspace", private: true },
      "packages/a/package.json": { name: "@heniochos/a" },
      "packages/a/binding.gyp": "{}",
    });
    expect(codes(checkInstallHooks(gyp, [], RULES))).toEqual(["install-hook-declared"]);
    const packed = {
      file: "heniochos-a-0.0.0.tgz",
      name: "@heniochos/a",
      version: "0.0.0",
      manifest: { name: "@heniochos/a", scripts: { postinstall: "x" } },
      entries: ["package/package.json"],
    };
    expect(checkInstallHooks(REPO_ROOT, [packed], RULES)).toEqual([
      {
        rule: "REQ-PLAT-213",
        code: "packed-install-hook",
        path: packed.file,
        line: null,
        column: null,
      },
    ]);
  });

  it("installs a dependency with lifecycle scripts without running any, under the committed workspace settings", () => {
    const { marker } = installFixture({ workspace: committedWorkspace() });
    expect([".pre", "", ".post", ".root", ".hook"].filter((s) => existsSync(marker + s))).toEqual(
      [],
    );
  });
});

describe("AC5 — the refusal-only C0 install step (Amendment 1, A-03; REQ-DX-513, REQ-SEC-308)", () => {
  it("refuses every install step, one presented as admitted with exact inputs and outputs included, and executes none", () => {
    const dir = tempDir();
    const sentinel = join(dir, "sentinel");
    const steps = [
      { kind: "lifecycle-script", hook: "postinstall", package: "npm:fixture-hook@1.0.0" },
      { kind: "native-build", hook: "binding.gyp", package: "npm:fixture-native@1.0.0" },
      {
        kind: "sandboxed-exec",
        package: "npm:fixture-native@1.0.0",
        argv: [
          process.execPath,
          "-e",
          `require("fs").writeFileSync(${JSON.stringify(sentinel)}, "ran")`,
        ],
        inputs: [{ path: "binding.gyp", digest: `sha256:${"1".repeat(64)}` }],
        outputs: [{ path: "build/Release/addon.node" }],
        admitted: { by: "a fixture reviewer", capabilitySummary: `sha256:${"2".repeat(64)}` },
      },
    ];
    const probe = `const { decideInstallStep } = await import(${JSON.stringify(new URL("../admission/install.mjs", import.meta.url).href)});
      const out = JSON.parse(process.argv[1]).map(decideInstallStep);
      const report = globalThis.__ambient.restore();
      console.log(JSON.stringify({ report, out }));`;
    const r = run(
      process.execPath,
      [
        "--import",
        join(REPO_ROOT, "packages/contracts/test/fixtures/deny-ambient.mjs"),
        "--input-type=module",
        "-e",
        probe,
        JSON.stringify(steps),
      ],
      { env: childEnv() },
    );
    expect(r.status, r.stderr).toBe(0);
    const { report, out } = JSON.parse(r.stdout);
    // No process spawned and no file touched: every child_process and fs call would have been recorded.
    expect(report).toEqual({ touched: [], added: [], listeners: [] });
    expect(out.map((x) => [x.ok, x.error.code, x.error.reason])).toEqual([
      [false, "trust/install_script", "lifecycle-script"],
      [false, "trust/install_script", "native-build-step"],
      [false, "trust/install_script", "admitted-step-not-executable-at-c0"],
    ]);
    expect(existsSync(sentinel)).toBe(false);
    expect(decideInstallStep(undefined).error).toMatchObject({
      code: "trust/install_script",
      reason: "lifecycle-script",
    });
  });
});

/** The committed workspace's package-manager settings, as YAML lines. */
const committedWorkspace = (drop = []) =>
  readFileSync(join(REPO_ROOT, "pnpm-workspace.yaml"), "utf8")
    .split("\n")
    .filter((l) => !/^\s*-|^packages:/.test(l) && !drop.some((k) => l.startsWith(`${k}:`)))
    .join("\n");

/** A consumer of a fixture dependency with install scripts, installed offline with HOME at a hostile fixture configuration. */
function installFixture({ workspace, env = {} }) {
  const base = tempDir();
  const marker = join(base, "marker");
  const home = join(base, "home");
  writeTree(base, {
    "dep/package.json": {
      name: "fixture-install-script",
      version: "1.0.0",
      scripts: { preinstall: script(".pre"), install: script(""), postinstall: script(".post") },
    },
    "hook.cjs": `require("fs").writeFileSync(process.env.MARKER + ".hook", "loaded"); module.exports = { hooks: {} };\n`,
    // A user's and a global configuration that would re-enable scripts and load a pnpmfile hook.
    "home/.npmrc": `ignore-scripts=false\nonly-built-dependencies[]=fixture-install-script\nglobal-pnpmfile=${join(base, "hook.cjs")}\nside-effects-cache=true\nignore-pnpmfile=false\n`,
    "home/Library/Preferences/pnpm/rc": "ignore-scripts=false\n",
    "home/.config/pnpm/rc": "ignore-scripts=false\n",
  });
  const ws = writeTree(join(base, "ws"), {
    "package.json": {
      name: "consumer",
      private: true,
      scripts: { postinstall: script(".root") },
      dependencies: { "fixture-install-script": `file:${join(base, "dep")}` },
    },
    "pnpm-workspace.yaml": `${workspace}\nonlyBuiltDependencies:\n  - fixture-install-script\n`,
  });
  const r = run(pnpmBin(), ["install", "--offline"], {
    cwd: ws,
    env: {
      PATH: process.env.PATH,
      HOME: home,
      MARKER: marker,
      npm_config_ignore_scripts: "false",
      ...env,
    },
  });
  expect(r.status, r.stderr).toBe(0);
  const get = (k) =>
    run(pnpmBin(), ["config", "get", k], {
      cwd: ws,
      env: { PATH: process.env.PATH, HOME: home, ...env },
    }).stdout.trim();
  return { marker, ws, home, get };
}

describe("AC6 — package-manager isolation (REQ-PLAT-214)", () => {
  it("passes the committed configuration and rejects each unreviewed hook, configuration dependency and build cache", () => {
    expect(checkPmIsolation(REPO_ROOT, RULES)).toEqual([]);
    const mutate = (files) => {
      const root = copyFromRepo(tempDir(), "pnpm-workspace.yaml", "package.json", "turbo.json");
      for (const [p, edit] of Object.entries(files)) {
        writeFileSync(
          join(root, p),
          edit(existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : ""),
        );
      }
      return checkPmIsolation(root, RULES).map((f) => `${f.code} ${f.path}`);
    };
    expect(mutate({ ".pnpmfile.cjs": () => "module.exports = { hooks: {} };\n" })).toEqual([
      "pm-hook-unreviewed .pnpmfile.cjs",
    ]);
    expect(mutate({ ".pnpmfile.mjs": () => "export const hooks = {};\n" })).toEqual([
      "pm-hook-unreviewed .pnpmfile.mjs",
    ]);
    expect(
      mutate({ "pnpm-workspace.yaml": (t) => `${t}globalPnpmfile: /elsewhere/hook.cjs\n` }),
    ).toEqual(["pm-hook-unreviewed pnpm-workspace.yaml"]);
    expect(mutate({ ".npmrc": () => "global-pnpmfile=/elsewhere/hook.cjs\n" })).toEqual([
      "pm-hook-unreviewed .npmrc",
    ]);
    expect(
      mutate({ "pnpm-workspace.yaml": (t) => t.replace("ignorePnpmfile: true\n", "") }),
    ).toEqual(["pm-hooks-not-ignored pnpm-workspace.yaml"]);
    expect(
      mutate({
        "pnpm-workspace.yaml": (t) =>
          `${t}configDependencies:\n  fixture-config: 1.0.0+sha512-${"A".repeat(86)}==\n`,
      }),
    ).toEqual(["config-dependency-unreviewed pnpm-workspace.yaml"]);
    expect(
      mutate({
        "pnpm-workspace.yaml": (t) =>
          t.replace("sideEffectsCache: false", "sideEffectsCache: true"),
      }),
    ).toEqual(["build-cache-enabled pnpm-workspace.yaml"]);
    expect(
      mutate({ "pnpm-workspace.yaml": (t) => `${t}sideEffectsCacheReadonly: true\n` }),
    ).toEqual(["build-cache-enabled pnpm-workspace.yaml"]);
    expect(
      mutate({ "turbo.json": (t) => t.replace('"remoteCache": { "enabled": false },', "") }),
    ).toEqual(["build-cache-enabled turbo.json"]);
    // A reviewed configuration dependency, by exact name, version and digest, passes.
    const integrity = `sha512:${Buffer.from(`${"A".repeat(86)}==`, "base64").toString("hex")}`;
    const reviewed = {
      ...RULES,
      isolation: {
        ...RULES.isolation,
        reviewedConfigDependencies: [{ name: "fixture-config", version: "1.0.0", integrity }],
      },
    };
    const root = copyFromRepo(tempDir(), "pnpm-workspace.yaml", "package.json", "turbo.json");
    writeFileSync(
      join(root, "pnpm-workspace.yaml"),
      `${readFileSync(join(root, "pnpm-workspace.yaml"), "utf8")}configDependencies:\n  fixture-config: 1.0.0+sha512-${"A".repeat(86)}==\n`,
    );
    expect(checkPmIsolation(root, reviewed)).toEqual([]);
  });

  it("gives the same install and settings whatever the user's or global configuration and npm_config_* variables say", () => {
    const hostile = {
      npm_config_ignore_pnpmfile: "false",
      npm_config_side_effects_cache: "true",
      npm_config_minimum_release_age: "0",
    };
    const isolated = installFixture({ workspace: committedWorkspace(), env: hostile });
    expect(
      [".pre", "", ".post", ".root", ".hook"].filter((s) => existsSync(isolated.marker + s)),
    ).toEqual([]);
    const settings = (i) =>
      ["ignore-scripts", "ignore-pnpmfile", "side-effects-cache", "minimum-release-age"].map(i.get);
    expect(settings(isolated)).toEqual(["true", "true", "false", "10080"]);
    rmSync(join(isolated.home, ".npmrc"));
    rmSync(join(isolated.home, ".config"), { recursive: true });
    rmSync(join(isolated.home, "Library"), { recursive: true });
    expect(
      settings({
        get: (k) =>
          run(pnpmBin(), ["config", "get", k], {
            cwd: isolated.ws,
            env: { PATH: process.env.PATH, HOME: isolated.home },
          }).stdout.trim(),
      }),
    ).toEqual(settings(isolated));
    // Control: without the T15 settings, the user's configuration loads its pnpmfile hook into this install.
    const exposed = installFixture({
      workspace: committedWorkspace(["ignorePnpmfile", "sideEffectsCache"]),
    });
    expect(existsSync(`${exposed.marker}.hook`)).toBe(true);
  });
});

describe("AC7 — the release-group rules, engineered (REQ-PLAT-209, REQ-PLAT-215, REQ-PLAT-216)", () => {
  it("requires pnpm at an exact version for a Heniochos-managed extension install", () => {
    for (const installer of [
      { name: "npm", version: "11.0.0" },
      { name: "yarn", version: "4.0.0" },
      { name: "bun", version: "1.2.0" },
      { name: "pnpm", version: "^10.0.0" },
      undefined,
    ]) {
      expect(checkInstaller(installer, RULES), JSON.stringify(installer)).toMatchObject({
        ok: false,
        error: { code: "supply-chain/installer-not-conformant" },
      });
      expect(admitExtensionInstall({ installer, packages: [] }, RULES).ok).toBe(false);
    }
    expect(checkInstaller({ name: "pnpm", version: "10.32.1" }, RULES)).toBeNull();
  });

  it("proposes updates weekly and raises each re-review trigger immediately; automation never merges or grants exceptions", () => {
    expect(nextProposalDue("2001-02-03T00:00:00.000Z", UPDATES)).toBe("2001-02-10T00:00:00.000Z");
    const from = {
      id: "npm:fixture-runtime@1.0.0",
      version: "1.0.0",
      publisher: "fixture-publisher",
      maintainers: ["a", "b"],
      licence: "MIT",
      native: false,
      installSteps: [],
      protocols: ["mcp/1"],
      advisories: [],
    };
    const quiet = {
      ...from,
      id: "npm:fixture-runtime@1.0.1",
      version: "1.0.1",
      maintainers: ["b", "a"],
    };
    expect(planUpdate(from, quiet, UPDATES)).toEqual({
      from: from.id,
      to: quiet.id,
      triggers: [],
      review: "weekly",
      merge: "human",
      exceptions: "none",
    });
    const each = {
      security: { advisories: ["GHSA-0000-0000-0001"] },
      malware: { advisories: ["MAL-2001-1"] },
      ownership: { publisher: "someone-else" },
      licence: { licence: "BUSL-1.1" },
      "native-payload": { native: true },
      "protocol-api": { version: "2.0.0" },
    };
    expect(Object.keys(each).sort()).toEqual(Object.keys(TRIGGERS).sort());
    expect([...UPDATES.reReviewTriggers].sort()).toEqual(Object.keys(TRIGGERS).sort());
    for (const [trigger, change] of Object.entries(each)) {
      expect(planUpdate(from, { ...quiet, ...change }, UPDATES), trigger).toMatchObject({
        triggers: [trigger],
        review: "immediate",
      });
    }
    expect(planUpdate(from, { ...quiet, maintainers: ["a"] }, UPDATES).triggers).toEqual([
      "ownership",
    ]);
    expect(planUpdate(from, { ...quiet, installSteps: ["postinstall"] }, UPDATES).triggers).toEqual(
      ["native-payload"],
    );
    expect(planUpdate(from, { ...quiet, protocols: ["mcp/2"] }, UPDATES).triggers).toEqual([
      "protocol-api",
    ]);
  });

  it("rolls back only to a retained, unrevoked artifact admitted under the current policy from the same source", () => {
    const target = {
      id: "npm:fixture-runtime@1.0.0",
      integrity: closure.artifacts.find((a) => a.name === "fixture-runtime").integrity,
      source: "https://registry.npmjs.org",
    };
    const admission = {
      policyDigest: TRUSTED_POLICY_DIGEST,
      decision: "admit",
      artifacts: [{ artifact: target.id, result: "pass" }],
    };
    const ok = {
      target,
      current: { source: target.source },
      retained: [{ id: target.id, integrity: target.integrity }],
      revoked: [],
      admission,
    };
    const check = (x) =>
      checkRollback({ ...ok, ...x }, { trustedPolicyDigest: TRUSTED_POLICY_DIGEST });
    expect(check({})).toEqual([]);
    expect(check({ retained: [] })).toEqual(["rollback-not-retained"]);
    expect(
      check({ retained: [{ id: target.id, integrity: `sha512:${"ab".repeat(64)}` }] }),
    ).toEqual(["rollback-not-retained"]);
    expect(check({ revoked: [target.integrity] })).toEqual(["rollback-revoked"]);
    expect(check({ current: { source: "https://mirror.example.invalid" } })).toEqual([
      "rollback-source-changed",
    ]);
    // An admission under any other policy, a lowered floor among them, never admits a rollback.
    const lowered = structuredClone(POLICY);
    lowered.rules.floorSeconds = 86_400;
    expect(check({ admission: { ...admission, policyDigest: jsonDigest(lowered) } })).toEqual([
      "rollback-policy-not-current",
    ]);
    expect(check({ admission: null })).toEqual(["rollback-policy-not-current"]);
    expect(check({ admission: { ...admission, decision: "reject" } })).toEqual([
      "rollback-policy-fail",
    ]);
    expect(
      check({ admission: { ...admission, artifacts: [{ artifact: target.id, result: "fail" }] } }),
    ).toEqual(["rollback-policy-fail"]);
  });
});

describe("AC8 — LV-11 registration, each check with its mutant (SD-002)", () => {
  const T15 = [
    "plat-211.provenance",
    "plat-212.signatures-feeds",
    "plat-220.release-outcome",
    "plat-213.install-execution",
    "plat-213.install-hooks",
    "plat-214.pm-isolation",
  ];
  it("registers the six checks over the rows they close", () => {
    const entries = registry.filter((e) => T15.includes(e.id));
    expect(entries.map((e) => e.id).sort()).toEqual([...T15].sort());
    expect([...new Set(entries.flatMap((e) => e.requirements))].sort()).toEqual([
      "REQ-DX-513",
      "REQ-PLAT-211",
      "REQ-PLAT-212",
      "REQ-PLAT-213",
      "REQ-PLAT-214",
      "REQ-PLAT-220",
      "REQ-SEC-308",
    ]);
    expect(entries.every((e) => e.module === "../admission/supply-checks.mjs")).toBe(true);
  });

  it("is not-run without supply evidence, never reaches the network, and fails on committed evidence that does not verify", async () => {
    expect(process.env.ADMISSION_LIVE).not.toBe("1");
    const root = fixtureRoot();
    for (const c of [provenanceCheck, signaturesFeedsCheck, releaseOutcomeCheck]) {
      expect(await c.run({ root })).toEqual({ notRun: "evidence-not-collected" });
    }
    // A committed bundle signed by a key the trusted policy does not pin: provenance passes, signatures and the release fail.
    for (const r of [closure, supplyBundle({ policyDigest: TRUSTED_POLICY_DIGEST })]) {
      expect(writeAudit(root, r).ok).toBe(true);
    }
    expect(await provenanceCheck.run({ root })).toMatchObject({
      findings: [],
      details: { evidence: "committed", checked: 4 },
    });
    const sig = await signaturesFeedsCheck.run({ root });
    expect(new Set(codes(sig.findings))).toEqual(new Set(["signature.signature-invalid"]));
    expect(sig.findings.find((f) => f.path === "pnpm-lock.yaml")).toBeDefined();
    expect(await releaseOutcomeCheck.run({ root })).toMatchObject({
      findings: [{ rule: "REQ-PLAT-220", code: "release.rejected" }],
      details: { outcome: "release-blocked" },
    });
    // An untrusted policy fails every T15 check closed.
    writeFileSync(
      join(root, POLICY_FILE),
      JSON.stringify({ ...POLICY, rules: { ...POLICY.rules, floorSeconds: 60 } }),
    );
    for (const c of [provenanceCheck, installHooksCheck, pmIsolationCheck]) {
      expect(codes((await c.run({ root, artifacts: [] })).findings)).toEqual([
        "admission.policy-untrusted",
      ]);
    }
  });

  it("refuses an installed closure package that needs an install step, and passes the worktree's own installed closure", async () => {
    expect(await installExecutionCheck.run({ root: fixtureRoot(), artifacts: [] })).toEqual({
      notRun: "closure-not-installed",
    });
    const own = await installExecutionCheck.run({ root: REPO_ROOT, artifacts: [] });
    expect(own).toMatchObject({ findings: [], details: { refused: [] } });
    expect(own.details.installed).toBeGreaterThan(0);
    const root = copyFromRepo(tempDir(), POLICY_FILE, "package.json");
    const store = "node_modules/.pnpm/fixture-hook@1.0.0/node_modules/fixture-hook";
    writeTree(root, {
      [`${store}/package.json`]: {
        name: "fixture-hook",
        version: "1.0.0",
        scripts: { postinstall: "node x" },
      },
      "node_modules/.pnpm/@fixture+native@1.0.0/node_modules/@fixture/native/package.json": {
        name: "@fixture/native",
        version: "1.0.0",
      },
      "node_modules/.pnpm/@fixture+native@1.0.0/node_modules/@fixture/native/binding.gyp": "{}",
    });
    // A dependent's symlink to the same package is not a second package.
    mkdirSync(join(root, "node_modules/.pnpm/fixture-user@1.0.0/node_modules"), {
      recursive: true,
    });
    symlinkSync(
      "../../fixture-hook@1.0.0/node_modules/fixture-hook",
      join(root, "node_modules/.pnpm/fixture-user@1.0.0/node_modules/fixture-hook"),
    );
    const r = await installExecutionCheck.run({
      root,
      artifacts: [
        {
          file: "a.tgz",
          name: "@heniochos/a",
          version: "0.0.0",
          manifest: { scripts: { install: "x" } },
          entries: ["package/package.json"],
        },
      ],
    });
    expect(r.findings.map((f) => `${f.rule} ${f.code} ${f.path}`)).toEqual([
      "REQ-SEC-308 install-step-refused node_modules/.pnpm/@fixture+native@1.0.0/node_modules/@fixture/native/package.json",
      `REQ-SEC-308 install-step-refused ${store}/package.json`,
      "REQ-SEC-308 packed-install-step a.tgz",
    ]);
    expect(r.details.refused.map((x) => [x.package, x.code, x.reason])).toEqual([
      ["npm:@fixture/native@1.0.0", "trust/install_script", "native-build-step"],
      ["npm:fixture-hook@1.0.0", "trust/install_script", "lifecycle-script"],
    ]);
  });

  it("passes the committed workspace's hooks and isolation checks", async () => {
    expect(await installHooksCheck.run({ root: REPO_ROOT, artifacts: [] })).toEqual({
      findings: [],
      details: { packed: 0 },
    });
    expect(await pmIsolationCheck.run({ root: REPO_ROOT })).toEqual({ findings: [] });
    expect(installSteps({ scripts: { prepare: "x" } }, [], RULES.installHooks)).toEqual([]);
    expect(jsonDigest(POLICY)).toBe(TRUSTED_POLICY_DIGEST);
  });
});
