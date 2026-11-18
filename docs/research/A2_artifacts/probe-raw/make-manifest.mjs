#!/usr/bin/env node
// A2: build docs/research/A2_artifacts/repo-pins.csv from the recovery probe TSVs
// (repo-probe-recovery.tsv, discovery-probe-recovery.tsv, p11-extra-probe.tsv) plus the assignment
// table below. Run from the repo root. Writes CSV to stdout.
import { readFileSync } from "node:fs";
const W = "docs/research/A2_artifacts/probe-raw/";
const rows = new Map(); // canonical full_name -> probe row
const requestedAs = new Map();
for (const f of ["repo-probe-recovery.tsv", "discovery-probe-recovery.tsv", "p11-extra-probe.tsv"]) {
  for (const l of readFileSync(W + f, "utf8").trim().split("\n").slice(1)) {
    let c = l.split("\t");
    if (c[1] === "NOT_FOUND") continue;
    // a 404 JSON body in latest_release means "no release"; that row then lacks the release_date cell
    if (c[9] && c[9].startsWith("{")) c = [...c.slice(0, 9), "none", "-", ...c.slice(10)];
    const [req, full, branch, archived, lic, , , sha, date, rel, reldate, probed] = c;
    if (req !== full) requestedAs.set(full, [...(requestedAs.get(full) || []), req]);
    if (!rows.has(full)) rows.set(full, { full, branch, archived, lic, sha, date, rel, reldate, probed });
  }
}
// status: code-audit | screen | docs-only | spec-pin | version-pin | baseline-2026-08 | moved | discovery-lead
const A = [
  ["mastra-ai/mastra", "code-audit", "P1 E1", "licence reported NOASSERTION: the audit records the Apache-2.0 / ee/ boundary"],
  ["VoltAgent/voltagent", "code-audit", "P1", ""],
  ["deepseek-ai/deepseek-harness", "code-audit", "P2", ""],
  ["cordiverse/cordis", "code-audit", "P2", "latest release is a release candidate"],
  ["earendil-works/pi", "code-audit", "P3 R1", ""],
  ["openclaw/openclaw", "code-audit", "P3", ""],
  ["anomalyco/opencode", "code-audit", "P4", ""],
  ["Kilo-Org/kilocode", "code-audit", "P4 S1", ""],
  ["QwenLM/qwen-code", "code-audit", "P4", "latest release tag is per package (sdk-typescript-*)"],
  ["google-gemini/gemini-cli", "code-audit", "P4", ""],
  ["pydantic/pydantic-ai", "code-audit", "P5 E1", "Pydantic AI Harness now lives here (src/pydantic_ai_harness) per the archived harness repo README; pydantic-evals for E1"],
  ["pydantic/pydantic-ai-harness", "moved", "P5", "archived; README: development moved into pydantic/pydantic-ai; history kept to v0.36.0"],
  ["langchain-ai/deepagentsjs", "code-audit", "P5", "release tags are per package"],
  ["langchain-ai/deepagents", "screen", "P5", "Python sibling of deepagentsjs; parity checks only"],
  ["microsoft/agent-framework", "code-audit", "P5 P10", "P10 screens MAF Workflows at the same pin"],
  ["openai/openai-agents-js", "code-audit", "P6", "release tags are per package"],
  ["openai/codex", "code-audit", "P6 S1 R1 H1", "app-server protocol and sandbox read at this pin"],
  ["anthropics/claude-agent-sdk-typescript", "docs-only", "P6 H1", "no licence reported; product is closed source: cite official docs, CHANGELOG and published type declarations only"],
  ["anthropics/claude-code", "docs-only", "P6 S1 H1", "closed source; public repo carries docs/changelog/plugins only; no GitHub release"],
  ["cloudflare/agents", "code-audit", "P7 R1", "release tags are per package"],
  ["vercel/ai", "code-audit", "P7", "licence reported NOASSERTION: the audit records the licence; release tags are per package"],
  ["vercel/workflow", "code-audit", "P7 R1", ""],
  ["omnigent-ai/omnigent", "code-audit", "P8", ""],
  ["helixml/helix", "code-audit", "P8", "licence reported NOASSERTION: the audit records the licence boundary"],
  ["OpenHands/software-agent-sdk", "code-audit", "P8 R1", ""],
  ["OpenHands/OpenHands", "code-audit", "P8", ""],
  ["openai/symphony", "code-audit", "P8", ""],
  ["NousResearch/hermes-agent", "code-audit", "P9", ""],
  ["letta-ai/letta-code", "code-audit", "P9", ""],
  ["aaif-goose/goose", "code-audit", "P9", ""],
  ["langchain-ai/langgraph", "code-audit", "R1 P10", "R1 audits checkpoints; P10 screens at the same pin"],
  ["langchain-ai/langgraphjs", "code-audit", "R1 P10", ""],
  ["crewAIInc/crewAI", "screen", "P10", ""],
  ["run-llama/llama_index", "screen", "P10", ""],
  ["run-llama/LlamaIndexTS", "moved", "P10", "archived; README carries a deprecation notice"],
  ["deepset-ai/haystack", "screen", "P10", ""],
  ["google/adk-js", "screen", "P10", "ADK 2.0 for TS"],
  ["google/adk-python", "screen", "P10", ""],
  ["strands-agents/sdk-typescript", "moved", "P10", "archived; README: the TS SDK moved to strands-agents/harness-sdk (strands-ts/)"],
  ["strands-agents/harness-sdk", "screen", "P10", "current home of the Strands TS SDK (strands-ts/)"],
  ["inkeep/agents", "screen", "P10", "licence reported NOASSERTION"],
  ["langgenius/dify", "screen", "P10", "licence reported NOASSERTION"],
  ["botpress/adk", "screen", "P10", "no licence reported: README/docs-level screen only"],
  ["botpress/botpress", "screen", "P10", "latest GitHub release dates from 2023; P10 checks where the current platform lives"],
  ["onyx-dot-app/onyx", "screen", "P10", "licence reported NOASSERTION"],
  ["typesense/typesense", "screen", "P10", "GPL-3.0"],
  ["SteveVitali/coding-agent-harness-study", "screen", "P11 P3 P4 P8 P9", "operator's 2026-08 study (public); tag v1.0-snapshot-2026-08-04; cite its files at this pin, not local-only-docs/"],
  ["cline/cline", "code-audit", "P11", "refresh delta against the 2026-08 baseline"],
  ["SWE-agent/mini-swe-agent", "code-audit", "P11", "refresh delta against the 2026-08 baseline"],
  ["Aider-AI/aider", "screen", "P11", "paper subject; spot-check only"],
  ["mistralai/mistral-vibe", "screen", "P11", "paper subject; spot-check only"],
  ["temporalio/temporal", "code-audit", "R1", ""],
  ["temporalio/sdk-typescript", "code-audit", "R1", ""],
  ["restatedev/restate", "code-audit", "R1", "licence reported NOASSERTION"],
  ["restatedev/sdk-typescript", "code-audit", "R1", ""],
  ["dbos-inc/dbos-transact-ts", "code-audit", "R1", ""],
  ["langfuse/langfuse", "code-audit", "R1 T1", "licence reported NOASSERTION: the audit records the boundary"],
  ["anthropics/sandbox-runtime", "code-audit", "S1", ""],
  ["containers/bubblewrap", "code-audit", "S1", "licence reported NOASSERTION"],
  ["promptfoo/promptfoo", "code-audit", "E1", ""],
  ["UKGovernmentBEIS/inspect_ai", "code-audit", "E1", ""],
  ["braintrustdata/autoevals", "code-audit", "E1", ""],
  ["harbor-framework/harbor", "code-audit", "E1 E3", ""],
  ["PrimeIntellect-ai/verifiers", "code-audit", "E1", ""],
  ["huggingface/OpenEnv", "code-audit", "E1", ""],
  ["nodejs/node", "version-pin", "L1", "L1 pins release tags, not HEAD (latest release at probe shown)"],
  ["oven-sh/bun", "version-pin", "L1", "L1 pins release tags, not HEAD"],
  ["denoland/deno", "version-pin", "L1", "L1 pins release tags, not HEAD"],
  ["modelcontextprotocol/typescript-sdk", "screen", "K3 H2", "official TS SDK; npm constants read at A2 from tarballs (see standards-pins.csv)"],
  ["ag-ui-protocol/ag-ui", "spec-pin", "U3 U4", "spec/1.0 frozen; spec/draft = 1.1"],
  ["open-telemetry/semantic-conventions-genai", "spec-pin", "T1", "no tags or releases; stability development"],
  ["agentskills/agentskills", "spec-pin", "K5", "no tags or releases"],
  ["agentsmd/agents.md", "spec-pin", "K5", "no tags or releases"],
  ["a2ui-project/a2ui", "spec-pin", "U3", "metadata only at A2"],
  // discovery leads (OL-013): metadata only; the suggested owner decides
  ["truefoundry/trueforge", "discovery-lead", "P5", "self-described open-source agent harness runtime"],
  ["earendil-works/gondolin", "discovery-lead", "S2", "self-described experimental Linux microVM sandbox with a TS control plane"],
  ["BitMiracle-AI/Dormice", "discovery-lead", "S2", "self-described self-hosted E2B-compatible sandbox"],
  ["superradcompany/microsandbox", "discovery-lead", "S2", "microVM runtime (named in the landscape survey)"],
  ["stablyai/orca", "discovery-lead", "P8", "self-described fleet workspace for coding agents"],
  ["can1357/oh-my-pi", "discovery-lead", "P3", "self-described coding agent (pi-derived per name; unverified)"],
  ["zai-org/ZCode", "discovery-lead", "P4", "self-described coding agent harness"],
  ["onecli/onecli", "discovery-lead", "S4", "self-described sandboxed agent harness for teams"],
  ["continuedev/continue", "discovery-lead", "P4", "open-source coding agent; last push 2026-07"],
  ["FailproofAI/failproofai", "discovery-lead", "T1", "self-described observability and policy enforcement for harnesses"],
  ["mksglu/context-mode", "discovery-lead", "K2", "self-described context-window optimization for coding agents"],
];
// spec pins at release-tag commits (resolved with gh api git/ref/tags at A2 recovery)
const TAGPINS = {
  "modelcontextprotocol/modelcontextprotocol": ["5f5440bb26a62e2cf3440b92da5a667efa03b267", "2026-07-28T16:44:35Z", "K3 H2", "tag 2026-07-28 (final; RC 2026-07-28-RC prerelease 2026-05-29); HEAD at probe recorded in notes"],
  "agentclientprotocol/agent-client-protocol": ["e2d83349bc9e28a4059ea3acefa1c91c966f74e2", "2026-10-16T10:02:22Z", "H1 H2", "tags schema-v1.26.0 and schema-v2.0.0-alpha.9 (prerelease) both point here"],
  "a2aproject/A2A": ["3303592588e388e62e0f69f701af531d2f4e3991", "2026-05-28T11:34:16Z", "W4 H2", "tag v1.0.1; a later spec commit cfc9d34bc41e (2026-07-21) is unreleased"],
  "open-telemetry/semantic-conventions": ["e10a930844c6951757a43b849d364f7d056ac32b", "2026-08-04T19:36:15Z", "T1", "tag v1.44.0 = the dependency declared by semantic-conventions-genai model/manifest.yaml"],
  "oracle/agent-spec": ["592a94a46cf5d90066bf5aea318a18cb112cc84f", "2026-09-10T16:48:53Z", "K7", "tag agent-spec-26.3.1; content not read at A2"],
};
const BASE = [ // SteveVitali/coding-agent-harness-study@098da71:README.md#L91-L97; reachability re-checked with gh api
  ["anomalyco/opencode", "66fdd51f0d6db8e47e876721c855ea155043b74c", "2026-08-05T01:01:10Z", "P4"],
  ["aaif-goose/goose", "7e431ac6f804fdc5a6fb9262fa2ca5b8b0fd6ce6", "2026-08-04T22:11:51Z", "P9"],
  ["OpenHands/OpenHands", "2c9ba42b19c7d3dc115f15b49acd8c735dcad674", "2026-08-04T21:48:10Z", "P8"],
  ["OpenHands/software-agent-sdk", "0c8f97aab8a22d438bdea45ae3963e6050a9374c", "2026-08-04T20:28:56Z", "P8 R1"],
  ["earendil-works/pi", "588915ec71714688cee8b7153339e8bdebb3e82e", "2026-08-04T21:31:23Z", "P3"],
  ["SWE-agent/mini-swe-agent", "a83fcae82d2a08f0ee0c688f9d137b3566c097f8", "2026-07-23T03:11:33Z", "P11"],
  ["cline/cline", "64993e78d5623920e1fb549fb20b6d15ed9b710a", "2026-08-05T00:34:44Z", "P11"],
];
const q = (s) => (/[",\n]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
const out = [["pin_id", "repo", "sha", "commit_date", "default_branch", "latest_release_at_probe", "release_date", "archived", "licence_reported", "status", "units", "clone_dir", "probed_at", "notes"]];
let n = 0;
const id = () => `PIN-${String(++n).padStart(3, "0")}`;
const dir = (r) => `~/heniochos-audits/${r.replace("/", "__")}`;
const req = (r) => (requestedAs.has(r) ? `requested as ${requestedAs.get(r).join(", ")} (redirects); ` : "");
for (const [repo, status, units, notes] of A) {
  const p = rows.get(repo); if (!p) { console.error("missing probe row: " + repo); process.exitCode = 1; continue; }
  const cloned = ["code-audit", "screen", "spec-pin"].includes(status);
  out.push([id(), repo, p.sha, p.date, p.branch, p.rel, p.reldate, p.archived, p.lic, status, units, cloned ? dir(repo) : "", p.probed, (req(repo) + notes).replace(/; $/, "")]);
}
for (const [repo, [sha, date, units, notes]] of Object.entries(TAGPINS)) {
  const p = rows.get(repo);
  out.push([id(), repo, sha, date, p.branch, p.rel, p.reldate, p.archived, p.lic, "spec-pin", units, dir(repo), p.probed, `${notes}; default-branch HEAD at probe ${p.sha.slice(0, 12)}`]);
}
for (const [repo, sha, date, units] of BASE) {
  const p = rows.get(repo);
  out.push([id(), repo, sha, date, p.branch, "", "", p.archived, p.lic, "baseline-2026-08", units, dir(repo), p.probed, "2026-08 study pin (study README L91-L97); refresh deltas cite both SHAs"]);
}
process.stdout.write(out.map((r) => r.map(q).join(",")).join("\n") + "\n");
