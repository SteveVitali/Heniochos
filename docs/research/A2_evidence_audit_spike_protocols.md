# A2 — Evidence, code-audit and spike protocols

**Stream:** A · **Kind:** research
**Researched:** 2026-10-20
**Author:** A2 recovery worker (dispatch agent id cd06fda2; resumes abandoned dispatch 0a74ec65)
**Ledger rows covered:** A2
**Allocated REQ range:** REQ-SCOPE-200 … REQ-SCOPE-299
**Pins:**
- Repo manifest: `docs/research/A2_artifacts/repo-pins.csv`, 97 pin rows, probed through the GitHub API 2026-10-20T20:33:05Z–20:36:32Z. Clone root is `~/heniochos-audits/<owner>__<repo>`; A2 created no persistent clones (its tool test used a deleted `/tmp` root).
- Spec pins:
  - modelcontextprotocol/modelcontextprotocol@5f5440bb26a62e2cf3440b92da5a667efa03b267 (tag `2026-07-28`)
  - agentclientprotocol/agent-client-protocol@e2d83349bc9e28a4059ea3acefa1c91c966f74e2 (tags `schema-v1.26.0`, `schema-v2.0.0-alpha.9`)
  - a2aproject/A2A@3303592588e388e62e0f69f701af531d2f4e3991 (tag `v1.0.1`)
  - ag-ui-protocol/ag-ui@195215c274fe3940a3e2ea737ee635561e37e6e2
  - open-telemetry/semantic-conventions-genai@547934afa90a34298441caf80c43b27255c3a292
  - open-telemetry/semantic-conventions@e10a930844c6951757a43b849d364f7d056ac32b (tag `v1.44.0`)
  - agentskills/agentskills@69ef37e9424c0a7ea9dd2293b559e43ec8176379
  - agentsmd/agents.md@d001185d792eb6402a58e4cbef1c228b309ec25d
  - oracle/agent-spec@592a94a46cf5d90066bf5aea318a18cb112cc84f (tag `agent-spec-26.3.1`)
- Packages (sha1 `dist.shasum`, re-computed locally; sha512 integrity also matched):
  - `@modelcontextprotocol/sdk@1.32.1` (853286b3240b6d8143f5f8e6d58af85c77d475ab)
  - `@modelcontextprotocol/core@2.3.1` (14e177b68558bb47b584dc1457617a2155c83e73)
  - `@agentclientprotocol/sdk@2.0.0` (e3e30f0525f0b5c38e0b9f512fb964a5055bd55a)
  - `@ag-ui/core@1.0.3` (dd7ae90a6850bbacf9964dfe86c1b118a5f97c82)
- Prior programs (public):
  - SteveVitali/coding-agent-harness-study@098da71c8dbdcaf43de2b9cf5724307573ec31d5
  - SteveVitali/HarnessHarness@7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec
- This repo: Heniochos@f6c436a. `docs/research/CONVENTIONS.md` is unchanged since HEAD.

**Confidence overall:** medium-high.
- High for the pins, protocol status and tooling: all re-resolved, re-read or re-run in this session.
- Medium for the budget envelope: list-price arithmetic, with no spike run.
- Low for the discovery leads: self-descriptions only.

---

## 0. Recovery record

The abandoned dispatch (0a74ec65, 2026-10-20T19:49:58Z–20:16:04Z) left drafts but no note. I treated every draft as unverified. The table shows what happened to each.

| Draft | Disposition in this session |
|---|---|
| `repo-pins.csv` (79 rows, probed about 19:55Z) | **Redone.** All repos were re-probed at 20:33–20:36Z, giving 97 pin rows. Changes from the draft: P10 now has its own rows (the draft had none for P10's twelve platforms). Three archived or moved repos were detected (F2). The Open Agent Spec pin moved to its release-tag commit. Stale HEADs were replaced. |
| `standards-pins.csv`, `standards-baseline.txt` | **Redone.** Every tag, commit, page and line reference was re-resolved and re-read (F3–F8). The baseline was re-captured with the revised `delta-check.mjs`. |
| `npm-protocol-constants.txt` | **Redone.** Tarballs were re-fetched, the registry sha512 integrity was matched locally, and the constants were re-read. Digests are now recorded in hex. |
| `tools/` (5 scripts) | **Reviewed, revised and re-run** (`tools-selftest.txt`). Changes by script: <br>• `check-citations`: also reads pins from `sources.csv`; line-count fix; warns above 40 lines. <br>• `clone-pins`: WIP-path exception removed; refuses in-repo roots without creating them; lock timeout; baseline object fetch. <br>• `secrets-sweep`: default scope is now every committable file; bearer-header pattern added. <br>• `budget-status`: no default pool; `--plan` preview; floor checked on the remaining reserve. <br>• `delta-check`: new statuses; npm SDK probes. |
| Spike sheet and README templates | **Reused after a full read**, with small edits (budget preflight command, free-credit rule, sweep scope, commit decision). |
| `CONVENTIONS.proposed.md`, `sections-8-10.md`, `conventions-amendment.diff` | **Rewritten** on the draft's structure. Corrections: tool paths, manifest supersession through `sources.csv`, licence-boundary rule, reserve-draw rule. The rewrite is re-diffed against the current file. |
| `fetch-log.txt` (MCP changelog, Anthropic, OpenAI and E2B pricing) | **All URLs re-fetched.** Stamps below are this session's. |
| `clone-test/` under the WIP path, `sweep-test/`, `cite-test.md`, `npm/`, `probe-raw/` | **Not used as evidence.** A clone inside the repo is inadmissible. `probe-raw/` was replaced by this session's probe outputs. |
| Draft rebalance (S2 $15 → $10 plus a $10 spot-check pool) | **Not adopted.** See §3.3. |

## 1. Code-audit protocol (question 1)

The full text is proposed as CONVENTIONS §8 in `A2_artifacts/conventions-amendment.diff`. Its substance:

- **Slices.** There are nine vertical slices: loop, context/compaction, tools/ACI, permissions/sandbox, persistence/events, extension surface, observability/eval hooks, multi-agent and protocols. Each has fixed questions and a *minimum record*; for example, the loop slice records the entry point, the termination and error paths, and the budget enforcement point.
  - Each audited project gets one slice table: `slice | status | verdict | key citations | defaults | Heniochos part · steal/avoid/integrate | minutes`.
  - Status is `examined`, `partial(timebox: …)` or `n/a(<reason>)`. A slice is never silently skipped.
- **Pinning.**
  - **Code pins** are the default-branch HEAD at the probe instant, with the latest release recorded beside it. **Spec pins** use the release-tag commit.
  - Notes carry 40-hex SHAs in the Pins line and 12-hex SHAs in citations.
  - A claim about *shipped* behaviour is checked at the release tag, or labelled `unreleased at pin`.
  - The A2 manifest is frozen. Any later pin is a superseding `sources.csv` row, so no new register is needed.
- **Citation form.**
  - Code: `owner/repo@<12-hex>:path#Lx-Ly`.
  - Package artifacts: `npm:<name>@<version>:<path>#Lx-Ly`.
  - Pages: the fetched URL with its own Retrieved stamp.
  - Evidence precedence when sources disagree: tests, then implementation, then in-repo docs, then website. The disagreement itself is recorded as `CONTRADICTED`, citing both sides.
  - The prior study applied the same precedence (F11).
- **Verification.**
  - `check-citations.mjs` mechanically resolves every citation against the pinned clones and must report no `FAIL`.
  - Independently, the RESUME.md spot-check re-reads at least 3 claims or 20 % of findings.
- **Time-boxing.** Orientation takes at most 30 minutes per project. Each slice takes at most 30 minutes or about 25 file reads. Each project takes at most 5 hours. Minutes are recorded per slice, plus one `elapsed_minutes` resource row per unit.
- **Refresh and discovery.**
  - The six 2026-08 dossier subjects are re-verified claim by claim, citing both SHAs (F10).
  - Each P audit spends at most 30 minutes listing adjacent projects missing from the catalogue (OL-013, F13).
- **Docs-only.**
  - For closed products, cite docs, public changelogs and manifests, and published types only.
  - Never de-obfuscate bundled code. Leaked snapshots are inadmissible, including when a third-party paper relied on one (F15).
  - Where the forge reports `NOASSERTION` or no licence, the audit records the licence boundary.

## 2. Repo pins for every wave-1 audit (question 2)

Clones are created outside the repo by `bash docs/research/A2_artifacts/tools/clone-pins.sh --unit <ID>`. The default root is `~/heniochos-audits`, with one partial clone per repo detached at the pin. The script refuses any root inside the repo.

Rows with status `baseline-2026-08` only fetch the old commit object into the same clone. The pre-existing local clones `~/pi-mono`, `~/openhands-software-agent-sdk` and `~/mini-swe-agent` sit at the 2026-08 baseline SHAs (F10). They are provenance, not audit clones.

| Unit | Pinned repos (`owner/repo@12-hex`, status) | Docs-only or non-code components |
|---|---|---|
| P1 | mastra-ai/mastra@bb9afad45846 (code-audit; licence reported `NOASSERTION`, so the `ee/` boundary is recorded) · VoltAgent/voltagent@72a46c76b450 (code-audit) | Hosted services named in the questions without a public repo (VoltOps): docs-only |
| P2 | deepseek-ai/deepseek-harness@687f282e8625 · cordiverse/cordis@df4431eb4308 (both code-audit) | none |
| P3 | earendil-works/pi@22dc6c26f3c5 (code-audit; requested as badlogic/pi-mono, which redirects) · openclaw/openclaw@0f46faecf63c (code-audit) · baseline earendil-works/pi@588915ec7171 | none. docs.openclaw.ai pages rank as website docs below the pinned code (§8.2 precedence) |
| P4 | anomalyco/opencode@d898c048ae85 (code-audit; requested as sst/opencode) · Kilo-Org/kilocode@5cc65d1212b0 · QwenLM/qwen-code@82bd240ad0d3 · google-gemini/gemini-cli@b041de017114 (all code-audit) · baseline anomalyco/opencode@66fdd51f0d6d | The Antigravity CLI is docs-only unless P4 finds a public repo |
| P5 | pydantic/pydantic-ai@1935d2890277 (code-audit; now hosts Pydantic AI Harness, F2) · langchain-ai/deepagentsjs@3f2460333e24 (code-audit) · microsoft/agent-framework@08851e69d722 (code-audit) · langchain-ai/deepagents@ac8d8e942a46 (screen, Python parity) · pydantic/pydantic-ai-harness@4399efacd475 (moved) | none |
| P6 | openai/openai-agents-js@9687b544c8c8 · openai/codex@c465563aa962 (both code-audit) | **docs-only:** Claude Agent SDK (anthropics/claude-agent-sdk-typescript@b8060fa5ac70; no licence reported; docs, changelog and published types only), Claude Code (anthropics/claude-code@5a2676e1079c; docs and changelog only), Managed Agents (docs) |
| P7 | cloudflare/agents@fc7f59fb00e7 · vercel/ai@bc1a2e9879ce · vercel/workflow@d9bcbf62d39a (all code-audit) | Hosted Cloudflare behaviour absent from the pinned code (for example the Durable Objects storage service) is docs-only; P7 may add a superseding pin for any open runtime repo it needs. The project-think blog is `vendor-claim` |
| P8 | omnigent-ai/omnigent@efabd5cb2894 · helixml/helix@3757f381499f · OpenHands/software-agent-sdk@0996c33916c2 · OpenHands/OpenHands@975441627b2c · openai/symphony@be10a1b79df7 (all code-audit) · baselines OpenHands/OpenHands@2c9ba42b19c7 and OpenHands/software-agent-sdk@0c8f97aab8a2 | OpenHands Canvas is docs-only if it is not in the pinned repos |
| P9 | NousResearch/hermes-agent@7f84237298f1 · letta-ai/letta-code@0c173edfa0ed · aaif-goose/goose@9920efa16d07 (all code-audit; goose requested as block/goose) · baseline aaif-goose/goose@7e431ac6f804 | none |
| P10 | **screen** (README/docs level at pin): crewAIInc/crewAI@a8877f0cdfbc · run-llama/llama_index@619d74664e84 · deepset-ai/haystack@68c782c5085b · google/adk-js@df491a96e70c · google/adk-python@81311b7abd54 · strands-agents/harness-sdk@0a99337e2793 (Strands TS now lives here, F2) · inkeep/agents@54b65a0acee9 · langgenius/dify@e7c2c6fad5ac · botpress/adk@4b914e8eae1c (no licence reported) · botpress/botpress@4dbedde32c59 · onyx-dot-app/onyx@79088479c700 · typesense/typesense@a9d9b6905893. Shared code-audit pins: langchain-ai/langgraph@a24fc97778fc · langchain-ai/langgraphjs@e0d15d6cab4a · microsoft/agent-framework@08851e69d722. Moved: run-llama/LlamaIndexTS, strands-agents/sdk-typescript | Hosted products (Dify cloud, Botpress cloud, Inkeep cloud): docs-only |
| P11 | SteveVitali/coding-agent-harness-study@098da71c8dbd (screen: cite the study here, not `local-only-docs/`) · cline/cline@0870796e9e0c and SWE-agent/mini-swe-agent@04d809ceab9d (code-audit refresh) with baselines @64993e78d562 and @a83fcae82d2a · Aider-AI/aider@5dc9490bb35f and mistralai/mistral-vibe@dd2c04ce717c (screen, spot-checks of paper subjects) | The paper (arXiv 2609.00006v1) is `paper` class; Claude Code is a paper subject but docs-only here (F15) |
| R1 | temporalio/temporal@4fa3ed47e7d0 · temporalio/sdk-typescript@dd05c44628df · restatedev/restate@989a0ee25b1c · restatedev/sdk-typescript@b1080a11984b · dbos-inc/dbos-transact-ts@69e4805fd8c8 · langfuse/langfuse@6343bd819089 (all code-audit), plus the shared pins of langgraph(js), OpenHands SDK, cloudflare/agents, vercel/workflow, pi and codex | Langfuse blog: vendor-claim |
| S1 | anthropics/sandbox-runtime@c40cf14a65d0 · containers/bubblewrap@1fb0aa26d3eb (code-audit), plus the shared codex and kilocode pins | Claude Code sandbox: docs-only. macOS Seatbelt and Windows MXC: OS-vendor documentation (docs-only). Landlock: Linux kernel documentation or source, pinned by kernel version if cited |
| E1 | promptfoo/promptfoo@3d6cdf20755e · UKGovernmentBEIS/inspect_ai@e3310b753cd2 · braintrustdata/autoevals@510ec11d4aed · harbor-framework/harbor@96ff9c6db90c · PrimeIntellect-ai/verifiers@c5fd0582ed76 · huggingface/OpenEnv@c696fe24f754 (requested as meta-pytorch/OpenEnv), plus the shared mastra and pydantic-ai pins | LangSmith: docs-only (closed SaaS per the landscape survey §1) |
| L1 | version-pin (release tags, not HEAD): nodejs/node (latest v26.12.0) · oven-sh/bun (bun-v1.4.3) · denoland/deno (v2.9.7) | none (F14) |

Discovery leads, which are metadata only, are listed in §5 under F13.

## 3. Spike protocol and budget (question 3)

### 3.1 Protocol

This is proposed CONVENTIONS §9; the templates are in `A2_artifacts/`.

- **Layout.** A spike lives in `spikes/<UNIT>-<slug>/` and contains:
  - `README.md` (throwaway banner, owning unit, question, budget, credential *names*);
  - `package.json` (`private`, exact pins, not a workspace member) and its lockfile;
  - a single `run.mjs`;
  - `inputs/`;
  - `out/`, which `.gitignore` already excludes, together with `node_modules/` and `.venv/`.
- **Throwaway guarantee** (five parts):
  1. Nothing outside the tree imports, builds or copies from it. This becomes a CI check once product code exists.
  2. A spike is never a workspace member or a dependency.
  3. Notes cite measurement sheets, never spike code, for results.
  4. Deletion loses nothing a note needs.
  5. No secrets and no proprietary material go in the tree.
  - The coordinator decides at acceptance whether to commit a tree.
- **Measurement sheet.** The template is `spike-sheet-template.md`. It covers every CONVENTIONS §5 field plus claim type, a budget pre-flight, a knob-effect check (inert knobs are reported as such), hygiene checks and resource-log rows.
  - Local timings need N ≥ 5 per condition.
  - Paid cells need N ≥ 3 where the allocation allows. Otherwise they are labelled `single-sample (provisional)` and cannot justify C0 (meta-plan §6.2).
  - `not-scorable` counts as missing data, never as failure.
- **Secrets.**
  - Values live only in the gitignored `.env` and are loaded with `node --env-file=.env`.
  - Never print or log them, and never pass them as command-line arguments.
  - Child processes get an explicit environment allowlist.
  - Raw captures are redacted before they leave `out/`.
  - `secrets-sweep.mjs` (default scope: every tracked or committable file; prints only file names and variable names) must be clean.
  - Registers record `provided: yes/no` only. After a leak, the operator rotates the key; history is not rewritten.
- **Cost logging.**
  - One resource-log row per paid batch: `actual` when the provider reports cost, `estimate` at list price when only usage is reported, and a blank amount with `not-measured` otherwise, never 0.
  - Free or prepaid credit use is logged as `estimate` at list price with the note `free-tier credit; cash 0` and counts against the unit (conservative; see open question 1).
- **Pre-flight.**
  - The coordinator's dispatch check is `budget-status.mjs`, which must exit 0.
  - Each paid leg runs only if `budget-status.mjs --plan <UNIT>=<worst case>` exits 0.
  - Hard caps go in code: `max_tokens`, maximum calls, timeout and a cost meter.
  - Participants use API keys from `.env`, never personal subscription logins.

### 3.2 Allocation (sums to the cap; reserve ≥ $40)

| Bucket | USD | Worst-case sizing at list prices retrieved 2026-10-20 (estimates, F9) |
|---|---|---|
| K4 | 10 | Mid-tier (Sonnet 5.5 / gpt-6-sol at $2 in / $10 out per MTok): a 2k-in/500-out probe costs $0.009, so $10 buys about 1,100 probes. The cheap tier (Haiku 5.5 / gpt-6-luna, $0.10/$0.50) costs about $0.00045 per probe |
| S2 | 15 | E2B default sandbox (2 vCPU, 4 GiB) = 2 × $0.000014 + 4 × $0.0000045 = $0.000046/s ≈ $0.166/h, so $15 ≈ 90 sandbox-hours. A Hobby account includes a one-time $100 usage credit. The Pro plan ($150/month) equals the whole cap and is never implied |
| H1 | 25 | A toy participant run at 300k uncached input plus 20k output tokens on a $2/$10 model costs $0.80, so 30 runs ≈ $24 (N ≥ 3 for two participants over up to five cells) |
| E3 | 40 | 3 tasks × 2 arms × 3 reps = 18 runs at $2.00 worst case each = $36; local Docker (Docker 29.1.3 is present on this host), so no sandbox spend |
| Reserve | 60 | Unallocated; setup spend logged so far ($0.0002 estimate+actual) is charged here; floor $40 |
| **Total** | **150** | S1, L1, R2 and T1 are local-only ($0) |

- **Reserve draws.** The coordinator may approve a draw while the reserve stays at or above $40; `budget-status.mjs` enforces the floor. Typical uses: an independent re-run of a measurement that feeds C0, an overrun, or a later unit's spike. A draw below $40 goes to the operator.
- **No purchases.** No account, plan or purchase is implied. A second remote-sandbox backend for S2 would need a new account, so it is an operator decision under Q-17.

### 3.3 Proposal to the coordinator: keep meta-plan §6.4 unchanged

The abandoned draft proposed moving $5 from S2 and $5 from the reserve into a $10 spot-check pool. I do not adopt it, for three reasons:
- The current allocation already meets every acceptance bound.
- The worst-case sizing in §3.2 shows that each unit allocation is ample.
- A replication pool is better expressed as a reserve-draw purpose, which keeps $60 flexible instead of fragmenting it.

`budget-status.mjs` supports named pools (`--pool`) if the coordinator prefers one.

## 4. Standards pins and landscape delta (question 4)

The full table, with locators, SDK signals, negotiation rules and triggers, is `A2_artifacts/standards-pins.csv`. The dated baseline is `A2_artifacts/standards-baseline.txt` (delta-check at 2026-10-20T20:45:31Z).

| Standard | Pinned revision | Status at pin | Owner units |
|---|---|---|---|
| MCP | `2026-07-28` (tag commit 5f5440bb26a6) | final. Official TS SDK packages do not yet list it as supported (F3) | K3, H2 |
| ACP | v1 `schema-v1.26.0` and v2 `schema-v2.0.0-alpha.9` (both at e2d83349bc9e) | v1 stable; v2 still labelled draft (F4) | H1, H2 |
| A2A | `v1.0.1` (3303592588e3) | final; one spec commit after it is unreleased (F8) | W4, H2 |
| AG-UI | `1.0` (spec/1.0 at 195215c274fe) | frozen 2026-09-17; 1.1 draft open (F5) | U3, U4 |
| OTel GenAI semconv | semantic-conventions-genai@547934afa90a | development; no tags or releases (F6) | T1 |
| Agent Skills | agentskills/agentskills@69ef37e9424c | unversioned living spec (F7) | K5 |
| AGENTS.md | agentsmd/agents.md@d001185d792e | unversioned convention (F7) | K5 |
| Open Agent Spec | `agent-spec-26.3.1` (592a94a46cf5) | release; content not read at A2 | K7 |
| A2UI | a2ui-project/a2ui@e9c2552b6b58 | metadata only | U3 |
| Codex app-server protocol | openai/codex@c465563aa962 | product protocol; version rules read by P6 | P6, H1 |

**Re-check triggers.**
- *Scheduled:* the start of each owner unit (K3, K5, K7, H1, H2, T1, U3, U4, W4); X5 after wave 3; O1 immediately before drafting.
- *Event-driven:*
  - a new tag or RC in a pinned spec repo;
  - a commit to a draft schema (MCP `schema/draft`, AG-UI `spec/draft`);
  - a first non-alpha ACP v2 schema tag;
  - an SDK adding a revision to its supported list;
  - a repo renamed, archived or relicensed;
  - an announced acquisition.

**Delta procedure.**
1. Run `node docs/research/A2_artifacts/tools/delta-check.mjs --standards`. Per pin it reports RENAMED, ARCHIVED, LICENCE, RELEASE and AHEAD n, plus the protocol probes and npm SDK versions.
2. Compare the output with `standards-baseline.txt`.
3. Fetch the changelog of anything that moved.
4. Disposition each delta as `no impact`, `addendum to <note>` or `new finding`.
5. X5 records the full delta. O1 puts the stamp, the delta count and the dispositions in the spec front matter, discharging OBS-002.

**Negotiation rule proposed for the spec (REQ-SCOPE-200).** Every protocol adapter declares:
- a preferred revision;
- the older revisions it accepts;
- how it detects the peer's revision;
- a typed refusal when there is no overlap.

It records the negotiated revision in the run ledger. Draft revisions sit behind explicit negotiation and a feature flag.

## 5. Findings

### F1 — Every wave-1 audit unit now has a re-resolved pin set or an explicit docs-only status

**Claim:** All 97 manifest pins resolve to reachable 40-hex commits. Five requested names redirect to new canonical repos, and P1–P11 plus R1, S1, E1 and L1 each have named pins or docs-only status (§2).
**Status:** VERIFIED
**Evidence class:** official-docs (forge metadata)
**Evidence:**
- `gh api repos/<repo>`, `repos/<repo>/commits/<branch>` and `repos/<repo>/releases/latest` for every row (`A2_artifacts/probe-raw/*.tsv`; the generator `probe-raw/make-manifest.mjs` reproduces `repo-pins.csv` byte for byte).
- Spec tag commits were resolved with `gh api repos/<repo>/git/ref/tags/<tag>`, plus `git/tags/<sha>` for annotated tags.
- Redirects: sst/opencode→anomalyco/opencode, badlogic/pi-mono→earendil-works/pi, block/goose→aaif-goose/goose, meta-pytorch/OpenEnv→huggingface/OpenEnv, google/A2UI→a2ui-project/a2ui.
- The Open Agent Spec tag `agent-spec-26.3.1` resolves to 592a94a46cf5, not the HEAD 656f538e0df6 used in the abandoned draft.

**Retrieved:** 2026-10-20T20:33:05Z–20:36:32Z (probes); 2026-10-20T20:42:20Z (tag-commit dates)
**Counter-evidence:** Code pins are HEADs, not releases, so several repos had already moved by 20:45Z (for example, ag-ui is 6 commits ahead in `standards-baseline.txt`). This is expected and is handled by the re-pin rule.
**Implication for the spec:** None directly. For the program, wave-1 notes cite only manifest SHAs or superseding `sources.csv` pins, which `check-citations.mjs` accepts.
**Outline delta:** EXTENDS meta-plan §6.3 — per-unit pin sets and the clone root are now defined.

### F2 — Two catalogued projects moved and one TS library is deprecated

**Claim:** Pydantic AI Harness development moved into pydantic/pydantic-ai (`src/pydantic_ai_harness`). The Strands TS SDK moved to strands-agents/harness-sdk (`strands-ts/`). run-llama/LlamaIndexTS is archived with a deprecation notice.
**Status:** VERIFIED
**Evidence class:** official-docs (README at the archived repos)
**Evidence:**
- `gh api repos/pydantic/pydantic-ai-harness/readme`: "actively developed and released, now from the Pydantic AI repository … This repository keeps the history up to v0.36.0".
- `gh api repos/strands-agents/sdk-typescript/readme`: "This repository has been archived … moved to the strands-agents/harness-sdk monorepo … under `strands-ts/`".
- `gh api repos/run-llama/LlamaIndexTS/readme`: "Deprecation Notice … no longer maintained".
- All three have `archived: true` in the probe.

**Retrieved:** 2026-10-20T20:35:19Z–20:35:55Z
**Counter-evidence:** none found. The archived READMEs are first-party.
**Implication for the spec:** P5 audits the harness inside pydantic/pydantic-ai; P10 screens strands-agents/harness-sdk and treats LlamaIndex as Python-first.
**Outline delta:**
- CORRECTS landscape §8 Sources (line 344, the pydantic-ai-harness link) and §2.1 (line 100, LlamaIndex "Python (+TS)").
- EXTENDS landscape §2.1 (line 117, Strands): the TS code now lives in the harness-sdk monorepo.

### F3 — MCP 2026-07-28 is final and stateless, but the official TS SDK packages do not yet support it

**Claim:**
- The spec side: 2026-07-28 is a final tag. It removes the initialize handshake, makes `server/discover` mandatory for servers, renumbers `UnsupportedProtocolVersion` to −32022, and deprecates Roots, Sampling and Logging.
- The SDK side: the latest `@modelcontextprotocol/sdk` (1.32.1) and `@modelcontextprotocol/core` (2.3.1) report `LATEST_PROTOCOL_VERSION = 2025-11-25` and omit 2026-07-28 from `SUPPORTED_PROTOCOL_VERSIONS`, although core 2.3.1 already ships 2026-07-28 types.

**Status:** VERIFIED
**Evidence class:** specification; inspected-code (package artifacts)
**Evidence:**
- https://modelcontextprotocol.io/specification/2026-07-28/changelog: Major changes 2–3, Minor change 12, Deprecated item 1.
- `gh api …/git/ref/tags/2026-07-28` → 5f5440bb26a6; releases list: `2026-07-28` final, `2026-07-28-RC` prerelease.
- `npm:@modelcontextprotocol/sdk@1.32.1:package/dist/esm/types.js#L2-L4`.
- `npm:@modelcontextprotocol/core@2.3.1:package/dist/auth-BNDyLTqp.mjs#L4-L12` (constants) and `#L357-L364` (`server/discover`, "protocol revision 2026-07-28").

**Retrieved:** 2026-10-20T20:36:28Z (changelog), 20:36:39Z (tags), 20:36:53Z (npm)
**Counter-evidence:** The SDK repo's default branch (modelcontextprotocol/typescript-sdk@46d9c9921b65, pinned for K3/H2) may already carry support. A2 did not read it; K3 must.
**Implication for the spec:** MCP adapters must implement both paths and choose per peer: the 2026-07-28 stateless path (probe with `server/discover`) and the 2025-11-25 handshake. Do not assume SDK support. New features must not depend on deprecated Roots, Sampling or Logging.
**Outline delta:** EXTENDS landscape §1 (line 45) and OL-053 — the outline names the revision; the SDK gap is new.

### F4 — ACP v2 is still a draft; v1 is the stable surface

**Claim:** The newest v2 schema tag is `schema-v2.0.0-alpha.9`, a GitHub prerelease with no non-alpha v2 tag. The v2 migration guide says "the v2 protocol surface as a whole is still labeled draft" and advises gating v2 behind negotiation and feature flags. v1 is stable at `schema-v1.26.0`, and `@agentclientprotocol/sdk@2.0.0` ships both versions.
**Status:** VERIFIED
**Evidence class:** specification; inspected-code (package artifacts)
**Evidence:**
- https://agentclientprotocol.com/protocol/v2/migration: "Scope: stable v2 and draft surfaces" and "Version negotiation", which says to select the highest supported version at or below the requested one, or reject with −32022 and requested/supported data; one version per connection.
- https://agentclientprotocol.com/protocol/v2/overview (method set).
- Releases, and both tag objects → e2d83349bc9e.
- `npm:@agentclientprotocol/sdk@2.0.0:package/dist/v1/schema/index.js#L33` and `…/dist/v2/schema/index.js#L24`.

**Retrieved:** 2026-10-20T20:37:30Z–20:37:50Z
**Counter-evidence:** The migration guide calls `schema/v2/schema.json` the "stable v2 baseline". That baseline is stable within the draft; the overall label is still draft.
**Implication for the spec:** H1 and H2 keep v1, and add v2 behind explicit negotiation and a feature flag until a non-alpha v2 schema tag ships (REQ-SCOPE-202).
**Outline delta:** CORRECTS landscape front matter (line 9, "ACP v2 and AG-UI 1.0") and §2 L13 row (line 74), which present ACP v2 as current; refines OL-053.

### F5 — AG-UI 1.0 is frozen and exact; 1.1 is an open draft

**Claim:**
- `spec/1.0/schema.json` was created by the commit "freeze the draft as 1.0" (fdbca490dc90, 2026-09-17). The commit "open the 1.1 draft beside the frozen 1.0" (e3c6e3d63f1e, 2026-10-01) followed.
- The schema's `$id` is `https://ag-ui.com/spec/1.0/schema.json`, its event definitions set `unevaluatedProperties: false`, and its description says every member is normative.

**Status:** VERIFIED
**Evidence class:** specification
**Evidence:**
- `ag-ui-protocol/ag-ui@195215c274fe:spec/1.0/schema.json#L1-L10` and `#L180`, read via `gh api …/contents`.
- Path history from `gh api …/commits?path=spec/1.0/schema.json` and `?path=spec/draft`.
- `spec/` contains `1.0, draft, generator, harness, tools`.

**Retrieved:** 2026-10-20T20:37:50Z
**Counter-evidence:** Repo release tags (`release/2026-10-19`) are package releases and could be mistaken for protocol revisions. The version-declaration rule (commit 751904a1022f) was not read.
**Implication for the spec:** U3 and U4 emit and validate AG-UI 1.0 exactly; 1.1 only behind negotiation (REQ-SCOPE-203).
**Outline delta:** CONFIRMS landscape front matter (line 9) on AG-UI 1.0; EXTENDS it with the 1.1 draft.

### F6 — OTel GenAI conventions moved to their own repo and remain development-status

**Claim:** The GenAI conventions now live in open-telemetry/semantic-conventions-genai. That repo has no tags or releases. Its `model/manifest.yaml` declares `stability: development` and `schema_url …/gen-ai-dev/1.42.0-dev`, and it depends on semantic-conventions v1.44.0. The core repo's `docs/gen-ai/README.md` is a "Moved" stub.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:**
- `open-telemetry/semantic-conventions-genai@547934afa90a:model/manifest.yaml#L7-L12`.
- `…:docs/gen-ai/gen-ai-spans.md#L7` ("Status: Development").
- `open-telemetry/semantic-conventions@02e6d3e39b18:docs/gen-ai/README.md` (Moved).
- Tag v1.44.0 → e10a930844c6.
- npm `@opentelemetry/semantic-conventions` latest is 1.43.0.

**Retrieved:** 2026-10-20T20:38:12Z
**Counter-evidence:** none found. Development status is declared at three levels.
**Implication for the spec:** T1 maps the ledger to OTel through a versioned table keyed by `schema_url`, and stamps the schema_url on export. GenAI attribute names never enter the ledger schema (REQ-SCOPE-204).
**Outline delta:** EXTENDS meta-plan §6.1 (OTel GenAI as a pinned standard) — the pin is a commit, not a release.

### F7 — Agent Skills and AGENTS.md are unversioned and must be pinned by commit

**Claim:**
- Agent Skills has no tags or releases. Its spec requires `name` (1–64 characters; lowercase alphanumerics and hyphens; must match the parent directory) and `description` (1–1024 characters). It marks `allowed-tools` as experimental and defines three-tier progressive disclosure.
- AGENTS.md has no tags or releases and no required fields. Per the site, the closest file to the edited file wins and explicit user prompts override everything.

**Status:** VERIFIED
**Evidence class:** specification; official-docs
**Evidence:**
- `agentskills/agentskills@69ef37e9424c:docs/specification.mdx#L25-L32`, `#L58-L65` and `#L216-L224`. The spec file was last changed in 217be548739f (2026-08-04).
- https://agents.md/ (FAQ "What if instructions conflict?"; "stewarded by the Agentic AI Foundation").
- Tags lists for both repos are empty.

**Retrieved:** 2026-10-20T20:38:24Z–20:38:40Z
**Counter-evidence:** none found.
**Implication for the spec:** The K5 loaders validate against a pinned commit. `allowed-tools` is advisory and never an authority grant (REQ-SCOPE-205). AGENTS.md precedence is nearest-file, and the loaded files are recorded (REQ-SCOPE-206).
**Outline delta:** EXTENDS OL-053 — pin-by-commit rule.

### F8 — A2A's latest release is v1.0.1; one specification commit since then is unreleased

**Claim:** v1.0.1 (2026-05-28) is the latest A2A release, at commit 3303592588e3. `specification/` changed afterwards in cfc9d34bc41e (2026-07-21).
**Status:** VERIFIED (metadata); protocol content not read
**Evidence class:** official-docs (forge metadata)
**Evidence:** `gh api repos/a2aproject/A2A/releases`, `git/ref/tags/v1.0.1` and `commits?path=specification`.
**Retrieved:** 2026-10-20T20:38:05Z
**Counter-evidence:** n/a
**Implication for the spec:** W4 and H2 pin v1.0.1 and read the binding and version rules there.
**Outline delta:** CONFIRMS OL-053 (A2A listed).

### F9 — List prices make the §6.4 allocations sufficient, and the only plan on offer equals the whole cap

**Claim:** At list prices retrieved today, each unit allocation covers its worst-case spike sizing (§3.2). E2B's Hobby plan includes a one-time $100 credit with no card required, while its Pro plan costs $150 per month, which is the entire Q-17 cap.
**Status:** VERIFIED (prices); the sizing is an estimate
**Evidence class:** official-docs
**Evidence:**
- https://platform.claude.com/docs/en/about-claude/pricing: Haiku 5.5 $0.10/$0.50; Sonnet 5.5 $2/$10; Opus 5.5 $4/$20 per MTok.
- https://developers.openai.com/api/docs/pricing: gpt-6-luna $0.10/$0.50; gpt-6-sol $2/$10; gpt-5-nano $0.05/$0.40, standard tier.
- https://e2b.dev/pricing: vCPU $0.000014/s; RAM $0.0000045/GiB-s; default 2 vCPU / 4 GiB; Hobby and Pro terms.

**Retrieved:** 2026-10-20T20:38:42Z (E2B), 20:38:50Z (Anthropic), 20:38:56Z (OpenAI)
**Counter-evidence:**
- Agentic participant runs can exceed the assumed token counts.
- The operator's E2B plan tier and remaining credits were not checked; A2 made no API calls.
- Both are handled by the per-leg `--plan` pre-flight and OBS-A2-004.

**Implication for the spec:** None (program). For the program: keep the allocation, never imply the E2B Pro plan, and run the pre-flight check before every paid leg.
**Outline delta:** CONFIRMS OL-021 and meta-plan §6.4.

### F10 — The 2026-08 baseline pins are public, reachable and match the local clones

**Claim:** The study README lists seven baseline SHAs. All seven resolve on GitHub. The local clones `~/pi-mono`, `~/openhands-software-agent-sdk` and `~/mini-swe-agent` are clean checkouts at three of them.
**Status:** VERIFIED
**Evidence class:** prior-program (public repo); official-docs (forge metadata)
**Evidence:**
- `SteveVitali/coding-agent-harness-study@098da71c8dbd:README.md#L91-L97`. The local copy is at 098da71 and clean; `git ls-remote` shows `main` = 098da71.
- `gh api repos/<repo>/commits/<sha>` for each baseline (commit dates in `repo-pins.csv`).
- `git rev-parse HEAD` and `git status --porcelain` in the three local clones.

**Retrieved:** 2026-10-20T20:41:32Z (reachability); 2026-10-20T20:43:40Z (ls-remote); 2026-10-20T20:56:45Z (README lines re-read with `git show`)
**Counter-evidence:** none found.
**Implication for the spec:** None. For the program: refresh deltas cite both SHAs, and the study is cited at its public pin, never through `local-only-docs/`.
**Outline delta:** EXTENDS meta-plan §6.3 ("refresh the 2026-08 dossiers").

### F11 — Prior programs validate the two protocol mechanisms A2 adopts

**Claim:**
- The operator's public 2026-08 study cited only lines actually read, ranked tests above implementation above docs, and re-read at least 3 citations per dossier (36/36 verified).
- The public HarnessHarness repository kept spike trees outside its build, with the measurement sheet as the only durable output.

**Status:** VERIFIED
**Evidence class:** prior-program (public repos)
**Evidence:**
- `SteveVitali/coding-agent-harness-study@098da71c8dbd:METHODOLOGY.md#L23-L28` and `#L35-L38`.
- `SteveVitali/HarnessHarness@7dbf63c030af:spikes/README.md#L3-L12`. The local copy is at 7dbf63c and clean; `git ls-remote` lists the commit; `gh api` reports the repo public.

**Retrieved:** 2026-10-20T20:56:45Z (re-read at the pinned commits with `git show`); 2026-10-20T20:43:40Z (public check)
**Counter-evidence:** Both are single-team process records, not controlled comparisons. They justify mechanisms, not performance.
**Implication for the spec:** None. For the program: §8.2 precedence and verification, and §9.1 sheet-only durability.
**Outline delta:** CONFIRMS OL-055 (eval correctness, live-first, inert knobs → sheet knob-effect check).

### F12 — The protocol's tools work as specified

**Claim:**
- `clone-pins.sh` clones at the pin, fetches baseline objects, is idempotent, and refuses a root inside the repo without creating it.
- `check-citations.mjs` passes good citations and fails bad range, bad SHA, unknown repo and missing path.
- `secrets-sweep.mjs` catches a synthetic key-shaped string and is clean on the repo's committable files with environment values loaded.
- `budget-status.mjs` fails an overdrawn unit and a reserve below the floor.
- `delta-check.mjs` produced the standards baseline.

**Status:** VERIFIED
**Evidence class:** measured-spike (local, $0)
**Evidence:** `A2_artifacts/tools-selftest.txt` (run 2026-10-20T20:50:50Z; the clone root was a `/tmp` directory, deleted afterwards); `A2_artifacts/standards-baseline.txt`.
**Retrieved:** 2026-10-20T20:50:50Z
**Counter-evidence:**
- `check-citations.mjs` checks resolution only, not support.
- The sweep cannot detect a secret in an encoding other than its raw value.
- Both limits are stated in the tool headers.

**Implication for the spec:** None (program tooling). L7 may adopt the citation checker idea for spec-to-code traceability.
**Outline delta:** EXTENDS meta-plan §6.3–§6.4 (mechanized checks).

### F13 — A bounded discovery pass found 10 inspectable projects absent from the catalogue (OL-013)

**Claim:** GitHub searches (TypeScript, updated after 2026-09-01, by stars) surfaced 10 projects named nowhere in the brief, the landscape survey, the meta-plan or units.json. Each is now a manifest `discovery-lead` with a suggested owner: truefoundry/trueforge (P5), earendil-works/gondolin (S2), BitMiracle-AI/Dormice (S2), stablyai/orca (P8), can1357/oh-my-pi (P3), zai-org/ZCode (P4), continuedev/continue (P4), onecli/onecli (S4), FailproofAI/failproofai (T1) and mksglu/context-mode (K2). superradcompany/microsandbox is named in the landscape survey but had no pin owner, so it is the 11th lead row, listed for S2.
**Status:** PARTIALLY VERIFIED (existence, licence and HEAD verified; roles are self-descriptions)
**Evidence class:** vendor-claim (repo descriptions); official-docs (forge metadata)
**Evidence:** `gh search repos "<q>" --language=TypeScript --sort=stars --updated=">2026-09-01"` for "agent harness", "coding agent" and "agent sandbox". Probe rows are in `probe-raw/discovery-probe-recovery.tsv`. Absence was checked by grepping `docs/0_landscape_and_scope.md`, `docs/brief.md`, `docs/1_meta_plan.md` and `units.json`.
**Retrieved:** 2026-10-20T20:35:59Z (search); 20:36:17Z–20:36:32Z (probe)
**Counter-evidence:** Star counts are popularity, not relevance. Several leads may be thin wrappers.
**Implication for the spec:** None until owners audit. P12 decides which leads matter.
**Outline delta:** EXTENDS OL-013 and landscape §2.1.

### F14 — The Node line named in L1's question is not the current release line

**Claim:** L1's question names Node 25. The latest Node releases at the probe were v26.12.0 and v24.22.0 (both 2026-10-14), and this host runs v25.2.1.
**Status:** VERIFIED
**Evidence class:** official-docs (forge releases)
**Evidence:**
- `gh api repos/nodejs/node/releases/latest` → v26.12.0 (probe row).
- `gh api repos/nodejs/node/releases?per_page=8` → v26.12.0 and v24.22.0, both 2026-10-14.
- `node --version` → v25.2.1.
- `plan.mjs brief L1` question text.

**Retrieved:** 2026-10-20T20:34:55Z (probe); 2026-10-20T20:42:20Z–20:43:40Z (release list)
**Counter-evidence:** none found. Whether Node 25 is still maintained was not checked.
**Implication for the spec:** L1 states which Node lines it measures and why; runtime choice belongs to L1 and Q-22.
**Outline delta:** CORRECTS the L1 contract wording (units.json, question 1) — routed to L1, not edited by A2.

### F15 — The eleven-system paper lists Claude Code among its source-code subjects, but Claude Code is docs-only here

**Claim:** The arXiv abstract of 2609.00006v1 (2026-07-15) describes "a source-code anatomy of eleven production coding harnesses (Claude Code, Codex CLI, …)". Under CONVENTIONS §4, Claude Code is closed source and a circulated source snapshot is inadmissible.
**Status:** VERIFIED (abstract text); the paper's source basis is UNVERIFIED
**Evidence class:** paper
**Evidence:** https://arxiv.org/abs/2609.00006, title, abstract and submission history ([v1] Wed, 15 Jul 2026).
**Retrieved:** 2026-10-20T20:39:04Z
**Counter-evidence:** The paper may restrict its Claude Code analysis to public artifacts. A2 did not read the body.
**Implication for the spec:** P11 establishes the paper's Claude Code source basis. Claims about Claude Code internals are reported as the paper's and are not adopted unless publicly sourced (amendment §8.6).
**Outline delta:** EXTENDS meta-plan §6.3 (docs-only rule) for P11.

## 6. Deliverables index

| Deliverable (brief) | Location |
|---|---|
| Protocol section for CONVENTIONS.md (proposed diff) | `docs/research/A2_artifacts/conventions-amendment.diff` adds §8 code audit, §9 spike protocol and allocation, §10 standards pins and delta, plus a change-log line. `git apply --check` passes against the current file, and `patch -p1` on a temp copy reproduces the proposed text exactly. The coordinator applies it and fills the date. |
| Repo pin manifest covering every P audit | `docs/research/A2_artifacts/repo-pins.csv` (97 pin rows; columns `pin_id … notes`), mirrored as proposed `sources.csv` rows SRC-A2-101…197 below. Raw probes and the generator are in `probe-raw/`. |
| Spike budget table and measurement-sheet template | §3.2 above (and amendment §9.5); `spike-sheet-template.md`; `spike-readme-template.md` |
| Standards-version pin table with re-check triggers | `standards-pins.csv` (10 rows); `standards-baseline.txt`; `npm-protocol-constants.txt` |
| Tools | `tools/check-citations.mjs`, `tools/clone-pins.sh`, `tools/secrets-sweep.mjs`, `tools/budget-status.mjs`, `tools/delta-check.mjs`; self-test in `tools-selftest.txt`. The coordinator may promote them to `docs/planning/tools/`; the amendment cites the artifact paths. |

Acceptance check:
- Each wave-1 audit unit has a named pin list or a docs-only status (§2, F1).
- The budget is $150 in total, with a $60 unallocated reserve (floor $40) and no account or plan implied (§3.2).
- Secrets appear in no file. The default-scope sweep with environment values loaded is clean (F12), and this note and its artifacts name credentials only.
- `check-citations.mjs` on this note at 2026-10-20T20:59:02Z: 6 unique `repo@sha:path#L` citations, 0 failures. It ran against temporary partial clones under `/tmp`, deleted afterwards, plus the two clean local prior-program copies; the HarnessHarness pin was supplied with `--allow` and is proposed as SRC-A2-019.

## Open questions

1. **Free-credit accounting under Q-17.** Does consumption of free credits (for example E2B Hobby's one-time $100) count toward the $150 cap? *Proposed §Q row for the operator. Non-blocking: the protocol defaults to counting it at list price, which is conservative.*
2. **Tool and manifest home.** Should the five tools move to `docs/planning/tools/`? Is "A2 manifest frozen; later pins as superseding `sources.csv` rows" acceptable? *Coordinator.*
3. **MCP SDK readiness.** Does modelcontextprotocol/typescript-sdk@46d9c9921b65 (default branch) already implement 2026-07-28? *K3 (with H2); OBS-A2-001.*
4. **ACP v2 default.** When does ACP v2 leave draft, and does H1 ship v2 off by default until then? *H1 and H2; OBS-A2-002.*
5. **Paper source basis.** What source basis did arXiv 2609.00006 use for Claude Code? *P11.*
6. **Node lines for L1.** Which Node release lines should L1 measure, given that Node 25 is named but v26 and v24 are the current releases? *L1.*
7. **E2B plan and credits.** What is the E2B plan tier and the remaining credit before S2's first paid leg? It should be recorded without secrets. *S2 with the coordinator; OBS-A2-004.*
8. **Discovery leads.** Which of the 11 discovery leads are worth auditing? *P12 and the suggested owner units.*

## Spec requirements emitted

- REQ-SCOPE-200 — Every protocol adapter declares a preferred revision, the older revisions it accepts, how it detects the peer's revision and a typed refusal on no overlap, and records the negotiated revision in the run ledger · fixture-verified · C1 · F3, F4, F5
- REQ-SCOPE-201 — The MCP client and server adapters support both the 2026-07-28 stateless revision (with `server/discover`) and the 2025-11-25 handshake, selected per peer; new features do not depend on the deprecated Roots, Sampling or Logging · fixture-verified · C1 · F3
- REQ-SCOPE-202 — The ACP adapters support v1 and offer v2 only behind explicit negotiation and a feature flag until a non-alpha v2 schema is published · fixture-verified · C2 · F4
- REQ-SCOPE-203 — AG-UI event streams validate against the frozen 1.0 schema; 1.1 draft features require explicit negotiation · fixture-verified · C2 · F5
- REQ-SCOPE-204 — The OTel exporter stamps the `schema_url` it maps to and uses a versioned ledger-to-semconv mapping table; development-status GenAI names never enter the ledger schema · fixture-verified · C1 · F6
- REQ-SCOPE-205 — The skills loader validates Agent Skills frontmatter against a pinned spec commit (name and description constraints, directory match) and treats `allowed-tools` as advisory, never as an authority grant · fixture-verified · C1 · F7
- REQ-SCOPE-206 — The instruction loader applies AGENTS.md nearest-file precedence with explicit user instructions overriding, and records which instruction files were loaded in the run ledger · fixture-verified · C1 · F7
- REQ-SCOPE-207 — The canonical spec front matter carries the standards pin table and a dated landscape delta (stamp, count, dispositions) produced immediately before ratification · engineered · program (O1) · F1, F3–F8
- REQ-SCOPE-208 — Any C0 performance commitment cites a measurement sheet meeting N ≥ 5 (local) or N ≥ 3 (paid) per cell; otherwise the claim is tagged provisional and cannot set C0 · engineered · program (O4) · F11, F12
- REQ-SCOPE-209 — Participant adapters for closed-source harnesses depend only on documented, versioned surfaces (CLI flags, SDK types, protocols) and record the documentation or package version they were built against · fixture-verified · C2 · F1, F15

## Proposed register entries

**sources.csv** (document sources read by A2; the repo pins follow as SRC-A2-101…197)

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-A2-001,https://modelcontextprotocol.io/specification/2026-07-28/changelog,MCP 2026-07-28 key changes,Model Context Protocol,2026-10-20T20:36:28Z,spec revision 2026-07-28 (tag commit 5f5440bb26a6),specification,"Changelog read in full; individual spec pages not read"
SRC-A2-002,npm:@modelcontextprotocol/sdk@1.32.1,MCP TypeScript SDK (v1 line) package artifact,Model Context Protocol (npm),2026-10-20T20:36:53Z,@modelcontextprotocol/sdk@1.32.1 shasum 853286b3240b6d8143f5f8e6d58af85c77d475ab,inspected-code,"Constants in dist/esm/types.js only"
SRC-A2-003,npm:@modelcontextprotocol/core@2.3.1,MCP TypeScript core package artifact,Model Context Protocol (npm),2026-10-20T20:36:53Z,@modelcontextprotocol/core@2.3.1 shasum 14e177b68558bb47b584dc1457617a2155c83e73,inspected-code,"Constants and server/discover schema in dist/auth-BNDyLTqp.mjs only"
SRC-A2-004,https://agentclientprotocol.com/protocol/v2/overview,ACP v2 overview,Agent Client Protocol,2026-10-20T20:37:39Z,v2 docs (schema-v2.0.0-alpha.9 era),specification,"Overview only"
SRC-A2-005,https://agentclientprotocol.com/protocol/v2/migration,ACP v1 to v2 migration guide,Agent Client Protocol,2026-10-20T20:37:39Z,v2 docs,specification,"Read through Initialization; later sections truncated in the fetch"
SRC-A2-006,npm:@agentclientprotocol/sdk@2.0.0,ACP TypeScript SDK package artifact,Agent Client Protocol (npm),2026-10-20T20:37:30Z,@agentclientprotocol/sdk@2.0.0 shasum e3e30f0525f0b5c38e0b9f512fb964a5055bd55a,inspected-code,"PROTOCOL_VERSION constants only"
SRC-A2-007,https://github.com/ag-ui-protocol/ag-ui/blob/195215c274fe3940a3e2ea737ee635561e37e6e2/spec/1.0/schema.json,AG-UI 1.0 JSON Schema,AG-UI,2026-10-20T20:37:50Z,ag-ui-protocol/ag-ui@195215c274fe3940a3e2ea737ee635561e37e6e2,specification,"Header and first event definitions read; version-declaration rule not read"
SRC-A2-008,https://github.com/a2aproject/A2A/releases,A2A releases and v1.0.1 tag,A2A Project,2026-10-20T20:38:05Z,a2aproject/A2A@3303592588e388e62e0f69f701af531d2f4e3991 (v1.0.1),official-docs,"Metadata only; protocol content not read"
SRC-A2-009,https://github.com/open-telemetry/semantic-conventions-genai/blob/547934afa90a34298441caf80c43b27255c3a292/model/manifest.yaml,OTel GenAI semconv manifest and spans doc,OpenTelemetry,2026-10-20T20:38:12Z,open-telemetry/semantic-conventions-genai@547934afa90a34298441caf80c43b27255c3a292,specification,"Manifest and status headers only"
SRC-A2-010,https://github.com/open-telemetry/semantic-conventions/blob/02e6d3e39b18ca935a7972e388a39c726bbd3e93/docs/gen-ai/README.md,OTel core semconv GenAI moved notice,OpenTelemetry,2026-10-20T20:38:12Z,open-telemetry/semantic-conventions@02e6d3e39b18ca935a7972e388a39c726bbd3e93 (tag v1.44.0 = e10a930844c6),specification,"Stub page"
SRC-A2-011,https://github.com/agentskills/agentskills/blob/69ef37e9424c0a7ea9dd2293b559e43ec8176379/docs/specification.mdx,Agent Skills specification,Agent Skills,2026-10-20T20:38:24Z,agentskills/agentskills@69ef37e9424c0a7ea9dd2293b559e43ec8176379,specification,"Unversioned; frontmatter, name rules and progressive disclosure read"
SRC-A2-012,https://agents.md/,AGENTS.md site and FAQ,Agentic AI Foundation (LF Projects),2026-10-20T20:38:33Z,site as fetched; repo agentsmd/agents.md@d001185d792eb6402a58e4cbef1c228b309ec25d,official-docs,"Unversioned convention"
SRC-A2-013,https://e2b.dev/pricing,E2B pricing,E2B,2026-10-20T20:38:42Z,page as fetched,official-docs,"List prices; operator plan tier not verified"
SRC-A2-014,https://platform.claude.com/docs/en/about-claude/pricing,Anthropic model pricing,Anthropic,2026-10-20T20:38:50Z,page as fetched,official-docs,"Model table only"
SRC-A2-015,https://developers.openai.com/api/docs/pricing,OpenAI API pricing,OpenAI,2026-10-20T20:38:56Z,page as fetched,official-docs,"Standard tier rows used"
SRC-A2-016,https://arxiv.org/abs/2609.00006,Harness Engineering: a source-code study of eleven systems (abstract page),arXiv,2026-10-20T20:39:04Z,arXiv 2609.00006v1 (2026-07-15),paper,"Abstract only; body not read"
SRC-A2-017,https://github.com/SteveVitali/coding-agent-harness-study/blob/098da71c8dbdcaf43de2b9cf5724307573ec31d5/README.md,2026-08 study README (baseline pin table),Operator prior study (public),2026-10-20T20:56:45Z,SteveVitali/coding-agent-harness-study@098da71c8dbdcaf43de2b9cf5724307573ec31d5,prior-program,"Lines 91-97 used; stale for later releases"
SRC-A2-018,https://github.com/SteveVitali/coding-agent-harness-study/blob/098da71c8dbdcaf43de2b9cf5724307573ec31d5/METHODOLOGY.md,2026-08 study methodology,Operator prior study (public),2026-10-20T20:56:45Z,SteveVitali/coding-agent-harness-study@098da71c8dbdcaf43de2b9cf5724307573ec31d5,prior-program,"Process record; mechanism evidence only"
SRC-A2-019,https://github.com/SteveVitali/HarnessHarness/blob/7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec/spikes/README.md,HarnessHarness throwaway spike trees README,Operator prior program (public),2026-10-20T20:56:45Z,SteveVitali/HarnessHarness@7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,"Process record; mechanism evidence only"
SRC-A2-020,https://github.com/pydantic/pydantic-ai-harness,Archived Pydantic AI Harness README,Pydantic,2026-10-20T20:35:19Z,pydantic/pydantic-ai-harness@4399efacd475 (archived),official-docs,"README only"
SRC-A2-021,https://github.com/strands-agents/sdk-typescript,Archived Strands TS SDK README,Strands Agents,2026-10-20T20:35:19Z,strands-agents/sdk-typescript@00e04880c30c (archived),official-docs,"README only"
SRC-A2-022,https://github.com/run-llama/LlamaIndexTS,Archived LlamaIndexTS README,LlamaIndex,2026-10-20T20:35:55Z,run-llama/LlamaIndexTS@ba24377def1b (archived),official-docs,"README only"
SRC-A2-023,https://github.com/search?type=repositories (gh search repos),Discovery searches: agent harness / coding agent / agent sandbox (TypeScript; updated after 2026-09-01),GitHub,2026-10-20T20:35:59Z,top 12 per query by stars,vendor-claim,"Discovery aid only; stars are not relevance"
SRC-A2-024,https://github.com/nodejs/node/releases,Node.js releases,Node.js,2026-10-20T20:34:55Z,latest v26.12.0; v24.22.0,official-docs,"Release metadata only"
SRC-A2-101,https://github.com/mastra-ai/mastra/tree/bb9afad45846a9c128af08aa01f712619f44359f,mastra-ai/mastra — code-audit pin for P1 E1,mastra-ai,2026-10-20T20:33:05Z,mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f,inspected-code,PIN-001; code-audit; HEAD 2026-10-20T20:27:48Z; latest release at probe @mastra/core@1.78.0; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; licence reported NOASSERTION: the audit records the Apache-2.0 / ee/ boundary
SRC-A2-102,https://github.com/VoltAgent/voltagent/tree/72a46c76b4507e1f98b41d5050a92bd30587eb70,VoltAgent/voltagent — code-audit pin for P1,VoltAgent,2026-10-20T20:33:06Z,VoltAgent/voltagent@72a46c76b4507e1f98b41d5050a92bd30587eb70,inspected-code,PIN-002; code-audit; HEAD 2026-09-28T01:57:26Z; latest release at probe @voltagent/core@2.11.0; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-103,https://github.com/deepseek-ai/deepseek-harness/tree/687f282e8625c6b8d11ff58211a90524be2e4317,deepseek-ai/deepseek-harness — code-audit pin for P2,deepseek-ai,2026-10-20T20:33:08Z,deepseek-ai/deepseek-harness@687f282e8625c6b8d11ff58211a90524be2e4317,inspected-code,PIN-003; code-audit; HEAD 2026-10-17T07:22:43Z; latest release at probe none; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-104,https://github.com/cordiverse/cordis/tree/df4431eb43086bd1f8263a0e8c03e9b7c5233b68,cordiverse/cordis — code-audit pin for P2,cordiverse,2026-10-20T20:33:09Z,cordiverse/cordis@df4431eb43086bd1f8263a0e8c03e9b7c5233b68,inspected-code,PIN-004; code-audit; HEAD 2026-10-16T07:37:19Z; latest release at probe v4.0.0-rc.11; licence reported MIT; A2 resolved the pin only; content not read at A2; latest release is a release candidate
SRC-A2-105,https://github.com/earendil-works/pi/tree/22dc6c26f3c530e11b8cc40443ecdce2b3c84116,earendil-works/pi — code-audit pin for P3 R1,earendil-works,2026-10-20T20:33:11Z,earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116,inspected-code,PIN-005; code-audit; HEAD 2026-10-20T19:47:52Z; latest release at probe v1.3.0; licence reported MIT; A2 resolved the pin only; content not read at A2; requested as badlogic/pi-mono (redirects)
SRC-A2-106,https://github.com/openclaw/openclaw/tree/0f46faecf63c927841e84177f09527f27ced5f51,openclaw/openclaw — code-audit pin for P3,openclaw,2026-10-20T20:33:14Z,openclaw/openclaw@0f46faecf63c927841e84177f09527f27ced5f51,inspected-code,PIN-006; code-audit; HEAD 2026-10-20T20:32:54Z; latest release at probe v2026.10.5; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-107,https://github.com/anomalyco/opencode/tree/d898c048ae8513e333c5dc88fd3351f14be7d8fd,anomalyco/opencode — code-audit pin for P4,anomalyco,2026-10-20T20:33:16Z,anomalyco/opencode@d898c048ae8513e333c5dc88fd3351f14be7d8fd,inspected-code,PIN-007; code-audit; HEAD 2026-10-20T20:27:03Z; latest release at probe v1.19.3; licence reported MIT; A2 resolved the pin only; content not read at A2; requested as sst/opencode (redirects)
SRC-A2-108,https://github.com/Kilo-Org/kilocode/tree/5cc65d1212b00609f9bba7bd25780aa5e64f516d,Kilo-Org/kilocode — code-audit pin for P4 S1,Kilo-Org,2026-10-20T20:33:20Z,Kilo-Org/kilocode@5cc65d1212b00609f9bba7bd25780aa5e64f516d,inspected-code,PIN-008; code-audit; HEAD 2026-10-19T23:38:59Z; latest release at probe v7.8.15; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-109,https://github.com/QwenLM/qwen-code/tree/82bd240ad0d31fd1d3a83dd803625118019ba35d,QwenLM/qwen-code — code-audit pin for P4,QwenLM,2026-10-20T20:33:21Z,QwenLM/qwen-code@82bd240ad0d31fd1d3a83dd803625118019ba35d,inspected-code,PIN-009; code-audit; HEAD 2026-10-20T18:16:16Z; latest release at probe sdk-typescript-v0.1.21; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; latest release tag is per package (sdk-typescript-*)
SRC-A2-110,https://github.com/google-gemini/gemini-cli/tree/b041de0171144b3dc7d31822196bc21761817ad0,google-gemini/gemini-cli — code-audit pin for P4,google-gemini,2026-10-20T20:33:23Z,google-gemini/gemini-cli@b041de0171144b3dc7d31822196bc21761817ad0,inspected-code,PIN-010; code-audit; HEAD 2026-10-20T18:46:00Z; latest release at probe v0.64.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2
SRC-A2-111,https://github.com/pydantic/pydantic-ai/tree/1935d2890277761d3d406c44ba4b2e8da808b23f,pydantic/pydantic-ai — code-audit pin for P5 E1,pydantic,2026-10-20T20:33:25Z,pydantic/pydantic-ai@1935d2890277761d3d406c44ba4b2e8da808b23f,inspected-code,PIN-011; code-audit; HEAD 2026-10-20T19:18:49Z; latest release at probe v2.58.0; licence reported MIT; A2 resolved the pin only; content not read at A2; Pydantic AI Harness now lives here (src/pydantic_ai_harness) per the archived harness repo README; pydantic-evals for E1
SRC-A2-112,https://github.com/pydantic/pydantic-ai-harness/tree/4399efacd4755ff6feccc727d3180a97428e76cf,pydantic/pydantic-ai-harness — moved pin for P5,pydantic,2026-10-20T20:33:27Z,pydantic/pydantic-ai-harness@4399efacd4755ff6feccc727d3180a97428e76cf,official-docs,PIN-012; moved; HEAD 2026-10-02T23:31:33Z; latest release at probe v0.36.0; licence reported MIT; archived; A2 resolved the pin only; content not read at A2; archived; README: development moved into pydantic/pydantic-ai; history kept to v0.36.0
SRC-A2-113,https://github.com/langchain-ai/deepagentsjs/tree/3f2460333e24a1b15857c2e172c6c191cdbcc690,langchain-ai/deepagentsjs — code-audit pin for P5,langchain-ai,2026-10-20T20:33:28Z,langchain-ai/deepagentsjs@3f2460333e24a1b15857c2e172c6c191cdbcc690,inspected-code,PIN-013; code-audit; HEAD 2026-10-19T12:05:30Z; latest release at probe deepagents-acp@0.1.36; licence reported MIT; A2 resolved the pin only; content not read at A2; release tags are per package
SRC-A2-114,https://github.com/langchain-ai/deepagents/tree/ac8d8e942a46bbc8e1f078fcb6b8d6393534abe2,langchain-ai/deepagents — screen pin for P5,langchain-ai,2026-10-20T20:33:30Z,langchain-ai/deepagents@ac8d8e942a46bbc8e1f078fcb6b8d6393534abe2,official-docs,PIN-014; screen; HEAD 2026-10-20T20:03:33Z; latest release at probe deepagents==0.7.29; licence reported MIT; A2 resolved the pin only; content not read at A2; Python sibling of deepagentsjs; parity checks only
SRC-A2-115,https://github.com/microsoft/agent-framework/tree/08851e69d722b0e0961c08eecf8575db995f0172,microsoft/agent-framework — code-audit pin for P5 P10,microsoft,2026-10-20T20:33:32Z,microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172,inspected-code,PIN-015; code-audit; HEAD 2026-10-20T18:14:03Z; latest release at probe python-1.22.0; licence reported MIT; A2 resolved the pin only; content not read at A2; P10 screens MAF Workflows at the same pin
SRC-A2-116,https://github.com/openai/openai-agents-js/tree/9687b544c8c873080e6ff7e7d294c0b353cd9ab6,openai/openai-agents-js — code-audit pin for P6,openai,2026-10-20T20:33:34Z,openai/openai-agents-js@9687b544c8c873080e6ff7e7d294c0b353cd9ab6,inspected-code,PIN-016; code-audit; HEAD 2026-10-16T01:08:09Z; latest release at probe @openai/agents-extensions@0.20.0; licence reported MIT; A2 resolved the pin only; content not read at A2; release tags are per package
SRC-A2-117,https://github.com/openai/codex/tree/c465563aa9626d99420062135b187d299f904f81,openai/codex — code-audit pin for P6 S1 R1 H1,openai,2026-10-20T20:33:36Z,openai/codex@c465563aa9626d99420062135b187d299f904f81,inspected-code,PIN-017; code-audit; HEAD 2026-10-20T20:27:32Z; latest release at probe rust-v0.163.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; app-server protocol and sandbox read at this pin
SRC-A2-118,https://github.com/anthropics/claude-agent-sdk-typescript/tree/b8060fa5ac705b8f69ea32aafd21d32a9851000e,anthropics/claude-agent-sdk-typescript — docs-only pin for P6 H1,anthropics,2026-10-20T20:33:38Z,anthropics/claude-agent-sdk-typescript@b8060fa5ac705b8f69ea32aafd21d32a9851000e,official-docs,"PIN-018; docs-only; HEAD 2026-10-19T21:34:18Z; latest release at probe v0.3.304; licence reported none; A2 resolved the pin only; content not read at A2; no licence reported; product is closed source: cite official docs, CHANGELOG and published type declarations only"
SRC-A2-119,https://github.com/anthropics/claude-code/tree/5a2676e1079cd6222a6afe85bb5fc8fab2aaece3,anthropics/claude-code — docs-only pin for P6 S1 H1,anthropics,2026-10-20T20:33:40Z,anthropics/claude-code@5a2676e1079cd6222a6afe85bb5fc8fab2aaece3,official-docs,PIN-019; docs-only; HEAD 2026-10-20T20:02:42Z; latest release at probe none; licence reported none; A2 resolved the pin only; content not read at A2; closed source; public repo carries docs/changelog/plugins only; no GitHub release
SRC-A2-120,https://github.com/cloudflare/agents/tree/fc7f59fb00e7ae0045086b094b94a22abc760206,cloudflare/agents — code-audit pin for P7 R1,cloudflare,2026-10-20T20:33:41Z,cloudflare/agents@fc7f59fb00e7ae0045086b094b94a22abc760206,inspected-code,PIN-020; code-audit; HEAD 2026-10-20T15:14:33Z; latest release at probe @cloudflare/think@0.21.0; licence reported MIT; A2 resolved the pin only; content not read at A2; release tags are per package
SRC-A2-121,https://github.com/vercel/ai/tree/bc1a2e9879ce966d8cabee7eb491de8145e54636,vercel/ai — code-audit pin for P7,vercel,2026-10-20T20:33:43Z,vercel/ai@bc1a2e9879ce966d8cabee7eb491de8145e54636,inspected-code,PIN-021; code-audit; HEAD 2026-10-20T19:49:38Z; latest release at probe @ai-sdk/tool-bash@1.0.1; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; licence reported NOASSERTION: the audit records the licence; release tags are per package
SRC-A2-122,https://github.com/vercel/workflow/tree/d9bcbf62d39a61eac070ca67111b90c425e04d05,vercel/workflow — code-audit pin for P7 R1,vercel,2026-10-20T20:33:45Z,vercel/workflow@d9bcbf62d39a61eac070ca67111b90c425e04d05,inspected-code,PIN-022; code-audit; HEAD 2026-10-20T20:29:41Z; latest release at probe workflow@5.2.2; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2
SRC-A2-123,https://github.com/omnigent-ai/omnigent/tree/efabd5cb28943e437d1e6fa4c192d6ecd6459ac1,omnigent-ai/omnigent — code-audit pin for P8,omnigent-ai,2026-10-20T20:33:46Z,omnigent-ai/omnigent@efabd5cb28943e437d1e6fa4c192d6ecd6459ac1,inspected-code,PIN-023; code-audit; HEAD 2026-10-20T19:48:30Z; latest release at probe v0.19.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2
SRC-A2-124,https://github.com/helixml/helix/tree/3757f381499f083464fe7c24fd436fe780300e9a,helixml/helix — code-audit pin for P8,helixml,2026-10-20T20:33:48Z,helixml/helix@3757f381499f083464fe7c24fd436fe780300e9a,inspected-code,PIN-024; code-audit; HEAD 2026-10-20T15:26:40Z; latest release at probe 2.12.36; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; licence reported NOASSERTION: the audit records the licence boundary
SRC-A2-125,https://github.com/OpenHands/software-agent-sdk/tree/0996c33916c2a977ea9fe38deee660ff0e1389f2,OpenHands/software-agent-sdk — code-audit pin for P8 R1,OpenHands,2026-10-20T20:33:49Z,OpenHands/software-agent-sdk@0996c33916c2a977ea9fe38deee660ff0e1389f2,inspected-code,PIN-025; code-audit; HEAD 2026-10-20T08:02:32Z; latest release at probe v1.56.0; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-126,https://github.com/OpenHands/OpenHands/tree/975441627b2c8944751a1bd83e743ac4ea58121a,OpenHands/OpenHands — code-audit pin for P8,OpenHands,2026-10-20T20:33:50Z,OpenHands/OpenHands@975441627b2c8944751a1bd83e743ac4ea58121a,inspected-code,PIN-026; code-audit; HEAD 2026-10-20T19:37:27Z; latest release at probe v1.28.1; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-127,https://github.com/openai/symphony/tree/be10a1b79df723d6d7612b5651c8522704dafb2e,openai/symphony — code-audit pin for P8,openai,2026-10-20T20:33:52Z,openai/symphony@be10a1b79df723d6d7612b5651c8522704dafb2e,inspected-code,PIN-027; code-audit; HEAD 2026-09-15T22:12:07Z; latest release at probe v0.0.3; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2
SRC-A2-128,https://github.com/NousResearch/hermes-agent/tree/7f84237298f1ebeaabaff7d115d62bef72108cbb,NousResearch/hermes-agent — code-audit pin for P9,NousResearch,2026-10-20T20:33:55Z,NousResearch/hermes-agent@7f84237298f1ebeaabaff7d115d62bef72108cbb,inspected-code,PIN-028; code-audit; HEAD 2026-10-20T20:29:23Z; latest release at probe v0.22.2; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-129,https://github.com/letta-ai/letta-code/tree/0c173edfa0eda7305c19d344517787066aedaed3,letta-ai/letta-code — code-audit pin for P9,letta-ai,2026-10-20T20:33:56Z,letta-ai/letta-code@0c173edfa0eda7305c19d344517787066aedaed3,inspected-code,PIN-029; code-audit; HEAD 2026-10-20T19:05:15Z; latest release at probe v0.34.18; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2
SRC-A2-130,https://github.com/aaif-goose/goose/tree/9920efa16d078777a4d9715b2f00d8800a4da188,aaif-goose/goose — code-audit pin for P9,aaif-goose,2026-10-20T20:33:58Z,aaif-goose/goose@9920efa16d078777a4d9715b2f00d8800a4da188,inspected-code,PIN-030; code-audit; HEAD 2026-10-20T00:05:22Z; latest release at probe v1.55.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; requested as block/goose (redirects)
SRC-A2-131,https://github.com/langchain-ai/langgraph/tree/a24fc97778fca67cfac4cd3fc63e508ee1d29f59,langchain-ai/langgraph — code-audit pin for R1 P10,langchain-ai,2026-10-20T20:34:03Z,langchain-ai/langgraph@a24fc97778fca67cfac4cd3fc63e508ee1d29f59,inspected-code,PIN-031; code-audit; HEAD 2026-10-20T10:09:26Z; latest release at probe cli==0.4.37; licence reported MIT; A2 resolved the pin only; content not read at A2; R1 audits checkpoints; P10 screens at the same pin
SRC-A2-132,https://github.com/langchain-ai/langgraphjs/tree/e0d15d6cab4a2356cffc3ad2aacbaabf63612c4c,langchain-ai/langgraphjs — code-audit pin for R1 P10,langchain-ai,2026-10-20T20:34:05Z,langchain-ai/langgraphjs@e0d15d6cab4a2356cffc3ad2aacbaabf63612c4c,inspected-code,PIN-032; code-audit; HEAD 2026-10-19T13:53:11Z; latest release at probe @langchain/langgraph-sdk@1.8.11; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-133,https://github.com/crewAIInc/crewAI/tree/a8877f0cdfbca4fc4b95e3ce54aaa69aafca7688,crewAIInc/crewAI — screen pin for P10,crewAIInc,2026-10-20T20:34:06Z,crewAIInc/crewAI@a8877f0cdfbca4fc4b95e3ce54aaa69aafca7688,official-docs,PIN-033; screen; HEAD 2026-10-20T18:27:26Z; latest release at probe 1.15.28; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-134,https://github.com/run-llama/llama_index/tree/619d74664e8404612038bc15a1a40c686037277c,run-llama/llama_index — screen pin for P10,run-llama,2026-10-20T20:34:08Z,run-llama/llama_index@619d74664e8404612038bc15a1a40c686037277c,official-docs,PIN-034; screen; HEAD 2026-10-14T15:29:28Z; latest release at probe v0.14.25; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-135,https://github.com/run-llama/LlamaIndexTS/tree/ba24377def1b056f7eae066247e9ae1230509164,run-llama/LlamaIndexTS — moved pin for P10,run-llama,2026-10-20T20:34:10Z,run-llama/LlamaIndexTS@ba24377def1b056f7eae066247e9ae1230509164,official-docs,PIN-035; moved; HEAD 2026-03-11T20:07:07Z; latest release at probe @llamaindex/deepinfra@0.0.78; licence reported MIT; archived; A2 resolved the pin only; content not read at A2; archived; README carries a deprecation notice
SRC-A2-136,https://github.com/deepset-ai/haystack/tree/68c782c5085b94192bbe4cb249d3a927c6e66e1b,deepset-ai/haystack — screen pin for P10,deepset-ai,2026-10-20T20:34:11Z,deepset-ai/haystack@68c782c5085b94192bbe4cb249d3a927c6e66e1b,official-docs,PIN-036; screen; HEAD 2026-10-20T14:21:50Z; latest release at probe v3.4.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2
SRC-A2-137,https://github.com/google/adk-js/tree/df491a96e70c33061aa7aa715ced4f884efa89bb,google/adk-js — screen pin for P10,google,2026-10-20T20:34:13Z,google/adk-js@df491a96e70c33061aa7aa715ced4f884efa89bb,official-docs,PIN-037; screen; HEAD 2026-10-20T20:17:36Z; latest release at probe integrations-v2.3.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; ADK 2.0 for TS
SRC-A2-138,https://github.com/google/adk-python/tree/81311b7abd542a5073cd1b9313c0babc61a0e0ea,google/adk-python — screen pin for P10,google,2026-10-20T20:34:15Z,google/adk-python@81311b7abd542a5073cd1b9313c0babc61a0e0ea,official-docs,PIN-038; screen; HEAD 2026-10-20T20:20:45Z; latest release at probe v2.12.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2
SRC-A2-139,https://github.com/strands-agents/sdk-typescript/tree/00e04880c30c5ce1f76e40c164d32ce52f7b6dca,strands-agents/sdk-typescript — moved pin for P10,strands-agents,2026-10-20T20:34:17Z,strands-agents/sdk-typescript@00e04880c30c5ce1f76e40c164d32ce52f7b6dca,official-docs,PIN-039; moved; HEAD 2026-06-02T21:23:44Z; latest release at probe v1.3.0; licence reported Apache-2.0; archived; A2 resolved the pin only; content not read at A2; archived; README: the TS SDK moved to strands-agents/harness-sdk (strands-ts/)
SRC-A2-140,https://github.com/strands-agents/harness-sdk/tree/0a99337e2793e84708d1612c33ccacce66a938f5,strands-agents/harness-sdk — screen pin for P10,strands-agents,2026-10-20T20:36:17Z,strands-agents/harness-sdk@0a99337e2793e84708d1612c33ccacce66a938f5,official-docs,PIN-040; screen; HEAD 2026-10-20T20:07:49Z; latest release at probe python/v1.61.1; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; current home of the Strands TS SDK (strands-ts/)
SRC-A2-141,https://github.com/inkeep/agents/tree/54b65a0acee93f15d03ea8357df910cec364ca9b,inkeep/agents — screen pin for P10,inkeep,2026-10-20T20:34:18Z,inkeep/agents@54b65a0acee93f15d03ea8357df910cec364ca9b,official-docs,PIN-041; screen; HEAD 2026-10-20T02:31:37Z; latest release at probe v0.68.4; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; licence reported NOASSERTION
SRC-A2-142,https://github.com/langgenius/dify/tree/e7c2c6fad5ac08364b51578da676a98469edd97f,langgenius/dify — screen pin for P10,langgenius,2026-10-20T20:34:20Z,langgenius/dify@e7c2c6fad5ac08364b51578da676a98469edd97f,official-docs,PIN-042; screen; HEAD 2026-10-20T14:44:34Z; latest release at probe 1.17.1; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; licence reported NOASSERTION
SRC-A2-143,https://github.com/botpress/adk/tree/4b914e8eae1c1926d08013c26407aa799bbabe6d,botpress/adk — screen pin for P10,botpress,2026-10-20T20:34:23Z,botpress/adk@4b914e8eae1c1926d08013c26407aa799bbabe6d,official-docs,PIN-043; screen; HEAD 2026-04-28T23:03:31Z; latest release at probe v2.0.7; licence reported none; A2 resolved the pin only; content not read at A2; no licence reported: README/docs-level screen only
SRC-A2-144,https://github.com/botpress/botpress/tree/4dbedde32c5947f2646a03f80421cfd786b8bcd9,botpress/botpress — screen pin for P10,botpress,2026-10-20T20:34:21Z,botpress/botpress@4dbedde32c5947f2646a03f80421cfd786b8bcd9,official-docs,PIN-044; screen; HEAD 2026-10-19T19:54:16Z; latest release at probe v12.30.9; licence reported MIT; A2 resolved the pin only; content not read at A2; latest GitHub release dates from 2023; P10 checks where the current platform lives
SRC-A2-145,https://github.com/onyx-dot-app/onyx/tree/79088479c7003caf84b684c90856fd125b7c7a1d,onyx-dot-app/onyx — screen pin for P10,onyx-dot-app,2026-10-20T20:34:24Z,onyx-dot-app/onyx@79088479c7003caf84b684c90856fd125b7c7a1d,official-docs,PIN-045; screen; HEAD 2026-10-20T19:21:33Z; latest release at probe v4.9.2; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; licence reported NOASSERTION
SRC-A2-146,https://github.com/typesense/typesense/tree/a9d9b6905893110acd2186d94d07ea98878e55d5,typesense/typesense — screen pin for P10,typesense,2026-10-20T20:34:26Z,typesense/typesense@a9d9b6905893110acd2186d94d07ea98878e55d5,official-docs,PIN-046; screen; HEAD 2026-10-20T12:37:42Z; latest release at probe v30.2; licence reported GPL-3.0; A2 resolved the pin only; content not read at A2; GPL-3.0
SRC-A2-147,https://github.com/SteveVitali/coding-agent-harness-study/tree/098da71c8dbdcaf43de2b9cf5724307573ec31d5,SteveVitali/coding-agent-harness-study — screen pin for P11 P3 P4 P8 P9,SteveVitali,2026-10-20T20:34:31Z,SteveVitali/coding-agent-harness-study@098da71c8dbdcaf43de2b9cf5724307573ec31d5,official-docs,"PIN-047; screen; HEAD 2026-09-09T07:13:38Z; latest release at probe none; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; operator's 2026-08 study (public); tag v1.0-snapshot-2026-08-04; cite its files at this pin, not local-only-docs/"
SRC-A2-148,https://github.com/cline/cline/tree/0870796e9e0c640408bb87d9503514a83f57d470,cline/cline — code-audit pin for P11,cline,2026-10-20T20:34:28Z,cline/cline@0870796e9e0c640408bb87d9503514a83f57d470,inspected-code,PIN-048; code-audit; HEAD 2026-10-20T12:01:16Z; latest release at probe desktop-v0.0.48; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; refresh delta against the 2026-08 baseline
SRC-A2-149,https://github.com/SWE-agent/mini-swe-agent/tree/04d809ceab9df28f9adaed044884180159172930,SWE-agent/mini-swe-agent — code-audit pin for P11,SWE-agent,2026-10-20T20:34:29Z,SWE-agent/mini-swe-agent@04d809ceab9df28f9adaed044884180159172930,inspected-code,PIN-049; code-audit; HEAD 2026-09-03T05:05:59Z; latest release at probe v2.4.6; licence reported MIT; A2 resolved the pin only; content not read at A2; refresh delta against the 2026-08 baseline
SRC-A2-150,https://github.com/Aider-AI/aider/tree/5dc9490bb35f9729ef2c95d00a19ccd30c26339c,Aider-AI/aider — screen pin for P11,Aider-AI,2026-10-20T20:41:47Z,Aider-AI/aider@5dc9490bb35f9729ef2c95d00a19ccd30c26339c,official-docs,PIN-050; screen; HEAD 2026-05-22T14:02:20Z; latest release at probe v0.86.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; paper subject; spot-check only
SRC-A2-151,https://github.com/mistralai/mistral-vibe/tree/dd2c04ce717c417731ab89c333cd0a72541e33ba,mistralai/mistral-vibe — screen pin for P11,mistralai,2026-10-20T20:41:49Z,mistralai/mistral-vibe@dd2c04ce717c417731ab89c333cd0a72541e33ba,official-docs,PIN-051; screen; HEAD 2026-10-20T13:53:12Z; latest release at probe v3.0.1; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; paper subject; spot-check only
SRC-A2-152,https://github.com/temporalio/temporal/tree/4fa3ed47e7d021f43bc68c608eb3ec0bf64f48b9,temporalio/temporal — code-audit pin for R1,temporalio,2026-10-20T20:34:33Z,temporalio/temporal@4fa3ed47e7d021f43bc68c608eb3ec0bf64f48b9,inspected-code,PIN-052; code-audit; HEAD 2026-10-20T16:50:45Z; latest release at probe v1.32.1; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-153,https://github.com/temporalio/sdk-typescript/tree/dd05c44628df69585cca1f055135e6e4bf18b247,temporalio/sdk-typescript — code-audit pin for R1,temporalio,2026-10-20T20:34:34Z,temporalio/sdk-typescript@dd05c44628df69585cca1f055135e6e4bf18b247,inspected-code,PIN-053; code-audit; HEAD 2026-10-20T19:11:01Z; latest release at probe v1.24.0; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-154,https://github.com/restatedev/restate/tree/989a0ee25b1ccb82b608739190c200c751ccb9fc,restatedev/restate — code-audit pin for R1,restatedev,2026-10-20T20:34:36Z,restatedev/restate@989a0ee25b1ccb82b608739190c200c751ccb9fc,inspected-code,PIN-054; code-audit; HEAD 2026-10-20T18:09:50Z; latest release at probe v1.8.0; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; licence reported NOASSERTION
SRC-A2-155,https://github.com/restatedev/sdk-typescript/tree/b1080a11984b35419e0e825a0e82bc17c656a22d,restatedev/sdk-typescript — code-audit pin for R1,restatedev,2026-10-20T20:34:37Z,restatedev/sdk-typescript@b1080a11984b35419e0e825a0e82bc17c656a22d,inspected-code,PIN-055; code-audit; HEAD 2026-10-20T18:30:52Z; latest release at probe v1.17.4; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-156,https://github.com/dbos-inc/dbos-transact-ts/tree/69e4805fd8c8f246e6476e11e49e294056d07498,dbos-inc/dbos-transact-ts — code-audit pin for R1,dbos-inc,2026-10-20T20:34:39Z,dbos-inc/dbos-transact-ts@69e4805fd8c8f246e6476e11e49e294056d07498,inspected-code,PIN-056; code-audit; HEAD 2026-10-20T20:09:34Z; latest release at probe v5.3; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-157,https://github.com/langfuse/langfuse/tree/6343bd819089b5fb34795e8e4bd0f095068d5385,langfuse/langfuse — code-audit pin for R1 T1,langfuse,2026-10-20T20:34:40Z,langfuse/langfuse@6343bd819089b5fb34795e8e4bd0f095068d5385,inspected-code,PIN-057; code-audit; HEAD 2026-10-20T18:26:33Z; latest release at probe v4.66.0; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; licence reported NOASSERTION: the audit records the boundary
SRC-A2-158,https://github.com/anthropics/sandbox-runtime/tree/c40cf14a65d025e3cd27f071f13a73c12b3b1f92,anthropics/sandbox-runtime — code-audit pin for S1,anthropics,2026-10-20T20:34:42Z,anthropics/sandbox-runtime@c40cf14a65d025e3cd27f071f13a73c12b3b1f92,inspected-code,PIN-058; code-audit; HEAD 2026-10-20T00:58:17Z; latest release at probe v0.0.81; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2
SRC-A2-159,https://github.com/containers/bubblewrap/tree/1fb0aa26d3eb66254f7742e704add7f82f41a582,containers/bubblewrap — code-audit pin for S1,containers,2026-10-20T20:34:43Z,containers/bubblewrap@1fb0aa26d3eb66254f7742e704add7f82f41a582,inspected-code,PIN-059; code-audit; HEAD 2026-10-14T12:26:03Z; latest release at probe v0.13.1; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; licence reported NOASSERTION
SRC-A2-160,https://github.com/promptfoo/promptfoo/tree/3d6cdf20755e9058ef8625c5ca31989bfe51e79c,promptfoo/promptfoo — code-audit pin for E1,promptfoo,2026-10-20T20:34:45Z,promptfoo/promptfoo@3d6cdf20755e9058ef8625c5ca31989bfe51e79c,inspected-code,PIN-060; code-audit; HEAD 2026-10-20T15:41:20Z; latest release at probe code-scan-action-0.2.2; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-161,https://github.com/UKGovernmentBEIS/inspect_ai/tree/e3310b753cd270e2d2b84f2be4924575d454da70,UKGovernmentBEIS/inspect_ai — code-audit pin for E1,UKGovernmentBEIS,2026-10-20T20:34:46Z,UKGovernmentBEIS/inspect_ai@e3310b753cd270e2d2b84f2be4924575d454da70,inspected-code,PIN-061; code-audit; HEAD 2026-10-20T19:15:11Z; latest release at probe 0.3.282; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-162,https://github.com/braintrustdata/autoevals/tree/510ec11d4aed9442db9453a62988f6f44d4eccee,braintrustdata/autoevals — code-audit pin for E1,braintrustdata,2026-10-20T20:34:48Z,braintrustdata/autoevals@510ec11d4aed9442db9453a62988f6f44d4eccee,inspected-code,PIN-062; code-audit; HEAD 2026-10-20T19:34:56Z; latest release at probe py-0.4.0; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-163,https://github.com/harbor-framework/harbor/tree/96ff9c6db90cc015f0fc0987d896670c9c5f1fad,harbor-framework/harbor — code-audit pin for E1 E3,harbor-framework,2026-10-20T20:34:49Z,harbor-framework/harbor@96ff9c6db90cc015f0fc0987d896670c9c5f1fad,inspected-code,PIN-063; code-audit; HEAD 2026-10-20T17:39:02Z; latest release at probe v0.24.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2
SRC-A2-164,https://github.com/PrimeIntellect-ai/verifiers/tree/c5fd0582ed7636f5211ea67f8ef8bcaaf80701ba,PrimeIntellect-ai/verifiers — code-audit pin for E1,PrimeIntellect-ai,2026-10-20T20:34:51Z,PrimeIntellect-ai/verifiers@c5fd0582ed7636f5211ea67f8ef8bcaaf80701ba,inspected-code,PIN-064; code-audit; HEAD 2026-10-20T15:17:27Z; latest release at probe v0.4.0; licence reported MIT; A2 resolved the pin only; content not read at A2
SRC-A2-165,https://github.com/huggingface/OpenEnv/tree/c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c,huggingface/OpenEnv — code-audit pin for E1,huggingface,2026-10-20T20:34:53Z,huggingface/OpenEnv@c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c,inspected-code,PIN-065; code-audit; HEAD 2026-10-20T00:56:49Z; latest release at probe v0.9.0; licence reported BSD-3-Clause; A2 resolved the pin only; content not read at A2; requested as meta-pytorch/OpenEnv (redirects)
SRC-A2-166,https://github.com/nodejs/node/tree/678c5551b2614d0a5c6cedce5cd9784c62502184,nodejs/node — version-pin pin for L1,nodejs,2026-10-20T20:34:55Z,nodejs/node@678c5551b2614d0a5c6cedce5cd9784c62502184,official-docs,"PIN-066; version-pin; HEAD 2026-10-20T18:59:14Z; latest release at probe v26.12.0; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; L1 pins release tags, not HEAD (latest release at probe shown)"
SRC-A2-167,https://github.com/oven-sh/bun/tree/4a5e6eb04adc56e1896458a07e5e6dcfdc9f331a,oven-sh/bun — version-pin pin for L1,oven-sh,2026-10-20T20:34:59Z,oven-sh/bun@4a5e6eb04adc56e1896458a07e5e6dcfdc9f331a,official-docs,"PIN-067; version-pin; HEAD 2026-10-20T20:34:54Z; latest release at probe bun-v1.4.3; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; L1 pins release tags, not HEAD"
SRC-A2-168,https://github.com/denoland/deno/tree/5f2241642635008739292d5afca75217de0c469f,denoland/deno — version-pin pin for L1,denoland,2026-10-20T20:35:00Z,denoland/deno@5f2241642635008739292d5afca75217de0c469f,official-docs,"PIN-068; version-pin; HEAD 2026-10-20T19:46:41Z; latest release at probe v2.9.7; licence reported MIT; A2 resolved the pin only; content not read at A2; L1 pins release tags, not HEAD"
SRC-A2-169,https://github.com/modelcontextprotocol/typescript-sdk/tree/46d9c9921b6542e813c1ecc5f9fc964085e8e3bb,modelcontextprotocol/typescript-sdk — screen pin for K3 H2,modelcontextprotocol,2026-10-20T20:35:04Z,modelcontextprotocol/typescript-sdk@46d9c9921b6542e813c1ecc5f9fc964085e8e3bb,official-docs,PIN-069; screen; HEAD 2026-10-20T14:31:27Z; latest release at probe v2.3.1; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; official TS SDK; npm constants read at A2 from tarballs (see standards-pins.csv)
SRC-A2-170,https://github.com/ag-ui-protocol/ag-ui/tree/195215c274fe3940a3e2ea737ee635561e37e6e2,ag-ui-protocol/ag-ui — spec-pin pin for U3 U4,ag-ui-protocol,2026-10-20T20:35:08Z,ag-ui-protocol/ag-ui@195215c274fe3940a3e2ea737ee635561e37e6e2,specification,PIN-070; spec-pin; HEAD 2026-10-20T19:44:04Z; latest release at probe release/2026-10-19; licence reported MIT; A2 resolved the pin only; content not read at A2; spec/1.0 frozen; spec/draft = 1.1
SRC-A2-171,https://github.com/open-telemetry/semantic-conventions-genai/tree/547934afa90a34298441caf80c43b27255c3a292,open-telemetry/semantic-conventions-genai — spec-pin pin for T1,open-telemetry,2026-10-20T20:35:10Z,open-telemetry/semantic-conventions-genai@547934afa90a34298441caf80c43b27255c3a292,specification,PIN-071; spec-pin; HEAD 2026-10-18T02:49:01Z; latest release at probe none; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; no tags or releases; stability development
SRC-A2-172,https://github.com/agentskills/agentskills/tree/69ef37e9424c0a7ea9dd2293b559e43ec8176379,agentskills/agentskills — spec-pin pin for K5,agentskills,2026-10-20T20:35:13Z,agentskills/agentskills@69ef37e9424c0a7ea9dd2293b559e43ec8176379,specification,PIN-072; spec-pin; HEAD 2026-08-09T20:36:04Z; latest release at probe none; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; no tags or releases
SRC-A2-173,https://github.com/agentsmd/agents.md/tree/d001185d792eb6402a58e4cbef1c228b309ec25d,agentsmd/agents.md — spec-pin pin for K5,agentsmd,2026-10-20T20:35:15Z,agentsmd/agents.md@d001185d792eb6402a58e4cbef1c228b309ec25d,specification,PIN-073; spec-pin; HEAD 2026-09-10T18:46:16Z; latest release at probe none; licence reported MIT; A2 resolved the pin only; content not read at A2; no tags or releases
SRC-A2-174,https://github.com/a2ui-project/a2ui/tree/e9c2552b6b58f170b9d31269cee6dac56905e4a0,a2ui-project/a2ui — spec-pin pin for U3,a2ui-project,2026-10-20T20:35:19Z,a2ui-project/a2ui@e9c2552b6b58f170b9d31269cee6dac56905e4a0,specification,PIN-074; spec-pin; HEAD 2026-10-20T19:42:22Z; latest release at probe python/a2ui-adk/v0.1.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; requested as google/A2UI (redirects); metadata only at A2
SRC-A2-175,https://github.com/truefoundry/trueforge/tree/d233f4477daf87a6070a62ba00ad7e3387b796ed,truefoundry/trueforge — discovery-lead pin for P5,truefoundry,2026-10-20T20:36:18Z,truefoundry/trueforge@d233f4477daf87a6070a62ba00ad7e3387b796ed,vendor-claim,PIN-075; discovery-lead; HEAD 2026-10-20T02:48:58Z; latest release at probe @truefoundry/trueforge@0.179.2; licence reported MIT; A2 resolved the pin only; content not read at A2; self-described open-source agent harness runtime
SRC-A2-176,https://github.com/earendil-works/gondolin/tree/0705083ebf7108aa00f5acc0b8ab37c1c145d365,earendil-works/gondolin — discovery-lead pin for S2,earendil-works,2026-10-20T20:36:20Z,earendil-works/gondolin@0705083ebf7108aa00f5acc0b8ab37c1c145d365,vendor-claim,PIN-076; discovery-lead; HEAD 2026-10-04T22:55:25Z; latest release at probe v0.13.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; self-described experimental Linux microVM sandbox with a TS control plane
SRC-A2-177,https://github.com/BitMiracle-AI/Dormice/tree/771dc1cddc1a067d2e068e06dfef48528a4a0467,BitMiracle-AI/Dormice — discovery-lead pin for S2,BitMiracle-AI,2026-10-20T20:36:21Z,BitMiracle-AI/Dormice@771dc1cddc1a067d2e068e06dfef48528a4a0467,vendor-claim,PIN-077; discovery-lead; HEAD 2026-10-11T03:36:27Z; latest release at probe none; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; self-described self-hosted E2B-compatible sandbox
SRC-A2-178,https://github.com/superradcompany/microsandbox/tree/59d14ba8eb92b24203a873b8c58a33e90d83fe18,superradcompany/microsandbox — discovery-lead pin for S2,superradcompany,2026-10-20T20:36:31Z,superradcompany/microsandbox@59d14ba8eb92b24203a873b8c58a33e90d83fe18,vendor-claim,PIN-078; discovery-lead; HEAD 2026-10-19T19:35:27Z; latest release at probe v0.7.8; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; microVM runtime (named in the landscape survey)
SRC-A2-179,https://github.com/stablyai/orca/tree/177acb83f700f8092d28a9101089361afd6cdba9,stablyai/orca — discovery-lead pin for P8,stablyai,2026-10-20T20:36:23Z,stablyai/orca@177acb83f700f8092d28a9101089361afd6cdba9,vendor-claim,PIN-079; discovery-lead; HEAD 2026-10-20T20:23:40Z; latest release at probe v1.4.233; licence reported MIT; A2 resolved the pin only; content not read at A2; self-described fleet workspace for coding agents
SRC-A2-180,https://github.com/can1357/oh-my-pi/tree/d24971e3fc35fbe69f451c6a8a20cfe7f540a66f,can1357/oh-my-pi — discovery-lead pin for P3,can1357,2026-10-20T20:36:24Z,can1357/oh-my-pi@d24971e3fc35fbe69f451c6a8a20cfe7f540a66f,vendor-claim,PIN-080; discovery-lead; HEAD 2026-10-20T20:23:11Z; latest release at probe v18.12.4; licence reported MIT; A2 resolved the pin only; content not read at A2; self-described coding agent (pi-derived per name; unverified)
SRC-A2-181,https://github.com/zai-org/ZCode/tree/3c5b227649371507ddc4eb46ac5133afe6db1cab,zai-org/ZCode — discovery-lead pin for P4,zai-org,2026-10-20T20:36:26Z,zai-org/ZCode@3c5b227649371507ddc4eb46ac5133afe6db1cab,vendor-claim,PIN-081; discovery-lead; HEAD 2026-10-20T06:23:05Z; latest release at probe v3.14.3; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; self-described coding agent harness
SRC-A2-182,https://github.com/onecli/onecli/tree/9319d08be0b1fe35be39bf899b528a8e43f93027,onecli/onecli — discovery-lead pin for S4,onecli,2026-10-20T20:36:27Z,onecli/onecli@9319d08be0b1fe35be39bf899b528a8e43f93027,vendor-claim,PIN-082; discovery-lead; HEAD 2026-10-14T16:43:06Z; latest release at probe v2.14.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; self-described sandboxed agent harness for teams
SRC-A2-183,https://github.com/continuedev/continue/tree/5522c6f44ca0ac3528b37244818fbfa39b5af470,continuedev/continue — discovery-lead pin for P4,continuedev,2026-10-20T20:36:29Z,continuedev/continue@5522c6f44ca0ac3528b37244818fbfa39b5af470,vendor-claim,PIN-083; discovery-lead; HEAD 2026-07-21T04:00:09Z; latest release at probe v2.0.0-vscode; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; open-source coding agent; last push 2026-07
SRC-A2-184,https://github.com/FailproofAI/failproofai/tree/f3849de771309cf7a6fffc723041dd8d28e21dda,FailproofAI/failproofai — discovery-lead pin for T1,FailproofAI,2026-10-20T20:36:30Z,FailproofAI/failproofai@f3849de771309cf7a6fffc723041dd8d28e21dda,vendor-claim,PIN-084; discovery-lead; HEAD 2026-10-20T08:17:49Z; latest release at probe v1.0.11; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; self-described observability and policy enforcement for harnesses
SRC-A2-185,https://github.com/mksglu/context-mode/tree/a1712dbb7af1a579bf3a4c5a98236b4127630b76,mksglu/context-mode — discovery-lead pin for K2,mksglu,2026-10-20T20:36:32Z,mksglu/context-mode@a1712dbb7af1a579bf3a4c5a98236b4127630b76,vendor-claim,PIN-085; discovery-lead; HEAD 2026-10-20T12:06:45Z; latest release at probe v1.0.169; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; self-described context-window optimization for coding agents
SRC-A2-186,https://github.com/modelcontextprotocol/modelcontextprotocol/tree/5f5440bb26a62e2cf3440b92da5a667efa03b267,modelcontextprotocol/modelcontextprotocol — spec-pin pin for K3 H2,modelcontextprotocol,2026-10-20T20:35:02Z,modelcontextprotocol/modelcontextprotocol@5f5440bb26a62e2cf3440b92da5a667efa03b267,specification,PIN-086; spec-pin; HEAD 2026-07-28T16:44:35Z; latest release at probe 2026-07-28; licence reported NOASSERTION; A2 resolved the pin only; content not read at A2; tag 2026-07-28 (final; RC 2026-07-28-RC prerelease 2026-05-29); HEAD at probe recorded in notes; default-branch HEAD at probe 80041ab0a139
SRC-A2-187,https://github.com/agentclientprotocol/agent-client-protocol/tree/e2d83349bc9e28a4059ea3acefa1c91c966f74e2,agentclientprotocol/agent-client-protocol — spec-pin pin for H1 H2,agentclientprotocol,2026-10-20T20:35:05Z,agentclientprotocol/agent-client-protocol@e2d83349bc9e28a4059ea3acefa1c91c966f74e2,specification,PIN-087; spec-pin; HEAD 2026-10-16T10:02:22Z; latest release at probe schema-v1.26.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; tags schema-v1.26.0 and schema-v2.0.0-alpha.9 (prerelease) both point here; default-branch HEAD at probe b4f0b13d76b2
SRC-A2-188,https://github.com/a2aproject/A2A/tree/3303592588e388e62e0f69f701af531d2f4e3991,a2aproject/A2A — spec-pin pin for W4 H2,a2aproject,2026-10-20T20:35:07Z,a2aproject/A2A@3303592588e388e62e0f69f701af531d2f4e3991,specification,PIN-088; spec-pin; HEAD 2026-05-28T11:34:16Z; latest release at probe v1.0.1; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; tag v1.0.1; a later spec commit cfc9d34bc41e (2026-07-21) is unreleased; default-branch HEAD at probe 98279d623163
SRC-A2-189,https://github.com/open-telemetry/semantic-conventions/tree/e10a930844c6951757a43b849d364f7d056ac32b,open-telemetry/semantic-conventions — spec-pin pin for T1,open-telemetry,2026-10-20T20:35:11Z,open-telemetry/semantic-conventions@e10a930844c6951757a43b849d364f7d056ac32b,specification,PIN-089; spec-pin; HEAD 2026-08-04T19:36:15Z; latest release at probe v1.44.0; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; tag v1.44.0 = the dependency declared by semantic-conventions-genai model/manifest.yaml; default-branch HEAD at probe 02e6d3e39b18
SRC-A2-190,https://github.com/oracle/agent-spec/tree/592a94a46cf5d90066bf5aea318a18cb112cc84f,oracle/agent-spec — spec-pin pin for K7,oracle,2026-10-20T20:35:17Z,oracle/agent-spec@592a94a46cf5d90066bf5aea318a18cb112cc84f,specification,PIN-090; spec-pin; HEAD 2026-09-10T16:48:53Z; latest release at probe agent-spec-26.3.1; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; tag agent-spec-26.3.1; content not read at A2; default-branch HEAD at probe 656f538e0df6
SRC-A2-191,https://github.com/anomalyco/opencode/tree/66fdd51f0d6db8e47e876721c855ea155043b74c,anomalyco/opencode — baseline-2026-08 pin for P4,anomalyco,2026-10-20T20:41:32Z,anomalyco/opencode@66fdd51f0d6db8e47e876721c855ea155043b74c,inspected-code,PIN-091; baseline-2026-08; 2026-08 study pin (commit 2026-08-05T01:01:10Z); reachability re-checked; licence reported MIT; A2 resolved the pin only; content not read at A2; 2026-08 study pin (study README L91-L97); refresh deltas cite both SHAs
SRC-A2-192,https://github.com/aaif-goose/goose/tree/7e431ac6f804fdc5a6fb9262fa2ca5b8b0fd6ce6,aaif-goose/goose — baseline-2026-08 pin for P9,aaif-goose,2026-10-20T20:41:32Z,aaif-goose/goose@7e431ac6f804fdc5a6fb9262fa2ca5b8b0fd6ce6,inspected-code,PIN-092; baseline-2026-08; 2026-08 study pin (commit 2026-08-04T22:11:51Z); reachability re-checked; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; 2026-08 study pin (study README L91-L97); refresh deltas cite both SHAs
SRC-A2-193,https://github.com/OpenHands/OpenHands/tree/2c9ba42b19c7d3dc115f15b49acd8c735dcad674,OpenHands/OpenHands — baseline-2026-08 pin for P8,OpenHands,2026-10-20T20:41:32Z,OpenHands/OpenHands@2c9ba42b19c7d3dc115f15b49acd8c735dcad674,inspected-code,PIN-093; baseline-2026-08; 2026-08 study pin (commit 2026-08-04T21:48:10Z); reachability re-checked; licence reported MIT; A2 resolved the pin only; content not read at A2; 2026-08 study pin (study README L91-L97); refresh deltas cite both SHAs
SRC-A2-194,https://github.com/OpenHands/software-agent-sdk/tree/0c8f97aab8a22d438bdea45ae3963e6050a9374c,OpenHands/software-agent-sdk — baseline-2026-08 pin for P8 R1,OpenHands,2026-10-20T20:41:32Z,OpenHands/software-agent-sdk@0c8f97aab8a22d438bdea45ae3963e6050a9374c,inspected-code,PIN-094; baseline-2026-08; 2026-08 study pin (commit 2026-08-04T20:28:56Z); reachability re-checked; licence reported MIT; A2 resolved the pin only; content not read at A2; 2026-08 study pin (study README L91-L97); refresh deltas cite both SHAs
SRC-A2-195,https://github.com/earendil-works/pi/tree/588915ec71714688cee8b7153339e8bdebb3e82e,earendil-works/pi — baseline-2026-08 pin for P3,earendil-works,2026-10-20T20:41:32Z,earendil-works/pi@588915ec71714688cee8b7153339e8bdebb3e82e,inspected-code,PIN-095; baseline-2026-08; 2026-08 study pin (commit 2026-08-04T21:31:23Z); reachability re-checked; licence reported MIT; A2 resolved the pin only; content not read at A2; 2026-08 study pin (study README L91-L97); refresh deltas cite both SHAs
SRC-A2-196,https://github.com/SWE-agent/mini-swe-agent/tree/a83fcae82d2a08f0ee0c688f9d137b3566c097f8,SWE-agent/mini-swe-agent — baseline-2026-08 pin for P11,SWE-agent,2026-10-20T20:41:32Z,SWE-agent/mini-swe-agent@a83fcae82d2a08f0ee0c688f9d137b3566c097f8,inspected-code,PIN-096; baseline-2026-08; 2026-08 study pin (commit 2026-07-23T03:11:33Z); reachability re-checked; licence reported MIT; A2 resolved the pin only; content not read at A2; 2026-08 study pin (study README L91-L97); refresh deltas cite both SHAs
SRC-A2-197,https://github.com/cline/cline/tree/64993e78d5623920e1fb549fb20b6d15ed9b710a,cline/cline — baseline-2026-08 pin for P11,cline,2026-10-20T20:41:32Z,cline/cline@64993e78d5623920e1fb549fb20b6d15ed9b710a,inspected-code,PIN-097; baseline-2026-08; 2026-08 study pin (commit 2026-08-05T00:34:44Z); reachability re-checked; licence reported Apache-2.0; A2 resolved the pin only; content not read at A2; 2026-08 study pin (study README L91-L97); refresh deltas cite both SHAs
```

**findings.csv**

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-A2-001,A2,major,"Landscape presents ACP v2 as current; v2 is still a draft (alpha schema tags; migration guide says draft)",open,"Protocol targets in OL-053 must distinguish stable v1 from draft v2","H1/H2 notes; landscape v0.2 front matter and §2 L13 row (addendum, coordinator)",docs/research/A2_evidence_audit_spike_protocols.md#F4
FND-A2-002,A2,minor,"Landscape cites pydantic/pydantic-ai-harness and Strands TS SDK repos that are archived (code moved) and LlamaIndex TS that is deprecated",open,"P5/P10 must audit the new homes","P5, P10 notes; landscape §8 Sources and §2.1 (addendum, coordinator)",docs/research/A2_evidence_audit_spike_protocols.md#F2
FND-A2-003,A2,major,"Official MCP TS SDK packages (sdk 1.32.1, core 2.3.1) do not list MCP 2026-07-28 as supported",open,"MCP adapter design cannot assume SDK support for the pinned revision","K3, H2 notes",docs/research/A2_evidence_audit_spike_protocols.md#F3
FND-A2-004,A2,minor,"OTel GenAI semantic conventions have no release and are development-status",open,"The ledger-to-OTel mapping must be versioned by schema_url","T1 note",docs/research/A2_evidence_audit_spike_protocols.md#F6
FND-A2-005,A2,minor,"L1 contract names Node 25 while the current Node releases are v26.12.0 and v24.22.0",open,"Runtime measurements should target maintained lines","L1 note (contract wording: coordinator)",docs/research/A2_evidence_audit_spike_protocols.md#F14
FND-A2-006,A2,minor,"arXiv 2609.00006 lists Claude Code (closed source) among its source-code subjects",open,"Claims about Claude Code internals must not be adopted without a public source","P11 note",docs/research/A2_evidence_audit_spike_protocols.md#F15
```

**observation-obligations.csv**

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-A2-001,Does an official MCP TypeScript SDK release list 2026-07-28 in SUPPORTED_PROTOCOL_VERSIONS?,K3 (with H2),At K3 start; re-check at X5 and O1,SDK release and constant citation (npm:<pkg>@<ver>:path#L) or the default branch at a pin,MCP adapter build-vs-SDK choice,docs/design/K3 note,open
OBS-A2-002,Has ACP published a non-alpha v2 schema tag or dropped the draft label?,H1 (with H2),At H1 start; re-check at X5 and O1,delta-check.mjs --standards output plus migration-guide fetch,ACP v2 default-on,docs/design/H1 note,open
OBS-A2-003,Has semantic-conventions-genai cut a release or changed stability?,T1,At T1 start; re-check at X5 and O1,delta-check.mjs --standards output plus manifest citation,Freezing OTel attribute names in exports,docs/design/T1 note,open
OBS-A2-004,What E2B plan tier and remaining credit does the operator account have before S2's first paid leg?,S2 with the coordinator,Before S2's first paid leg,Plan tier and credit balance recorded without secrets (console or API statement),S2 paid legs beyond free credit,docs/research/S2 note and resource-log.csv,open
OBS-A2-005,Do the landscape and standards pins still hold before synthesis? (contribution to OBS-002),X5 then O1,After wave 3 and immediately before O1,delta-check.mjs full run with dispositions,Protocol pins in the spec,docs/research/X5 note; spec front matter,carried
```

**resource-log.csv**

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
A2,elapsed_minutes,26,,actual,Abandoned dispatch 0a74ec65 (2026-10-20T19:49:58Z to 20:16:04Z per dispatch.csv); drafts re-verified or redone by the recovery,2026-10-20T21:00:27Z
A2,elapsed_minutes,31,,actual,Recovery dispatch cd06fda2 (2026-10-20T20:28:30Z to note completion),2026-10-20T21:00:27Z
A2,inference_usd,,USD,not-measured,Agent sessions for A2 (abandoned and recovery); no metered usage available; no paid API calls were made by A2; blank is unknown never zero,2026-10-20T21:00:27Z
```
