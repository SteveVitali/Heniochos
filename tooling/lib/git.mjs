// The git surfaces the sweeps read (REQ-SCOPE-103, REQ-SCOPE-107). Every call is local and read-only;
// lazy fetching is disabled so that a partial clone never reaches the network for a missing blob.
import { lstatSync, readFileSync, readlinkSync } from "node:fs";
import { join } from "node:path";
import { run } from "./common.mjs";

const ENV = { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };

function call(root, args, opts) {
  const r = run("git", ["-c", "core.quotePath=false", ...args], {
    cwd: root,
    env: ENV,
    maxBuffer: 1024 * 1024 * 1024,
    ...opts,
  });
  if (r.status !== 0) {
    throw new Error(`git ${args[0]} failed`);
  }
  return r.stdout;
}
export const git = (root, args) => call(root, args);
const nulSplit = (s) => s.split("\0").filter(Boolean);

/** The checkout containing `dir` (or `dir` itself outside one). */
export function topLevel(dir) {
  try {
    return git(dir, ["rev-parse", "--show-toplevel"]).trim();
  } catch {
    return dir;
  }
}
/** A path as git prints it, with C-style quoting undone. */
const unquote = (s) =>
  s.startsWith('"')
    ? s
        .slice(1, -1)
        .replace(/\\([0-7]{3}|.)/g, (_, e) =>
          e.length === 3 ? String.fromCharCode(parseInt(e, 8)) : ({ n: "\n", t: "\t" }[e] ?? e),
        )
    : s;

/** Tracked files and untracked files that are not ignored: everything the next commit could add. */
export const candidatePaths = (root) => [
  ...new Set(nulSplit(git(root, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]))),
];

/** A candidate's bytes as a commit would carry them (a symlink is its target text), or null when absent or not a file. */
export function readCandidate(root, path) {
  const abs = join(root, path);
  let st;
  try {
    st = lstatSync(abs);
  } catch {
    return null;
  }
  if (st.isSymbolicLink()) {
    return Buffer.from(readlinkSync(abs));
  }
  return st.isFile() ? readFileSync(abs) : null;
}

/** Every commit reachable from any ref: { sha, parents, message }. */
export function commits(root) {
  return nulSplit(
    git(root, ["-c", "log.showSignature=false", "log", "--all", "-z", "--format=%H %P%n%B"]),
  ).map((rec) => {
    const nl = rec.indexOf("\n");
    const [sha, ...parents] = rec
      .slice(0, nl < 0 ? rec.length : nl)
      .trim()
      .split(" ");
    return { sha, parents, message: nl < 0 ? "" : rec.slice(nl + 1) };
  });
}

/** Every ref name, in `git for-each-ref` order (a hit is reported by its 1-based position). */
export const refNames = (root) =>
  git(root, ["for-each-ref", "--format=%(refname)"]).split("\n").filter(Boolean);

/** The message of every annotated tag: { sha (the tag object), message }. */
export function tagMessages(root) {
  return git(root, ["for-each-ref", "--format=%(objectname) %(objecttype)", "refs/tags"])
    .split("\n")
    .filter((l) => l.endsWith(" tag"))
    .map((l) => {
      const sha = l.split(" ")[0];
      const text = git(root, ["cat-file", "tag", sha]);
      const body = text.indexOf("\n\n");
      return { sha, message: body < 0 ? "" : text.slice(body + 2) };
    });
}

/**
 * The added lines of a unified (one prefix column) or combined (one per parent) diff, with their
 * line numbers in the result: { path, line, text }. `keep(prefix)` selects which added lines count.
 */
function addedLines(diff, keep) {
  const out = [];
  let path = null;
  let n = 0;
  let line = 0;
  for (const l of diff.split("\n")) {
    if (l.startsWith("diff --")) {
      path = unquote(l.replace(/^diff --(?:cc|combined) /, ""));
      n = 0;
      continue;
    }
    const hunk = /^(@{2,}) [^@]*\+(\d+)(?:,\d+)? @{2,}/.exec(l);
    if (hunk) {
      n = hunk[1].length - 1;
      line = Number(hunk[2]);
      continue;
    }
    if (!n || !/^[ +-]/.test(l)) {
      continue;
    }
    const prefix = l.slice(0, n);
    if (prefix.includes("-")) {
      continue;
    }
    if (keep(prefix)) {
      out.push({ path, line, text: l.slice(n) });
    }
    line++;
  }
  return out;
}

/** The lines the staged diff adds, per staged path, with their line numbers in the staged file. */
export function stagedAdditions(root) {
  const paths = nulSplit(
    git(root, ["diff", "--cached", "--name-only", "-z", "--no-renames", "--diff-filter=ACMT"]),
  );
  return paths.flatMap((p) =>
    addedLines(
      git(root, [
        "diff",
        "--cached",
        "--text",
        "-U0",
        "--no-color",
        "--no-ext-diff",
        "--no-renames",
        "--",
        `:(literal)${p}`,
      ]),
      (pre) => pre === "+",
    ).map((a) => ({ ...a, path: p })),
  );
}

/** The lines a merge commit introduces that are in none of its parents (its own resolution). */
export const mergeResolution = (root, sha) =>
  addedLines(
    git(root, ["show", "--cc", "--format=", "--text", "-U0", "--no-color", "--no-ext-diff", sha]),
    (pre) => /^\++$/.test(pre),
  );

/** Every blob reachable from any ref, read in one batch: [{ sha, body }]. A missing object (a partial clone's) is never fetched: it throws. */
export function historyBlobs(root) {
  const objects = git(root, ["rev-list", "--objects", "--all"])
    .split("\n")
    .filter(Boolean)
    .map((l) => l.split(" ")[0]);
  const blobs = [];
  if (!objects.length) {
    return blobs;
  }
  const out = call(root, ["cat-file", "--batch"], {
    input: Buffer.from(`${objects.join("\n")}\n`),
    encoding: "buffer",
  });
  for (let off = 0; off < out.length;) {
    const nl = out.indexOf(10, off);
    const [sha, type, size] = out.subarray(off, nl).toString("latin1").split(" ");
    if (type === "missing") {
      throw new Error("history object missing");
    }
    const len = Number(size);
    if (type === "blob") {
      blobs.push({ sha, body: out.subarray(nl + 1, nl + 1 + len) });
    }
    off = nl + 1 + len + 1;
  }
  return blobs;
}
