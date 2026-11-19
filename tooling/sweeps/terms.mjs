// The term-list loading contract (SD-007; REQ-SCOPE-103; OQ-16 A) and literal term matching.
//
// - Where: `CONF_TERMS`, one or more absolute paths separated by `:` (the primary checkout's list, so a
//   build worktree never needs a placeholder), or else `local-only-docs/confidentiality-terms.txt`
//   under the checkout being swept.
// - How: each list is read once into this process's memory, never copied to a file, a temporary file
//   or an output. A term is a line that is not blank and does not start with `#`, trimmed; it matches
//   literally and case-insensitively anywhere in a text.
// - Floor: `CONF_TERMS_FLOOR`, a positive integer the operator declares. The sweep fails closed when it
//   is undeclared or invalid, when a list is unreadable or empty, or when fewer terms load than it.
// - Never written anywhere: a term, a list's path or byte length, or its digest. Each list's SHA-256 is
//   computed in memory only for the REQ-ARCH-1504 check (SD-008) and never leaves the process.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { escapeRegExp, finding } from "../lib/common.mjs";

export const DEFAULT_TERMS = "local-only-docs/confidentiality-terms.txt";
export const TERMS_ENV = "CONF_TERMS";
export const FLOOR_ENV = "CONF_TERMS_FLOOR";

/**
 * { ok: true, terms, count, floor, digests } or { ok: false, setup: [finding] }. A list is named in a
 * setup finding by its `CONF_TERMS` position (`CONF_TERMS#2`), never by its path.
 */
export function loadTerms({ root, env = process.env }) {
  const declared = env[TERMS_ENV];
  const lists = declared ? declared.split(":") : [join(root, DEFAULT_TERMS)];
  const fail = (code, i) => ({
    ok: false,
    setup: [
      finding(
        "SD-007",
        code,
        i == null ? null : declared ? `${TERMS_ENV}#${i + 1}` : DEFAULT_TERMS,
      ),
    ],
  });
  const terms = [];
  const digests = [];
  for (const [i, path] of lists.entries()) {
    if (declared && !isAbsolute(path)) {
      return fail("term-list-path-not-absolute", i);
    }
    let bytes;
    try {
      bytes = readFileSync(path);
    } catch {
      return fail("term-list-unreadable", i);
    }
    digests.push(createHash("sha256").update(bytes).digest("hex"));
    const own = bytes
      .toString("utf8")
      .replace(/^\uFEFF/, "")
      .split("\n")
      .filter((l) => !/^\s*$/.test(l) && !l.startsWith("#"))
      .map((l) => l.trim());
    if (!own.length) {
      return fail("term-list-empty", i);
    }
    terms.push(...own);
  }
  const raw = env[FLOOR_ENV];
  if (raw == null || raw === "") {
    return fail("term-floor-undeclared");
  }
  if (!/^[1-9]\d{0,8}$/.test(raw)) {
    return fail("term-floor-invalid");
  }
  const floor = Number(raw);
  if (terms.length < floor) {
    return fail("term-count-below-floor");
  }
  return { ok: true, terms, count: terms.length, floor, digests };
}

/** A matcher over `terms`: every hit in a text as { start, end }, overlapping hits included. */
export function termMatcher(terms) {
  if (!terms.length) {
    throw new Error("no terms to match");
  }
  const unique = [...new Set(terms.map((t) => t.toLowerCase()))].sort(
    (a, b) => b.length - a.length,
  );
  const re = new RegExp(unique.map(escapeRegExp).join("|"), "giu");
  return (text) => {
    const hits = [];
    re.lastIndex = 0;
    for (let m = re.exec(text); m; m = re.exec(text)) {
      hits.push({ start: m.index, end: m.index + m[0].length });
      re.lastIndex = m.index + 1;
    }
    return hits;
  };
}

/** Reports a path as given, or as `paths#<n>` (its 1-based position in `paths`) when it holds a term. */
export function pathReporter(paths, match) {
  const index = new Map(paths.map((p, i) => [p, i + 1]));
  return (p) => (match(p).length ? `paths#${index.get(p) ?? "?"}` : p);
}

// The operator's lockfile ruling (DECISIONS, Q-23 2026-11-12 build rulings on T1, item 1): integrity and
// checksum hashes are computed values, so in lockfiles only a hit lying wholly inside one is a chance
// match and is ignored. Package names, versions, URLs and every other file and surface stay fully swept.
export const LOCKFILE =
  /(^|[/!])(pnpm-lock\.yaml|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|Cargo\.lock)$/;
const HASH_TOKENS = [
  /(?:sha1|sha256|sha384|sha512)-([A-Za-z0-9+/]{16,}={0,2})/dg,
  /"([0-9a-f]{40,128})"/dg,
  /'([0-9a-f]{40,128})'/dg,
  /#([0-9a-f]{40,128})/dg,
];

/** The spans of the integrity and checksum hash values in a lockfile's text. */
export const hashSpans = (text) =>
  HASH_TOKENS.flatMap((re) => [...text.matchAll(re)].map((m) => m.indices[1]));
