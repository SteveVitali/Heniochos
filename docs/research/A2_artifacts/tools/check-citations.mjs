#!/usr/bin/env node
// check-citations.mjs — mechanical resolver for code citations in research notes (A2 protocol §8.2).
//
// Finds every `owner/repo@<sha>:path#Lx[-Ly]` citation in the given notes and checks, against the
// pinned clones, that (1) the repo has a known pin, (2) the cited sha is a prefix of a known pin,
// (3) the path exists at that commit and (4) the line range lies inside the file. It does NOT judge
// whether the lines support the claim: that is the independent spot-checker's job (RESUME.md).
//
// Known pins = every `owner/repo@<40-hex>` found in the A2 manifest (repo, sha columns), plus every
// `owner/repo@<40-hex>` in docs/planning/registers/sources.csv (superseding pins land there), plus
// any `--allow owner/repo@<40-hex>` given on the command line.
//
// Usage (repo root):
//   node docs/research/A2_artifacts/tools/check-citations.mjs docs/research/P3_pi_openclaw.md [...]
// Env: HENIOCHOS_AUDIT_ROOT (default ~/heniochos-audits); PINS_CSV (default the A2 manifest).
// Output: TSV  status  citation  detail ; exit 1 if any FAIL. Never fetches over the network
// except through git's lazy blob fetch in a partial clone.
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";

const root = process.env.HENIOCHOS_AUDIT_ROOT || join(homedir(), "heniochos-audits");
const manifest = process.env.PINS_CSV || "docs/research/A2_artifacts/repo-pins.csv";
const sourcesCsv = "docs/planning/registers/sources.csv";
const allow = [];
const files = [];
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i] === "--allow") allow.push(process.argv[++i]);
  else files.push(process.argv[i]);
}
if (!files.length) { console.error("usage: check-citations.mjs NOTE.md [...] [--allow owner/repo@sha40]"); process.exit(2); }

const pins = new Map();
const add = (repo, sha) => { if (!/^[0-9a-f]{40}$/.test(sha)) return; (pins.get(repo) || pins.set(repo, new Set()).get(repo)).add(sha); };
const split = (l) => { const o = []; let c = "", q = false;
  for (let i = 0; i < l.length; i++) { const ch = l[i];
    if (q) { if (ch === '"') { if (l[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { o.push(c); c = ""; } else c += ch; }
  o.push(c); return o; };
if (existsSync(manifest)) for (const l of readFileSync(manifest, "utf8").trim().split("\n").slice(1)) { const c = split(l); add(c[1], c[2]); }
const pinRe = /([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)@([0-9a-f]{40})/g;
if (existsSync(sourcesCsv)) for (const m of readFileSync(sourcesCsv, "utf8").matchAll(pinRe)) add(m[1], m[2]);
for (const a of allow) { const [r, s] = a.split("@"); add(r, s); }

const re = /([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)@([0-9a-f]{7,40}):([^\s#`'")\]]+)#L(\d+)(?:-L?(\d+))?/g;
const git = (dir, args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 });
let fails = 0, n = 0;
const seen = new Set();
for (const f of files) {
  for (const m of readFileSync(f, "utf8").matchAll(re)) {
    const [cite, repo, sha, path, a, b] = m;
    if (seen.has(cite)) continue; seen.add(cite); n++;
    const lo = +a, hi = +(b || a);
    const known = pins.get(repo);
    let status = "OK", detail = "";
    const full = known && [...known].find((s) => s.startsWith(sha));
    if (!known) { status = "FAIL"; detail = "repo has no known pin"; }
    else if (!full) { status = "FAIL"; detail = `sha ${sha} is not a known pin (${[...known].map((s) => s.slice(0, 12)).join(",")})`; }
    else if (sha.length < 12) { status = "WARN"; detail = "short sha < 12 chars"; }
    if (status !== "FAIL") {
      const dir = join(root, repo.replace("/", "__"));
      try {
        const text = git(dir, ["show", `${full}:${path}`]);
        const lines = text.endsWith("\n") ? text.split("\n").length - 1 : text.split("\n").length;
        if (lo < 1 || hi < lo || hi > lines) { status = "FAIL"; detail = `range L${lo}-L${hi} outside file (${lines} lines)`; }
        else if (hi - lo + 1 > 40) { if (status === "OK") status = "WARN"; detail = `${detail} wide range (${hi - lo + 1} lines; split it)`.trim(); }
      } catch { status = "FAIL"; detail = `path missing at ${full.slice(0, 12)} or clone absent (${dir})`; }
    }
    if (status === "FAIL") fails++;
    console.log([status, cite, detail].join("\t"));
  }
}
console.error(`check-citations: ${n} unique citation(s), ${fails} failure(s)`);
process.exit(fails ? 1 : 0);
