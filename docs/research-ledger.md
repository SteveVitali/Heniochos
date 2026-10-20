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
nextUnit:        A1
lastCompleted:   (none)
blockedOn:       (nothing)
pauseRequested:  false
returnPass:      (none)
brief:           docs/brief.md
specOut:         docs/2_canonical_spec.md
memoryRoot:      docs
autonomy:        checkpoint
round:           1
updatedAt:       2026-10-20T19:50:08Z
```

Wave 0 (A1–A4) is dispatchable in parallel. `plan.mjs ready` lists the current dispatch set; `nextUnit` names the lowest-id ready unit for single-unit drivers.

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

- ⚑ **Q-16** paraphrased brief only · ⚑ **Q-17** research spikes allowed, total paid spend ≈ $150 cap · ⚑ **Q-18** parallel-wave dispatch · ⚑ **Q-19** full-vision tiered spec with a live-verified round-1 core · ⚑ **Q-20** SDK as a library of parts. Exact words and interpretations: [planning/DECISIONS.md](planning/DECISIONS.md).
- Confidentiality: no proprietary prior-project names, paths or quotations in any committed artefact.

## A. Foundation and inputs

| id | item | owner | status | evidence |
|---|---|---|---|---|
| A1 | Inventory inputs and atomize obligations | P | in-progress | |
| A2 | Establish evidence, code-audit and spike protocols | A | in-progress | |
| A3 | Seed the ontology, plane model and part map | A | in-progress | |
| A4 | Recover lessons from prior programs | R | in-progress | |

## P. Positioning and landscape

| id | item | owner | status | evidence |
|---|---|---|---|---|
| P1 | Audit Mastra and VoltAgent (TS platform incumbents) | R | open | |
| P2 | Audit DeepSeek Harness and the Cordis runtime | R | open | |
| P3 | Audit pi and OpenClaw (embeddable TS loop and gateway) | R | open | |
| P4 | Audit opencode, Kilo CLI, Qwen Code and Gemini CLI (TS product harnesses) | R | open | |
| P5 | Audit batteries harness libraries: Pydantic AI Harness, Deep Agents (JS), MAF Harness | R | open | |
| P6 | Audit vendor harness SDKs: OpenAI Agents JS, Codex app-server/sandbox, Claude Agent SDK | R | open | |
| P7 | Audit TS durable runtimes: Cloudflare Agents/Think and Vercel AI SDK 6/Workflow | R | open | |
| P8 | Audit meta-harnesses: Omnigent, Helix, OpenHands Canvas, Symphony pattern | R | open | |
| P9 | Audit learning-loop harnesses: Hermes Agent, Letta Code, goose recipes | R | open | |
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
| Q-18 | Dispatch model | ⚑ Parallel waves; one coordinator; disjoint worker writes (2026-10-20) | RESUME.md |
| Q-19 | Spec shape | ⚑ Full vision, tiered; live-verified round-1 core (2026-10-20) | X4, O1, O4 |
| Q-20 | SDK shape | ⚑ Library of parts (2026-10-20) | K7, U1, X3 |
| Q-21 | G1: confirm or revise positioning (persona, framing, product/library, hosting priority, domain breadth, visual builder) | pending — readout produced by P12 | K1, K7, H1, U1, U2, O1 |
| Q-22 | G2: architecture and evaluation-scope judgments (language/helpers, durability engine, storage, tier ladder) | pending — readout produced by X3 | X4, X5, O1 |
| Q-23 | Canonical spec ratification (incl. final confirmation of Q-1–Q-15) | pending — presented at O5 | O6 |
| Q-24 | Spike credentials (Anthropic, OpenAI, one sandbox vendor; router optional) | provided: yes. All verified live 2026-10-20: Anthropic ✓, OpenAI ✓ (funded; see addendum), OpenRouter ✓ (paid, $25 credits), E2B ✓ (CLI login; sandbox round-trip) | paid legs of K4, S2, H1, E3 (within the Q-17 cap) |

## Change log
<!-- append-only; one line per edit; stamps from `date -u` at the moment of writing -->
- 2026-10-20T19:09:27Z — ledger created by synthesize-spec mode=plan (Heniochos meta-plan v0.1): 77 units in streams A, P, K, R, S, W, H, T, E, I, U, L, X, O; Q-1–Q-24 seeded (Q-16–Q-20 ⚑ recorded; Q-1–Q-15 working hypotheses; Q-21–Q-24 pending).
- 2026-10-20T19:15:43Z — added unit L7 (test strategy and verification infrastructure) after self-review; amended R2/X3/K5 questions in units.json; 78 units.
- 2026-10-20T19:37:27Z — Q-24 recorded: credentials provided in gitignored .env; Anthropic, OpenRouter (free) and E2B verified live; OpenAI blocked on credits (OBS-005). Setup-verification spend logged in resource-log.csv.
- 2026-10-20T19:45:43Z — Q-24 addendum: operator added OpenAI/Anthropic/OpenRouter credits; all four credentials re-verified live; OBS-005 satisfied; no paid leg remains blocked.
- 2026-10-20T19:50:08Z — wave 0 dispatched: A1 (REQ-SCOPE-100–199), A2 (REQ-SCOPE-200–299), A3 (REQ-ARCH-100–199), A4 (REQ-SCOPE-300–399) to parallel fresh-context workers; briefs persisted under docs/planning/briefs/; projectStatus IN_PROGRESS.
