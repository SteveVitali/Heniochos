#!/usr/bin/env node
// The build secret scan (REQ-SCOPE-107; SD-009): no credential value in any tracked file or commit.
// It runs locally and on LV-11, on T3's one credential-pattern set (SD-175, from this checkout's built
// `contracts`; `pnpm build` first):
//
//   node [--env-file=<primary checkout>/.env] tooling/sweeps/secrets.mjs            pre-push and LV-11
//   node [--env-file=<primary checkout>/.env] tooling/sweeps/secrets.mjs --staged   pre-commit
//
// Surfaces: tracked and untracked-but-not-ignored files (archive members too); every commit message
// on every ref; every blob reachable from a ref (pre-push and LV-11), read in batches bounded by
// bytes; the staged diff (pre-commit).
// It also fails on a `.env` file a commit could carry, and enforces the record rule: in the build's
// records a credential name carries only `provided: yes` or `provided: no`. With `--env-file`, the
// values of the names `.env.example` declares are searched for literally too. The report names each
// credential with `provided: yes|no` only; a value is never printed, logged or passed as an argument.
// Exit: 0 clean, 1 findings, 2 setup (the patterns are not built).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import {
  REPO_ROOT,
  escapeRegExp,
  finding,
  formatFinding,
  positionOf,
  runCli,
} from "../lib/common.mjs";
import { archiveKind, expandArchive } from "../lib/archive.mjs";
import {
  candidatePaths,
  commits,
  git,
  historyBlobBatches,
  readCandidate,
  stagedAdditions,
  topLevel,
} from "../lib/git.mjs";

const RULE = "REQ-SCOPE-107";
export const EXAMPLE_FILE = ".env.example";
export const RECORDS = /^(docs\/build\/|docs\/adr\/|docs\/tickets\/DEFERRALS\.md$)/;
const ENV_FILE = /(^|\/)\.env(\.[^/]*)?$/;
const MIN_VALUE = 8;
const slug = (name) => name.toLowerCase().replace(/_/g, "-");

/** The credential names `.env.example` declares (names only; the file holds no values). */
export function credentialNames(root) {
  const file = join(root, EXAMPLE_FILE);
  return existsSync(file)
    ? [...readFileSync(file, "utf8").matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1])
    : [];
}

/**
 * The scan: { status: "clean" | "findings" | "setup", findings, credentials: [{ name, provided }], blobs (history blobs read) }.
 * `historyBatchBytes` lowers the history read's batch bound: a test seam the CLI and LV-11 never pass.
 */
export async function scanSecrets({
  root,
  env = process.env,
  staged = false,
  history = !staged,
  contracts = join(REPO_ROOT, "packages", "contracts"),
  historyBatchBytes,
}) {
  const entry = join(contracts, "dist", "index.js");
  if (!existsSync(entry)) {
    return {
      status: "setup",
      findings: [finding("SD-009", "patterns-not-built", "packages/contracts")],
      credentials: [],
      blobs: 0,
    };
  }
  const { findCredentials } = await import(pathToFileURL(entry).href);
  const names = credentialNames(root);
  const credentials = names.map((name) => ({
    name,
    provided: typeof env[name] === "string" && env[name] !== "" ? "yes" : "no",
  }));
  const values = names
    .filter((n) => typeof env[n] === "string" && env[n].length >= MIN_VALUE)
    .map((n) => [n, env[n]]);
  const out = [];
  const seen = new Set();
  const report = (code, path, line, column) => {
    const key = `${code} ${path}:${line}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(finding(RULE, code, path, line, column));
    }
  };
  /** Every pattern span and every literal env value in `text`, located from `line0` (for a diff line). */
  const scan = (text, path, line0 = null) => {
    let at = null;
    const hit = (code, i) => {
      at ??= positionOf(text);
      const p = at(i);
      report(code, path, line0 ?? p.line, p.column);
    };
    for (const s of findCredentials(text)) {
      hit(`credential.${s.pattern}`, s.start);
    }
    for (const [n, v] of values) {
      for (let i = text.indexOf(v); i >= 0; i = text.indexOf(v, i + 1)) {
        hit(`credential-value.${slug(n)}`, i);
      }
    }
  };
  const recordRule = names.length
    ? new RegExp(`\\b(${names.map(escapeRegExp).join("|")})\\b[\`'"*]*\\s*[=:]\\s*(\\S.*)$`, "gm")
    : null;

  for (const path of candidatePaths(root)) {
    if (ENV_FILE.test(path) && !path.endsWith(EXAMPLE_FILE)) {
      report("env-file-committable", path, null, null);
    }
    const body = readCandidate(root, path);
    if (!body) {
      continue;
    }
    const text = body.toString("utf8");
    scan(text, path);
    if (archiveKind(body)) {
      try {
        for (const m of expandArchive(body, path)) {
          scan(m.body.toString("utf8"), `${path}!${m.name}`);
        }
      } catch {
        report("archive-unreadable", path, null, null);
      }
    }
    if (recordRule && RECORDS.test(path)) {
      let at = null;
      for (const m of text.matchAll(recordRule)) {
        if (/^[`'"*]*provided:\s*(yes|no)\b/.test(m[2])) {
          continue;
        }
        at ??= positionOf(text);
        const p = at(m.index);
        report("record-not-provided-form", path, p.line, p.column);
      }
    }
  }
  const hasRefs = git(root, ["for-each-ref", "--count=1", "--format=%(refname)"]).trim() !== "";
  let blobs = 0;
  if (hasRefs) {
    for (const c of commits(root)) {
      scan(c.message, `commit:${c.sha}`);
    }
    if (history) {
      for (const batch of historyBlobBatches(root, historyBatchBytes)) {
        for (const b of batch) {
          scan(b.body.toString("utf8"), `blob:${b.sha}`);
        }
        blobs += batch.length;
      }
    }
  }
  if (staged) {
    for (const a of stagedAdditions(root)) {
      scan(a.text, a.path, a.line);
    }
  }
  return { status: out.length ? "findings" : "clean", findings: out, credentials, blobs };
}

/** LV-11 `scope-107.secret-scan`: the pre-push surfaces; the record's details say `provided: yes|no` per name. */
export const secretScanCheck = {
  async run({ root, env = process.env }) {
    const r = await scanSecrets({ root, env });
    return { findings: r.findings, details: { credentials: r.credentials } };
  },
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli(async () => {
    const { values } = parseArgs({
      options: { staged: { type: "boolean" }, root: { type: "string" } },
    });
    const r = await scanSecrets({
      root: values.root ?? topLevel(process.cwd()),
      staged: values.staged ?? false,
    });
    for (const f of r.findings) {
      console.log(formatFinding(f));
    }
    for (const c of r.credentials) {
      console.log(`credential ${c.name} provided: ${c.provided}`);
    }
    console.log(
      `secrets: ${r.status === "setup" ? "setup error (no pass)" : r.status === "clean" ? "clean" : `${r.findings.length} finding(s)`} (${values.staged ? "pre-commit" : `pre-push; ${r.blobs} history blobs`})`,
    );
    return r.status === "clean" ? 0 : r.status === "findings" ? 1 : 2;
  });
}
