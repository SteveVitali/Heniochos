# Heniochos — research & design ledger

Execution state for the [meta-plan](1_meta_plan.md). Work contracts, dependencies and acceptance live in [planning/units.json](planning/units.json); [planning/WORK_UNITS.md](planning/WORK_UNITS.md) is its generated reading view. Read [planning/RESUME.md](planning/RESUME.md) before dispatching anything.

- **Status vocabulary:** `open` → `in-progress` → `done` | `blocked-on-operator` | `dropped(reason)`. A `done` row carries its accepted note as evidence. `done` means the unit's contract was accepted, not that a design choice was adopted or a hypothesis proved.
- **Owner vocabulary:** `R` research · `D` design · `A` architecture · `P` product · `S` synthesis.
- **⚑** marks an operator-fixed constraint (do not relitigate). Q-1 to Q-15 are *working hypotheses*, not ⚑.
- **Nothing cited that was not read.**
- **One writer.** Only the coordinator writes `CURRENT STATE`, the change log, the registers and the status cells. Workers write only their own notes (Q-18).
- **Freshness:** `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --planning docs/research-ledger.md` plus `node docs/planning/tools/plan.mjs check`. Every stamp comes from `date -u` at the moment of writing.

## CURRENT STATE

```
projectStatus:   IN_PROGRESS      # NOT_STARTED | IN_PROGRESS | BLOCKED | PAUSED | DONE
nextUnit:        P10
lastCompleted:   P9
blockedOn:       (nothing)
pauseRequested:  false
returnPass:      (none)
brief:           docs/brief.md
specOut:         docs/2_canonical_spec.md
memoryRoot:      docs
autonomy:        checkpoint
round:           1
updatedAt:       2026-10-21T15:46:22Z
```

Wave 0 (A1–A4) is closed. Wave 1 is under way as rolling pairs (Q-18 addendum: at most 2 live workers). `plan.mjs ready` lists the current dispatch set; `nextUnit` names the lowest-id ready unit for single-unit drivers.

**Q-33 status.** The P1–P6 completeness check is done; its record is `docs/planning/reviews/Q33_completeness_check.md`. P1r1 was added, and P4r1 was widened to Qwen Code's hosting surface, Kilo's Agent Manager and the Antigravity migration docs. Completion units P4r1 and P1r1 now run interleaved with new units: each pair is one completion unit plus one new unit, starting with P4r1 + P7, then P1r1 + one new unit.

**Sessions.** After the P5/P6 pair the operator asked to continue in the same session (2026-10-21), so the one-pair-per-session stop is at the operator's discretion. The coordinator commits after every dispatch, closure and ruling.

## 0. Working theses (to be tested, not assumed)

- **T1 — One logical ledger.** A single event-sourced run record can serve durability, tracing, audit, replay/fork and evals, possibly through several physical projections, without crippling any of them. (R1, R2, T1, E5, X3)
- **T2 — Enforced safety by default.** Default-on, OS-enforced local sandboxing plus capability-scoped authority is achievable in a TS-first stack with acceptable UX. (S1–S7)
- **T3 — Harness as an experimental factor.** Typed component contracts make ablations cheap enough to run routinely, and matched-budget statistics change decisions compared with intuition. (K7, E2, I1)
- **T4 — Hosted participants.** Black-box harnesses can share sandboxes, policy, ledger and evals with native ones at useful fidelity. (P8, H1, H3)
- **T5 — Profiles and assumption debt.** Per-model profiles with hypothesis/evidence/expiry/removal tests keep model-specific tuning honest. (K4, I3)
- **T6 — Verification as runtime.** Executable task contracts distinguish "requirement demonstrated" from "exit 0". (K6)
- **T7 — Library of parts.** Each part (ledger, sandbox, model adapter, tracing, durable effects, eval/experiment plane) is adoptable by a hand-rolled harness, and the parts compose cleanly. (P11, K7, U1)
- **T8 — Integration as moat.** A coherent closed loop on one data model is defensible against incumbents who each own one or two layers. (P12, X5)
- **T9 — TS-first is viable for systems layers.** Sandbox orchestration, ledger throughput and process supervision are achievable in TS with at most small native helpers. (S1, L1, R2, L2)
- **T10 — A small live core is feasible first.** Build round 1 (real model + real sandbox + real ledger + one eval) can be scoped into one decompose-spec round. (X4)

## Fixed operator directions

- ⚑ **Q-16** paraphrased brief only · ⚑ **Q-17** research spikes allowed, total paid spend ≈ $150 cap · ⚑ **Q-18** parallel-wave dispatch · ⚑ **Q-19** full-vision tiered spec with a live-verified round-1 core · ⚑ **Q-20** SDK as a library of parts. Selected option text (or paraphrase, per Q-16) and interpretations: [planning/DECISIONS.md](planning/DECISIONS.md).
- Confidentiality: no proprietary prior-project names, paths or quotations in any committed artefact.

## A. Foundation and inputs

| id | item | owner | status | evidence |
|---|---|---|---|---|
| A1 | Inventory inputs and atomize obligations | P | done | docs/research/A1_inputs_and_obligations.md |
| A2 | Establish evidence, code-audit and spike protocols | A | done | docs/research/A2_evidence_audit_spike_protocols.md |
| A3 | Seed the ontology, plane model and part map | A | done | docs/design/A3_ontology_seed.md |
| A4 | Recover lessons from prior programs | R | done | docs/research/A4_prior_program_lessons.md |

## P. Positioning and landscape

| id | item | owner | status | evidence |
|---|---|---|---|---|
| P1 | Audit Mastra and VoltAgent (TS platform incumbents) | R | done | docs/research/P1_mastra_voltagent.md |
| P1r1 | Complete the P1 audit: Mastra evented-workflow persistence (Q-33) | R | done | docs/research/P1r1_mastra_evented_persistence.md |
| P2 | Audit DeepSeek Harness and the Cordis runtime | R | done | docs/research/P2_deepseek_harness_cordis.md |
| P3 | Audit pi and OpenClaw (embeddable TS loop and gateway) | R | done | docs/research/P3_pi_openclaw.md |
| P4 | Audit opencode, Kilo CLI, Qwen Code and Gemini CLI (TS product harnesses) | R | done | docs/research/P4_opencode_kilo_qwen_gemini.md |
| P4r1 | Complete the P4 audit: Gemini CLI, Kilo CLI and Qwen Code hosting (Q-32, Q-33) | R | done | docs/research/P4r1_gemini_kilo_completion.md |
| P5 | Audit batteries harness libraries: Pydantic AI Harness, Deep Agents (JS), MAF Harness | R | done | docs/research/P5_batteries_harness_libraries.md |
| P6 | Audit vendor harness SDKs: OpenAI Agents JS, Codex app-server/sandbox, Claude Agent SDK | R | done | docs/research/P6_vendor_harness_sdks.md |
| P7 | Audit TS durable runtimes: Cloudflare Agents/Think and Vercel AI SDK 6/Workflow | R | done | docs/research/P7_ts_durable_runtimes.md |
| P8 | Audit meta-harnesses: Omnigent, Helix, OpenHands Canvas, Symphony pattern | R | in-progress | |
| P9 | Audit learning-loop harnesses: Hermes Agent, Letta Code, goose recipes | R | done | docs/research/P9_learning_loop_harnesses.md |
| P10 | Screen orchestration and app platforms | R | open | |
| P11 | Read the eleven-system source study in full and refresh the 2026-08 study | R | open | |
| P12 | Positioning synthesis, differentiation thesis and gate G1 readout | P | open | |

## K. Harness kernel

| id | item | owner | status | evidence |
|---|---|---|---|---|
| K1 | Agent loop, control strategies and the execution envelope | A | open | |
| K2 | Context assembly and the compaction family | A | open | |
| K3 | Tool system, ACI typing and per-model tool surfaces | A | open | |
| K4 | Model plane: adapter choice, harness profiles, caching and accounting | A | open | |
| K5 | Instructions, skills and memory | A | open | |
| K6 | Verification fabric | A | open | |
| K7 | Component contracts, composition and harness definitions (library of parts) | A | open | |

## R. Runtime and durability

| id | item | owner | status | evidence |
|---|---|---|---|---|
| R1 | Run-ledger prior art and candidate event taxonomy | R | open | |
| R2 | Ledger design: schema, identity, storage tiers and projections | A | open | |
| R3 | Effect and transaction model | A | open | |
| R4 | Recovery, fork, replay and determinism boundaries | A | open | |
| R5 | Scheduling, triggers and long-running agents | A | open | |
| R6 | Durable-engine adapter evaluation | R | open | |

## S. Sandbox and security

| id | item | owner | status | evidence |
|---|---|---|---|---|
| S1 | Local OS sandbox survey and spike | R | open | |
| S2 | Remote sandbox backends and the workspace manifest | A | open | |
| S3 | Authority model: capabilities and the reference monitor | A | open | |
| S4 | Credential mediation, secrets and egress policy | A | open | |
| S5 | Prompt-injection defense and information-flow control | A | open | |
| S6 | Extension supply-chain trust | A | open | |
| S7 | Approval UX and policy authoring | D | open | |

## W. Orchestration

| id | item | owner | status | evidence |
|---|---|---|---|---|
| W1 | Subagents as processes | A | open | |
| W2 | Workflows, graphs and deterministic envelopes | A | open | |
| W3 | Fleets, triggers and tracker-as-control-plane | A | open | |
| W4 | Multi-agent coordination and shared state | A | open | |

## H. Hosted participants

| id | item | owner | status | evidence |
|---|---|---|---|---|
| H1 | Participant ABI and adapters (Claude Agent SDK, Codex app-server, ACP v2) | A | open | |
| H2 | Being hosted: ACP agent, MCP server and editor integration | A | open | |
| H3 | Participant governance: sandboxing, policy and telemetry for black boxes | A | open | |

## T. Observability

| id | item | owner | status | evidence |
|---|---|---|---|---|
| T1 | Ledger → OTel GenAI mapping and export | A | open | |
| T2 | Local trace viewer, time travel and debugging UX | D | open | |
| T3 | Cost, latency, token accounting and budgets | A | open | |

## E. Evaluation and experiments

| id | item | owner | status | evidence |
|---|---|---|---|---|
| E1 | Eval primitives survey | R | open | |
| E2 | Experiment engine and statistics | A | open | |
| E3 | Benchmark and environment interop | A | open | |
| E4 | Reproducible bundles and eval integrity | A | open | |
| E5 | Production-to-dataset loop | A | open | |

## I. Improvement

| id | item | owner | status | evidence |
|---|---|---|---|---|
| I1 | Governed promotion pipeline | A | open | |
| I2 | Optimizer plug-ins and learning loops | A | open | |
| I3 | Harness profiles and assumption-debt lifecycle | A | open | |

## U. Surfaces and developer experience

| id | item | owner | status | evidence |
|---|---|---|---|---|
| U1 | SDK API and package architecture (library of parts) | A | open | |
| U2 | Reference agent: CLI/TUI, headless and ACP modes | D | open | |
| U3 | Local web app and UI protocol | D | open | |
| U4 | Server API and remote control plane | A | open | |
| U5 | Plugin, package and skill distribution | A | open | |
| U6 | Documentation, examples and onboarding | P | open | |

## L. Platform, language and program

| id | item | owner | status | evidence |
|---|---|---|---|---|
| L1 | TS runtime and toolchain spike | R | open | |
| L2 | Python and cross-language interop | A | open | |
| L3 | Dependency, licence and supply-chain policy | A | open | |
| L4 | Licence, governance, releases, versioning and naming | P | open | |
| L5 | Deployment topologies and packaging | A | open | |
| L6 | Identity, tenancy and auth | A | open | |
| L7 | Test strategy and verification infrastructure | A | open | |

## X. Cross-stream convergence

| id | item | owner | status | evidence |
|---|---|---|---|---|
| X1 | Ontology and vocabulary convergence | A | open | |
| X2 | Cross-system scenario walks | A | open | |
| X3 | Architecture convergence and gate G2 readout | A | open | |
| X4 | Tier ladder and live-verified core plan | A | open | |
| X5 | Risk register and landscape delta refresh | R | open | |

## O. Spec synthesis and review process

| id | item | owner | status | evidence |
|---|---|---|---|---|
| O1 | Synthesize the canonical spec draft | S | open | |
| O2 | Independent fresh-context reviews | S | open | |
| O3 | Revise and disposition every finding | S | open | |
| O4 | Readiness audit | S | open | |
| O5 | Operator ratification | S | open | |
| O6 | Decomposition hand-off | S | open | |

## Q. Operator decisions register

| id | question (abridged) | decision | unblocks / new rows |
|---|---|---|---|
| Q-1 | Primary persona / wedge | Working hypothesis (operator 2026-10-20, "Yes, as hypotheses"): SDK-building teams; researchers as differentiator; reference coding agent as dogfood | tested by P12; confirm at O5 |
| Q-2 | Framing (platform / lab / meta-harness) | Working hypothesis: platform body + lab differentiator + hosted-participant class | P12; O5 |
| Q-3 | Language posture | Working hypothesis: TS-first; native helpers by ADR; Python only at interop edges | S1, L1, L2, E3, X3; O5 |
| Q-4 | Product vs library emphasis | Working hypothesis: both; product built only on public SDK APIs | P12, U2; O5 |
| Q-5 | Deployment posture | Working hypothesis: local-first + self-host server in spec 1 | L5; O5 |
| Q-6 | Dependency posture | Working hypothesis: curated mature deps; licence allowlist; 7-day release-age floor | L3; O5 |
| Q-7 | Relationship to HarnessHarness | Working hypothesis: research input; selective concept port; no code port | A4; O5 |
| Q-8 | Durable-execution engine | Working hypothesis: own semantics on the ledger; engine adapters as extensions | R6, X3; O5 |
| Q-9 | Trace/eval storage | Working hypothesis: own ledger + local viewer; OTel GenAI export first-class | T1, X3; O5 |
| Q-10 | Foreign-harness hosting priority | Working hypothesis: 1–2 participants in v1 | P12, H1; O5 |
| Q-11 | Licence | Working hypothesis: Apache-2.0 | L4; O5 |
| Q-12 | Reference-agent domain breadth | Working hypothesis: coding + research in spec 1 | P12; O5 |
| Q-13 | Visual builder | Working hypothesis: later; keep definitions declarative | P12, K7; O5 |
| Q-14 | Tenancy/auth in spec 1 | Working hypothesis: single-user + team-local | L6; O5 |
| Q-15 | Name | Working hypothesis: keep Heniochos; check npm/GitHub/trademark | L4; O5 |
| Q-16 | Founding brief capture | ⚑ Paraphrased brief only (2026-10-20) | docs/brief.md |
| Q-17 | Research spend for spikes | ⚑ Spikes allowed; ≈ $150 total cap; approval above cap or for new accounts/plans (2026-10-20) | A2 allocation; K4, S2, H1, E3 paid legs |
| Q-18 | Dispatch model | ⚑ Parallel waves; one coordinator; disjoint worker writes (2026-10-20). Addendum 2026-10-20: at most 2 live workers, free read-only fan-out, spot-checks in a freed slot | RESUME.md |
| Q-19 | Spec shape | ⚑ Full vision, tiered; live-verified round-1 core (2026-10-20) | X4, O1, O4 |
| Q-20 | SDK shape | ⚑ Library of parts (2026-10-20) | K7, U1, X3 |
| Q-21 | G1: confirm or revise positioning (persona, framing, product/library, hosting priority, domain breadth, visual builder) | pending — readout produced by P12; operator kept Q-21 to Q-23 gated (2026-10-20, no provisional steer) | K1, K7, H1, U1, U2, O1 |
| Q-22 | G2: architecture and evaluation-scope judgments (language/helpers, durability engine, storage, tier ladder) | pending — readout produced by X3 | X4, X5, O1 |
| Q-23 | Canonical spec ratification (incl. final confirmation of Q-1–Q-15) | pending — presented at O5 | O6 |
| Q-24 | Spike credentials (Anthropic, OpenAI, one sandbox vendor; router optional) | provided: yes. All verified live 2026-10-20: Anthropic ✓, OpenAI ✓ (funded; see addendum), OpenRouter ✓ (paid, $25 credits), E2B ✓ (CLI login; sandbox round-trip) | paid legs of K4, S2, H1, E3 (within the Q-17 cap) |
| Q-25 | Extend the gitignored confidentiality term list with variant spellings and distinctive identifiers (candidate list in A1 WIP)? | Operator 2026-10-20: "Append A1's list" (applied; 50 patterns; OBS-006 satisfied) | O4 M5; all sweeps |
| Q-26 | Does consumption of free or prepaid provider credit (e.g. E2B Hobby's one-time $100) count toward the Q-17 cap? | Operator 2026-10-20: "Count at list price" (CONVENTIONS §9.4 as written) | resource-log accounting; paid legs of S2, E3 |
| Q-27 | How are third-party reports of closed-source internals (e.g. arXiv 2609.00006 on Claude Code) treated? | Operator 2026-10-20: "Admissible; corroborate if load-bearing" (paper evidence; C0/ADR use needs public docs or own black-box measurement; workers never read snapshots) | CONVENTIONS §4, §8.6; P6, P11, H1 |
| Q-28 | Pre-wave-1 amendments: A1 contract amendments, CONVENTIONS fixes, tool home, evidence classes, note sections | Operator 2026-10-20: approved (except the A1 snapshot line, see Q-27); tools promoted to docs/planning/tools/; classes derivation, local-measurement, secondary; Question coverage and What I did not examine sections required; O4 blind coverage check | units.json; CONVENTIONS; RESUME; AGENTS.md; meta-plan §6, §9.2, §11 |
| Q-29 | Correct the landscape's stale Mastra claims (FND-P1-002: Mastra Code, hosted third-party harnesses, opt-in OS sandbox)? | Operator 2026-10-20: "Dated addendum now" (applied: landscape header pointer and Addenda §; original text kept; FND-P1-002 accepted) | docs/0_landscape_and_scope.md; P3–P12 |
| Q-30 | May `Retrieved` be a heartbeat-bounded read window instead of a per-read stamp? | Operator 2026-10-20: "Windows for pinned reads" (CONVENTIONS §2 amended; web fetches, forge metadata and measurements keep single-point stamps) | CONVENTIONS §2; all notes from wave 1 |
| Q-31 | Correct five more stale landscape claims found by P3 and P4 (pi/OpenClaw embedding, pi MCP, pi durable cell, Kilo sandbox, opencode LSP and edit cascade)? | Operator 2026-10-20: "Addenda for all five" (applied: two dated addenda; FND-P3-001–003 and FND-P4-002–003 accepted) | docs/0_landscape_and_scope.md; P5–P12 |
| Q-32 | P4 depth gap (FND-P4-013): accept, add a completion unit, or tighten future briefs? | Operator 2026-10-20: "Add P4r1 and tighten" (P4r1 added, append-only; P12 depends on it; multi-product audit instruction added to RESUME and CONVENTIONS §8.3). Addendum 2026-10-21, "Continue as started": one worker per unit; one sequential read-only search pass per project, with each project's section written before the next, meets the fan-out rule | P4r1; P5, P6, P8, P10; P12 |
| Q-33 | Audit effort standard and the P1–P6 shortfall (35 slices labelled partial(timebox) with the box unspent; 24 outside P4r1)? | Operator 2026-10-21: "Yes, check next session". §8.4 boxes are caps with no floor; `partial(timebox)` only when the box was spent, otherwise `partial(not read: …; deferred to <unit>)`; a P1–P6 completeness check runs before the next dispatch; completion units only for positioning-relevant gaps; completion and new units interleave, one pair per session | CONVENTIONS §8.3; RESUME; P4r1 scope; conditional P1r1–P6r1; P12 |

## Change log
<!-- append-only; one line per edit; stamps from `date -u` at the moment of writing -->
- 2026-10-20T19:09:27Z — ledger created by synthesize-spec mode=plan (Heniochos meta-plan v0.1): 77 units in streams A, P, K, R, S, W, H, T, E, I, U, L, X, O; Q-1–Q-24 seeded (Q-16–Q-20 ⚑ recorded; Q-1–Q-15 working hypotheses; Q-21–Q-24 pending).
- 2026-10-20T19:15:43Z — added unit L7 (test strategy and verification infrastructure) after self-review; amended R2/X3/K5 questions in units.json; 78 units.
- 2026-10-20T19:37:27Z — Q-24 recorded: credentials provided in gitignored .env; Anthropic, OpenRouter (free) and E2B verified live; OpenAI blocked on credits (OBS-005). Setup-verification spend logged in resource-log.csv.
- 2026-10-20T19:45:43Z — Q-24 addendum: operator added OpenAI/Anthropic/OpenRouter credits; all four credentials re-verified live; OBS-005 satisfied; no paid leg remains blocked.
- 2026-10-20T19:50:08Z — wave 0 dispatched: A1 (REQ-SCOPE-100–199), A2 (REQ-SCOPE-200–299), A3 (REQ-ARCH-100–199), A4 (REQ-SCOPE-300–399) to parallel fresh-context workers; briefs persisted under docs/planning/briefs/; projectStatus IN_PROGRESS.
- 2026-10-20T20:29:02Z — wave-0 recovery after the coordinator host crashed (2026-10-20T20:16:32Z; no wave-0 worker survived). A1 and A4 notes found on disk, pending acceptance. A2 and A3 left no note: original dispatches 0a74ec65 (A2) and d175e195 (A3) marked abandoned; recovery workers cd06fda2 (A2, REQ-SCOPE-200–299) and b10eeb4c (A3, REQ-ARCH-100–199) dispatched with the same WIP paths and allocations, persisted briefs unchanged; concurrency capped at 2. plan.mjs dispatch overlap check now exempts rows of the same unit (registers/README: a recovery row reuses its unit's allocation).
- 2026-10-20T20:38:51Z — A1 accepted and closed (docs/research/A1_inputs_and_obligations.md; REQ-SCOPE-100–113). Confidentiality: AGENTS.md grep, A1 full-surface sweep and sweep + A1 WIP candidate list all clean. Independent spot-check (fresh context, 6 of 19 findings: F1–F4, F10, F11, F15, F16) all PASS; errata recorded as FND-A1-013. Merged: OUTLINE_TRACE OL-060–OL-128 (69 rows, append-only; O4 named auditor of OL-022) with matching units.json outline_ids (182 additions, no other contract change); sources SRC-A1-001–009 plus superseding SRC-L0-003–007; findings FND-A1-001–014; observations OBS-004 (superseding), OBS-006–008; resource-log 2 rows. Q-25 added as pending (DECISIONS stub). Ledger fixed-directions wording aligned with Q-16 (FND-A1-002, partial). A1's other contract amendments (§6) left open under FND-A1-001/003/009 for operator review before wave 1.
- 2026-10-20T20:42:23Z — A4 accepted and closed (docs/research/A4_prior_program_lessons.md; REQ-SCOPE-300–323). Confidentiality: AGENTS.md grep, full-surface sweep and sweep + A1 WIP candidate list clean. Independent spot-check (fresh context, 7 of 24 findings: F1, F2, F5, F9, F18, F22, F23, plus the §2.1 port-row rule) 6 PASS / 2 PARTIAL / 0 FAIL; no repair unit (all quotes and numbers matched); errata as FND-A4-006 (F2 to be read PARTIALLY VERIFIED; P-08/P-12 re-derivations thin). Merged: sources SRC-A4-001–046; findings FND-A4-001–008; observations OBS-A4-001–002 and OBS-008 satisfied (A4 relies on HarnessHarness@7dbf63c); resource-log 1 row; requirement-map REQ-SCOPE-300–323 as proposed (A4's convenience rows). Q-7 evidence (supported, named port list) routed to O5 via FND-A4-005.
- 2026-10-20T20:56:29Z — A3 accepted and closed (docs/design/A3_ontology_seed.md, recovery dispatch b10eeb4c; REQ-ARCH-100–122). Confidentiality: AGENTS.md grep, full-surface sweep and sweep + A1 WIP candidate list clean. Independent spot-check (fresh context, 6 checks over 10 of 16 findings plus glossary coverage) 5 PASS / 1 PARTIAL / 0 FAIL; no repair unit; errata as FND-A3-005 (F13's C0 count is 16 or 18 under a consistent reading of meta-plan §5, not 17; X4 re-counts). Merged: sources SRC-A3-001–016; findings A3-RF-1–4 renumbered FND-A3-001–004, plus FND-A3-005–006; observations OBS-A3-01–03 renumbered OBS-A3-001–003; resource-log 2 rows. No §Q row proposed. nextUnit stays A2 (in progress).
- 2026-10-20T21:09:21Z — A2 accepted and closed (docs/research/A2_evidence_audit_spike_protocols.md, recovery dispatch cd06fda2; REQ-SCOPE-200–209). Confidentiality: AGENTS.md grep, full-surface sweep and sweep + A1 WIP candidate list clean; secrets sweep with .env values loaded clean (67 files). Independent spot-check (fresh context, 7 checks over F1, F3, F4, F6, F9, F14 and the amendment) 7/7 PASS; errata as FND-A2-008. **CONVENTIONS amended:** A2_artifacts/conventions-amendment.diff applied as delivered (§8 code-audit protocol, §9 spike protocol and Q-17 allocation, §10 standards pins and landscape delta); its change-log date filled. Q-17 allocation kept at meta-plan §6.4 (K4 10, S2 15, H1 25, E3 40, reserve 60, floor 40); budget-status.mjs exit 0. Merged: sources SRC-A2-001–024 and repo-pin rows SRC-A2-101–197; findings FND-A2-001–009 (FND-A2-007 amendment gaps and FND-A2-009 items A2 left unaddressed, both open); observations OBS-A2-001–005; resource-log 3 rows. Q-26 (free-credit accounting) added as pending (DECISIONS stub). Wave 0 closed; nextUnit P1; wave 1 not dispatched (awaiting operator).
- 2026-10-20T21:34:13Z — operator rulings recorded in DECISIONS and applied before wave 1.
  - **Q-18 addendum:** at most 2 live workers, free read-only fan-out, spot-checks in a freed slot.
  - **Q-25:** A1's 43 patterns appended to the gitignored term list (OBS-006 satisfied; OBS-007 expected difference noted).
  - **Q-26:** free credit counts at list price.
  - **Q-27:** third-party reports of closed-source internals are admissible as paper evidence, with corroboration when load-bearing.
  - **Q-28 units.json:** P11, E3, P8, P10, L1, L3, R2, T1, K4, O5 and L4 amended (no dependency, decision or spike change).
  - **Q-28 CONVENTIONS:** §2, §4, §5, §6, §7, §8.1 and §8.6 amended.
  - **Q-28 tools and docs:** six tools promoted to docs/planning/tools/; AGENTS.md, RESUME.md, meta-plan §6.2, §6.3, §9.1, §9.2 and §11 updated, plus the plan.mjs brief standing rules.
  - **Findings:** superseding rows FND-A1-001–006, -009 and -014; FND-A2-005–007 and -009; FND-A4-007–008; FND-A3-006.
- 2026-10-20T21:35:06Z — wave 1 started (operator go-ahead; Q-18 addendum, 2 live workers, rolling). Dispatched P1 (agent 4fa53d46, REQ-POS-100–199) and P2 (6b3e2b99, REQ-POS-200–299); briefs persisted; budget-status.mjs exit 0. Order: the P units first (the G1 critical path), never pairing two of the heaviest multi-repo units (P4, P8, P10); then R1, S1, E1 and L1, which feed wave-3 units, during the G1 wait.
- 2026-10-20T22:02:37Z — wave-1 recovery after the coordinator host crashed again (2026-10-20T21:56:59Z; renderer out of memory from the coordinator window's own retained worker-stream history, one session open; neither worker survived). The 21:35:06Z dispatch had not been committed; it is checkpointed here with its persisted briefs. Neither unit left a note. P1 (4fa53d46) reached VoltAgent after a static Mastra pass whose slice findings were not persisted; artifacts P1_artifacts/measurements.md and licence-boundary-map.md on disk. P2 (6b3e2b99) audited both repos and had started drafting; artifacts P2_artifacts/paper-reading.md, composition-examples.md and discovered-projects.csv on disk. Both dispatches marked abandoned (last heartbeat = last on-disk activity); pinned clones intact at the manifest pins; sweeps clean. Recovery workers for P1 and P2 follow under the same WIP paths and REQ allocations (POS-100–199, POS-200–299), persisted briefs unchanged. Coordinator commits after every dispatch batch and every closure, and spot-checks through verdict-only subagents.
- 2026-10-20T22:04:07Z — wave-1 recovery dispatched (2 live workers, Q-18 addendum): P1 (agent 18e16920, REQ-POS-100–199) and P2 (53283ca7, REQ-POS-200–299), each given its persisted brief, the recovery instruction (resume from WIP, artifacts and pinned clones; re-verify before reuse; save the note early and incrementally; summary-only return) and the on-disk state; budget-status.mjs exit 0 (no paid leg in either unit). nextUnit stays P3.
- 2026-10-20T22:31:18Z — P2 accepted and closed (docs/research/P2_deepseek_harness_cordis.md, recovery dispatch 53283ca7; REQ-POS-200–223; 29 findings: 26 VERIFIED, 2 PARTIALLY VERIFIED, 1 CONTRADICTED). Contract: all 4 brief questions answered; every not-examined item dispositioned; DSH 9 slices examined, Cordis 3 examined, 1 partial, 5 n/a with reasons; Cordis paper read (§1, §5, §6); steal/avoid/integrate mapped to A3 parts; check-citations 157/0 FAIL. Confidentiality: term grep over note and artifacts and full-surface sweep clean; secrets sweep 0 hits. Independent spot-check (fresh context, 7 of 29 findings: F2, F7, F10, F11, F16, F23, F24) 5 PASS / 2 PARTIAL / 0 FAIL; no repair unit; errata as FND-P2-015 (F2 per-call maxTokens exists and one test-only grep hit; F7 write-grant details). Merged: sources SRC-P2-001–007; findings FND-P2-001–015 (two landing cells quoted on transcription so the rows parse); observations OBS-P2-001–002; resource-log 3 rows. OL-060 verdict for DeepSeek Harness (compete + host; not a dependency) recorded as FND-P2-012 for A1 coverage and P12. No §Q row proposed. P1 (18e16920) returned and is in acceptance.
- 2026-10-20T22:32:29Z — P1 accepted and closed (docs/research/P1_mastra_voltagent.md, recovery dispatch 18e16920; REQ-POS-100–120; 30 findings: 27 VERIFIED, 3 PARTIALLY VERIFIED). Contract: all 5 brief questions answered; every not-examined item dispositioned (VoltOps console INACCESSIBLE, closed); Mastra 6 slices examined and 3 partial, VoltAgent 8 examined and 1 partial, timebox reasons recorded; slice tables, ER diagram (§2.5), gap list (§4), licence-boundary map and steal/avoid/integrate list mapped to A3 parts present; identity acceptance item stated (Mastra trace, eval and workflow records share no identity); nothing from the crashed pass cited unless re-read; check-citations 150/0 FAIL. Confidentiality: term grep over note and artifacts and full-surface sweep clean; secrets sweep 0 hits. Independent spot-check (fresh context, 7 of 30 findings: F1, F3, F7, F10, F11, F19, F24, plus the §2.5 identity statement) 5 PASS / 2 PARTIAL / 0 FAIL; no repair unit; errata as FND-P1-010 (F11 overstates 'nullable only, no foreign key' within the experiment family, headline stands; F24 PATH passthrough; F1 MASTRA_DEV override). Merged: sources SRC-P1-001–005; findings FND-P1-001–010; observations OBS-P1-001–003 (worker placeholders OBS-P1-a/b/c renumbered); resource-log 3 rows. FND-P1-002 (landscape §1 finding 4 and the §4 Mastra row are stale: Mastra Code, hosted third-party harnesses, opt-in OS sandbox) stays open with landing "landscape §1/§4 addendum; X4 positioning"; the landscape was not edited. No §Q row proposed. P1 and P2 both closed; no worker live; nextUnit P3.
- 2026-10-20T23:18:19Z — operator rulings recorded in DECISIONS (received ≈ 2026-10-20T23:16:40Z) and applied. **Q-21 to Q-23:** kept gated, no provisional steer (Q-21 cell annotated). **Q-29 (new):** landscape gains a header pointer and a dated Addenda § correcting the Mastra bullet in §1 finding 4 and three §4 matrix cells (coding-agent product ◐, sandbox opt-in, host foreign harnesses ◐) from P1 F7, F18 and F19; original text kept; FND-P1-002 superseded as accept. **Q-30 (new):** CONVENTIONS §2 allows heartbeat-bounded Retrieved windows for pinned reads (single-point stamps stay for web fetches, forge metadata and measurements); change log updated; P1's one web-fetch window recorded as a residual in DECISIONS.
- 2026-10-20T23:19:27Z — wave 1 continues (2 live workers, Q-18 addendum): dispatched P3 (agent bae40037, REQ-POS-300–399) and P4 (581bc63c, REQ-POS-400–499); dispatch rows allocated before the briefs were generated (agent ids filled in after launch), briefs persisted; budget-status.mjs exit 0 (no paid leg). Pairing per RESUME: P units first; P4 is the only heavy unit in the pair. nextUnit P5.
- 2026-10-20T23:50:24Z — P3 accepted and closed (docs/research/P3_pi_openclaw.md, dispatch bae40037; REQ-POS-300–329; 35 findings, all VERIFIED at finding level, with docs-versus-code CONTRADICTED sub-claims inside F12 and F22 and F35 a derivation). Contract: all 4 brief questions answered (question 3's premise corrected: OpenClaw internalized the pi runtime in 2026.5.22 and no longer embeds pi); every not-examined item dispositioned; pi 9 slices examined, OpenClaw 5 examined and 4 partial (timebox, about 13k files in src/); refresh deltas vs 2026-08 (§2.3, 14 rows) and embedding-pattern analysis (§4) present; steal/avoid/integrate mapped to A3 parts; check-citations 212/0 FAIL. Confidentiality: term grep over note and artifacts and full-surface sweep clean; secrets sweep 0 hits. Independent spot-check (fresh context, 8 of 35 findings: F2, F3, F9, F10, F17, F18, F23, F27) 4 PASS / 4 PARTIAL / 0 FAIL; no repair unit; errata as FND-P3-015. Merged: sources SRC-P3-001–009; findings FND-P3-001–015; observations OBS-P3-001–003; resource-log 2 rows. Landscape corrections FND-P3-001–003 (pi/OpenClaw §2 rows, pi MCP, pi durable-execution cell) stay open for operator presentation per the Q-29 interpretation. No §Q row proposed. P4 (581bc63c) returned and is in acceptance.
- 2026-10-20T23:53:50Z — P4 accepted and closed with recorded coverage gaps (docs/research/P4_opencode_kilo_qwen_gemini.md, dispatch 581bc63c; REQ-POS-400–425; 28 findings: 27 VERIFIED, 1 CONTRADICTED). Contract: all 5 brief questions accounted for (question 1 partial, with reasons); every not-examined item dispositioned; opencode 9 slices examined with a 13-row refresh citing both SHAs (§7); Qwen 7 examined, 2 partial; Kilo 2 examined, 7 partial (V1-line fork, only Kilo's overlay read); Gemini CLI 4 examined, 4 partial, persistence labelled n/a(timebox); per-product slice tables and cross-product delta table (§6) present; steal/avoid/integrate mapped to A3 parts; check-citations 246/0 FAIL; no _artifacts/ directory (none required). Confidentiality: term grep over the note and full-surface sweep clean; secrets sweep 0 hits. Independent spot-check (fresh context, 7 of 28 findings: F1, F5, F6, F14, F16, F21, F25) 5 PASS / 2 PARTIAL / 0 FAIL; no repair unit for accuracy; errata as FND-P4-012. Depth gap (about 28 minutes for four products; Gemini persistence, loop and tools and Kilo's inherited slices not read; per-slice minutes n/r) recorded as FND-P4-013, open for operator decision (accept the gaps or add completion unit P4r1). Merged: sources SRC-P4-001–009; findings FND-P4-001–013; observations OBS-P4-001–004; resource-log 2 rows. Landscape corrections FND-P4-002–003 (Kilo sandbox, opencode LSP and edit cascade) and the Antigravity CLI coverage gap FND-P4-008 stay open for operator presentation. No §Q row proposed by the worker. No worker live; nextUnit P5.
- 2026-10-21T00:01:22Z — operator rulings recorded in DECISIONS (received ≈ 2026-10-20T23:59:25Z) and applied. **Q-31 (new):** two dated landscape addenda (P3: pi and OpenClaw §2 rows, pi MCP, pi §4 durable cell; P4: Kilo CLI sandbox, opencode LSP and edit cascade, the latter marked not spot-checked); FND-P3-001–003 and FND-P4-002–003 superseded as accept. **Q-32 (new):** completion unit P4r1 added append-only (units.json after P4: depends on P4, requires Q-32, OL-001 and OL-060; ledger row open; OUTLINE_TRACE OL-001 and OL-060 list it); P12 depends_on gains P4r1; RESUME dispatch step 4 and CONVENTIONS §8.3–§8.4 gain the multi-project audit rule (one subagent per project, n/a only where a slice does not apply, per-slice minutes); FND-P4-013 superseded as adapt. Operator also asked that P5 and P6 be dispatched in this session; P4r1 follows in the first freed slot.
- 2026-10-21T00:02:34Z — dispatched P5 (agent 0c0d2024, REQ-POS-500–599) and P6 (00641edb, REQ-POS-600–699), 2 live workers; dispatch rows allocated before the briefs were generated (agent ids filled in after launch), briefs persisted; the Q-32 multi-project audit rule restated in both dispatch messages; neither unit has a spike (no paid leg). nextUnit P4r1 (ready, next free slot).
- 2026-10-21T00:30:00Z — wave-1 recovery after the coordinator host crashed a third time (2026-10-21T00:23:33Z; desktop renderer out of memory from one coordinator session's retained history, open since about 22:04Z across three worker pairs; neither worker survived). Both notes were lost at the writing stage: each worker had finished its reads and begun writing, but only the empty heading skeletons reached disk (P5 59 lines, P6 57 lines; no `_artifacts/`; both pass the term grep). P5 (0c0d2024) progress.md records all Pydantic AI Harness, Deep Agents JS (with Python parity) and MAF Harness slices plus the discovery probe and web fetches, last entry 00:17:42Z. P6 (00641edb) progress.md records all openai-agents-js and codex slices plus the docs-only Claude Agent SDK and Managed Agents reads, last entry 00:21:27Z, with 22 saved web fetches (last 00:22:01Z) and the claude-agent-sdk 0.3.304 tarball packed outside the repo. Pinned clones intact and clean at the manifest pins (PIN-011, -013 to -017). Both dispatches marked abandoned (last heartbeat = last on-disk activity); recovery rows allocated under the same WIP paths and REQ allocations (POS-500–599, POS-600–699), agent ids filled in at launch; persisted briefs unchanged. From now on one coordinator session runs at most one worker pair, then stops for a host restart.
- 2026-10-21T00:31:11Z — wave-1 recovery dispatched (2 live workers, Q-18 addendum): P5 (agent 507c85aa, REQ-POS-500–599) and P6 (3670a123, REQ-POS-600–699). Each was given its persisted brief, the Q-32 multi-project audit rule (one read-only subagent per project with compact returns, every applicable slice examined or partial with files not read, n/a only where a slice does not apply, per-slice minutes from the worker's own heartbeats), and the recovery instruction: progress.md, the saved fetches and the pinned clones are a map, not evidence, so every cited source is re-read; the note is written incrementally, one project section at a time; return is summary-only. budget-status.mjs exit 0 (no paid leg). nextUnit stays P4r1, not dispatched in this session.
- 2026-10-21T01:07:11Z — P5 accepted and closed (docs/research/P5_batteries_harness_libraries.md, recovery dispatch 507c85aa; REQ-POS-500–522; 37 findings, all VERIFIED). Contract: all 4 brief questions accounted for (question 1 partial: 11 of 27 slices `partial(timebox)` with the unread files listed, none n/a); deliverables present (§5 comparative composition and harness-profile dossier, §3.4 Python versus JS Deep Agents, §6 steal/avoid/integrate mapped to A3 parts, §7 discovered projects); all 15 not-examined items dispositioned; check-citations 190/0 FAIL; no `_artifacts/`. Confidentiality: term grep over the note and full-surface sweep clean; secrets sweep 0 hits. Independent spot-check (fresh context, 8 of 37 findings: F1, F3, F6, F9, F14, F20, F29, F34) 7 PASS / 1 PARTIAL / 0 FAIL; no repair unit; errata as FND-P5-010 (F14 omits the unsupported-content middleware that follows tool exclusion in agent.ts L566-L571; minor F3, F6, F34 wording and two loose ranges). Depth recorded as FND-P5-011 (open, for operator review): 27-minute recovery run after a 15-minute crashed run for three projects, sub-minute per-slice estimates, and the per-project fan-out ran as one sequential search subagent per project because workers have no parallel subagent tool. Merged: sources SRC-P5-001–008; findings FND-P5-001–011; observations OBS-P5-a–e renumbered OBS-P5-001–005; resource-log 3 rows. Landscape correction FND-P5-006 (Deep Agents row: todo tool opt-in since 1.12.0, blank default prompt) stays open for operator presentation per the Q-29 interpretation. No §Q row proposed by the worker. P6 (3670a123) returned and is in acceptance; nextUnit P4r1.
- 2026-10-21T01:08:51Z — P6 accepted and closed (docs/research/P6_vendor_harness_sdks.md, recovery dispatch 3670a123; REQ-POS-600–628; 37 findings, all VERIFIED, 9 docs-only and F37 a derivation; one docs-versus-code disagreement inside F14). Contract: all 4 brief questions answered; deliverables present (§5 harness/compute boundary comparison, §6 participant-adapter feasibility table, §7 steal/avoid/integrate mapped to A3 parts, §8 OL-060 verdicts, §9 discovered projects); closed surfaces marked docs-only; every not-examined item dispositioned; Agents JS and Codex 9 of 9 slices examined, Claude Agent SDK 7 examined and 2 partial(timebox); check-citations 159/0 FAIL; no `_artifacts/`; the worker re-fetched every cited Claude and OpenAI page into its WIP with single-point stamps. Confidentiality: term grep over the note and full-surface sweep clean; secrets sweep 0 hits. Independent spot-check (fresh context, 8 of 37 findings: F1, F6, F14, F16, F18, F20, F27, F28) 5 PASS / 3 PARTIAL / 0 FAIL; no repair unit; errata as FND-P6-014 (F20 patch matcher has four passes and the MCP legacy fallback trigger is narrower; F27 overshoot also includes still-running subagents; F28 omits the dontAsk exception; six slightly loose ranges). Depth recorded as FND-P6-015 (open, for operator review with FND-P5-011). Merged: sources SRC-P6-001–021; findings FND-P6-001–015; observations OBS-P6-001–005; resource-log 2 rows. No landscape correction (FND-P6-003 corrects the cross-note "no competitor has a cost ceiling" pattern from P2 and P3). No §Q row proposed by the worker. P5 and P6 both closed; no worker live; nextUnit P4r1. Session hard stop: the next pair is not dispatched in this session.
- 2026-10-21T01:32:38Z — operator rulings recorded in DECISIONS (received ≈ 2026-10-21T01:31:31Z, after a first round of hedged answers restated per meta-plan §9.6) and applied. **Q-32 addendum, "Continue as started":** workers cannot launch sub-workers, only a sequential search helper, and this has been true since wave 1 began. One worker per unit, with one read-only search pass per project and each project's section written before the next, meets the fan-out rule; P8 and P10 are not split. **Q-33 (new), "Yes, check next session":** the §8.4 boxes are caps with no floor; `partial(timebox)` is used only when the box was spent, otherwise `partial(not read: …; deferred to <unit>)`; before the next dispatch a fresh read-only reviewer per note checks P1–P6 slice rows against the §8.3 minimum record and classifies each gap as positioning-relevant or design-stage; completion units are added only for positioning-relevant gaps (P4r1 widened if Qwen Code's two partials qualify); completion and new units interleave, one pair per session, starting with P4r1 + P7. CONVENTIONS §8.3 (label rule) and §8.4 (sequential search pass) amended with change-log entries; RESUME dispatch step 4 updated; CURRENT STATE gains the next-session steps. FND-P5-011 and FND-P6-015 superseded as adapt. No unit status changed; no worker dispatched.
- 2026-10-21T01:40:08Z — Q-33 completeness check run in this session at the operator's request (paraphrased: continue in this session rather than restart). Six fresh read-only reviewers, one per note and at most two live, returned verdicts only; record frozen at docs/planning/reviews/Q33_completeness_check.md (docs/README map updated). **Positioning gaps:**
  - P1: Mastra persistence/events never read `packages/core/src/workflows/evented/`, so the durability cell and FND-P1-001 are unsupported for the evented engine. Completion unit **P1r1** added append-only: units.json after P1, depends on P1, requires Q-33, OL-002 and OL-061, which list it in OUTLINE_TRACE. Ledger row open; P12 depends_on gains P1r1.
  - P4: three gaps outside P4r1's scope (Kilo multi-agent Agent Manager; Qwen Code daemon event schema, serve protocol, A2A and managed-agent-server; Gemini CLI to Antigravity migration docs). **P4r1 widened**: one question added, deliverable and acceptance updated to the Q-33 label rule, Q-33 added to required_decisions, title updated in units.json and the ledger. Qwen Code's two partial slices are design-stage.
  - P2, P3, P5, P6: none. All their gaps are design-stage and already routed, except two new routings (Codex StateDbHandle to R1; Agents JS eval entry point to E1).

  Findings FND-P1-011 (adapt), FND-P4-014 (adapt), FND-P2-016, FND-P3-016, FND-P5-012 and FND-P6-016 (defer). nextUnit P1r1 (lowest-id ready). Next pair: P4r1 + P7.
- 2026-10-21T01:42:15Z — dispatched the first interleaved pair (Q-33; 2 live workers, Q-18 addendum): P4r1 (agent f21fdc35, REQ-POS-700–799; the widened completion unit) and P7 (676cf14b, REQ-POS-800–899). Coordinator prep: P7 pins cloned and verified at PIN-020 to PIN-022 with clone-pins.sh; the P4r1 pins re-verified. Dispatch rows allocated before the briefs were generated (agent ids filled in after launch); briefs persisted. Each worker got its persisted brief plus the effort standard (Q-32, its addendum, and Q-33): every applicable slice taken to the §8.3 minimum record within the §8.4 caps; `partial(timebox)` only with the box spent, otherwise `partial(not read: …; deferred to <unit>)`; per-slice minutes and file-read counts; at least one search pass per project; each project section written to disk before the next; summary-only return. budget-status.mjs exit 0 (no paid leg). nextUnit P1r1.
- 2026-10-21T14:26:06Z — P4r1 accepted and closed (docs/research/P4r1_gemini_kilo_completion.md, dispatch f21fdc35; REQ-POS-700–722; 22 findings: 15 VERIFIED, 4 VERIFIED with PARTIALLY VERIFIED derivation parts, 2 VERIFIED with CONTRADICTED docs-versus-code parts, 1 VERIFIED statically with its runtime part UNVERIFIED). Contract: all 4 brief questions answered, including the widened Q-33 question; every in-scope slice examined to the §8.3 minimum record (minutes 0.5–2.5 and 4–27 file reads per slice; no box spent, so no partial(timebox) label); out-of-scope rows labelled partial(not read: …; deferred to <unit>) or carried from P4; §5 changes to P4 (C1–C10) as proposed findings; §6 steal/avoid/integrate delta mapped to A3 parts; every not-examined item dispositioned; check-citations 232/0 FAIL; no `_artifacts/`. Confidentiality: term grep over the note and full-surface sweep clean; secrets sweep 0 hits. Independent spot-check (fresh context, 6 of 22 findings: F1, F10, F11, F15, F17, F20) 5 PASS / 1 PARTIAL / 0 FAIL; no repair unit; errata as FND-P4r1-011: F15 misses Kilo's durable prompt admission (packages/core/src/session/input.ts SessionInput.admit, the session_input table); only the restart claim and boot sweep are absent; plus loose F10 ranges and an F17 counter-evidence locator. Positioning result: Qwen Code already hosts Claude Code and Codex as session agents (F20, FND-P4r1-006), so hosting third-party harnesses is not unoccupied among open TS harnesses; Antigravity CLI documents two hosting routes (FND-P4r1-005). Merged: sources SRC-P4r1-001–008; findings FND-P4r1-001–011, with superseding rows FND-P4-008 and FND-P4-011 (amended by P4r1); observations OBS-P4r1-001–004, plus a superseding OBS-P4-004 narrowed to Qwen's bwrap/Landlock argv (S1); resource-log 2 rows. OBS-P4r1-001 may need a new Antigravity account and OBS-P4r1-002 has paid legs; both get a Q-17/Q-24 check before H1 runs them. A tool-usage interruption stopped this session at about 02:19Z; the P7 spot-check subagent (4d00e10e) returned a quota error with no verdicts and is re-run below. P7 (676cf14b) returned and awaits that spot-check; nextUnit P1r1.
- 2026-10-21T14:31:07Z — P7 accepted and closed (docs/research/P7_ts_durable_runtimes.md, dispatch 676cf14b; REQ-POS-800–821; 33 findings: 31 VERIFIED, F5 CONTRADICTED (blog against code), F6 correcting the blog's Tier 0 package; F14, F32 and F33 are derivations). Contract: all 4 brief questions answered; Cloudflare Agents and the Vercel AI SDK 9 of 9 slices examined, Vercel Workflow 7 examined and 2 n/a (no model context or tool registry in a durable-function engine; its agent loop, WorkflowAgent, is covered under the AI SDK); per-slice minutes 1–2 and 2–9 file reads, no box spent; deliverables present (§5.1 durability-semantics comparison, §6 runtime/harness portability, §7 steal/avoid/integrate with 42 items mapped to A3 parts, §8 OL-060 verdicts, §9 discovered projects); every not-examined item dispositioned; check-citations 204/0 FAIL. Scope note: the brief says "AI SDK 6", but the pin is `ai` 7.0.147 (FND-P7-007). Confidentiality: term grep over the note and full-surface sweep clean; secrets sweep 0 hits. Independent spot-check (re-run a7c9dcb6 after 4d00e10e returned no verdicts; fresh context, 8 of 33 findings: F2, F4, F5, F16, F20, F24, F26, F30) 6 PASS / 2 PARTIAL / 0 FAIL; no repair unit; errata as FND-P7-013 (F20: HarnessV1 credential brokering is a recommendation with a credential-forwarding fallback, not a requirement; F5: an undefined globalOutbound yields no network at the executor; loose ranges). Merged: sources SRC-P7-001–011; findings FND-P7-001–013; observations OBS-P7-001–005; resource-log 2 rows. No landscape correction proposed. No §Q row proposed by the worker. P4r1 and P7 both closed; no worker live; nextUnit P1r1.
- 2026-10-21T14:33:29Z — dispatched the second interleaved pair (Q-33; 2 live workers): completion unit P1r1 (agent 6f0ee789, REQ-POS-900–999) and P8 (0e5b6687, REQ-POS-1000–1099), the heavy meta-harness audit. P8 is paired with the smallest unit; it is never paired with P10. Coordinator prep: P8 pins verified at PIN-023 to PIN-027 with clone-pins.sh, including the baseline objects PIN-093 and PIN-094. Zed has no manifest pin (Q-28 added the native-agent question to P8 after the pin manifest was frozen), so the coordinator probed zed-industries/zed HEAD 5adae449a366 (2026-10-21T14:32:08Z; latest release v1.24.4; forge licence NOASSERTION) and made a shallow detached clone; P8 proposes the superseding sources.csv pin row (CONVENTIONS §8.1). The P8 dispatch names the brief's local-only and pre-existing local-clone starting sources as not citable and points to the public study pin instead. Both workers got their persisted briefs plus the Q-33 effort standard; summary-only return. budget-status.mjs exit 0 (no paid leg). nextUnit P9.
- 2026-10-21T14:50:51Z — P1r1 accepted and closed (docs/research/P1r1_mastra_evented_persistence.md, dispatch 6f0ee789; REQ-POS-900–903; 8 findings, all VERIFIED). Contract: all 3 brief questions answered; the persistence/events slice is examined to the §8.3 minimum record (5 minutes, 27 file reads); the steal/avoid/integrate delta is mapped to A3 parts; every not-examined item dispositioned; check-citations 88/0 FAIL; no `_artifacts/`; no new sources (all under SRC-P1-001). **Result:** P1's durability cell and FND-P1-001 are confirmed for the evented engine (no append-only run or workflow event log; no shared identity with traces, evals or experiments). It adds that a finished step can re-run after a crash, that time travel overwrites in place under the same run id, and that the duplicate fence is best-effort. Confidentiality: term grep over the note and full-surface sweep clean; secrets sweep 0 hits. Independent spot-check (fresh context, 4 of 8 findings: F1, F5, F7, F8, with its own absence searches) 3 PASS / 1 PARTIAL / 0 FAIL; no repair unit; errata as FND-P1r1-007 (F5: the bail path writes the result without step.end; gating conditions on the pre-execute write; loose ranges). The reviewer briefly wrote and then deleted a scratch file under /tmp, outside the repo. Coordinator decision on the worker's open question 2: the refinements to P1 (FND-P1r1-006) are recorded by supersession pointer, not a P1 addendum, following the Q-32 completion-unit interpretation. Merged: findings FND-P1r1-001–007; observation OBS-P1r1-a renumbered OBS-P1r1-001 (X5, alongside OBS-P1-002); resource-log 2 rows. No §Q row proposed. P8 (0e5b6687) still running; nextUnit P9.
- 2026-10-21T14:52:22Z — rolling dispatch into the slot freed by P1r1 (2 live workers: P8 and P9): P9 (agent 86c2478b, REQ-POS-1100–1199). Both completion units from the Q-33 check are now closed, so the remaining wave-1 units are dispatched in plan.mjs ready order, P stream first (G1 critical path), never pairing P8 with P10. Coordinator prep: P9 pins verified at PIN-028 to PIN-030 with clone-pins.sh, including the goose baseline object PIN-092. The dispatch names the brief's local-only starting source as not citable and points to the public study pin instead. P9 got its persisted brief plus the Q-33 effort standard; summary-only return. budget-status.mjs exit 0 (no paid leg). nextUnit P10 (held until P8 closes).
- 2026-10-21T15:08:58Z — wave-1 recovery after the coordinator host crashed a fourth time (2026-10-21T14:59:10Z; desktop renderer out of memory, heap at 99–100% with about 50k events retained by one coordinator session open since about 00:24Z across the P5/P6, P4r1/P7 and P1r1/P8 pairs and P9; neither live worker survived). **P8** (0e5b6687) left a partial note, kept and to be finished rather than restarted: `docs/research/P8_meta_harnesses.md` (416 lines, untracked, not committed until acceptance) holds §0 Scope and method, the §1 heading with a placeholder, §2 Omnigent (F1–F12), §3 Helix (F13–F20) and §4 OpenHands SDK with refresh deltas (F21–F26, R1–R16); check-citations 229/0 FAIL (with the Zed `--allow`); term grep clean. Missing: §5 OpenHands app/Canvas with refresh deltas, §6 Symphony, §7 Zed native agent (brief question 6), the participant-fidelity matrix, the §1 summary body and the closing sections; last heartbeat 14:57:30Z ("Next: OpenHands app (Canvas)"). **P9** (86c2478b) left no note; progress.md records about 5 minutes of Hermes orientation and slice reads (last entry 14:57:44Z), with Letta Code and goose recipes not started, so the unit restarts and progress.md is a reading map only. Pinned clones intact and clean at PIN-023 to PIN-030, the Zed probe clone at 5adae449a366, and the baseline objects PIN-092 to PIN-094. Both dispatches marked abandoned (last heartbeat = last on-disk activity); recovery rows allocated under the same WIP paths and REQ allocations (POS-1000–1099, POS-1100–1199), agent ids filled in at launch; persisted briefs unchanged. nextUnit stays P10; this session closes P8 and P9 only, then stops.
- 2026-10-21T15:10:33Z — wave-1 recovery dispatched (2 live workers, Q-18 addendum): P8 (agent cb413619, REQ-POS-1000–1099) and P9 (c0b55e62, REQ-POS-1100–1199). Each was given its persisted brief, the effort standard (Q-32, its addendum, and Q-33: every applicable slice to the §8.3 minimum record within the §8.4 caps; `partial(timebox)` only with the box spent, otherwise `partial(not read: …; deferred to <unit>)`; per-slice minutes and file-read counts; at least one search pass per project; each project section written to disk before the next), the not-citable local-only and pre-existing-clone starting sources with the public study pin instead, and a summary-only return. **P8** finishes the partial note: §§0 and 2–4 stand as written unless a real defect is found; numbering continues from F27; §5 OpenHands app/Canvas with refresh deltas, §6 Symphony and §7 Zed native agent (probe pin 5adae449a366, superseding row SRC-P8-001), each saved and logged before the next, then the participant-fidelity matrix, §1 summary and closing sections covering the whole unit. **P9** restarts with progress.md as a Hermes reading map only, re-reading every cited source and saving each project section (Hermes, Letta Code, goose recipes) before the next. budget-status.mjs exit 0 (no paid leg). nextUnit stays P10, not dispatched in this session.
- 2026-10-21T15:46:22Z — P9 accepted and closed (docs/research/P9_learning_loop_harnesses.md, recovery dispatch c0b55e62; REQ-POS-1100–1119; 30 findings: 25 VERIFIED (four partly derivation), 2 PARTIALLY VERIFIED, 3 CONTRADICTED docs-versus-code: Hermes iterations (guide 500, code unlimited), Hermes delegation (guide 3 children and depth 2, code 10 and 1), Letta Code shell sandbox (guide opt-out, code opt-in)). Contract: all 4 brief questions answered plus the deliverable (§5.1 self-modification governance matrix, F29, F30); Hermes 8 examined and observability `partial(not read: …; deferred to T1 and E1)`, Letta Code 8 examined and loop `partial(not read: …; deferred to K1)` (the step loop runs in the Letta server), goose 9 examined, with per-slice minutes and read counts and no box spent; goose refresh against the 2026-08 study (§4.4, D1–D12, both SHAs); §7 steal/avoid/integrate (24 items) mapped to A3 parts; §8 OL-060 verdicts (goose, Hermes Agent and Letta Code each host + compete; FND-P9-012 for A1 coverage and P12); §9 discovered projects; every not-examined item dispositioned; every cited source re-read in the recovery session (progress.md used as a map only); check-citations 267/0 FAIL; no `_artifacts/`. **Result:** none of the three harnesses gates a self-modification on measured outcomes; governance stops at provenance, attenuation and reversibility (OL-045 gap confirmed, FND-P9-001). Confidentiality: term grep over the note and full-surface sweep clean; secrets sweep 0 hits. Independent spot-check (fresh context 7fabd17c, 7 of 30 findings: F4, F8, F10, F14, F19, F23, F28, prioritizing the C0 requirements REQ-POS-1113 and REQ-POS-1115) 7 PASS / 0 PARTIAL / 0 FAIL; no repair unit; recorded as FND-P9-015 (no errata). Merged: sources SRC-P9-001–009; findings FND-P9-001–015; observations OBS-P9-001–005; resource-log 2 rows (the elapsed row counts the 32-minute recovery run only; the crashed worker's 14:52–14:58Z window is not in it). No landscape correction and no §Q row proposed. P8 (cb413619) returned and is in acceptance; nextUnit P10.
