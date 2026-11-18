# P11 — Read the eleven-system source study in full and refresh the 2026-08 study

**Stream:** P · **Kind:** research
**Researched:** 2026-10-21
**Author:** P11 worker (wave 1, `synthesize-spec mode=run`), which fetched and converted the paper and was cancelled before writing; fresh-context P11 recovery worker (same mode), which re-read the paper and wrote this note
**Ledger rows covered:** P11
**Allocated REQ range:** REQ-POS-1300 … REQ-POS-1399
**Pins:**
- Paper: arXiv 2609.00006v1, "Harness Engineering: Anatomy, Architecture, and Evolution of Coding Agents — A Source-Code Study of Eleven Systems" (Barbaste, Darrigol, Vu, Wiltberger; 15 Jul 2026; CC BY 4.0). Fetched as `https://arxiv.org/html/2609.00006` (HTTP 200, 1,446,050 bytes) at 2026-10-21T18:24:07Z by the first worker and saved to `docs/planning/work/P11/arxiv-2609.00006-html.html` (sha256 `ba3140e284efa88e96fdeb8fc628ef1daa137a8ada94f0c17393c8b8173fa84f`). The pandoc text conversion `docs/planning/work/P11/arxiv-2609.00006.txt` (3,129 lines; sha256 `e805eb30f9cfc856a28c6150d84fbb6527b55a294ed8540adfe80463774ab667`) is the copy read for this note. Paper locators below are `§<section>` plus `txt L<x>-L<y>` in that file.
- 2026-08 study (public): `SteveVitali/coding-agent-harness-study@098da71c8dbdcaf43de2b9cf5724307573ec31d5` (A2 PIN-047, `screen`; clone `~/heniochos-audits/SteveVitali__coding-agent-harness-study`), cited only at this pin.
- `cline/cline@0870796e9e0c640408bb87d9503514a83f57d470` (A2 PIN-048, `code-audit`; clone `~/heniochos-audits/cline__cline`); refresh baseline `cline/cline@64993e78d5623920e1fb549fb20b6d15ed9b710a` (A2 PIN-097, `baseline-2026-08`, commit object in the same clone).
- `SWE-agent/mini-swe-agent@04d809ceab9df28f9adaed044884180159172930` (A2 PIN-049, `code-audit`; clone `~/heniochos-audits/SWE-agent__mini-swe-agent`); refresh baseline `SWE-agent/mini-swe-agent@a83fcae82d2a08f0ee0c688f9d137b3566c097f8` (A2 PIN-096, `baseline-2026-08`).
- `aaif-goose/goose@9920efa16d078777a4d9715b2f00d8800a4da188` (A2 PIN-030, `code-audit`; clone `~/heniochos-audits/aaif-goose__goose`); refresh baseline `aaif-goose/goose@7e431ac6f804fdc5a6fb9262fa2ca5b8b0fd6ce6` (A2 PIN-092, `baseline-2026-08`).
- `OpenHands/software-agent-sdk@0996c33916c2a977ea9fe38deee660ff0e1389f2` (A2 PIN-025; clone `~/heniochos-audits/OpenHands__software-agent-sdk`); baseline `OpenHands/software-agent-sdk@0c8f97aab8a22d438bdea45ae3963e6050a9374c` (A2 PIN-094).
- `OpenHands/OpenHands@975441627b2c8944751a1bd83e743ac4ea58121a` (A2 PIN-026; clone `~/heniochos-audits/OpenHands__OpenHands`); baseline `OpenHands/OpenHands@2c9ba42b19c7d3dc115f15b49acd8c735dcad674` (A2 PIN-093).
- Screen pins listed for P11 and not used by any finding: `Aider-AI/aider@5dc9490bb35f9729ef2c95d00a19ccd30c26339c` (PIN-050), `mistralai/mistral-vibe@dd2c04ce717c417731ab89c333cd0a72541e33ba` (PIN-051).
- Prior notes cited by reference: `docs/research/P8_meta_harnesses.md` (§4.4, §5.4, F21, F26), `docs/research/A4_prior_program_lessons.md` (§3.1), `docs/design/A3_ontology_seed.md` (part map, F10).

**Confidence overall:** high that the paper was read in full and is represented faithfully; medium for the paper's own inventory counts, which it says decay in weeks and which contain internal inconsistencies (F2); high for the code refreshes read at the pins (static reading only; nothing built or run); low for anything resting only on the paper's reading of Claude Code, a circulated snapshot (Q-27).

## 0. Scope and method

- **Unit.** (1) A full read and structured digest of arXiv 2609.00006: its 13 observations, 29 patterns, 18 recommendations and the minimum-viable-harness scaffold, each mapped to a Heniochos implication, with every recommendation dispositioned adopt / adapt / reject / not-applicable (§2–§5). (2) An assessment of the paper's evidence on five themes: framework aversion, deterministic retrieval, skills versus MCP, ACP's hosting role, and policy moving from prompts to configuration (§6). (3) A delta table between the paper and the 2026-08 study (§7). (4) Code refreshes of the 2026-08 dossiers for cline (§8), mini-swe-agent (§9) and goose in its ACP-broker role (§10), and an OpenHands disposition that takes P8's 27 refresh rows by reference and adds the two items P8 left open (§11). (5) OL-060 verdicts and OL-036 implications (§12), and discovered projects (§13).
- **Paper reading.** The first worker fetched the HTML and converted it with pandoc; its progress log was used only as a map. This worker read the whole converted text itself, from the title block (txt L230) to the end of Appendix A (txt L2958), and skimmed the reference list (txt L2960–L3129). Figures 1–7 are images and were not converted; only their captions and surrounding text were read. Every paper passage cited here was read by this worker. Evidence class `paper`.
- **Closed products (Q-27).** The paper's Claude Code analysis rests on "a circulated source snapshot" (§1, txt L281-L282; §15.6, txt L2512-L2515). Those reports are cited as the paper's findings. Any C0 requirement or ADR that would rest on them is marked as needing public documentation or a Heniochos black-box measurement. No snapshot was read.
- **2026-08 study.** Cited only at its public pin, PIN-047. The local-only copy was not read or cited.
- **Refresh method (CONVENTIONS §8.5).** For each refreshed project, every study claim this note relies on is re-read at the A2 pin and at the 2026-08 baseline, and tagged CONFIRMS, CORRECTS or STALE with both SHAs. Baseline files are read one blob at a time with `git -c gc.auto=0 -C <clone> show <sha>:<path>`; no tree-wide search over a non-HEAD commit, no fetch, pull or checkout, and no working-tree edits. Each project had at least one read-only search pass (the worker's own grep over the working tree at the pin). Each project's section was written to disk before the next started.
- **Minutes.** Wall-clock windows from the WIP heartbeats in `docs/planning/work/P11/progress.md`; reads are distinct file reads or targeted greps.
- **Finding order.** Findings are numbered by topic as they were written: F9 (the scaffold) sits with the recommendations in §5, before F3–F8 in §6.
- **Confidentiality.** No proprietary prior-project material was used.

## 1. Summary

- **The paper was read in full** (F1). It is a careful source-reading study, but it gives no line locators, its Claude Code chapter rests on a leaked snapshot (Q-27, F8), and several of its counts disagree with its own text (F2). Its structural claims are usable; its small-margin counts are not.
- **Digest (§3–§5).** All 13 observations and 29 patterns are mapped to A3 parts: 24 patterns to steal, 1 to integrate, 2 to avoid (template-method extension; harness mimicry), 2 to defer. The 18 recommendations: **adopt 12, adapt 6, reject 0, not-applicable 0**. The adaptations make Heniochos stricter than the paper: an OS sandbox by default, not only for enterprise (R10); typed file tools beside bash (R3); structural plan modes (R9). The ∼90-line scaffold (82 lines) is the right shape but not safe to copy (F9).
- **Five themes (§6).** Framework aversion: strong evidence of absence, argued explanation (F3). Deterministic retrieval: strong absence, unmeasured sufficiency (F4). Skills against MCP: the ranking is a one-system margin, while the SKILL.md and `.agents/skills/` convergence is durable (F5). ACP hosting: real in at least three hosts, and as shipped it gives the host no permission control (F6). Policy moving from prose to configuration: thin, and the paper's flagship example contradicts it (F7).
- **Against the 2026-08 study (§7, F10).** The paper confirms or extends 12 of 17 claims compared and contradicts or corrects three market-wide negatives ("nobody has local and isolated", "approvals converge to bypass", gap (a) market-wide). The study's gaps (b) and (c) narrow but stand.
- **Refreshes at the A2 pins.**
  - **cline** (10 CONFIRMS / 3 CORRECTS / 0 STALE): the landscape claim holds; the SDK auto-approves any unlisted tool and the CLI defaults to auto-approve (F11). Plan mode gained a blacklist guard (F12). The study's "stdio-only MCP" was wrong at its own baseline (F13). ACP mode relays every approval (F14).
  - **mini-swe-agent** (13 / 0 / 0): unchanged where it matters (F15). Its typed exits and fail-closed pricing are worth stealing (F16).
  - **goose as broker** (4 / 1 / 0): by default it hosts Claude Code and Codex in their bypass modes and auto-allows their permission requests (F17). It records tokens only and now offers ACP v1 without checking the reply (F18).
  - **OpenHands** (21 / 6 / 0, by reference to P8): hosted ACP agents do receive Canvas's runtime-services suffix, as first-prompt text (F19). Child spend rolls up to the parent only at child exit, which answers OBS-P8-004 (F20).
- **Verdicts (F21).** cline: host + compete. mini-swe-agent: integrate as the control arm and host as a subprocess. goose and OpenHands: earlier verdicts confirmed.
- **OL-036 (F22).** A hand-rolled harness would adopt `budget`, `authority`, `context`, `sandbox` and `hosting` first.
- **Spec consequences.** REQ-POS-1300 to REQ-POS-1311 (typed exits, pair-preserving compaction, a git-push floor, deny-by-default authority, participant mode maps, conformance kits against a minimal loop, structural read-only modes, delivery of deployment facts, no code vector index in C0, skills discovery under trust, an ACP agent server, per-profile edit contracts).
- **For the operator:** two proposed §Q rows: a landscape addendum qualifying three paper-derived bullets and gap 3's wording, and a ruling on whether Claw Code, a reimplementation derived from the leaked snapshot, may be read.

## 2. The paper: identity, method and how far its evidence reaches

Read window for all paper findings (Q-30 does not apply to a web fetch, so the stamp is the fetch): the copy fetched at 2026-10-21T18:24:07Z, re-read in full by this worker between 2026-10-21T18:50:58Z and 18:53:15Z (heartbeats).

### F1 — The full text of arXiv 2609.00006v1 was read; it is a source-reading study of eleven harnesses plus a meta-harness, with no runtime measurement and no line-level citations

**Claim:** The paper studies Claude Code, Codex CLI, Gemini CLI, Mistral Vibe, OpenHands, Aider, Mini-SWE-Agent, Hermes, Pi, OpenCode and OpenClaw at July-2026 release pins, with Omnigent as a meta-harness contrast point. Eight systems were carried over from an April edition and re-pinned, giving a one-quarter longitudinal sample. Its method is source reading, manifest inspection and import grep. It runs no system, deliberately gives no line numbers, reports benchmark figures only as self-reported, and states that it was drafted and its source analysis done with substantial help from Claude via the Claude Code CLI.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv 2609.00006v1, fetched `https://arxiv.org/html/2609.00006`:
- Title block, licence CC BY 4.0, v1 of 15 Jul 2026 (txt L230-L239); abstract with the 13 observations, 29 patterns, 18 recommendations and the 90-line scaffold (txt L250-L264).
- Corpus and pins: §4.1 Table 3 (txt L523-L537), including "Mini-SWE-Agent … v2.4.5 (Jul. 2026)" and "Claude Code … source snapshot Mar. 2026 (binary 2.1.206, Jul. 2026)".
- Method and threats: §4.2 (txt L561-L565); §15.6: "The analysis rests on source-code reading, not runtime measurement" and "We deliberately avoid line-number citations" (txt L2502-L2507); the Claude Code snapshot is "the weakest link on reproducibility" (txt L2512-L2515); framework absence is "strong but structurally conservative" (txt L2517-L2519); no head-to-head runs (txt L2524-L2525).
- Landscape events "are not source-verified" (txt L461-L462).
- AI-assistance disclosure (txt L2904-L2906).
**Retrieved:** 2026-10-21T18:24:07Z (fetch); re-read 2026-10-21T18:50:58Z–18:53:15Z
**Counter-evidence:** Figures 1–7 are images and were not read (pandoc renders them as `[]`). Their captions and the prose around them were read, and no claim here depends on a figure.
**Implication for the spec:** The paper is admissible `paper` evidence for what the eleven systems contain. Because it gives no line locators, any C0 requirement that leans on one of its per-system claims needs either a Heniochos code read at an A2 pin or, for closed products, public documentation or a black-box measurement (Q-27). Its counts are dated inventory claims.
**Outline delta:** EXTENDS OL-070 (a second, newer external source study now sits beside the 2026-08 study).

### F2 — Several of the paper's counts and cross-references disagree with its own text; its inventory figures should be used as approximate

**Claim:** The paper is internally inconsistent in at least seven places. None changes a headline conclusion, but together they mean its small-margin counts (for example 9/11 against 8/11) should not carry weight on their own.
**Status:** VERIFIED (each inconsistency read on both sides)
**Evidence class:** paper; derivation
**Evidence:** arXiv 2609.00006v1:
1. Mini-SWE-Agent's size is "roughly 100 lines" and "the 100-line floor" (txt L378-L380; Table 4 txt L584), but "Mini-SWE-Agent's 50-line linear loop" in Rec. 1 and takeaway 1 (txt L2537-L2538; txt L2826-L2828).
2. Rec. 1 cites "Observation 5 (loop sophistication does not predict benchmark performance)" (txt L2537), which is Observation 1 (txt L595-L599); Observation 13 cites "Observation 5" for model capability (txt L2813-L2816). The body also cites observations by section number ("Observation 13.2", "Observation 7.1", "Observation 12.5"; for example txt L1375-L1376, txt L2216, txt L2303), and §15.6 attributes the Anthropic mapping to "Observation 13.2" (txt L2521) though it is Observation 10 (txt L2104-L2106).
3. ACP "ships … in six of the eleven systems", the sixth being "Gemini CLI (whose A2A module is a separate protocol for the mesh role)" (txt L2111-L2114). Table 14 gives Gemini CLI only "A2A server (mesh role)" (txt L2137), while the hosting paragraph says OpenHands pins a "gemini --acp" binary (txt L2123-L2124). The six-count is therefore five systems plus an unstated Gemini CLI ACP mode.
4. Codex's `codex_git_commit` flag "now governs commit behavior" (txt L926-L927), but "is retired (unused) by the July snapshot—the directive simply left the prompt" (txt L1039-L1041); §14.5 still says the prompts dropped rules "in favor of feature flags" (txt L2338).
5. Rec. 9 calls Mistral Vibe's hierarchy "4-layer" (txt L2587-L2588); §10.6 lists five steps (txt L1536-L1547).
6. The scaffold is "∼90 lines" (txt L2640), and Listing 3 has 82 numbered lines (txt L2646-L2808).
7. The paper pins Mini-SWE-Agent v2.4.5 (txt L531); the 2026-08 baseline and the A2 manifest record v2.4.6 at `a83fcae82d2a` (A4 F13; PIN-096), so the paper's "v2.4 line" claims were checked at both A2 SHAs (§9).
**Retrieved:** 2026-10-21T18:24:07Z (fetch); re-read 2026-10-21T18:50:58Z–18:53:15Z
**Counter-evidence:** The paper itself warns that "inventory claims (tool counts, feature cells, version pins) decay in weeks, while structural claims … have so far proven durable" (txt L2349-L2351). The inconsistencies fall in inventory claims, which is what that warning predicts.
**Implication for the spec:** Heniochos should cite the paper for structural claims (anatomy, absences, role shapes) and re-derive any count it relies on. No requirement may rest on a margin of one system.
**Outline delta:** none (source-quality finding).

## 3. Digest A: the 13 cross-cutting observations

Strength: **strong** = an exhaustive check across the corpus that the paper re-ran; **moderate** = a corpus-wide reading with counts that are inventory claims; **weak** = an anecdote, n ≤ 2, or the authors' own interpretation. Heniochos parts are the A3 part names (`docs/design/A3_ontology_seed.md` §3.3).

| # | Observation (abridged) | Paper locator | Strength | Heniochos implication (part) | Relation to the 2026-08 study |
|---|---|---|---|---|---|
| 1 | Code size spans three orders of magnitude, loop sophistication does not predict benchmark results, and most mass goes to safety, UX, extensibility and clients | §5, txt L595-L599 | moderate (self-reported, cross-model scores; footnote txt L570-L574) | Keep `kernel` small. Heniochos's differentiation must be measured on axes benchmarks ignore (safety, cost, reproducibility), so `evals` must score more than pass rate | CONFIRMS study §4 "mini-swe as null hypothesis" |
| 2 | Provider-native optimisations are gated on who pays the per-provider code cost, not on tight coupling; coupling buys server-side co-evolution | §7.1, txt L865-L875 | moderate | `model` and `profiles` carry declared per-model quirk metadata (cache dialects, thinking tiers), paid once centrally. Only vendors control the update loop, so hosted vendor harnesses keep their own tuning | EXTENDS study §3 "honest designs declare the leak" |
| 3 | Prompt rhetoric converges, then thins as trust calibrates; no prompt carries policy-level refusal language | §7.3, txt L1071-L1078 | moderate (prompt reading; the commit-rule history rests on two vendors) | `instructions`: behavioural prose is model-conditional and short-lived. Enforceable policy belongs in `authority` as data. Heniochos should not duplicate model alignment in prompts | new |
| 4 | Edit strategy is a key accuracy determinant; model-aware edit polymorphism spreads, with visible cross-harness lineage | §8.4, txt L1219-L1224 | moderate (no accuracy measured) | `tools`: the edit contract is selected by model profile (exact unique-match default; fuzzy cascade opt-in), never line numbers | CONFIRMS study §1 "exact-match-first editing" |
| 5 | Persistent memory replaced compaction as the frontier; four write-governance models; no system uses embeddings as its primary memory | §9.6, txt L1371-L1376 | moderate | `context`/`improve`: memory writes need an explicit governance mode (agent-maintained, human-gated, model-direct-but-bounded) recorded in `ledger`; lexical recall first | new (study had no memory-pipeline axis) |
| 6 | OS sandboxing is code-expensive and a choice, not a consequence of scale | §10.2, txt L1489-L1495 | moderate | `sandbox`: reuse OS binaries and existing runtimes (bubblewrap, Seatbelt, Anthropic's sandbox-runtime) rather than writing namespace plumbing; a host can sandbox a whole participant | CONFIRMS study gap (a) for most systems; CORRECTS it market-wide (Codex, Gemini CLI native) |
| 7 | Coordinator-worker emerges independently wherever multi-agent is in core; implementations optimise cost, isolation, portability, simplicity or containment | §11, txt L1813-L1822 | moderate | `subagents`: child runs isolated by default, in-process placement allowed, budget carved from the parent (P8 F26) | CONFIRMS study §3 "all big four ship real subagents" |
| 8 | Skills overtook MCP (9/11 vs 8/11); deferred loading, conditional activation and a skills supply chain appeared | §12.5, txt L1978-L1982 | weak for the ranking (one-system margin, F2, F5); moderate for the second-order trends | `instructions`/`tools`/`trust`: SKILL.md with deferred bodies and path or requirement gating; third-party skills go through `trust` | CONFIRMS S-16 (portable layer) |
| 9 | Twin absences: no agentic framework in any runtime, and no vector retrieval over code | §13.2, txt L2096-L2102 | strong for "no import found"; weak for the stated reasons (F3, F4) | Parts are libraries with injected seams, never a loop-owning framework (A3 F10); no code vector index in C0 | CONFIRMS study frontier "ripgrep search commoditized" |
| 10 | Anthropic's effective-agents series lines up with the four provider-native architectures; causality open | §13.2, txt L2104-L2106 | weak (the authors call it suggestive, txt L2521-L2522) | none beyond treating vendor guidance as a hypothesis | n/a |
| 11 | ACP now has three roles: editor ↔ agent, hosting rival harnesses as backends, and (via A2A) a cross-vendor mesh; sub-agents stay in-process | §13.3, txt L2152-L2158 | moderate for existence (P8 verified OpenHands at pins); weak for the six-count (F2) | `expose` ships an ACP agent server; `hosting` is an ACP client that routes `request_permission` to `authority` (P8 F21); `subagents` stay in-process; A2A deferred | EXTENDS study "goose and OpenHands drive others" |
| 12 | The harness completed a platform turn: SDKs, marketplaces, importers, governance layers, agent-as-model endpoints, a meta-harness; the competitive unit is the ecosystem surface | §14.5, txt L2353-L2358 | moderate (named artifacts) for the inventory; interpretive for "completed" | Heniochos competes with platforms, not loops: importers and readers for incumbents' on-disk formats, an ACP surface and a library adoption story are table stakes; scope risk for T10 | EXTENDS study Q4 and S-12 |
| 13 | The ∼90-line scaffold implements 10 of 18 recommendations; the authors conjecture it would match Mini-SWE-Agent's numbers | §16.10, txt L2813-L2816 | weak (unmeasured conjecture; scaffold defects in F9) | `reference-agent`: a tiny composition is the right first artefact, but it needs typed exits, priced-or-unknown cost and protocol-correct compaction | new |

## 4. Digest B: the 29 design patterns

Tables 11 (17 April patterns) and 12 (12 new) of §13.1 (txt L1988-L2026). "Stance" is steal / integrate / avoid / defer for Heniochos. Claims about Claude Code rest on the paper's reading of a circulated snapshot (Q-27).

| # | Pattern | Paper: used by (locator) | Heniochos part · stance and reason |
|---|---|---|---|
| 1 | Event Sourcing | OpenHands, Pi, OpenCode (txt L1993) | `ledger` · steal: parent-linked events and fork-from-event (P8 F25 verified OpenHands at pins) |
| 2 | Policy-as-Code | Codex Starlark with inline validated examples, Claude Code hooks, Gemini TOML, Hermes, OpenCode, Pi (txt L1994) | `authority` · steal: rules as data, with executable match/not-match examples checked at load (Codex example, txt L1435-L1461) |
| 3 | Recursive Composition | Claude Code, Codex, OpenHands, OpenClaw; gated in Hermes and OpenCode (txt L1995) | `subagents` · steal, with explicit depth and carved budgets (P8 F26 shows copied caps) |
| 4 | Polymorphic Edits | Aider, OpenCode (txt L1996) | `tools` + `profiles` · steal |
| 5 | Deferred Loading | Claude Code, Codex BM25, Hermes BM25 bridge tools, 8 skills implementations (txt L1997) | `tools`/`instructions` · steal; the switch-over threshold is a profile parameter Heniochos measures itself |
| 6 | Template Method | Aider, OpenHands (txt L1998) | avoid: inheritance-based extension conflicts with injected seams (A3 F10) |
| 7 | Protocol Interfaces | Mini-SWE-Agent, Pi's per-tool Operations seam (txt L1999) | `contracts` · steal: structural interfaces; Pi's Operations seam is the shape of an `ExecHandle` that lets a sandbox backend relocate execution without touching tools |
| 8 | LLM Summarization | 9 systems (txt L2000) | `context` · steal (threshold, verbatim tail, incremental merge) |
| 9 | Stuck Detection | OpenHands, Gemini CLI, Hermes, OpenCode, Mini-SWE-Agent (txt L2001) | `budget`/`kernel` · steal the cheap caps (step, cost, wall clock, consecutive format errors) as typed exits; detectors beyond that are optional |
| 10 | Reflection Loop | Aider; cousins Gemini CLI, OpenCode (txt L2002) | `verify` · steal: lint and test results fed back as verifier output |
| 11 | Prompt Caching | Claude Code, Codex, OpenHands, Hermes, Pi, OpenCode (txt L2003) | `context` + `model` · steal static/dynamic tiers and stable prefixes |
| 12 | Context Forking | Claude Code, Codex, Hermes (txt L2004) | `subagents` · steal fork modes (full, last N turns, fresh) with cache-sharing prefixes |
| 13 | Middleware Pipeline | Mistral Vibe (txt L2005) | `kernel` · steal: turn policies (budget, compaction, read-only) as composable pre-turn hooks |
| 14 | JIT Repo Context | 8 systems (txt L2006) | `instructions` · steal, with trust gating and provenance (Pi loads context files regardless of trust, txt L1401-L1402) |
| 15 | Skills (capability bundles) | 9 systems (txt L2007) | `instructions` · integrate the agentskills.io format |
| 16 | Conditional Activation | Claude Code paths, OpenHands PathTrigger, OpenClaw requires (txt L2008) | `instructions` · steal |
| 17 | Turn-Level Checkpoint | Mistral Vibe, OpenCode, Hermes, Pi (txt L2009) | `effects`/`sandbox` · steal: snapshot before side effects, with restore recorded in `ledger` |
| 18 | Agent-Maintained Memory | Codex; human-gated variant in Gemini CLI (txt L2014) | `improve`/`context` · defer: needs a governance mode and ledgered writes first |
| 19 | Outer Verification Loop | OpenHands /goal judge and critics, Hermes verify-on-stop (txt L2015) | `verify` · steal the stop-guard (no "done" after code mutation without fresh verification evidence); an LLM judge is a scorer, not a gate |
| 20 | Self-Improving Skill Loop | Hermes; partial Gemini CLI (txt L2016) | `improve` · defer, behind `trust` quarantine and human review |
| 21 | Lineage Compaction | Hermes (txt L2017) | `ledger`/`context` · steal: compaction opens a new segment linked to its parent; history is never destroyed |
| 22 | Session-Tree Version Control | Pi; OpenHands (txt L2018) | `ledger` · steal |
| 23 | Minimal-Core / Extension-Host | Pi (txt L2019) | `compose` · steal the shape; avoid its deliberate absence of a safety floor |
| 24 | Client/Server Harness | OpenCode; OpenHands agent-server (txt L2020) | `server` · steal: every UI is a client of one API |
| 25 | Model-Family Prompt Matrix | Codex, OpenCode, Hermes (txt L2021) | `profiles` · steal, declared as data rather than substring forks in core |
| 26 | Cache-Dialect Fanout | OpenCode (txt L2022) | `model` · steal inside provider adapters |
| 27 | Syntax-Aware Command Permissioning | OpenCode; Mistral Vibe, Hermes (txt L2023) | `authority` · steal parse-then-scope grants; note OpenCode's arity table is "explicitly LLM-generated" (txt L1579-L1580), so the table itself needs tests |
| 28 | Untrusted-Content Delimiting | Hermes, OpenHands (txt L2024) | `ifc`/`context` · steal as defence in depth, never as the boundary |
| 29 | Harness Mimicry | Pi presents Claude Code's identity on subscription OAuth (txt L2025; txt L853-L855) | avoid: impersonating a first-party client to ride a subscription is a terms and credential-provenance risk; CONVENTIONS §9.4 already bars subscription logins for participants |

Count: steal 24 (rows 1–5, 7–14, 16, 17, 19, 21–28; row 23 with the caveat stated), integrate 1 (row 15), avoid 2 (rows 6 and 29), defer 2 (rows 18 and 20).

## 5. Digest C: the 18 recommendations, dispositioned

### 5.1 Disposition table

| # | Recommendation (abridged) | Paper locator | Disposition | Heniochos reasoning (part) |
|---|---|---|---|---|
| R1 | Start with a linear while loop; move to a middleware pipeline once three or more orthogonal turn policies exist | §16.1, txt L2537-L2540 | **adapt** | Heniochos already has at least three turn policies on day one (budget, authority, compaction), so `kernel` starts as a policy pipeline. Each policy is its own standalone part, not a kernel branch |
| R2 | A model vendor couples tightly with a generic fallback; otherwise budget for a per-model metadata layer | §16.2, txt L2544-L2547 | **adopt** (multi-provider branch; the vendor branch does not apply) | `profiles` holds declared per-model metadata (cache dialect, thinking format, edit contract) |
| R3 | Begin with bash only; add tools only on observed failure | §16.3, txt L2551-L2553 | **adapt** | Keep the reference toolset small, but give file reads and writes typed tools from the start: `authority` cannot tell a read from a write inside an approved shell command (study §3 "midpoint safety"), and bash runs only inside `sandbox` |
| R4 | Above about 15 tools, adopt deferred tool loading | §16.3, txt L2555-L2557 | **adopt** | `tools`; the threshold is a profile parameter to measure. The "∼40%" prompt reduction is a Claude Code snapshot claim (Q-27) and is not load-bearing |
| R5 | Match the edit contract to the model tier: exact for frontier, fuzzy cascade for weaker; never line numbers | §16.4, txt L2561-L2565 | **adopt** | `tools` + `profiles` |
| R6 | Auto-discover hierarchical Markdown context files at project, user and extension scope, read neighbours' filenames, surface nested files just in time, let the model persist facts | §16.5, txt L2569-L2573 | **adapt** | `instructions` adopts discovery and JIT surfacing, but foreign conventions (CLAUDE.md, .cursorrules) load only through a trust check, each loaded file is recorded with provenance, and memory writes follow an explicit governance mode (Observation 5) |
| R7 | Threshold compaction at a fixed buffer, verbatim tail, incremental merge, and the same routine on overflow | §16.5, txt L2575-L2579 | **adopt** | `context`; compaction is also a ledger event (OpenHands condensation events, txt L1286-L1290) |
| R8 | Do not build RAG over code; use ripgrep, glob, tree-sitter | §16.5, txt L2581-L2583 | **adopt** | No vector index in C0 for code; `context` keeps a provider seam so a retrieval part can be added once R16's test passes |
| R9 | Developer tool: three approval modes (PLAN / DEFAULT / YOLO) with permission-scope patterns | §16.6, txt L2587-L2588 | **adapt** | Modes are presets over one `authority` decision point. Plan mode must remove tools, not just instruct the model (cline keeps shell in plan mode, §8) |
| R10 | Enterprise, shared or automated: OS sandbox, policy-as-code, per-agent audit trails | §16.6, txt L2590-L2593 | **adapt** | Heniochos makes the OS sandbox the default for every tier, not only enterprise (landscape §3.2 gap 1; OL-040); audit is the `ledger` |
| R11 | Safety rules as data or policy files; a floor beneath YOLO, frozen at import | §16.6, txt L2595-L2598 | **adopt** | `authority`: a non-overridable floor that no runtime input can lower |
| R12 | Stay single-agent until a concrete breadth-first exploration phase justifies more | §16.7, txt L2602-L2604 | **adapt** | `reference-agent` is single-agent by default; `subagents` exists as a part because platforms (Coordination plane) need it, with carved budgets |
| R13 | Ship an ACP server; keep sub-agents in-process; A2A unproven | §16.7, txt L2606-L2610 | **adopt** | `expose` (ACP agent server), `hosting` (ACP client that routes `request_permission` to `authority`, P8 F21), `subagents` in-process by default; A2A deferred |
| R14 | Skills for capability templates, MCP for external integrations; treat third-party skills as packages | §16.8, txt L2614-L2617 | **adopt** | `instructions` (skills), `tools` (MCP client), `trust` (tiers, scanning, quarantine) |
| R15 | Do not use LangChain-class frameworks for the runtime; use raw SDKs or harness SDKs | §16.9, txt L2621-L2624 | **adopt** | Constraint on Heniochos's own runtime, and a design rule: Heniochos parts must not themselves become a loop-owning framework (A3 F10) |
| R16 | No vector retrieval for code; prove it over ripgrep and tree-sitter on held-out tasks first | §16.9, txt L2626-L2628 | **adopt** | `evals`/`experiments` own that test if a retrieval part is ever proposed |
| R17 | Do not wrap every SaaS API one-to-one as a tool | §16.9, txt L2630-L2631 | **adopt** | Guidance for `tools` catalogues and `reference-agent` |
| R18 | Do not over-engineer stuck detection, but ship the cheap caps | §16.9, txt L2633-L2636 | **adopt** | `budget`: step, cost, wall-clock and consecutive-format-error caps, each a typed exit (mini-swe-agent's caps verified at the pin, §9) |

Tally: **adopt 12** (R2, R4, R5, R7, R8, R11, R13–R18), **adapt 6** (R1, R3, R6, R9, R10, R12), **reject 0**, **not-applicable 0**.

### F9 — The minimum-viable-harness scaffold is a useful shape but not safe to copy: its limit stop raises the wrong exception, compaction can orphan tool results, unpriced calls cost zero and tools have no parameter schemas

**Claim:** Listing 3 implements a linear loop with limit checks, threshold compaction, four tools and root-to-leaf `AGENTS.md` discovery. Read as code, it has six defects that matter for any Heniochos reference agent: (1) `_check_limits` is an `async def` that raises `StopIteration`, which Python replaces with `RuntimeError` inside a coroutine, and `run()` catches nothing, so a budget stop surfaces as an untyped crash; (2) compaction keeps the last 30% of messages by count, so the kept tail can begin with a `tool` message whose assistant tool call was summarised away, and the summarisation call is sent the full over-threshold history with no overflow path; (3) `cost += resp.get("cost", 0.0)` treats an unpriced response as free, so the cost cap silently never fires for unpriced models; (4) tool schemas carry only a name and a docstring-or-name description, with no parameter schema; (5) its "middleware pipeline" is two hard-wired calls, not a composable list; (6) bash runs on the host with `shell=True` (the paper omits the sandbox deliberately). The paper also calls it ∼90 lines; it has 82 (F2).
**Status:** VERIFIED (code as printed; derivation, not executed)
**Evidence class:** paper; derivation; official-docs (PEP 492)
**Evidence:**
- Listing 3, arXiv 2609.00006v1: limits as `async def _check_limits` raising `StopIteration` (txt L2754-L2756); compaction keeping `max(4, int(len(self.messages) * 0.30))` messages after a summary call over all messages (txt L2758-L2774); the loop with `self.cost += resp.get("cost", 0.0)` and `tool_schemas = [{"name": n, "description": f.__doc__ or n} …]` (txt L2788-L2796); serial tool execution (txt L2802-L2808); `subprocess.run(cmd, shell=True, …, timeout=120)` (txt L2670-L2674); limit and compaction called inline (txt L2792); omissions stated (txt L2810-L2811).
- `https://peps.python.org/pep-0492/`: "`StopIteration` exceptions are not propagated out of coroutines, and are replaced with a `RuntimeError`."
- Derivation for (2): provider tool-calling APIs pair each tool result with the assistant message that issued the call; slicing by message count does not respect that pairing, and nothing in the listing re-aligns it.
**Retrieved:** paper 2026-10-21T18:24:07Z (fetch), re-read 2026-10-21T18:53:15Z; PEP 492 2026-10-21T18:56:34Z
**Counter-evidence:** The authors present it as "a scaffold to be copied and specialized", not a library (txt L2640-L2642), so defects in a sketch are expected. Point (3) is the same failure P8 found in OpenHands's ACP cost estimator (P8 F22), which shows it occurs in production code too.
**Implication for the spec:** If Heniochos ships a minimal `reference-agent`, it must have typed terminal reasons for every limit, cost recorded as reported / estimated / unavailable (never a silent zero), compaction that keeps tool calls and their results together and has an overflow path, and tool schemas with parameter definitions (REQ-POS-1300, REQ-POS-1301; cost provenance is P8 REQ-POS-1003).
**Outline delta:** EXTENDS OL-036 (the smallest adoptable harness is a composition of parts, and its defects show which part contracts matter).

## 6. Strength of the paper's evidence on five themes

All findings in this section are `paper` evidence read in the copy fetched at 2026-10-21T18:24:07Z and re-read 2026-10-21T18:50:58Z–18:53:15Z.

### F3 — Framework aversion: the absence of agent frameworks in runtimes is strongly evidenced; the paper's explanation for it is argument, not measurement

**Claim:** Across roughly 4M lines in twelve trees, checked twice three months apart through dependency manifests and import grep, no production agent code path imports LangChain, LangGraph, LlamaIndex, AutoGen, CrewAI, Pydantic AI, Genkit, Haystack agents, Semantic Kernel, Google ADK, Smolagents, Swarm or Agno. Every loop is hand-rolled; registries are built on Pydantic, Zod, TypeBox, Effect Schema or Rust enums. The boundary cases are an opt-in llama-index doc-RAG extra in Aider and OpenCode's use of Vercel's AI SDK as a provider-abstraction layer. The paper resolves the absence historically: harnesses became the framework layer, and the meta-harness imports `claude-agent-sdk` and `openai-agents`.
**Status:** VERIFIED (as the paper's finding)
**Evidence class:** paper
**Evidence:** §13.2 method and repetition (txt L2030-L2033); the framework list and result (txt L2037-L2043); hand-rolled loops and registries (txt L2045-L2047); Observation 9 (txt L2096-L2102); §14.2 merger and Omnigent's dependencies (txt L2259-L2264); the authors' limits: "we did not trace internal forks, plugins loaded via dynamic importlib/require, or transpiled distributions" (txt L2517-L2519). The explanation cites Anthropic's advice (txt L2077-L2082) and is not measured.
**Retrieved:** 2026-10-21T18:24:07Z (fetch); re-read 2026-10-21T18:50:58Z–18:53:15Z
**Counter-evidence:** Framework vendors now ship harnesses built on their frameworks: Deep Agents on LangGraph, Pydantic AI Harness, Strands harness-sdk (Table 15, txt L2248-L2256). Frameworks are therefore used to build harnesses, just not by these eleven. Omnigent depends on `openai-agents`, an agent SDK (txt L2262-L2263).
**Implication for the spec:** Strength is high for "production harnesses do not import loop-owning frameworks", which is the risk landscape §5.6 names. It supports A3 F10: Heniochos parts are libraries with injected seams, and only the optional `kernel` owns a loop. It adds one rule: provider-abstraction libraries and harness SDKs are acceptable dependencies in this market, so the `model` part may wrap one, and Heniochos must present each part as adoptable without the kernel (OL-036).
**Outline delta:** CONFIRMS OL-052 (framework-aversion risk is real) and A3 F10; EXTENDS landscape §3.1 bullet 1 of the paper summary with the method's limits.

### F4 — Deterministic retrieval: zero vector retrieval over code is strongly evidenced at the pins; the claim that ripgrep is "near-optimal" is the authors' argument

**Claim:** No corpus system uses vector-embedding retrieval for code. All use ripgrep, glob, file reads, tree-sitter (Aider's ranked RepoMap is the one structural index), LSP diagnostics and auto-discovered Markdown context files. Embeddings appear only for conversation memory: on by default in OpenClaw's memory plugin and opt-in in Hermes plugins. Hermes's core recall is SQLite FTS5 with BM25, "no LLM calls anywhere". The reasons given (code structure, staleness of indexes, ripgrep being "near-optimal", CodeRAG-Bench's variable gains) are argument and citation, not a measurement in this paper.
**Status:** PARTIALLY VERIFIED (the absence is verified as the paper's finding; the sufficiency argument is unverified)
**Evidence class:** paper
**Evidence:** §13.2 search scope and result (txt L2049-L2056); Table 13 (txt L2058-L2072); reasoning (txt L2084-L2094); Observation 5's extension to memory (txt L1371-L1376); Hermes recall (txt L1364-L1366); R8 and R16 (txt L2581-L2583; txt L2626-L2628).
**Retrieved:** 2026-10-21T18:24:07Z (fetch); re-read 2026-10-21T18:50:58Z–18:53:15Z
**Counter-evidence:** The paper's own citation, CodeRAG-Bench, finds "substantial" gains for documentation-lookup and library-use tasks (txt L2087-L2090). Absence in eleven harnesses shows what builders chose, not that retrieval cannot help.
**Implication for the spec:** Supports the landscape non-goal "RAG index" (OL-050) for code. Heniochos C0 ships no code vector index. `context` keeps a provider seam, and `evals`/`experiments` own R16's held-out test if anyone proposes a retrieval part: that comparison is the kind of experiment Heniochos is designed to run.
**Outline delta:** CONFIRMS OL-050 (RAG index non-goal) and the 2026-08 study's frontier map (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L72-L72`, "ripgrep search" commoditised).

### F5 — Skills versus MCP: the "skills overtook MCP" ranking rests on one system; the convergence on SKILL.md, `.agents/skills/` and deferred loading is the durable finding

**Claim:** Skills are in 9 of 11 systems and MCP in 8 of 11 (7 of 10 coding-first). The April tie (6/8 each) broke only because Pi implements agentskills.io and rejects MCP. The paper itself says the two "address different layers" and "compose". Better-supported findings are that the SKILL.md format is essentially universal among adopters, `.agents/skills/` is accepted by six systems, eight of nine adopters load skill bodies on demand, three systems gate skills on paths or requirements, and four have remote registries with trust tiers, scanning or provenance checks.
**Status:** VERIFIED (as the paper's finding); the ranking is weak evidence
**Evidence class:** paper
**Evidence:** MCP adopters (txt L1909-L1914); Table 10 (txt L1923-L1935); format and path convergence (txt L1938-L1944); "the tie has broken" (txt L1946-L1952); deferred loading (txt L1954-L1959); conditional activation (txt L1961-L1967); supply chain and agent authors (txt L1969-L1976); Observation 8 (txt L1978-L1982); OpenClaw is a non-coding contrast counted in both totals (txt L548-L550).
**Retrieved:** 2026-10-21T18:24:07Z (fetch); re-read 2026-10-21T18:50:58Z–18:53:15Z
**Counter-evidence:** The paper's count inconsistencies (F2) and its warning that inventory claims decay in weeks (txt L2349-L2351) make a one-system margin unreliable as a trend.
**Implication for the spec:** Heniochos supports both and does not rank them: SKILL.md with deferred bodies and conditional activation in `instructions`, an MCP client in `tools`, and third-party skills treated as packages through `trust`. Discovery reads `.agents/skills/` by default.
**Outline delta:** CONFIRMS S-16 and the 2026-08 study's portable layer (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L37-L37`); CORRECTS landscape §3.1's paper bullet "Agent Skills lead MCP in adoption (9/11 vs 8/11)" by qualifying it as a one-system margin (landscape addendum via proposed §Q row).

### F6 — ACP's hosting role exists in at least three independent hosts; the paper omits that hosting, as shipped, gives the host no permission control

**Claim:** The paper describes ACP in three roles: editor ↔ agent; harness hosting, where OpenHands's `ACPAgent` delegates `step()` to pinned `claude-agent-acp`, `codex-acp` and `gemini --acp` binaries, Omnigent drives Goose and Qwen adapters over ACP, and Hermes uses GitHub Copilot's CLI as an ACP model transport; and (via A2A) a cross-vendor mesh in Gemini CLI. Sub-agent coordination stays in-process in eight of nine multi-agent systems. P8 verified the OpenHands case at both pins and found that `ACPAgent` auto-approves every `request_permission` and launches Claude Code in `bypassPermissions` mode.
**Status:** VERIFIED (paper; OpenHands mechanism verified at pins by P8)
**Evidence class:** paper; inspected-code (by reference to P8)
**Evidence:** §13.3 adopters (txt L2108-L2115); the three roles (txt L2117-L2129); Table 14 (txt L2133-L2144); in-process sub-agents (txt L2146-L2150); Observation 11 (txt L2152-L2158); R13 (txt L2606-L2610). P8 F21: `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/agent/acp_agent.py#L1606-L1623` (auto-approve) and `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/settings/acp_providers.py#L552-L561` (default session modes; Claude Code `bypassPermissions`), both re-read here.
**Retrieved:** paper 2026-10-21T18:24:07Z (fetch), re-read 2026-10-21T18:52:40Z; the two P8 locators re-read by this worker at 2026-10-21T19:01:28Z
**Counter-evidence:** The six-adopter count is inconsistent for Gemini CLI (F2 item 3). Demand for "an ACP server buys three audiences" is asserted, not measured. Goose's own ACP-client providers (§10) are a fourth host the paper does not discuss.
**Implication for the spec:** `expose` should ship an ACP agent server (reach into editors, hosts and meta-harnesses). `hosting` is an ACP client that must route `request_permission` to `authority` with deny-on-no-answer, record negotiated versions, and treat the sandbox around the whole participant as the real boundary (P8 F21). Sub-agents stay in-process by default; A2A is deferred.
**Outline delta:** CONFIRMS landscape §1 finding 5 and §3.1 "Harnesses as participants" as amended by Q-36; EXTENDS OL-033 (hosting role exists, permission fidelity does not come with it).

### F7 — Policy moving from prompt prose to configuration: real in direction, thin in evidence; what is well supported is that prompt rules thin out and that two vendors grew configuration governance layers

**Claim:** The paper's evidence is: Codex's newest model prompts dropped the no-commit and anti-gold-plating rules; Mistral Vibe deleted its "Never Commit" rule, now instructs commits with a co-author trailer, and re-founded its prompt on a seven-level precedence contract; Codex added MDM, system and cloud configuration layers feeding a constraint engine; Mistral Vibe has a six-layer configuration stack. But the paper's flagship example, Codex's `codex_git_commit` flag, is "retired (unused) by the July snapshot", so for the commit rule the policy left the prompt without arriving in configuration. The one invariant is that no prompt permits autonomous push, force-push or history rewrite. The paper also shows prompt text overclaiming a mechanism (OpenCode's edit tool says it errors on unread files; no tracking exists).
**Status:** PARTIALLY VERIFIED (the components are the paper's findings; the "migration" reading rests on two vendors and contradicts one of its own examples)
**Evidence class:** paper
**Evidence:** Codex prompt drift and flag (txt L921-L927; txt L1039-L1042); Mistral Vibe's reversal and precedence contract (txt L1036-L1038; txt L983-L985); Observation 3 (txt L1071-L1078); §14.5 "Policy migrated out of prose" (txt L2336-L2341); Codex's governance layers (txt L1899-L1901; txt L2285-L2286); Mistral Vibe's config stack (txt L1902); "prompt text is a behavioral wish, not a mechanism" (txt L1024-L1027); the universal outer boundary (txt L1041-L1042).
**Retrieved:** 2026-10-21T18:24:07Z (fetch); re-read 2026-10-21T18:50:58Z–18:53:15Z
**Counter-evidence:** Within the paper, Hermes and OpenCode still keep commit prohibitions in prose (txt L1034-L1036); the trend is not corpus-wide.
**Implication for the spec:** Heniochos should not depend on the trend. Independently of it, any behaviour Heniochos must guarantee is an `authority` rule, not prompt text. The default authority floor should deny `git push`, force-push and history rewrite unless granted, matching the one universal boundary in the corpus (REQ-POS-1302). Prompt rules in `instructions` are versioned per model profile because they thin across model generations.
**Outline delta:** CORRECTS landscape §3.1's paper bullet "behavioural policy migrated from prompt prose into configuration" by qualifying it (landscape addendum via proposed §Q row); EXTENDS OL-055 (prompt and guide inflation lesson, A4 F23).

### F8 — The paper's Claude Code findings are snapshot-based; none is load-bearing for Heniochos, and the ones that could become so need public documentation or measurement

**Claim:** Paper claims about Claude Code that Heniochos might use are: deferred tool loading via `ToolSearchTool` with a "∼40%" prompt reduction; a static/dynamic prompt cache boundary; prompt-cache-sharing forks for sub-agents; a three-layer permission system with an LLM classifier and suppressed prompts for background sub-agents; a 13,000-token auto-compact buffer with post-compaction file restore; and the concurrency-safety partitioning of tool batches. Under Q-27 these are admissible as the paper's findings. None of the recommendations dispositioned in §5 depends on a Claude Code number, and no REQ emitted here rests on one.
**Status:** VERIFIED (that the paper reports them and labels the source a snapshot)
**Evidence class:** paper
**Evidence:** Snapshot provenance (txt L281-L282; txt L418-L419; txt L2512-L2515); deferred loading (txt L1164-L1166); cache boundary (txt L912-L917); forks (txt L1688-L1689); permissions (txt L1424-L1426; Table 18 txt L2955); compaction (txt L1294-L1297); batching (txt L640-L643); "∼40%" (txt L2555-L2556; txt L2952).
**Retrieved:** 2026-10-21T18:24:07Z (fetch); re-read 2026-10-21T18:50:58Z–18:53:15Z
**Counter-evidence:** The authors say the architectural claims "should still be testable against the public claude-agent-sdk and the behavior of the shipping binary" (txt L2513-L2514); none of that testing is in the paper.
**Implication for the spec:** If K-series or H1 designs come to rely on any of these (for example a deferred-loading threshold or sub-agent permission behaviour of a hosted Claude Code), they must cite Claude Agent SDK documentation or an H1 black-box measurement.
**Outline delta:** none (evidence-handling finding under Q-27).

## 7. Delta table: the paper against the 2026-08 study

The study is cited at its public pin (`SteveVitali/coding-agent-harness-study@098da71c8dbd`); its six subjects were opencode, goose, OpenHands, pi, mini-swe-agent and cline. Four of them (OpenHands, mini-swe-agent, pi, opencode) are also paper corpus members; goose and cline appear in the paper only in its landscape table (txt L499-L500). "Tag" says what the paper does to the study claim.

| # | 2026-08 study claim (locator) | Paper evidence | Tag |
|---|---|---|---|
| D1 | Native tool-calling loops are commoditised (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L72-L72`) | Every loop is hand-rolled in host-language async primitives; no framework imports (txt L2045-L2047; F3) | CONFIRMS (extends to eleven systems) |
| D2 | "ripgrep search" is commoditised (same locator) | 0/11 vector retrieval over code (Table 13, txt L2058-L2072; F4) | CONFIRMS |
| D3 | The portable layer is SKILL.md, AGENTS.md, `mcpServers` JSON, files and git (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L37-L37`) | Skills in 9/11, `.agents/skills/` in six, JIT Markdown context in eight, OpenCode reads `~/.claude/skills` (txt L1938-L1944; txt L2006; F5) | CONFIRMS; EXTENDS (registries, trust tiers, conditional activation, agent-authored skills) |
| D4 | The big loops converged on native tool calling, exact-match-first editing, LLM-summarising compaction, per-step persistence and real subagents (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L18-L18`) | 7/11 threshold LLM summarisation (txt L1371-L1372); exact contracts for frontier models, fuzzy cascades for weaker (txt L2561-L2565); coordinator-worker in eight (txt L1813-L1817) | CONFIRMS |
| D5 | Gap (a): no OS-enforced default-on isolation for local runs, in all six (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L42-L42`) | Pi, OpenCode, Aider and the local OpenHands path have none; Mini-SWE-Agent's environments are pluggable (Table 8, txt L1230-L1243). Codex and Gemini CLI ship native three-platform sandboxes and Claude Code an opt-in one (txt L1245-L1256) | CONFIRMS for the study's subjects; CORRECTS market-wide at paper level (already carried for Codex in landscape §3.2 item 1; S1/P6 own verification) |
| D6 | "Nobody has local *and* isolated (e.g., seatbelt/landlock)" (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L56-L56`) | Codex runs bubblewrap, Seatbelt or restricted tokens locally with no container (txt L1245-L1248); Gemini CLI the same stack (txt L1252-L1256) | CONTRADICTS market-wide (A4 S-10 marked it partially stale) |
| D7 | Gap (b): no mechanical "requirement demonstrated" verification (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L42-L42`) | Hermes's verify-on-stop rewrites a final answer into a continuation when code changed without fresh verification evidence (txt L735-L737); OpenHands's `/goal` LLM judge and critics (txt L1751-L1752) | EXTENDS: a "verification was run" guard exists; "requirement demonstrated" is still absent (OL-041 stands) |
| D8 | Gap (c): no blocking prompt-injection defence (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L42-L42`) | Hermes scans every context file for injection patterns and blocks it wholesale on a match, and scans memory writes, MCP tool descriptions and skill installs (txt L1398-L1399; txt L1560-L1562); OpenHands only delimits untrusted content (txt L1503-L1504) | EXTENDS: pattern-based blocking exists in Hermes (paper level); capability or IFC blocking is still absent (OL-042 stands; S5) |
| D9 | Approval systems converge to a bypass in unattended mode (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L55-L55`) | OpenCode's v2 permission engine is deny-by-default and "headless runs auto-reject all asks" (txt L1582-L1583); Hermes's hardline floor survives `--yolo` (txt L1556-L1558) | CONTRADICTS in part (two counterexamples) |
| D10 | Best custom-harness foundation: pi-agent-core, cline SDK, OpenHands SDK (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L29-L29`) | Harness SDKs now include Claude Agent SDK, openai-codex, OpenHands SDK, Pi and OpenCode SDKs; framework vendors ship Deep Agents, Pydantic AI Harness and Strands harness-sdk (Table 15, txt L2248-L2256) | EXTENDS (A4 S-12) |
| D11 | Mini-swe-agent is "190 readable lines" and the control arm (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L15-L15`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L62-L62`) | "Roughly 100 lines" and also "50-line loop" (F2 item 1); a wall-clock limit and a consecutive format-error cap in the v2.4 line (txt L702-L705) | different counting conventions; settled in code in §9 |
| D12 | Model-self-assessed safety: OpenHands's default risk is the model's own `security_risk` (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L36-L36`) | The LLM self-rating analyser survives beside new deterministic pattern and policy-rail analysers fused worst-case-wins (txt L1499-L1503) | CONFIRMS (P8 F24 confirmed the default at the pin); EXTENDS (deterministic analysers exist; whether they are default is not in the paper) |
| D13 | Opencode forks behaviour on model-ID substrings (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L54-L54`) | OpenCode dispatches nine base prompts "by model-id substring" and swaps tools per model family (txt L951-L953; txt L1158-L1159) | CONFIRMS (paper pins OpenCode v1.17.18, the 1.x line; A4 S-02) |
| D14 | Goose is a protocol broker that runs competitors' agents as its "model" (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L12-L12`) | Goose is outside the corpus; the paper shows it only as an ACP *server* driven by Omnigent (txt L2124-L2125) and as "native MCP" (txt L500) | no paper evidence on the broker role; refreshed in code in §10 |
| D15 | OpenHands's own UI treats OpenHands as one ACP backend among competitors (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L13-L13`) | Harness hosting via OpenHands's `ACPAgent` (txt L2123-L2126) | CONFIRMS (P8 F27 locates it in the SDK; landscape Q-36 addendum) |
| D16 | Unsolved: compaction that provably preserves task-critical state (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L72-L72`) | Mitigations: Mistral Vibe re-injects user messages, OpenCode mandates summary sections, Pi persists read/modified file lists, Hermes never destroys history (txt L1315-L1317; txt L1342-L1345; txt L1337-L1338; txt L1325-L1328) | EXTENDS (no proof anywhere; OL-043 stands) |
| D17 | Midpoint safety (prompts without OS enforcement) gives mostly the feeling of safety (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L51-L51`) | OS sandboxing is "a choice rather than a consequence of scale"; Hermes and OpenCode invest in content scanning and syntax-aware permissions instead (txt L1489-L1495) | CONFIRMS the trade-off; the paper does not test effectiveness either |

### F10 — Against the 2026-08 study, the paper confirms the structural findings and the portable layer, and corrects three market-wide claims; the study's three headline gaps survive for its own subjects

**Claim:** Of 17 study claims compared (§7 table), the paper confirms or extends 12 and contradicts or corrects three at market level: "nobody has local and isolated" (D6), "approval systems converge to a bypass in unattended mode" (D9, in part) and gap (a) market-wide (D5, which also confirms the gap for the study's own subjects and is already carried for Codex in the landscape). Gaps (b) and (c) narrow (Hermes's verify-on-stop guard and pattern-blocking scanner) but are not closed in their strong form. One claim (D11) is a counting-convention difference resolved in code (§9) and one (D14) has no paper evidence.
**Status:** VERIFIED (paper against study text; per-system facts are the paper's)
**Evidence class:** paper; secondary (the study is the operator's earlier public analysis)
**Evidence:** §7 table rows D1–D17 with their paper and study locators.
**Retrieved:** paper 2026-10-21T18:24:07Z (fetch), re-read 2026-10-21T18:50:58Z–18:53:15Z; study read 2026-10-21T18:53:15Z–18:55:49Z
**Counter-evidence:** The paper's Hermes, Codex and Gemini CLI claims were not re-read in code here. Codex and Gemini CLI are P6/P4 territory and Hermes is P9's.
**Implication for the spec:** Heniochos's gap-based differentiation (OL-040, OL-041, OL-042) still stands, but must be worded against the market, not the study's six: Codex and Gemini CLI already ship local OS sandboxes, so Heniochos's claim is a default-on sandbox *as a library part* that also wraps hosted participants. Gap 3's wording should distinguish pattern-based blocking (exists) from capability/IFC blocking (does not).
**Outline delta:** EXTENDS OL-040, OL-041, OL-042 (each with a market-level qualifier); CONFIRMS OL-070 (the study's structural claims are durable, its market-wide negatives are not).

### 7.1 A4 §3.1 stale-claim rows routed to P11

| A4 row | A4 status | P11 disposition |
|---|---|---|
| S-02 (opencode 2.x) | STALE for 2.x | Not refreshed here (P4 owns opencode). The paper pins OpenCode v1.17.18 (txt L534), so its OpenCode claims describe the 1.x line (D13) |
| S-05, S-06 (goose loop and compaction) | STALE / UNVERIFIED | Not re-read here; P9 audited goose's loop at the same pin |
| S-07 (goose "agent of agents"; MCP and ACP roles) | PARTIALLY STALE | Broker half CONFIRMED in code: ACP-client providers and provider-overridable sub-agents at both pins (§10.2 G1, G3, G4); background sub-agent removal left to P9 |
| S-10 (cline versions; "only OpenHands offers remote isolation") | STALE / PARTIALLY STALE | Versions CORRECTED in code (§8.2 C1). Local path still has no OS isolation (C8); Cline Cloud hosted sessions not read (§ What I did not examine, item 6) |
| S-12 (best custom-harness foundation set) | STALE (incomplete set) | EXTENDED by the paper's harness-SDK list (D10) |
| S-13 (mini-swe-agent) | STILL VALID | CONFIRMED in code (F15) |
| S-14 (no default OS isolation, all six) | STILL VALID for the six | CONFIRMED for the study's subjects; market-wide correction at paper level (D5, D6) |
| S-15 (no mechanical verification) | UNVERIFIED | EXTENDED: verify-on-stop (Hermes) and an LLM goal judge (OpenHands) exist at paper level; "requirement demonstrated" still absent (D7); K6 owns |
| S-16 (portable layer) | STILL VALID | CONFIRMED and EXTENDED (D3, F5) |

## 8. Refresh: cline

### 8.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `cline/cline@0870796e9e0c` (commit 2026-10-20T12:01:16Z, "fix(llms): send max_completion_tokens to SAP AI Core"); 2026-08 baseline `cline/cline@64993e78d562` (A2 PIN-097) |
| Licence boundary | Apache-2.0 (A2 manifest); no source-available directories looked for beyond the manifest |
| Layout | Unchanged shape: Bun monorepo with published SDK packages `sdk/packages/{shared,llms,agents,core,sdk,ui}` and hosts in `apps/{cli,vscode,cline-hub,vscode-rollout,examples}` |
| Versions at pin | `@cline/core` 0.0.95 (`cline/cline@0870796e9e0c:sdk/packages/core/package.json#L4-L4`; 0.0.69 at `cline/cline@64993e78d562:sdk/packages/core/package.json#L4-L4`); CLI 3.0.73 (`cline/cline@0870796e9e0c:apps/cli/package.json#L4-L4`; 3.0.49 at `cline/cline@64993e78d562:apps/cli/package.json#L4-L4`); VS Code extension 4.1.25 (`cline/cline@0870796e9e0c:apps/vscode/package.json#L5-L5`). Latest release at probe: `desktop-v0.0.48` (A2 manifest); package releases are per-package tags, which are not pins (CONVENTIONS §8.1) |
| Built or run | No. Static reading; baseline files read one blob at a time with `git -c gc.auto=0 show 64993e78d562:<path>` |
| Window | 2026-10-21T19:02:18Z–19:09:57Z (heartbeats), about 55 reads, plus about 6 citation re-reads before 19:11:42Z; search pass = the worker's own greps over the pin's working tree |

### 8.2 Refresh rows

Study cited at `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md`. Each row re-reads one study claim at `cline/cline@0870796e9e0c` against `cline/cline@64993e78d562`.

| # | Study claim (locator) | New-pin and baseline evidence | Tag |
|---|---|---|---|
| C1 | SDK packages at 0.0.69, CLI 3.0.49 (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L19-L19`) | 0.0.95 and 3.0.73 at the pin (§8.1) | CORRECTS (versions; A4 S-10) |
| C2 | "The SDK defaults unlisted tools to auto-approved"; no callback ⇒ denied only when approval is required (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L109-L109`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L91-L91`) | `resolveToolPolicy` merges `"*"` and the tool's entry, and approval is requested only when `autoApprove === false` (`cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L216-L224`, `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L2475-L2492`); no callback ⇒ denied (`cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L2503-L2514`); a test runs a tool with no policies and no approval (`cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.test.ts#L2215-L2244`); the core "default" policy preset is `{}` (`cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/presets.ts#L139-L144`). Baseline: same gate (`cline/cline@64993e78d562:sdk/packages/agents/src/agent-runtime.ts#L1576-L1593`) and the same host comment (`cline/cline@64993e78d562:apps/vscode/src/sdk/sdk-tool-policies.ts#L4-L12`; pin `cline/cline@0870796e9e0c:apps/vscode/src/sdk/sdk-tool-policies.ts#L4-L12`) | CONFIRMS (F11) |
| C3 | Plan mode keeps shell enabled and is prompt-enforced only (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L107-L107`) | Plan preset still enables bash, but a plan-mode command-guard `beforeTool` hook now blocks file-editing commands before policy and approval (`cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/presets.ts#L38-L57`, `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/command-guard-extension.ts#L1-L16`, `cline/cline@0870796e9e0c:sdk/packages/core/src/runtime/orchestration/runtime-builder.ts#L553-L557`); the guard is a self-described incomplete blacklist (`cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/command-guard.ts#L1-L18`). Baseline preset comment "read-only, no shell access" with bash enabled (`cline/cline@64993e78d562:sdk/packages/core/src/extensions/tools/presets.ts#L40-L50`); the guard file does not exist at baseline (`git show` fails, run 2026-10-21T19:05Z) | CORRECTS (F12) |
| C4 | Checkpoint restore is destructive on the real repo (`reset --hard`, `clean -fd`) with a stash transaction (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L108-L108`) | Still `reset --hard` and `clean -fd`, now behind a compare-and-swap `update-ref` and with `clean` only when untracked files were captured (`cline/cline@0870796e9e0c:sdk/packages/core/src/session/checkpoint-restore.ts#L444-L471`); transaction rollback (`cline/cline@0870796e9e0c:sdk/packages/core/src/session/checkpoint-restore.ts#L133-L149`). Baseline `cline/cline@64993e78d562:sdk/packages/core/src/session/checkpoint-restore.ts#L393-L405` | CONFIRMS (extended) |
| C5 | `editor` needs a unique exact match; no fuzzy matching (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L112-L112`) | `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/executors/editor.ts#L169-L183`; baseline `cline/cline@64993e78d562:sdk/packages/core/src/extensions/tools/executors/editor.ts#L178-L192` | CONFIRMS |
| C6 | SDK core MCP client is stdio-only and pins `2024-11-05` (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L106-L106`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L119-L119`) | The hand-rolled stdio client still sends `2024-11-05` (`cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/mcp/client.ts#L49-L49`, `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/mcp/client.ts#L248-L262`), but the factory routes every non-stdio server to an official-SDK client with OAuth (`cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/mcp/client.ts#L978-L985`; `@modelcontextprotocol/sdk` ^1.29.0 at `cline/cline@0870796e9e0c:sdk/packages/core/package.json#L59-L59`). The same routing already existed at baseline (`cline/cline@64993e78d562:sdk/packages/core/src/extensions/mcp/client.ts#L698-L705`; `cline/cline@64993e78d562:sdk/packages/core/package.json#L55-L55`) | CORRECTS (the "stdio-only" half was wrong at baseline too; F13) |
| C7 | Cline is an ACP *agent* (drivable), not an ACP client (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L65-L65`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L121-L121`) | Only `AgentSideConnection` is used, in `apps/cli/src/acp/` (search pass; no `ClientSideConnection` in `apps/` or `sdk/packages/`); `@agentclientprotocol/sdk` ^0.16.1 (`cline/cline@0870796e9e0c:apps/cli/package.json#L71-L71`); `initialize` returns the SDK's `PROTOCOL_VERSION` (`cline/cline@0870796e9e0c:apps/cli/src/acp/acpAgent.ts#L130-L134`) | CONFIRMS (F14) |
| C8 | No OS-enforced boundary for agent actions; plugin sandboxing only for plugin code (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L89-L89`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L115-L115`) | No `sandbox-exec`, bubblewrap, seccomp, Landlock or sandbox-runtime reference in `sdk/packages` or `apps` (search pass). The CLI's "sandbox mode" only relocates state to a separate data directory (`cline/cline@0870796e9e0c:apps/cli/src/main.ts#L859-L869`, `cline/cline@0870796e9e0c:apps/cli/src/utils/helpers.ts#L573-L590`). Plugins run in a worker thread by default, or a subprocess (`cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/plugin/plugin-config-loader.ts#L282-L302`) | CONFIRMS |
| C9 | Output caps 48,000 chars; reads 2,000 lines × 2,000 chars (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L36-L36`) | `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/executors/output-limits.ts#L18-L50`; identical at `cline/cline@64993e78d562:sdk/packages/core/src/extensions/tools/executors/output-limits.ts#L18-L50` | CONFIRMS |
| C10 | The loop iterates while `iteration < maxIterations`; exceeding it throws; a completing tool ends the run (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L37-L37`) | `maxIterations` is optional and unlimited when unset (`cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L836-L839`); the throw and the completing-tool exit (`cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L1005-L1027`). Baseline the same (`cline/cline@64993e78d562:sdk/packages/agents/src/agent-runtime.ts#L687-L688`). Only task specs set it in core (search pass) | CONFIRMS; EXTENDS (no default iteration cap and no cost cap found) |
| C11 | Compaction: "agentic" default with a `preserveRecentTokens` floor and a deterministic fallback (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L40-L40`) | Default strategy `agentic` (`cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/context/compaction.ts#L296-L297`); overflow recovery forces the deterministic basic strategy (`cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/context/compaction.ts#L47-L54`); trigger ratio 0.9, target 0.7, recent floor 20,000 tokens (`cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/context/compaction-shared.ts#L19-L29`) | CONFIRMS (extended with values) |
| C12 | Yolo preset auto-approves `*` and every default tool (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L129-L129`) | `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/presets.ts#L139-L158`. Also, the CLI's own default sets `"*": { autoApprove: true }` unless a flag or persisted setting says otherwise (`cline/cline@0870796e9e0c:apps/cli/src/main.ts#L885-L894`), as at baseline (`cline/cline@64993e78d562:apps/cli/src/main.ts#L868-L876`) | CONFIRMS; EXTENDS (CLI default is auto-approve at both pins) |
| C13 | Subagents via `spawn_agent` (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L86-L86`) | Children inherit the parent's tool policies, approval callback and abort signal, with an optional iteration cap and no budget (`cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/team/spawn-agent-tool.ts#L130-L142`) | CONFIRMS (extended) |

Tally: **CONFIRMS 10** (C2, C4, C5, C7–C13; four of them extended), **CORRECTS 3** (C1, C3, C6), **STALE 0**. Overall disposition for cline: **CONFIRMS with corrections** — the engine-as-packages architecture, the auto-approve default and the absence of OS isolation hold; versions, plan-mode enforcement and the MCP transport claim are corrected.

### 8.3 Slice table (cline, refresh depth)

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes · reads |
|---|---|---|---|---|---|---|
| loop | examined | Stateless `AgentRuntime.run` loops until a no-tool response, a completing tool, abort, or an optional `maxIterations`; abort and hook stops end as `aborted`, errors as `failed` | `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L836-L839`, `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L1005-L1027`, `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L1028-L1036` | no iteration cap; no cost cap; tools sequential unless a tool opts into parallel | kernel, budget · steal typed run statuses; avoid uncapped defaults | 1 · 6 |
| context/compaction | partial(not read: `sdk/packages/shared/src/prompt/system.ts`, `user-instruction-config-loader.ts` at the pin; deferred to K2) | Compaction default agentic, 0.9 trigger, 20k recent floor, deterministic fallback on overflow; canonical transcript claim not re-read | `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/context/compaction.ts#L47-L54`, `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/context/compaction-shared.ts#L19-L29` | agentic; 0.9 / 0.7 / 20k | context · steal deterministic overflow fallback | 1 · 4 |
| tools/ACI | partial(not read: tool-input validation path `normalizeJsonLikeStringsForSchema` at the pin; deferred to K3) | Exact unique-match editor; 48k output caps; MCP stdio client pins 2024-11-05, remote servers through the official SDK | `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/executors/editor.ts#L169-L183`, `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/executors/output-limits.ts#L18-L50`, `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/mcp/client.ts#L978-L985` | 48,000 chars | tools · steal exact contract; avoid a stale hand-rolled MCP revision | 1 · 8 |
| permissions/sandbox | examined | Default is auto-approve: the SDK approves anything unlisted, the CLI sets `*` to auto-approve, and only the VS Code host and ACP mode force approval. Plan mode now blocks file-editing shell commands by blacklist. No OS isolation anywhere; "sandbox mode" is a data directory | `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L2475-L2492`, `cline/cline@0870796e9e0c:apps/cli/src/main.ts#L885-L894`, `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/command-guard-extension.ts#L39-L78`, `cline/cline@0870796e9e0c:apps/cli/src/utils/helpers.ts#L573-L590` | auto-approve; host execution; network unrestricted (no egress control found) | authority, sandbox · avoid allow-by-default; steal guard-before-approval ordering | 1 · 14 |
| persistence/events | partial(not read: `session-manifest-store.ts`, `conversation-store.ts`, `atomic-file.ts` beyond imports; deferred to R1-family follow-up via H2) | File-based session manifests and message artifacts, with destructive checkpoint restore on the real repo | `cline/cline@0870796e9e0c:sdk/packages/core/src/session/checkpoint-restore.ts#L444-L471` | refs under `refs/cline/` | effects · avoid destructive restore on the user's tree | 1 · 4 |
| extension surface | partial(not read: plugin signing or provenance, `plugin-loader.ts`; deferred to K5) | Ten hook events; plugins in worker threads (crash isolation, not security); subprocess hook files | `cline/cline@0870796e9e0c:sdk/packages/shared/src/hooks/events.ts#L58-L69`, `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/plugin/plugin-config-loader.ts#L282-L302` | worker mode | compose, trust · steal crash-isolated plugin hosts | 1 · 5 |
| observability/eval hooks | partial(not read: telemetry exporter wiring; only `@opentelemetry/*` dependencies seen in `sdk/packages/core/package.json`; deferred to T1) | OTel dependencies present; usage fields and semconv not read | – | – | trace · n/a at this depth | 1 · 2 |
| multi-agent | examined | `spawn_agent` creates a delegated child that inherits tool policies, the approval callback and the abort signal; optional iteration cap; no budget carving | `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/team/spawn-agent-tool.ts#L130-L142` | no child budget | subagents · avoid uncarved budgets; steal linked abort | 1 · 3 |
| protocols | examined | ACP agent only (SDK ^0.16.1; `PROTOCOL_VERSION` from the SDK); ACP mode sets `*` to require approval and relays each call as `session/request_permission`; MCP client as in tools/ACI | `cline/cline@0870796e9e0c:apps/cli/src/acp/acpAgent.ts#L703-L712`, `cline/cline@0870796e9e0c:apps/cli/src/acp/acpAgent.ts#L790-L792`, `cline/cline@0870796e9e0c:apps/cli/src/acp/permissions.ts#L94-L133` | ACP: approval required unless the session's auto-approve option is on | hosting · integrate as a hosted ACP participant | 1 · 9 |

### 8.4 Findings (cline)

Read window for F11–F14 (Q-30): 2026-10-21T19:02:18Z–2026-10-21T19:11:42Z (WIP heartbeats; citation re-reads after the section was first saved at 19:09:57Z preceded the 19:11:42Z heartbeat).

### F11 — The landscape's cline risk holds at the pin: the SDK auto-approves every tool not explicitly listed, and the CLI's own default is auto-approve for all tools

**Claim:** In `@cline/agents`, a tool runs without approval unless its merged policy (`"*"` then the tool's own entry) has `autoApprove: false`; with no policies, every tool runs. The core's "default" policy preset is empty. The CLI sets `"*": { autoApprove: true }` by default (overridable by a flag or a persisted setting). Approval is forced only by hosts that list tools (the VS Code extension enumerates built-ins and every `server__tool` MCP name) or set `"*": { autoApprove: false }` (ACP mode). When approval is required and no callback exists, the call is denied. All of this was the same at the baseline.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L216-L224`, `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L2475-L2492`, `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.ts#L2503-L2514`; test `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.test.ts#L2215-L2244` (no policies, tool executes) against `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.test.ts#L2700-L2730`, `cline/cline@0870796e9e0c:sdk/packages/agents/src/agent-runtime.test.ts#L2731-L2762` (`"*": { autoApprove: false }` triggers the callback); `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/presets.ts#L139-L144`; `cline/cline@0870796e9e0c:apps/cli/src/main.ts#L885-L894`; host listing `cline/cline@0870796e9e0c:apps/vscode/src/sdk/sdk-tool-policies.ts#L13-L40`. Baseline: `cline/cline@64993e78d562:sdk/packages/agents/src/agent-runtime.ts#L1576-L1593`, `cline/cline@64993e78d562:apps/cli/src/main.ts#L868-L876`.
**Counter-evidence:** The VS Code host and ACP mode, the two surfaces most users and hosts see, do force approval. The CLI's default is a deliberate product choice for a terminal tool that a user starts themselves.
**Implication for the spec:** Heniochos's `authority` must be deny-by-default for unlisted tools, and a hand-rolled harness adopting it must get that default without configuration (REQ-POS-1303). When Heniochos hosts cline, it should launch it in ACP mode, where every call reaches `request_permission`.
**Outline delta:** CONFIRMS landscape §2.1 cline row ("SDK auto-approves unlisted tools by default"); EXTENDS it: the CLI's own default is auto-approve too, and ACP mode is the approval-preserving way to host cline.

### F12 — Cline's plan mode is no longer prompt-only: a pre-approval hook blocks file-editing shell commands, by an admittedly incomplete blacklist

**Claim:** Plan mode still enables the shell tool, but for plan-mode sessions the runtime builder registers a `beforeTool` extension that checks every `run_commands` call (built-in or host-provided) against a blacklist of file-modifying commands, subcommands and output redirections, and skips blocked calls before policy and approval run. Its own header says it will not catch every mutation, naming `python -c "open(..., 'w')"` and commands inside a quoted `bash -c`. At the baseline the plan preset's comment said "read-only, no shell access" while enabling bash, and no guard existed.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/presets.ts#L38-L57`; `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/command-guard-extension.ts#L1-L16`, `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/command-guard-extension.ts#L39-L78`; `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/tools/command-guard.ts#L1-L18`; `cline/cline@0870796e9e0c:sdk/packages/core/src/runtime/orchestration/runtime-builder.ts#L550-L557`. Baseline `cline/cline@64993e78d562:sdk/packages/core/src/extensions/tools/presets.ts#L40-L50`; `git show 64993e78d562:sdk/packages/core/src/extensions/tools/command-guard-extension.ts` fails (path not in that commit).
**Counter-evidence:** A blacklist over shell text is bypassable by construction, as its authors state; without an OS read-only mount it is a mitigation, not a mode boundary.
**Implication for the spec:** Heniochos plan or read-only modes must remove write capability structurally: no write tools, and a sandbox profile with a read-only workspace for any shell (R9 adapt, §5).
**Outline delta:** CORRECTS the 2026-08 study's cline plan-mode claim; EXTENDS OL-031 (structural, not prompt or blacklist, read-only modes).

### F13 — The study's "cline's SDK MCP client is stdio-only" was wrong at its own baseline; only the stdio path pins the 2024-11-05 revision

**Claim:** At both pins, `createDefaultMcpServerClientFactory` returns a hand-rolled `StdioMcpClient` for stdio servers (which sends `protocolVersion: "2024-11-05"`) and an `SdkUrlMcpClient` built on the official `@modelcontextprotocol/sdk` (^1.29.0) with OAuth for every other transport. The study read the stdio class's own transport check as an SDK-wide limit.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/mcp/client.ts#L49-L49`, `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/mcp/client.ts#L248-L262`, `cline/cline@0870796e9e0c:sdk/packages/core/src/extensions/mcp/client.ts#L978-L985`; `cline/cline@0870796e9e0c:sdk/packages/core/package.json#L59-L59`. Baseline `cline/cline@64993e78d562:sdk/packages/core/src/extensions/mcp/client.ts#L698-L705`; `cline/cline@64993e78d562:sdk/packages/core/package.json#L55-L55`.
**Counter-evidence:** Which revision the official SDK negotiates on remote connections was not read (it is whatever that SDK version prefers).
**Implication for the spec:** Two revisions in one client is a live example of the negotiation problem A2 §10 addresses: Heniochos's MCP client must declare one preferred revision with an accepted range for every transport and record the negotiated one (REQ-SCOPE-200 territory; A2/K3).
**Outline delta:** CORRECTS the 2026-08 study (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/08-cline.md#L106-L106`); EXTENDS OL-053.

### F14 — Hosting cline over ACP preserves pre-execution approval: ACP mode requires approval for every tool and relays it to the client

**Claim:** Cline's ACP mode builds its session with `toolPolicies: { "*": { autoApprove: false } }` and a `requestToolApproval` callback that, unless the session's auto-approve option is on, emits a pending `tool_call_update` and calls `session/request_permission` on the ACP client, denying the call if the request fails. Cline implements only the agent side of ACP. The same wiring existed at the baseline.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `cline/cline@0870796e9e0c:apps/cli/src/acp/acpAgent.ts#L703-L712`, `cline/cline@0870796e9e0c:apps/cli/src/acp/acpAgent.ts#L790-L792`, `cline/cline@0870796e9e0c:apps/cli/src/acp/permissions.ts#L94-L133`, `cline/cline@0870796e9e0c:apps/cli/src/acp/acpAgent.ts#L130-L134`; `cline/cline@0870796e9e0c:apps/cli/package.json#L71-L71`. Baseline `cline/cline@64993e78d562:apps/cli/src/acp/acpAgent.ts#L660-L663`, `cline/cline@64993e78d562:apps/cli/src/acp/acpAgent.ts#L743-L743`.
**Counter-evidence:** A client can turn on the session's auto-approve option (`cline/cline@0870796e9e0c:apps/cli/src/acp/acpAgent.ts#L547-L554`), and plugins, hooks and the hub were not traced for calls that bypass the runtime's approval path.
**Implication for the spec:** Cline is a good hosted participant for H1/H2: unlike OpenHands's `ACPAgent` as a host (P8 F21), cline as a hosted agent asks. Heniochos's `hosting` must answer those requests from `authority` and must not enable the session auto-approve option by default.
**Outline delta:** EXTENDS OL-033 (cline gives pre-execution permission fidelity over ACP).

## 9. Refresh: mini-swe-agent

### 9.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `SWE-agent/mini-swe-agent@04d809ceab9d` (commit 2026-09-03T05:05:59Z, a merge); 2026-08 baseline `SWE-agent/mini-swe-agent@a83fcae82d2a` (A2 PIN-096), which is the v2.4.6 release commit (A4 F13) |
| Change since baseline | Three commits: a merge, "Update programbench task prompt" and a pre-commit hook update (`git log a83fcae82d2a..HEAD`, commit objects only). Of the files this note relies on, every one has the same blob id at both SHAs (`git rev-parse <sha>:<path>` for `agents/default.py`, `agents/interactive.py`, `environments/local.py`, `environments/__init__.py`, `environments/extra/bubblewrap.py`, `models/litellm_model.py`, `models/__init__.py`, `models/utils/actions_toolcall.py`, `config/mini.yaml`, `config/benchmarks/swebench.yaml`, `exceptions.py`, `__init__.py`, `run/mini.py`, `README.md`, `docs/faq.md`, `docs/advanced/v2_migration.md`). One `git diff --stat` between the two SHAs listed the same two changed files (`programbench.yaml`, `.pre-commit-config.yaml`); it fetched at most those two blobs |
| Version at pin | `__version__ = "2.4.6"` (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/__init__.py#L11-L11`); no release since v2.4.6. The paper pinned v2.4.5 (F2 item 7) |
| Licence | MIT (A2 manifest) |
| Built or run | No. Static reading |
| Window | 2026-10-21T19:09:57Z–19:13:33Z (heartbeats), about 30 reads including line checks; search pass = greps for MCP/ACP, streaming and environment defaults over the pin's tree |

Because the relied-on files are byte-identical, each baseline citation below uses the same line numbers as the pin citation.

### 9.2 Refresh rows (study claims)

Study cited at `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md`.

| # | Study claim (locator) | Pin and baseline evidence | Tag |
|---|---|---|---|
| M1 | The agent class is 190 lines, not the README's "100 lines" (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L11-L13`) | `default.py` is 190 lines (`wc -l` at the pin); README still says "Just some 100 lines" (`SWE-agent/mini-swe-agent@04d809ceab9d:README.md#L26-L26`) | CONFIRMS |
| M2 | Limits: `step_limit` 0 (unlimited), `cost_limit` 3.0, `wall_time_limit_seconds` 0 (unlimited), `max_consecutive_format_errors` 3, checked before each model call (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L50-L50`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L68-L68`) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L26-L33`, `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L130-L147`; baseline `SWE-agent/mini-swe-agent@a83fcae82d2a:src/minisweagent/agents/default.py#L26-L33` | CONFIRMS |
| M3 | Tool calling with a single `bash` tool is the default; the text-based path is opt-in (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L54-L56`) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/models/litellm_model.py#L64-L71`, `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/models/utils/actions_toolcall.py#L11-L27` | CONFIRMS |
| M4 | README and FAQ still say "no tool-calling"; the v2 migration doc says tool calling is now the default (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L58-L58`) | `SWE-agent/mini-swe-agent@04d809ceab9d:README.md#L42-L42`, `SWE-agent/mini-swe-agent@04d809ceab9d:docs/faq.md#L33-L33` (docs at pin) against `SWE-agent/mini-swe-agent@04d809ceab9d:docs/advanced/v2_migration.md#L11-L11` (the study cited L9) | CONFIRMS (line locator off by two) |
| M5 | Each action is a fresh `Popen(shell=True)` subprocess; on timeout the process group is killed (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L60-L60`) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/local.py#L72-L92`; baseline `SWE-agent/mini-swe-agent@a83fcae82d2a:src/minisweagent/environments/local.py#L72-L92` | CONFIRMS |
| M6 | Submission is a stdout sentinel (`COMPLETE_TASK_AND_SUBMIT_FINAL_OUTPUT`, exit 0) (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L66-L66`) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/local.py#L45-L56` | CONFIRMS |
| M7 | Linear history; trajectory saved after every step (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L70-L70`) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L88-L124` (`finally: self.save(…)`) | CONFIRMS |
| M8 | The only context management is per-observation head/tail truncation at 10,000 chars (5,000 + 5,000) (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L64-L64`) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/config/mini.yaml#L112-L128` | CONFIRMS |
| M9 | `InteractiveAgent` defaults to `confirm`; `DefaultAgent` (batch) never asks (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L88-L88`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L112-L112`) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/interactive.py#L23-L30`; `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L154-L157` | CONFIRMS |
| M10 | Environments: local (default), Docker, Singularity, SWE-ReX Docker/Modal, Bubblewrap, Contree (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L62-L62`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L89-L89`) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/__init__.py#L8-L16`; the `mini` CLI defaults to `local` (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/run/mini.py#L100-L100`) | CONFIRMS |
| M11 | No MCP and no ACP (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L85-L86`) | Search pass over `src/` and `docs/`: no matches | CONFIRMS |
| M12 | Protocol-based `Model`, `Environment`, `Agent` interfaces (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L93-L93`) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/__init__.py#L43-L49`, `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/__init__.py#L61-L64`, `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/__init__.py#L73-L76` | CONFIRMS |
| M13 | Unpriced models: `cost_tracking: ignore_errors` is an escape hatch (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/07-mini-swe-agent.md#L83-L83`) | By default a missing or non-positive cost raises `RuntimeError`; only `ignore_errors` records 0.0 (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/models/litellm_model.py#L108-L126`; default at `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/models/litellm_model.py#L36-L36`) | CONFIRMS (extended: fail-closed by default) |

Tally: **CONFIRMS 13**, **CORRECTS 0**, **STALE 0**. Overall disposition for mini-swe-agent: **CONFIRMS** — the code the study read is unchanged at the A2 pin.

### 9.3 The paper's mini-swe-agent claims at the pins

| Paper claim (locator) | At the pins | Verdict |
|---|---|---|
| "roughly 100 lines" / "the 100-line floor" (txt L378-L380) and "50-line linear loop" (txt L2537-L2538) | `default.py` is 190 lines; `run`/`step`/`query`/`execute_actions` span L88–L157 (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L88-L124`, `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L126-L157`) | neither figure matches; both are approximations of different spans (F2) |
| The v2.4 line added a wall-clock limit and a consecutive format-error cap (txt L702-L705; txt L1591-L1592) | Both exist (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L30-L33`); the wall-clock limit defaults to 0 (off), the format-error cap to 3 (on) | CONFIRMS existence; the paper does not say the wall-clock cap is off by default |
| Jinja2 templates rendered once at session start (txt L965-L966) | `run()` renders the system and instance templates once (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L88-L95`) | CONFIRMS |
| `subprocess.Popen(shell=True)` wrapped only to kill the process group on timeout (txt L1149-L1150) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/local.py#L72-L92` | CONFIRMS |
| Opt-in, default-off multimodal path via `multimodal_regex` (txt L1125-L1126) | `multimodal_regex: str = ""` (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/models/litellm_model.py#L45-L46`) | CONFIRMS |
| Full response, no streaming (txt L1098) | No streaming option in the default model client (search pass) | CONFIRMS |
| Python Protocols for Model, Agent, Environment (txt L1891-L1892) | as M12 | CONFIRMS |
| Sandbox "Docker, Singularity, Bubblewrap (pluggable)" (Table 8, txt L1236) | Pluggable, but the `mini` CLI defaults to the unsandboxed local environment (M10) | CONFIRMS, with the default the paper omits |

### 9.4 Slice table (mini-swe-agent, refresh depth)

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes · reads |
|---|---|---|---|---|---|---|
| loop | examined | `while True: step()` until an `exit` message; every stop is a typed exit status (`Submitted`, `LimitsExceeded`, `TimeExceeded`, `RepeatedFormatError`, or the uncaught exception's type) | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L88-L124`, `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L130-L152` | steps unlimited; $3 cost cap; wall clock off; 3 format errors | kernel, budget · steal typed exit statuses checked before each call | 1 · 3 |
| context/compaction | examined | Templates rendered once; linear unbounded history; only per-observation truncation | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L88-L95`, `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/config/mini.yaml#L112-L128` | 10,000-char observation threshold | context · n/a (baseline arm) | 1 · 2 |
| tools/ACI | examined | One `bash` tool with a JSON Schema; edits via shell; format errors fed back through a template | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/models/utils/actions_toolcall.py#L11-L27` | tool calling on | tools · steal schema'd single tool for a control arm | 1 · 3 |
| permissions/sandbox | examined | Batch agent never asks; interactive defaults to confirm; local environment is unsandboxed and passes the whole `os.environ` to every command | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/local.py#L24-L43`, `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/interactive.py#L23-L30` | local, full environment | sandbox, authority · avoid ambient environment inheritance; steal swappable environments | 1 · 4 |
| persistence/events | examined | JSON trajectory (`mini-swe-agent-1.1`) saved after every step; no resume | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L120-L121` | only if `output_path` set | ledger · integrate trajectory format as an import | 1 · 1 |
| extension surface | examined | Structural Protocols plus name→class maps; no hooks, plugins or skills | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/__init__.py#L43-L49`, `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/__init__.py#L8-L16` | – | contracts · steal structural seams | 1 · 2 |
| observability/eval hooks | partial(not read: `run/benchmarks/swebench.py` at the pin; deferred to E3) | Cost per call via LiteLLM, fail-closed when unpriced; SWE-bench batch runner not re-read | `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/models/litellm_model.py#L108-L126` | cost tracking `default` | evals, budget · steal fail-closed pricing | 1 · 2 |
| multi-agent | n/a(single-agent by design; parallelism only across batch instances) | – | – | – | – | 0 · 0 |
| protocols | examined | None: no MCP, ACP or server mode | search pass | – | hosting · host as a subprocess participant, not over a protocol | 1 · 2 |

### 9.5 Findings (mini-swe-agent)

Read window for F15–F16 (Q-30): 2026-10-21T19:09:57Z–2026-10-21T19:13:33Z (WIP heartbeats; line-number checks preceded the 19:13:33Z save).

### F15 — mini-swe-agent is unchanged where it matters since the 2026-08 study; the study's dossier stands, and the paper's "100-line" and "50-line" figures are both approximations of a 190-line agent

**Claim:** Between the baseline (v2.4.6) and the A2 pin there are three commits, touching only a benchmark prompt and pre-commit configuration. All 13 study claims re-checked are confirmed. The agent class is 190 lines; the paper's "roughly 100 lines" repeats the project README, and its "50-line loop" matches no span exactly.
**Status:** VERIFIED
**Evidence class:** inspected-code; local-measurement (blob-id equality, `wc -l`)
**Evidence:** §9.1 change summary; §9.2 rows M1–M13; §9.3 paper rows.
**Retrieved:** 2026-10-21T19:09:57Z–2026-10-21T19:13:33Z
**Counter-evidence:** none found after the search pass.
**Implication for the spec:** mini-swe-agent remains a stable control arm for E-series experiments (OL-044), and the study's dossier can be cited for it without a new audit. The "bash-only, no tool calling" description in its README is wrong for the default and must not be repeated in Heniochos documents.
**Outline delta:** CONFIRMS A4 S-13 and landscape §2.1 mini-swe-agent row ("null-hypothesis control arm").

### F16 — mini-swe-agent's two small mechanisms worth stealing are typed exit statuses checked before each call and fail-closed cost accounting; its local default inherits the whole host environment

**Claim:** Every way a run ends is a typed exit status carried in the final message (`Submitted`, `LimitsExceeded`, `TimeExceeded`, `RepeatedFormatError`, or an uncaught exception's class name), and limits are checked before the next model call. By default, a model whose cost cannot be computed raises an error instead of counting as free. The local environment runs commands on the host with the full `os.environ` merged in, so every credential in the parent environment reaches every command.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L96-L124`, `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L130-L147`; `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/models/litellm_model.py#L108-L126`; `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/local.py#L24-L30`; baselines byte-identical (§9.1), for example `SWE-agent/mini-swe-agent@a83fcae82d2a:src/minisweagent/models/litellm_model.py#L108-L126`.
**Retrieved:** 2026-10-21T19:09:57Z–2026-10-21T19:13:33Z
**Counter-evidence:** `cost_tracking: ignore_errors` (or `MSWEA_COST_TRACKING`) turns unpriced calls back into 0.0, and the agent still adds `.get("cost", 0.0)` on each message (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L148-L151`).
**Implication for the spec:** These are the two mechanisms the paper's own scaffold lacks (F9). Heniochos's `budget` should make "unpriced" an explicit state that blocks a cost cap unless the operator opts out (P8 REQ-POS-1003 already requires this; REQ-POS-1300 adds the typed exits), and `sandbox` must pass an explicit environment allowlist to commands, never the host environment (CONVENTIONS §9.3 already requires this of spikes).
**Outline delta:** EXTENDS OL-055 (eval-correctness lesson "missing is not zero", A4 F19).

## 10. Refresh: goose in its ACP-broker role

P9 audited goose's loop, learning features and ACP *server* role at the same pin (P9 F28: goose stamps ACP v1 as an agent; verdict host + compete) and deferred the ACP-*client* role, where goose drives other agents as its "model" (P9 "What I did not examine": "ACP-client providers that drive other agents (`claude_acp` and similar, study claim)"). This section covers only that broker role.

### 10.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `aaif-goose/goose@9920efa16d07` (commit 2026-10-20T00:05:22Z; workspace version 1.55.0, `aaif-goose/goose@9920efa16d07:Cargo.toml#L9-L9`); 2026-08 baseline `aaif-goose/goose@7e431ac6f804` (A2 PIN-092) |
| Licence | Apache-2.0 (A2 manifest; P9 §6.1) |
| ACP dependency | `agent-client-protocol` 2.2.0, schema crate 1.9.1 (`aaif-goose/goose@9920efa16d07:Cargo.toml#L22-L24`) |
| Built or run | No. Static reading; baseline blobs read one at a time with `git show 7e431ac6f804:<path>`, plus one `git cat-file -e` per provider file to confirm presence at baseline |
| Window | 2026-10-21T19:13:33Z–19:16:21Z (heartbeats), about 30 reads; search pass = greps for permission, initialize, usage and tool-loop handling over the pin's tree |

### 10.2 Refresh rows (study claims about the broker role)

Study cited at `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/04-goose.md` and `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md`.

| # | Study claim (locator) | Pin and baseline evidence | Tag |
|---|---|---|---|
| G1 | ACP-client providers spawn external agents: `claude_acp`, `codex_acp`, `copilot_acp`, `amp_acp`, `pi_acp`; CLI wrappers `claude_code`, `codex`, `gemini_cli`, `cursor_agent`, `kimicode` (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/04-goose.md#L61-L61`) | All ten files exist under `crates/goose/src/providers/` at the pin (listing) and at the baseline (`git cat-file -e` per file). The Claude provider wraps `claude-agent-acp` (`aaif-goose/goose@9920efa16d07:crates/goose/src/providers/claude_acp.rs#L16-L18`) | CONFIRMS |
| G2 | `AcpProviderConfig {command, args, env, mcp_servers, mode_mapping…}`, `spawn_acp_process`, and `initialize` with `ProtocolVersion::LATEST` (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/04-goose.md#L125-L125`) | Config struct unchanged (`aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L61-L76`; `aaif-goose/goose@7e431ac6f804:crates/goose/src/acp/provider.rs#L51-L66`); spawn at `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1487-L1518`. `initialize` now offers `ProtocolVersion::V1` explicitly (`aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1544-L1548`), where the baseline offered `LATEST` (`aaif-goose/goose@7e431ac6f804:crates/goose/src/acp/provider.rs#L1065-L1069`). The answered version is not compared (search pass) | CORRECTS (offered version) |
| G3 | goose "treats other coding agents as models" and can run competitors' agents as its model (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/04-goose.md#L103-L103`; `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L12-L12`) | Still true, and now explicit: an ACP provider declares `RUNS_OWN_TOOL_LOOP`, meaning it "is handed the session's MCP servers and runs the tool loop itself, so goose does not start those servers" (`aaif-goose/goose@9920efa16d07:crates/goose/src/providers/base.rs#L38-L40`; `aaif-goose/goose@9920efa16d07:crates/goose/src/providers/claude_acp.rs#L49-L52`); the session's stdio and HTTP extensions are filtered out of goose's own lease (`aaif-goose/goose@9920efa16d07:crates/goose/src/agents/extension_manager/mod.rs#L757-L776`) and passed to the hosted agent (`aaif-goose/goose@9920efa16d07:crates/goose/src/providers/claude_acp.rs#L85-L93`). `RUNS_OWN_TOOL_LOOP` is absent from the baseline `claude_acp.rs` (grep of that blob) | CONFIRMS; EXTENDS (MCP hand-over is new) |
| G4 | "Agent of agents is shipped" (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/12-final-synthesis.md#L27-L27`; A4 S-07 PARTIALLY STALE) | The delegation tool still lets a sub-agent "Override LLM provider" (`aaif-goose/goose@9920efa16d07:crates/goose/src/agents/platform_extensions/summon.rs#L481-L484`; baseline `aaif-goose/goose@7e431ac6f804:crates/goose/src/agents/platform_extensions/summon.rs#L616-L619`), checked against the provider registry (`aaif-goose/goose@9920efa16d07:crates/goose/src/agents/platform_extensions/summon.rs#L869-L876`), so a foreground sub-agent can run on an ACP provider. The removal of background sub-agents and the orchestrator (release notes, A4 F10) was not re-read here; P9 owns the loop | CONFIRMS for foreground delegation; background half left to P9 |
| G5 | Security is prompt-level, with host execution by default (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/04-goose.md#L148-L148`) | For hosted agents, the default goose mode is `Auto` when unset (`aaif-goose/goose@9920efa16d07:crates/goose/src/config/base.rs#L1279-L1285`, asserted by a test at `aaif-goose/goose@9920efa16d07:crates/goose/src/config/base.rs#L1473-L1480`); `Auto` maps Claude Code to `bypassPermissions` and Codex to `agent-full-access` (`aaif-goose/goose@9920efa16d07:crates/goose/src/providers/claude_acp.rs#L72-L83`, `aaif-goose/goose@9920efa16d07:crates/goose/src/providers/codex_acp.rs#L73-L78`), and auto-allows every `request_permission` (`aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L2375-L2381`, `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1015-L1024`). The hosted process is a plain child process on the host that inherits goose's environment minus listed variables (`aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1487-L1518`). Same mapping and decision at baseline (`aaif-goose/goose@7e431ac6f804:crates/goose/src/providers/claude_acp.rs#L62-L72`, `aaif-goose/goose@7e431ac6f804:crates/goose/src/acp/provider.rs#L1660-L1665`) | CONFIRMS; EXTENDS to the broker role (F17) |

Tally: **CONFIRMS 4** (G1, G3, G4, G5; two extended), **CORRECTS 1** (G2), **STALE 0**. Overall disposition for goose (broker role): **CONFIRMS with one correction** — the broker role the study described is intact and has grown (MCP hand-over, handoff memo); the offered ACP version changed from `LATEST` to `V1`. The server role is CONFIRMED by reference to P9 F28.

### 10.3 Slice table (goose broker role only)

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes · reads |
|---|---|---|---|---|---|---|
| protocols (ACP client) | examined | Offers ACP v1 with empty client capabilities (no fs, no terminal) and does not compare the answered version; reads `agentCapabilities` for load and close | `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1540-L1566` | v1 offered | hosting · steal explicit offered version; avoid not checking the answer | 1 · 6 |
| permissions/sandbox (hosted agents) | examined | Default `Auto` launches hosted agents in their bypass modes and auto-allows permission requests; `Approve`/`SmartApprove` relay each request to goose's user as an action-required message and wait; `Chat` rejects. No sandbox around the hosted process | `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1015-L1049`, `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1393-L1424`, `aaif-goose/goose@9920efa16d07:crates/goose/src/providers/claude_acp.rs#L72-L93` | Auto → bypass + allow | authority, hosting · steal the mode-to-session-mode map and the relay path; avoid allow-by-default | 1 · 8 |
| observability (hosted usage) | examined | Tokens only (input, output, total) from the final `PromptResponse.usage`; `usage_update` notifications are reduced to context size; no cost | `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1051-L1070`, `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1265-L1267` | tokens only | budget, trace · avoid dropping reported cost | 1 · 3 |
| context (handoff to a hosted agent) | examined | New since baseline: when a conversation moves to an ACP agent with no native session, goose replays prior history as one memo, capped at 30% of context and 64,000 tokens, redacting all but the last five tool exchanges | `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/handoff.rs#L1-L28` (absent at baseline: `git cat-file -e` fails) | 0.30 / 64k / 5 | hosting, context · steal a bounded, redacted handoff memo for participant switching | 1 · 2 |
| multi-agent (sub-agents on hosted providers) | partial(not read: `subagent_handler.rs`, `ops_subagent.rs`; deferred to P9's loop audit, which owns sub-agents) | A delegated sub-agent may override its provider, so a hosted ACP agent can be a goose sub-agent | `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/platform_extensions/summon.rs#L481-L484` | – | subagents, hosting · note | 1 · 3 |
| other slices | covered by P9 §6 at the same pin; not repeated | – | – | – | – | 0 · 0 |

### 10.4 Findings (goose broker role)

Read window for F17–F18 (Q-30): 2026-10-21T19:13:33Z–2026-10-21T19:20:05Z (WIP heartbeats; one provider.rs re-read, L1556–L1567, followed the first save at 19:17:43Z).

### F17 — As a broker, goose by default runs hosted Claude Code and Codex in their bypass modes and auto-approves their permission requests; in its approval modes it relays each request to its own user

**Claim:** goose's mode defaults to `Auto` when unset. For ACP providers, `Auto` selects the hosted agent's most permissive session mode (`bypassPermissions` for Claude Code, `agent-full-access` for Codex) and answers every `session/request_permission` with allow-once. In `Approve` or `SmartApprove`, goose turns the request into an action-required message for its own user and waits for the answer (cancel if none arrives); `Chat` rejects. The hosted process runs on the host with goose's environment minus a few named variables, and receives goose's MCP extensions to run itself. The same mapping and decision function exist at the baseline.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `aaif-goose/goose@9920efa16d07:crates/goose/src/config/base.rs#L1279-L1285`, `aaif-goose/goose@9920efa16d07:crates/goose/src/config/base.rs#L1473-L1480`; `aaif-goose/goose@9920efa16d07:crates/goose/src/providers/claude_acp.rs#L72-L93`; `aaif-goose/goose@9920efa16d07:crates/goose/src/providers/codex_acp.rs#L73-L78`; `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1015-L1049`, `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L2375-L2381`, `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1487-L1518`. Baseline `aaif-goose/goose@7e431ac6f804:crates/goose/src/providers/claude_acp.rs#L62-L72`, `aaif-goose/goose@7e431ac6f804:crates/goose/src/acp/provider.rs#L1660-L1665`.
**Counter-evidence:** A user who sets `GOOSE_MODE` to `approve` gets a real relay; the CLI-wrapper provider for Claude Code likewise uses `--permission-prompt-tool stdio` in the approval modes and `--dangerously-skip-permissions` only in `Auto` (`aaif-goose/goose@9920efa16d07:crates/goose/src/providers/claude_code.rs#L350-L366`). `configure_subprocess` was not read.
**Implication for the spec:** goose is the second independent broker (after OpenHands's `ACPAgent`, P8 F21) whose default gives a hosted agent full autonomy. It shows the right shape for Heniochos's `hosting`: a declared map from Heniochos authority modes to each participant's session modes, plus a relay of `request_permission` to `authority`. The default must be the non-bypass mode with deny-on-no-answer (REQ-POS-1304), and the hosted process must start with an explicit environment allowlist inside `sandbox`.
**Outline delta:** EXTENDS OL-033 (a second broker confirms that hosting defaults discard permission fidelity); CONFIRMS landscape §2.1 goose row ("MCP and ACP in both roles … protocol-broker archetype").

### F18 — goose's broker records only tokens from hosted agents, offers ACP v1 without checking the reply, and has gained a bounded handoff memo for moving a conversation onto a hosted agent

**Claim:** From a hosted ACP agent, goose records input, output and total tokens from the final prompt response and keeps only the context `size` from `usage_update` notifications, so no cost reaches goose's accounting. It now offers `ProtocolVersion::V1` (the baseline offered `LATEST`) with empty client capabilities and does not compare the agent's answer. New since the baseline, a handoff module replays goose-side history to an ACP agent with no native session as one memo capped at 30% of the context window and 64,000 tokens, with older tool responses redacted.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1051-L1070`, `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1265-L1267`, `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L284-L289`; `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/provider.rs#L1540-L1566`; baseline `aaif-goose/goose@7e431ac6f804:crates/goose/src/acp/provider.rs#L1065-L1069`; `aaif-goose/goose@9920efa16d07:crates/goose/src/acp/handoff.rs#L1-L28`.
**Counter-evidence:** ACP v1's `usage_update` may not carry cost for every agent; OpenHands reads cost from it where claude-agent-acp and codex-acp send it (P8 F22), so goose is discarding data some agents do send.
**Implication for the spec:** Heniochos's `hosting` must keep every usage field a participant reports, with provenance `reported` (REQ-POS-1003 from P8 already covers the tri-state), and must compare the answered ACP version against its accepted range (A2 negotiation rule). A bounded, redacted handoff memo is a good pattern for switching participants mid-conversation; its truncation should be recorded in the ledger.
**Outline delta:** EXTENDS OL-033 (cost fidelity varies by broker, not only by participant) and OL-053 (an unchecked ACP answer in a second implementation).

## 11. OpenHands app and SDK: disposition by reference, plus the two items P8 left open

### 11.1 Disposition from P8's refresh rows (by reference)

P8 re-verified 27 study claims at the A2 pins against the 2026-08 baselines, citing both SHAs: 16 SDK rows (`docs/research/P8_meta_harnesses.md` §4.4, R1–R16; `OpenHands/software-agent-sdk@0996c33916c2` against `OpenHands/software-agent-sdk@0c8f97aab8a2`) and 11 app rows (§5.4, R17–R27; `OpenHands/OpenHands@975441627b2c` against `OpenHands/OpenHands@2c9ba42b19c7`). They are not redone here.

| Scope | CONFIRMS | CORRECTS | STALE | P8 rows |
|---|---|---|---|---|
| SDK (§4.4) | 12 (R1–R4, R6, R8–R13, R15; three extended) | 4 (R5 fastmcp bounds, R7 no permission relay at either pin, R14 litellm bounds, R16 ACP-library bounds) | 0 | R1–R16 |
| App (§5.4) | 9 (R17, R19–R25, R27; several extended) | 2 (R18 client version, R26 ACP cap removed, floor raised) | 0 | R17–R27 |
| **Total** | **21** | **6** | **0** | 27 |

Overall disposition for OpenHands app and SDK: **CONFIRMS with corrections** (versions and dependency bounds moved; the study's "permission-request relay" for hosted ACP agents was wrong at both pins, P8 F21). Both earlier verdicts stand: the 2026-08 study's architecture claims (event tree, container workspaces, agent-server, Canvas as console) hold.

### 11.2 Dossier header for the two open items

| Field | Value |
|---|---|
| Pins | `OpenHands/software-agent-sdk@0996c33916c2` (baseline `OpenHands/software-agent-sdk@0c8f97aab8a2`); `OpenHands/OpenHands@975441627b2c` |
| Built or run | No. Static reading; two baseline blobs read with `git show 0c8f97aab8a2:<path>` |
| Window | 2026-10-21T19:17:43Z–19:20:05Z (heartbeats), about 25 reads; search pass = greps for `system_message_suffix`, `agent_launch_additions`, `usage_to_metrics` and `get_combined_metrics` over the SDK tree |

### F19 — ACP agents hosted by OpenHands do receive Canvas's runtime-services suffix, as text appended to the first prompt of the ACP session rather than as a system prompt

**Claim:** Canvas joins its `<RUNTIME_SERVICES>` block and router hint into `agent_launch_additions.system_message_suffix_append` on conversation start. The agent server passes the additions to `finalize`, which appends the text to the launched agent's `AgentContext.system_message_suffix`, a field tagged `acp_compatible`. For an `ACPAgent`, that context is rendered once at session start (`to_acp_prompt_context`, which reuses the regular agent's dynamic-suffix builder and adds a `<CUSTOM_SECRETS>` names block) and appended as a text block to the first user prompt sent to the ACP server. It is marked installed only after that turn succeeds, and the mark is persisted so that a resumed session does not receive it twice. A server test asserts that a launch addition reaches `ACPAgent`'s ACP prompt context exactly once alongside the profile's own suffix.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** App: `OpenHands/OpenHands@975441627b2c:src/api/agent-server-adapter.ts#L258-L276`, `OpenHands/OpenHands@975441627b2c:src/api/agent-server-adapter.ts#L1043-L1066`, `OpenHands/OpenHands@975441627b2c:src/api/agent-server-adapter.ts#L1085-L1088`. Server and SDK: `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/conversation_service.py#L1574-L1587`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/request.py#L115-L127`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/launch/finalize.py#L94-L97`, `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/launch/finalize.py#L147-L150`, `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/launch/finalize.py#L187-L197`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/context/agent_context.py#L83-L87`, `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/context/agent_context.py#L478-L515`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/agent/acp_agent.py#L1971-L1976`, `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/agent/acp_agent.py#L2286-L2288`, `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/agent/acp_agent.py#L2422-L2427`, `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/agent/acp_agent.py#L3590-L3604`, `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/agent/acp_agent.py#L3608-L3628`. Test: `OpenHands/software-agent-sdk@0996c33916c2:tests/agent_server/test_agent_launch_additions.py#L82-L98`.
**Retrieved:** 2026-10-21T19:17:43Z–2026-10-21T19:20:05Z
**Counter-evidence:** The suffix arrives as user-turn text, so the hosted agent may weigh it as user content rather than as system policy, and it is sent once per ACP session: if the hosted agent compacts its own history, the runtime facts can be summarised away with no re-injection. Not measured.
**Implication for the spec:** Heniochos's `hosting` should deliver deployment facts (reachable services, workspace paths, secret names) to a hosted participant through a declared channel with a recorded delivery event, not assume a system-prompt slot exists. A first-prompt block with a persisted "installed" mark is a workable ACP v1 pattern; re-delivery after the participant compacts is an open gap.
**Outline delta:** EXTENDS OL-033 (context delivery to hosted participants); answers P8's open item "whether ACP agents receive the suffix" (P8 §5.2, context/compaction row).

### F20 — Sub-agent spend does roll up into the parent's `ConversationStats`, but only when each child run ends, so a budgeted parent can be overrun by up to its cap per child before it notices

**Claim:** Both delegation paths copy each child's cumulative metrics into the parent's `conversation_stats.usage_to_metrics` under a per-child key (`task:<id>` from the task manager, `delegate:<id>` from the delegate tool), replacing rather than merging, after the child finishes (the task manager in a `finally`, the delegate tool after joining its threads). The parent's budget check sums all entries with `get_combined_metrics()` after each parent step. Combined with P8 F26 (a child without its own budget gets the parent's cap value), a parent with cap C that launches N concurrent delegates can see up to about N × C of child spend arrive in one roll-up before its own check fires. The roll-up existed at the baseline too.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `OpenHands/software-agent-sdk@0996c33916c2:openhands-tools/openhands/tools/task/manager.py#L420-L440`, `OpenHands/software-agent-sdk@0996c33916c2:openhands-tools/openhands/tools/task/manager.py#L500-L508`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-tools/openhands/tools/delegate/impl.py#L369-L382`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/conversation_stats.py#L58-L62`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/impl/local_conversation.py#L737-L751`, `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/impl/local_conversation.py#L2060-L2066`. Baseline: `OpenHands/software-agent-sdk@0c8f97aab8a2:openhands-tools/openhands/tools/task/manager.py#L436-L444`, `OpenHands/software-agent-sdk@0c8f97aab8a2:openhands-tools/openhands/tools/delegate/impl.py#L366-L374`.
**Retrieved:** 2026-10-21T19:17:43Z–2026-10-21T19:20:05Z
**Counter-evidence:** A child's own cap (the parent's value, P8 F26) bounds each child, so the overrun is bounded by N × C, not unbounded. Whether the agent server also enforces a server-wide spend limit was not read.
**Implication for the spec:** Heniochos's `budget` must charge child spend to the parent envelope on every append, not at child exit, and must carve child budgets from the parent's remainder (P8 REQ-POS-1009). The paper's "metrics synced back" (Table 9, txt L1623) is accurate but hides the timing.
**Outline delta:** EXTENDS OL-033 (budget propagation); closes the remaining question of OBS-P8-004 (proposed status update in the register section).

## 12. OL-060 verdicts and OL-036 implications

### 12.1 Verdicts (compete / integrate / host)

| Project | Owning audit | Verdict | Basis | What would change it |
|---|---|---|---|---|
| cline | P11 (this note; refresh-depth audit at PIN-048) | **host + compete** | Hostable as an ACP agent that asks for every tool call in ACP mode (F14). Its published SDK competes with Heniochos's harness-plane parts as an embeddable engine, and the CLI and extension compete as products. Not an integration target: pre-1.0 packages (0.0.95), allow-by-default SDK policy (F11), no OS isolation (§8.2 C8) | A 1.0 SDK with deny-by-default policies would make `@cline/agents` a candidate `kernel` alternative behind Heniochos parts |
| mini-swe-agent | P11 (this note) with E3 | **integrate as the control arm; host as a subprocess participant; does not compete** | Unchanged since the 2026-08 baseline (F15); typed exits and fail-closed cost (F16); SWE-bench output format; no protocol surface, so hosting is a CLI/YAML adapter, not ACP (§9.4 protocols row) | A protocol surface (ACP or app-server) would allow ACP hosting |
| goose | P9 (verdict host + compete) and P11 (broker role) | **confirms P9: host + compete**; as a broker it also competes with `hosting` | ACP v1 agent (P9 F28); its ACP-client providers broker Claude Code, Codex and others, by default in bypass modes (F17, F18) | – |
| OpenHands app + SDK | P8 (verdict compete + host) and P11 (refresh) | **confirms P8: compete (SDK harness, Canvas console) + host the native agent through the Agent Server** | P8 §11; refresh tally 21 CONFIRMS / 6 CORRECTS (§11.1); runtime suffix reaches hosted agents (F19); child spend rolls up at child exit (F20) | P8's trigger (a permission relay in `ACPAgent`) still stands |

### F21 — OL-060 verdicts for cline and mini-swe-agent, with confirmations for goose and OpenHands

**Claim:** cline is host + compete; mini-swe-agent is integrate (control arm) + host (subprocess) and does not compete; goose (host + compete, P9) and OpenHands (compete + host, P8) are confirmed with the broker and refresh evidence of this note.
**Status:** VERIFIED (each verdict rests on findings verified at the pins)
**Evidence class:** derivation (from F11–F20 and the P8 and P9 verdicts)
**Evidence:** §12.1 table and the findings it cites.
**Retrieved:** derived 2026-10-21T19:22:21Z from findings read 2026-10-21T19:02:18Z–19:20:05Z
**Counter-evidence:** cline's verdict rests on a refresh-depth audit with four slices partial (§8.3); a deeper audit could move it toward integrate if `@cline/agents` proved cleanly embeddable.
**Implication for the spec:** H1/H2 should plan ACP adapters for cline and goose (both hostable over ACP v1, cline with real approval relay) and a CLI/YAML adapter for mini-swe-agent; E3 uses mini-swe-agent as the control arm.
**Outline delta:** Discharges OL-060 for cline and mini-swe-agent (A1 coverage rows "compete/host verdict" and "control-arm verdict"); CONFIRMS the goose and OpenHands verdicts.

### F22 — OL-036: the paper's own scaffold shows which Heniochos parts a hand-rolled harness would adopt first: budget, authority, context, sandbox and, for platforms, hosting

**Claim:** A hand-rolled loop of the paper's shape (F9) needs exactly five things it gets wrong or omits, and each maps to one standalone Heniochos part that does not need the kernel: typed limits and tri-state cost (`budget`; mini-swe-agent shows the mechanism in a few lines, F16); deny-by-default decisions with modes as presets and a non-overridable floor (`authority`; cline and goose show the cost of allow-by-default, F11, F17); threshold compaction that keeps tool-call pairs and has an overflow path (`context`; cline's deterministic overflow fallback, §8.2 C11); command execution behind a swappable handle with an environment allowlist (`sandbox`; mini-swe-agent's environment classes and Pi's Operations seam, §4 row 7); and, for anyone driving another agent, an ACP client that relays permissions and keeps reported usage (`hosting`; F17–F19). Instruction discovery and skills (`instructions`) and edit contracts (`tools`) are the next tier.
**Status:** UNVERIFIED (a design derivation; no adoption evidence exists yet)
**Evidence class:** derivation
**Evidence:** The argument is written out above, from F9, F11, F16, F17–F19 and §4. It rests on the paper's recommendations R1, R7, R9–R11 and R18 (§5) and on A3 F10 and F11 (library-not-framework; `budget`, `authority` and `hosting` as standalone-required).
**Retrieved:** derived 2026-10-21T19:22:21Z
**Counter-evidence:** Framework aversion (F3) means builders may copy these mechanisms rather than import them; a part that is easy to copy in a dozen lines (cheap caps) may never be adopted as a dependency.
**Implication for the spec:** K7 and U1 should test standalone adoption first on `budget`, `authority`, `context`, `sandbox` and `hosting`, each with a conformance kit that runs against a 100-line loop like the paper's scaffold (REQ-POS-1305).
**Outline delta:** EXTENDS OL-036 (an adoption order and a test harness for it); supports A3 F11.

## 13. Discovered projects (OL-013)

Time spent: about 6 minutes (2026-10-21T19:20:43Z–19:22:21Z for forge metadata, after candidates were taken from the paper's landscape table, txt L492-L509, and reference list). Forge metadata from `git ls-remote https://github.com/<repo>.git HEAD` and `gh api repos/<repo>` at 2026-10-21T19:22:14Z–19:22:21Z. Self-descriptions are the paper's (`paper`) and are not source-verified.

| Project | repo@sha (HEAD at probe) | Reported licence | Role (source) | Suggested owner |
|---|---|---|---|---|
| Trae Agent | `bytedance/trae-agent@e839e559ac61` | MIT (last push 2026-02-05) | "Research-friendly Python CLI agent" (paper Table 2, txt L505) | P12 (screen; possibly E-series as a second research baseline) |
| Crush | `charmbracelet/crush@17fccc0c6d42` | NOASSERTION (licence boundary to be read) | "Go-native, LSP-aware TUI; ex-opencode (Go) lineage" (paper Table 2, txt L502) | P12 (screen; licence read required, CONVENTIONS §8.6) |
| Kimi CLI | `MoonshotAI/kimi-cli@9ab1286b8fe4` | Apache-2.0; **archived** per forge at probe | "Skills, MCP, 'agent swarm' parallelism" (paper Table 2, txt L504) | P12 (record as archived; landscape names "Kimi Code") |
| Continue CLI | `continuedev/continue@5522c6f44ca0` | Apache-2.0 | "Multi-surface (IDE+CLI); local/privacy focus" (paper Table 2, txt L508) | P12 (screen) |
| Claw Code | not probed | – | "Self-described clean-room Python/Rust reimplementation of Claude Code" from the March 2026 source exposure (paper txt L479-L481; Table 2 txt L501) | **Do not audit pending an operator ruling** (Open question 2) |
| aider-ce | not probed | – | Community fork continuing Aider's architectural development (paper txt L483-L484) | P12 (screen if Aider remains in scope; A2 PIN-050 is maintenance-mode Aider) |
| Rombaut, "Inside the Scaffold" (arXiv 2604.03515) | paper | – | Source-code taxonomy of 13 open-source scaffolds (paper §3.3, txt L414-L424) | P12 (reading lead; secondary) |
| Lin et al., Agentic Harness Engineering (arXiv 2604.25850) | paper | – | Automated harness evolution with component ablations (paper txt L400-L403; txt L2478-L2483) | I-series / E2 (reading lead for `improve`) |
| SkillProbe (arXiv 2603.21019) and Skilldex (arXiv 2604.16911) | paper | – | Skill-marketplace security audit; a skills package manager (paper txt L2272-L2274; refs [88], [89]) | S5 / K5 (reading leads for `trust`) |

## Question coverage

| # | Unit question or deliverable (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | The paper's 13 observations, 29 patterns, 18 recommendations and the ∼90-line scaffold | §3 (13 observations), §4 (29 patterns), §5.1 (18 recommendations), F9 (scaffold) | answered |
| Q2 | Evidence on framework aversion, deterministic retrieval, skills vs MCP, ACP's hosting role and policy-to-configuration migration, and its strength | §6, F3–F7 (with F2 on count reliability and F8 on Claude Code evidence) | answered |
| Q3 | Which 2026-08 study findings the paper confirms, extends or contradicts | §7 table D1–D17, F10 | answered |
| Q4 | Refresh cline (incl. the SDK auto-approve claim), mini-swe-agent, OpenHands app and SDK, and goose (broker role) at the A2 pins, starting from A4 §3.1 | §8 (cline: 10 CONFIRMS / 3 CORRECTS / 0 STALE; F11 confirms the landscape claim), §9 (mini-swe-agent: 13 / 0 / 0), §10 (goose broker: 4 / 1 / 0), §11 (OpenHands: 21 / 6 / 0 by reference to P8, plus F19, F20). A4 rows used: S-05–S-07 (goose, routed to P9 except S-07's broker half, §10 G4), S-10 (cline versions, §8 C1), S-13 (mini-swe-agent, F15), S-09 (OpenHands, via P8) | answered (cline slices partly at refresh depth, §8.3) |
| D1 | Structured digest: observations, patterns, recommendations → Heniochos implication | §3, §4, §5.1 | answered |
| D2 | Delta table against the 2026-08 study | §7 | answered |
| A1 | Full text read (HTML or PDF) or explicitly INACCESSIBLE | F1; §0 (the converted HTML read from title block to end of Appendix A; figures not read) | answered |
| A2 | Each recommendation dispositioned adopt / adapt / reject / not-applicable | §5.1: adopt 12, adapt 6, reject 0, not-applicable 0 | answered |
| A3 | cline, mini-swe-agent, OpenHands app+SDK and goose (broker) each CONFIRMS / CORRECTS / STALE, citing both SHAs | §8.2, §9.2, §11.1, §10.2 (overall: cline CONFIRMS with corrections; mini-swe-agent CONFIRMS; OpenHands CONFIRMS with corrections; goose broker CONFIRMS with one correction) | answered |
| OL-001 | Compete with the named harnesses | §12.1 verdicts for cline, mini-swe-agent, goose, OpenHands | answered for these four |
| OL-013 | Discover missed projects | §13 (nine leads, about 6 minutes) | answered |
| OL-036 | Parts adoptable by a hand-rolled harness without the kernel | F22, F9, §5.1 | answered (as a derivation; UNVERIFIED until K7/U1) |
| OL-060 | Verdicts recorded | F21, §12.1 | answered |
| OL-070 | Use the 2026-08 study, treat it as stale, refresh what the spec relies on | §7, §8–§11 | answered |

## What I did not examine

1. **Figures 1–7 of the paper** (images; pandoc renders them empty). Captions and surrounding prose were read; no claim depends on a figure. Out of scope (no figure-only content is cited).
2. **The paper's cited sources** (Anthropic's four engineering articles, AHE, HARBOR, Rombaut, CodeRAG-Bench, SkillProbe, Skilldex and others). Not fetched; the paper's characterisations are cited as the paper's. Reading leads are in §13 for P12, I-series, E2, S5 and K5.
3. **Per-system paper claims for Claude Code, Codex, Gemini CLI, Mistral Vibe, Hermes, Pi, OpenCode, OpenClaw and Aider at code.** Not re-read here: Codex and Gemini CLI belong to P6 and P4/P4r1 (and S1 for sandbox defaults), Hermes to P9, Pi and OpenClaw to P3, OpenCode to P4. Claude Code is docs-only (F8). Deferred to those units; F10 lists the market-level claims that depend on them.
4. **Aider (PIN-050) and Mistral Vibe (PIN-051) screen pins.** Not needed by any finding. Out of scope for this note (screen pins were listed as optional).
5. **cline slices at refresh depth:** system-prompt assembly (`sdk/packages/shared/src/prompt/system.ts`, `user-instruction-config-loader.ts`) deferred to K2; tool-input validation (`normalizeJsonLikeStringsForSchema`) deferred to K3; session stores (`session-manifest-store.ts`, `conversation-store.ts`, `atomic-file.ts`) deferred to H2 if cline is hosted; plugin loader, signing and provenance deferred to K5; telemetry exporter wiring deferred to T1 (§8.3). Also not traced: whether hooks, plugins or the hub can execute tools outside the runtime's approval path. Observation obligation OBS-P11-002.
6. **cline's JetBrains path, hub command surface, cloud sessions and desktop app.** Out of scope for the refresh (no study claim this note relies on).
7. **goose outside the broker role** (loop, compaction, recipes, server role, background sub-agent removal): covered by P9 at the same pin; `configure_subprocess` and the desktop/TUI dependence on ACP `_meta` extensions (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/04-goose.md#L148-L148`) were not read. Deferred to H1 (participant confinement) and P9's existing record.
8. **OpenHands beyond the two open items** (taken by reference from P8), and whether the Agent Server enforces any server-wide spend limit. Deferred to T3 (budget) with OBS-P8-004 now answered for roll-up timing (F20).
9. **Live behaviour of every hosting claim** (cline's approval relay under a denying host, goose's bypass defaults, OpenHands's first-prompt suffix surviving participant compaction). Nothing was built or run. Observation obligations OBS-P11-001 and OBS-P11-002 (H1 spikes).
10. **Which MCP revision cline's official-SDK path and which ACP revision cline's `@agentclientprotocol/sdk` ^0.16.1 negotiate.** Not read (the values live in the SDK packages, not in the repo). Deferred to K3 and H2.
11. **The 2026-08 study files beyond `12-final-synthesis.md`, `04-goose.md` (ACP passages), `07-mini-swe-agent.md` and `08-cline.md`**, with `05-openhands.md` taken through P8. `README.md`, `00-scope.md` and `02-comparison-matrix.md` were not re-read; A4 cites them and this note relies on none of their lines. Out of scope.
12. **Claw Code.** Deliberately not probed or read; see Open question 2.
13. **Discovered projects** (§13) were not screened beyond forge metadata. Deferred to P12.

## Open questions

1. **Landscape addendum (operator → proposed §Q row).** Should the landscape be amended, from the full read, to: (a) qualify §3.1's paper bullet "Agent Skills lead MCP in adoption (9/11 vs 8/11)" as a one-system margin that rests on Pi (F5); (b) qualify "behavioural policy migrated from prompt prose into configuration": the paper's flagship flag is retired in its own July snapshot, and the evidence is two vendors (F7); (c) note that the paper's "six of eleven ship ACP" counts Gemini CLI inconsistently (F2 item 3); and (d) reword §3.2 gap 3 to say that pattern-based blocking of injected context exists (Hermes, paper-level) while capability or IFC-based blocking does not (F10, D8)? Proposed row: "Q-P11-a: Apply landscape addendum from P11 F5, F7, F2(3) and F10/D8 (wording qualifications; no change of direction)."
2. **Claw Code (operator → proposed §Q row).** The paper describes Claw Code as a "self-described clean-room derivative" of the March 2026 Claude Code source exposure (txt L479-L481). Q-27 forbids workers from reading a circulated or leaked snapshot but admits third-party publications' reports. Is a public reimplementation derived from the leak readable by workers (as code or docs), or excluded like the snapshot? This note did not read it. Proposed row: "Q-P11-b: May program workers read or audit Claw Code (claw-code.codes), a public reimplementation derived from the leaked Claude Code snapshot? Recommended: no; treat as the snapshot under Q-27."
3. **OBS-P8-004 status (coordinator).** F20 answers the remaining question (child spend rolls up at child exit). Proposed register update in the observation-obligations block below; T3 still owns the budget design.
4. **Deeper cline audit (unit).** If H2 plans to host cline, should H2 complete the partial cline slices (§8.3), especially whether hooks or plugins bypass the approval path? Resolver: H2 (with OBS-P11-002).
5. **Codex and Gemini CLI sandbox defaults (unit).** The paper describes both as native three-platform sandboxers (D5, D6) but does not state Gemini CLI's default. Resolver: S1 and P4r1/P6.

## Spec requirements emitted

- REQ-POS-1300 — Every Heniochos loop composition (kernel, reference agent) ends each run with a typed terminal reason (completed, submitted, step limit, cost limit, wall-clock limit, consecutive malformed responses, aborted, failed with error class), checks limits before each model call, and records the reason in the ledger. · fixture-verified · C0 · F9, F16, F11
- REQ-POS-1301 — The `context` compaction service never separates a tool call from its result when it drops or summarises history, and has a reactive path on a provider context-overflow error that does not depend on a further successful model call. · fixture-verified · C0 · F9, F11 (§8.2 C11)
- REQ-POS-1302 — The `authority` default floor denies `git push`, force-push and history rewrite unless an explicit grant allows them, and no runtime input (prompt content, tool output, mode switch) can lower the floor. · fixture-verified · C0 · F7, §5.1 R11
- REQ-POS-1303 — `authority`, when adopted standalone, treats any tool without an explicit policy as requiring a decision, and denies when no decision is available; allow-by-default is an explicit, recorded configuration. · fixture-verified · C0 · F11, F17
- REQ-POS-1304 — Each `hosting` adapter declares a map from Heniochos authority modes to the participant's own session or permission modes, defaults to the participant's non-bypass mode, and launches the participant inside `sandbox` with an explicit environment allowlist (not the host environment). · fixture-verified · C0 · F17, F14, F16 (permission routing itself is P8 REQ-POS-1001)
- REQ-POS-1305 — Each standalone-required part (`budget`, `authority`, `context`, `sandbox`, `hosting`) ships a conformance kit that runs against a minimal hand-rolled loop of about 100 lines with no kernel. · fixture-verified · C0 · F22, F9
- REQ-POS-1306 — Read-only and plan modes are structural: write tools are removed, and any shell runs under a sandbox profile with a read-only workspace; a command blacklist or prompt text alone does not satisfy the mode. · fixture-verified · C0 · F12, §5.1 R9
- REQ-POS-1307 — `hosting` delivers deployment facts (reachable services, workspace paths, available secret names) to a participant through a declared channel, records each delivery as a ledger event, and marks whether the participant has compacted since the last delivery. · fixture-verified · C1 · F19
- REQ-POS-1308 — C0 ships no vector index over code. A code-retrieval part may be added only after a recorded experiment shows improvement over ripgrep plus tree-sitter on a held-out task set. · engineered · C0 · F4, §5.1 R8, R16
- REQ-POS-1309 — `instructions` discovers SKILL.md bundles (at least `.agents/skills/`) with metadata-only loading and on-demand bodies, supports path- and requirement-based activation, and loads foreign context-file conventions (for example CLAUDE.md, `.cursorrules`) only through a `trust` decision, recording each loaded file's provenance. · fixture-verified · C1 · F5, §5.1 R6, R14
- REQ-POS-1310 — The `expose` composition ships an ACP agent server so a Heniochos agent can be driven by editors, hosts and meta-harnesses. · fixture-verified · C1 · F6, §5.1 R13
- REQ-POS-1311 — `tools` offers the edit contract as a per-model-profile choice: exact unique-match replacement by default, an opt-in drift-tolerant cascade, and no line-number-addressed edits. · fixture-verified · C1 · §5.1 R5, F11 (§8.2 C5)

## Proposed register entries

**sources.csv**

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-P11-001,https://arxiv.org/html/2609.00006,"Harness Engineering: Anatomy, Architecture, and Evolution of Coding Agents — A Source-Code Study of Eleven Systems",arXiv (Barbaste; Darrigol; Vu; Wiltberger),2026-10-21T18:24:07Z,arXiv 2609.00006v1 (15 Jul 2026; CC BY 4.0); saved copy sha256 ba3140e284efa88e96fdeb8fc628ef1daa137a8ada94f0c17393c8b8173fa84f,paper,"Source reading only, no runtime measurement; no line-number citations by design; Claude Code analysed from a circulated snapshot (Q-27: corroboration needed if load-bearing); inventory counts internally inconsistent in places (P11 F2); drafted with AI assistance per its disclosure; figures not read"
SRC-P11-002,https://peps.python.org/pep-0492/,PEP 492 – Coroutines with async and await syntax,Python Software Foundation,2026-10-21T18:56:34Z,Final (Python 3.5),official-docs,Used only for the StopIteration-in-coroutine rule in the P11 F9 derivation
SRC-P11-003,https://github.com/bytedance/trae-agent,Trae Agent (forge metadata),GitHub,2026-10-21T19:22:14Z,bytedance/trae-agent@e839e559ac61bdd0e057c375dd1dee391fee797d,official-docs,"Discovery lead only (git ls-remote HEAD; gh api licence MIT, last push 2026-02-05); role per the paper's landscape table, not verified"
SRC-P11-004,https://github.com/charmbracelet/crush,Crush (forge metadata),GitHub,2026-10-21T19:22:14Z,charmbracelet/crush@17fccc0c6d4289f159384d3aaa7315ef1f71015b,official-docs,"Discovery lead only; forge licence NOASSERTION (licence files not read); role per the paper's landscape table"
SRC-P11-005,https://github.com/MoonshotAI/kimi-cli,Kimi CLI (forge metadata),GitHub,2026-10-21T19:22:14Z,MoonshotAI/kimi-cli@9ab1286b8fe4e6bcd116949a27ce5e0ac3389c82,official-docs,"Discovery lead only; forge reports Apache-2.0 and archived=true at probe"
SRC-P11-006,https://github.com/continuedev/continue,Continue (forge metadata),GitHub,2026-10-21T19:22:14Z,continuedev/continue@5522c6f44ca0ac3528b37244818fbfa39b5af470,official-docs,"Discovery lead only; forge reports Apache-2.0; role per the paper's landscape table"
```

**findings.csv**

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P11-001,P11,info,"arXiv 2609.00006v1 read in full (title block to Appendix A); source-reading study of eleven harnesses plus Omnigent; no runtime measurement, no line citations, AI-assisted",open,F1,P11 (record),docs/research/P11_eleven_system_study.md#f1
FND-P11-002,P11,minor,"The paper's counts and cross-references disagree with its own text in at least seven places (100- vs 50-line loop; ACP six-count; retired codex_git_commit flag; 82-line scaffold called 90); use its inventory claims as approximate",open,F2,"O1, X3 (do not rest requirements on one-system margins)",docs/research/P11_eleven_system_study.md#f2
FND-P11-003,P11,info,"Framework aversion strongly evidenced (no framework import across ~4M lines, checked twice); explanation is argument; supports library-not-framework",open,F3,"A3 F10, OL-052, X5",docs/research/P11_eleven_system_study.md#f3
FND-P11-004,P11,info,"Zero vector retrieval over code at the paper's pins; sufficiency argument unmeasured; C0 ships no code vector index",open,F4,"REQ-POS-1308, OL-050",docs/research/P11_eleven_system_study.md#f4
FND-P11-005,P11,minor,"'Skills overtook MCP' rests on one system (Pi); landscape §3.1 bullet should be qualified",open,F5,landscape addendum via proposed §Q row,docs/research/P11_eleven_system_study.md#f5
FND-P11-006,P11,info,"ACP hosting role exists in at least three hosts; hosting as shipped gives no permission control (OpenHands, goose)",open,F6,"H1, H2, REQ-POS-1310",docs/research/P11_eleven_system_study.md#f6
FND-P11-007,P11,minor,"'Policy migrated from prompt prose to configuration' is thin: two vendors, and the flagship flag is retired in the paper's own snapshot; landscape §3.1 bullet should be qualified",open,F7,landscape addendum via proposed §Q row,docs/research/P11_eleven_system_study.md#f7
FND-P11-008,P11,info,"Paper's Claude Code findings are snapshot-based; none is load-bearing here; any later reliance needs public docs or H1 measurement (Q-27)",open,F8,"H1, K-series",docs/research/P11_eleven_system_study.md#f8
FND-P11-009,P11,minor,"The paper's minimum-viable-harness scaffold has defects (StopIteration in a coroutine, orphaned tool results on compaction, unpriced cost as zero, parameterless tool schemas)",open,F9,"K1, reference-agent (REQ-POS-1300, REQ-POS-1301)",docs/research/P11_eleven_system_study.md#f9
FND-P11-010,P11,minor,"Against the 2026-08 study the paper confirms structural claims and corrects three market-wide negatives; gap 3 wording should distinguish pattern-based blocking (exists, Hermes) from capability/IFC blocking",open,F10,landscape addendum via proposed §Q row,docs/research/P11_eleven_system_study.md#f10
FND-P11-011,P11,major,"cline SDK auto-approves any tool without an explicit policy and the CLI defaults to auto-approve all tools (both pins); landscape cline row CONFIRMED",open,F11 (code at both pins),"S3/K-series authority (REQ-POS-1303)",docs/research/P11_eleven_system_study.md#f11
FND-P11-012,P11,minor,"cline plan mode now blocks file-editing shell commands by a self-described incomplete blacklist (CORRECTS the study)",open,F12,REQ-POS-1306,docs/research/P11_eleven_system_study.md#f12
FND-P11-013,P11,minor,"The study's 'cline SDK MCP client is stdio-only' was wrong at its baseline; remote transports use the official SDK; the stdio path pins 2024-11-05",open,F13,"K3 (OL-053)",docs/research/P11_eleven_system_study.md#f13
FND-P11-014,P11,info,"cline in ACP mode requires approval for every tool and relays it as session/request_permission (both pins)",open,F14,"H1, H2",docs/research/P11_eleven_system_study.md#f14
FND-P11-015,P11,info,"mini-swe-agent unchanged since the 2026-08 baseline for every relied-on file; 13 study claims confirmed",open,F15,"E3 (control arm)",docs/research/P11_eleven_system_study.md#f15
FND-P11-016,P11,minor,"mini-swe-agent shows typed exit statuses and fail-closed pricing; its local environment passes the whole host environment to commands",open,F16,"T3 budget, S-series sandbox (REQ-POS-1300, REQ-POS-1304)",docs/research/P11_eleven_system_study.md#f16
FND-P11-017,P11,major,"goose as broker defaults to Auto: hosted Claude Code/Codex run in bypass modes and every request_permission is auto-allowed; approval modes relay to goose's user",open,F17 (code at both pins),"H1 hosting (REQ-POS-1304; P8 REQ-POS-1001)",docs/research/P11_eleven_system_study.md#f17
FND-P11-018,P11,minor,"goose broker records tokens only from hosted agents, offers ACP v1 without checking the reply (was LATEST at baseline), and has a new bounded handoff memo",open,F18,"H1, K3",docs/research/P11_eleven_system_study.md#f18
FND-P11-019,P11,info,"OpenHands ACP agents receive Canvas's runtime-services suffix as first-prompt text, marked installed after a successful turn",open,F19,"H1 (REQ-POS-1307)",docs/research/P11_eleven_system_study.md#f19
FND-P11-020,P11,minor,"OpenHands sub-agent spend rolls up into the parent's ConversationStats only at child exit; parent can be overrun by up to its cap per child before its check (answers OBS-P8-004)",open,F20,"T3 budget (P8 REQ-POS-1009)",docs/research/P11_eleven_system_study.md#f20
FND-P11-021,P11,info,"OL-060 verdicts: cline host + compete; mini-swe-agent integrate (control arm) + host (subprocess); goose and OpenHands verdicts confirmed",open,F21,"coordinator (named-project-coverage), H1, E3",docs/research/P11_eleven_system_study.md#f21
FND-P11-022,P11,info,"OL-036 adoption order derived: budget, authority, context, sandbox, hosting first, each with a kit against a ~100-line loop",open,F22 (derivation; UNVERIFIED),"K7, U1 (REQ-POS-1305)",docs/research/P11_eleven_system_study.md#f22
```

**observation-obligations.csv**

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P11-001,"Does a hosted ACP participant (Claude Code via claude-agent-acp) retain deployment facts delivered in its first prompt after it compacts its own history, and can the host detect the compaction?",H1,H1 spike,"Measured spike (toy task forcing compaction, N>=3, API-key credentials per CONVENTIONS §9.4) recording whether the facts are still used after compaction",REQ-POS-1307 acceptance,H1,open
OBS-P11-002,"When cline runs in ACP mode under a host that denies session/request_permission, is the tool call blocked; and can hooks, plugins or the hub execute tools outside the runtime approval path?",H1 with H2,H1 spike,"Measured spike (N>=3) plus a code read of cline hook-file-hooks.ts, plugin-registry.ts and hub session handlers at the then-current cline pin",F14 host verdict; REQ-POS-1304 acceptance,"H1; H2",open
OBS-P11-003,"Has cline changed the SDK default for tools without a policy, or the CLI's default auto-approve, at a release after the A2 pin?",X5,After wave 3 and before O1,"delta-check on cline/cline; re-read sdk/packages/agents/src/agent-runtime.ts resolveToolPolicy and apps/cli/src/main.ts at the then-current pin",landscape cline row; REQ-POS-1303 rationale,X5,open
OBS-P8-004,"Does sub-agent spend in the OpenHands SDK roll up into the parent ConversationStats? (status update proposed by P11 F20: yes, at child exit, as task:<id>/delegate:<id> entries replaced not merged; the parent's budget check sums them after its next step)",P11 with T3,P11 start,"P11 F20 code read at OpenHands/software-agent-sdk@0996c33916c2 and baseline 0c8f97aab8a2",REQ-POS-1007 and REQ-POS-1009 evidence,"T3",closed
```

**resource-log.csv**

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
P11,elapsed_minutes,42,,actual,"Two P11 workers per docs/planning/work/P11/progress.md: first worker 2026-10-21T18:22:50Z-18:27:47Z (about 5 min; fetch, pandoc conversion, paper read) then cancelled; recovery worker 2026-10-21T18:50:58Z-19:27:19Z (37 min; paper re-read, note, cline, mini-swe-agent, goose and OpenHands refreshes, checks)",2026-10-21T19:27:19Z
P11,inference_usd,,USD,not-measured,P11 worker sessions (first and recovery); no paid API calls; host inference not metered; blank is unknown never zero,2026-10-21T19:27:19Z
```
