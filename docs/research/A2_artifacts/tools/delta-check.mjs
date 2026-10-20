#!/usr/bin/env node
// delta-check.mjs — landscape delta against the A2 repo-pin manifest (read-only GitHub API via `gh`,
// npm registry via `npm view`). A2 protocol §10.
//
// Usage (repo root):
//   node docs/research/A2_artifacts/tools/delta-check.mjs [--status code-audit,screen,...] [--repo owner/repo] [--standards]
// Per manifest row: RENAMED (canonical name changed), ARCHIVED, LICENCE (reported SPDX changed),
// RELEASE (latest release differs from the one at probe) and AHEAD n (commits on the default branch
// since the pin). baseline-2026-08 and moved rows are skipped by default (historical by design).
// --standards adds the protocol probes from standards-pins.csv: MCP tags and draft schema, ACP
// releases and non-alpha v2 schema tags, AG-UI spec dirs, OTel GenAI releases and docs, Agent Skills
// spec file, AGENTS.md, A2A releases and spec commits, and the npm SDK versions A2 read.
// Every delta must be dispositioned: no impact | addendum to <note> | new finding (findings.csv).
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const run = (cmd, args) => {
  try { return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); }
  catch { return ""; }
};
const gh = (path, jq) => run("gh", ["api", path, ...(jq ? ["--jq", jq] : [])]);
const split = (l) => { const o = []; let c = "", q = false;
  for (let i = 0; i < l.length; i++) { const ch = l[i];
    if (q) { if (ch === '"') { if (l[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { o.push(c); c = ""; } else c += ch; }
  o.push(c); return o; };
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const csv = process.env.PINS_CSV || "docs/research/A2_artifacts/repo-pins.csv";
const statuses = (arg("--status") || "code-audit,screen,docs-only,spec-pin,version-pin,discovery-lead").split(",");
const only = arg("--repo");
console.log(`# delta-check at ${new Date().toISOString().replace(/\.\d+Z$/, "Z")} against ${csv}`);
console.log("repo\tpin\tstatus\tdeltas");

for (const l of readFileSync(csv, "utf8").trim().split("\n").slice(1)) {
  const [, repo, sha, , branch, rel, , archived, licence, status] = split(l);
  if (!statuses.includes(status) || (only && repo !== only)) continue;
  const meta = gh(`repos/${repo}`, '[.full_name,(.archived|tostring),(.license.spdx_id // "none"),.default_branch]|@tsv').split("\t");
  if (!meta[0]) { console.log(`${repo}\t${sha.slice(0, 12)}\t${status}\tINACCESSIBLE`); continue; }
  const d = [];
  if (meta[0] !== repo) d.push(`RENAMED->${meta[0]}`);
  if (meta[1] !== archived) d.push(`ARCHIVED=${meta[1]}`);
  if (meta[2] !== licence) d.push(`LICENCE ${licence}->${meta[2]}`);
  const nowRel = gh(`repos/${meta[0]}/releases/latest`, ".tag_name") || "none";
  if (rel && nowRel !== rel) d.push(`RELEASE ${rel}->${nowRel}`);
  const ahead = gh(`repos/${meta[0]}/compare/${sha}...${meta[3] || branch}`, ".ahead_by");
  if (ahead && ahead !== "0") d.push(`AHEAD ${ahead}`);
  console.log(`${repo}\t${sha.slice(0, 12)}\t${status}\t${d.join("; ") || "none"}`);
}

if (process.argv.includes("--standards")) {
  console.log("\n# standards probes");
  const out = (k, v) => console.log(`${k}\t${v || "(no data)"}`);
  const last = (repo, path) => gh(`repos/${repo}/commits?path=${path}&per_page=1`, '.[0]|.sha[0:12]+" "+.commit.committer.date');
  out("MCP releases (newest 3)", gh("repos/modelcontextprotocol/modelcontextprotocol/releases?per_page=3", '[.[]|.tag_name+"@"+.published_at[0:10]+(if .prerelease then "(pre)" else "" end)]|join(", ")'));
  out("MCP schema/draft last commit", last("modelcontextprotocol/modelcontextprotocol", "schema/draft"));
  out("ACP releases (newest 3)", gh("repos/agentclientprotocol/agent-client-protocol/releases?per_page=3", '[.[]|.tag_name+(if .prerelease then "(pre)" else "" end)]|join(", ")'));
  out("ACP non-alpha v2 schema tags", gh("repos/agentclientprotocol/agent-client-protocol/git/matching-refs/tags/schema-v2", '[.[]|.ref|ltrimstr("refs/tags/")|select(test("alpha|beta|rc")|not)]|join(", ")') || "none");
  out("AG-UI spec dirs", gh("repos/ag-ui-protocol/ag-ui/contents/spec", '[.[]|select(.type=="dir")|.name]|join(", ")'));
  out("AG-UI spec/1.0 last commit", last("ag-ui-protocol/ag-ui", "spec/1.0"));
  out("OTel GenAI releases", gh("repos/open-telemetry/semantic-conventions-genai/releases?per_page=3", '[.[]|.tag_name]|join(", ")') || "none");
  out("OTel GenAI docs/gen-ai last commit", last("open-telemetry/semantic-conventions-genai", "docs/gen-ai"));
  out("Agent Skills docs/specification.mdx last commit", last("agentskills/agentskills", "docs/specification.mdx"));
  out("AGENTS.md repo last commit", gh("repos/agentsmd/agents.md/commits?per_page=1", '.[0]|.sha[0:12]+" "+.commit.committer.date'));
  out("A2A releases (newest 3)", gh("repos/a2aproject/A2A/releases?per_page=3", '[.[]|.tag_name]|join(", ")'));
  out("A2A specification/ last commit", last("a2aproject/A2A", "specification"));
  out("Open Agent Spec latest release", gh("repos/oracle/agent-spec/releases/latest", ".tag_name"));
  for (const p of ["@modelcontextprotocol/sdk", "@modelcontextprotocol/core", "@agentclientprotocol/sdk", "@ag-ui/core", "@a2a-js/sdk", "@opentelemetry/semantic-conventions"])
    out(`npm ${p} latest`, run("npm", ["view", p, "version"]));
}
