# P12 — Positioning synthesis, differentiation thesis and gate G1 readout

**Stream:** P · **Kind:** gate
**Researched:** 2026-10-21
**Author:** P12 worker (fresh-context subagent, synthesize-spec mode=run)
**Ledger rows covered:** P12
**Allocated REQ range:** REQ-POS-1400 … REQ-POS-1499
**Pins:** no new repository pins. Every incumbent statement rests on the accepted wave-1 notes and the pins they cite (A2 manifest `docs/research/A2_artifacts/repo-pins.csv`, plus the superseding rows those notes proposed). Registers were read at HEAD 67ad271 (`docs/planning/registers/findings.csv`, last row per id authoritative). One new web source: three Agno documentation pages fetched to answer OBS-P10-003 (SRC-P12-001, vendor-claim).
**Confidence overall:** medium — every comparison rests on accepted, spot-checked wave-1 findings, but the synthesis is static (no spike), several matrix rows are screen or docs-only depth (Claude Agent SDK, Zed, Strands TS, ADK, Agno), T2/T9 feasibility waits on S1, T4 on the H1 spike, and incumbents move monthly

## 0. Scope and method

- **Unit.** P12 is the wave-2 gate unit. It synthesizes the sixteen accepted prerequisite notes (A1, A3, A4, P1, P1r1, P2, P3, P4, P4r1, P5, P6, P7, P8, P9, P10, P11) into: an assessment of six working hypotheses (§2); the differentiation thesis tested against eighteen incumbents (§3); marks for theses T1–T10 (§4); a verified overlap matrix that replaces the landscape's §4 cells (§5); a refreshed own / adapt / integrate stance per layer mapped to A3 parts (§6); the OL-060 / OL-061 consolidation and the P12-owned load-bearing claims (§7); the OL-062 discovered-project register (§8); non-goals and the remaining ecosystem pieces (§9); and the G1 operator readout for Q-21 (§10). The accepted R1 note is used for thesis T1 only. S1 (local sandbox) is still in progress and is not cited; every T2/T9 dependency on it is marked *pending S1*.
- **Method.** For each note I read the header and scope, the summary, the slice or screen tables, the finding headings, the steal / avoid / integrate list, the OL-060 / OL-061 verdict table, the discovered-projects table and the closing sections. Finding bodies were opened only where a comparison, matrix cell or recommendation rests on them. Citations take the form `docs/research/<note>.md` F<n> (or a section anchor). No code was re-read, so this note makes no code citations; every incumbent fact is the cited note's finding at that note's pin.
- **Registers.** In `findings.csv` the last row per id is authoritative. Spot-check errata applied where relied on: FND-P1-010 (Mastra experiment-family foreign keys), FND-P1r1-007 (bail path), FND-P2-015 (DSH per-call `maxTokens`), FND-P3-015 (pi `terminate` is a hint; OpenClaw namespace move in 2026.5.12), FND-P4r1-011 (Kilo has durable prompt admission), FND-P5-010 (Deep Agents middleware order), FND-P6-014 (Claude budget overshoot includes running subagents; `dontAsk` exception), FND-P7-013 (`HarnessV1` credential brokering is a recommendation with a forwarding fallback), FND-P8-018 (baseline range only), FND-P11-023 (OpenHands delegate-tool children have no budget cap). The Q-33 record (`docs/planning/reviews/Q33_completeness_check.md`) is used to read P1–P6 `partial(timebox)` rows as `partial(not read; deferred)`.
- **Landscape.** `docs/0_landscape_and_scope.md` is a map only. It is never cited for an incumbent comparison. Its dated Addenda (Q-29, Q-31, Q-36, Q-37, Q-39) are accepted corrections; §5 here re-derives every cell from wave-1 notes and supersedes the §4 matrix.
- **Rulings applied.** Q-34: Helix is positioning-only (compete, possibly host, never a dependency; nothing copied). Q-35: copying from OSI code carries its licence's obligations (relevant to Zed's GPL crates, P8 §7.1). Q-40: public leak-derived reimplementations are ordinary public repositories and their claims about the closed product are paper-level; no unit has read one, and P12 does not. Q-21 to Q-23 stay gated: §10 asks Q-21 and never answers it.
- **Evidence classes.** Most findings here are `derivation` over verified wave-1 findings: the argument is written out and each step cites a note. Where a step rests on vendor documentation in the source note, the class is carried through.
- **Confidentiality.** `local-only-docs/` was not needed and not read for this unit.

## 1. Summary

- **Hypotheses (§2).** Q-1 persona **holds, sharpened**: the primary adopter takes parts (sandbox, authority, budget, ledger, hosting) with or without the kernel; researchers and evaluators remain the unclaimed differentiating audience (F1). Q-2 framing **holds in structure, with its differentiator reworded**: hosting is common, so the hosted element differentiates only as governed hosting, and the claim is the conjunction of four legs (F2). Q-4 **holds**, with two rules: product defaults live in compositions, and any hook the product needs becomes a public seam (F3). Q-10 **holds, refined**: the two first-class adapters are Codex app-server and the Claude Agent SDK, with a generic ACP client as the declared-fidelity breadth path (F4). Q-12 **holds for coding**; research fits as a second composition at C1 (F5). Q-13 **holds** with P10's sharper wording (F6).
- **Differentiation (§3).** Against the eighteen required incumbents and the further rows in §3.2–§3.4 (Strands TS, Google ADK, OpenClaw, opencode, Kilo, Gemini CLI, cline, Zed, Helix and the Python frameworks), the thesis is **defensible only as the conjunction** of one record, default-on enforcement for native and hosted runs, standalone parts and governed hosting. No incumbent ships more than one leg fully, but every leg is at least partly shipped by someone: no project has one record feeding trace and evals; Codex and Zed's terminal tool isolate by default; pi, the AI SDK, OpenAI Agents JS and (in Python) Pydantic ship separable parts; Omnigent largely governs hosting, and Qwen Code relays every hosted permission request (F7, F8, F10, F11). Counter-evidence is carried with equal weight: at least eleven incumbents already host third-party harnesses (F2), Mastra could close two legs with a migration and a default flip, and incumbents ship monthly (F11). OBS-P10-003 is answered at docs depth: Agno's hosted harnesses keep their own permission settings (F9).
- **Theses (§4).** T1 supports (projection form; the single-store form is refuted); T2 supports the need, with feasibility pending S1; T3 supports the gap, with its value untested; T4 supports feasibility on paper but weakens as a differentiator alone; T5 and T6 support the need; T7 supports, conditionally; T8 supports weakly; T9 supports on static evidence, pending S1, L1 and R2; T10 weakens. All marks are provisional.
- **Matrix and stance (§5, §6).** The verified matrix has 31 rows plus a "One record" column. The landscape's headline (no row above five ●) holds, but more than thirty cells change, and its "not TS or closed SaaS" qualifier fails for Mastra (F12). "TS lacks an open, complete option" holds only for the conjunction (F13). The own / adapt / integrate stance holds with three changes: hosting becomes an explicit own-plus-adapt layer, authority is owned outside the harness, and model access integrates the AI SDK with a dependency caveat (F14).
- **Coverage (§7, §8).** OL-060 and OL-061 are discharged; the remaining gaps are a landscape-only harness row and two unused screen pins (F15). The discovered-project register holds 79 rows (60 routed to units, 10 to screen later, 9 out of scope), with one further hosting competitor (Multica) and four unscreened harness leads (F16).
- **Non-goals and ecosystem pieces (§9).** All six non-goals survive (F17). Accessibility, a notification seam and content-addressed assets are added; voice/realtime agents, chat-channel adapters, dedicated multimodal products and a hosted public registry are recorded as non-goals for spec 1 (F18). Five landscape statements need an addendum (F19; proposed §Q row).
- **G1 readout (§10).** Six bounded questions, each with a recommendation: G1-1 persona B (keep, sharpened); G1-2 framing B (keep the structure, conjunction wording); G1-3 product/library A (keep, plus two rules); G1-4 hosting C (two first-class adapters plus a generic ACP client with declared fidelity); G1-5 domain B (coding at C0, research at C1); G1-6 builder A (later, declarative document as source of truth). No answer is assumed.
- **Outputs.** 19 findings; REQ-POS-1400 … REQ-POS-1407; OBS-P12-001 to OBS-P12-004; one proposed §Q row (the landscape addendum). Q-21 itself is the existing gated row.

## 2. Working hypotheses Q-1, Q-2, Q-4, Q-10, Q-12 and Q-13 (OL-025, OL-081 to OL-093)

Each finding answers three questions: does the working hypothesis hold on wave-1 evidence, what is the evidence for and against it, and what evidence would change it. "Holds" means wave 1 found no evidence that overturns it; the operator confirms or revises it at G1 (§10) and again at ratification (O5).

### F1 — Q-1 persona holds, sharpened: the primary adopter takes parts, not a framework; researchers and evaluators remain the unclaimed differentiating audience

**Claim:** The working hypothesis (teams building agent products on an SDK; harness researchers and evaluators as the differentiating audience; a reference coding agent as dogfood) survives wave 1, provided "building on an SDK" is read as "adopting library parts with injected seams", because the strongest counter-evidence (framework aversion) is aimed at loop-owning frameworks and the measurement audience has no incumbent.
**Status:** VERIFIED (as a derivation over verified wave-1 findings; adoption itself is unmeasured)
**Evidence class:** derivation
**Evidence:**
1. *For the SDK-team persona, as parts adopters.* Production harnesses import provider-abstraction libraries and harness SDKs but no loop-owning framework (`docs/research/P11_eleven_system_study.md` F3; A3 F10). The parts a hand-rolled harness would adopt first are `budget`, `authority`, `context`, `sandbox` and, for platforms, `hosting` (P11 F22). Platforms do embed harness libraries: Dify's new agent runtime is built on Pydantic AI and its harness (`docs/research/P10_orchestration_platform_screen.md` F25, §8).
2. *For the researcher/evaluator differentiator.* No incumbent read has factorial experiments, matched budgets or inferential statistics; Mastra compares a mean delta against a threshold (`docs/research/P1_mastra_voltagent.md` F13; FND-P1-003). No learning-loop harness gates a self-modification on measured evidence (`docs/research/P9_learning_loop_harnesses.md` F29). Harness profiles exist without provenance or expiry (`docs/research/P5_batteries_harness_libraries.md` F15, §5.2). Harnesses are already run on benchmarks by their authors (Pydantic's Coder ships a Harbor/Terminal-Bench playbook, P5 F13).
3. *For the reference agent as dogfood.* A complete agent can be a published list of ordinary parts (Pydantic `Coder` and `Researcher`, P5 F1), and the closest TS incumbent ships a coding agent on its own platform (Mastra Code, P1 F19).
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:45:27Z (note reads)
**Counter-evidence:** (a) Framework aversion may extend to small parts: builders may copy a dozen-line mechanism instead of importing it (P11 F22 counter-evidence). (b) Products built on a published loop SDK forked it (OpenClaw and oh-my-pi from pi, `docs/research/P3_pi_openclaw.md` F17, F34, F35), so a parts persona exposes Heniochos to the same fate unless seams are stable and host-overridable. (c) The TS SDK field is crowded: Mastra, VoltAgent (P1), OpenAI Agents JS (`docs/research/P6_vendor_harness_sdks.md` F1–F11), Cloudflare Agents and the AI SDK (`docs/research/P7_ts_durable_runtimes.md` F1–F24), Deep Agents JS (P5 F14–F26), LangGraph JS (P10 F1–F10), Strands TS and Google ADK TS (P10 §4.4–§4.5). (d) LB-03 ("application builders adopt frameworks") has no measured adoption evidence in wave 1; P10 F25 is one code-level instance.
**What would change it:** a K7/U1 standalone-adoption test in which a hand-rolled loop cannot adopt `budget`, `authority` or `sandbox` without the kernel (refutes the parts reading); E2 finding that matched-budget experiments do not change decisions (weakens the researcher differentiator, T3); or evidence that platform teams hosting many third-party harnesses, not SDK builders, are the only adopters of the governed-hosting leg (would move the primary persona).
**Implication for the spec:** The persona statement should read "teams building agent products or internal agent platforms in TypeScript who adopt Heniochos parts (sandbox, authority, budget, ledger, hosting, evals) with or without the kernel; harness researchers and evaluators as the differentiating audience; the reference coding agent as dogfood". U1 and K7 keep the P3 obligations (stable seams, policy neutrality, host decision seams, a protocol boundary as a second adoption mode; P3 §4.3, FND-P3-004).
**Outline delta:** CONFIRMS OL-081 (Q-1 tested: holds, sharpened); EXTENDS LB-03 with its evidence class (vendor-claim and one inspected instance, no adoption measurement).

### F2 — Q-2 framing holds in structure but its third element must be "governed hosting", because hosting third-party harnesses is no longer unclaimed

**Claim:** "Platform body + lab differentiator + hosted-participant class" survives as a structure, but wave 1 shows that at least eleven incumbents already host third-party harnesses, so the hosted-participant element is a differentiator only as *governed* hosting (the same authority, sandbox, budget and ledger as native runs, with declared fidelity), and the defensible claim is the conjunction of the four legs, not any one of them.
**Status:** VERIFIED (as a derivation over verified wave-1 findings)
**Evidence class:** derivation
**Evidence:**
1. *Hosting is occupied.* Mastra hosts ACP, Claude Agent SDK, Cursor and OpenAI Agents harnesses as sub-agents (P1 F18, F19). Qwen Code's daemon hosts Claude Code and Codex as session agents, locally or on remote Agent Hosts (`docs/research/P4r1_gemini_kilo_completion.md` F20; FND-P4r1-006). The OpenHands SDK's `ACPAgent` runs rival harnesses as whole engines (`docs/research/P8_meta_harnesses.md` F21, F27). DeepSeek Harness drives Claude Code and Codex as subagents (`docs/research/P2_deepseek_harness_cordis.md` F18). Letta Code drives Claude Code, Codex and opencode as tools (P9 F21). goose brokers Claude Code and Codex over ACP (P11 F17). Omnigent hosts per-harness executors behind a typed contract (P8 F1–F3). Cloudflare hosts Pi, OpenCode and container CLIs (P7 F9, F10). The AI SDK ships `HarnessV1` with 11 adapters (P7 F20). MAF wraps the Claude Agent SDK (P5 F37). Agno runs Claude and Codex as services (P10 F30; §3.4 here).
2. *Hosting is ungoverned.* Pre-execution permission is the most fragile signal and most hosts switch it off: OpenHands auto-approves the first option (P8 F21), Mastra's ACP client picks the first option (P1 F18), goose runs hosted agents in bypass modes (P11 F17), DSH runs children outside its sandbox with `approvalPolicy: never` for Codex (P2 F18), Symphony auto-approves (P8 F37). Trace context never crosses the process boundary (P8 §8 break point 4). Cost breaks on credentials and pricing (P8 §8 break point 2).
3. *The lab is unoccupied* (F1 item 2). *The platform body is crowded but needed:* Q-20 makes the parts the product, and Mastra "largely has" platform feature coverage (P1 §6).
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:45:27Z
**Counter-evidence:** (a) Qwen Code's hosting relays approvals to a person and declares approval settings that cannot be weakened (P4r1 F20, §6 item 65), and Zed relays ACP permission requests to the user (P8 F45): some hosts already govern permission, so "governed" must mean more than permission relay (shared ledger, budget, sandbox and declared fidelity). (b) Omnigent comes closest on hosting governance with capability records, a conformance bench and phase-aware policies (P8 F3, F4, §9). (c) A lab-first framing (framing B in the landscape) would rest on the one leg with no incumbent, but its audience is narrow (A4's prior program stayed fixture-verified; `docs/research/A4_prior_program_lessons.md` F1).
**What would change it:** H1 measuring that hosted participants cannot reach useful fidelity under one `DecisionPoint` and ledger (refutes T4 and the governed element); an incumbent shipping one record across trace, eval and experiment plus default-on enforcement for hosted runs (removes the conjunction, T8); or E2 showing the lab adds no decision value (removes the differentiator).
**Implication for the spec:** The framing sentence becomes "a platform of parts, whose differentiator is one record and enforced safety for every run, native or hosted, with a lab (experiments, governed promotion) on that record". Every claim of novelty in the spec names the conjunction, never hosting or a closed loop alone (P1 §6 OL-037 note; REQ-POS-1400).
**Outline delta:** CONFIRMS OL-082 with revised wording; CORRECTS landscape §1 finding 5 and §5.2 item 5 reading that hosting is a gap (see F19).

### F3 — Q-4 product and library holds, with two rules wave 1 adds: product defaults live in compositions, and any hook the product needs becomes a public seam

**Claim:** "Both SDK and product; the product uses only public SDK APIs" survives, because incumbents show a complete agent can be a published list of parts and the main failure mode (forking the loop SDK) is caused by missing host decision seams, which the public-API rule turns into seam requirements.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:**
1. Pydantic AI Harness's `Coder` and `Researcher` are ordered lists of ordinary capabilities a user can rebuild piece by piece (P5 F1, §5.1 "complete agents"); no library read introduces a second runtime for the composed agent (P5 §5.1 observation 2).
2. Every addition OpenClaw made in its pi fork was a host decision point missing from pi's public seams (P3 F19, §4.3 lesson 1); both visible pi-based products forked (P3 F17, F34, F35).
3. Product-specific defaults became visible SDK "defaults" in pi (no sandbox) and OpenClaw (sandbox off) (P3 §4.3 lesson 7); Pydantic's Coder runs unrestricted commands on whatever workspace it is given (P5 F9, §6 avoid 3).
4. Incumbents ship both: Mastra Code on Mastra (P1 F19); Deep Agents on LangGraph (P5 F14); Strands `createHarness()` (P10 §4.5).
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:45:27Z
**Counter-evidence:** (a) Building and maintaining a product beside a library splits a small team (landscape risk, restated by A3 F12's 37-package cost and A3 F13's 17 C0 parts, which weakens T10). (b) The public-API-only rule slows the product when a seam is missing; OpenClaw solved that by forking (P3 F18). (c) Product harnesses ship monthly (OpenClaw's tracking cost, P3 F18; opencode's V2 rewrite, `docs/research/P4_opencode_kilo_qwen_gemini.md` F1), so the reference agent will trail them on features.
**What would change it:** X4 finding that a C0 with both a usable reference agent and standalone parts cannot fit one build round (T10); U2 finding that the reference agent needs a private hook that cannot be made a public seam.
**Implication for the spec:** Keep Q-4. Add two acceptance rules for U1/U2/K7: (1) safe defaults (sandbox on, budgets on, deny-first authority) are set by the `reference-agent` and `sdk` compositions, and parts fail closed when configuration is missing (P3 §4.3 lesson 7); (2) any hook the reference agent needs is added as a typed public seam with a dated deprecation policy, never as a private path (P3 F35; REQ-POS-325 to REQ-POS-327).
**Outline delta:** CONFIRMS OL-084.

### F4 — Q-10 hosting priority holds as "one or two first-class adapters", and wave 1 names them: Codex app-server and the Claude Agent SDK; a generic ACP client is the declared-fidelity breadth path

**Claim:** The hypothesis "host 1–2 foreign harnesses in v1" holds for first-class (high-fidelity) adapters, and wave 1 identifies the two that reach useful fidelity on paper (Codex app-server, Claude Agent SDK); the many harnesses that are hostable only over ACP v1 argue for a generic ACP client whose lower fidelity is declared rather than for more bespoke adapters.
**Status:** VERIFIED (static readings; the H1 spike owns measurement)
**Evidence class:** derivation
**Evidence:**
1. Codex app-server grades high overall: every gated action is a server request with a closed decision set, typed item notifications, `external-sandbox` to hand isolation to a host; its weak spot is no native budget (P6 §6, F12–F15, F26). The Claude Agent SDK grades high on paper: documented permission order, 33 hook events, a USD budget covering subagents; isolation only by whole-process wrap, transcript undocumented, proprietary (P6 §6, F27–F31, F35; FND-P6-014 erratum on budget overshoot).
2. ACP v1 is the hosting route for opencode, Kilo, Qwen, Gemini CLI (P4 §8; P4r1 §5), goose (P9 §8), cline (P11 F14), DSH (P2 §5), OpenClaw (P3 §5), Hermes (P9 §8) and Antigravity via the registry (P4r1 F11).
3. ACP v1 fidelity is limited: turn boundaries inferred, permission relays mostly disabled by hosts, cost by credential and pricing (P8 §8 break points 1–3). Where the agent asks, permission can be relayed: cline's ACP mode requires approval for every tool (P11 F14); Zed relays (P8 F45).
4. Two converging open hosting contracts exist to reconcile (Cloudflare `AgentHarness`, AI SDK `HarnessV1`; P7 F33), and H1's own contract already names Claude Agent SDK, Codex app-server and ACP v2.
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:45:27Z
**Counter-evidence:** (a) Because hosting is now common (F2), one or two adapters may look thin next to Qwen, Mastra or the AI SDK's eleven; the differentiator is governance, not count. (b) Managed or hosted vendor harnesses (Claude Managed Agents, OpenAI Agents API) can only be hosted as compute workers with vendor-held history (P6 F34, F36), so they cannot meet trace authority at any adapter count. (c) The Claude Agent SDK is proprietary; it can only be an optional peer dependency (P6 F35).
**What would change it:** the H1 spike (budgeted $25, meta-plan §6.4) showing either participant below useful fidelity; ACP v2 leaving its flag in the hosts that matter (agent-authoritative turn lifecycle, P8 F18, F45), which would raise the generic path's fidelity.
**Implication for the spec:** H1 plans two first-class adapters (Codex app-server, Claude Agent SDK) and a generic ACP client whose participants carry a declared fidelity record (P8 REQ-POS-1000) and default to sandbox-around-the-whole-participant (P8 REQ-POS-1010). The G1 question (§10, G1-4) asks whether the generic ACP client belongs in the same tier.
**Outline delta:** CONFIRMS OL-090 (holds, refined with named adapters).

### F5 — Q-12 domain breadth holds for coding; research holds only as a later composition, because wave 1 found the comparison machinery (hosted harnesses, benchmarks, control arm) only for coding

**Claim:** Coding is the right first domain because every hostable third-party harness, every benchmark playbook and the control arm found in wave 1 are coding-shaped, while research is cheap as a second published composition but has no wave-1 evidence of evaluation interop and adds retrieval surfaces that Heniochos integrates rather than owns.
**Status:** PARTIALLY VERIFIED (the coding side is verified across notes; the research-evaluation absence reflects what wave 1 read, and E1 has not reported)
**Evidence class:** derivation
**Evidence:**
1. Every participant H1 would host is a coding agent (P6 §6; P4 §8; P9 §8; P11 §12.1).
2. Coding benchmarks and a control arm exist: Pydantic's Coder ships a Harbor/Terminal-Bench playbook (P5 F13); mini-swe-agent is the control arm with SWE-bench output (P11 F15, F16, §12.1).
3. Research is a composition elsewhere: Pydantic's `Researcher` is a capability list (P5 F1); the batteries libraries all target "a long-running coding or research agent" on top of an existing loop (P5 §5.1).
4. Retrieval substrates are integrate-not-own (P10 F19, F27, §7.2), so a research agent adds MCP and context-source integrations with credential scoping (P10 REQ-POS-1209).
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:45:27Z
**Counter-evidence:** (a) Research agents are a common product shape (Pydantic, Deep Agents), so leaving research out narrows the persona. (b) Hermes and Letta Code show non-coding personal agents with learning loops (P9 §6), a third domain wave 1 did not test. (c) E1 (eval primitives) has not reported, so research-eval availability is untested rather than absent.
**What would change it:** E1 finding a standard research-agent benchmark with a harness-neutral runner; X4 finding headroom in C0/C1 for a second composition.
**Implication for the spec:** Coding is the C0 reference domain (U2). Research enters spec 1 as a second published composition at C1, reusing the same parts plus retrieval integrations, unless the operator prefers otherwise at G1 (§10, G1-5).
**Outline delta:** CONFIRMS OL-092 for coding; EXTENDS it with a tiering proposal for research.

### F6 — Q-13 visual builder holds: no builder in spec 1, and definitions are versioned declarative documents that the code SDK compiles to

**Claim:** "Visual builder later; agent definitions stay declarative" survives, with P10's sharper wording, because four frameworks pair code with a declarative document that needs no builder, existing builders are experimental, one-way or licence-barred, and executable configuration is a security hazard.
**Status:** VERIFIED (as a derivation over P10 §7.2 and supporting findings)
**Evidence class:** derivation
**Evidence:**
1. Declarative documents without builders: MAF YAML workflows (P10 F15), CrewAI `crewai.flow/v1` with an authoring skill (P10 F18), Haystack YAML pipelines (P10 F21), ADK Agent Config (P10 F23), Pydantic capability specs in YAML/JSON (P5 F2).
2. Builders that exist: ADK's Visual Builder is experimental, Python-only and can edit only agents it created (P10 F23); Inkeep's two-way sync needs a canonical store plus AST merge, under ELv2 terms that bar "Agent Builder" platforms (P10 F24, §4.6); MAF's DevUI is run/debug only (P10 F15).
3. Executable configuration is to be avoided: DSH's `!!js` configuration rows run code at composition time (P2 F14, §5 item 18).
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:45:27Z
**Counter-evidence:** Inkeep, ADK, Langflow, Dify and n8n all invest in visual builders, so demand exists among non-developer users (P10 §7.2 counter-evidence); Inkeep is the closest TS "builder + SDK + traces" product (P10 §6).
**What would change it:** Q-1 moving to a non-developer persona; K7 finding that the declarative document cannot express the composition model without code.
**Implication for the spec:** Keep the non-goal with P10's wording: spec 1 ships no visual builder; agent and workflow definitions are versioned, statically validated declarative documents; the code SDK compiles to the same document and an Agent Skill can author it, so a later editor edits data, not code (P10 REQ-POS-1206, REQ-POS-1214). A read-only run and graph view is U3's, not a builder.
**Outline delta:** CONFIRMS OL-093 and OL-106.

## 3. Differentiation thesis against the closest incumbents (OL-001, OL-002, OL-003, OL-037)

### 3.1 The four legs and how each comparison is scored

The thesis under test (meta-plan §4) has four legs. Each comparison below scores the incumbent on each leg at the pin its owning note audited, and records where the incumbent already ships what the landscape called a gap.

| Leg | What Heniochos claims | Thesis | How a leg is scored |
|---|---|---|---|
| **L1 one data model** | One record of a run, with shared identity, feeding durability, trace, dataset, experiment and promotion. R1 restates the feasible form as one logical, immutable, fenced ledger with derived physical projections (`docs/research/R1_ledger_prior_art.md` F24) | T1, T8 | *ships* if the incumbent's durable, trace and eval records share one identity; *partial* if two of them do; *absent* otherwise |
| **L2 enforced safety by default** | OS-enforced isolation plus capability-scoped authority on by default, for native and hosted runs alike | T2 (feasibility pending S1) | *ships* if OS isolation is on by default; *partial* if it ships opt-in or covers only some tools; *absent* if none |
| **L3 library of parts** | Each part adoptable without the kernel; composition with declared ordering; product defaults in compositions | T7 | *ships* if parts are separately adoptable with injected seams; *partial* if the library is adoptable only through its runtime or factory; *absent* for products |
| **L4 governed hosting** | Third-party harnesses run under the same sandbox, authority, budget and ledger as native runs, with declared fidelity | T4 | *ships* if the incumbent hosts third-party harnesses and routes their permissions through its own authority by default; *partial* if it hosts them without that; *absent* if it does not host |

**Verdict vocabulary.** *Defensible*: the incumbent lacks at least two legs and no single change closes them. *Defensible, narrow*: the incumbent ships or partially ships three legs, so Heniochos's difference is the conjunction and its defaults. *Contested*: the incumbent ships the conjunction or is one change away from it.

### 3.2 Batch A — TypeScript platforms and durable runtimes

| Incumbent (owning note) | L1 one data model | L2 safety by default | L3 library of parts | L4 governed hosting | Already ships what the landscape called a gap | Verdict |
|---|---|---|---|---|---|---|
| **Mastra** (P1, P1r1) | absent: workflow snapshots, spans, scores, experiments and results are separate tables joined by correlation ids; the evented engine keeps no event log and no record shares identity with traces or evals (P1 F11 with erratum FND-P1-010; `docs/research/P1r1_mastra_evented_persistence.md` F1, F8) | partial: seatbelt/bwrap wrappers, isolation `none` by default (P1 F7); FGA is EE (P1 F8) | partial: packages per concern, but the agent loop is itself a workflow and the licence boundary crosses packages (`ee/`, ELv2) (P1 F1, F2) | partial: hosts ACP, Claude Agent SDK, Cursor and OpenAI Agents harnesses as in-process sub-agents; ACP permission defaults to the first option (P1 F18, F19) | coding-agent product (Mastra Code), hosting, opt-in OS sandbox, trace → dataset capture in Studio (P1 F15, F19; landscape addendum Q-29) | **defensible, narrow**: Mastra has every component of the loop but on separate records, with isolation off and ungoverned hosting (P1 §6, OL-037 note) |
| **VoltAgent** (P1) | partial: live scores share the judged trace id; experiment records live in the closed VoltOps service (P1 F28, F20) | absent by default: isolation `none`; when enabled it reads the whole filesystem (P1 F24) | partial: MIT framework over the AI SDK loop (P1 F21) | absent: A2A server and AG-UI only (P1 §4) | replay into a new execution with lineage (P1 F25) | **defensible** |
| **Cloudflare Agents / Think** (P7) | partial: one SQLite per agent holds job queue, Tasks journal and tree Sessions; OTel GenAI projection with content off; no eval surface (P7 F1, F2, F7, F13) | partial: code runs in a capability-by-binding isolate with no network by default, but extension host lists are declared, not enforced (P7 F5, FND-P7-013); the platform is not a local OS sandbox | partial: semantics portable, but facets, isolates, Containers and the actor guarantee are platform-bound (P7 F14, §6) | partial: PiHarness and OpenCodeHarness supply storage and a wake; ContainerHarness keeps credentials outside the container; draft `AgentHarness` contract; approvals stay with in-process callbacks (P7 F9–F11, F33) | durable approvals that survive suspension; hosted foreign harnesses with egress credential injection (P7 F4, F10) | **defensible, narrow** on Cloudflare; **defensible** off it (the strongest parts do not port, P7 F14) |
| **Vercel AI SDK v7 / Workflow** (P7) | partial: Workflow event-sources each run (19 event types, spec versions) but the AI SDK core is stateless and telemetry records inputs and outputs by default with no eval surface (P7 F25, F29, F15, F22) | absent: the sandbox contract's network policy is optional and silently absent (P7 F19) | ships for model and tools: the de facto TS model/tool layer, adoptable piecemeal (P7 F15–F18, §8 "integrate") | partial: `HarnessV1` with 11 adapters including an ACP client that validates the negotiated version; credential brokering is recommended, with a forwarding fallback (P7 F20, F21, FND-P7-013); approvals stay with callbacks (P7 F33) | an open hosting contract for foreign coding agents; model-call-as-durable-step (P7 F20, F24) | **defensible, narrow**: the AI SDK is an integration target (`model`, `tools`) and a hosting competitor; it owns neither one record nor enforcement |
| **OpenAI Agents JS** (P6) | absent: own trace model exported to OpenAI by default with content; versioned `RunState` and an items-only Session store are separate; no OTel GenAI (P6 F7, F9) | absent: "sandbox" does not mean isolated; the local backend confines nothing and Docker networking is open unless set to `none` (P6 F6) | ships: `Manifest`, `SandboxClient`/`SandboxSession`, tracing processors and guardrails are separate seams (P6 F5, F8) | absent as a host: a Codex-as-tool bridge only; no ACP or A2A (P6 F11) | a harness/compute split with a portable workspace manifest and snapshots (P6 F5) | **defensible**: integrate through its seams (P6 §8) |
| **LangGraph JS / Deep Agents JS** (P10, P5) | absent in OSS: a checkpoint per superstep with no writer fence; traces and evals go to LangSmith (closed SaaS) through callbacks; no OTel or usage fields in the runtime (`docs/research/P10_orchestration_platform_screen.md` F4, F8; R1 F8; P5 F25) | partial: Deep Agents' default backend has no shell, but path rules are permissive by default and HITL is opt-in (P5 F18, F23) | partial: LangGraph is a runtime, not a harness; Deep Agents is a factory-ordered middleware stack (P10 F7; P5 F14, §5.1 observation 1) | absent as a host of third-party harnesses: async subagents are remote Agent Protocol runs of LangGraph deployments (P5 F17); ACP server role only (P5 F26) | DeltaChannel delta checkpoints now ship in LangGraph JS (beta) (P10 F6); per-model harness profiles (P5 F15) | **defensible**: LangGraph JS is the strongest open TS workflow-and-durability incumbent (P10 §2.4), but its measurement plane is closed |
| **Strands TS** (P10 §4.5, screen) | not read beyond README (tracing and evals listed) | absent by default: `NotASandboxLocalEnvironment` fills the default slot (P10 §4.5) | ships (claimed): parts plus a batteries-included `createHarness()` composition (P10 §4.5) | not read | the same library-of-parts plus composed-agent shape as Heniochos (P10 §6) | **defensible**, low confidence (screen depth) |
| **Google ADK 2.0 TS** (P10 §4.4, screen) | partial: resumes graph workflows by rehydrating node state from session events (P10 F22) | not read | partial: graph runtime experimental in TS (P10 F22) | partial: A2A integration (P10 §6) | graph workflows in every language; experimental Visual Builder (Python) (P10 F22, F23) | **defensible**, low confidence (screen depth) |

### F7 — Against the TypeScript platforms and runtimes the thesis is defensible, but only as the conjunction: every leg except one data model is shipped at least partly by some TS incumbent

**Claim:** No TS platform or runtime read in wave 1 shares identity across durable, trace and eval records, and none enforces OS isolation by default, but each of the other legs is at least partly shipped by one of them (hosting by Mastra, Cloudflare and the AI SDK; separately adoptable seams by the AI SDK and OpenAI Agents JS; durable approvals by Cloudflare), so Heniochos's difference against this batch is the conjunction of the four legs under safe defaults, not any single leg.
**Status:** VERIFIED (as a derivation over the §3.2 cells, each citing a verified finding; Strands TS and ADK rows are screen depth)
**Evidence class:** derivation
**Evidence:** the §3.2 table. Step 1: L1 is absent or partial in every row whose L1 was read (Strands TS was read at README depth only) (Mastra P1 F11 and P1r1 F8; Cloudflare P7 F13; AI SDK P7 F22; LangGraph P10 F8). Step 2: L2 is absent or opt-in in every row whose L2 was read (ADK's was not); Cloudflare's isolate is a platform executor, not a local OS boundary (P7 F5, F14). Step 3: L3 ships for the AI SDK and OpenAI Agents JS (P7 §8, P6 §8). Step 4: L4 ships partly in Mastra, Cloudflare and the AI SDK, always with approvals left to callbacks or first-option defaults (P1 F18, P7 F33). Therefore no single TS incumbent is "contested", and three (Mastra, Cloudflare, AI SDK) are "defensible, narrow".
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:48:00Z
**Counter-evidence:** (a) Mastra ships monthly and has every component of the closed loop including trace → dataset capture (P1 §6, F15), so a shared identity column and an on-by-default sandbox would move it to "contested"; that is a schema migration and a default flip, not a re-architecture. (b) Cloudflare's Tasks journal, durable-pause approvals and hosted harnesses on one object are closer to "one record" than any other TS incumbent (P7 F1–F4, F9). (c) The AI SDK is a probable Heniochos dependency (`model`, `tools`) as well as a hosting competitor (P7 §8), which couples Heniochos to a vendor that also competes on `hosting`.
**Implication for the spec:** The spec states the differentiator against TS incumbents as the conjunction (REQ-POS-1400) and treats Mastra, Cloudflare and the AI SDK as the incumbents X5 re-checks first (REQ-POS-1402). It integrates the AI SDK at `model` and `tools` without making `hosting` depend on `HarnessV1`.
**Outline delta:** CONFIRMS OL-037 in the narrower form P1 proposed ("one data model across those components, open and enforced"); EXTENDS LB-08 (see F13).

### 3.3 Batch B — vendor and product harnesses

| Incumbent (owning note) | L1 one data model | L2 safety by default | L3 library of parts | L4 governed hosting | Already ships what the landscape called a gap | Verdict |
|---|---|---|---|---|---|---|
| **Codex** (P6) | partial: typed JSONL rollouts (no fsync) with resume and fork; OTel built in but traces and logs off by default; approvals, command begins and deltas are not persisted (P6 F21, F23; R1 F19) | **ships**: `workspace-write` with network off and `on-request` approvals is the documented default; Seatbelt, bubblewrap + seccomp and Windows backends; a local proxy with domain policy and a credential broker (P6 F15–F17) | partial: a Rust product; selected Apache-2.0 crates (`codex-network-proxy`, `linux-sandbox`, `execpolicy`) are evaluation candidates (P6 §8) | absent as a host (its own children only, P6 F24); it is the best-documented participant protocol, with `external-sandbox` to hand isolation to a host (P6 F12–F14, F26) | default-on OS isolation; harness/environment split through `exec-server` (P6 F16, F25) | **defensible**: Codex contests L2 for its own runs but has no shared record, no eval plane and no hosting; it is H1's first participant |
| **Claude Agent SDK** (+ Managed Agents) (P6, docs-only) | partial: local JSONL transcripts with a pluggable `SessionStore`; OTel opt-in with redaction; no eval surface (P6 F31, F32) | partial: shell sandbox off by default and, when on, reads most of the machine and leaves built-in tools, hooks and MCP outside; permission modes with a deny-wins order (P6 F28, F29, FND-P6-014) | absent: proprietary wrapper of the Claude Code binary (P6 F27, F35) | absent as a host; Managed Agents keeps harness and history at Anthropic (P6 F34) | a USD budget that covers subagents (P6 F27; overshoot erratum FND-P6-014); the credential/egress proxy pattern as vendor guidance (P6 F33) | **defensible**: a participant, not a platform rival |
| **Qwen Code** (P4, P4r1) | partial: JSONL tree with provenance and a writer lease; OTel GenAI spans; a versioned daemon event contract; usage statistics to Aliyun RUM by default (P4 §6, F24; P4r1 F19) | partial: per-tool Linux-only bwrap/Landlock sandbox, off by default and operator-only; AUTO approvals end in a fail-closed classifier (P4 F21, F22) | absent: a product (P4 §8) | partial, the closest product host: runs Claude Code and Codex as session agents locally or on remote Agent Hosts; every `can_use_tool` and Codex approval is relayed to a person; Codex is pinned to `read-only` + `on-request`; the rest of the environment passes through (P4r1 F20, §6 items 65–67) | hosting third-party harnesses with approval relay; a Java multi-tenant control plane (incomplete by its README) (P4r1 F20, F22) | **defensible, narrow** on hosting: Qwen relays permissions but records no shared ledger, budget or sandbox for hosted programs at the pin (P4r1 F20) |
| **DeepSeek Harness** (P2) | partial: "model-visible means logged" fsync'd append-only JSONL with crash-tail repair; OTel logs only; no eval surface (P2 F4, F10, F16) | partial: sandbox confines file writes only and fails closed; reads and network stay open (P2 F7) | partial: everything is a replaceable Cordis plugin, so parts cannot be adopted without the runtime (P2 F1, F29) | partial: drives Claude Code and Codex as unattended children outside its sandbox; only final text returns (P2 F18) | one subagent registry over in-process and foreign children (P2 F17) | **defensible** |
| **pi** (P3) | partial: CLI JSONL v3 tree persisted after listeners see events; experimental `pi-durable` with commit-before-show; `pi-telemetry` is an exporter-less contract; `pi-evals` is separate (P3 F8, F9, F12, F16) | absent by design: no permission system and no sandbox (P3 F7) | **ships**: a loop-only package with injected seams and dependency-free utility parts (P3 F1, F2, F10–F12) | absent as a host (P3 §5) | the cleanest injectable loop; durable effect sandwich in `pi-durable` (P3 F2, F9) | **defensible**, and a warning: both products built on pi forked it (P3 F35) |
| **OpenClaw** (P3) | partial: SQLite-first with fenced compare-and-swap transcript commits; a metadata-only, lossy audit view; OTel GenAI (P3 F25, F29, F30) | absent by default: sandbox off, host exec `full` (P3 F27) | absent: the loop and registry are private (P3 F33) | partial: a versioned harness registry with capability declarations and refusal before invocation; native tools of a hosted runtime are denied through a required pre-tool relay (P3 F20, F21) | capability-declaring harness registry (P3 F20) | **defensible** |
| **goose** (P9, P11) | partial: a usage ledger that flags compaction and `gen_ai` spans (P9 F28) | absent by default: `Auto` approves every tool call and nothing confines the shell (P9 F27) | absent: a Rust product (P9 §8) | partial: as an ACP broker it runs hosted Claude Code and Codex in their bypass modes and auto-allows their permission requests by default; it relays them in approval modes and records tokens only (`docs/research/P11_eleven_system_study.md` F17, F18) | hosting over ACP; declarative recipes, checks and scheduling (P9 F22–F26) | **defensible** |
| **Hermes Agent** (P9) | partial: a content-addressed JSONL mutation ledger and usage rows keyed by auxiliary task; no GenAI tracing (P9 F4, F12) | absent by default: the default backend is the host; its own policy says the OS is the only boundary (P9 F9) | absent: Python, process-centric, in-process plugins (P9 §8) | absent as a host: ACP agent and A2A client/server (P9 F11) | a shipped learning loop with a mutation ledger and rollback, but no measured gate (P9 F1, F4, F29) | **defensible**: competes with `improve`, not with the platform |
| **Letta Code** (P9) | partial: learned state is a git repository whose history is the audit trail; no OTel (P9 F13, F15, F21) | absent by default: the shell sandbox is opt-in in code and memory-worker confinement fails open (P9 F19) | absent: a client of the Letta server; agent-writable in-process mods (P9 F16, §6) | partial: drives Claude Code, Codex and opencode as tools and exports vault secrets to them (P9 F21) | a generate-evaluate-promote loop for mods, on single runs against siblings (P9 F17) | **defensible** |
| **opencode V2 / Kilo / Gemini CLI / cline** (P4, P4r1, P11) | opencode V2 is ledger-first: per-aggregate sequenced events, in-transaction projections, replay-divergence checks (P4 F6); Kilo keeps V1 SQLite with durable prompt admission (P4r1 F15, FND-P4r1-011); Gemini's JSONL log has no schema version (P4r1 F6) | opencode none (P4 F7); Kilo opt-in writes-and-network sandbox with an egress proxy (P4 F14, F15); Gemini opt-in sandboxes, deny when non-interactive (P4 F28); cline's SDK auto-approves unlisted tools (P11 F11) | opencode's Workerd SDK runs the whole graph in a Durable Object (P4 F8); cline's SDK is pre-1.0 (P11 §12.1) | Kilo imports Claude Code and Codex transcripts (P4r1 F15); cline's ACP mode relays every approval (P11 F14) | an event-sourced session core in a product harness (P4 F6) | **defensible**: hosting targets (P4r1 §5) |
| **Zed native agent** (P8, unreleased at pin) | absent: versioned compressed thread snapshots; no OTel; no cost (P8 F46, F47) | partial: deny-first rules with shell-aware matching, and terminal commands run in an OS sandbox with network blocked unless granted (P8 F44) | absent: GPL-3.0 agent crates inside an editor (P8 §7, F48) | as a client, the most faithful ACP host seen: typed v2→v1 fallback and a permission relay (P8 F45) | an OS-sandboxed terminal tool by default (P8 F44) | **defensible**: compete on the harness, integrate as an editor client (P8 F48) |

### F8 — Against product and vendor harnesses the thesis is defensible; they contest single legs (Codex and Zed on enforcement, pi on parts, Qwen on hosting, opencode on an event-sourced core) but none puts evals or experiments on its run record

**Claim:** Product harnesses are mostly hosting targets: each contests at most one leg (Codex ships default-on OS isolation; Zed sandboxes its terminal by default; pi ships the cleanest separately adoptable loop; Qwen Code hosts Claude Code and Codex with per-call approval relay; opencode V2 has an event-sourced session core), and none records evaluation or experiment results on the same record as its runs, so the conjunction stays unclaimed in this batch.
**Status:** VERIFIED (as a derivation over the §3.3 cells)
**Evidence class:** derivation
**Evidence:** the §3.3 table. L2: Codex (P6 F15, F16) and Zed's terminal tool (P8 F44) are the only default-on OS isolation found among harnesses; every other row is opt-in or absent. L3: pi (P3 F1, F2). L4: Qwen (P4r1 F20) is the only product host that relays every permission request to a person; goose, DSH and Letta Code host with bypass modes, unattended responders or exported secrets (P11 F17; P2 F18; P9 F21). L1: opencode V2's core is the nearest to a ledger (P4 F6), but no row has an eval or experiment plane on that record.
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:50:45Z
**Counter-evidence:** (a) Codex is open source (Apache-2.0) and already separates harness from environment (`exec-server`, P6 F25); adding a shared record and an eval plane is an engineering step, not a licence or architecture barrier. (b) Qwen Code shows that a product team can add multi-harness hosting with approval relay and remote hosts in one release line (P4r1 F20, F22). (c) Product harnesses ship faster than any platform can follow (P3 F18; P4 F1), so the reference agent cannot differentiate on harness features.
**Implication for the spec:** The reference agent differentiates only through the platform legs (one record, enforcement, experiments), never through harness features (REQ-POS-1400). Codex and Zed set the bar for L2: a Heniochos default that is weaker than Codex's `workspace-write` + network off would undercut the thesis (pending S1 for TS feasibility, T2/T9).
**Outline delta:** CONFIRMS OL-001 (competition with the named harnesses analysed); CORRECTS the landscape's "only Codex ships default-on OS isolation" (LB-21) by adding Zed's terminal tool (unreleased at pin).

### 3.4 Batch C — batteries libraries, enterprise frameworks and meta-harnesses

| Incumbent (owning note) | L1 one data model | L2 safety by default | L3 library of parts | L4 governed hosting | Already ships what the landscape called a gap | Verdict |
|---|---|---|---|---|---|---|
| **Pydantic AI Harness** (P5) | partial: `StepPersistence` is an append-only step log with a tool-effect ledger that marks crash-interrupted effects unknown; OTel GenAI with content on by default; online evaluation as a capability (P5 F6, F10) | absent by default: the shipped Coder runs unrestricted commands on whatever workspace it is given; the workspace protocol never picks a default (P5 F4, F9) | **ships** (Python): one capability primitive with declared ordering and identity-based merge; Coder and Researcher are plain capability lists; durable engines plug in as one capability (P5 F1, F2, F5) | absent as a host; it is itself benchmark-hosted (Harbor playbook) and offers an experimental ACP agent role (P5 F12, F13) | the closest design to the library-of-parts thesis (P5 §6); an effect ledger with an `unknown` state (P5 F6) | **defensible, narrow** on L3 (Python only); defensible overall |
| **Microsoft Agent Framework** (Harness + Workflows) (P5, P10) | partial: history persisted after every model call; OTel on with content off and an explicit semconv choice; workflow checkpoints are a separate record (P5 F33, F35; P10 F11, F12) | partial: approval responses bound to recorded requests; the shell is opt-in and the local shell needs approval unless the caller acknowledges it is unsafe; the Docker shell is locked down by default (P5 F29, F34) | partial: a factory with hard-coded order over existing primitives; Python, .NET and Go, no TypeScript (P5 F27; P10 F17 and §3.5) | partial: wraps the Claude Agent SDK; hosts MCP and A2A endpoints (P5 F37; P10 F17) | approval integrity and the safest defaults among the batteries libraries (P5 §6 verdicts) | **defensible** (no TS, no shared record) |
| **OpenHands SDK + Agent Server** (P8, P11) | partial: an event tree with fork-from-event and a generation-numbered lease; LLM and TOOL spans synthesised for hosted ACP turns; tracing exported separately (P8 F23, F25; R1 F10) | absent by default: host execution by default and a model-self-reported risk score; the Canvas console defaults to never-confirm on a host workspace (P8 F24, F29) | partial: a Python SDK and agent server (P8 §9) | partial: `ACPAgent` runs rival harnesses as whole engines and grants every permission they ask for; child spend rolls up only at child exit, and delegate-tool children have no cap (P8 F21; P11 F20 with FND-P11-023) | hosting rival harnesses behind an agent server (landscape addendum Q-36) | **defensible, narrow**: best persistence among hosts, no permission control for hosted agents |
| **Omnigent** (P8) | partial: Responses-style items with gapless positions, but live turn state only in runner memory; OTel/OpenInference with content off and no cross-process trace context (P8 F8, F10) | partial: pluggable sandbox launchers with declared capabilities; the local OS sandbox defaults to the platform backend with network on (P8 F7) | absent as a library: a server, host daemon and runner (P8 F1) | **largely ships**: per-harness executors behind a typed contract, a declared capability record checked by a live conformance bench, six-phase stateful policies, fail-closed pre-tool hooks for vendor CLIs, a cost budget (unpriced spend asks rather than denies) (P8 F3–F6) | governed hosting with capability declarations; a cost budget (P8 F3, F5) | **defensible, narrow**: contests L4; lacks a durable record, default isolation and an eval plane (P8 §9) |
| **Agno AgentOS** (P10, docs-only; §F9 below) | partial: sessions, runs, traces and memory in the operator's Postgres; the external-agent OpenInference integration is documented as pending (P10 F30; SRC-P12-001) | not shared with hosted harnesses: their permissions are set through each harness's own options (F9 below) | absent for TS: a Python framework plus runtime (P10 §6) | partial: runs Claude and Codex as services with documented recovery and workspace limits (P10 F30; F9 below) | hosting by a general framework (P10 F30; landscape addendum Q-37) | **defensible, narrow**: the nearest open-source runtime-plus-hosting rival (P10 §6) |
| **Helix** (P8; positioning only under Q-34) | absent: observability is a proxy table, not OTel; basic loop and evals (P8 F20) | partial: a privileged desktop container per session with LLM traffic forced through a proxy and public Internet egress (P8 F14) | absent: source-available product that forbids derivatives and competitive use (P8 F13) | partial: a forked Zed is the ACP client and vendor CLIs are ACP agents set to allow; proxy-side metering marks subscription usage unknown (P8 F15, F17, §3.2) | fleet hosting with proxy metering (P8 F17) | **defensible**; compete or host only, never a dependency (Q-34) |
| **LangChain / CrewAI / Google ADK (Python)** (P10) | LangSmith and CrewAI AMP hold traces in commercial control planes (P10 F8, §4.1) | not read beyond defaults noted in P10 | Python frameworks (P10 §6) | ADK and MAF reach other agents over A2A (P10 §6) | — | **defensible** (positioning rows, P10 §6) |

### F9 — OBS-P10-003 answered from Agno's documentation: hosted Claude and Codex harnesses share Agno's storage, API, streaming and background execution, while their permissions stay in each harness's own settings and their tracing integration is pending

**Claim:** On the three Agno documentation pages read, AgentOS "manages the harness" by providing orchestration, authentication, streaming, session and run-history storage and background execution, while tool permissions for hosted Claude and Codex agents are configured through each harness's native options and the external-agent OpenInference integration is described as pending, so Agno's hosting is not governed by a shared approval, budget or trace model on the evidence available.
**Status:** PARTIALLY VERIFIED (vendor documentation only; no code read; budget handling not stated on the pages read)
**Evidence class:** vendor-claim (official docs)
**Evidence:**
- https://docs.agno.com/agent-os/multi-framework/overview: "The harness manages the model and tool loop; AgentOS manages the harness." Its responsibility table lists API and run orchestration, authentication, streaming, "Sessions and run history" ("conversations, run status and captured tool calls and results"), background execution and multiple replicas. "Conversation recovery does not restore files the agent changed or processes it started."
- https://docs.agno.com/agent-os/multi-framework/tools: the Claude example sets `allowed_tools`, `permission_mode="dontAsk"` and notes "`allowed_tools` auto-approves those MCP tools. It is not an exclusive allowlist by itself"; the Codex example sets `sandbox="read-only"`, `approval_mode="deny_all"` and per-tool `approval_mode`, and warns that a read-only filesystem policy "does not prevent remote MCP tools from changing their own data".
- https://docs.agno.com/use-cases/harnesses-as-a-service: "Session sandbox provisioning and the pending external-agent OpenInference integration are separate from this service setup"; "conversation storage does not preserve an execution workspace".
**Retrieved:** 2026-10-21T19:44:49Z (stamp taken immediately after the three fetches, which began after 2026-10-21T19:44:31Z)
**Counter-evidence:** The overview page's navigation also lists AgentOS "Approvals", "Tracing" and an "Output Evaluation (Agent-as-Judge)" example; those pages were not read, so they may apply to native Agno agents or extend to hosted harnesses. The Agno code was not read (no manifest pin).
**Implication for the spec:** Agno confirms the pattern seen in P8: hosting platforms share storage and transport with hosted harnesses but leave authority to each harness's own settings. Heniochos's `hosting` must route permission through `DecisionPoint` or declare the participant observe-only (P8 REQ-POS-1001), and must state, as Agno does, what recovery restores and what it does not.
**Outline delta:** Discharges OBS-P10-003 at docs depth (code-level check proposed as OBS-P12-001); EXTENDS P10 F30.

### F10 — Against batteries libraries and meta-harnesses the thesis is defensible but narrowest: Pydantic contests the parts leg, Omnigent the governed-hosting leg, and OpenHands and Agno host without governance

**Claim:** In this batch two incumbents each contest one leg strongly (Pydantic AI Harness on library of parts, in Python; Omnigent on governed hosting) and two more host third-party harnesses without routing their authority (OpenHands, Agno), but none combines a durable record that feeds evals with default-on isolation, so the thesis survives only as the conjunction, and it is TS-first only because Pydantic, MAF, OpenHands, Omnigent and Agno are Python or .NET.
**Status:** VERIFIED (as a derivation over the §3.4 cells; Agno at vendor-docs depth)
**Evidence class:** derivation
**Evidence:** §3.4 table. Pydantic: P5 F1, F2, §6 ("closest design to the library-of-parts thesis, but Python-only, unsandboxed by default, no unified run ledger"). Omnigent: P8 F3–F6, §9 ("comes closest on hosting governance … but keeps execution state in memory"). OpenHands: P8 F21. Agno: F9. Language: P5 §5.1 "Languages" row; P8 §9 licence column; P10 §6.
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:50:45Z
**Counter-evidence:** (a) Omnigent's capability records with a live conformance bench and phase-aware policies (P8 F3, F4) are a more mature form of what Heniochos proposes for `hosting` and `authority`; if Omnigent persisted turn state and added default isolation it would be "contested". (b) TS-first is a differentiator only if TS adopters are the persona (F1); a Python-first team has Pydantic plus Omnigent today. (c) MAF's governance defaults are safer than Heniochos has yet specified (P5 F29, F34).
**Implication for the spec:** Re-derive Omnigent's capability record plus conformance bench and MAF's approval binding as `hosting` and `authority` requirements (P8 REQ-POS-1000; P5 §6 steal 5); keep TS-first as a scoping choice, not as the differentiator.
**Outline delta:** CONFIRMS OL-002 (overlap with frameworks analysed, with P10 §6); EXTENDS OL-037.

### 3.5 Verdict on the differentiation thesis

| Leg | Best incumbent coverage found in wave 1 | Incumbents with no coverage of the leg |
|---|---|---|
| L1 one data model | partial only: Cloudflare (one SQLite per agent, no eval surface, P7 F1, F13), opencode V2 (event-sourced session core, P4 F6), Agno (one Postgres for sessions, runs and traces, P10 F30), Pydantic (step log with effect ledger, P5 F6), VoltAgent (scores on the trace, P1 F28) | OpenAI Agents JS (P6 F9), Mastra (P1 F11, P1r1 F8), Zed (P8 F46), Helix (P8 F20) |
| L2 safety by default | ships: Codex (P6 F15, F16); Zed's terminal tool (P8 F44); partial: MAF Docker shell defaults (P5 F34), Cloudflare isolate (P7 F5) | pi (P3 F7), OpenClaw (P3 F27), goose (P9 F27), Pydantic Coder (P5 F9), OpenAI Agents JS (P6 F6), Strands TS (P10 §4.5), Hermes (P9 F9) |
| L3 library of parts | ships: pi (P3 F1, F2), Vercel AI SDK (P7 §8), OpenAI Agents JS (P6 F5), Pydantic AI Harness in Python (P5 F1) | products: Codex, Claude Agent SDK, Qwen, goose, Hermes, Letta Code |
| L4 governed hosting | largely ships: Omnigent (P8 F3–F6); partial with permission relay: Qwen Code (P4r1 F20); partial without governance: Mastra, OpenHands, DSH, goose, Letta Code, Cloudflare, AI SDK, MAF, Agno, Helix (§3.2–§3.4) | VoltAgent, OpenAI Agents JS, Codex, Claude Agent SDK, pi, Hermes, Pydantic, LangGraph |

### F11 — The differentiation thesis is defensible against every incumbent read, but only as the conjunction of its four legs under safe defaults; each leg on its own is already shipped or partly shipped somewhere

**Claim:** Across the eighteen required incumbents and the additional rows in §3.2–§3.4, no project ships more than one leg fully and none ships the conjunction (one record feeding trace and evals, default-on enforcement for native and hosted runs, standalone parts, governed hosting), so the thesis is defensible; but every leg is at least partly shipped by some incumbent, so any claim of uniqueness for a single leg is false, and the defence rests on integration, defaults and execution speed (T8).
**Status:** VERIFIED (as a derivation over F7, F8, F10 and the §3.5 table); its durability is UNVERIFIED (incumbents ship monthly)
**Evidence class:** derivation
**Evidence:** Step 1, the conjunction is unclaimed: the "verdict" column of §3.2–§3.4 contains no "contested" row. Step 2, each leg is shipped somewhere: the §3.5 table above. Step 3, the closest incumbent per leg is a different project (Cloudflare or opencode for L1, Codex for L2, pi or Pydantic for L3, Omnigent for L4), so no single competitor is one change away from all four. Step 4, the nearest TS incumbent overall is Mastra, which has every loop component but on separate records, with isolation off and first-option hosting (P1 §6). Step 5, R1 records that no system read unifies durable record, trace and evals, "so Heniochos would be first … That is a product bet, not a proven pattern" (R1 F24 counter-evidence).
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:51:54Z
**Counter-evidence:** (a) **Incumbent velocity.** Mastra (monthly satellite tags, P1 §6), OpenClaw (P3 F18), opencode (V2 rewrite, P4 F1) and Qwen (hosting and a control plane in one release line, P4r1 F20, F22) all move faster than a one-person-plus-agents project. (b) **Mastra could close the gap cheaply**: an identity column across its tables and an on-by-default sandbox are a migration and a default flip (F7 counter-evidence a). (c) **Omnigent already governs hosting** better than any Heniochos design yet written (P8 F3, F4). (d) **Integration may not be valued**: framework aversion (P11 F3) means adopters may take one part and ignore the conjunction, so the moat can only be demonstrated, not assumed (REQ-POS-1401). (e) **Landscape claims that wave 1 reverses**: hosting is not a gap (F2); default-on isolation is not Codex-only (F8); TS is not without open hosting or durable options (F13).
**Implication for the spec:** The spec's positioning section states the thesis as the conjunction, names for each leg the incumbent that comes closest, and gives a falsification test (REQ-POS-1400). A live demonstration that exercises all four legs in one run is the acceptance evidence for T8 (REQ-POS-1401). X5 and O1 re-check the five closest incumbents (Mastra, Omnigent, Qwen Code, Cloudflare Agents, Vercel AI SDK) before synthesis (REQ-POS-1402).
**Outline delta:** CONFIRMS OL-037 (H8 defensible) in the conjunction form; CORRECTS landscape §5.2 items 4–5 and §4's "no existing row has more than about five full marks" reading (see F12); CONFIRMS OL-003 (what to build and where it fits: §6).

## 4. Theses T1–T10: provisional marks from wave 1

Wave-3 and convergence units own the final verdicts (ledger §0). "Provisional" means the mark can move when the named unit reports.

| Thesis | Mark so far | Evidence for | Evidence against | Owner of the final verdict |
|---|---|---|---|---|
| **T1 one logical ledger** | **supports** in projection form; **refutes** the single-store form (provisional) | Engines converge on a dense, fenced, append-only journal (R1 F20); systems already derive query stores from a source log (R1 F3, F18; opencode V2 projections, P4 F6); no incumbent shares identity across durable, trace and eval records, so the gap is real (P1 F11, P1r1 F8, §3.5) | Every runtime keeps trace and search physically separate (R1 F21); lifetimes and volumes differ (R1 F22); Codex drops approval facts from its record (R1 F19) | R2, X3 |
| **T2 enforced safety by default** | **supports** the need and the differentiation; feasibility **pending S1** | Only Codex and Zed's terminal tool isolate by default (F8); Mastra, VoltAgent, Kilo, Qwen, Gemini and Claude are opt-in; pi, OpenClaw, goose, Hermes and Pydantic's Coder run on the host (§3.5 table) | Codex and Zed show default-on is achievable, so it narrows rather than creates the gap; Claude's own sandbox, when on, still reads most of the machine (P6 F29) | S1–S7 |
| **T3 harness as an experimental factor** | **supports** the gap; the value claim is **untested** | No factorial designs, matched budgets or statistics anywhere (P1 F13, FND-P1-003); profiles without evidence (P5 F15); learning loops without measured gates (P9 F29); harnesses already benchmark-hosted (P5 F13) | Letta's mod loop and reflection arena do some comparison (P9 F17, F18); no wave-1 evidence that matched-budget statistics change decisions | K7, E2, I1 |
| **T4 hosted participants** | **supports** feasibility on paper (provisional, pending the H1 spike); **weakens** hosting as a differentiator on its own | Codex app-server and the Claude Agent SDK reach useful fidelity on paper (P6 §6); confinement around the whole participant is available in every arrangement (P8 §8 break point 6); two open hosting contracts converge (P7 F33) | At least eleven incumbents already host (F2); pre-execution permission, cost and turn boundaries break in black-box hosting (P8 §8 break points 1–5) | H1, H3 |
| **T5 profiles and assumption debt** | **supports** the need | Deep Agents' profile registry carries no provenance, date or expiry (P5 F15, §5.2); opencode's model conditioning is substring-keyed (P4 F11); Deep Agents removed prompting by judgement in 1.12.0 (P5 §5.2) | No incumbent tried assumption debt, so the mechanism is unproven | K4, I3 |
| **T6 verification as runtime** | **supports** the need (thin wave-1 evidence) | goose success checks are host shell commands that restart the run (P9 F24); Gemini subagents need an explicit `complete_task` (P4 F25); DSH's Ralph rounds have no verifier gate (P2 §5 item 25) | Wave 1 did not audit verification as a slice; K6 owns the evidence | K6 |
| **T7 library of parts** | **supports**, conditionally | Production harnesses import libraries, not loop-owning frameworks (P11 F3; A3 F10); the reusable pi packages are small utilities (P3 §4.3 lesson 5); declared ordering lets parts travel without a factory (P5 §5.1 observation 1); platforms embed harness libraries (P10 F25) | Both pi-based products forked (P3 F35); builders may copy rather than import small parts (P11 F22 counter-evidence) | K7, U1 |
| **T8 integration as moat** | **supports** weakly (provisional) | The conjunction is unclaimed (F11) | Every leg is partly shipped; incumbents ship monthly; integration is a product bet (R1 F24; F11 counter-evidence) | P12 (this note, provisional), X5 |
| **T9 TS-first viable for systems layers** | **supports** on static evidence; measurement **pending S1, L1, R2** | TS products orchestrate OS sandboxes (Kilo Seatbelt/bwrap, P4 F14; Qwen bwrap/Landlock, P4 F22; Mastra and VoltAgent wrappers, P1 F7, F24); TS durable engines exist (Vercel Workflow, P7 F25; Cloudflare, P7 F1; pi-durable, P3 F9; opencode V2 core, P4 F6) | Codex's sandbox and proxy are Rust (P6 F16, F17); Kilo's Linux path relies on Anthropic's seccomp helper beside bubblewrap (P4 F14); MAF and Pydantic reach containers and micro-VMs through native helpers (P5 §7 discovered projects) | S1, L1, R2, L2 |
| **T10 a small live core first** | **weakens** (provisional; wave 1 adds little) | P12's own recommendations move research (F5) and hosting (F4) out of C0 | A3 counts 17 C0 parts (A3 F13); the prior program's C0 was too large (A4 F4) | X4 |

## 5. Verified overlap matrix (replaces landscape §4; LB-05, LB-06)

**Legend.** ● native and strong at the pin · ◐ partial, opt-in, closed-plane or via integration · ○ absent at the pin as reported by the owning note · ? not examined by any wave-1 note. Columns follow landscape §4, plus **One record** (leg L1: durable, trace and eval records share identity). **Host** is ● only when hosted harnesses' permission requests go through the host's own authority by default. Every cell is taken from the owning note's finding or slice table at that note's pin; the **Basis** column lists the findings in column order. Rows marked *screen* or *docs-only* carry that depth.

| Project (note) | Kernel | Coding product | Multi-agent | Durable | Sandbox enforced | Tracing / audit | Evals + experiments | Harness optimisation | Host foreign harnesses | One record | TS | Basis |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Claude Code + Agent SDK (P6, docs-only) | ● | ● | ◐ | ◐ | ◐ off by default | ◐ opt-in OTel | ○ | ○ | ○ | ○ | ● SDK | P6 F27–F32, F35 |
| Codex (P6) | ● | ● | ◐ | ◐ | ● | ◐ off by default | ○ | ○ | ○ (participant) | ○ | ◐ Rust core, TS SDK | P6 F18, F24, F21, F15–F17, F23, F12–F14, §9; R1 F19 |
| opencode V2 (P4) | ● | ● | ◐ | ● | ○ | ◐ OTLP if configured | ○ | ○ | ○ | ○ | ● | P4 F1–F3, §2.2, F5, F6, F7, §6 |
| pi (P3) | ● | ● | ◐ pi-durable children | ◐ experimental | ○ | ◐ exporter-less contract | ◐ docs-lift evals | ○ | ○ | ○ | ● | P3 F1–F4, F15, F9, F7, F12, F16; addendum Q-31 |
| OpenClaw (P3) | ● private fork | ● | ● | ◐ | ◐ off by default | ● | ? | ○ | ◐ registry + relay | ○ | ● | P3 F17, F26, F29, F27, F30, F20, F21 |
| DeepSeek Harness (P2) | ● | ● | ● subagents, workflows, Ralph | ◐ | ◐ writes only | ◐ OTel logs | ○ | ○ | ◐ unattended children | ○ | ● | P2 F1–F2, F17, F19, F10, F11, F7, F16, F18 |
| Qwen Code (P4, P4r1) | ● | ● | ◐ | ◐ | ◐ opt-in, Linux | ● | ○ | ○ | ◐ approval relay | ○ | ● | P4 F20, §6, F22, F24; P4r1 F19, F20 |
| Kilo CLI (P4, P4r1) | ● | ● | ◐ | ◐ | ◐ opt-in | ◐ | ○ | ○ | ○ (imports transcripts) | ○ | ● | P4r1 F12, F17, F18, F15 (FND-P4r1-011); P4 F14, F15, F17 |
| Gemini CLI (P4, P4r1) | ● | ● | ◐ | ◐ | ◐ opt-in | ◐ | ○ | ○ | ○ | ○ | ● | P4r1 F1–F7; P4 F25, F26, F28 |
| cline (P11, refresh depth) | ● | ● | ? | ? | ○ | ? | ○ | ○ | ○ | ○ | ● | P11 F11, F12, §8.2 |
| Zed native agent (P8, unreleased at pin) | ● | ● (editor) | ◐ depth 1 | ◐ snapshots | ◐ terminal only, default on | ○ | ○ | ○ | ◐ ACP client with permission relay | ○ | ○ Rust | P8 F42–F47 |
| OpenHands SDK + Agent Server (P8, P11) | ● | ● | ◐ | ● | ◐ host by default | ◐ opt-in | ? | ○ | ◐ auto-approve | ○ | ○ | P8 F24–F26, F29, §4.2, F21; P11 F20 |
| goose (P9, P11) | ● | ● | ◐ | ◐ | ○ | ● gen_ai spans | ○ | ○ | ◐ bypass modes by default | ○ | ○ Rust | P9 F26, §4.2, F27, F28; P11 F17, F18 |
| Hermes Agent (P9) | ● | ● | ◐ | ◐ | ◐ opt-in backends, host default | ◐ usage rows | ○ | ◐ ungoverned learning loop | ○ | ○ | ○ | P9 F10, §2.2, F9, F12, F1, F4, F29, F11 |
| Letta Code (P9) | ◐ loop in server | ● | ◐ | ◐ | ◐ opt-in, fails open | ○ | ◐ mod tests, arena | ◐ reflection, mods learn | ◐ as tools | ○ | ● client | P9 §3.2, F20, F13, F19, F21, F17, F18, F14 |
| Mastra (P1, P1r1) | ● | ◐ Mastra Code | ● | ◐ snapshots, re-run after crash | ◐ opt-in | ● | ● scorers, datasets, experiments; no statistics | ◐ EE | ◐ first-option ACP default | ○ | ● | P1 F2–F5, F19, F9, F17, F7, F14, F12, F13, F15, F18; P1r1 F5, F8 |
| VoltAgent (P1) | ◐ AI SDK loop | ○ | ● | ◐ snapshots + lineage | ◐ opt-in | ◐ private attributes | ◐ experiments in closed VoltOps | ○ | ○ | ◐ scores on trace | ● | P1 F21, F25, F29, F24, F27, F28 |
| Cloudflare Agents + Think (P7) | ● | ○ | ● | ● | ◐ isolate by default; unenforced grants | ● | ○ | ○ | ◐ | ◐ one SQLite per agent | ● | P7 F3, F4, F8, F12, F2, F5, F13, F9–F11, F1 |
| Vercel AI SDK v7 + Workflow (P7) | ◐ no core compaction | ○ | ◐ | ● | ◐ contract; policy may no-op | ● I/O on by default | ○ | ○ | ◐ HarnessV1 | ○ | ● | P7 F15, F17, F23, F24–F28, F19, F22, F20 |
| OpenAI Agents JS (P6) | ● | ○ | ● | ◐ RunState | ◐ local confines nothing | ◐ own model, to vendor | ? | ○ | ◐ Codex as a tool | ○ | ● | P6 F1, F10, F7, F6, F9, F11; Q-33 record (eval entry → E1) |
| LangChain stack: LangGraph + Deep Agents (P10, P5) | ● | ? | ● | ● | ◐ default backend has no shell | ◐ LangSmith (SaaS) | ◐ LangSmith experiments (SaaS) | ? | ○ | ○ | ◐ JS ports | P5 F14, F16–F18; P10 F4, F8, F9, F6; P5 F25 |
| Pydantic AI + Harness (P5) | ● | ◐ Coder | ◐ | ● | ◐ opt-in workspace | ● | ◐ online evaluation | ○ | ○ (participant) | ◐ online eval on run | ○ | P5 F1, F9, F13, F11, F5, F6, F4, F10, §6 |
| MAF Harness + Workflows (P5, P10) | ● | ○ | ● | ◐ | ◐ shell opt-in, locked Docker | ● | ? | ? | ◐ wraps Claude Agent SDK; A2A | ○ | ○ (.NET, Python, Go) | P5 F27, F36, F33, F34, F35, F37; P10 F11, F12, F17 |
| Google ADK 2.0 (P10, screen) | ● | ○ | ● graph workflows | ◐ | ? | ? | ◐ (listed) | ◐ GEPA (Python) | ◐ A2A | ? | ◐ TS experimental | P10 F22, F23, §6 |
| Strands TS (P10, screen) | ● | ◐ `createHarness` | ● Graph, Swarm | ? | ○ not-a-sandbox default | ◐ (listed) | ◐ (listed) | ? | ? | ? | ● | P10 §4.5 |
| Agno AgentOS (P10, docs-only) | ● | ○ | ? | ◐ | ? | ◐ | ? | ? | ◐ native permissions | ◐ one Postgres | ○ | P10 F30; F9 here |
| Omnigent (P8) | ◐ own loop | ○ | ● | ◐ turn state in memory | ◐ network on by default | ◐ no cross-process | ○ | ○ | ● fail-closed pre-tool hooks, capability bench | ○ | ○ | P8 F12, F2, F9, F8, F7, F10, F3–F6 |
| Helix (P8; Q-34 positioning only) | ◐ basic | ◐ spec-task desktops | ● fleet | ◐ | ◐ privileged, Internet egress | ◐ proxy table | ◐ basic | ○ | ◐ auto-allow | ○ | ? | P8 F20, F16, F14, F15, F17 |
| DSPy (P10, docs-level) | ○ | ○ | ○ | ○ | ○ | ○ | ◐ | ● GEPA proposer | ○ | ○ | ○ | P10 F28 |
| Harbor, promptfoo | ? (E1, E3 own) | | | | | | | | | | | not read in wave 1 |
| **Heniochos target** | ● | ● reference agent | ● | ● | ● default-on, native and hosted | ● | ● | ● governed | ● | ● | ● | §3; pending S1 (sandbox), H1 (hosting), E2 (experiments) |

### F12 — The verified matrix keeps the landscape's headline (no incumbent above five full marks; the target row is unclaimed) but changes more than thirty cells and reverses one of its qualifiers

**Claim:** Re-derived from wave-1 notes, no incumbent row has more than five ● across the eleven columns (Mastra, Cloudflare and OpenClaw reach five), so the landscape's "no existing row has more than about five ●" survives; but the qualifier "the ones that come close are either not TS or put the measurement plane in closed SaaS" is contradicted by Mastra (TS, open-source scorers, datasets and experiments, P1 F12, F13), and many cells change against landscape §4 and its accepted addenda.
**Status:** VERIFIED (local count over the §5 table, whose cells each cite a verified wave-1 finding)
**Evidence class:** derivation
**Evidence:** Count of ● per row in §5 (eleven columns, Heniochos row excluded): Mastra 5 (kernel, multi-agent, tracing, evals, TS), Cloudflare 5 (kernel, multi-agent, durable, tracing, TS), OpenClaw 5 (kernel, product, multi-agent, tracing, TS); every other row 4 or fewer. Cells that change against landscape §4 as amended by the Q-29 and Q-31 addenda include: Claude Code durable (cloud Routines → session resume only, P6 F31); Codex TS (◐ kept: Rust core with TS SDK); OpenHands durable stays ●, sandbox ● → ◐ (host default, P8 F24, F29), tracing ● → ◐ (opt-in, P8 §4.2), host ● → ◐ (auto-approve, P8 F21); goose host ● → ◐ (bypass modes, P11 F17), sandbox ◐ → ○ (P9 F27), tracing ◐ → ● (P9 F28); Hermes sandbox ◐ kept with "host default" (P9 F9); Mastra kernel ◐ → ● (P1 F2–F5), durable ● → ◐ (P1 F10, P1r1 F5); Pydantic host stays ○, one-record ◐ added; MAF host ◐ (A2A) now also wraps the Claude Agent SDK (P5 F37), TS stays ○ with Go added (Q-37 addendum); OpenAI Agents sandbox ● → ◐ (P6 F6), tracing ● → ◐ (P6 F9), host ○ → ◐ (Codex as a tool, P6 F11); Cloudflare sandbox ● → ◐ (P7 F5), host ● → ◐ (approvals left to callbacks, P7 F33); Omnigent kernel ○ → ◐ (P8 F12), sandbox ● → ◐ (P8 F7); Helix sandbox ● → ◐ (P8 F14), host ● → ◐ (P8 F15); DSH multi-agent ◐ → ● (P2 F17, F19); opencode durable ◐ → ● (P4 F5, F6); Cloudflare tracing ◐ → ● (P7 F13); LangChain product ◐ → ? (Deep Agents CLI not read), tracing ● → ◐ and evals ● → ◐ (LangSmith is closed SaaS, P10 F8, P5 F25), optimisation ◐ → ?; MAF sandbox ○ → ◐ (P5 F34), evals ◐ → ? (`lab` not read); Mastra optimisation ○ → ◐ (EE trace learning, P1 F15); goose evals ◐ → ○ (P9 §6); Helix kernel ○ → ◐, product ○ → ◐ and evals ○ → ◐ (P8 F16, F20); ADK sandbox ○ → ? and tracing ◐ → ? (screen depth); OpenAI Agents evals ◐ → ? (Q-33 record routes the eval entry point to E1). New rows: Qwen Code, Kilo, Gemini CLI, cline, Zed, OpenClaw, Letta Code, VoltAgent, Vercel AI SDK/Workflow, Strands TS, Agno, and the One record column.
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:53:47Z
**Counter-evidence:** Several cells are screen or docs-only depth (Strands TS, ADK, Agno, Claude) and ten cells are `?`; a code-level read could move them. The ● threshold is a judgement per column, stated in the legend; Mastra's evals cell is ● for coverage although its comparison has no inferential statistics (P1 F13).
**Implication for the spec:** The spec's positioning section cites this matrix, not the landscape's §4, and X5 refreshes it (REQ-POS-1402). The coordinator may record the changed cells as a landscape addendum (F19).
**Outline delta:** CORRECTS landscape §4 (LB-06 re-derived; LB-05 confirmed: no single project covers the loop); EXTENDS OL-002 with eleven new rows.

### F13 — "TypeScript lacks an open, complete option" holds for the conjunction, but TypeScript now has open options for every single layer, and MAF is still not TypeScript

**Claim:** LB-08 holds in its strong form (no open TS project combines the four legs; Mastra is still the nearest TS platform), but its implied premise that TS lacks open hosting, durable or parts options is stale: the AI SDK ships an open hosting contract and an event-sourced engine, Cloudflare ships a durable agent runtime with hosted harnesses, pi and OpenAI Agents JS ship separately adoptable seams, and Qwen Code hosts Claude Code and Codex, all in TS; MAF remains Python, .NET and Go.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** TS column of §5; P7 F20, F25 (AI SDK `HarnessV1`, Workflow); P7 F1–F3, F9 (Cloudflare); P3 F1, F2 and P6 F5 (pi, Agents JS seams); P4r1 F20 (Qwen); P10 F17 header and §3.5, plus the Q-37 addendum (MAF languages); P1 §6 (Mastra nearest).
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:53:47Z
**Counter-evidence:** Mastra could be argued "complete" at five ● with OSS evals (F12); the strong form holds only because L1 and L2 are absent in Mastra (P1 F11, F7).
**Implication for the spec:** TS-first is a scope choice that buys integration with the AI SDK and the TS product harnesses; it is not itself the differentiator (F10).
**Outline delta:** CORRECTS landscape §5.2 item 4 (LB-08 re-verified with a narrower reading).

## 6. Refreshed own / adapt / integrate stance per layer (OL-051, LB-54), mapped to A3 parts

"Own" means Heniochos specifies and implements the part; "adapt" means Heniochos owns the contract and wraps an external implementation behind it; "integrate" means Heniochos reaches an external system through a protocol or import path; "non-goal" means no part. A3 part names are from `docs/design/A3_ontology_seed.md` §3.1 and §5.1. The landscape's §5.4 hypothesis is the baseline being tested.

| Layer | A3 parts | Landscape hypothesis | Refreshed stance | What changed and why | Owner units |
|---|---|---|---|---|---|
| Model access | `model`, `profiles` | adapt (AI SDK or pi-ai behind own events; own cost accounting) | **adapt + integrate**: AI SDK v7 providers as a `ModelClient` source and AI SDK tools importable; `pi-ai` and TanStack AI as alternatives to evaluate; own normalized events, usage and priced cost; own profiles with assumption debt | AI SDK is the de facto TS model/tool layer (P7 §8); profiles elsewhere lack provenance (P5 §5.2); the AI SDK vendor also competes in hosting (F7), so `hosting` must not depend on it | K4, I3 |
| Harness kernel and its parts | `kernel` (composition), `context`, `tools`, `instructions`, `verify`, `compose` | own | **own**, as libraries with injected seams and declared ordering; evaluate `pi-codemode`, isolated-vm and monty for code mode | Framework aversion targets loop owners (P11 F3); declared ordering travels with parts (P5 §5.1); kernel seams must be host-overridable or the kernel gets forked (P3 F35) | K1, K2, K3, K5, K6, K7 |
| Authority | `authority`, `trust`, `ifc`, `identity` | own (as "policy" inside the harness row) | **own**, outside the harness: one `DecisionPoint` for native and hosted runs, deny-first, approvals bound to recorded requests | Hosted participants are only governable if approval lives outside the harness (A3 F5); MAF binding, Kilo's interactive-only class and Qwen's mediator are the patterns to re-derive (P5 F29; P4 F16, F19) | S3, S6, S7, L6 |
| Run ledger | `ledger` | own (storage-pluggable) | **own** one logical, immutable, fenced ledger with derived projections and declared lag and loss | R1 F24 contradicts the single-store form; opencode V2, Vercel Workflow and pi-durable show TS precedents (P4 F6; P7 F25, F29; P3 F9) | R2, X3 |
| Durable execution | `effects`, `scheduler`, `engine-adapters` | own the semantics, adapt engines | **own the semantics; adapt engines**: Vercel Workflow and LangGraph JS as optional engine adapters; Pydantic's declarative engine spec as the adapter shape; Inngest, Absurd, pgtask, Resonate, Golem and the MAF Durable Task extension as R6 candidates | Named effects with idempotency keys and fencing dominate each runtime on its own (P7 F32); Mastra and DSH show what happens when the effect intent is optional (P1r1 F5; P2 F11) | R3, R4, R5, R6 |
| Sandbox and egress | `sandbox`, `egress` | own the policy/capability model, adapt backends | **own the policy and an RPC-able `ExecHandle` with no authority; adapt backends** (local OS backends and remote providers via a workspace manifest); evaluate srt and the Apache-2.0 Codex crates as references or dependencies (*pending S1*) | Vendors converge on an execution RPC as the harness/compute seam (P6 F37); Kilo's profile vocabulary and egress proxy and Codex's proxy are the reference designs (P4 F14, F15; P6 F17); declared-but-unenforced grants must be refused (P7 §6 synthesis) | S1, S2, S4 |
| Tracing UI and store | `trace`, `web` | own a local viewer, export OTel | **own** the span-tree projection and local viewer; **integrate** OTel GenAI export (Langfuse, Phoenix, OpenInference, Laminar) at a pinned semconv revision, content off by default | Exporter-building is wasted effort (P1 §5 integrate 1); content-off defaults (P5 F35; P7 F13) | T1, T2, U3 |
| Evals and experiments | `evals`, `experiments`, `interop` | own the plane, integrate benchmarks | **own** factorial experiments, matched budgets and statistics; **integrate** Harbor/Terminal-Bench, the mini-swe-agent control arm and SWE-bench formats; import external traces as trial records | No incumbent owns experiment design (F1); harnesses are already benchmark-hosted (P5 F13; P11 §12.1) | E1–E5 |
| Optimisation | `improve` | own the governed pipeline, integrate optimisers | **own** the governance (an experiment verdict against the incumbent before promotion; learned changes as declarative artifacts loaded at a run boundary); **integrate** DSPy/GEPA and similar as proposers | No learning-loop harness gates on evidence (P9 F29, F30); DSPy remains the reference optimiser (P10 F28) | I1, I2, I3 |
| Multi-agent orchestration | `subagents`, `workflows`, `fleet`, `shared-state` | own | **own** semantics on the ledger (carved budgets, attenuated authority, typed HITL); static graphs and code-driven steps over the same events; tracker-as-control-plane as a recipe | Compete on the record, budgets and HITL, not on graph DSL breadth (P10 §8); no incumbent carves child budgets (P8 F26; P11 F20) | W1–W4 |
| Hosting foreign harnesses | `hosting` | (implicit in "protocol edges") | **own** the `Participant` contract, governance and fidelity record; **adapt** the shape from Cloudflare `AgentHarness`, AI SDK `HarnessV1`, OpenClaw's registry and Omnigent's capability bench (re-derived); **integrate** Codex app-server and the Claude Agent SDK (optional peer dependency) | Hosting is common but ungoverned (F2); two open contracts converge (P7 F33); fidelity break points are known (P8 §8) | H1, H3 |
| Protocol edges | `tools` (MCP client), `instructions` (AGENTS.md, SKILL.md), `expose` (ACP agent, MCP server, A2A) | implement standards | **implement standards with explicit negotiation** (preferred and accepted revisions, typed refusal); never echo a peer's version | Version echo and unchecked versions are common (P5 F26, F12; P8 F11; P9 F11) | K3, K5, H2 |
| Surfaces | `reference-agent`, `server`, `web`, `expose`, `distribution`, `sdk` | own | **own as compositions over public part APIs**, carrying the safe defaults | Product defaults leak into SDK defaults otherwise (P3 §4.3 lesson 7; F3) | U1–U6 |
| Knowledge and retrieval | none (behind `tools`) | integrate (non-goal to own) | **integrate** through MCP and context sources with run-scoped credentials | P10 §7.2 | K3 |
| Low-code builder | none | non-goal in spec 1 | **non-goal** in spec 1; declarative documents as the source of truth | F6; P10 §7.2 | K7 |

### F14 — The own / adapt / integrate stance mostly holds; three layers change: hosting becomes an explicit own-plus-adapt layer, authority is split out of the harness, and model access adds the AI SDK as an integration with a dependency caveat

**Claim:** Wave 1 confirms the landscape's stance for the kernel, ledger, durable semantics, sandbox policy, tracing, evals, optimisation, orchestration, protocols and surfaces, and changes three layers: hosting is a layer of its own (own the contract and governance, adapt the shape from two converging open contracts, integrate two vendor protocols), authority is owned outside the harness because hosted participants are governable only that way, and model access integrates the AI SDK while keeping `hosting` independent of the same vendor.
**Status:** VERIFIED (as a derivation over the §6 rows); the sandbox row is provisional *pending S1*
**Evidence class:** derivation
**Evidence:** §6 rows and the findings they cite; A3 F4 and F5 (harness slot has native and hosted fillers; approval outside the harness); P7 F33; P6 F37; P7 §8.
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T19:56:02Z
**Counter-evidence:** (a) Integrating the AI SDK for `model` while competing with its `HarnessV1` couples Heniochos to a competitor's release cadence (P7 §8). (b) Owning a hosting contract while two vendors publish converging ones risks a third vocabulary nobody adopts; both are experimental, so convergence may still move (P7 F33 counter-evidence). (c) The sandbox row cannot be finalised until S1 measures TS-orchestrated OS enforcement (T2, T9).
**Implication for the spec:** X3 starts from this table; H1 records the `HarnessV1`/`AgentHarness` reconciliation; K4 records the AI SDK dependency decision with an exit path (`ModelClient` stays Heniochos-owned).
**Outline delta:** CONFIRMS OL-051 (stance tested and refreshed) with three changes; EXTENDS LB-54.

## 7. OL-060 / OL-061 consolidation and the P12-owned load-bearing claims (OL-075)

### 7.1 Harnesses named in the brief (OL-060; A1 coverage file)

| Harness | Verdict (compete / integrate / host) | Owning note and finding | Depth | Gap or caveat |
|---|---|---|---|---|
| Claude Code (via Claude Agent SDK) | compete + host; not integrate (proprietary) | P6 §8, F27–F35 | docs-only | H1 black-box spike owns fidelity (P6 §6); Claw Code may be read under Q-40 but no unit has, and its claims would be paper-level |
| Claude Managed Agents | host (low priority, as a compute worker) | P6 §8, F34 | docs-only | not brief-named; trace authority stays with the vendor |
| Codex | compete + host + integrate (evaluate selected crates) | P6 §8, F12–F26 | code-audit | — |
| opencode | compete + host (ACP v1 or HTTP) | P4 §8, F1–F12; P4r1 §5 | code-audit | — |
| Qwen Code | compete (including in hosting) + host (`qwen --acp`, daemon or A2A v1.0) | P4 §8; P4r1 §5, F19–F22 (FND-P4r1-006) | code-audit | competitor role widened by P4r1 |
| DeepSeek Harness | compete + host (ACP agent preferred); not a dependency | P2 §5, F18, F20, F29 (FND-P2-012) | code-audit | — |
| goose | host + compete; as a broker also competes with `hosting` | P9 §8, F22–F28; P11 §12.1, F17, F18 | code-audit + refresh | — |
| Zed agent | compete (harness); integrate (ACP editor client via `expose`); host only as an optional batch participant | P8 §11, F41–F48 (FND-P8-013) | screen at probe pin, unreleased at pin | GPL-3.0 crates: copying carries GPL obligations (Q-35) |
| OpenHands (app + SDK) | compete (SDK harness, Canvas console) + host the native agent through the Agent Server | P8 §11, F21–F34; P11 §12.1, F19, F20 | code-audit + refresh | — |
| Pydantic AI harness | compete + host + integrate at protocol edges | P5 §6, F1–F13 | code-audit | — |
| pi (pi-mono) | compete + host (RPC/SDK) + integrate selected parts (evaluate `pi-codemode`, `pi-ai`) | P3 §5, F1–F16 (FND-P3-012) | code-audit + refresh | — |
| cline | host + compete | P11 §12.1, F11–F14, F21 | refresh depth | four slices partial (P11 F21 counter-evidence) |
| mini-swe-agent | integrate as the control arm; host as a subprocess; does not compete | P11 §12.1, F15, F16, F21 | refresh depth | E3 uses it |
| "others on the market" | per row in §7.3 and the §8 register | P12 §8; X5 delta | — | — |
| Extra harnesses audited in wave 1 | OpenClaw compete + host (P3 §5); Kilo CLI and Gemini CLI compete + host (P4 §8, P4r1 §5); Antigravity CLI compete (docs-only) with black-box hosting routes (P4r1 F11); Hermes Agent and Letta Code host + compete (P9 §8); Omnigent compete (P8 §11); OpenAI Agents JS compete + integrate (P6 §8); Cloudflare Agents/Think compete + integrate selectively (P7 §8) | as cited | as cited | Antigravity is closed (docs-only) |

**Coverage result.** Every harness named in the brief has an owning note and a recorded verdict. No OL-060 gap remains. Caveats: Claude Code is docs-only by necessity; Zed is screened at a coordinator probe pin; cline is at refresh depth.

### 7.2 Frameworks named in the brief or in OL-002 (OL-061)

| Framework | Stance | Owning note |
|---|---|---|
| LangChain | compete (harness through Deep Agents) | P10 §6; P5 §6 |
| LangGraph | compete (integrate via the Server API as a hosted participant) | P10 §2.4, §6 |
| LlamaIndex | integrate (retrieval and parsing) | P10 §6, F19 |
| Haystack | integrate (context source via Hayhooks or tools) | P10 §6, F21 |
| Botpress | ignore (cloud-bound; ADK has no source or licence) | P10 §6, F26 |
| Dify | ignore (non-goal segment; non-OSI licence) | P10 §6, F25 |
| Helix | compete as positioning only; possibly host; never a dependency (Q-34) | P8 §11, F13; P10 §6 |
| Onyx | integrate (MCP with delegated scoped credentials) | P10 §6, F27 |
| Typesense | integrate (retrieval backend over HTTP) | P10 §6 |
| Inkeep | compete as positioning only; never a dependency (ELv2 plus Agent-Builder bar) | P10 §6, F24 |
| CrewAI | compete (positioning only) | P10 §6, F18 |
| Microsoft Agent Framework | compete on governance defaults and workflows; integrate at A2A, AG-UI and MCP hosting; host via A2A | P5 §6; P10 §3.5, §6 |
| Pydantic AI | compete; host as a participant; integrate at protocol edges | P5 §6; P10 §6 |
| DSPy | integrate (optimisers as proposers inside `improve`) | P10 §6, F28 |
| AutoGen / AG2 | ignore (archived; AG2 separate, Python) | P10 §6, F29 |
| smolagents | ignore | P10 §6 |
| Agno | compete (nearest open-source runtime-plus-hosting rival) | P10 §6, F30; F9 here |
| Google ADK 2.0 | compete (integrate over A2A and MCP) | P10 §6, F22, F23 |
| Strands TS | compete | P10 §4.5, §6 |
| Flowise / Langflow / n8n | ignore (archived; low-code segment; non-OSI) | P10 §7.1 |

**Coverage result.** Every framework named in the brief or OL-002 has an owning screen and a stance. No OL-061 gap remains.

### 7.3 Landscape rows with no brief entry (A1 coverage file)

| Row | Disposition | Basis |
|---|---|---|
| Crush, Aider, Grok Build, Kimi Code, Mistral Vibe | **gap, flagged**: Aider (PIN-050) and Mistral Vibe (PIN-051) are screen pins that P11 did not use; Crush was found by P11 with a NOASSERTION licence; Kimi CLI is archived; Grok Build is an AI SDK `HarnessV1` target. Disposition: §8 register (screen later by X5; Grok Build to H1 as a hosting target) | P11 §0, §13; P7 §9 |
| Laminar, Helicone, OpenLLMetry | T1 export targets, not competitors | P8 §4.2 (Laminar as OpenHands's tracing sink); P1 F14 (Mastra ships vendor exporters) |
| browser-use, Browserbase | K3 (integrate behind `tools`); Stagehand found by P2 | P2 §6 |
| Prime Agent, HKUDS OpenHarness, DGM, AIOS | not covered by any wave-1 note; research mechanisms only. Disposition: I2 (optimiser and self-improvement mechanisms), as A1 suggested | A1 coverage file |
| AutoGen/AG2, smolagents, Agno, Flowise/Langflow/n8n | dispositioned by P10 (§7.2 above) | P10 §6, §7.1 |

### 7.4 Load-bearing claims P12 owns or consolidates (OL-075; `docs/research/A1_artifacts/load-bearing-claims.csv`)

| Claim | Landscape claim (paraphrased) | Re-verified result | Basis |
|---|---|---|---|
| LB-01 | Every major framework vendor shipped a batteries harness on its SDK in 2026, so another loop is no reason to exist | **PARTIALLY VERIFIED**: batteries harnesses exist at the pins for Pydantic, LangChain (Deep Agents), MAF, OpenAI (sandbox agents), Anthropic (Agent SDK), Cloudflare (Think), Vercel (`HarnessV1`, `WorkflowAgent`), AWS (Strands `createHarness`) and Google (ADK 2.0 graph runtime); per-release dates were not re-verified by wave 1 except ADK 2.0's (P10 F22). The conclusion stands: the loop is not the differentiator | P5 F1, F14, F27; P6 F5, F27; P7 F3, F20, F24; P10 §4.5, F22 |
| LB-03 | Agent-application builders adopt frameworks | **UNVERIFIED** for adoption volume (vendor-claim class; no measurement); one inspected instance of a platform embedding a harness library (Dify on Pydantic AI) | P10 F25; F1 here |
| LB-05 | No single project covers the end-to-end loop | **VERIFIED** | §5, F11, F12 |
| LB-06 | Overlap-matrix cells; "no row above about five ●" | **CORRECTED**: cells re-derived (§5); headline holds; the "not TS or closed SaaS" qualifier fails for Mastra | F12 |
| LB-08 | TS lacks an open, complete option; Mastra nearest; MAF has no TS | **VERIFIED, narrowed**: true for the conjunction; open TS options now exist per layer; MAF still has no TS (Go added) | F13 |
| LB-54 | Own / adapt / integrate stance per layer | **VERIFIED with three changes** | §6, F14 |
| LB-55 | The six proposed non-goals | **VERIFIED**: all six survive (§9) | F17 |

### F15 — OL-060 and OL-061 are discharged: every brief-named harness and framework has an owning note and a recorded verdict; the remaining gaps are landscape-only rows and two unused screen pins

**Claim:** All thirteen brief-named harness entries and all fourteen brief or OL-002 frameworks (plus six landscape-only framework rows) have an owning note with a compete / integrate / host or compete / integrate / ignore verdict; the only uncovered items are the landscape-only harness row (Crush, Aider, Grok Build, Kimi Code, Mistral Vibe), whose Aider and Mistral Vibe screen pins P11 did not use, and the research row (Prime Agent, HKUDS OpenHarness, DGM, AIOS), which no wave-1 unit read.
**Status:** VERIFIED (local comparison of the A1 coverage file against the §7.1–§7.3 tables)
**Evidence class:** local-measurement
**Evidence:** `docs/research/A1_artifacts/named-project-coverage.csv` (35 lines, read 2026-10-21T19:40Z) row by row against §7.1–§7.3; the unused pins are recorded in P11 §0 ("Screen pins listed for P11 and not used by any finding").
**Retrieved:** 2026-10-21T19:40:00Z–2026-10-21T19:57:12Z
**Counter-evidence:** Verdicts for Claude Code (docs-only), Zed (probe pin, unreleased code), Agno, Strands TS and ADK (screen or docs depth) rest on thinner evidence than the code audits; a deeper read could move a verdict, most plausibly Agno's if its code routes hosted-harness approvals through AgentOS (OBS-P12-001).
**Implication for the spec:** O4's blind coverage check can take §7 as the OL-060/OL-061 record. The two uncovered rows go to the §8 register (X5 screens) and to I2.
**Outline delta:** CONFIRMS OL-060 and OL-061 (discharged); CONFIRMS OL-075 for LB-01, LB-03, LB-05, LB-06, LB-08, LB-54 and LB-55.

## 8. Discovered-project register (OL-062, OL-011)

The full register is `docs/research/P12_artifacts/discovered-projects.csv`: 79 rows consolidated from the discovered-projects tables of P1 §7, P2 §6, P3 §6, P4 §9, P4r1 §7, P5 §7, P6 §9, P7 §9, P8 §12, P9 §9, P10 §10 and P11 §13, plus the A2 `discovery-lead` pins whose suggested owner was a P unit, and the two A2 screen pins P11 did not use. Each row carries the finder, the finder's suggested owner, a P12 disposition (**add to a unit** 60, **screen later** 10, **out of scope** 9) and a reason. Self-descriptions are vendor-claim, as the finders recorded them.

**Rows that bear on positioning** (the rest are design inputs routed to their owners):

| Project | What it is (finder) | P12 disposition | Why it matters |
|---|---|---|---|
| Multica (Go, licence unread) | Self-hostable humans-and-agents platform whose backends host Claude Code and Codex (P4r1 §7, F20) | screen later (X5); H1 adapter reference after a licence read | another hosting competitor; reportedly bypasses or auto-accepts permissions |
| trueforge (PIN-075) | Self-described open-source agent harness runtime (A2 lead for P5) | screen later (X5, OBS-P12-002) | P5 did not disposition it; a possible library-of-parts competitor no note has read |
| ZCode (PIN-081) | Self-described coding agent harness (A2 lead for P4) | screen later (X5, OBS-P12-002) | P4 did not disposition it |
| onecli (PIN-082) | Self-described sandboxed agent harness for teams (A2 lead for S4) | add to S4; X5 positioning screen (OBS-P12-002) | a sandbox-first team harness could contest leg L2 |
| orca (PIN-079) | Self-described fleet workspace for coding agents (P8 metadata only) | screen later (X5; W3) | fleet competitor lead |
| OpenAI Agents API | OpenAI-hosted Codex harness with `codex exec-server` as executor (P6 F36) | add to H1 (low priority, compute-worker mode) | same shape as Claude Managed Agents: no trace authority for the host |
| AI SDK `HarnessV1` targets (Cursor, Cline, GitHub Copilot, Grok Build, fx) | Hosting targets with published adapters (P7 §9) | add to H1 | widens the hosting-target list; Grok Build covers part of the landscape-only harness row |
| ACP registry and its agents (auggie, codebuddy, autohand, corust-agent, factory-droid, stakpak) | Registry Zed fetches as its external-agent catalogue (P8 §12) | add to H1/H2; stakpak screen later | a catalogue of ACP participants for the generic ACP path (F4) |
| Trae Agent | Research-friendly Python CLI agent (P11 §13) | add to E3 | a second research baseline beside mini-swe-agent |
| Crush, Continue, Aider, Mistral Vibe | Product harnesses in the landscape-only row or the study (P11 §0, §13) | screen later (X5) | low positioning weight; licence boundary unread for Crush |
| Claw Code | Clean-room reimplementation from a leaked snapshot (P11 §13) | add to H1 (optional; paper-level only, Q-40) | not needed for positioning; any claim about Claude Code needs corroboration (Q-27) |

### F16 — Wave 1 discovered 79 adjacent projects; one is a further hosting competitor, four are unscreened harness leads that could bear on positioning, and none changes the G1 recommendations

**Claim:** Consolidating every discovered-projects table and the P-owned A2 discovery-lead pins yields 79 rows, of which 60 route to a design unit, 10 need a later screen and 9 are out of scope; the positioning-relevant residue is one further hosting competitor (Multica) and four harness leads whose suggested P owner did not disposition them (trueforge, ZCode, orca, plus onecli under S4), none of which has been read, so none changes the §10 recommendations but all should be screened before synthesis.
**Status:** VERIFIED (local consolidation; the leads' roles are vendor-claim)
**Evidence class:** local-measurement
**Evidence:** `docs/research/P12_artifacts/discovered-projects.csv` (79 data rows, column counts checked by a parse at 2026-10-21T19:59Z); the source tables cited in the `found_by` column; the A2 manifest rows PIN-075 to PIN-085 (`status` = `discovery-lead`, `notes` column) and PIN-050, PIN-051.
**Retrieved:** 2026-10-21T19:56:08Z–2026-10-21T19:59:44Z
**Counter-evidence:** Discovery in every P unit was bounded (30-minute cap, mostly 2–6 minutes used), so the register is a sample of the adjacent market, not a census; the landscape moves monthly (meta-plan §6.5).
**Implication for the spec:** X5 screens the ten "screen later" rows (OBS-P12-002) and O1 runs the final delta; H1 takes the hosting targets.
**Outline delta:** CONFIRMS OL-062 (register kept with dispositions and reasons); EXTENDS OL-011.

## 9. Non-goals (OL-050, OL-104, OL-106, OL-108) and remaining ecosystem pieces (OL-128, OL-011)

### 9.1 The six proposed non-goals

| Non-goal (landscape §5.3; OL id) | Verdict | Evidence for | Counter-evidence | Spec consequence |
|---|---|---|---|---|
| No model training or fine-tuning (OL-104) | **survives** | Every learning loop read changes prompts, memory, skills or harness code, not weights (P9 F1, F13, F16, F29); optimisers that matter are prompt or program proposers (DSPy GEPA, P10 F28) | Trainers that attach to agent runs exist (agent-lightning, P9 §9, metadata only); landscape's model–harness co-evolution row stays C4 | Keep. Exporting trajectories and rollouts for others' training stays in scope through `interop` (E3, E5) |
| No low-code visual builder in spec 1 (OL-106) | **survives, sharper wording** | F6; P10 §7.2 | Demand exists among non-developers (P10 §7.2) | Keep with P10's wording (REQ-POS-1403) |
| No enterprise search or RAG index (OL-107) | **survives** | P10 §7.2 (Onyx, LlamaIndex, Typesense are products with integration seams) | Some adopters want RAG out of the box (P10 F27) | Keep; run-scoped credentials on retrieval calls (P10 REQ-POS-1209) |
| No hosted SaaS in spec 1; self-hostable, local-first (OL-108) | **survives** | Every commercial vendor screened monetises a hosted control plane beside open code (P10 §7.2); product harnesses are adding multi-tenant control planes of their own (Qwen's Java control plane, P4r1 F22) | SaaS is how incumbents fund themselves; Agno's management UI points at a hosted domain (P10 F30) | Keep; the funding risk is carried into the G1 readout context (§10.1), not into scope |
| No new editor (OL-050) | **survives** | Editors attach through ACP: Zed is the most faithful ACP client seen (P8 F45, F48); Helix had to fork Zed to integrate (P8 F15) | Product harnesses ship their own editors or desktops (Antigravity, P4 F27; Kilo's VS Code Agent Manager, P4r1 F17) | Keep; `expose` provides the ACP agent server (P8 and P11 requirements) |
| No reimplementation of Temporal, ClickHouse or microVMs (OL-050) | **survives** | Own semantics, adapt engines (§6; P7 F32; P5 F5); trace stores stay separate projections (R1 F21) fed by export; microVM backends exist to adapt (Gondolin, Hyperlight, microsandbox; §8 register) | Owning the semantics still means owning a journal and a scheduler (R1 F20), which is engine-like work | Keep; R6 picks adapters |

### 9.2 Remaining ecosystem pieces (OL-128) and the A1 F12 gaps

| Piece | Wave-1 evidence | Decision | Why | Owner |
|---|---|---|---|---|
| Voice and realtime agents | OpenAI Agents JS ships voice transports (P6 F11); no other note met voice | **non-goal for spec 1**, recorded with a re-check trigger; the ledger and model plane must carry non-text media by reference so a later voice part needs no envelope change | No persona evidence (F1) and no hosted participant is voice-first; adding a realtime plane would enlarge C0/C1 (T10) | K4, R2 (media by reference); X5 re-check |
| Multimodal agents (images, files, computer use, browser use) | Computer-use and browser-use SDKs appear as harness add-ons (cua and Stagehand, P2 §6); Mastra's workspace tools have media handles (Q-33 record, K3 row) | **in scope as inputs and tool outputs by reference** (K3, K4); computer use and browser use **integrate** behind `tools` and `sandbox`; a dedicated multimodal agent product is a **non-goal** for spec 1 | Coding and research compositions need images and files; computer-use agents need sandboxes Heniochos already owns | K3, K4, S2 |
| Accessibility of surfaces | No wave-1 unit asked (A1 F12); no evidence either way | **add**: CLI/TUI output usable without colour or animation and readable by screen readers, a plain headless mode, and a pinned accessibility target for the web app chosen by U3 | Surfaces are owned compositions (§6); accessibility is cheap to specify early and costly to retrofit (derivation) | U2, U3, U6 |
| Notification channels | Qwen ships chat-platform channels with sender and group gates and pairing (P4 F23); Hermes ships a messaging gateway (P9 F11, §6); OpenClaw routes many channels (P3 F26); a "runs waiting on a human" view is a requirement shape (P10 F20, §8) | **add a minimal seam**: approval requests and run-state changes go to an outbound notification sink (one generic webhook-style sink at C1); chat-platform channel adapters are a **non-goal** for spec 1 | Approvals that wait on an absent person need to reach them (P10 REQ-POS-1213); channel adapters are product breadth | S7, U4, R5 |
| Prompt and asset registries | Skill and plugin registries exist (ClawHub, P3 §6; OpenHands extensions and the ACP registry, P8 §12); files persisted as hub commits (ContextHub, P5 F19); content-addressed skill mutation ledgers (Hermes, P9 F4); git-versioned memory (Letta, P9 F13) | **add** versioned, content-addressed artifacts for prompts, skills, profiles and agent definitions, referenced by hash from ledger events; a hosted public registry is a **non-goal** for spec 1 (U5 decides distribution) | Promotion (I1) and reproducible bundles (E4) need immutable references; hosting a registry is SaaS-like (OL-108) | U5, S6, I1, E4 |
| Retention, erasure and PII in captured content (A1 F12) | R1 adds per-family durability and retention classes and redaction labels in the envelope (R1 F22, F25) | **routed, not a non-goal** | Consequential for an append-only ledger | R2, T1, E5, L6 |
| Local or self-hosted model runtimes (A1 F12) | none in wave 1 | **routed, not a non-goal** | Q-5 local-first posture | K4, L5 |

### F17 — All six proposed non-goals survive wave 1, the builder non-goal with sharper wording

**Claim:** Training, the low-code builder, the RAG index, hosted SaaS, a new editor and engine reimplementation all remain non-goals for spec 1 on wave-1 evidence; the builder non-goal is restated so the declarative document is the source of truth, and SaaS carries a funding risk rather than a scope change.
**Status:** VERIFIED (as a derivation over §9.1, which cites P9, P10, P8, P4, P4r1, P5, P7 and R1 findings)
**Evidence class:** derivation
**Evidence:** §9.1 rows.
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T20:00:50Z
**Counter-evidence:** each row's counter-evidence column; the strongest is that every funded incumbent sells a hosted plane (P10 §7.2), so a non-SaaS Heniochos forgoes that feedback loop.
**Implication for the spec:** The spec restates the six non-goals with their re-check triggers (REQ-POS-1403).
**Outline delta:** CONFIRMS OL-050, OL-104, OL-106, OL-108 (and OL-107 via P10); CONFIRMS LB-55.

### F18 — Of the remaining ecosystem pieces, accessibility, a notification seam and content-addressed assets are added; voice and dedicated multimodal products are non-goals for spec 1; multimodal inputs ride on references

**Claim:** Wave 1 met notification channels and asset registries in several incumbents and met voice only in OpenAI Agents JS, so spec 1 should add three small obligations (accessible surfaces, an outbound notification sink for approvals and run state, content-addressed prompts, skills, profiles and definitions), carry images and files by reference through existing parts, and record voice/realtime agents, chat-channel adapters, dedicated multimodal products and a hosted public registry as non-goals with re-check triggers.
**Status:** PARTIALLY VERIFIED (presence of the pieces in incumbents is verified in the cited notes; accessibility has no wave-1 evidence and rests on a derivation)
**Evidence class:** derivation
**Evidence:** §9.2 rows. Derivation for accessibility: Heniochos owns its surfaces as compositions (§6), so no upstream will supply accessibility; a requirement stated at U2/U3 design time costs a test fixture, while a retrofit after the TUI and web app ship touches every view.
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T20:00:50Z
**Counter-evidence:** Each addition grows C1 (T10); the notification sink overlaps W3's tracker-as-control-plane recipe (P8 F35) and could be folded into it. No user evidence for accessibility demand was gathered.
**Implication for the spec:** REQ-POS-1404 to REQ-POS-1407.
**Outline delta:** Discharges OL-128 (each piece added or recorded as a non-goal); EXTENDS OL-011 and A1 F12.

### 9.3 Landscape corrections beyond the accepted addenda

### F19 — Five landscape statements need a dated addendum beyond Q-29, Q-31, Q-36, Q-37 and Q-39: hosting is not a gap, default-on isolation is not Codex-only, the §4 matrix is superseded, its "not TS or closed SaaS" qualifier fails, and "TS lacks an open option" holds only for the conjunction

**Claim:** The accepted addenda already correct Mastra, pi, OpenClaw, Kilo, opencode, OpenHands, Helix, Deep Agents, the P10 platforms, Agno and four study-derived statements, but five positioning statements in the landscape still read against wave-1 evidence: (1) hosting third-party harnesses as an open position (§1 finding 5, §5.2 item 5) when Qwen Code, DSH, Letta Code, goose, MAF, the AI SDK and Cloudflare also host (F2); (2) "only Codex ships default-on OS isolation" (§3.2 gap 1) when Zed's terminal tool is sandboxed by default at its probe pin (F8); (3) the §4 matrix cells, superseded by §5 here (F12); (4) the §4 qualifier that close rows are "not TS or put the measurement plane in closed SaaS", which Mastra contradicts (F12); (5) §5.2 item 4 "TypeScript lacks an open, complete option", true only for the conjunction (F13).
**Status:** VERIFIED (each item rests on findings cited in F2, F8, F12 and F13; the Zed item is unreleased at pin)
**Evidence class:** derivation
**Evidence:** F2 (hosting incumbents with their note citations), F8 (P8 F44 for Zed; P6 F15, F16 for Codex), F12 (cell list and counts), F13.
**Retrieved:** 2026-10-21T19:38:59Z–2026-10-21T20:01:15Z
**Counter-evidence:** Item 2 rests on unreleased Zed code at a shallow probe clone (P8 §7.1); a release could change the default. None of these items was spot-checked as a P12 claim; each inherits its source finding's spot-check status: P4r1 F20 and P8 F44 were both in their units' acceptance samples, whose only PARTIALs concern other findings (FND-P4r1-011 on F15; FND-P8-018 on a baseline range), as recorded in the ledger change log.
**Implication for the spec:** The coordinator may record a dated addendum under the Q-29 practice (open question 1, proposed §Q row). Until then, the spec and later units cite §5 and F2 here, never landscape §4 or §5.2 items 4–5.
**Outline delta:** CORRECTS landscape §1 finding 5, §3.2 gap 1, §4 and §5.2 items 4–5. Landing: landscape addendum via proposed §Q row.

## 10. G1 operator readout (Q-21)

<!-- BEGIN G1 OPERATOR READOUT (Q-21). Prepared by P12 for the coordinator to present. No answer is assumed. -->

**What this asks.** Q-21 asks the operator to confirm or revise six working hypotheses: persona (Q-1), framing (Q-2), product/library balance (Q-4), hosting priority (Q-10), reference-agent domain breadth (Q-12) and the visual builder (Q-13). Each question below is bounded: two to four options, one marked as P12's recommendation, the alternatives with their consequences, and the wave-1 evidence that makes the question timely now. The questions are independent; any option may be chosen, or a free-text answer given (recorded per meta-plan §9.6). Nothing below is a decision until the operator answers.

### 10.1 Context in five lines

1. The thesis is defensible against all eighteen required incumbents and the extra rows, but only as the conjunction of its four legs; each leg alone is shipped or partly shipped by someone (F11, §3.5).
2. Hosting third-party harnesses is no longer a gap: at least eleven incumbents do it, almost all without routing the hosted harness's permissions through their own authority (F2).
3. Default-on OS isolation exists only in Codex and in Zed's terminal tool; one record shared by durable, trace and eval data exists nowhere (F8, §3.5).
4. The six non-goals survive. Every funded incumbent sells a hosted control plane, so a non-SaaS Heniochos carries a funding and feedback risk that is not itself a scope question (F17).
5. A separate coordinator question proposes a landscape addendum (F19); it is not part of Q-21.

### G1-1 — Persona (Q-1)

**Question.** Who is Heniochos's primary adopter in spec 1?

| Option | Text | Consequences |
|---|---|---|
| **A** | Keep as worded: teams building agent products on an SDK; harness researchers and evaluators as the differentiating audience; a reference coding agent as dogfood | No change to briefs. Leaves open whether "on an SDK" means the kernel or the parts, which framework-aversion evidence makes material (P11 F3) |
| **B (recommended)** | Keep, sharpened: TypeScript teams building agent products or internal agent platforms who adopt Heniochos parts (sandbox, authority, budget, ledger, hosting, evals) with or without the kernel; researchers and evaluators as the differentiating audience; the reference coding agent as dogfood | U1 and K7 make standalone adoption of `budget`, `authority`, `sandbox`, `ledger` and `hosting` the first acceptance test (P11 F22); every part needs its own docs and conformance kit (A3 F11, F12), which adds packaging cost |
| **C** | Researchers and evaluators first (lab-first persona) | E2, E4 and I1 become the core; the reference agent and server shrink; the audience is narrow and the prior program's fixture-only outcome is the warning (A4 F1) |
| **D** | Platform teams that run many third-party harnesses under one governance layer (governed-hosting-first persona) | H1, H3 and the S stream dominate; Heniochos meets Omnigent, Qwen Code and Agno head-on (P8 §9; P4r1 F20; P10 F30); T4 carries the program before the H1 spike has measured it |

**Why B.** Production harnesses import libraries but not loop-owning frameworks (P11 F3), the parts a hand-rolled loop would adopt first are exactly the standalone ones (P11 F22), platforms do embed harness libraries (P10 F25), and the measurement audience still has no incumbent (P1 F13; P9 F29). B keeps the hypothesis and removes the ambiguity that the counter-evidence targets (F1).
**Timely evidence.** P11 F3, F22; P10 F25; P1 F13; P9 F29; P3 F35 (products forked the pi loop SDK).
**Unblocks.** U1, U2, K7, O1.

### G1-2 — Framing (Q-2)

**Question.** How should the spec frame what Heniochos is?

| Option | Text | Consequences |
|---|---|---|
| **A** | Keep as worded: platform body + lab differentiator + hosted-participant class | Risks a novelty claim for hosting that wave 1 shows is false (F2); claims could be falsified by pointing at Qwen Code, Mastra or the AI SDK |
| **B (recommended)** | Keep the structure, reword the differentiator as the conjunction: "a platform of parts whose differentiator is one record and enforced safety for every run, native or hosted, with a lab on that record"; hosted participants are framed as governed hosting with declared fidelity | Every novelty claim in the spec names the conjunction and the closest incumbent per leg, with a falsification test (REQ-POS-1400); a live four-leg demonstration becomes T8's acceptance evidence (REQ-POS-1401) |
| **C** | Lab first: assemble, run, compare and evolve harnesses as experimental objects; platform parts serve the lab | The one unclaimed leg leads; fewer parts at C0/C1; narrow audience; T3's value claim is still untested (§4) |
| **D** | Governed meta-harness first: lead with one control plane over every harness; platform parts are secondary | Leads with the leg Omnigent contests most (P8 F3–F6); depends on the H1 spike; the native kernel and lab become later work |

**Why B.** It keeps the operator's structure while matching the evidence: the conjunction is unclaimed (F11), the platform body is crowded (P1 §6; §3.2), and "hosted participants" differentiates only when governed (F2; P1 §6 OL-037 note).
**Timely evidence.** F2, F11; P1 §6; P8 §9; R1 F24 (integration is a product bet).
**Unblocks.** O1, K7, H1.

### G1-3 — Product and library balance (Q-4)

**Question.** How should the reference agent relate to the library of parts in spec 1?

| Option | Text | Consequences |
|---|---|---|
| **A (recommended)** | Keep: both, with the product built only on public SDK APIs, plus two rules: product defaults (sandbox on, budgets on, deny-first) live in the `reference-agent` and `sdk` compositions, and any hook the product needs becomes a typed public seam with a dated deprecation policy | U2 is constrained by U1's public surface; K1 and K7 add host decision seams up front (P3 F19, F35); C0 still holds 17 parts, so X4 must size each minimally (A3 F13) |
| **B** | Library first: C0 ships the parts plus a headless reference CLI only; the basic interactive mode moves to C1 | Smaller C0 (helps T10); weaker dogfood and adoption wedge; the reference agent cannot show the four legs interactively until C1 |
| **C** | Product first: the reference coding agent leads and parts are extracted as they stabilise | Fastest visible product, but it competes on harness features where incumbents ship monthly (F8 counter-evidence c) and invites the private-hook path that ended in forks (P3 F18, F19) |

**Why A.** A complete agent can be a published list of parts (P5 F1); incumbents do both (P1 F19); the public-API rule turns the fork risk into seam requirements (P3 F35) (F3).
**Timely evidence.** P5 F1; P3 F19, F35, §4.3 lesson 7; P1 F19; A3 F13.
**Unblocks.** U1, U2, K7, K1.

### G1-4 — Hosting priority (Q-10)

**Question.** Which third-party harnesses does spec 1 host, and at what fidelity?

| Option | Text | Consequences |
|---|---|---|
| **A** | Keep as worded: host 1–2 foreign harnesses in v1; H1 chooses which | No change; H1 decides on its own evidence |
| **B** | Name two first-class adapters now, Codex app-server and the Claude Agent SDK (C1); the generic ACP client waits for C2 | Highest fidelity (P6 §6); most brief-named harnesses (goose, cline, opencode, Qwen, Gemini, DSH, OpenClaw) cannot be hosted in spec 1, while incumbents host several of them |
| **C (recommended)** | Two first-class adapters (Codex app-server, Claude Agent SDK) plus a generic ACP client in the same tier (C1); every ACP participant carries a declared fidelity record and runs inside a Heniochos sandbox by default | H1 builds three adapters and a conformance kit; ACP v1 limits (inferred turn boundaries, permission only where the agent asks) are declared, not hidden (P8 §8; P8 REQ-POS-1000, REQ-POS-1010); the paid H1 spike stays within its $25 allocation by covering only the two first-class participants |
| **D** | Defer hosting past C1 and differentiate first on the ledger and the lab | T4 stays untested until late; the framing loses its hosted element; the hosting space stays with Qwen, Mastra, OpenHands and Agno |

**Why C.** The two first-class adapters are the only participants that reach useful fidelity on paper (P6 §6), while ACP v1 is the only route for most named harnesses (P4 §8; P4r1 §5; P9 §8; P11 F14) and H1's own contract already names ACP; declaring fidelity rather than hiding it is the governed-hosting differentiator (F2, F4).
**Timely evidence.** P6 §6; P8 §8; P11 F14; P4r1 F20; P7 F33; F2, F4.
**Unblocks.** H1 (and H3 after it), K1 (the `Participant` seam), O1.

### G1-5 — Reference-agent domain breadth (Q-12)

**Question.** Which domains do the reference compositions cover in spec 1?

| Option | Text | Consequences |
|---|---|---|
| **A** | Keep as worded: coding and research in spec 1, with tiering left to X4 | No change; X4 may still place research after C0 |
| **B (recommended)** | Coding is the C0 reference domain; research ships in spec 1 as a second published composition at C1 | U2's C0 work is coding only; research reuses the same parts plus retrieval integrations under run-scoped credentials (P10 REQ-POS-1209); E1 decides how research runs are scored |
| **C** | Coding only in spec 1; research deferred | Smallest scope; narrows the persona; research users go to Pydantic or Deep Agents (P5 F1, §5.1) |
| **D** | Coding, research and an operations/automation composition (recipes, schedules, tracker-driven runs) | Adds R5 and W3 surface early; goose and Symphony show the shape (P9 F22–F26; P8 F35); grows C1 (T10) |

**Why B.** Every hostable harness, benchmark playbook and control arm found in wave 1 is coding-shaped (P6 §6; P5 F13; P11 §12.1), while research is cheap as a composition (P5 F1) but has no wave-1 evaluation evidence yet (F5).
**Timely evidence.** P5 F1, F13; P11 §12.1; P10 §7.2; F5.
**Unblocks.** U2, K1, O1.

### G1-6 — Visual builder (Q-13)

**Question.** What does spec 1 commit to about visual authoring?

| Option | Text | Consequences |
|---|---|---|
| **A (recommended)** | Keep "later", with P10's sharper wording: no builder in spec 1; agent and workflow definitions are versioned, statically validated declarative documents; the code SDK compiles to the same document and an Agent Skill can author it, so a later editor edits data, not code | K7 defines the document schema as the source of truth (P10 REQ-POS-1206, REQ-POS-1214); U1's SDK compiles to it; executable configuration is excluded (P2 F14) |
| **B** | Keep as originally worded (later; definitions declarative), without the source-of-truth commitment | Less upfront schema work; a later editor may need code merge, which Inkeep shows is costly (P10 F24) |
| **C** | Add a read-only visual view of definitions and runs in spec 1 (graph and trace views in U3), with no editing | Small U3 growth that overlaps the trace viewer; no authoring promise |
| **D** | Ship a builder in spec 1 | Contradicts the persona (F1) and the non-goal (F17); competes with Inkeep (ELv2), Langflow and Dify (P10 §6, §7) |

**Why A.** Four frameworks pair code with a declarative document that needs no builder; existing builders are experimental, one-way or licence-barred (P10 §7.2) (F6).
**Timely evidence.** P10 §7.2, F15, F18, F21, F23, F24; P2 F14.
**Unblocks.** K7, U1, O1 (and U3 for option C).

### 10.2 Downstream units by question

| Unit | Waits on |
|---|---|
| K1 (loop and execution envelope) | G1-3 (host decision seams), G1-4 (`Participant` seam), G1-5 (reference compositions) |
| K7 (component contracts, harness definitions) | G1-1, G1-2, G1-3, G1-6 |
| H1 (participant ABI and adapters) | G1-2, G1-4 |
| U1 (SDK and package architecture) | G1-1, G1-3, G1-6 |
| U2 (reference agent) | G1-1, G1-3, G1-5 |
| O1 (synthesis) | all six |

<!-- END G1 OPERATOR READOUT (Q-21) -->

## Question coverage

| # | Unit question, deliverable or obligation (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | Do the Q-1, Q-2, Q-4, Q-10, Q-12 and Q-13 hypotheses hold on wave-1 evidence, and what would change them? | §2, F1–F6 (each with evidence for and against and a "what would change it" line) | answered |
| Q2 | Is the differentiation thesis defensible against each closest incumbent? | §3.1–§3.5, F7, F8, F10, F11; all eighteen required incumbents have a row, each citing wave-1 notes | answered (defensible only as the conjunction) |
| Q3 | Verified overlap matrix and refreshed own / adapt / integrate stance per layer | §5 (F12, F13); §6 (F14) | answered |
| Q4 | Which missing ecosystem pieces did wave 1 discover? | §8 (F16, `P12_artifacts/discovered-projects.csv`); §9.2 (F18) | answered |
| D1 | Positioning note with the verified overlap matrix and own / adapt / integrate table | this note, §5 and §6 | answered |
| D2 | G1 readout with recommendations, alternatives and consequences for Q-21 | §10 (G1-1 to G1-6, §10.2) | answered |
| A1 | Each incumbent comparison cites wave-1 notes, not the landscape | §3 tables and §5 Basis column cite notes and findings only; the landscape is used as a map and for its accepted addenda | answered |
| A2 | Bounded questions with a recommendation each; no pre-filled answer | §10: 2–4 options per question, one recommendation, alternatives and consequences, timely evidence, downstream units; no answer assumed | answered |
| Theses | Mark T1–T10 that wave 1 bears on | §4 | answered (provisional) |
| OL-001 | Compete with the named harnesses | §3.3, §7.1, F8 | answered |
| OL-002 | Overlap with orchestration and app frameworks | §3.4, §7.2, F10 | answered |
| OL-003 | What to build, why, where it fits, what it overlaps | §3.5, F11; §6 | answered |
| OL-011 | Whatever else a complete ecosystem needs | §8, §9.2, F16, F18 | answered |
| OL-025 | Q-1 to Q-15 tested as hypotheses (P12's six) | §2 | answered for Q-1, Q-2, Q-4, Q-10, Q-12, Q-13 |
| OL-037 | H8 integration as a defensible position | F7, F11; §4 T8 | answered (supports weakly, conjunction form) |
| OL-050 | Non-goals confirmed or revised | §9.1, F17 | answered |
| OL-051 | Own / adapt / integrate per layer | §6, F14 | answered |
| OL-060 | Every brief-named harness has an owner and a verdict | §7.1, F15 | answered |
| OL-061 | Every brief-named framework has a screen and a stance | §7.2, F15 | answered |
| OL-062 | Discovered-project register with dispositions | §8, F16, `P12_artifacts/discovered-projects.csv` | answered |
| OL-075 | Load-bearing claims re-verified before shaping a requirement | §7.4 (LB-01, LB-03, LB-05, LB-06, LB-08, LB-54, LB-55) | answered (LB-01 partial, LB-03 unverified, both stated) |
| OL-077 | Gate readouts are bounded, with recommendation, alternatives, consequences, timely evidence; no pre-filled answers | §10 | answered |
| OL-081 / 082 / 084 / 090 / 092 / 093 | Q-1, Q-2, Q-4, Q-10, Q-12, Q-13 tested | F1, F2, F3, F4, F5, F6 | answered (confirmation at G1 and O5) |
| OL-104 / 106 / 108 | Non-goals: training; low-code builder; hosted SaaS | §9.1, F17 | answered |
| OL-128 | Voice/realtime and multimodal, accessibility, notification channels, prompt and asset registries | §9.2, F18 | answered |

## What I did not examine

- **Finding bodies beyond those named.** For each prerequisite note I read the summary, tables, finding headings, verdict tables, discovered projects and closing sections, and opened finding bodies only where a cell or recommendation rests on them (P4r1 F20, P8 F23 and F44, P6 F15, P7 F5, P10 F22, F30, §4.5, P9 F21, P11 F3, F21, F22, R1 F24, A1 F12, A4 F24). *Disposition:* out of scope for a synthesis unit; each source finding was accepted with a spot-check, and P12 applies the errata rows listed in §0.
- **Source code.** No repository was re-read and the note makes no code citations. *Disposition:* out of scope (synthesis over pinned, spot-checked notes).
- **S1 local sandbox (in progress), E1, L1 (not done).** *Disposition:* deferred to S1 (T2, T9 and the sandbox row of §6 are marked pending S1), E1 (research evaluation, F5; Agents JS eval entry point) and L1 (T9).
- **Agno's Approvals, Tracing and Observability pages and its code.** *Disposition:* observation obligation OBS-P12-001.
- **The 79 discovered projects beyond their finders' metadata.** *Disposition:* routed per row in the register; the ten "screen later" rows are OBS-P12-002.
- **Deeper reads of screen-depth rows (Strands TS, Google ADK, Claude Agent SDK, Zed).** *Disposition:* X5 delta (OBS-P12-003); Claude Agent SDK fidelity is the H1 spike's.
- **Harbor and promptfoo** (landscape §4 row). *Disposition:* deferred to E1 and E3.
- **Claw Code.** Readable under Q-40 but not needed for positioning. *Disposition:* H1 (optional; paper-level only).
- **Helix code.** *Disposition:* out of scope (Q-34: positioning only; P8's reading suffices).
- **Adoption and market data** (stars, downloads, revenue) and LB-03's adoption volume. *Disposition:* out of scope (LB-56 marks such figures not load-bearing; the persona question does not depend on them); LB-03 is recorded as UNVERIFIED (§7.4).
- **Per-release dates behind LB-01.** *Disposition:* X5 (not load-bearing; the conclusion rests on what ships at the pins).
- **Landscape §2 layer-table rows outside the A1 coverage file.** *Disposition:* X5 delta.
- **Funding and sustainability of a non-SaaS project.** *Disposition:* out of scope (operator and L4; noted in §10.1).
- **`local-only-docs/`.** Not needed and not read.

## Open questions

1. **Landscape addendum for five positioning statements (operator; proposed §Q row, id to be assigned).** Under the Q-29, Q-31, Q-36, Q-37 and Q-39 practice, should a dated addendum record F19's corrections: (a) hosting third-party harnesses is not an open position (Qwen Code, DSH, Letta Code, goose, MAF, the AI SDK and Cloudflare also host; F2); (b) default-on OS isolation is not Codex-only (Zed's terminal tool, unreleased at pin; F8); (c) the §4 matrix is superseded by P12 §5 (F12); (d) §4's "not TS or closed SaaS" qualifier fails for Mastra (F12); (e) §5.2 item 4 holds only for the conjunction (F13)? Options as proposed: dated addendum now (recommended, consistent with earlier rulings); defer to X5; no change.
2. **Q-21 (operator; existing gated row).** The coordinator presents §10 (G1-1 to G1-6). P12 does not answer it.
3. **Screens before synthesis (X5).** The ten "screen later" register rows and onecli's positioning (OBS-P12-002); a re-check of the five closest incumbents for closure of any leg (OBS-P12-003).
4. **Agno code-level check (X5 or H1).** Do hosted harnesses route approvals, budgets or traces through AgentOS (OBS-P12-001)?
5. **Generic ACP client scope (H1).** Depends on the G1-4 answer; H1 reconciles `HarnessV1` and `AgentHarness` either way (P7 F33).
6. **Research-agent evaluation (E1).** Is there a harness-neutral research benchmark (F5)?
7. **Contract routing for A1 F12 gaps (coordinator).** Retention and erasure (R2, T1, E5, L6) and local model runtimes (K4, L5) are routed in §9.2; the coordinator may add them to those units' questions. No operator decision is needed.

## Spec requirements emitted

- REQ-POS-1400 — The spec's positioning section states the differentiator as the conjunction of the four legs (one record feeding trace and evals; default-on enforcement for native and hosted runs; standalone parts; governed hosting with declared fidelity), names the closest incumbent per leg (P12 §3.5) and gives a falsification test; no spec text claims uniqueness for hosting, a closed loop, default-on isolation or TypeScript alone · engineered · C0 · source F2, F11
- REQ-POS-1401 — A live four-leg demonstration runs one task with the native kernel and with a hosted first-class participant inside the same default-on sandbox, under one `DecisionPoint` and budget, records both to one ledger, scores both with one eval and compares them in one matched-budget experiment cell; it is the acceptance evidence for thesis T8 · live-executed · C1 (native leg C0) · source F11, F4
- REQ-POS-1402 — Before synthesis, X5 and O1 re-check the verified overlap matrix (P12 §5), the five closest incumbents (Mastra, Omnigent, Qwen Code, Cloudflare Agents, Vercel AI SDK) and the register's "screen later" rows; any leg an incumbent closes becomes a finding that updates REQ-POS-1400 · engineered · C0 (program) · source F7, F11, F12, F16
- REQ-POS-1403 — The spec restates the spec-1 non-goals with re-check triggers: model training or fine-tuning; a low-code visual builder (declarative documents are the source of truth); an enterprise RAG index; hosted SaaS; a new editor; reimplementing durable engines, trace stores or microVMs; voice/realtime agents; chat-platform channel adapters; dedicated multimodal agent products; a hosted public asset registry · engineered · C0 · source F6, F17, F18
- REQ-POS-1404 — CLI and TUI output never relies on colour or animation alone and offers a plain headless mode readable by screen readers; the local web app meets an accessibility conformance target that U3 pins · fixture-verified · C0 (CLI), C1 (web) · source F18
- REQ-POS-1405 — Approval requests and run-state changes are emitted to an outbound notification sink (one generic sink) so a person away from the terminal can be reached; the sink receives no secrets and its deliveries are recorded on the ledger · fixture-verified · C1 · source F18
- REQ-POS-1406 — Prompts, skills, profiles and agent and workflow definitions are versioned, content-addressed artifacts referenced by hash from ledger events; promotion records and reproducible bundles refer only to such hashes · fixture-verified · C1 (C0: the hash of every loaded definition and skill is recorded on the run) · source F18
- REQ-POS-1407 — The ledger envelope and the model plane carry non-text media (images, files, audio) by artifact reference, so a later voice or multimodal part needs no envelope change · fixture-verified · C0 · source F18

## Proposed register entries

The coordinator merges these; P12 edits no register.

**sources.csv**

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-P12-001,https://docs.agno.com/agent-os/multi-framework/overview,Agent Harnesses (AgentOS multi-framework overview),Agno Inc.,2026-10-21T19:44:49Z,page undated,vendor-claim,"Fetched as text; the navigation lists Approvals, Tracing and Output Evaluation pages that were not read; no code read"
SRC-P12-002,https://docs.agno.com/agent-os/multi-framework/tools,Connect Your Tools (AgentOS harnesses),Agno Inc.,2026-10-21T19:44:49Z,page undated,vendor-claim,Example configurations for Claude and Codex agents; no code read
SRC-P12-003,https://docs.agno.com/use-cases/harnesses-as-a-service,Claude and Codex as Services (Agno),Agno Inc.,2026-10-21T19:44:49Z,page undated,vendor-claim,Re-fetch of the page behind SRC-P10-022 for OBS-P10-003; no code read
```

**findings.csv**

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P12-001,P12,major,"Q-1 persona holds, sharpened: the primary adopter takes Heniochos parts (sandbox, authority, budget, ledger, hosting, evals) with or without the kernel; researchers and evaluators remain the unclaimed differentiating audience",open,"Framework aversion targets loop owners, not libraries (P11 F3, F22); no incumbent has factorial experiments (P1 F13); LB-03 adoption unmeasured",Q-21 (G1-1); U1; K7; O5,docs/research/P12_positioning_and_g1_readout.md F1
FND-P12-002,P12,major,"Q-2 framing holds in structure, but hosting third-party harnesses is occupied by at least eleven incumbents, so the differentiator must be worded as the conjunction with governed hosting",open,"Mastra, Qwen Code, OpenHands, DSH, Letta Code, goose, Omnigent, Cloudflare, AI SDK, MAF and Agno host; most without routing permissions (F2)",Q-21 (G1-2); O1; REQ-POS-1400,docs/research/P12_positioning_and_g1_readout.md F2
FND-P12-003,P12,minor,"Q-4 product and library holds, with two rules: product defaults live in compositions; any hook the reference agent needs becomes a typed public seam",open,Pydantic Coder is a list of parts (P5 F1); pi-based products forked over missing host seams (P3 F19 and F35),Q-21 (G1-3); U1; U2; K7,docs/research/P12_positioning_and_g1_readout.md F3
FND-P12-004,P12,major,"Q-10 holds, refined: first-class adapters are Codex app-server and the Claude Agent SDK; a generic ACP client is the declared-fidelity breadth path",open,P6 §6 fidelity grades; ACP v1 is the only route for most named harnesses; P8 §8 break points,Q-21 (G1-4); H1,docs/research/P12_positioning_and_g1_readout.md F4
FND-P12-005,P12,minor,"Q-12 holds for coding; research fits as a second published composition at C1 because wave 1 found hosted harnesses, benchmarks and a control arm only for coding",open,P5 F1 and F13; P11 §12.1; research evaluation untested pending E1,Q-21 (G1-5); U2; E1,docs/research/P12_positioning_and_g1_readout.md F5
FND-P12-006,P12,minor,"Q-13 holds with P10's sharper wording: no builder in spec 1; versioned declarative documents are the source of truth and the code SDK compiles to them",open,P10 §7.2; executable configuration excluded (P2 F14),Q-21 (G1-6); K7,docs/research/P12_positioning_and_g1_readout.md F6
FND-P12-007,P12,major,"Against TS platforms and runtimes the thesis is defensible only as the conjunction: no TS incumbent shares identity across durable, trace and eval records or isolates by default, but hosting, separable seams and durable approvals each ship somewhere",open,"§3.2; Mastra, Cloudflare and the AI SDK are 'defensible, narrow'",O1; X5; REQ-POS-1400; REQ-POS-1402,docs/research/P12_positioning_and_g1_readout.md F7
FND-P12-008,P12,major,"Product and vendor harnesses contest single legs (Codex and Zed's terminal tool isolate by default; pi ships separable parts; Qwen relays hosted permissions; opencode V2 is event-sourced) but none puts evals on its run record",open,"§3.3; Codex sets the L2 bar for Heniochos defaults (pending S1)",S1; S3; O1,docs/research/P12_positioning_and_g1_readout.md F8
FND-P12-009,P12,minor,"OBS-P10-003 at docs depth: Agno's hosted Claude and Codex harnesses share storage, API, streaming and background execution, but permissions stay in each harness's settings and the external-agent tracing integration is pending",open,Three Agno docs pages (SRC-P12-001 to SRC-P12-003); approvals and tracing pages and code not read,H1; X5; OBS-P12-001,docs/research/P12_positioning_and_g1_readout.md F9
FND-P12-010,P12,major,"Against batteries libraries and meta-harnesses the thesis is narrowest: Pydantic contests the parts leg (Python), Omnigent the governed-hosting leg; OpenHands and Agno host without governance",open,§3.4; re-derive Omnigent's capability record and bench and MAF's approval binding,H1; S3; O1,docs/research/P12_positioning_and_g1_readout.md F10
FND-P12-011,P12,major,"The differentiation thesis is defensible against every incumbent read only as the conjunction of its four legs under safe defaults; each leg alone is shipped or partly shipped; durability unverified given incumbent velocity",open,"§3.5; R1 F24 (integration is a product bet); Mastra could close two legs cheaply",O1; X5; REQ-POS-1400; REQ-POS-1401; REQ-POS-1402,docs/research/P12_positioning_and_g1_readout.md F11
FND-P12-012,P12,major,"Verified overlap matrix (31 rows plus a One record column) supersedes landscape §4: no row above five full marks, but more than thirty cells change and the 'not TS or closed SaaS' qualifier fails for Mastra",open,Each cell cites a wave-1 finding (§5 Basis column),O1 positioning; X5; landscape addendum via proposed §Q row,docs/research/P12_positioning_and_g1_readout.md F12
FND-P12-013,P12,minor,"LB-08 narrowed: TS lacks an open option only for the conjunction; open TS options exist for hosting, durable execution and separable parts; MAF still has no TypeScript",open,"P7 F20, F25; P3 F1; P6 F5; P4r1 F20; Q-37 addendum",O1; landscape addendum via proposed §Q row,docs/research/P12_positioning_and_g1_readout.md F13
FND-P12-014,P12,major,"Own / adapt / integrate stance holds with three changes: hosting is an explicit own-plus-adapt layer; authority is owned outside the harness; model access integrates the AI SDK with a dependency caveat",open,"§6 table mapped to A3 parts; P7 F33; P6 F37; A3 F5; sandbox row pending S1",X3; H1; K4; S3,docs/research/P12_positioning_and_g1_readout.md F14
FND-P12-015,P12,info,"OL-060 and OL-061 discharged: every brief-named harness and framework has an owning note and a verdict; uncovered items are the landscape-only harness row (Aider and Mistral Vibe pins unused) and the research row (Prime Agent, OpenHarness, DGM, AIOS)",open,Local comparison of the A1 coverage file against P12 §7,A1 coverage; O4; X5; I2,docs/research/P12_positioning_and_g1_readout.md F15
FND-P12-016,P12,minor,"Discovered-project register: 79 rows (60 add to a unit, 10 screen later, 9 out of scope); Multica is a further hosting competitor; trueforge, ZCode, orca and onecli are unscreened harness leads",open,docs/research/P12_artifacts/discovered-projects.csv,X5; H1; OBS-P12-002,docs/research/P12_positioning_and_g1_readout.md F16
FND-P12-017,P12,minor,"All six proposed non-goals survive wave 1 (training, low-code builder, RAG index, hosted SaaS, new editor, engine reimplementation); the builder non-goal gets sharper wording; SaaS carries a funding risk, not a scope change",open,§9.1,O1; REQ-POS-1403,docs/research/P12_positioning_and_g1_readout.md F17
FND-P12-018,P12,minor,"OL-128: add accessibility of surfaces, an outbound notification sink for approvals and run state, and content-addressed prompts, skills, profiles and definitions; voice/realtime agents, chat-channel adapters, dedicated multimodal products and a hosted public registry are non-goals for spec 1; media by reference",open,§9.2; accessibility rests on a derivation,U2; U3; U4; U5; S7; S6; K4; R2; REQ-POS-1404 to REQ-POS-1407,docs/research/P12_positioning_and_g1_readout.md F18
FND-P12-019,P12,major,"Five landscape statements need a dated addendum beyond the accepted ones: hosting is not an open position; default-on isolation is not Codex-only; the §4 matrix is superseded; its 'not TS or closed SaaS' qualifier fails; 'TS lacks an open option' holds only for the conjunction",open,"F2, F8, F12, F13; Zed item unreleased at pin",landscape addendum via proposed §Q row,docs/research/P12_positioning_and_g1_readout.md F19
```

**observation-obligations.csv**

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P12-001,"Do hosted Claude and Codex harnesses in Agno AgentOS route approvals, budgets or traces through AgentOS, or only through each harness's own settings?",X5 (with H1),Before O1,"Code read of agno-agi/agno at a pinned SHA (multi-framework adapters), or the AgentOS Approvals and Tracing documentation pages",P12 §3.4 Agno row; F15 caveat,docs/research/X5_*.md,open
OBS-P12-002,"Positioning screens for the register's 'screen later' rows (trueforge, ZCode, orca, Multica, oh-my-pi, stakpak, Crush, Continue, Aider, Mistral Vibe) and for onecli as a sandbox-first team harness",X5,Before O1,"Screen-depth read at pinned SHAs: README and docs, licence boundary, sandbox default, hosting surface (CONVENTIONS §8.1, §8.6)",P12 §8; REQ-POS-1402,docs/research/X5_*.md,open
OBS-P12-003,"Has any of the five closest incumbents closed a leg since its wave-1 pin: Mastra (shared identity, default-on sandbox), Omnigent (persisted turn state, default isolation), Qwen Code (shared ledger, budget or sandbox for hosted programs), Cloudflare (eval surface), Vercel AI SDK (HarnessV1 approval routing)?",X5 then O1,After wave 3 (X5); before drafting (O1),"delta-check.mjs plus release notes and code at new pins; a closed leg becomes a finding",REQ-POS-1400; REQ-POS-1402; T8 verdict,docs/research/X5_*.md,open
OBS-P12-004,"Does one run demonstrate all four legs: a native kernel run and a hosted first-class participant in the same default-on sandbox, under one DecisionPoint and budget, recorded to one ledger, scored by one eval and compared in one matched-budget experiment cell?",X4 (plan) with H1 and E2,After the H1 spike and the E2 design,"Live-executed demonstration per REQ-POS-1401; N>=3 per arm where paid legs are involved (CONVENTIONS §9.2)",T8 final verdict; REQ-POS-1401,docs/design/X4_*.md,open
OBS-P10-003,"Do hosted Claude and Codex harnesses in Agno AgentOS share Agno's approval, budget and trace model, or only its storage and API?",P12,Before the G1 readout,Official docs that state it (read by P12) or a code read,F30; positioning claim on hosting,docs/research/P12_positioning_and_g1_readout.md F9,"satisfied at docs depth (superseding row): permissions stay in each harness's settings, tracing integration pending, budget not stated; code-level remainder moved to OBS-P12-001"
```

**resource-log.csv**

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
P12,elapsed_minutes,28,,actual,"P12 worker wall clock from 2026-10-21T19:38:55Z (brief read) to note completion and passing checks at 2026-10-21T20:06:35Z (docs/planning/work/P12/progress.md), including writing",2026-10-21T20:06:35Z
P12,inference_usd,,USD,not-measured,P12 worker session; no paid API calls; three unmetered documentation fetches; host inference not metered; blank is unknown never zero,2026-10-21T20:06:35Z
```
