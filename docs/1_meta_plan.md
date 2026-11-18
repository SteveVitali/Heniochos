# Heniochos research & design meta-plan

Version 0.1 · 2026-10-20 · Draft for operator review.

> **If you are an agent session asked to execute this plan:** your operating contract is [planning/RESUME.md](planning/RESUME.md). This document is the program that produces the canonical spec. It is not the research and not the spec. Do not run `decompose-spec`, `orchestrate-build` or `implement-spec`, and do not write product code, during this program (throwaway spikes under §6.4 are the only exception).

---

## 0. How to read this

- **Inputs:** the paraphrased founding [brief](brief.md) and the [landscape and scope survey](0_landscape_and_scope.md) (v0.2). The brief is frozen; the survey is a starting map, not an authority. Every load-bearing claim it makes is re-verified by a unit before it can shape a requirement.
- **Terminal deliverable:** one canonical spec at `docs/2_canonical_spec.md`. It is full-vision and tiered (Q-19), and shaped so `decompose-spec` can partition it and `orchestrate-build` + `implement-spec` can land it one ticket per fresh context. The program ends with the hand-off `docs/decomposition-prompt.md` (O6).
- **The machinery:**
  - [research-ledger.md](research-ledger.md): status, §Q decisions, `CURRENT STATE`.
  - [planning/units.json](planning/units.json): 78 work contracts.
  - [OUTLINE_TRACE.md](OUTLINE_TRACE.md): obligations.
  - [planning/DECISIONS.md](planning/DECISIONS.md): operator rulings.
  - [research/CONVENTIONS.md](research/CONVENTIONS.md): note format.
  - [planning/registers/](planning/registers/README.md): sources, findings, dispatch, requirements, resources, observations.
  - [planning/tools/plan.mjs](planning/tools/plan.mjs): validator, renderer, brief generator, ready-set.
- **Reading order for a newcomer:** §1 → §4 → §7 → §9. The other sections are the operating manual.

---

## 1. Purpose and completion boundary

Turn the brief and the landscape survey into a canonical, decompose-ready systems and software design and implementation specification for Heniochos. Heniochos is an open-source, TypeScript-first agent platform built as a library of parts. It covers harness, observability, evaluation and experimentation, sandboxing, durable execution, multi-agent orchestration, and whatever else research shows a complete ecosystem needs.

The program runs in this order: research (waves 0–1), a positioning gate (G1), subsystem design (wave 3), cross-stream convergence and an architecture gate (G2), synthesis, independent review, readiness audit, operator ratification (G3), and hand-off.

**Completion** means a fresh implementation agent can determine:
- what to build and why it behaves that way;
- what evidence supports it;
- how its parts compose and how each part is adopted standalone;
- which tier and build round each requirement belongs to;
- how each requirement is verified, with a *live* path for every round-1 (C0) requirement.

It does **not** mean the market thesis, adoption or performance claims have been proved. Those remain explicit hypotheses with named experiments.

---

## 2. Authority, decisions and confidentiality

1. **Precedence:** current operator instructions → ⚑ decisions (Q-16 to Q-20) → this meta-plan → working hypotheses (Q-1 to Q-15) → accepted notes → the landscape survey → prior-program examples. Prior programs supply process lessons, not technology choices.
2. **Fixed directions (⚑).**
   - Q-16: the brief is paraphrased; no verbatim operator text is committed.
   - Q-17: research spikes are allowed, with total paid spend capped at about $150.
   - Q-18: parallel-wave dispatch.
   - Q-19: full-vision tiered spec with a live-verified round-1 core.
   - Q-20: SDK as a library of parts.
3. **Working hypotheses.** Q-1 to Q-15 (persona, framing, language, product/library balance, deployment, dependencies, HarnessHarness relationship, durability engine, storage, hosting priority, licence, domain breadth, visual builder, tenancy, name) are tested by named units and re-confirmed at G1/G2 and at ratification. Overturning one needs evidence and an operator ruling.
4. **Pending decisions.**
   - Q-21: G1 positioning (produced by P12).
   - Q-22: G2 architecture and evaluation scope (produced by X3).
   - Q-23: ratification (O5).
   - Q-24: spike credentials, an operator action recorded as `provided: yes/no` only.
5. **Confidentiality.** No committed artefact names, paths, quotes or cites the proprietary prior project referred to in the brief. Generic engineering lessons may be stated without attribution. `local-only-docs/` is gitignored and may be *read* for context. Because collaborators cannot see it, any load-bearing claim drawn from it is re-derived from public sources or first principles before it reaches the spec. O4 audits this mechanically (term search) and by reading.
6. **Asking the operator.** Workers never guess an operator ruling. A blocked unit becomes `blocked-on-operator` with a proposed §Q row. The coordinator asks focused questions (options, a recommendation, consequences, the evidence that makes the question timely), continues independent work, and records answers per §9.6. Answers given by choosing an option are recorded as the selected option text. Free-text answers are paraphrased (Q-16).

---

## 3. What is authoritative where

| Artifact | Authority |
|---|---|
| This meta-plan | Scope, method, gates, evidence standards, orchestration, readiness rules |
| [research-ledger.md](research-ledger.md) | The **only** execution-status record (`CURRENT STATE`, row status, §Q index, change log) |
| [planning/units.json](planning/units.json) | The **only** work-contract source: dependencies, required decisions, questions, deliverables, acceptance, outputs, spike budgets |
| [planning/WORK_UNITS.md](planning/WORK_UNITS.md) | Generated view of units.json (`plan.mjs render`); never edited by hand |
| [OUTLINE_TRACE.md](OUTLINE_TRACE.md) | Obligations → units → (later) spec anchors |
| [planning/DECISIONS.md](planning/DECISIONS.md) | Operator rulings with timestamps and interpretations |
| [research/CONVENTIONS.md](research/CONVENTIONS.md) | Note, finding, citation, spike and register-proposal formats |
| [planning/registers/](planning/registers/README.md) | Sources, findings, dispatch/REQ allocation, requirement lineage, resource spend, observation obligations, scope exclusions |
| [planning/RESUME.md](planning/RESUME.md) | Fresh-session coordinator and worker procedure |
| Accepted notes (`docs/research/`, `docs/design/`) | Evidence and proposals; frozen once accepted (amend by dated addendum) |

The research ledger is distinct from the future build ledger (`docs/build/`, created by `decompose-spec`) and from Heniochos's own *run ledger* (a product concept). Notes are evidence; they never become competing versions of the spec.

---

## 4. Program thesis and working theses

**Program thesis (to test, not assume).** Heniochos can occupy an unclaimed position: an open, TypeScript-first, library-of-parts ecosystem whose parts share **one data model end to end** (run → trace → dataset → experiment → promoted change). It enforces safety below the model by default, and it can host third-party harnesses as black-box participants under the same sandboxes, policies, ledger and evals.

The ten working theses T1–T10 live in the ledger's §0, each with the units that test it. They are:
- T1: one logical ledger;
- T2: enforced safety by default;
- T3: harness as an experimental factor;
- T4: hosted participants;
- T5: profiles and assumption debt;
- T6: verification as runtime;
- T7: library of parts;
- T8: integration as moat;
- T9: TS-first is viable for systems layers;
- T10: a small live core is feasible first.

Every thesis must end the program **supported, weakened or refuted**, with evidence. A refuted thesis changes the spec, not the evidence.

The strongest known counter-evidence is carried forward deliberately:
- production harness builders avoid frameworks (eleven-system study; relevant to T7 and Q-1);
- purpose-built trace stores and durable journals optimize different physical layouts (T1);
- incumbents ship monthly (T8);
- Codex chose Rust for its sandbox (T9).

---

## 5. Scope catalogue and tier hypotheses

Each row is a research-and-design target, not a decision. Tiers are hypotheses that X4 finalizes:
- **C0** is the live-verified round-1 core (real model + real sandbox + real ledger + one eval);
- **C1–C4** are extension tiers that depend only on C0 and on each other along a declared DAG.

| # | Target | Owning units | Tier hypothesis |
|---|---|---|---|
| 1 | Run ledger: envelope, identity, storage tiers, projections | R1, R2 | C0 |
| 2 | Effect/transaction model; basic crash recovery and resume | R3, R4 | C0 (fork/replay C1) |
| 3 | Model adapter, normalized events, cost/usage accounting | K4, T3 | C0 |
| 4 | Kernel loop + execution envelope (budgets, stop/retry, typed exits) | K1 | C0 |
| 5 | Tool registry, validation pipeline, built-in coding tools, MCP client | K3 | C0 (tool search/code-mode C1) |
| 6 | Context assembly + one compaction strategy | K2 | C0 (strategy family C1) |
| 7 | AGENTS.md + Agent Skills loading | K5 | C0 (memory hierarchy C1; learning memory C2) |
| 8 | Default-on local OS sandbox | S1 | C0 |
| 9 | Minimal capability checks + approvals | S3, S7 | C0 (full policy language C1) |
| 10 | Component contracts + standalone-adoption conformance test | K7 | C0 (declarative harness definitions C1) |
| 11 | SDK package architecture and conventions | U1 | C0 |
| 12 | Reference agent: headless CLI + basic interactive mode | U2 | C0 (full TUI C1) |
| 13 | One eval path: dataset + scorer + one benchmark task runner | E1, E3 | C0 |
| 14 | Toolchain/runtime, dependency policy, licence, docs per part | L1, L3, L4, U6 | C0 |
| 15 | Local-first topology | L5 | C0 (self-host server C1) |
| 15a | Test strategy: record/replay fixtures, per-part conformance suites, live smoke legs, CI | L7 | C0 |
| 16 | OTel GenAI export + local trace viewer | T1, T2 | C1 |
| 17 | Experiment engine + statistics | E2 | C1 |
| 18 | Reproducible bundles + eval integrity | E4 | C1 |
| 19 | Remote sandbox backends + workspace manifest | S2 | C1 |
| 20 | Credentials mediation + egress policy | S4 | C1 (C0 rule: no secrets in context) |
| 21 | Extension supply-chain trust | S6 | C1 |
| 22 | Subagents as processes | W1 | C1 |
| 23 | Workflows/graphs on the same ledger | W2 | C1 |
| 24 | Verification fabric (task contracts, validators) | K6 | C1 (C0: test-command validator) |
| 25 | Harness profiles | K4, I3 | C1 |
| 26 | Participant ABI + 1–2 adapters | H1 | C1 |
| 27 | ACP agent role, MCP server exposure | H2 | C1 |
| 28 | Server API, identity/auth (single-user + team) | U4, L6 | C1 |
| 29 | Python interop for benchmarks/optimizers | L2 | C1 |
| 30 | Local web app (runs, traces, experiments, approvals) | U3 | C1–C2 |
| 31 | Production-to-dataset loop | E5 | C2 |
| 32 | Governed promotion pipeline; assumption-debt manager | I1, I3 | C2 |
| 33 | Prompt-injection defense / IFC (blocking) | S5 | C2 (or earlier if feasible) |
| 34 | Participant governance + comparability annotations | H3 | C2 |
| 35 | Scheduling, triggers, long-running agents | R5 | C2 |
| 36 | Durable-engine adapters | R6 | C2 |
| 37 | Plugin/package/skill distribution | U5 | C2 |
| 38 | Fleets, tracker-as-control-plane | W3 | C3 |
| 39 | Multi-agent coordination + shared state | W4 | C3 |
| 40 | Optimizer plug-ins, learning loops | I2 | C3 |
| 41 | Visual builder, enterprise identity, cloud templates, model–harness co-evolution | (screen in P12/X4) | C4 / non-goal for spec 1 |

Gaps 1–7 and hypotheses H1–H8 from the survey are tracked as OL-030 to OL-046. Every one must be discharged by a spec section or explicitly de-scoped at ratification.

---

## 6. Research method and evidence standards

### 6.1 Source streams

Every consequential design decision triangulates at least two of these:
1. **Source-code audit** of inspectable projects, pinned (§6.3).
2. **Protocol and standard specifications** (MCP 2026-07-28, ACP v2, AG-UI 1.0, A2A, OTel GenAI, Agent Skills, Open Agent Spec), pinned by revision.
3. **Literature** (the doc-2 syllabus, the eleven-system study, 2026 preprints).
4. **Production write-ups** from vendors, mined for mechanisms and discounted for product assumptions.
5. **Live spikes** (§6.4): the stream HarnessHarness lacked. Measured evidence beats documented claims.

### 6.2 Evidence classes and claim status

Notes use the finding format in CONVENTIONS.md.
- **Claim status:** `VERIFIED | PARTIALLY VERIFIED | UNVERIFIED | CONTRADICTED | INACCESSIBLE`.
- **Evidence class:** `inspected-code | specification | official-docs | vendor-claim | paper | measured-spike | local-measurement | operator-statement | prior-program | derivation | secondary` (the last three classes are defined in CONVENTIONS §2, Q-28).

Two rules:
- *Mechanism* evidence (a failure mode exists; a design is implementable) may justify a design. *Performance* evidence from a single unreplicated source may not justify a C0 commitment; it is tagged `provisional`.
- Optimization or self-improvement claims are discounted unless budget-matched.

Every note records the strongest **counter-evidence** it found, with the same care as supporting evidence.

### 6.3 Code-audit protocol (detailed by A2)

- Pin every audited repository as `owner/repo@<sha>`, cloned outside this repo.
- Cite claims as `owner/repo@sha:path#Lx-Ly`.
- Use the vertical-slice method: loop, context/compaction, tools/ACI, permissions/sandbox, persistence/events, extension surface, observability/eval hooks, multi-agent, protocols.
- Time-box each slice. An unexamined slice is marked `n/a(reason)`, never silently skipped.
- Closed-source products (Claude Code, Docker `sbx`, Cursor) are `docs-only`. Third-party reports of their internals are admissible as `paper` evidence, with corroboration required when a C0 requirement or ADR rests on them (Q-27).
- Refresh the 2026-08 dossiers rather than re-auditing from scratch where they apply.

### 6.4 Spike protocol and budget (Q-17)

- **Throwaway.** Spikes live under `spikes/<unit>-<slug>/`. They are disposable: never imported by product code, never a dependency of the build, deletable without loss. Their results move into the owning note's `_artifacts/` as a measurement sheet: environment, versions, commands, raw numbers, cost, and limitations.
- **Paid legs** need Q-24 `provided: yes` and a coordinator budget check first. Every paid call batch is logged in `resource-log.csv`. Unknown cost is recorded as `not measured`, never zero.
- **Approvals.** Above the cap, or for any new account, paid plan or purchase, stop and ask the operator.
- **Secrets** never enter files. Use environment variables only; registers record `provided: yes/no`.

**Initial allocation** (A2 may rebalance within the cap; ≥ $40 stays in reserve):

| Unit | Spike | Allocation |
|---|---|---|
| K4 | model adapter across 3 providers | $10 |
| S2 | remote sandbox free-tier exercise | $15 |
| H1 | headless Claude Code + Codex participant runs | $25 |
| E3 | 1–3 Harbor tasks, hosted vs minimal TS agent | $40 |
| S1, L1, R2, T1 | local-only measurements | $0 |
| **Reserve** | | **$60** |

### 6.5 Landscape currency and standards pins

The landscape moves monthly.
- A2 pins standard revisions.
- X5 re-checks releases, revisions and acquisitions after wave 3.
- O1 performs a final delta check before synthesis.

A delta either has no impact, updates a named note via addendum, or opens a finding.

---

## 7. Streams, waves and gates

### 7.1 Streams

| Stream | Purpose | Units | REQ family |
|---|---|---|---|
| **A** Foundation | inputs and obligations, protocols, ontology seed, prior-program lessons | A1–A4 | `SCOPE`, `ARCH` |
| **P** Positioning | source-level audits of the closest projects; positioning synthesis; G1 | P1–P12 | `POS` |
| **K** Kernel | loop/envelope, context/compaction, tools/ACI, model plane, skills/memory, verification, composition model | K1–K7 | `KRN` |
| **R** Runtime | ledger prior art and design, effects, recovery/fork/replay, triggers, engine adapters | R1–R6 | `RUN` |
| **S** Security | local and remote sandboxes, authority, credentials/egress, injection/IFC, supply chain, approvals | S1–S7 | `SEC` |
| **W** Orchestration | subagents, workflows/graphs, fleets, coordination | W1–W4 | `ORC` |
| **H** Hosting | participant ABI and adapters, being hosted (ACP/MCP), participant governance | H1–H3 | `HST` |
| **T** Observability | OTel mapping/export, trace viewer, accounting/budgets | T1–T3 | `OBS` |
| **E** Evals | primitives, experiment engine and statistics, benchmark interop, bundles/integrity, production→dataset | E1–E5 | `EVAL` |
| **I** Improvement | promotion pipeline, optimizers/learning loops, profiles/assumption debt | I1–I3 | `IMP` |
| **U** Surfaces/DX | SDK packages, reference agent, web app, server API, distribution, docs | U1–U6 | `DX` |
| **L** Platform/program | runtime/toolchain, Python interop, dependency policy, licence/governance/naming, topologies, identity, test strategy | L1–L7 | `PLAT` |
| **X** Convergence | ontology convergence, scenario walks, architecture + G2, tier ladder + live core, risks + landscape delta | X1–X5 | `ARCH` |
| **O** Synthesis | synthesize, reviews, revise, readiness, ratify, hand-off | O1–O6 | — |

### 7.2 Waves

`units.json` dependencies take precedence over this table. `plan.mjs levels` shows the exact partial order (19 levels), and `plan.mjs ready` shows what can be dispatched now.

| Wave | Units | Exit criterion |
|---|---|---|
| 0 | A1–A4 | Inputs hashed; OL ids atomized; audit/spike protocols, repo pins and budget allocation in force; ontology seed and lessons register accepted |
| 1 | P1–P11, R1, S1, E1, L1 | Every audit accepted with pinned citations and spot-checks; substrate surveys and local spikes measured |
| 2 | P12 → **G1** (Q-21) | Positioning readout answered; Q-1/2/4/10/12/13 hypotheses confirmed or revised |
| 3 | K1–K7, R2–R6, S2–S7, W1–W4, H1–H3, T1–T3, E2–E5, I1–I3, U1–U6, L2–L7 | Subsystem contracts accepted, in dependency order. Units not gated by Q-21 (K4, R5, S2, E3) may start right after their wave-1 prerequisites |
| 4 | X1 → X2 → X3 → **G2** (Q-22) → X4, X5 | Converged architecture; scenario gaps closed or routed; tier ladder and live-core plan accepted |
| 5 | O1 → O2 → O3 → O4 → O5 (**G3**, Q-23) → O6 | Canonical spec ratified; decomposition hand-off written and verified |

### 7.3 Gates

- **G1, positioning (Q-21).** P12 presents a verified overlap matrix, the refreshed own/adapt/integrate stance and bounded recommendations on Q-1, Q-2, Q-4, Q-10, Q-12 and Q-13. K1, K7, H1, U1, U2 and O1 wait on the answer.
- **G2, architecture (Q-22).** X3 presents the converged architecture and the judgments that need the operator (language/native helpers, durability engine, storage tiers, tier boundaries). X4, X5 and O1 wait on the answer.
- **G3, ratification (Q-23).** O5 presents the reviewed packet, the remaining Q rows (including final confirmation of Q-1 to Q-15) and deferred findings. O6 waits on the answer.
- **Credentials (Q-24)** gate only paid spike legs. If credentials are absent, the unit closes with the leg recorded as an observation obligation.

A gate is a pause, not a block. Independent ready work continues while a gate waits.

---

## 8. Required design depth

Every design unit specifies, for each part it owns:
- responsibility and boundary;
- alternatives considered (with sources);
- typed interfaces as TypeScript-flavoured pseudo-signatures (not code), including a **standalone-adoption story** (Q-20);
- data model and ledger events;
- state transitions;
- producers and consumers;
- failure and recovery behaviour;
- security/authority obligations;
- resource expectations;
- acceptance criteria with an acceptance layer (`engineered → fixture-verified → live-executed → public`);
- a tier hypothesis and build-round placement;
- the theses it bears on.

Cross-system scenarios are walked in X2 (S-a … S-l in units.json): crash with irreversible effects, fork/replay with nondeterminism, a hosted Claude Code run under policy, a compaction experiment with matched budgets, injection-driven exfiltration, budget exhaustion in fan-out, schema migration with live runs, offline-then-sync, OTel export with redaction, test tampering during evals, optimizer overfit caught by holdout, and a Harbor task across harness variants. A scenario that cannot reach a terminal state through specified contracts yields a routed finding.

**Language and dependency choices** are made on evidence (L1, L3, X3) and recorded as ADR candidates with current pins and refresh conditions. Small disposable spikes and executable interface sketches are design evidence. They do not start the production build.

---

## 9. Execution and accounting (parallel waves, Q-18)

### 9.1 Roles

- **Coordinator:** a single session that owns the ledger, the registers, units.json, OUTLINE_TRACE, DECISIONS and REQ allocation.
- **Workers:** fresh contexts that each execute exactly one unit under `synthesize-spec mode=run`. A worker may fan out read-only subagents inside its unit as it sees fit (Q-18 addendum). It writes only its note, its `_artifacts/` sibling, its WIP path and, for a spike unit, its own spike tree, and it returns proposed register entries in the note.

### 9.2 Coordinator loop (per wave or sub-wave)

1. **Orient.** Run `node docs/planning/tools/plan.mjs check` and `check-build-memory.sh . --planning docs/research-ledger.md`. Fix any finding before advancing.
2. **Select** the dispatch set from `plan.mjs ready`. At most 2 workers are live at a time (Q-18 addendum, 2026-10-20, set after a host out-of-memory crash), and acceptance spot-checks run in a freed slot.
3. **Allocate and dispatch.** For each unit: append a `dispatch.csv` row (agent id, start, WIP path, REQ family and a 100-id range). Persist `plan.mjs brief <ID> > docs/planning/briefs/<ID>.md`. Then, in one coordinator write: set the dispatched rows to `in-progress`, set `projectStatus: IN_PROGRESS` and point `nextUnit` at the lowest-id ready unit, stamp `updatedAt` with `date -u`, and append one change-log line.
4. **Launch** the workers in parallel with their persisted briefs, not the full unit catalogue or all predecessor notes.
5. **Accept** each returned note, one at a time:
   - check the contract (questions answered, deliverables present, acceptance met);
   - run an **independent spot-check** by a separate fresh context for consequential claims: at least 3 claims or 20 %, whichever is larger, prioritizing claims that feed C0 requirements or ADR candidates;
   - check the REQ ids are within the allocation;
   - merge the proposed register entries;
   - route open questions to §Q or findings;
   - flip the row to `done` with the note path, set `lastCompleted` to this unit, and append a change-log line naming it, stamped with `date -u` at that moment;
   - re-run both checks.

   A failed spot-check reopens the claim through a repair unit (append-only: a new unit id such as `P4r1`).
6. **Gates.** When a gate unit is accepted, present its readout to the operator interactively and record the answer (§9.6). Keep dispatching independent work in the meantime.

### 9.3 Requirement IDs

Families are per stream (§7.1); the pattern is `REQ-<FAMILY>-<n>` (`req_id_pattern: REQ-[A-Z]+-[0-9]+`). IDs are append-only and never reused. Notes emit *proposed* requirements inside their allocated range. Synthesis adopts, revises, merges (keeping the IDs as aliases), defers or rejects each one with a disposition in `requirement-map.csv`.

### 9.4 Interruptions and recovery

- WIP survives under `docs/planning/work/<ID>/` (gitignored).
- On resume, inspect any already-written note and either accept it or dispatch a recovery of the *same* unit.
- Never mark a row done to advance the pointer.
- Never run two live workers on one unit.

### 9.5 Scope exclusions

A unit may be dropped only by a recorded operator ruling in its Q section, with an adjacent bare line `scope-exclusion: <ID>`, a `scope-exclusions.csv` row, and an explicit reroute of every dependent edge. A dropped row never satisfies a prerequisite. O1–O6 cannot be excluded. No exclusion is authorized now.

### 9.6 Recording decisions

Answers go to DECISIONS.md:
- the question as presented;
- the selected option text (or a paraphrase of a free-text answer, per Q-16);
- the receipt time;
- the interpretation;
- the consequences;
- then the §Q decision cell.

Hedged wording is restated as a concrete yes/no question before it is recorded as a decision. Agent-drafted answers stay `agent-drafted, pending confirmation` until the operator confirms them.

### 9.7 Resource accounting

`resource-log.csv` records every paid batch (unit, category, amount, actual/estimate, source, time). The coordinator checks cumulative spend against the $150 cap before approving any paid leg, and reports spend at each gate.

---

## 10. Traceability and review

Lineage runs `OL obligation → unit → finding → decision (Q/ADR) → REQ → spec anchor → (later) ticket → verification`.
- A1 completes the obligation atomization.
- O1 fills the spec anchors.
- O4 proves the spec is a superset of the brief: every OL is discharged or explicitly de-scoped by an operator ruling.

**Reviews (O2)** run in fresh contexts with the brief, the notes, the ledger and the draft, never the authoring history. The lenses are:
- architecture coherence;
- security and authority;
- DX/API and library-of-parts adoptability;
- evaluation science and statistics;
- MVP realism (can round 1 land in one decompose round?);
- competitive positioning;
- confidentiality.

Each finding is dispositioned `accept | adapt | rebut | defer` in spec Appendix E and in `findings.csv`.

---

## 11. Readiness gate (O4) and hand-off (O6)

O4 passes only when all of the following hold:

1. Every OL obligation is discharged or de-scoped by an operator ruling. Every non-O unit has an accepted note or a validated exclusion.
2. Every adopted requirement has a stable ID, a contract location, an acceptance hook, an owning part and an acceptance layer. Compound requirements keep all their legs.
3. **Every C0 requirement has a live verification path**, and build round 1 (real model + real sandbox + real ledger + one eval) is specified, small, and budgeted (Q-19).
4. **Every part has a standalone contract and adoption example**, and the package graph is acyclic (Q-20).
5. The tier/build-round DAG is acyclic. Each extension depends only on C0 or on earlier tiers through declared contracts.
6. Protocol and standard versions are pinned with negotiation and fallback rules. Dependency and licence policy is concrete enough to become CI checks.
7. Each working thesis T1–T10 is marked supported, weakened or refuted with evidence. Each Q-1 to Q-15 hypothesis is ready for final confirmation.
8. No load-bearing contradiction or unresolved `accept`/`adapt` finding remains. Evidence locators resolve.
9. **Confidentiality:** `grep -rinf local-only-docs/confidentiality-terms.txt` over every tracked file prints nothing (the term list is gitignored), and no load-bearing claim rests solely on `local-only-docs/`.
10. Engineering, fixture, live and public evidence are distinguished. No adoption or performance claim is presented as established.
11. **Blind coverage check (Q-28).** A fresh context builds a coverage matrix from the brief, OUTLINE_TRACE and units.json alone, without reading the notes. It is reconciled against the notes' Question coverage tables and their What I did not examine dispositions. Every mismatch is dispositioned.

O5 presents the packet for ratification (Q-23). Answers that open new work start a new round before canonical status.

O6 writes `docs/decomposition-prompt.md`, which records:
- the exact `decompose-spec` invocation, reconciled against current skill defaults;
- the pinned spec identity;
- `req_id_pattern`;
- the ⚑ constraints and cross-cutting invariants: library of parts, enforced safety, one ledger identity, live-first acceptance, confidentiality;
- the tier and round structure and the acceptance layers;
- the recommended full reconciliation tail.

The ledger is frozen only after O6 is accepted.

---

## 12. Compatibility and known limits

- The packet follows the current local `synthesize-spec` and `build-memory` research contracts.
  - The stock `--planning` validator checks ledger freshness only.
  - `plan.mjs check` adds structural, dependency, decision, trace and REQ-range checks.
  - Neither proves evidence quality or the meaning of an operator ruling; acceptance review does that.
- `drive-build.sh --skill synthesize-spec` understands `nextUnit` but not parallel waves, gates or this packet's dependency graph. Coordinator-led dispatch (RESUME.md) is the baseline. An unattended driver is not validated and is not used.
- **Stock-skill adaptations** (explicit, as in Enargeia):
  - parallel row workers with a single coordinator closing state (Q-18);
  - a six-step O-sequence (O1–O6) in place of the combined ratify/hand-off step;
  - repair units with suffixed ids;
  - OL-022 is discharged by process rather than by a spec section.
- Do not modify shared skills during this program.
- `local-only-docs/` is not versioned. Its inputs are identified by SHA-256 in the A1 inventory.

---

## 13. Process evidence (prior programs inspected)

These inform the method, not technology choices:

- **MetaHarness doc 3 and the HarnessHarness ledger** (`local-only-docs/HarnessHarness/docs/3_MetaHarness_Meta_Plan_and_Research_Ledger.md`, `research/LEDGER.md`): track/workstream ledger, ADR synthesis contract, core/extension tiers, decompose-readiness gate. Also the cautionary outcome: a fixture-verified ceiling.
- **Enargeia** (`/Users/stevenvitali/Enargeia/docs/1_meta_plan.md`, `planning/`): units.json contracts, generated views, briefs, registers, independent spot-checks, scope-exclusion mechanics, the O1–O6 sequence.
- **Rhēma** (`/Users/stevenvitali/Rhēma/docs/`): founding prompt → ledger → spec → decomposition prompt; live-verification discipline in the build.
- **Episteme and Eleutheria:** must-answer questions, durable intermediates, gap audits against synthesis loss.
- **Skills:** `~/agent-skills/skills/synthesize-spec`, `build-memory/layout.md`, `decompose-spec`, `orchestrate-build`.
