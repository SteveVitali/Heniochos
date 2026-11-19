// T29 AC6: the parser and `contains` are pure TypeScript with no third-party runtime dependency (T8's
// gate): the part depends on `contracts` only, its sources import nothing else and no Node module, and
// its manifest and docs page keep the package graph's edges and the neutral phrase.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const files = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)],
  );

describe("the authority manifest and sources (AC6)", () => {
  it("depends on contracts only, with testkit as a devDependency, as the package graph's C0 row states", () => {
    const m = JSON.parse(read("packages/authority/package.json")) as Record<
      string,
      Record<string, string> | undefined
    >;
    expect([
      m["dependencies"],
      m["optionalDependencies"],
      Object.keys(m["peerDependencies"] ?? {}),
      Object.keys(m["devDependencies"] ?? {}).sort(),
    ]).toEqual([
      undefined,
      undefined,
      ["@heniochos/contracts"],
      ["@heniochos/contracts", "@heniochos/testkit"],
    ]);
    expect(
      read("docs/2_canonical_spec_artifacts/package-graph.csv")
        .split("\n")
        .find((l) => l.startsWith("authority,")),
    ).toContain(",core,standalone-required,C0,contracts;documents@C1,,S3,");
  });

  it("is pure TypeScript: every source imports only @heniochos/contracts, no Node module and no third-party package", () => {
    const sources = files("packages/authority/src");
    expect(sources.length).toBeGreaterThan(3);
    for (const f of sources) {
      expect(f.endsWith(".ts"), f).toBe(true);
      const specifiers = [...read(f).matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/gu)].map(
        (m) => m[1] as string,
      );
      expect(
        specifiers.filter(
          (s) =>
            !s.startsWith("./") &&
            s !== "@heniochos/contracts" &&
            !s.startsWith("@heniochos/contracts/"),
        ),
        f,
      ).toEqual([]);
    }
  });

  it("names its surface and uses the neutral phrase", () => {
    const page = read("packages/authority/README.md");
    for (const name of [
      "CAPABILITY_VOCABULARY",
      "admitCapabilityKind",
      "fromCapabilityV1",
      "planAuthorityBinding",
      "normalizeCapability",
      "contains",
      "attenuate",
      "normalizeCommands",
      "decomposeCommand",
      "decomposeArgv",
      "execCommands",
      "matchExecRules",
      "literalWords",
      "indirectionOf",
      "monitorVersionDigest",
      "EXEC_PARSER_VERSION",
      "capability_kind_unknown",
      "scope_free_text",
      "scope_condition_c1",
      "attenuation_widens",
      "exec_rule_invalid",
    ])
      expect(page, name).toContain(`\`${name}`);
    expect(page).toContain("This package contains no third-party proprietary material.");
    expect(page).not.toMatch(/prior project|predecessor|earlier codebase/iu);
  });
});
