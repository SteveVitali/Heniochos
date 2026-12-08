// T4 AC6 (SD-009; REQ-SCOPE-107): the build secret scan on T3's credential-pattern set. Every planted
// credential is a fake built at run time by T3's convention (SD-175), so no committed file holds one.
import { createHash } from "node:crypto";
import { readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import {
  CALL_BUFFER_BYTES,
  HISTORY_BATCH_BYTES,
  historyBlobBatches,
  parseHistoryBatch,
} from "../lib/git.mjs";
import registry from "../lv11/registry.mjs";
import { credentialNames, scanSecrets, secretScanCheck } from "../sweeps/secrets.mjs";
import { tempDir, writeTree } from "./helpers.mjs";
import { childEnv, cli, gitIn, repo } from "./repo.mjs";

const { credentialPatterns, fakeCredential } = await import(
  pathToFileURL(join(REPO_ROOT, "packages/contracts/dist/index.js")).href
);
const IDS = credentialPatterns.patterns.map((p) => p.id);
const EXAMPLE = "# names only\nOPENAI_API_KEY=\nE2B_API_KEY=\n";
/** A value an environment supplies for a credential name: long enough to be searched, shaped like no pattern. */
const VALUE = ["fixture", "value", "0123456789", "for", "the", "scan"].join("-");
const NEGATIVE = [
  "sk-ant-short",
  "ghp_tooShortToBeAToken",
  "AKIA1234",
  "e2b_short",
  "xoxb-12",
  "eyJhbGciOi.eyJzdWIi",
  "-----BEGIN PUBLIC KEY-----",
  "Authorization: Bearer",
  "npm_short",
  "sk_test_0000",
  "github_pat_short",
  "AIzaShort",
];
const codesAt = (findings, prefix) =>
  findings.filter((f) => f.path?.startsWith(prefix)).map((f) => f.code);

describe("the build secret scan (AC6)", () => {
  it("flags every fake credential of T3's set in a tracked file and in a commit message, each by its pattern id", async () => {
    const fakes = (seed) => IDS.map((id) => `value: ${fakeCredential(id, seed)}`).join("\n");
    const { root, git } = repo(
      { "config/leak.txt": `${fakes(0)}\n${fakes(1)}\n` },
      `config\n\n${fakes(2)}`,
    );
    const r = await scanSecrets({ root, env: {} });
    expect(r.status).toBe("findings");
    expect(new Set(codesAt(r.findings, "config/leak.txt"))).toEqual(
      new Set(IDS.map((id) => `credential.${id}`)),
    );
    expect(new Set(codesAt(r.findings, `commit:${git("rev-parse", "HEAD")}`))).toEqual(
      new Set(IDS.map((id) => `credential.${id}`)),
    );
    expect(
      r.findings.find((f) => f.code === `credential.${IDS[0]}` && f.path === "config/leak.txt"),
    ).toMatchObject({ line: 1, column: 8 });
    expect(
      r.findings.every(
        (f) => f.rule === "REQ-SCOPE-107" && Object.keys(f).join() === "rule,code,path,line,column",
      ),
    ).toBe(true);
  });

  it("covers the staged diff before a commit and every reachable blob before a push", async () => {
    const fake = fakeCredential("github-token", 3);
    const { root, git } = repo({ "a.txt": `old ${fake}\n` });
    git("rm", "-q", "a.txt");
    git("commit", "-qm", "remove it");
    writeFileSync(join(root, "staged.txt"), `x\nnew ${fakeCredential("npm-token", 4)}\n`);
    git("add", "staged.txt");
    writeFileSync(join(root, "staged.txt"), "clean\n");
    const blob = git("rev-parse", "HEAD~1:a.txt");
    const prePush = await scanSecrets({ root, env: {} });
    expect(prePush.findings.map((f) => `${f.code} ${f.path}:${f.line}`)).toEqual([
      `credential.github-token blob:${blob}:1`,
    ]);
    const preCommit = await scanSecrets({ root, env: {}, staged: true });
    expect(preCommit.findings.map((f) => `${f.code} ${f.path}:${f.line}:${f.column}`)).toEqual([
      "credential.npm-token staged.txt:2:5",
    ]);
  });

  it("passes a negative corpus of near misses", async () => {
    const { root } = repo(
      { "near.txt": `${NEGATIVE.join("\n")}\n`, ".env.example": EXAMPLE },
      NEGATIVE.join(" "),
    );
    expect(await scanSecrets({ root, env: {} })).toMatchObject({ status: "clean", findings: [] });
  });

  it("finds a supplied credential value by name and reports only provided: yes or no for each name", async () => {
    const { root } = repo({ ".env.example": EXAMPLE, "notes/run.md": `it leaked: ${VALUE}\n` });
    const r = await scanSecrets({
      root,
      env: { OPENAI_API_KEY: VALUE, E2B_API_KEY: "" },
      history: false,
    });
    expect(r.findings.map((f) => `${f.code} ${f.path}:${f.line}:${f.column}`)).toEqual([
      "credential-value.openai-api-key notes/run.md:1:12",
    ]);
    expect(r.credentials).toEqual([
      { name: "OPENAI_API_KEY", provided: "yes" },
      { name: "E2B_API_KEY", provided: "no" },
    ]);
    const out = cli("tooling/sweeps/secrets.mjs", ["--root", root], {
      env: { OPENAI_API_KEY: VALUE },
    });
    expect(out.status).toBe(1);
    expect(out.output).toContain(
      "credential OPENAI_API_KEY provided: yes\ncredential E2B_API_KEY provided: no\n",
    );
    expect(out.output).toContain("REQ-SCOPE-107 credential-value.openai-api-key notes/run.md:1:12");
    expect(out.output).not.toContain(VALUE);
    expect(out.output).not.toContain(VALUE.slice(0, 12));
    expect((await secretScanCheck.run({ root, env: { E2B_API_KEY: VALUE } })).details).toEqual({
      credentials: [
        { name: "OPENAI_API_KEY", provided: "no" },
        { name: "E2B_API_KEY", provided: "yes" },
      ],
    });
  });

  it("fails on a committable .env file and on a record that holds more than provided: yes/no", async () => {
    const { root } = repo({
      ".env.example": EXAMPLE,
      ".env": "OPENAI_API_KEY=\n",
      "config/.env.local": "x=1\n",
      "docs/build/runs/T9.md":
        "- `OPENAI_API_KEY`: provided: yes\n- E2B_API_KEY: provided: no\n- E2B_API_KEY=see the vault\n",
      "docs/tickets/DEFERRALS.md": "| OPENAI_API_KEY | yes |\nOPENAI_API_KEY: present\n",
      "docs/guide.md": "E2B_API_KEY: your key (not a build record)\n",
    });
    const r = await scanSecrets({ root, env: {} });
    expect(
      r.findings.map((f) => `${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`).sort(),
    ).toEqual([
      "env-file-committable .env",
      "env-file-committable config/.env.local",
      "record-not-provided-form docs/build/runs/T9.md:3",
      "record-not-provided-form docs/tickets/DEFERRALS.md:2",
    ]);
  });

  it("scans tracked archive members and fails closed when it cannot read one or the patterns are not built", async () => {
    const { root } = repo({ "a.txt": "x\n" });
    const { zip } = await import("./repo.mjs");
    writeFileSync(
      join(root, "bundle.zip"),
      zip({ "readme.txt": "nothing\n", "deep/key.txt": `k ${fakeCredential("e2b-api-key", 1)}\n` }),
    );
    writeFileSync(
      join(root, "broken.zip"),
      Buffer.concat([Buffer.from("PK\x03\x04"), Buffer.alloc(30)]),
    );
    const r = await scanSecrets({ root, env: {} });
    expect(
      r.findings.map((f) => `${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`).sort(),
    ).toEqual([
      "archive-unreadable broken.zip",
      "credential.e2b-api-key bundle.zip!deep/key.txt:1",
    ]);
    const empty = tempDir();
    expect(await scanSecrets({ root, env: {}, contracts: empty })).toMatchObject({
      status: "setup",
      findings: [{ rule: "SD-009", code: "patterns-not-built" }],
    });
    rmSync(join(root, "broken.zip"));
    expect(cli("tooling/sweeps/secrets.mjs", ["--root", root, "--staged"]).status).toBe(1);
  });

  it("fails closed when a history object is missing, and never fetches it", () => {
    const { root, git } = repo({ "a.txt": "hello\n" });
    const blob = git("rev-parse", "HEAD:a.txt");
    rmSync(join(root, ".git", "objects", blob.slice(0, 2), blob.slice(2)));
    expect(
      readdirSync(join(root, ".git", "objects", blob.slice(0, 2))).includes(blob.slice(2)),
    ).toBe(false);
    const r = cli("tooling/sweeps/secrets.mjs", ["--root", root]);
    expect([r.status, r.output]).toEqual([2, expect.stringMatching(/^error: Error at /m)]);
  });

  it("reads credential names only from .env.example and is registered on LV-11", () => {
    const { root } = repo({ ".env.example": EXAMPLE });
    expect(credentialNames(root)).toEqual(["OPENAI_API_KEY", "E2B_API_KEY"]);
    expect(registry.find((e) => e.id === "scope-107.secret-scan")).toMatchObject({
      requirements: ["REQ-SCOPE-107"],
      decisions: ["SD-009", "SD-175"],
    });
  });
});

// FIX.0: the history read in batches bounded by bytes, scanned batch by batch, never fetching.
/** The cases' bound: a few KiB, so the fixture's history reads in several batches. */
const BOUND = 2048;
/** What `cat-file --batch` prints for one blob read: its header line, its body and a newline. */
const printed = (blob) => `${blob.sha} blob ${blob.body.length}\n`.length + blob.body.length + 1;
/** A body's git blob id: the SHA-1 of its header and its bytes. */
const blobId = (body) =>
  createHash("sha1").update(`blob ${body.length}\0`).update(body).digest("hex");

/** Git's output in `root`, under the isolated child environment; a failed command throws. */
function gitOut(root, args, input) {
  const r = run("git", args, { cwd: root, env: childEnv(), input });
  if (r.status !== 0) {
    throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  }
  return r.stdout;
}

/** The ids of the blobs `rev-list --objects --all` and `cat-file --batch-check` list, in order. */
function blobList(root) {
  const ids = gitOut(root, ["rev-list", "--objects", "--all"])
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split(" ")[0]);
  return gitOut(root, ["cat-file", "--batch-check"], `${ids.join("\n")}\n`)
    .split("\n")
    .filter((line) => line.split(" ")[1] === "blob")
    .map((line) => line.split(" ")[0]);
}

/** How many blobs `root`'s object store holds (a partial clone's present ones; nothing is fetched). */
const storedBlobs = (root) =>
  gitOut(root, ["cat-file", "--batch-all-objects", "--batch-check"])
    .split("\n")
    .filter((line) => line.split(" ")[1] === "blob").length;

/**
 * Three commits: 18 small blobs (one empty), some deleted so that they live only in history, one
 * blob over BOUND, and a fake credential in a file of the oldest commit only, deleted in the next.
 */
function historyFixture() {
  const files = (dir, count) =>
    Object.fromEntries(
      Array.from({ length: count }, (_, i) => [`${dir}/${i}.txt`, `${dir} ${i}\n`.repeat(40)]),
    );
  const { root, git } = repo(
    {
      ...files("gone", 4),
      ...files("keep", 4),
      "empty.txt": "",
      "zz-secret.txt": `token ${fakeCredential("github-token", 5)}\n`,
    },
    "first",
  );
  const secret = git("rev-parse", "HEAD:zz-secret.txt");
  git("rm", "-rq", "gone", "zz-secret.txt");
  writeTree(root, {
    ...files("mid", 3),
    "keep/0.txt": "keep 0 again\n",
    "big.txt": "x".repeat(BOUND + 1000),
  });
  git("add", "-A");
  git("commit", "-qm", "second");
  writeTree(root, { ...files("late", 3), "keep/1.txt": "keep 1 again\n" });
  git("add", "-A");
  git("commit", "-qm", "third");
  return { root, git, secret, expected: blobList(root) };
}

describe("the history read in batches bounded by bytes (FIX.0)", () => {
  it("reads every reachable blob once, in order, in byte-bounded batches, each body whole (C1)", () => {
    const { root, expected } = historyFixture();
    const batches = [...historyBlobBatches(root, BOUND)];
    expect(batches.length).toBeGreaterThanOrEqual(3);
    for (const batch of batches) {
      const bytes = batch.reduce((total, blob) => total + printed(blob), 0);
      expect(bytes <= BOUND || batch.length === 1, `${batch.length} blobs, ${bytes} B`).toBe(true);
    }
    expect(batches.some((batch) => batch.length === 1 && printed(batch[0]) > BOUND)).toBe(true);
    const read = batches.flat();
    expect(read.map((blob) => blob.sha)).toEqual(expected);
    expect(new Set(read.map((blob) => blob.sha)).size).toBe(read.length);
    expect(read.map((blob) => blobId(blob.body))).toEqual(expected);
    const unbounded = [...historyBlobBatches(root)];
    expect(unbounded.map((batch) => batch.map((blob) => blob.sha))).toEqual([expected]);
  });

  it("scans the last batch, with the same result at every bound (C2)", async () => {
    const { root, secret, expected } = historyFixture();
    const batches = [...historyBlobBatches(root, BOUND)].map((batch) => batch.map((b) => b.sha));
    expect(batches.at(-1)).toContain(secret);
    expect(batches.slice(0, -1).flat()).not.toContain(secret);
    const bounded = await scanSecrets({ root, env: {}, historyBatchBytes: BOUND });
    expect(bounded.status).toBe("findings");
    expect(bounded.findings.map((f) => `${f.code} ${f.path}:${f.line}`)).toEqual([
      `credential.github-token blob:${secret}:1`,
    ]);
    expect(bounded.blobs).toBe(expected.length);
    expect(await scanSecrets({ root, env: {} })).toEqual(bounded);
    const out = cli("tooling/sweeps/secrets.mjs", ["--root", root]);
    expect(out.status).toBe(1);
    expect(out.output).toContain(`REQ-SCOPE-107 credential.github-token blob:${secret}:1:`);
    expect(out.output).toContain(`(pre-push; ${expected.length} history blobs)`);
  });

  it("refuses a partial clone in every repository mode and fetches nothing, on the host's git (C3)", () => {
    const source = historyFixture();
    source.git("config", "uploadpack.allowFilter", "true");
    const parent = tempDir();
    const clone = join(parent, "clone");
    const args = ["clone", "-q", "--filter=blob:none", "--no-checkout", `file://${source.root}`];
    const cloneEnv = childEnv({ GIT_TERMINAL_PROMPT: "0" });
    expect(run("git", [...args, clone], { cwd: parent, env: cloneEnv }).status).toBe(0);
    const present = storedBlobs(clone);
    expect(present).toBeLessThan(storedBlobs(source.root));
    const terms = join(tempDir(), "terms.txt");
    writeFileSync(terms, "# dummy terms\nzephyrquill\n");
    const refusal = (script, flags = [], env = {}) => {
      const r = cli(`tooling/sweeps/${script}.mjs`, ["--root", clone, ...flags], { env });
      return [r.status, /^error: Error at /m.test(r.output), /^(REQ|SD)-/m.test(r.output)];
    };
    expect(refusal("secrets")).toEqual([2, true, false]);
    expect(refusal("secrets", ["--staged"])).toEqual([2, true, false]);
    const termEnv = { CONF_TERMS: terms, CONF_TERMS_FLOOR: "1" };
    expect(refusal("confidentiality", [], termEnv)).toEqual([2, true, false]);
    expect(refusal("secrets", [], { GIT_CONFIG: "/dev/null" })).toEqual([2, true, false]);
    gitIn(clone)("config", "--unset", "remote.origin.promisor");
    expect(refusal("secrets")).toEqual([2, true, false]);
    expect(storedBlobs(clone)).toBe(present);
  });

  it("takes a bound that can only lower the default (C4)", () => {
    const { root } = historyFixture();
    for (const bound of [HISTORY_BATCH_BYTES + 1, 0, 1.5]) {
      expect(() => [...historyBlobBatches(root, bound)], String(bound)).toThrow(RangeError);
    }
    expect(HISTORY_BATCH_BYTES).toBeLessThanOrEqual(CALL_BUFFER_BYTES / 4);
  });

  it("reads a batch's output against its own list, refusing any short, long or misaligned output (C5)", () => {
    // The middle body is itself a header line and its body, so only the list can frame it.
    const bodies = ["", `${"a".repeat(40)} blob 5\nfake\n`, "last\n"].map((s) => Buffer.from(s));
    const list = bodies.map((body) => ({ sha: blobId(body), size: body.length }));
    const framed = (i, size = list[i].size) => [
      Buffer.from(`${list[i].sha} blob ${size}\n`),
      bodies[i],
      Buffer.from("\n"),
    ];
    const output = (...parts) => Buffer.concat(parts.flat());
    const exact = output(framed(0), framed(1), framed(2));
    expect(parseHistoryBatch(list, exact)).toEqual(
      list.map(({ sha }, i) => ({ sha, body: bodies[i] })),
    );
    const replaced = Buffer.from(exact);
    replaced[output(framed(0), framed(1)).length - 1] = 0x78;
    const broken = {
      "cut one byte short": exact.subarray(0, -1),
      "one byte past the last newline": output(exact, Buffer.from("\n")),
      "a body's trailing newline replaced": replaced,
      "a missing line": output(Buffer.from(`${list[0].sha} missing\n`), framed(1), framed(2)),
      "a header whose size is not the list's": output(framed(0), framed(1, 4), framed(2)),
      "an empty output": Buffer.alloc(0),
    };
    for (const [name, out] of Object.entries(broken)) {
      expect(() => parseHistoryBatch(list, out), name).toThrow("history batch misread");
    }
  });
});
