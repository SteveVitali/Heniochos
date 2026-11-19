// AC3 (REQ-PLAT-105) and AC4 (SD-174): the committed package-manager configuration and its mutants.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import YAML from "yaml";
import { REPO_ROOT, run, sha256 } from "../lib/common.mjs";
import { pnpmBin } from "../pack/harness.mjs";
import { checkPmConfig } from "../release-age/floor.mjs";
import { copyFromRepo, tempDir, writeTree } from "./helpers.mjs";

const NOW = new Date("2000-03-01T00:00:00Z");
const RESOLVED = "2000-02-01T00:00:00Z";
const codes = (findings) => findings.map((f) => f.code);

/** A root with the committed workspace configuration and a one-package lockfile resolved at RESOLVED. */
function fixtureRoot({
  version = "1.2.0",
  published = "2000-01-01T00:00:00Z",
  workspace = (ws) => ws,
  exceptions = [],
} = {}) {
  const root = copyFromRepo(tempDir(), "pnpm-workspace.yaml", "package.json");
  const ws = workspace(YAML.parse(readFileSync(join(root, "pnpm-workspace.yaml"), "utf8")));
  const lock = `lockfileVersion: '9.0'\n\npackages:\n\n  left-pad@${version}:\n    resolution: {integrity: sha512-x}\n`;
  writeTree(root, {
    "pnpm-workspace.yaml": YAML.stringify(ws),
    "pnpm-lock.yaml": lock,
    "tooling/release-age/exceptions.json": { exceptions },
    "tooling/release-age/lock-times.json": {
      resolvedAt: RESOLVED,
      lockfileSha256: sha256(lock),
      published: { [`left-pad@${version}`]: published },
    },
  });
  return root;
}

const review = (artifact) => ({
  artifact,
  integrity: "sha512-x",
  advisory: "advisory ref",
  releaseNotes: "notes ref",
  reviewedBy: "a reviewer",
  reviewedAt: "2000-01-30T00:00:00Z",
});

describe("release-age floor (REQ-PLAT-105)", () => {
  it("passes on the committed configuration and lockfile", () => {
    expect(checkPmConfig(REPO_ROOT)).toEqual([]);
  });

  it("fails when the setting is removed, lowered, or met by an unnamed exception", () => {
    expect(codes(checkPmConfig(fixtureRoot(), NOW))).toEqual([]);
    expect(
      codes(
        checkPmConfig(fixtureRoot({ workspace: ({ minimumReleaseAge: _, ...ws }) => ws }), NOW),
      ),
    ).toEqual(["floor-absent"]);
    expect(
      codes(
        checkPmConfig(
          fixtureRoot({ workspace: (ws) => ({ ...ws, minimumReleaseAge: 10079 }) }),
          NOW,
        ),
      ),
    ).toEqual(["floor-weakened"]);
    for (const entry of ["left-pad", "left-*", "left-pad@1.2.0 || 1.3.0"]) {
      expect(
        codes(
          checkPmConfig(
            fixtureRoot({ workspace: (ws) => ({ ...ws, minimumReleaseAgeExclude: [entry] }) }),
            NOW,
          ),
        ),
      ).toEqual(["exception-unnamed"]);
    }
    expect(
      codes(
        checkPmConfig(
          fixtureRoot({
            workspace: (ws) => ({ ...ws, minimumReleaseAgeExclude: ["left-pad@1.2.0"] }),
          }),
          NOW,
        ),
      ),
    ).toEqual(["exception-unreviewed"]);
    const npmrcRoot = fixtureRoot();
    writeFileSync(join(npmrcRoot, ".npmrc"), "minimum-release-age=0\n");
    expect(codes(checkPmConfig(npmrcRoot, NOW))).toEqual(["setting-outside-workspace-config"]);
  });

  it("judges the lockfile against recorded publish instants, offline", () => {
    const inside = { version: "1.3.0", published: "2000-01-29T00:00:00Z" };
    const found = checkPmConfig(fixtureRoot(inside), NOW);
    expect(found).toEqual([
      {
        rule: "REQ-PLAT-105",
        code: "resolved-inside-floor",
        path: "pnpm-lock.yaml",
        line: 5,
        column: null,
      },
    ]);
    expect(
      codes(
        checkPmConfig(fixtureRoot({ version: "1.2.0", published: "2000-01-01T00:00:00Z" }), NOW),
      ),
    ).toEqual([]);
    const named = {
      ...inside,
      workspace: (ws) => ({ ...ws, minimumReleaseAgeExclude: ["left-pad@1.3.0"] }),
      exceptions: [review("left-pad@1.3.0")],
    };
    expect(codes(checkPmConfig(fixtureRoot(named), NOW))).toEqual([]);
    const otherArtifact = {
      ...named,
      exceptions: [{ ...review("left-pad@1.3.0"), integrity: "sha512-other" }],
    };
    expect(codes(checkPmConfig(fixtureRoot(otherArtifact), NOW))).toEqual([
      "resolved-inside-floor",
    ]);
    expect(codes(checkPmConfig(fixtureRoot({ published: null }), NOW))).toEqual([
      "publish-time-unknown",
    ]);
    expect(codes(checkPmConfig(fixtureRoot({ published: "2000-02-02T00:00:00Z" }), NOW))).toEqual([
      "publish-time-contradictory",
    ]);
    const stale = fixtureRoot();
    writeFileSync(
      join(stale, "pnpm-lock.yaml"),
      `${readFileSync(join(stale, "pnpm-lock.yaml"), "utf8")}\n`,
    );
    expect(codes(checkPmConfig(stale, NOW))).toEqual(["lock-times-stale"]);
  });
});

describe("lifecycle scripts off (SD-174)", () => {
  it("flags a configuration that re-enables lifecycle scripts", () => {
    expect(
      codes(checkPmConfig(fixtureRoot({ workspace: ({ ignoreScripts: _, ...ws }) => ws }), NOW)),
    ).toEqual(["lifecycle-scripts-enabled"]);
    expect(
      codes(
        checkPmConfig(
          fixtureRoot({ workspace: (ws) => ({ ...ws, onlyBuiltDependencies: ["x"] }) }),
          NOW,
        ),
      ),
    ).toEqual(["build-allowance-present"]);
  });

  it("installs a package with install scripts without running them", () => {
    const base = tempDir();
    const marker = join(base, "marker");
    const script = (suffix) =>
      `node -e "require('fs').writeFileSync(process.env.MARKER + '${suffix}', 'ran')"`;
    writeTree(base, {
      "fixture/package.json": {
        name: "fixture-install-script",
        version: "1.0.0",
        scripts: { preinstall: script(".pre"), install: script(""), postinstall: script(".post") },
      },
    });
    const install = (workspaceYaml) => {
      const ws = writeTree(tempDir(), {
        "package.json": {
          name: "consumer",
          private: true,
          scripts: { postinstall: script(".root") },
          dependencies: { "fixture-install-script": `file:${join(base, "fixture")}` },
        },
        "pnpm-workspace.yaml": workspaceYaml,
      });
      // A clean environment: under `pnpm run`, the workspace's own settings arrive as npm_config_* variables.
      const r = run(pnpmBin(), ["install", "--offline"], {
        cwd: ws,
        env: { PATH: process.env.PATH, HOME: ws, MARKER: marker },
      });
      expect(r.status).toBe(0);
    };
    const committed = YAML.parse(readFileSync(join(REPO_ROOT, "pnpm-workspace.yaml"), "utf8"));
    install(YAML.stringify({ ...committed, onlyBuiltDependencies: ["fixture-install-script"] }));
    expect([".pre", "", ".post", ".root"].filter((s) => existsSync(marker + s))).toEqual([]);
    // Control: the same install with scripts allowed does run them, so the absence above is the setting's effect.
    install(
      YAML.stringify({
        storeDir: ".pnpm-store",
        onlyBuiltDependencies: ["fixture-install-script"],
      }),
    );
    expect([".pre", "", ".post", ".root"].filter((s) => existsSync(marker + s))).toEqual([
      ".pre",
      "",
      ".post",
      ".root",
    ]);
  });
});
