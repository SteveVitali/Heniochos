# Heniochos outline trace

Obligation → work unit → finding → decision → requirement → spec anchor → (later) ticket → verification.

- **Mode:** living until ratification, then frozen. IDs are stable and append-only; A1 proposes additions and splits.
- **Units column:** derived from `planning/units.json` at seeding. `plan.mjs check` verifies that every unit's `outline_ids` exist here, and warns when an `open` obligation has no unit.
- **Status vocabulary:** `open` → `discharged` (spec anchor filled at O1) · `de-scoped` (operator ruling at O5, with reason) · `process` (discharged by program mechanics, not by a spec section).

| OL id | obligation | source | units | status | spec anchor |
|---|---|---|---|---|---|
| OL-001 | Compete with the named agent harnesses (Claude Code, Codex, opencode, Qwen Code, DeepSeek Harness, goose, Zed agent, OpenHands app+SDK, Pydantic AI harness, pi-mono, cline, mini-swe-agent) and others on the market | brief §1 | P2, P3, P4, P5, P6, P8, P9, P11, P12 | open | |
| OL-002 | Analyse overlap with orchestration/app frameworks (LangChain, LlamaIndex, Haystack, Botpress, Dify, Helix, Onyx, Typesense, Inkeep, LangGraph, CrewAI, MAF, Pydantic AI, DSPy) and others | brief §1 | P1, P5, P8, P10, P12 | open | |
| OL-003 | Clarify exactly what to build, why, where it fits, and which projects it overlaps | brief §2.1 | P12, X2, X3 | open | |
| OL-004 | One-stop-shop single open-source repository/ecosystem replacing many distinct projects | brief §1 | A3, K7, U1, U5, U6, X1, X3 | open | |
| OL-005 | Include a general-purpose agent harness | brief §1 item 1 | K1, K2, K3, K4, K5, U2 | open | |
| OL-006 | Include observability and tracing | brief §1 item 2 | T1, T2, T3, U3 | open | |
| OL-007 | Include evaluation and experimentation | brief §1 item 3 | E1, E2, E3, E4, E5, I1, I2 | open | |
| OL-008 | Include sandboxing | brief §1 item 4 | S1, S2, S3, S4, S6, S7 | open | |
| OL-009 | Include durable execution | brief §1 item 5 | P7, R1, R2, R3, R4, R5, R6 | open | |
| OL-010 | Include complex multi-agent orchestration | brief §1 item 6 | R5, W1, W2, W3, W4 | open | |
| OL-011 | Discover and include whatever else a complete ecosystem needs | brief §1 item 7 | A1, P12, X3 | open | |
| OL-012 | Ideally a single implementation language (TypeScript likely; decided by evidence) | brief §1 | U2, L1, L2, X3 | open | |
| OL-013 | Discover and add missed related projects, favouring inspectable open-source ones | brief §2.2 | A2, P1, P2, P3, P4, P5, P6, P7, P8, P9, P11 | open | |
| OL-014 | Use prior internal research (HarnessHarness, coding-agent-harness study, proprietary prior project docs) for context | brief §2.3 | A4 | open | |
| OL-015 | Never cite or reference the proprietary prior project in committed documents or code | brief §2.4 | A1, O4 | open | |
| OL-016 | The meta-plan defines the research/synthesis ledger rigorously and systematically | brief §2.6 | A1, O1, O2, O3, O4 | open | |
| OL-017 | The canonical spec is shaped for decompose-spec → orchestrate-build → implement-spec | brief §2.6 | X4, O1, O4, O6, L7 | open | |
| OL-018 | Learn from prior meta-plan → canonical-spec programs (MetaHarness, Rhēma, Eleutheria, Episteme, Enargeia) | brief §2.7 | A4 | open | |
| OL-019 | Raise unclear or consequential items interactively with recommendations, alternatives and context | brief §3 | A1, O5 | open | |
| OL-020 | Q-16: the committed brief is a paraphrase; no verbatim operator text in the repo | DECISIONS Q-16 | A1, O4 | open | |
| OL-021 | Q-17: research spikes allowed; total paid spend ≈ $150 cap; logged; approval needed above the cap or for any new account or plan | DECISIONS Q-17 | A2, O4 | open | |
| OL-022 | Q-18: parallel-wave dispatch with one coordinator and disjoint worker writes | DECISIONS Q-18 | (RESUME.md, 1_meta_plan.md §9) | process | |
| OL-023 | Q-19: full-vision tiered spec; build round 1 is a live-verified core; readiness blocks canonical without it | DECISIONS Q-19 | X4, O1, O4, L7 | open | |
| OL-024 | Q-20: SDK as a library of independently adoptable parts; kernel and reference agent optional | DECISIONS Q-20 | A3, K7, U1, X3, O1 | open | |
| OL-025 | Q-1 to Q-15 are working hypotheses: each is tested by research and confirmed at ratification | DECISIONS Q-1–Q-15 | A4, P12, R6, S1, H1, T1, E3, L1, L2, L3, L4, L5, L6, O5 | open | |
| OL-030 | H1 one logical ledger serving durability, tracing, audit, replay and evals | landscape §5.5 | R1, R2, R4, T1, E5, X3 | open | |
| OL-031 | H2 enforced, default-on safety in a TS-first stack with acceptable UX | landscape §5.5 | S1, S2, S3, S4, S5, S7 | open | |
| OL-032 | H3 harness configuration as a cheap, decision-changing experimental factor | landscape §5.5 | K7, E2 | open | |
| OL-033 | H4 hosted black-box participants share sandboxes, policy, ledger and evals at useful fidelity | landscape §5.5 | P6, P8, H1, H3 | open | |
| OL-034 | H5 per-model profiles with assumption-debt records | landscape §5.5 | P5, K4, I3 | open | |
| OL-035 | H6 verification as a runtime primitive | landscape §5.5 | K6 | open | |
| OL-036 | H7 each part adoptable by a hand-rolled harness without the kernel | landscape §5.5 | A3, P2, P3, P5, P11, K7, U1 | open | |
| OL-037 | H8 integration (closed loop on one data model) as a defensible position | landscape §5.5 | P1, P12, X5 | open | |
| OL-040 | Gap 1: default-on OS-enforced isolation for local runs | landscape §3.2 | P6, S1 | open | |
| OL-041 | Gap 2: mechanical 'requirement demonstrated' verification | landscape §3.2 | K6 | open | |
| OL-042 | Gap 3: blocking (not advisory) prompt-injection defense | landscape §3.2 | S5 | open | |
| OL-043 | Gap 4: compaction that provably preserves task-critical state | landscape §3.2 | K2 | open | |
| OL-044 | Gap 5: cross-harness comparability | landscape §3.2 | H1, H3, E2, E3 | open | |
| OL-045 | Gap 6: statistically sound, governed self-improvement | landscape §3.2 | P9, E2, I1, I2 | open | |
| OL-046 | Gap 7: one record of a run across durability, trace, eval and experiment | landscape §3.2 | R1, R2, X2, X3 | open | |
| OL-050 | Non-goals confirmed or revised (training, low-code builder, RAG index, SaaS, editor, reimplementing engines) | landscape §5.3 | P10, P12, X4 | open | |
| OL-051 | Own / adapt / integrate stance per layer tested and refreshed | landscape §5.4 | P12, X3 | open | |
| OL-052 | Principal risks addressed with mitigations (scope, incumbent velocity, LCD trap, standards churn, TS systems work, bandwidth, framework aversion) | landscape §5.6 | X5 | open | |
| OL-053 | Protocol support with version negotiation (MCP 2026-07-28, ACP v2, A2A, AG-UI 1.0, AGENTS.md, Agent Skills, OTel GenAI) | landscape §1 item 7, §2 | A2, K3, K5, H2, T1, U3, U4, X5 | open | |
| OL-054 | Runtime/harness seam is first-class in the architecture | landscape §3.1 | A3, P7, K1, R2, X1, X3 | open | |
| OL-055 | Prior-program lessons applied (live-first, adopt-not-rebuild, small first round, deterministic outer loops, delivery semantics, eval correctness, inert knobs, off-context handles, ACI typing, prompt inflation) | landscape §3.3–3.4 | A2, A4, K1, K2, K3, K4, R3, W2, E2, X4, L7 | open | |
