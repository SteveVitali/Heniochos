// T46 AC8, the lists (SD-093; spec Appendix D.2): `heniochos/credential-stores@1` and
// `heniochos/credential-files@1` load as data equal to the spec's lists, and they match the paths
// where T3's fake credentials live: each fixture file holds a value built with `fakeCredential` that
// T3's patterns find, and its path falls under the right list. The spec is a frozen, pinned artifact,
// so reading the lists from it holds data and source equal.
import { readFileSync } from "node:fs";
import { fakeCredential, findCredentials } from "@heniochos/contracts";
import { CREDENTIAL_LISTS } from "@heniochos/contracts/authority";
import { CREDENTIAL_PATH_LISTS, HENIOCHOS_STORES, matchesCredentialList } from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";

const spec = readFileSync(
  new URL("../../../docs/2_canonical_spec.md", import.meta.url),
  "utf8",
).split("\n");
const listed = (id: string) =>
  [
    ...(spec.find((l) => l.startsWith(`- \`${id}\``)) ?? "")
      .replace(`\`${id}\``, "")
      .matchAll(/`([^`]+)`/gu),
  ].map((m) => m[1]);
const HOME = "/fixture-home/user";

describe("the credential path lists (SD-093)", () => {
  it("names both lists contracts reserves, and holds each exactly as Appendix D.2 lists it", () => {
    expect(Object.keys(CREDENTIAL_PATH_LISTS).sort()).toEqual([...CREDENTIAL_LISTS].sort());
    expect([...CREDENTIAL_PATH_LISTS["heniochos/credential-stores@1"].patterns]).toEqual(
      listed("heniochos/credential-stores@1"),
    );
    expect(
      spec.some((l) => l.includes("and the Heniochos custody, keystore and secrets directories")),
    ).toBe(true);
    expect([...HENIOCHOS_STORES]).toEqual(["custody", "keystore", "secrets"]);
    expect([...CREDENTIAL_PATH_LISTS["heniochos/credential-files@1"].patterns]).toEqual(
      listed("heniochos/credential-files@1"),
    );
    expect(Object.isFrozen(CREDENTIAL_PATH_LISTS["heniochos/credential-files@1"].patterns)).toBe(
      true,
    );
  });

  it("matches every workspace file where a T3 fake credential lives, and no ordinary source file", () => {
    const fixtures = [
      [".env", "anthropic-api-key"],
      ["services/api/.env.production", "openai-api-key"],
      [".npmrc", "npm-token"],
      ["pkg/.pypirc", "github-token"],
      [".netrc", "github-token"],
      [".git-credentials", "github-fine-grained-token"],
      ["certs/server.pem", "private-key-block"],
      ["deploy/id_ed25519", "private-key-block"],
      ["CONFIG/.ENV", "aws-access-key-id"],
    ] as const;
    for (const [path, pattern] of fixtures) {
      expect(
        findCredentials(`secret=${fakeCredential(pattern, 3)}`).map((s) => s.pattern),
        path,
      ).toContain(pattern);
      expect(matchesCredentialList("heniochos/credential-files@1", path), path).toBe(true);
    }
    for (const path of [
      "src/env.ts",
      "docs/.envrc-notes.md",
      "README.md",
      "src/identity.ts",
      "pem/notes.txt",
      "src/.env-notes/../ok.txt",
    ]) {
      expect(matchesCredentialList("heniochos/credential-files@1", path), path).toBe(false);
    }
  });

  it("reads a path after dropping empty and dot segments and resolving `..`, so no other spelling escapes a pattern", () => {
    for (const path of [
      "a//.env",
      "./.env",
      "src/../.env",
      "../.env",
      "/.env",
      "keys/./server.pem",
      ".npmrc/",
    ]) {
      expect(matchesCredentialList("heniochos/credential-files@1", path), path).toBe(true);
    }
    const roots = { home: `${HOME}/`, heniochos: { secrets: "/fixture-state//secrets/" } };
    for (const p of [
      `${HOME}//.ssh/id_rsa`,
      `${HOME}/projects/../.ssh/id_rsa`,
      `${HOME}/./.aws/credentials`,
      "/fixture-state/secrets/./bound",
    ]) {
      expect(matchesCredentialList("heniochos/credential-stores@1", p, roots), p).toBe(true);
    }
    for (const p of [`${HOME}/.ssh/../notes.txt`, `${HOME}/.`]) {
      expect(matchesCredentialList("heniochos/credential-stores@1", p, roots), p).toBe(false);
    }
  });

  it("matches the stores under the home directory and the configured Heniochos directories, and nothing without its root", () => {
    const roots = {
      home: HOME,
      heniochos: { custody: "/fixture-state/custody", keystore: "/fixture-state/keys" },
    };
    for (const p of [
      ".ssh/id_rsa",
      ".ssh",
      ".aws/credentials",
      ".config/gh/hosts.yml",
      ".kube/config",
      ".docker/config.json",
      "Library/Keychains/login.keychain-db",
      ".claude/settings.json",
      ".codex/auth.json",
      ".SSH/id_rsa",
    ]) {
      expect(matchesCredentialList("heniochos/credential-stores@1", `${HOME}/${p}`, roots), p).toBe(
        true,
      );
    }
    for (const p of ["/fixture-state/custody/kek", "/fixture-state/keys/keys.db"]) {
      expect(matchesCredentialList("heniochos/credential-stores@1", p, roots), p).toBe(true);
    }
    for (const p of [
      `${HOME}/.kube/cache/x`,
      `${HOME}/projects/app/.npmrc`,
      `${HOME}/.sshconfig`,
      "/elsewhere/.ssh/id_rsa",
      HOME,
    ]) {
      expect(matchesCredentialList("heniochos/credential-stores@1", p, roots), p).toBe(false);
    }
    expect(matchesCredentialList("heniochos/credential-stores@1", `${HOME}/.ssh/id_rsa`)).toBe(
      false,
    );
  });
});
