#!/usr/bin/env node
// The local confidentiality sweep (REQ-SCOPE-103), the mechanism that enforces REQ-SCOPE-102. It reads
// the term lists under SD-007 and reports locations only (SD-173): a surface code, a path or locator,
// a line and a column, never matched text. A path or archive member name that itself holds a term is
// reported by its position. It runs locally and on LV-11, never as a hosted-CI job.
//
//   node tooling/sweeps/confidentiality.mjs            pre-push: every surface below but the staged diff
//   node tooling/sweeps/confidentiality.mjs --staged   pre-commit: the same plus the staged diff
//   node tooling/sweeps/confidentiality.mjs --stdin    host-bound text (a PR title, body or comment, release notes)
//   node tooling/sweeps/confidentiality.mjs --pack <tgz>...   `npm pack` output, before any publish
//
// Surfaces: contents of tracked and untracked-but-not-ignored files; their paths; the members of
// tracked archives, expanded in memory; every commit message on every ref, a merge commit's message
// and the lines its own resolution adds; ref names; annotated-tag messages; the staged diff. The same
// run applies REQ-ARCH-1504's digest check (SD-008) and the hosted-CI check. Exit: 0 clean, 1 findings,
// 2 setup (a missing, empty or short term list, or no declared floor: never a pass).
import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { finding, formatFinding, positionOf, runCli } from "../lib/common.mjs";
import { archiveKind, expandArchive } from "../lib/archive.mjs";
import {
  candidatePaths,
  commits,
  git,
  mergeResolution,
  readCandidate,
  refNames,
  stagedAdditions,
  tagMessages,
  topLevel,
} from "../lib/git.mjs";
import { checkHostedCi } from "./hosted-ci.mjs";
import { checkTermDigests } from "./term-digest.mjs";
import { LOCKFILE, hashSpans, loadTerms, pathReporter, termMatcher } from "./terms.mjs";

const RULE = "REQ-SCOPE-103";

/** One { line, column } per line of `text` that holds a hit (in a lockfile, outside its hash values). */
function hitLines(text, match, lockfile = false) {
  const hits = match(text);
  if (!hits.length) {
    return [];
  }
  const spans = lockfile ? hashSpans(text) : [];
  const at = positionOf(text);
  const lines = new Map();
  for (const h of hits) {
    if (spans.some(([s, e]) => s <= h.start && h.end <= e)) {
      continue;
    }
    const p = at(h.start);
    if (!lines.has(p.line)) {
      lines.set(p.line, p);
    }
  }
  return [...lines.values()];
}

function sweepMembers(out, buf, label, surface, match) {
  let members;
  try {
    members = expandArchive(buf, label);
  } catch {
    out.push(finding(RULE, `${surface}-unreadable`, label));
    return;
  }
  members.forEach((m, k) => {
    const hidden = match(m.name).length > 0;
    if (hidden) {
      out.push(finding(RULE, `term-in-${surface}-path`, `${label}!#${k + 1}`));
    }
    for (const h of hitLines(m.body.toString("utf8"), match, LOCKFILE.test(m.name))) {
      out.push(
        finding(
          RULE,
          `term-in-${surface}-member`,
          `${label}!${hidden ? `#${k + 1}` : m.name}`,
          h.line,
          h.column,
        ),
      );
    }
  });
}

/** The tarballs `npm pack` produced, swept member by member before any publish. */
export function sweepPacked(files, match) {
  const out = [];
  files.forEach((f, i) => {
    const label = match(basename(f)).length ? `packed#${i + 1}` : basename(f);
    if (label !== basename(f)) {
      out.push(finding(RULE, "term-in-packed-path", label));
    }
    let buf;
    try {
      buf = readFileSync(f);
    } catch {
      out.push(finding(RULE, "packed-unreadable", label));
      return;
    }
    sweepMembers(out, buf, label, "packed", match);
  });
  return out;
}

/** Text bound for a host (a PR title, body or review comment, release notes), swept before it is posted. */
export const sweepText = (text, match) =>
  hitLines(text, match).map((h) => finding(RULE, "term-in-stdin", "stdin", h.line, h.column));

/** Every repository surface; `staged` adds the staged diff. Returns { findings, paths, safePath }. */
export function sweepRepository({ root, match, staged = false }) {
  const out = [];
  const F = (surface, path, line = null, column = null) =>
    out.push(finding(RULE, `term-in-${surface}`, path, line, column));
  const paths = candidatePaths(root);
  const safePath = pathReporter(paths, match);
  for (const p of paths) {
    if (safePath(p) !== p) {
      F("path", safePath(p));
    }
  }
  for (const p of paths) {
    const body = readCandidate(root, p);
    if (!body) {
      continue;
    }
    for (const h of hitLines(body.toString("utf8"), match, LOCKFILE.test(p))) {
      F("content", safePath(p), h.line, h.column);
    }
    if (archiveKind(body)) {
      sweepMembers(out, body, safePath(p), "archive", match);
    }
  }
  const hasRefs = git(root, ["for-each-ref", "--count=1", "--format=%(refname)"]).trim() !== "";
  if (hasRefs) {
    for (const c of commits(root)) {
      const merge = c.parents.length > 1;
      for (const h of hitLines(c.message, match)) {
        F(merge ? "merge-commit" : "commit-message", `commit:${c.sha}`, h.line, h.column);
      }
      if (merge) {
        for (const a of mergeResolution(root, c.sha)) {
          const [h] = hitLines(a.text, match, LOCKFILE.test(a.path));
          if (h) {
            F("merge-resolution", `commit:${c.sha}:${safePath(a.path)}`, a.line, h.column);
          }
        }
      }
    }
    refNames(root).forEach((r, i) => {
      if (match(r).length) {
        F("ref-name", `refs#${i + 1}`);
      }
    });
    for (const t of tagMessages(root)) {
      for (const h of hitLines(t.message, match)) {
        F("tag-message", `tag:${t.sha}`, h.line, h.column);
      }
    }
    if (git(root, ["log", "--all", "-1", "--format=%H", "--", "local-only-docs"]).trim()) {
      out.push(finding(RULE, "local-only-docs-in-history", "local-only-docs"));
    }
  }
  if (staged) {
    for (const a of stagedAdditions(root)) {
      const [h] = hitLines(a.text, match, LOCKFILE.test(a.path));
      if (h) {
        F("staged-diff", safePath(a.path), a.line, h.column);
      }
    }
  }
  if (git(root, ["ls-files", "--", "local-only-docs"]).trim()) {
    out.push(finding(RULE, "local-only-docs-tracked", "local-only-docs"));
  }
  return { findings: out, paths, safePath };
}

/** The whole sweep for one mode: { status: "clean" | "findings" | "setup", findings, terms?, floor? }. */
export function sweep({ root, env = process.env, mode = "pre-push", stdin = "", packs = [] }) {
  const t = loadTerms({ root, env });
  if (!t.ok) {
    return { status: "setup", findings: t.setup };
  }
  const match = termMatcher(t.terms);
  let findings;
  if (mode === "stdin") {
    findings = sweepText(stdin, match);
  } else if (mode === "pack") {
    if (!packs.length) {
      return { status: "setup", findings: [finding(RULE, "no-tarball-named", null)] };
    }
    findings = sweepPacked(packs, match);
  } else {
    const repo = sweepRepository({ root, match, staged: mode === "pre-commit" });
    findings = [
      ...repo.findings,
      ...checkTermDigests({ root, digests: t.digests, paths: repo.paths, safePath: repo.safePath }),
      ...checkHostedCi(root, repo.paths),
    ];
  }
  return {
    status: findings.length ? "findings" : "clean",
    findings,
    terms: t.count,
    floor: t.floor,
  };
}

/** LV-11 `scope-103.confidentiality-sweep`: the pre-push surfaces plus the composed build's packed tarballs. */
export const confidentialitySweepCheck = {
  run({ root, artifacts = [], env = process.env }) {
    const t = loadTerms({ root, env });
    if (!t.ok) {
      return { findings: t.setup };
    }
    const match = termMatcher(t.terms);
    return {
      findings: [
        ...sweepRepository({ root, match }).findings,
        ...sweepPacked(
          artifacts.map((a) => a.path),
          match,
        ),
      ],
      details: { terms: t.count, floor: t.floor },
    };
  },
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli(() => {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        staged: { type: "boolean" },
        stdin: { type: "boolean" },
        pack: { type: "boolean" },
        root: { type: "string" },
      },
    });
    const mode = values.stdin
      ? "stdin"
      : values.pack
        ? "pack"
        : values.staged
          ? "pre-commit"
          : "pre-push";
    if (positionals.length && mode !== "pack") {
      throw new TypeError("tarballs are named only after --pack");
    }
    const root = values.root ? resolve(values.root) : topLevel(process.cwd());
    const r = sweep({
      root,
      mode,
      stdin: mode === "stdin" ? readFileSync(0, "utf8") : "",
      packs: positionals.map((p) => resolve(p)),
    });
    for (const f of r.findings) {
      console.log(formatFinding(f));
    }
    if (r.status === "setup") {
      console.log("confidentiality: setup error (no pass)");
    } else {
      console.log(
        `confidentiality: ${r.status === "clean" ? "clean" : `${r.findings.length} finding(s)`} (${r.terms} terms, floor ${r.floor}; ${mode})`,
      );
    }
    return r.status === "clean" ? 0 : r.status === "findings" ? 1 : 2;
  });
}
