// T32's package checks (T50 and T94a extend the docs page's names): `keystore` depends on `contracts` alone, as package-graph.csv row 54 states;
// its source imports no other first-party package and no OS credential store; every refusal code it
// writes is snake_case (the refusal schema's form); the docs page names the surface and uses the
// neutral phrase.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BACKUP_PROFILES, CUSTODY_PROVIDERS, KEY_CLASSES } from "@heniochos/keystore";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const SRC = readdirSync(join(ROOT, "packages/keystore/src")).map(
  (f) => `packages/keystore/src/${f}`,
);

describe("the keystore manifest and source", () => {
  it("depends on contracts only, with testkit as a devDependency", () => {
    const m = JSON.parse(read("packages/keystore/package.json")) as Record<
      string,
      Record<string, string> | undefined
    >;
    expect([
      m.dependencies,
      Object.keys(m.peerDependencies ?? {}),
      Object.keys(m.devDependencies ?? {}).sort(),
    ]).toEqual([
      undefined,
      ["@heniochos/contracts"],
      ["@heniochos/contracts", "@heniochos/testkit"],
    ]);
    expect(
      read("docs/2_canonical_spec_artifacts/package-graph.csv")
        .split("\n")
        .find((l) => l.startsWith("keystore,")),
    ).toContain(",standalone-required,C0,contracts,,S4,");
    for (const f of SRC) {
      expect(
        read(f)
          .match(/from "(@heniochos\/[a-z-]+)/gu)
          ?.every((i) => i.endsWith("@heniochos/contracts")) ?? true,
        f,
      ).toBe(true);
    }
  });

  it("reaches no OS credential store and writes snake_case refusal codes only", () => {
    for (const f of SRC) {
      expect(read(f), f).not.toMatch(
        /\/usr\/bin\/security|node:child_process|\bspawn\(|\bexecFile|process\.env/u,
      );
    }
    const codes = SRC.flatMap((f) =>
      [...read(f).matchAll(/refus(?:e|al)\("([^"]+)"/gu)].map((m) => m[1] as string),
    );
    expect(codes.length).toBeGreaterThan(20);
    expect(codes.filter((c) => !/^[a-z][a-z0-9_]*$/u.test(c))).toEqual([]);
  });

  it("states the C0 vocabulary: kek-file the only admitted root, no os-backup profile", () => {
    expect(
      Object.entries(CUSTODY_PROVIDERS)
        .filter(([, p]) => p.tier === "C0" && (p.holds as readonly string[]).includes("kek"))
        .map(([n]) => n),
    ).toEqual(["kek-file"]);
    expect([Object.keys(BACKUP_PROFILES), KEY_CLASSES]).toEqual([
      ["no-escrow", "recovery-key", "kms"],
      ["kek", "scope-key", "secret", "master"],
    ]);
  });
});

describe("the keystore docs page", () => {
  it("names its surface and uses the neutral phrase", () => {
    const page = read("packages/keystore/README.md");
    for (const name of [
      "createKeystore",
      "serveCustody",
      "KEYSTORE_CHANNEL",
      "scopeKeys",
      "ScopeKeys",
      "ContentRelease",
      "secrets.put",
      "custody()",
      "checkBackupSet",
      "firstWriteEvidence",
      "SEALED_FORMAT",
      "CUSTODY_PROVIDERS",
      "BACKUP_PROFILES",
      "KEY_CLASSES",
      "custody_provider_not_admitted",
      "backup_profile_not_admitted",
      "custody_class_restricted",
      "release_decision_required",
      "key_class_not_releasable",
      "destroyKeys",
      "receipt(freeze)",
      "ratchet()",
      "DestructionEvidence",
      "erasureAppliedBody",
      "RECEIPT_STATUSES",
      "MAC_PURPOSES",
      "mac.mint",
      "mac.verify",
      "mac.rotate",
      "backup.export",
      "backup.restore",
      "scope_destroyed",
      "scope_frozen",
      "master_rotated",
      "mac_invalid",
      "backup_epoch_retired",
      "destruction_evidence_required",
      "keystore_settings_unenforced",
      "custodySecretSource",
      "holdImportedSecrets",
      "custody_locked",
    ]) {
      expect(page, name).toContain(name);
    }
    expect(page).toContain("This package contains no third-party proprietary material.");
    expect(page).not.toMatch(/prior project|predecessor|earlier codebase/iu);
  });
});
