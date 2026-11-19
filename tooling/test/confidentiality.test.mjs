// T4 AC1, AC2 (SD-007; REQ-SCOPE-103, REQ-SCOPE-102): the term-list loading contract and the local
// confidentiality sweep over every surface, by location only. Dummy terms only; the real list is
// never opened (hand-off §4.5 item 3).
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { sweep } from "../sweeps/confidentiality.mjs";
import { cli, repo, snapshot, tgz, zip } from "./repo.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const SWEEP = "tooling/sweeps/confidentiality.mjs";
const TERM = "ZephyrQuill";
const OTHER = "Marrowgate";

/** A term list in its own directory, outside every fixture repository. */
function termList(text) {
  const file = join(tempDir(), "terms.txt");
  writeFileSync(file, text);
  return file;
}
const env = (list, floor = "2") => ({ CONF_TERMS: list, CONF_TERMS_FLOOR: floor });
const LIST = () => termList(`# dummy terms\n${TERM.toLowerCase()}\n\n${OTHER}\n`);
const codes = (output) =>
  output
    .split("\n")
    .filter((l) => /^(REQ|SD)-/.test(l))
    .map((l) => l.split(" ").slice(0, 3).join(" "));

/** Asserts the output carries no term (either case), no list path, digest, digest prefix or byte length. */
function leaksNothing(output, list) {
  const bytes = readFileSync(list);
  const digest = createHash("sha256").update(bytes).digest("hex");
  const lower = output.toLowerCase();
  for (const t of [TERM, OTHER]) {
    expect(lower).not.toContain(t.toLowerCase());
  }
  expect(output).not.toContain(list);
  expect(lower).not.toContain(digest.slice(0, 8));
  expect(output).not.toContain(Buffer.from(digest, "hex").toString("base64").slice(0, 12));
  if (bytes.length >= 1000) {
    expect(output).not.toContain(String(bytes.length));
  }
}

describe("the term-list loading contract (SD-007, AC1)", () => {
  const { root } = repo({ "a.txt": `${TERM}\n` });

  it.each([
    [
      "a missing file",
      () => env(join(tempDir(), "absent.txt")),
      "SD-007 term-list-unreadable CONF_TERMS#1",
    ],
    ["an empty file", () => env(termList("")), "SD-007 term-list-empty CONF_TERMS#1"],
    [
      "a file of blank and comment lines",
      () => env(termList("# only a comment\n\n   \n#another\n")),
      "SD-007 term-list-empty CONF_TERMS#1",
    ],
    ["a term count below the floor", () => env(LIST(), "3"), "SD-007 term-count-below-floor -"],
    ["an undeclared floor", () => ({ CONF_TERMS: LIST() }), "SD-007 term-floor-undeclared -"],
    [
      "a floor that is not a positive integer",
      () => env(LIST(), "0"),
      "SD-007 term-floor-invalid -",
    ],
    [
      "a relative list path",
      () => env("terms.txt"),
      "SD-007 term-list-path-not-absolute CONF_TERMS#1",
    ],
    [
      "a second list that is missing",
      () => env(`${LIST()}:${join(tempDir(), "absent.txt")}`),
      "SD-007 term-list-unreadable CONF_TERMS#2",
    ],
    [
      "no CONF_TERMS and no list at the default path",
      () => ({ CONF_TERMS_FLOOR: "1" }),
      "SD-007 term-list-unreadable local-only-docs/confidentiality-terms.txt",
    ],
  ])("fails closed (exit 2) on %s", (_, makeEnv, expected) => {
    const r = cli(SWEEP, ["--root", root], { env: makeEnv() });
    expect(r.status).toBe(2);
    expect(codes(r.output)).toEqual([expected]);
    expect(r.output).toContain("setup error (no pass)");
    expect(r.output.toLowerCase()).not.toContain(TERM.toLowerCase());
  });

  it("loads the declared lists in memory: no copy, temporary file, digest or byte length in any output or file", () => {
    const list = termList(
      `${"# padding so that the byte length is distinctive\n".repeat(31)}${TERM}\n${OTHER}\n`,
    );
    const tmp = tempDir();
    const before = {
      repo: snapshot(root, (p) => p.includes("/.git/")),
      lists: snapshot(join(list, "..")),
    };
    for (const args of [
      ["--root", root],
      ["--root", root, "--staged"],
      ["--stdin", "--root", root],
    ]) {
      const r = cli(SWEEP, args, {
        env: { ...env(list), TMPDIR: tmp },
        input: `clean text\n${OTHER} here\n`,
      });
      expect(r.status).toBe(1);
      leaksNothing(r.output, list);
    }
    expect({
      repo: snapshot(root, (p) => p.includes("/.git/")),
      lists: snapshot(join(list, "..")),
    }).toEqual(before);
    expect(readdirSync(tmp)).toEqual([]);
  });

  it("counts terms as non-blank lines not starting with #, across every list, and reports the count and floor", () => {
    const r = cli(SWEEP, ["--stdin", "--root", root], {
      env: { CONF_TERMS: `${LIST()}:${termList("third\r\n# c\n")}`, CONF_TERMS_FLOOR: "3" },
      input: "nothing\n",
    });
    expect(r.status).toBe(0);
    expect(r.output).toContain("confidentiality: clean (3 terms, floor 3; stdin)");
  });

  it("calls no file-writing API in the sweep modules", () => {
    for (const f of [
      ...readdirSync(join(REPO_ROOT, "tooling/sweeps")).map((n) => `tooling/sweeps/${n}`),
      "tooling/lib/git.mjs",
      "tooling/lib/archive.mjs",
      "tooling/lib/tar.mjs",
    ]) {
      expect(readFileSync(join(REPO_ROOT, f), "utf8"), f).not.toMatch(
        /\b(writeFile|appendFile|createWriteStream|copyFile|cpSync|rename|mkdtemp|mkdir|writeSync|symlink|link)(Sync)?\s*\(/,
      );
    }
  });
});

/** A repository with `word` in every surface the sweep covers; with a word that is not a term, its clean twin. */
function seeded(word) {
  const { root, git } = repo({ "src/a.txt": "first line\n", "base.txt": "a\nb\nc\n" });
  writeTree(root, {
    "src/a.txt": `first line\nsee ${word} here\n`,
    [`docs/${word.toLowerCase()}-notes.md`]: `${word} inside a named file\n`,
    "pack/inner/doc.txt": `one\nthe ${word} member\n`,
  });
  tgz(join(root, "pack"), "inner", join(root, "bundle.tgz"));
  writeFileSync(
    join(root, "bundle.zip"),
    zip({ "stored.txt": "nothing\n", "deep/deflated.txt": `x\ny ${word}\n` }),
  );
  git("add", "-A");
  git("commit", "-qm", `add the ${word} notes`);
  git("checkout", "-qb", "side");
  writeFileSync(join(root, "base.txt"), "a\nb\nc\nside\n");
  git("commit", "-qam", "side change");
  git("checkout", "-q", "main");
  writeFileSync(join(root, "base.txt"), "main\na\nb\nc\n");
  git("commit", "-qam", "main change");
  git("merge", "-q", "--no-commit", "side");
  writeFileSync(join(root, "base.txt"), `main\na\nresolved with ${word}\nb\nc\nside\n`);
  git("add", "base.txt");
  git("commit", "-qm", `Merge side for ${word}`);
  git("branch", `topic/${word.toLowerCase()}`);
  git("tag", "-a", "v0", "-m", `release of ${word}`);
  const host = git(
    "commit-tree",
    "HEAD^{tree}",
    "-p",
    "HEAD",
    "-p",
    "side",
    "-m",
    `Merge pull request from host ${word}`,
  );
  git("update-ref", "refs/remotes/origin/main", host);
  writeFileSync(join(root, "staged.txt"), `only the index holds ${word}\n`);
  git("add", "staged.txt");
  writeFileSync(join(root, "staged.txt"), "the working tree is clean\n");
  return { root, git, host, merge: git("rev-parse", "main") };
}

describe("the confidentiality sweep's surfaces (AC2)", () => {
  it("reports a term in every surface by location only, and exits 1", () => {
    const list = LIST();
    const s = seeded(TERM);
    const r = cli(SWEEP, ["--root", s.root, "--staged"], { env: env(list) });
    expect(r.status).toBe(1);
    leaksNothing(r.output, list);
    const paths = s.git("ls-files", "--cached", "--others", "--exclude-standard").split("\n");
    const named = `paths#${paths.indexOf(`docs/${TERM.toLowerCase()}-notes.md`) + 1}`;
    const refs = s.git("for-each-ref", "--format=%(refname)").split("\n");
    const found = codes(r.output);
    expect(found).toEqual(
      expect.arrayContaining([
        `REQ-SCOPE-103 term-in-path ${named}`,
        `REQ-SCOPE-103 term-in-content ${named}:1:1`,
        "REQ-SCOPE-103 term-in-content src/a.txt:2:5",
        "REQ-SCOPE-103 term-in-archive-member bundle.tgz!inner/doc.txt:2:5",
        "REQ-SCOPE-103 term-in-archive-member bundle.zip!deep/deflated.txt:2:3",
        `REQ-SCOPE-103 term-in-commit-message commit:${s.git("rev-parse", "main~2")}:1:9`,
        `REQ-SCOPE-103 term-in-merge-commit commit:${s.merge}:1:16`,
        `REQ-SCOPE-103 term-in-merge-resolution commit:${s.merge}:base.txt:3:15`,
        `REQ-SCOPE-103 term-in-merge-commit commit:${s.host}:1:30`,
        `REQ-SCOPE-103 term-in-ref-name refs#${refs.indexOf(`refs/heads/topic/${TERM.toLowerCase()}`) + 1}`,
        `REQ-SCOPE-103 term-in-tag-message tag:${s.git("rev-parse", "v0")}:1:12`,
        "REQ-SCOPE-103 term-in-staged-diff staged.txt:1:22",
      ]),
    );
    expect(found.every((f) => !f.includes(`docs/${TERM.toLowerCase()}`))).toBe(true);
    expect(found.filter((f) => f.includes("staged-diff"))).toHaveLength(1);
  });

  it("sweeps the staged diff only in pre-commit mode", () => {
    const s = seeded(TERM);
    const r = cli(SWEEP, ["--root", s.root], { env: env(LIST()) });
    expect(r.status).toBe(1);
    expect(codes(r.output).some((c) => c.includes("staged-diff"))).toBe(false);
    expect(r.output).toContain("; pre-push)");
  });

  it("passes the clean twin repository in both modes", () => {
    const s = seeded("Placid");
    for (const args of [
      ["--root", s.root],
      ["--root", s.root, "--staged"],
    ]) {
      const r = cli(SWEEP, args, { env: env(LIST()) });
      expect(r.output).toContain("confidentiality: clean (2 terms, floor 2;");
      expect(r.status).toBe(0);
    }
  });

  it("sweeps host-bound text through stdin", () => {
    const { root } = repo({ "a.txt": "x\n" });
    const r = cli(SWEEP, ["--stdin", "--root", root], {
      env: env(LIST()),
      input: `PR title\n\nbody with ${OTHER.toUpperCase()} in it\n`,
    });
    expect([r.status, codes(r.output)]).toEqual([1, ["REQ-SCOPE-103 term-in-stdin stdin:3:11"]]);
    expect(
      cli(SWEEP, ["--stdin", "--root", root], { env: env(LIST()), input: "a clean PR body\n" })
        .status,
    ).toBe(0);
  });

  it("sweeps npm pack output member by member before a publish", () => {
    const dir = writeTree(tempDir(), {
      "package/package.json": '{ "name": "x" }\n',
      "package/dist/index.js": `export const a = 1;\n// ${TERM}\n`,
      [`package/${OTHER}.d.ts`]: "export {};\n",
    });
    const file = tgz(dir, "package", join(dir, "x-1.0.0.tgz"));
    const clean = tgz(
      writeTree(tempDir(), { "package/package.json": "{}\n" }),
      "package",
      join(tempDir(), "y-1.0.0.tgz"),
    );
    const r = cli(SWEEP, ["--pack", file, clean, "--root", dir], { env: env(LIST()) });
    expect(r.status).toBe(1);
    expect(codes(r.output).sort()).toEqual(
      [
        "REQ-SCOPE-103 term-in-packed-member x-1.0.0.tgz!package/dist/index.js:2:4",
        expect.stringMatching(/^REQ-SCOPE-103 term-in-packed-path x-1\.0\.0\.tgz!#\d+$/),
      ].sort(),
    );
    expect(cli(SWEEP, ["--pack", clean, "--root", dir], { env: env(LIST()) }).status).toBe(0);
    const gone = cli(SWEEP, ["--pack", join(dir, "absent-1.0.0.tgz"), "--root", dir], {
      env: env(LIST()),
    });
    expect([gone.status, codes(gone.output)]).toEqual([
      1,
      ["REQ-SCOPE-103 packed-unreadable absent-1.0.0.tgz"],
    ]);
    const none = cli(SWEEP, ["--pack", "--root", dir], { env: env(LIST()) });
    expect([none.status, codes(none.output)]).toEqual([2, ["REQ-SCOPE-103 no-tarball-named -"]]);
    const misplaced = cli(SWEEP, [file, "--root", dir], { env: env(LIST()) });
    expect([misplaced.status, misplaced.output]).toEqual([
      2,
      expect.stringContaining("error: TypeError at"),
    ]);
  });

  it("sweeps a symbolic link as the target text a commit carries", () => {
    const { root } = repo({ "a.txt": "x\n" });
    symlinkSync(`../shared/${TERM}/target`, join(root, "link"));
    const r = cli(SWEEP, ["--root", root], { env: env(LIST()) });
    expect([r.status, codes(r.output)]).toEqual([1, ["REQ-SCOPE-103 term-in-content link:1:11"]]);
  });

  it("fails closed on a tracked archive it cannot read", () => {
    const { root } = repo({ "a.txt": "x\n" });
    writeFileSync(
      join(root, "broken.zip"),
      Buffer.concat([Buffer.from("PK\x03\x04"), Buffer.alloc(40)]),
    );
    writeFileSync(join(root, "broken.tgz"), Buffer.from([0x1f, 0x8b, 8, 0, 0, 0]));
    const r = cli(SWEEP, ["--root", root], { env: env(LIST()) });
    expect([r.status, codes(r.output).sort()]).toEqual([
      1,
      [
        "REQ-SCOPE-103 archive-unreadable broken.tgz",
        "REQ-SCOPE-103 archive-unreadable broken.zip",
      ],
    ]);
  });

  it("fails when local-only-docs is tracked or in history", () => {
    const { root, git } = repo({ "local-only-docs/notes.txt": "dummy\n" });
    expect(codes(cli(SWEEP, ["--root", root], { env: env(LIST()) }).output).sort()).toEqual([
      "REQ-SCOPE-103 local-only-docs-in-history local-only-docs",
      "REQ-SCOPE-103 local-only-docs-tracked local-only-docs",
    ]);
    git("rm", "-rq", "local-only-docs");
    git("commit", "-qm", "remove");
    expect(codes(cli(SWEEP, ["--root", root], { env: env(LIST()) }).output)).toEqual([
      "REQ-SCOPE-103 local-only-docs-in-history local-only-docs",
    ]);
  });

  it("applies the lockfile rule: a hit wholly inside a hash value is ignored, in lockfiles only", () => {
    const lock = [
      "lockfileVersion: '9.0'",
      `  integrity: sha512-AbC${TERM}x0y9/+AAAAAAAAAAAAAAAA==`,
      `  /${TERM.toLowerCase()}-pkg@1.0.0:`,
      '  checksum = "0123456789abcdef0123cafebabe456789abcdef0123456789"',
      `  resolution: {integrity: sha512-${OTHER}AAAAAAAAAAAAAAAAAAAAAAAAAAAA==}`,
    ].join("\n");
    const { root } = repo({ "pnpm-lock.yaml": lock, "sub/Cargo.lock": lock, "notes.txt": lock });
    const list = termList(`${TERM}\ncafebabe\nsha512-${OTHER.slice(0, 3)}\n`);
    const r = cli(SWEEP, ["--root", root], { env: env(list, "3") });
    expect(r.status).toBe(1);
    expect(codes(r.output).sort()).toEqual(
      [
        "REQ-SCOPE-103 term-in-content notes.txt:2:24",
        "REQ-SCOPE-103 term-in-content notes.txt:3:4",
        "REQ-SCOPE-103 term-in-content notes.txt:4:35",
        "REQ-SCOPE-103 term-in-content notes.txt:5:27",
        "REQ-SCOPE-103 term-in-content pnpm-lock.yaml:3:4",
        "REQ-SCOPE-103 term-in-content pnpm-lock.yaml:5:27",
        "REQ-SCOPE-103 term-in-content sub/Cargo.lock:3:4",
        "REQ-SCOPE-103 term-in-content sub/Cargo.lock:5:27",
      ].sort(),
    );
  });

  it("counts a hit that overlaps one inside a hash value but reaches outside it", () => {
    const { root } = repo({
      "yarn.lock":
        "a:\n  integrity sha512-AAAAAAAAAAAAAAAAAAAAAAAAzephyr quill\nb:\n  integrity sha512-AAAAAAAAAAAAAAAAAAAAAAAAzephyrX\n",
    });
    const r = cli(SWEEP, ["--root", root], { env: env(termList("aazeph\nzephyr quill\n")) });
    expect([r.status, codes(r.output)]).toEqual([
      1,
      ["REQ-SCOPE-103 term-in-content yarn.lock:2:44"],
    ]);
  });

  it("runs the digest and hosted-CI checks in the same pre-commit and pre-push command", () => {
    const list = LIST();
    const digest = createHash("sha256").update(readFileSync(list)).digest("hex");
    const { root } = repo({
      "a.txt": `x ${digest.slice(0, 10)}\n`,
      ".github/workflows/ci.yml":
        "jobs:\n  a:\n    steps:\n      - run: node tooling/sweeps/confidentiality.mjs\n",
    });
    const r = cli(SWEEP, ["--root", root], { env: env(list) });
    expect([r.status, codes(r.output).sort()]).toEqual([
      1,
      [
        "REQ-ARCH-1504 term-list-digest-prefix a.txt:1:3",
        "REQ-SCOPE-103 hosted-ci-invokes-sweep .github/workflows/ci.yml:4",
      ],
    ]);
    expect(r.output).not.toContain(digest.slice(0, 8));
  });

  it("is a function of its inputs in process as well (the LV-11 entry point calls it so)", () => {
    const s = seeded(TERM);
    const r = sweep({ root: s.root, env: env(LIST()), mode: "pre-commit" });
    expect(r.status).toBe("findings");
    expect(r.findings.every((f) => Object.keys(f).join() === "rule,code,path,line,column")).toBe(
      true,
    );
    expect(sweep({ root: s.root, env: {}, mode: "pre-push" })).toEqual({
      status: "setup",
      findings: [
        {
          rule: "SD-007",
          code: "term-list-unreadable",
          path: "local-only-docs/confidentiality-terms.txt",
          line: null,
          column: null,
        },
      ],
    });
  });
});
