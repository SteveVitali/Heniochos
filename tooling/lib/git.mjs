// The git surfaces the sweeps read (REQ-SCOPE-103, REQ-SCOPE-107). Every call is local and read-only,
// and none can fetch a missing object: each first refuses a repository with a promisor remote, since
// git before 2.44 ignores GIT_NO_LAZY_FETCH (kept for later versions). A missing object fails closed.
import { lstatSync, readFileSync, readlinkSync } from "node:fs";
import { join } from "node:path";
import { run } from "./common.mjs";

const ENV = { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
// `git config` alone reads GIT_CONFIG, as its only file, so it would blind the promisor probe below.
delete ENV.GIT_CONFIG;

/** The most output one git call may print, in bytes (1 GiB). */
export const CALL_BUFFER_BYTES = 1024 * 1024 * 1024;
/** The most output one history batch prints, in bytes: a sixteenth of the call buffer (64 MiB). */
export const HISTORY_BATCH_BYTES = CALL_BUFFER_BYTES / 16;

/** The keys that make a promisor remote, in any scope; a remote's name may hold dots or be empty. */
const PROMISOR_KEYS = String.raw`^(extensions\.partialclone|remote\.(.*\.)?(promisor|partialclonefilter))$`;

/** Throws when `root`'s git could lazily fetch a missing object, whatever the key's value. */
function refusePromisor(root) {
  const probe = run("git", ["config", "--get-regexp", PROMISOR_KEYS], { cwd: root, env: ENV });
  if (probe.status === 0) {
    throw new Error("a promisor remote could fetch a missing object");
  }
  if (probe.status !== 1) {
    throw new Error("git config failed");
  }
}

function call(root, args, opts) {
  refusePromisor(root);
  const r = run("git", ["-c", "core.quotePath=false", ...args], {
    cwd: root,
    env: ENV,
    maxBuffer: CALL_BUFFER_BYTES,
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

/** Each blob reachable from any ref, with its size, in `rev-list --objects --all` order. */
function historyBlobList(root) {
  const ids = git(root, ["rev-list", "--objects", "--all"])
    .split("\n")
    .filter(Boolean)
    .map((l) => l.split(" ")[0]);
  if (!ids.length) {
    return [];
  }
  const lines = call(root, ["cat-file", "--batch-check"], { input: `${ids.join("\n")}\n` })
    .split("\n")
    .filter(Boolean);
  const blobs = [];
  for (const line of lines) {
    const [sha, type, size] = line.split(" ");
    if (type === "missing") {
      throw new Error("history object missing");
    }
    if (type === "blob") {
      blobs.push({ sha, size: Number(size) });
    }
  }
  return blobs;
}

/** What `cat-file --batch` prints for one blob, in bytes: its header line, its body and a newline. */
const printedBytes = (blob) => `${blob.sha} blob ${blob.size}\n`.length + blob.size + 1;

/** The list cut in order into batches printing at most `bound` bytes each; a larger blob is alone. */
function batchesOf(blobs, bound) {
  const batches = [];
  let batch = [];
  let total = 0;
  for (const blob of blobs) {
    const bytes = printedBytes(blob);
    if (batch.length && total + bytes > bound) {
      batches.push(batch);
      batch = [];
      total = 0;
    }
    batch.push(blob);
    total += bytes;
  }
  if (batch.length) {
    batches.push(batch);
  }
  return batches;
}

/**
 * One `cat-file --batch` output read against its batch's own list of { sha, size }: each header must
 * be `<sha> blob <size>`, each body whole and followed by a newline, and the output must end at the
 * last blob's newline. Anything else throws, so a short, long or misaligned read is never scanned.
 * Returns [{ sha, body }] in list order. Exported for its framing cases.
 */
export function parseHistoryBatch(list, out) {
  const blobs = [];
  let off = 0;
  for (const { sha, size } of list) {
    const header = `${sha} blob ${size}\n`;
    const start = off + header.length;
    const end = start + size;
    const isFramed =
      out.length > end && out.toString("latin1", off, start) === header && out[end] === 10;
    if (!isFramed) {
      throw new Error("history batch misread");
    }
    blobs.push({ sha, body: out.subarray(start, end) });
    off = end + 1;
  }
  if (off !== out.length) {
    throw new Error("history batch misread");
  }
  return blobs;
}

/**
 * Every blob reachable from any ref, in `rev-list --objects --all` order, yielded in batches: one
 * array of { sha, body } per `cat-file --batch` call. The blobs are listed with their sizes first,
 * so each call prints at most `batchBytes` (a larger blob is read alone). `batchBytes` can only lower
 * the bound: an integer from 1 to HISTORY_BATCH_BYTES, else a RangeError before any git call. A
 * missing object throws before any body is read, and is never fetched.
 */
export function* historyBlobBatches(root, batchBytes = HISTORY_BATCH_BYTES) {
  const isBound = Number.isInteger(batchBytes) && batchBytes >= 1;
  if (!isBound || batchBytes > HISTORY_BATCH_BYTES) {
    throw new RangeError("history batch bound out of range");
  }
  for (const batch of batchesOf(historyBlobList(root), batchBytes)) {
    const out = call(root, ["cat-file", "--batch"], {
      input: Buffer.from(`${batch.map((b) => b.sha).join("\n")}\n`),
      encoding: "buffer",
    });
    yield parseHistoryBatch(batch, out);
  }
}
