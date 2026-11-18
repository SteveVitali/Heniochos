# Heniochos outline trace

Obligation → work unit → finding → decision → requirement → spec anchor → (later) ticket → verification.

- **Mode:** living until ratification, then frozen. IDs are stable and append-only; A1 proposes additions and splits.
- **Units column:** derived from `planning/units.json` at seeding. `plan.mjs check` verifies that every unit's `outline_ids` exist here, and warns when an `open` obligation has no unit.
- **Status vocabulary:** `open` → `discharged` (spec anchor filled at O1) · `de-scoped` (operator ruling at O5, with reason) · `process` (discharged by program mechanics, not by a spec section).

| OL id | obligation | source | units | status | spec anchor |
|---|---|---|---|---|---|
| OL-001 | Compete with the named agent harnesses (Claude Code, Codex, opencode, Qwen Code, DeepSeek Harness, goose, Zed agent, OpenHands app+SDK, Pydantic AI harness, pi-mono, cline, mini-swe-agent) and others on the market | brief §1 | P2, P3, P4, P4r1, P5, P6, P8, P9, P11, P12, P12r1 | discharged | docs/2_canonical_spec.md#s1-3 |
| OL-002 | Analyse overlap with orchestration/app frameworks (LangChain, LlamaIndex, Haystack, Botpress, Dify, Helix, Onyx, Typesense, Inkeep, LangGraph, CrewAI, MAF, Pydantic AI, DSPy) and others | brief §1 | P1, P1r1, P5, P8, P10, P12, P12r1 | discharged | docs/2_canonical_spec.md#s1-3 |
| OL-003 | Clarify exactly what to build, why, where it fits, and which projects it overlaps | brief §2.1 | P12, X2, X3, X3r1 | discharged | docs/2_canonical_spec.md#s1 |
| OL-004 | One-stop-shop single open-source repository/ecosystem replacing many distinct projects | brief §1 | A3, K7, U1, U5, U6, X1, X3, U6r1, U6r2, X1r1, X1r2, X1r3, X1r4, X1r5 | discharged | docs/2_canonical_spec.md#s2-2 |
| OL-005 | Include a general-purpose agent harness | brief §1 item 1 | K1, K2, K3, K4, K5, U2 | discharged | docs/2_canonical_spec.md#s9 |
| OL-006 | Include observability and tracing | brief §1 item 2 | T1, T2, T3, U3 | discharged | docs/2_canonical_spec.md#s11-1 |
| OL-007 | Include evaluation and experimentation | brief §1 item 3 | E1, E2, E3, E4, E5, I1, I2 | discharged | docs/2_canonical_spec.md#s11-2 |
| OL-008 | Include sandboxing | brief §1 item 4 | S1, S2, S3, S4, S6, S7 | discharged | docs/2_canonical_spec.md#s7-1 |
| OL-009 | Include durable execution | brief §1 item 5 | P7, R1, R2, R3, R4, R5, R6 | discharged | docs/2_canonical_spec.md#s5 |
| OL-010 | Include complex multi-agent orchestration | brief §1 item 6 | R5, W1, W2, W3, W4 | discharged | docs/2_canonical_spec.md#s10 |
| OL-011 | Discover and include whatever else a complete ecosystem needs | brief §1 item 7 | A1, P12, X3 | discharged | docs/2_canonical_spec.md#s1-5 |
| OL-012 | Ideally a single implementation language (TypeScript likely; decided by evidence) | brief §1 | U2, L1, L2, X3 | discharged | docs/2_canonical_spec.md#s13-1 |
| OL-013 | Discover and add missed related projects, favouring inspectable open-source ones | brief §2.2 | A2, P1, P2, P3, P4, P5, P6, P7, P8, P9, P11 | process | docs/2_canonical_spec.md#s15-1 |
| OL-014 | Use prior internal research (HarnessHarness, coding-agent-harness study, proprietary prior project docs) for context | brief §2.3 | A4 | process | docs/2_canonical_spec.md#appx-c |
| OL-015 | Never cite or reference the proprietary prior project in committed documents or code | brief §2.4 | A1, O4 | process | docs/2_canonical_spec.md#req-req-scope-102 |
| OL-016 | The meta-plan defines the research/synthesis ledger rigorously and systematically | brief §2.6 | A1, O1, O2, O3, O4, O3r1, O4r1 | process | docs/2_canonical_spec.md#s0-1 |
| OL-017 | The canonical spec is shaped for decompose-spec → orchestrate-build → implement-spec | brief §2.6 | X4, O1, O4, O6, L7 | discharged | docs/2_canonical_spec.md#s3 |
| OL-018 | Learn from prior meta-plan → canonical-spec programs (MetaHarness, Rhēma, Eleutheria, Episteme, Enargeia) | brief §2.7 | A4 | process | docs/2_canonical_spec.md#appx-c |
| OL-019 | Raise unclear or consequential items interactively with recommendations, alternatives and context | brief §3 | A1, O5 | process | docs/2_canonical_spec.md#appx-b4 |
| OL-020 | Q-16: the committed brief is a paraphrase; no verbatim operator text in the repo | DECISIONS Q-16 | A1, O4 | process | docs/2_canonical_spec.md#s0-1 |
| OL-021 | Q-17: research spikes allowed; total paid spend ≈ $150 cap; logged; approval needed above the cap or for any new account or plan | DECISIONS Q-17 | A2, O4 | process | docs/2_canonical_spec.md#appx-b |
| OL-022 | Q-18: parallel-wave dispatch with one coordinator and disjoint worker writes | DECISIONS Q-18 | O4 (auditor); (RESUME.md, 1_meta_plan.md §9) | process | docs/2_canonical_spec.md#appx-b |
| OL-023 | Q-19: full-vision tiered spec; build round 1 is a live-verified core; readiness blocks canonical without it | DECISIONS Q-19 | X4, O1, O4, L7, X4r1 | discharged | docs/2_canonical_spec.md#s3 |
| OL-024 | Q-20: SDK as a library of independently adoptable parts; kernel and reference agent optional | DECISIONS Q-20 | A3, K7, U1, X3, O1 | discharged | docs/2_canonical_spec.md#s2-3 |
| OL-025 | Q-1 to Q-15 are working hypotheses: each is tested by research and confirmed at ratification | DECISIONS Q-1–Q-15 | A4, P12, R6, S1, H1, T1, E3, L1, L2, L3, L4, L5, L6, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-030 | H1 one logical ledger serving durability, tracing, audit, replay and evals | landscape §5.5 | R1, R2, R4, T1, E5, X3 | discharged | docs/2_canonical_spec.md#s5 |
| OL-031 | H2 enforced, default-on safety in a TS-first stack with acceptable UX | landscape §5.5 | S1, S1r1, S2, S3, S4, S5, S7, S5r1 | discharged | docs/2_canonical_spec.md#s7-1 |
| OL-032 | H3 harness configuration as a cheap, decision-changing experimental factor | landscape §5.5 | K7, E2 | discharged | docs/2_canonical_spec.md#s11-3 |
| OL-033 | H4 hosted black-box participants share sandboxes, policy, ledger and evals at useful fidelity | landscape §5.5 | P6, P8, H1, H3 | discharged | docs/2_canonical_spec.md#s9-7 |
| OL-034 | H5 per-model profiles with assumption-debt records | landscape §5.5 | P5, K4, I3 | discharged | docs/2_canonical_spec.md#s6-2 |
| OL-035 | H6 verification as a runtime primitive | landscape §5.5 | K6 | discharged | docs/2_canonical_spec.md#s9-4 |
| OL-036 | H7 each part adoptable by a hand-rolled harness without the kernel | landscape §5.5 | A3, P2, P3, P5, P11, K7, U1 | discharged | docs/2_canonical_spec.md#s2-3 |
| OL-037 | H8 integration (closed loop on one data model) as a defensible position | landscape §5.5 | P1, P12, X5 | discharged | docs/2_canonical_spec.md#s1-3 |
| OL-040 | Gap 1: default-on OS-enforced isolation for local runs | landscape §3.2 | P6, S1, S1r1 | discharged | docs/2_canonical_spec.md#s7-1 |
| OL-041 | Gap 2: mechanical 'requirement demonstrated' verification | landscape §3.2 | K6 | discharged | docs/2_canonical_spec.md#s9-4 |
| OL-042 | Gap 3: blocking (not advisory) prompt-injection defense | landscape §3.2 | S5, S5r1 | discharged | docs/2_canonical_spec.md#s8-4 |
| OL-043 | Gap 4: compaction that provably preserves task-critical state | landscape §3.2 | K2 | discharged | docs/2_canonical_spec.md#s9-1 |
| OL-044 | Gap 5: cross-harness comparability | landscape §3.2 | H1, H3, E2, E3 | discharged | docs/2_canonical_spec.md#s9-7 |
| OL-045 | Gap 6: statistically sound, governed self-improvement | landscape §3.2 | P9, E2, I1, I2 | discharged | docs/2_canonical_spec.md#s11-4 |
| OL-046 | Gap 7: one record of a run across durability, trace, eval and experiment | landscape §3.2 | R1, R2, X2, X3 | discharged | docs/2_canonical_spec.md#s2-7 |
| OL-050 | Non-goals confirmed or revised (training, low-code builder, RAG index, SaaS, editor, reimplementing engines) | landscape §5.3 | P10, P12, X4 | de-scoped (Q-69) | docs/2_canonical_spec.md#s1-5 |
| OL-051 | Own / adapt / integrate stance per layer tested and refreshed | landscape §5.4 | P12, X3 | discharged | docs/2_canonical_spec.md#s1-4 |
| OL-052 | Principal risks addressed with mitigations (scope, incumbent velocity, LCD trap, standards churn, TS systems work, bandwidth, framework aversion) | landscape §5.6 | X5 | discharged | docs/2_canonical_spec.md#s15 |
| OL-053 | Protocol support with version negotiation (MCP 2026-07-28, ACP v2, A2A, AG-UI 1.0, AGENTS.md, Agent Skills, OTel GenAI) | landscape §1 item 7, §2 | A2, K3, K5, H2, T1, U3, U4, X5 | discharged | docs/2_canonical_spec.md#s15-1 |
| OL-054 | Runtime/harness seam is first-class in the architecture | landscape §3.1 | A3, P7, K1, R2, X1, X3, X1r1, X1r2, X1r3, X1r4, X1r5 | discharged | docs/2_canonical_spec.md#s2-1 |
| OL-055 | Prior-program lessons applied (live-first, adopt-not-rebuild, small first round, deterministic outer loops, delivery semantics, eval correctness, inert knobs, off-context handles, ACI typing, prompt inflation) | landscape §3.3–3.4 | A2, A4, K1, K2, K3, K4, R3, W2, E2, X4, L7 | discharged | docs/2_canonical_spec.md#s3-3 |
| OL-060 | Every harness named in the brief has an owning audit or screen and a recorded compete/integrate/host verdict (coverage: A1_artifacts/named-project-coverage.csv) | brief §1 (child of OL-001) | P2, P3, P4, P4r1, P5, P6, P8, P9, P11, E3, H2, P12, P12r1 | discharged | docs/2_canonical_spec.md#s1-3 |
| OL-061 | Every framework named in the brief has an owning screen and a compete/integrate/ignore stance | brief §1 (child of OL-002) | P1, P1r1, P5, P8, P10, I2, P12, P12r1 | discharged | docs/2_canonical_spec.md#s1-3 |
| OL-062 | Projects found beyond the brief's lists are kept in a discovered-project register, each with a disposition and reason | brief §1, §2.2 (child of OL-001, OL-013) | A2, P12, X5 | discharged | docs/2_canonical_spec.md#s15-1 |
| OL-063 | All parts live in one open-source repository, independently packaged | brief §1 (child of OL-004) | U1, L1, L4 | discharged | docs/2_canonical_spec.md#s2-2 |
| OL-064 | The ecosystem covers the agent lifecycle end to end (build, run, observe, evaluate, improve, deploy), shown by worked examples and scenario walks | brief §1 (child of OL-004) | X2, X3, U6, U6r1, U6r2 | discharged | docs/2_canonical_spec.md#s14 |
| OL-065 | Tracing: ledger-derived spans, OTel export and a local viewer | brief §1 item 2 (child of OL-006) | T1, T2 | discharged | docs/2_canonical_spec.md#s11-1 |
| OL-066 | Observability beyond traces: cost, latency and token accounting, budgets and live run monitoring | brief §1 item 2 (child of OL-006) | T3, U3 | discharged | docs/2_canonical_spec.md#s5-3 |
| OL-067 | Evaluation: datasets, scorers, benchmark import, eval integrity and production-to-dataset | brief §1 item 3 (child of OL-007) | E1, E3, E4, E5 | discharged | docs/2_canonical_spec.md#s11-2 |
| OL-068 | Experimentation: factorial experiments, statistics and governed promotion | brief §1 item 3 (child of OL-007) | E2, I1, I2 | discharged | docs/2_canonical_spec.md#s11-3 |
| OL-069 | Use the HarnessHarness research and documents for context; port concepts only on evidence (Q-7) | brief §2.3 (child of OL-014) | A4 | process | docs/2_canonical_spec.md#appx-c |
| OL-070 | Use the coding-agent-harness study for context, treat it as stale, and refresh whatever the spec relies on | brief §2.3 (child of OL-014) | A4, P11 | process | docs/2_canonical_spec.md#appx-c |
| OL-071 | Use the proprietary prior project's platform and harness documents only for architectural context and comparative research, yielding generic unattributed lessons with public or derivation support | brief §2.3–2.4 (child of OL-014, OL-015) | A4 | process | docs/2_canonical_spec.md#req-req-scope-105 |
| OL-072 | Heniochos is entirely separate from the proprietary prior project: no code, data, schema, constant, naming or affiliation carried over | brief §2.4 | A4, O2, O4 | process | docs/2_canonical_spec.md#req-req-scope-104 |
| OL-073 | The confidentiality invariant binds the build: tickets, code, tests, fixtures, commit messages, branch names and PR bodies never reference the proprietary prior project | brief §2.4 (child of OL-015) | L7, O6 | discharged | docs/2_canonical_spec.md#req-req-scope-112 |
| OL-074 | Two-pass pre-planning: a first-pass landscape for operator review, then a second pass that augments it, raises open items interactively and drafts the meta-plan | brief §2.5 | A1 | process | docs/2_canonical_spec.md#appx-c |
| OL-075 | Every load-bearing landscape claim is re-verified from source by a named unit before it shapes a requirement (register: A1_artifacts/load-bearing-claims.csv) | landscape §0; meta-plan §0 | A1, P12, X5, O4 | discharged | docs/2_canonical_spec.md#s15-1 |
| OL-076 | The program yields what a fresh implementation agent needs per requirement: what, why, evidence, composition, standalone adoption, tier/round and verification | brief §2.6; meta-plan §1 (child of OL-016) | O1, O4 | discharged | docs/2_canonical_spec.md#s0-1 |
| OL-077 | Gate readouts ask bounded questions, each with a recommendation, alternatives, consequences and timely evidence, and never pre-fill answers | brief §3; meta-plan §2.6 (child of OL-019) | P12, X3, O5, X3r1 | process | docs/2_canonical_spec.md#appx-b4 |
| OL-078 | Operator wording is never reconstructed; decisions are recorded as selected option text or paraphrase, including at ratification; the coordinator re-asks when exact words matter | DECISIONS Q-16 (child of OL-020) | O4, O5 | process | docs/2_canonical_spec.md#appx-b |
| OL-079 | Spikes are throwaway and excluded from the build: never imported, never a workspace member, deletable without loss | DECISIONS Q-17 (child of OL-021) | A2, L7, O6 | discharged | docs/2_canonical_spec.md#s13-2 |
| OL-080 | Credentials never enter tracked files or logs; registers record provided: yes/no only | DECISIONS Q-24 | A2, L7, O4 | discharged | docs/2_canonical_spec.md#s13-5 |
| OL-081 | Q-1 persona hypothesis tested; confirmed or revised at ratification | DECISIONS Q-1 (child of OL-025) | P12, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-082 | Q-2 framing hypothesis tested; confirmed or revised | DECISIONS Q-2 (child of OL-025) | P12, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-083 | Q-3 language-posture hypothesis tested; confirmed or revised | DECISIONS Q-3 (child of OL-025) | S1, S1r1, L1, L2, E3, X3, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-084 | Q-4 product-and-library hypothesis tested; confirmed or revised | DECISIONS Q-4 (child of OL-025) | P12, U2, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-085 | Q-5 deployment-posture hypothesis tested; confirmed or revised | DECISIONS Q-5 (child of OL-025) | L5, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-086 | Q-6 dependency-posture hypothesis tested; confirmed or revised | DECISIONS Q-6 (child of OL-025) | L3, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-087 | Q-7 HarnessHarness-relationship hypothesis tested; confirmed or revised | DECISIONS Q-7 (child of OL-025) | A4, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-088 | Q-8 durable-execution hypothesis tested; confirmed or revised | DECISIONS Q-8 (child of OL-025) | R6, X3, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-089 | Q-9 trace/eval-storage hypothesis tested; confirmed or revised | DECISIONS Q-9 (child of OL-025) | T1, X3, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-090 | Q-10 hosting-priority hypothesis tested; confirmed or revised | DECISIONS Q-10 (child of OL-025) | P12, H1, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-091 | Q-11 licence hypothesis tested; confirmed or revised | DECISIONS Q-11 (child of OL-025) | L4, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-092 | Q-12 reference-agent-breadth hypothesis tested; confirmed or revised | DECISIONS Q-12 (child of OL-025) | P12, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-093 | Q-13 visual-builder hypothesis tested; confirmed or revised | DECISIONS Q-13 (child of OL-025) | P12, K7, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-094 | Q-14 tenancy/auth hypothesis tested; confirmed or revised | DECISIONS Q-14 (child of OL-025) | L6, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-095 | Q-15 name hypothesis tested (npm, GitHub, trademark); confirmed or revised | DECISIONS Q-15 (child of OL-025) | L4, O5 | discharged | docs/2_canonical_spec.md#s16 |
| OL-096 | MCP 2026-07-28 client (stateless core, Tasks extension) with version negotiation | landscape §1 item 7, §5.4 (child of OL-053) | A2, K3 | discharged | docs/2_canonical_spec.md#s9-3 |
| OL-097 | MCP server exposing Heniochos capabilities | landscape §5.4 (child of OL-053) | H2 | discharged | docs/2_canonical_spec.md#s12-4 |
| OL-098 | ACP v2 client role for hosting participants | landscape §1 item 7, §5.4 (child of OL-053) | A2, H1 | discharged | docs/2_canonical_spec.md#s9-7 |
| OL-099 | ACP v2 agent role and ACP Registry distribution | landscape §5.4 (child of OL-053) | H2, U2 | discharged | docs/2_canonical_spec.md#s12-4 |
| OL-100 | A2A interoperation | landscape §5.4 (child of OL-053) | W4, H2 | discharged | docs/2_canonical_spec.md#s10-4 |
| OL-101 | AG-UI 1.0 (with A2UI) as the agent–UI wire | landscape §1 item 7 (child of OL-053) | A2, U3 | discharged | docs/2_canonical_spec.md#s12-3 |
| OL-102 | AGENTS.md and Agent Skills conformance, stated per field | landscape §1 item 7 (child of OL-053) | A2, K5 | discharged | docs/2_canonical_spec.md#s9-2 |
| OL-103 | OTel GenAI export pinned to a semconv revision | landscape §1 item 7 (child of OL-053) | A2, T1 | discharged | docs/2_canonical_spec.md#s11-1 |
| OL-104 | Non-goal: model training or fine-tuning | landscape §5.3 (child of OL-050) | E3, P12 | de-scoped (Q-69) | docs/2_canonical_spec.md#s1-5 |
| OL-105 | In scope: RL-rollout export in a benchmark-harness-compatible format | landscape §5.3 (child of OL-050) | E3 | discharged | docs/2_canonical_spec.md#req-req-eval-318 |
| OL-106 | Non-goal for spec 1: a low-code visual builder; definitions stay declarative | landscape §5.3; Q-13 (child of OL-050) | P10, K7, P12 | de-scoped (Q-69) | docs/2_canonical_spec.md#s1-5 |
| OL-107 | Non-goal: an enterprise search/RAG index; retrieval systems integrate as tools or context | landscape §5.3 (child of OL-050) | P10, K5 | de-scoped (Q-69) | docs/2_canonical_spec.md#s1-5 |
| OL-108 | Non-goal for spec 1: hosted SaaS; self-hostable and local-first | landscape §5.3; Q-5 (child of OL-050) | L5, P12 | de-scoped (Q-69) | docs/2_canonical_spec.md#s1-5 |
| OL-109 | Non-goal: a new editor; editors are reached through ACP | landscape §5.3 (child of OL-050) | H2 | de-scoped (Q-69) | docs/2_canonical_spec.md#s1-5 |
| OL-110 | Non-goal: reimplementing durable engines, analytical stores or microVMs; own the contracts and the ledger, adapt engines | landscape §5.3 (child of OL-050) | R6, R2, S2, X3 | de-scoped (Q-69) | docs/2_canonical_spec.md#s1-5 |
| OL-111 | Deterministic outer loops: the stochastic step is innermost and bounded; scheduling, admission, gating and acceptance are deterministic with typed exits (public or derivation support required) | landscape §3.3 (child of OL-055) | K1, W2, W3 | discharged | docs/2_canonical_spec.md#s9 |
| OL-112 | Delivery semantics: lease fencing, heartbeats, idempotency keys, checkpoint before side effect, cancellation re-checked at each wave (public or derivation support required) | landscape §3.3 (child of OL-055) | R3, R4 | discharged | docs/2_canonical_spec.md#s5-2 |
| OL-113 | Evaluation correctness: unscorable is missing data; no single-sample promotion or rollback; concurrent incumbent arms, replicates, stratified permutation tests, holdouts and a four-outcome verdict (public or derivation support required) | landscape §3.3 (child of OL-055) | E2, I1 | discharged | docs/2_canonical_spec.md#s11-3 |
| OL-114 | Every declared knob has an effect test; inert knobs are rejected (public or derivation support required) | landscape §3.3 (child of OL-055) | K7, E2, L7 | discharged | docs/2_canonical_spec.md#s4-2 |
| OL-115 | Off-context artefacts use explicit, durable, resume-safe handles (public or derivation support required) | landscape §3.3 (child of OL-055) | K2, R4 | discharged | docs/2_canonical_spec.md#s9-1 |
| OL-116 | Typed validation at the agent–computer interface: validate, then repair, then strict (public or derivation support required) | landscape §3.3 (child of OL-055) | K3 | discharged | docs/2_canonical_spec.md#s9-3 |
| OL-117 | Prompt and instruction inflation is measured and bounded: token budgets, progressive disclosure, sensors over rules (public or derivation support required) | landscape §3.3 (child of OL-055) | K2, K5 | discharged | docs/2_canonical_spec.md#s9-2 |
| OL-118 | Typed refusal over silent degradation: unsupported or unknown is typed, never fabricated or zero | landscape §3.4 (child of OL-055) | K1, T3, H3 | discharged | docs/2_canonical_spec.md#s2-5 |
| OL-119 | Durable before visible: state is appended durably before anything can observe it | landscape §3.4 (child of OL-055) | R2, R3 | discharged | docs/2_canonical_spec.md#s2-5 |
| OL-120 | One schema source per contract; generated artefacts; drift fails the build | landscape §3.4 (child of OL-055) | U1, U4, L7 | discharged | docs/2_canonical_spec.md#s4-1 |
| OL-121 | T9: TS-first is viable for systems layers; marked supported, weakened or refuted | ledger §0; meta-plan §4; landscape §5.6 | S1, S1r1, L1, R2, L2, X3 | discharged | docs/2_canonical_spec.md#s16 |
| OL-122 | T10: a small live core is feasible first; marked supported, weakened or refuted | ledger §0; meta-plan §4 | X4, X4r1 | discharged | docs/2_canonical_spec.md#s16 |
| OL-123 | One engine behind every surface: CLI/TUI, web app, ACP agent and server API are clients of a schema-defined engine protocol | landscape §3.1 | U4, U2, U3, H2 | discharged | docs/2_canonical_spec.md#s12 |
| OL-124 | Interoperate with the Python evaluation, benchmark and optimizer ecosystems, and with native sandbox helpers where TypeScript cannot enforce | landscape §1 item 6 | L2, E3, I2, S1, L1 | discharged | docs/2_canonical_spec.md#s11-5 |
| OL-125 | Data governance of captured run content: retention, erasure and PII redaction across ledger, exports and datasets, compatible with an append-only ledger | A1 discovery (OL-011) | R2, T1, E5, L6 | discharged | docs/2_canonical_spec.md#s5-1 |
| OL-126 | Local and self-hosted model runtimes are supported by the model plane for local-first and offline use | A1 discovery (OL-011); Q-5 | K4, L5 | discharged | docs/2_canonical_spec.md#s6-1 |
| OL-127 | Users' existing harness setups (instruction files, skills, MCP server configs, subagent definitions) can be imported | landscape §3.1; K5 question | K5, U6, U6r1, U6r2 | discharged | docs/2_canonical_spec.md#s9-2 |
| OL-128 | Remaining candidate ecosystem pieces are screened and either added or recorded as non-goals: voice/realtime and multimodal agents, accessibility of surfaces, notification channels, prompt and asset registries | A1 discovery (OL-011) | P12, X3 | discharged | docs/2_canonical_spec.md#s1-5 |
