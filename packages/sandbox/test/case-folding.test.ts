import "./macos/no-network.js";
// FIX.1 AC3 (ADR-360): the fold the deny side reads names by, and `sandbox`'s deny-side checks outside the
// handle under it: the credential matcher (refining ADR-178), the render's protected-root check, the
// manifest's own exclusions and the staged tree's `except`. Each variant is one a case-insensitive APFS
// volume resolves to the denied name. Pure but for the staged tree's temporary root; every credential
// file holds a fixture value only.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { RefusedError } from "@heniochos/contracts";
import type { SandboxProfile } from "@heniochos/contracts/authority";
import {
  type MaterializeRequest,
  loadWorkspaceManifest,
  materializeWorkspace,
  matchesCredentialList,
  scanWorkspace,
} from "@heniochos/sandbox";
import { renderProfile } from "@heniochos/sandbox/macos";
import { afterEach, describe, expect, it } from "vitest";
import { fold } from "../src/credentials.js";
import { SESSION, gateLog, materializeDeps, tempTree, treeOf } from "./fakes.js";

const drops: (() => void)[] = [];
afterEach(() => drops.splice(0).forEach((d) => d()));
const temp = (files: Record<string, string>) => {
  const t = tempTree(files);
  drops.push(() => t.drop());
  return t.dir;
};
const HOME = "/fixture-home/user";
const STORES = "heniochos/credential-stores@1";
const FILES = "heniochos/credential-files@1";
/** The floor's protected paths (`authority`'s `PROTECTED_PATHS`), as `sdk`'s copy scope excepts them under the root. */
const FLOOR_PROTECTED = [
  ".git/hooks/**",
  ".git/config",
  ".git/info/**",
  ".gitmodules",
  ".heniochos/**",
  "AGENTS.md",
  "CLAUDE.md",
  "GEMINI.md",
  ".claude/**",
  ".codex/**",
  ".cursor/**",
  ".mcp.json",
  ".vscode/mcp.json",
  ".bashrc",
  ".bash_profile",
  ".bash_login",
  ".profile",
  ".zshrc",
  ".zshenv",
  ".zprofile",
  ".zlogin",
];

describe("AC3: the fold", () => {
  it("joins the full case folds and the normalizations a case-insensitive volume joins", () => {
    expect(["\u00DF", "\u1E9E", "\uFB01", "\u017F", "\u212A"].map(fold)).toEqual([
      "ss",
      "ss",
      "fi",
      "s",
      "k",
    ]);
    expect(fold("caf\u00E9")).toBe(fold("cafe\u0301"));
    expect(fold("AGENTS.md")).toBe(fold("agents.md"));
  });

  it("keeps the full-width letters and U+0130 apart, joins U+0131 with i (erring closed), and is idempotent", () => {
    expect(fold("\uFF21\uFF27\uFF25\uFF2E\uFF34\uFF33")).not.toBe(fold("agents"));
    expect(fold("\u0130")).not.toBe(fold("i"));
    expect(fold("\u0131")).toBe("i");
    for (const s of [
      "\u00DF",
      "\u1E9E",
      "\uFB01",
      "\u0130",
      "caf\u00E9",
      ".GIT/Config",
      "\u212A",
    ]) {
      expect(fold(fold(s)), s).toBe(fold(s));
    }
  });
});

describe("AC3: the credential matcher folds the path, the roots and the patterns", () => {
  it("reads each store's full-fold variant under the home", () => {
    for (const p of [
      ".\u00DFh/id_x",
      ".password-\uFB06ore/x",
      ".con\uFB01g/gcloud/x",
      ".kube/con\uFB01g",
    ]) {
      expect.soft(matchesCredentialList(STORES, `${HOME}/${p}`, { home: HOME }), p).toBe(true);
    }
    const home = "/fixture-home/caf\u00E9";
    expect
      .soft(matchesCredentialList(STORES, `${home.normalize("NFD")}/.ssh/id_x`, { home }))
      .toBe(true);
    expect(matchesCredentialList(STORES, `${HOME}/.sshx/id_x`, { home: HOME })).toBe(false);
  });

  it("reads the workspace patterns in any case", () => {
    expect([".ENV", "a/.Env.local"].map((p) => matchesCredentialList(FILES, p))).toEqual([
      true,
      true,
    ]);
  });
});

describe("AC3: the render, the manifest and the staged tree", () => {
  it("refuses a protected root inside a variant of a root the box may reach", () => {
    const profile = {
      placement: "placement-1",
      grantSet: `sha256:${"a".repeat(64)}`,
      fs: {
        read: { allow: [{ path: "/fixture/ws", match: "subtree" }], deny: [], unmatched: "ask" },
        write: { allow: [{ path: "/fixture/ws", match: "subtree" }], deny: [] },
        forbid: [],
      },
    } as unknown as SandboxProfile;
    const roots = { home: HOME, admission: "/fixture/WS/admission", state: "/fixture/state" };
    expect(renderProfile(profile, { roots, runTemp: "/fixture/temp" })).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["roots"] },
    });
  });

  it("refuses an entry named in NFD under an exclusion written in NFC, and the scan skips and counts it", async () => {
    expect(
      loadWorkspaceManifest({
        schema: "heniochos/workspace-manifest@1",
        entries: { "cafe\u0301.txt": { kind: "file", content: { text: "x\n" } } },
        exclude: ["caf\u00E9.txt"],
      }),
    ).toMatchObject({ ok: false, error: { code: "exclusion_conflict" } });
    const dir = temp({ "src/cafe\u0301.txt": "x\n", "src/keep.txt": "keep\n" });
    const w = loadWorkspaceManifest({
      schema: "heniochos/workspace-manifest@1",
      entries: { app: { kind: "local", src: join(dir, "src"), select: "all" } },
      exclude: ["app/caf\u00E9.txt"],
    });
    if (!w.ok) {
      throw new Error(w.error.code);
    }
    const r = await scanWorkspace(w.value, { into: join(dir, "ws") });
    expect(r.ok && r.value.excluded).toBe(1);
    expect(Object.keys(treeOf(join(dir, "ws")))).toEqual(["app/keep.txt"]);
  });

  /** Materialises a manifest of file entries under `sdk`'s copy scope, with the refusal its effect threw. */
  async function staged(names: readonly string[]) {
    const dir = temp({});
    const w = loadWorkspaceManifest({
      schema: "heniochos/workspace-manifest@1",
      entries: Object.fromEntries(
        names.map((n) => [n, { kind: "file", content: { text: `${n}\n` } }]),
      ),
    });
    if (!w.ok) {
      throw new Error(w.error.code);
    }
    const root = join(dir, "ws");
    const request = {
      workspace: w.value,
      session: SESSION,
      root,
      mode: "copy",
      scope: { include: [`${root}/**`], except: FLOOR_PROTECTED.map((p) => `${root}/${p}`) },
    } as MaterializeRequest;
    const m = await materializeDeps({ log: gateLog() });
    let thrown: unknown;
    const gate = {
      ...m.deps.gate,
      run: ((proposal, context, exec) =>
        m.deps.gate.run(proposal, context, (permit) =>
          exec(permit).catch((e: unknown) => {
            thrown = e;
            throw e;
          }),
        )) as typeof m.deps.gate.run,
    };
    const r = await materializeWorkspace(request, { ...m.deps, gate });
    return { r, root, thrown };
  }

  it("refuses a staged variant of a protected path forbidden, and nothing reaches the root", async () => {
    for (const name of [".git/con\uFB01g", ".zpro\uFB01le"]) {
      const a = await staged(["README.md", name]);
      expect(a.thrown, name).toBeInstanceOf(RefusedError);
      expect((a.thrown as RefusedError).refusal).toMatchObject({
        code: "forbidden",
        path: ["scope"],
      });
      expect(a.r, name).toMatchObject({ ok: false, error: { code: "workspace_partial" } });
      expect(existsSync(a.root), name).toBe(false);
    }
  });

  it("materialises a manifest of ordinary files under the same scope", async () => {
    const a = await staged(["README.md", "src/main.ts", ".github/ci.yml"]);
    expect([a.r.ok, a.thrown]).toEqual([true, undefined]);
    expect(Object.keys(treeOf(a.root)).sort()).toEqual([
      ".github/ci.yml",
      "README.md",
      "src/main.ts",
    ]);
  });
});
