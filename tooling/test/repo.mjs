// Fixture git repositories for the sweep tests (T4). Each lives in a fresh directory outside the
// checkout, with git isolated from the user's configuration; terms, digests and fake credentials are
// made at run time, so no committed file holds a planted value.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { crc32, deflateRawSync } from "node:zlib";
import { REPO_ROOT, run } from "../lib/common.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const ISOLATED = {
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_CONFIG_SYSTEM: "/dev/null",
  GIT_AUTHOR_NAME: "t",
  GIT_AUTHOR_EMAIL: "t@t",
  GIT_COMMITTER_NAME: "t",
  GIT_COMMITTER_EMAIL: "t@t",
};
/** A minimal child environment: PATH, HOME and isolated git, plus `extra`; nothing else is inherited. */
export const childEnv = (extra = {}) => ({
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  ...ISOLATED,
  ...extra,
});

export function gitIn(root) {
  return (...args) => {
    const r = run("git", args, { cwd: root, env: childEnv() });
    if (r.status !== 0) {
      throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
    }
    return r.stdout.trim();
  };
}

/** A repository with `files` committed (message `message`), and its git runner. */
export function repo(files = {}, message = "fixture") {
  const root = tempDir();
  writeTree(root, files);
  const git = gitIn(root);
  git("init", "-q", "-b", "main");
  if (Object.keys(files).length) {
    git("add", "-A");
    git("commit", "-qm", message);
  }
  return { root, git };
}

/** Runs a tooling script in a fresh process with only `env` (plus PATH, HOME and isolated git). */
export function cli(script, args, { env = {}, input } = {}) {
  const r = run(process.execPath, [join(REPO_ROOT, script), ...args], {
    env: childEnv(env),
    input,
  });
  return { status: r.status, output: r.stdout + r.stderr, stdout: r.stdout };
}

/** Every file under `dir` with its size and modification time (to show that a run wrote nothing). */
export function snapshot(dir, skip = () => false) {
  const out = [];
  const visit = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (skip(p)) {
        continue;
      }
      if (e.isDirectory()) {
        visit(p);
      } else {
        const s = statSync(p);
        out.push(`${p} ${s.size} ${s.mtimeMs}`);
      }
    }
  };
  visit(dir);
  return out.sort();
}

/** A zip of { name: text or Buffer } members, the first stored and the rest deflated. */
export function zip(members) {
  const local = [];
  const central = [];
  let offset = 0;
  Object.entries(members).forEach(([name, text], i) => {
    const raw = Buffer.isBuffer(text) ? text : Buffer.from(text);
    const body = i === 0 ? raw : deflateRawSync(raw);
    const n = Buffer.from(name);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(i === 0 ? 0 : 8, 8);
    head.writeUInt32LE(crc32(raw), 14);
    head.writeUInt32LE(body.length, 18);
    head.writeUInt32LE(raw.length, 22);
    head.writeUInt16LE(n.length, 26);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE(20, 4);
    dir.writeUInt16LE(20, 6);
    dir.writeUInt16LE(i === 0 ? 0 : 8, 10);
    dir.writeUInt32LE(crc32(raw), 16);
    dir.writeUInt32LE(body.length, 20);
    dir.writeUInt32LE(raw.length, 24);
    dir.writeUInt16LE(n.length, 28);
    dir.writeUInt32LE(offset, 42);
    local.push(head, n, body);
    central.push(dir, n);
    offset += head.length + n.length + body.length;
  });
  const size = central.reduce((a, b) => a + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(central.length / 2, 8);
  end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(size, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}

/** A gzipped tarball of `dir`'s `entry` (the system tar, as `npm pack` output is a tgz of package/). */
export function tgz(dir, entry, out) {
  const r = run("tar", ["-czf", out, "-C", dir, entry], {
    env: childEnv({ COPYFILE_DISABLE: "1" }),
  });
  if (r.status !== 0) {
    throw new Error("tar failed");
  }
  return out;
}
