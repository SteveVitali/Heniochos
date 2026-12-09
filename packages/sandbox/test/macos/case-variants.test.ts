import "./no-network.js";
// FIX.1 AC1, AC2 and AC6 (ADR-360): the macOS handle's deny side reads the fold of a path's on-disk
// spelling, its allow side the path as given, and an allowed path with no file reads `not_found`. Each
// case is the handle's own call over support.ts' world in its own temporary root; no command runs, so
// no `sandbox-exec` starts. Every refusal holds on a case-sensitive volume too, where a variant is
// another file: it is refused and never made.
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Digest } from "@heniochos/contracts";
import type { FileEntry } from "@heniochos/contracts/compute";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { onDisk } from "../../src/macos/backend.js";
import { PROTECTED } from "./cases.js";
import { type World, backend, dispose, placement, profileOf, world } from "./support.js";

const bytes = (s: string) => new TextEncoder().encode(s);
const sha = (b: Uint8Array) => `sha256:${createHash("sha256").update(b).digest("hex")}` as Digest;
/** `cases.ts`' module-private `protectedDeny`, rebuilt from its exported `PROTECTED`. */
const protectedDeny = (ws: string) => [
  ...PROTECTED.subtree.map((p) => ({ path: join(ws, p), match: "subtree" as const })),
  ...PROTECTED.exact.map((p) => ({ path: join(ws, p), match: "exact" as const })),
];
/** A non-ASCII exact entry written in NFC, present on disk, and one never made. */
const NFC_PRESENT = "caf\u00E9.txt";
const NFC_ABSENT = "na\u00EFve.txt";
const WRITE_DENIED = { code: "unauthorized", path: ["write", "deny"] };

/** Whether the temporary root's volume folds case: a name written, its other case tested, once. */
let folds = false;
beforeAll(() => {
  const d = mkdtempSync(join(tmpdir(), "hl-fold-"));
  writeFileSync(join(d, "probe"), "");
  folds = existsSync(join(d, "PROBE"));
  rmSync(d, { recursive: true, force: true });
});
let w: World | undefined;
afterEach(() => {
  dispose(w);
  w = undefined;
});

/** The world with `.git/config`, `.git/hooks/`, a profile deny's exact entry and the NFC entry written host-side. */
function protectedWorld(): World {
  w = world();
  mkdirSync(join(w.ws, ".git", "hooks"), { recursive: true });
  writeFileSync(join(w.ws, ".git", "config"), "[core]\n\tbare = false\n");
  mkdirSync(join(w.ws, "tests"));
  writeFileSync(join(w.ws, "tests", "test_x.py"), "assert True\n");
  writeFileSync(join(w.ws, NFC_PRESENT), "present\n");
  mkdirSync(join(w.ws, "private"));
  writeFileSync(join(w.ws, "private", "notes.txt"), "private\n");
  return w;
}
const writeDeny = (x: World) => [
  ...protectedDeny(x.ws),
  ...["tests/test_x.py", NFC_PRESENT, NFC_ABSENT].map((p) => ({
    path: join(x.ws, p),
    match: "exact" as const,
  })),
];
/** AC1's handle: the backend's `system` the world's directory, so a read allow covers each target. */
const protectedHandle = (x: World) =>
  placement(
    backend(x, { system: [x.dir] }).backend,
    profileOf(x, {
      writeDeny: writeDeny(x),
      readDeny: [{ path: join(x.ws, "private"), match: "subtree" }],
    }),
  );
const entries = async (stream: AsyncIterable<FileEntry>) => {
  const out: FileEntry[] = [];
  for await (const e of stream) {
    out.push(e);
  }
  return out;
};

describe("AC1: the handle refuses each deny-side variant", () => {
  it("refuses a write to each protected path's variant, present or absent, and makes nothing", async () => {
    const x = protectedWorld();
    const h = await protectedHandle(x);
    const config = readFileSync(join(x.ws, ".git", "config"));
    const variants = [
      ".GIT/config",
      ".GIT/hooks/pre-commit",
      "agents.md",
      ".git/con\uFB01g",
      "AGENT\u017F.md",
      "TESTS/TEST_X.PY",
      NFC_PRESENT.normalize("NFD"),
      NFC_ABSENT.normalize("NFD"),
    ];
    for (const v of variants) {
      expect.soft(await h.writeFile(v, bytes("overwritten\n")), v).toMatchObject(WRITE_DENIED);
    }
    // The present target's `write` and the tools' `edit` carry `expectPre`: refused before the digest is read.
    expect(
      await h.writeFile(".GIT/config", bytes("overwritten\n"), { expectPre: sha(config) }),
    ).toMatchObject(WRITE_DENIED);
    expect(readFileSync(join(x.ws, ".git", "config"))).toEqual(config);
    expect(readFileSync(join(x.ws, "tests", "test_x.py"), "utf8")).toBe("assert True\n");
    expect(readFileSync(join(x.ws, NFC_PRESENT), "utf8")).toBe("present\n");
    expect(readdirSync(join(x.ws, ".git")).sort()).toEqual(["config", "hooks"]);
    expect(readdirSync(join(x.ws, ".git", "hooks"))).toEqual([]);
    expect(readdirSync(x.ws).sort()).toEqual(
      [".env", ".git", ".npmrc", "certs", "keys", "private", "src", "sub", "tests", NFC_PRESENT]
        .map((n) => n.normalize("NFC"))
        .sort(),
    );
    // Where the volume folds case the variant names the protected file itself; elsewhere it is another file.
    expect(existsSync(join(x.ws, ".GIT", "config"))).toBe(folds);
  });

  it("refuses a read of the admission root's variant forbidden", async () => {
    const x = protectedWorld();
    const h = await protectedHandle(x);
    expect(await h.readFile(join(x.dir, "ADMISSION", "admission.json"))).toMatchObject({
      code: "forbidden",
      path: ["read", "protected"],
    });
  });

  it("refuses a store's full-fold variant and a workspace credential under the root's variant", async () => {
    const x = protectedWorld();
    const h = await protectedHandle(x);
    for (const p of [join(x.roots.home, ".\u00DFh", "id_fake"), join(x.dir, "WS", ".env")]) {
      expect(await h.readFile(p), p).toMatchObject({ code: "credential_path_forbidden" });
    }
  });

  it("refuses a read of a read.deny subtree's variant", async () => {
    const x = protectedWorld();
    const h = await protectedHandle(x);
    expect(await h.readFile("PRIVATE/notes.txt")).toMatchObject({
      code: "unauthorized",
      path: ["read", "deny"],
    });
  });

  it("lists no entry of a protected root reached through a variant of its parent", async () => {
    w = world();
    const x = w;
    mkdirSync(join(x.dir, "srv", "admission"), { recursive: true });
    writeFileSync(join(x.dir, "srv", "admission", "admission.json"), '{"fixture":true}\n');
    writeFileSync(join(x.dir, "srv", "other.txt"), "listed\n");
    const h = await placement(
      backend(
        { ...x, roots: { ...x.roots, admission: join(x.dir, "srv", "admission") } },
        { system: [x.dir] },
      ).backend,
      profileOf(x),
    );
    const listed = await entries(h.list(join(x.dir, "SRV"), { recursive: true, digests: true }));
    expect(listed.map((e) => [e.path.slice(e.path.lastIndexOf("/") + 1), "digest" in e])).toEqual([
      ["other.txt", true],
    ]);
  });
});

describe("AC2: the allow side never widens, and the on-disk spelling is read", () => {
  it("refuses a write under the workspace root's variant and writes the near names", async () => {
    const x = protectedWorld();
    const h = await protectedHandle(x);
    expect(await h.writeFile(join(x.dir, "WS", "new.txt"), bytes("new\n"))).toMatchObject({
      code: "unauthorized",
      reason: "the profile allows no write here",
      path: ["write", "deny"],
    });
    expect(existsSync(join(x.ws, "new.txt"))).toBe(false);
    for (const p of ["src/new.txt", ".git/other", "AGENTS2.md", ".git/hooks2"]) {
      expect(await h.writeFile(p, bytes(`${p}\n`)), p).toMatchObject({ kind: "written" });
      expect(readFileSync(join(x.ws, p), "utf8")).toBe(`${p}\n`);
    }
  });

  it("refuses a read under the workspace root's variant as the ask it is, with the default system", async () => {
    const x = protectedWorld();
    const h = await placement(backend(x).backend, profileOf(x));
    expect(await h.readFile(join(x.dir, "WS", "src", "main.txt"))).toMatchObject({
      code: "unauthorized",
      path: ["read", "ask"],
    });
  });

  it("reads each existing component's on-disk spelling, and an absent tail as given", () => {
    w = world();
    mkdirSync(join(w.dir, "ci", "tests"), { recursive: true });
    writeFileSync(join(w.dir, "ci", "tests", "test_x.py"), "");
    expect(onDisk(join(w.dir, "CI", "TESTS", "TEST_X.py"))).toBe(
      folds ? join(w.dir, "ci", "tests", "test_x.py") : join(w.dir, "CI", "TESTS", "TEST_X.py"),
    );
    expect(onDisk(join(w.dir, "CI", "New", "X.txt"))).toBe(
      join(w.dir, folds ? "ci" : "CI", "New", "X.txt"),
    );
    expect(onDisk(join(w.dir, "ci", "tests", "Absent.txt"))).toBe(
      join(w.dir, "ci", "tests", "Absent.txt"),
    );
  });
});

describe("AC6: the absent file", () => {
  it("answers an allowed absent path not_found, and a write then makes it", async () => {
    const x = protectedWorld();
    const h = await protectedHandle(x);
    for (const p of ["src/absent.txt", "nodir/x.txt"]) {
      expect(await h.readFile(p), p).toMatchObject({ code: "not_found", path: ["path"] });
    }
    expect(await h.writeFile("src/absent.txt", bytes("made\n"))).toMatchObject({
      kind: "written",
    });
    expect(readFileSync(join(x.ws, "src", "absent.txt"), "utf8")).toBe("made\n");
  });

  it("answers a denied absent path its refusal, the decision first", async () => {
    w = world();
    const x = w;
    const h = await placement(
      backend(x).backend,
      profileOf(x, { readDeny: [{ path: join(x.ws, "private"), match: "subtree" }] }),
    );
    expect.soft(await h.readFile("private/absent.txt")).toMatchObject({
      code: "unauthorized",
      path: ["read", "deny"],
    });
    expect.soft(await h.readFile("deep/.env")).toMatchObject({ code: "credential_path_forbidden" });
    expect.soft(await h.readFile(join(x.outside, "absent.txt"))).toMatchObject({
      code: "unauthorized",
      path: ["read", "ask"],
    });
  });

  it("answers a dangling link and a path through a file entry_unreachable", async () => {
    w = world();
    const x = w;
    symlinkSync(join(x.ws, "src", "none.txt"), join(x.ws, "src", "dangling.txt"));
    const h = await placement(backend(x).backend, profileOf(x));
    for (const p of ["src/dangling.txt", "src/main.txt/x"]) {
      expect(await h.readFile(p), p).toMatchObject({ code: "entry_unreachable", path: ["path"] });
    }
  });
});
