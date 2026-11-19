#!/usr/bin/env node
// The location-only overlap scan (REQ-SCOPE-104): tracked files against the withheld corpus, for its
// three overlap kinds: distinctive identifiers, distinctive constants and long word sequences. It runs
// on the operator's checkout, at LV-11 on GATE-LIVE-1, with the release-gate review as backstop.
// - The corpus path comes from the operator through `CONF_CORPUS` (one or more absolute paths, `:`
//   separated; OQ-16 A). It is never printed, and nothing about the corpus is reported: a finding is
//   a kind and a location in a tracked file.
// - The index is built in this process's memory and dropped with it: no file is written, and this
//   module imports no network module (sends nothing anywhere). Build contexts never supply a corpus.
// - Lockfiles and licence texts are left out on both sides: they hold third-party and standard text.
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";
import { finding, formatFinding, positionOf, runCli } from "../lib/common.mjs";
import { git, topLevel } from "../lib/git.mjs";

const RULE = "REQ-SCOPE-104";
export const CORPUS_ENV = "CONF_CORPUS";
export const SEQUENCE_WORDS = 16;
const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  ".pnpm-store",
  ".turbo",
  "dist",
  "out",
  "target",
  ".venv",
  "vendor",
]);
const SKIP_FILE =
  /(^|\/)(pnpm-lock\.yaml|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|Cargo\.lock|(LICEN[CS]E|COPYING|NOTICE)([.-][\w.-]*)?)$/i;
const MAX_CORPUS_FILE = 4 * 1024 * 1024;

const IDENTIFIER = /(?<![\w$])[A-Za-z_$][\w$]*/g;
const NUMBER = /\b(?:0[xX][0-9a-fA-F]{8,}|[1-9]\d{5,})\b/g;
const STRING = /(["'`])([^"'`\s\\]{16,})\1/g;
const WORD = /[a-z0-9]{2,}/g;

const subwords = (id) =>
  id
    .split(/[_$]+|(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|(?<=[A-Za-z])(?=\d)/)
    .filter(Boolean).length;
/** 12 or more characters in 3 or more sub-words (camelCase, snake_case or digit boundaries). */
export const distinctiveIdentifier = (id) => id.length >= 12 && subwords(id) >= 3;
/** At least 100000, and not round, a power of two (or one less) or a whole number of minutes, hours or days. */
export function distinctiveNumber(literal) {
  const v = BigInt(literal);
  let k = v;
  while (k % 10n === 0n) {
    k /= 10n;
  }
  return (
    v >= 100000n &&
    k >= 100n &&
    (v & (v - 1n)) !== 0n &&
    ((v + 1n) & v) !== 0n &&
    v % 60000n !== 0n &&
    v % 3600n !== 0n &&
    v % 86400n !== 0n
  );
}
/** A token-like string literal (16+ characters, no whitespace) mixing letters and digits; not a URL or a timestamp. */
export const distinctiveString = (s) =>
  /\d/.test(s) &&
  /[A-Za-z]/.test(s) &&
  !/^[a-z][a-z0-9+.-]*:\/\//i.test(s) &&
  !/^\d{4}-\d{2}-\d{2}/.test(s);

/** A buffer's text, or null for a binary file (a NUL in its first 8 KiB). */
const text = (buf) => (buf.subarray(0, 8192).includes(0) ? null : buf.toString("utf8"));
/** Two 32-bit polynomial hashes of a word window, as one 53-bit number (collisions are negligible). */
function windowHash(words, from) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = from; i < from + SEQUENCE_WORDS; i++) {
    for (let j = 0; j < words[i].length; j++) {
      const c = words[i].charCodeAt(j);
      a = Math.imul(a ^ c, 16777619);
      b = Math.imul(b + c, 2246822519);
    }
    a = Math.imul(a ^ 32, 16777619);
    b = Math.imul(b + 32, 2246822519);
  }
  return (a >>> 0) * 2 ** 21 + ((b >>> 0) >>> 11);
}
const wordsOf = (t) => [...t.toLowerCase().matchAll(WORD)].map((m) => ({ w: m[0], at: m.index }));

function corpusFiles(path, out = []) {
  let st;
  try {
    st = lstatSync(path);
  } catch {
    return out;
  }
  if (st.isDirectory()) {
    for (const e of readdirSync(path)) {
      if (!SKIP_DIRS.has(e)) {
        corpusFiles(join(path, e), out);
      }
    }
  } else if (st.isFile() && !SKIP_FILE.test(path)) {
    out.push(path);
  }
  return out;
}

/** Identifiers public to the build: those in the installed dependencies' declaration files (platform and library APIs). */
export function publicIdentifiers(root) {
  const ids = new Set();
  const visit = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        visit(p);
      } else if (e.isFile() && /\.d\.[cm]?ts$/.test(e.name)) {
        for (const m of readFileSync(p, "utf8").matchAll(IDENTIFIER)) {
          ids.add(m[0]);
        }
      }
    }
  };
  visit(join(root, "node_modules"));
  return ids;
}

/**
 * The in-memory index of a corpus: { identifiers, constants, sequences, files }; null when a path is
 * not absolute or absent. Binary files and files over 4 MiB (generated bundles) are left out.
 */
export function buildIndex(paths, common) {
  const index = { identifiers: new Set(), constants: new Set(), sequences: new Set(), files: 0 };
  for (const p of paths) {
    if (!isAbsolute(p)) {
      return null;
    }
    try {
      lstatSync(p);
    } catch {
      return null;
    }
    for (const f of corpusFiles(p)) {
      let t;
      try {
        const buf = readFileSync(f);
        t = buf.length > MAX_CORPUS_FILE ? null : text(buf);
      } catch {
        continue;
      }
      if (t == null) {
        continue;
      }
      index.files++;
      for (const m of t.matchAll(IDENTIFIER)) {
        if (distinctiveIdentifier(m[0]) && !common.has(m[0])) {
          index.identifiers.add(m[0]);
        }
      }
      for (const m of t.matchAll(NUMBER)) {
        if (distinctiveNumber(m[0])) {
          index.constants.add(BigInt(m[0]).toString());
        }
      }
      for (const m of t.matchAll(STRING)) {
        if (distinctiveString(m[2])) {
          index.constants.add(m[2]);
        }
      }
      const words = wordsOf(t).map((x) => x.w);
      for (let i = 0; i + SEQUENCE_WORDS <= words.length; i++) {
        index.sequences.add(windowHash(words, i));
      }
    }
  }
  return index;
}

/** Findings for every tracked file location that overlaps the index: one per kind and line, one per run of copied words. */
export function scanTracked(root, index) {
  const out = [];
  const paths = git(root, ["ls-files", "-z", "--cached"])
    .split("\0")
    .filter((p) => p && !SKIP_FILE.test(p));
  for (const path of paths) {
    let t;
    try {
      const st = lstatSync(join(root, path));
      t = st.isFile() ? text(readFileSync(join(root, path))) : null;
    } catch {
      t = null;
    }
    if (t == null) {
      continue;
    }
    const seen = new Set();
    let at = null;
    const F = (code, i) => {
      at ??= positionOf(t);
      const { line, column } = at(i);
      if (!seen.has(`${code}:${line}`)) {
        seen.add(`${code}:${line}`);
        out.push(finding(RULE, code, path, line, column));
      }
    };
    for (const m of t.matchAll(IDENTIFIER)) {
      if (index.identifiers.has(m[0])) {
        F("copied-identifier", m.index);
      }
    }
    for (const m of t.matchAll(NUMBER)) {
      if (index.constants.has(BigInt(m[0]).toString())) {
        F("copied-constant", m.index);
      }
    }
    for (const m of t.matchAll(STRING)) {
      if (index.constants.has(m[2])) {
        F("copied-constant", m.index + 1);
      }
    }
    const words = wordsOf(t);
    const ws = words.map((x) => x.w);
    let inRun = false;
    for (let i = 0; i + SEQUENCE_WORDS <= ws.length; i++) {
      const hit = index.sequences.has(windowHash(ws, i));
      if (hit && !inRun) {
        F("copied-word-sequence", words[i].at);
      }
      inRun = hit;
    }
  }
  return out;
}

/** The scan: { status: "clean" | "findings" | "setup", findings }. */
export function scanOverlap({ root, env = process.env, common }) {
  const declared = env[CORPUS_ENV];
  if (!declared) {
    return { status: "setup", findings: [finding(RULE, "corpus-not-supplied", null)] };
  }
  const index = buildIndex(declared.split(":"), common ?? publicIdentifiers(root));
  if (!index) {
    return { status: "setup", findings: [finding(RULE, "corpus-unreadable", null)] };
  }
  if (!index.files) {
    return { status: "setup", findings: [finding(RULE, "corpus-empty", null)] };
  }
  const findings = scanTracked(root, index);
  return { status: findings.length ? "findings" : "clean", findings };
}

/** LV-11 `scope-104.overlap-scan` (GATE-LIVE-1; fails closed without the operator's corpus). */
export const overlapCheck = {
  run: ({ root, env = process.env }) => ({ findings: scanOverlap({ root, env }).findings }),
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli(() => {
    const r = scanOverlap({ root: topLevel(process.cwd()) });
    for (const f of r.findings) {
      console.log(formatFinding(f));
    }
    console.log(
      `overlap: ${r.status === "setup" ? "setup error (no pass)" : r.status === "clean" ? "clean" : `${r.findings.length} finding(s)`}`,
    );
    return r.status === "clean" ? 0 : r.status === "findings" ? 1 : 2;
  });
}
