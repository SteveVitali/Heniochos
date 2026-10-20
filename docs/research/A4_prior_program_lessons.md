# A4 — Recover lessons from prior programs

**Stream:** A · **Kind:** research
**Researched:** 2026-10-20
**Author:** A4 worker (dispatch agent 03a7fe95; fresh-context subagent under `synthesize-spec mode=run`)
**Ledger rows covered:** A4
**Allocated REQ range:** REQ-SCOPE-300 … REQ-SCOPE-399
**Pins:**
- HarnessHarness: local clone `local-only-docs/HarnessHarness` @ `7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec` (2026-10-20, Round 4 planning). File SHA-256s are in `A4_artifacts/pins.md`.
- Coding-agent-harness study: local clone `local-only-docs/coding-agent-harness-study` @ `098da71c8dbdcaf43de2b9cf5724307573ec31d5` (snapshot 2026-08-04, last commit 2026-09-09).
- Prior programs, local checkouts at HEAD: Rhēma `59cd35b4f7ee02b0301ed68ec769984ba873d40e`, Enargeia `b72dd30e578c9eb609f763a4965849dbce4998d5`, Episteme `a3d05b027bd70f031abd86ad30d9a7e53eabfc32`, Eleutheria `c965d6fbfd5879a6aa57ac6cf0be5c964ffd26ff`.
- Upstream release pages, fetched 2026-10-20: anomalyco/opencode v1.19.3 and OpenCode 2.0 announcement; earendil-works/pi README; SWE-agent/mini-swe-agent v2.4.6; aaif-goose/goose v1.55.0; OpenHands/software-agent-sdk v1.56.0; cline/cline (SDK v0.0.95, CLI v3.0.73, extension v4.1.25); modelcontextprotocol/typescript-sdk 2.3.1.
- Public references: listed in `## Proposed register entries` (SRC-A4-033 … SRC-A4-045). Local-only inputs are SRC-A4-001 … SRC-A4-032 and SRC-A4-046.

**Confidence overall:** medium-high. The HarnessHarness and process-program findings rest on direct reads of committed records. The study-staleness findings rest on release notes and READMEs, not code, so behavioural claims about the current releases are marked PARTIALLY VERIFIED or UNVERIFIED and routed to P11 and the owning audits. Every generic production-harness lesson is backed here by a public source or a first-principles derivation. None is attributed.

---

## 0. Scope and how to read this note

The note answers the five A4 questions in order:
- §1: HarnessHarness, what it built, what worked, and why it stayed at fixture-verified.
- §2: which HarnessHarness concepts to port, and which to avoid. This is the Q-7 test.
- §3: the stale-claim list for the 2026-08 study.
- §4: process lessons from Rhēma, Enargeia, Episteme and Eleutheria.
- §5: generic production-harness lessons, restated as design requirements with public re-derivations.

The three deliverables are §6 (lessons register), §2.1 (concept-port candidates) and §3.1 (stale-claim list). Machine-readable copies, generated from the tables in this note, are in `docs/research/A4_artifacts/`:
- `lessons-register.csv`
- `concept-port-candidates.csv`
- `avoid-or-defer.csv`
- `stale-claims-2026-08-study.csv`
- `pins.md` (repository HEADs, file SHA-256s, measurement commands)

Following CONVENTIONS rule 2, this note does not restate the landscape survey. It records where the evidence **confirms, corrects or extends** landscape §3.3–3.4 and the meta-plan.

---

## 1. HarnessHarness: what was specified and built, what worked, and why it stopped at fixture-verified

### F1 — HarnessHarness produced a very large spec and build, and its highest verified layer is still fixture-verified

**Claim:** HarnessHarness specified 65 scope items in a ~9.8k-line canonical spec backed by 216 ratified ADRs and 469 tracked open questions. It built a 51-crate Rust workspace of about 622k lines that passes about 3.5k tests. After three build rounds, nothing has been claimed above `fixture-verified`.
**Status:** VERIFIED
**Evidence class:** prior-program (plus inspected-code for the line count)
**Evidence:**
- `local-only-docs/HarnessHarness/spec/READINESS_REPORT.md#L3-L15`: 9,834 lines; 469 OQ rows; PASS on seven criteria.
- Same file `#L19`: 65 R-rows, 24 of them C0. `#L97`: 741 DAG edges. `#L109`: 216/216 ADRs ratified.
- `README.md#L38`: 3,505 tests at the last full-suite run.
- `README.md#L97-L131`: "The highest verified layer is fixture-verified". Round 1 closed 2026-10-02 (GATE-ACCEPT), Round 2 2026-10-10 (GATE-G4), Round 3 2026-10-16 (GATE-G5).
- `docs/build/OPERATIONAL_READINESS.md#L41-L58`: every capability row reads `fixture-verified` or `engineered`. `#L101-L115` enumerates what is not claimed.
- `AGENTS.md#L17-L58`: kernel spine, the `hh-embed/1` boundary with three bindings, the hash-chained ledger, the Π monitor, the records-in/records-out lab tier, the hosting ABI, and `hh-xcheck` cross-implementation replay.
- Line count: `wc -l` over `crates/**/*.rs` at `7dbf63c` gives 622,389.
**Retrieved:** 2026-10-20T19:53:36Z
**Counter-evidence:** Round 4 was re-chartered on 2026-10-20 as a "launch round" with a live track. It plans `live-executed` evidence on every live leg (`docs/tickets/00_MANIFEST.md#L776-L800`). It is planning only (`docs/build/LEDGER.md`: `nextTicket: R4.0`), so the ceiling still stands, but the program itself has concluded it must go live.
**Implication for the spec:** Spec mass and test count are not evidence of a working system. Heniochos must measure readiness by acceptance layer, as Q-19 and O4 item 3 already require, not by coverage counts.
**Outline delta:** CONFIRMS landscape §3.4 ("ceiling: fixture-verified after three rounds") — EXTENDS it with the Round-4 live re-charter.

### F2 — The hermetic zero-dependency contract was the proximate cause of the fixture ceiling

**Claim:** HarnessHarness's pure-std, no-external-crates rule left the workspace without TLS or crypto primitives. Live provider transports therefore could not be built without either fabricating a claim or breaking the rule, and the operator's first relaxation came late and narrow (one `ring` surface).
**Status:** VERIFIED
**Evidence class:** prior-program
**Evidence:**
- `docs/tickets/00_MANIFEST.md#L647-L660` (Round 3): two backlog rows "are blocked on primitives the pure-std workspace does not carry and the hermetic-deps contract forbids importing. Scheduling implementation would either fabricate a claim or require a forbidden dep."
- `docs/build/BACKLOG.md#L106`: BL-31 "Live provider transports + TLS-terminating production transport" is still owed.
- `OPERATIONAL_READINESS.md#L45`: model plane "live provider transports owed → BL-31". `#L74-L77`: live transport is step 3 of the critical path.
- `AGENTS.md#L97-L103`: the hermetic rule, with `ring` as the only exception.
- `OPERATIONAL_READINESS.md#L31-L37`: `ring` admitted to one crate only, under an operator ruling dated 2026-10-14 (Round 3).
- `00_MANIFEST.md#L778-L781`: the Round-4 rulings adopt "rustls over ring · Anthropic + OpenAI + local Ollama · $100 cap".
**Retrieved:** 2026-10-20T20:03:52Z
**Counter-evidence:** Other blockers were human provisioning, not dependencies: the E3 surface binding, a real tracker and the foreign-verification environment (`README.md#L103-L111`, HUMAN-H1–H3). The dependency rule was the first blocker, not the only one.
**Implication for the spec:** Commodity layers (TLS/HTTP, crypto, schema validation, provider SDKs) must come from curated mature dependencies. A zero-dependency posture must never be a product constraint (REQ-SCOPE-302). This supports Q-6.
**Outline delta:** CONFIRMS landscape §3.4 item (a) and Q-6.

### F3 — The research program forbade spikes, so measurement-dependent decisions were made without measurement

**Claim:** HarnessHarness ratified its language/ecosystem decision with weighted scoring. Spike-dependent criteria were marked `unmeasured-by-spike` because a binding addendum forbade spike code before the readiness gate. The program's research method had no live-evidence stream.
**Status:** VERIFIED
**Evidence class:** prior-program
**Evidence:**
- `research/decisions/ADR-0050.md#L35`: "The binding addendum of the ratification brief (2026-09-10) forbids spike code before the Decompose-Readiness Gate … spike-dependent scores are marked `unmeasured-by-spike`".
- `docs/3_MetaHarness_Meta_Plan_and_Research_Ledger.md#L203-L208`: four source streams, none of them live measurement. `#L495`: "you write **no** framework implementation code".
**Retrieved:** 2026-10-20T19:53:36Z
**Counter-evidence:** HarnessHarness ran Stage-0 spikes once the build started (`spikes/`, `README.md#L20`). Measurement was deferred, not absent.
**Implication for the spec:** Heniochos keeps the Q-17 spike stream (meta-plan §6.1 item 5). Any decision whose criteria depend on performance or feasibility must cite a measurement sheet or stay `provisional`.
**Outline delta:** CONFIRMS meta-plan §6.1 item 5 ("the stream HarnessHarness lacked").

### F4 — Core (C0) was too large to go live in one round

**Claim:** The HarnessHarness C0 was 24 items plus 38 C0 slices inside other tiers, wired by a 741-edge DAG. Three rounds went to closing breadth across 66 requirements, ending at 55/66 engineering-closed, and none of that breadth was live.
**Status:** VERIFIED
**Evidence class:** prior-program
**Evidence:**
- `spec/READINESS_REPORT.md#L19`, `#L97`.
- `spec/CANONICAL_SPEC.md#L1110-L1118` (§4.3): C0 lists the ontology, HIR, ledger, effects, environment, gateway, context, strategy, envelope, capabilities, monitor, credentials, containment, audit, evals, telemetry and extensibility, plus about 20 slices.
- `README.md#L126-L127`: "55/66 engineering-closed and 53/66 requirement-satisfied".
**Retrieved:** 2026-10-20T19:53:36Z
**Counter-evidence:** The ladder itself (C0 contract, then richer variants) was sound and is reused by Heniochos (meta-plan §5).
**Implication for the spec:** C0 must be sized for one decompose round with a live path. Research-grade C3/C4 mechanisms are specified at contract level only (REQ-SCOPE-315).
**Outline delta:** CONFIRMS landscape §3.4 ("C0 was too large").

### F5 — Three independent prior programs show the same failure: machinery is built and unit-tested but never wired, mounted or deployed

**Claim:** Per-ticket fixture acceptance passed in HarnessHarness, Episteme and Rhēma while the composed system did not exercise the built parts:
- HarnessHarness: the egress mediator had no production call site, and the context builder was a pass-through at the boundary.
- Episteme: 26 of 38 route groups were built but unmounted, 114 PRs were unmerged, and production ran an early base.
- Rhēma: a built client bundle was never routed, and five other defects had no failing test.
**Status:** VERIFIED
**Evidence class:** prior-program
**Evidence:**
- HarnessHarness `docs/build/CAPSTONE_GAP_ANALYSIS.md#L59-L60`: "machinery landed and unit-tested, producer/call-site composition unwired". `#L68-L88`: S1, "`grep -rn 'EgressMediator' crates/` finds no production call site". `#L89-L108`: S2, the context builder pass-through. `#L190-L200`: S8, "Composed paths never run green end-to-end".
- Episteme `docs/build/planning/2026-09-30_planning-ledger.md#L294-L330` (§1): "12 of 38 `*Routes` groups mounted … **Mounted ≠ working**"; 1,491 IDs with 621 MET (43%); 114 PRs open; `origin/main` merged through #24.
- Episteme `AGENTS.md`: "Presence or passing fixtures does not imply mounted routes, empirical gate passage or production readiness".
- Rhēma `docs/adr/ADR-016-browser-journey-acceptance.md` (Context): rounds 1–2 asserted HTTP 200s and DOM markers, and "None of the following had a test that could fail: a built client bundle (`page.js`) was never routed …".
**Retrieved:** 2026-10-20T20:00:48Z
**Counter-evidence:** In each program the gap was eventually found by a fresh-context capstone or a live walk, so the failure was detected, if late. HarnessHarness's capstone opened zero new deferral rows because every gap was already ledgered (`CAPSTONE_GAP_ANALYSIS.md#L217-L218`).
**Implication for the spec:**
- Every C0 part must be exercised through the composed reference path in a live smoke leg (REQ-SCOPE-300).
- CI must detect a registered part with no production call site, the analogue of Rhēma's "built bundle without a served route fails CI" (REQ-SCOPE-301).
- User surfaces are accepted by walking them (REQ-SCOPE-321).
**Outline delta:** EXTENDS OL-055 (live-first) with a new, cross-program lesson: *built ≠ wired ≠ deployed*.

### F6 — Spec mass created a coherence tax: the blocker/major review findings were internal-consistency defects, not design flaws

**Claim:** The 73 blocker/major review findings were overwhelmingly internal-consistency defects across the 9.8k-line spec:
- 30 contradiction/editorial findings: conflicting spellings of closed sums and identifiers, and wrong cross-references.
- 34 completeness/DAG findings: stage placements, missing slice nodes, stale gap markers.
- 9 traceability/LCD findings.
A further 66 minor residuals were deferred to post-decomposition hygiene.
**Status:** VERIFIED (counts taken from the lens prefixes of the findings table)
**Evidence class:** prior-program
**Evidence:** `spec/READINESS_REPORT.md#L5`, `#L117`; table at `#L121-L180`. Examples:
- `ModelRole` six-value sum, `benefit_kind`, a third `ErrorClass`, permission `decision` sum, `ApprovalOption` spellings, `artefact_id` vs `artifact_id`.
**Retrieved:** 2026-10-20T19:53:36Z
**Counter-evidence:** The independent coherence review worked: it found and fixed every one.
**Implication for the spec:** Keep one glossary with generated vocabulary checks (A3/X1). Keep the spec as small as decomposition allows. Lint closed sums for a single spelling (part of REQ-SCOPE-312).
**Outline delta:** EXTENDS OL-016 (rigor) — rigor without size discipline costs review capacity.

### F7 — What worked: honesty discipline, one schema source, one boundary with several bindings, and a contract precise enough for an independent re-implementation

**Claim:** HarnessHarness's durable successes are:
- typed refusal, never silent degradation, and an explicit verified-layer ceiling;
- a deferral ledger whose coverage was independently confirmed;
- one schema source with drift as a build failure;
- one boundary served by in-process, stdio JSON-RPC and HTTP bindings;
- a cross-implementation replay corpus that a second implementation, in another language, replayed byte-for-byte (49/49 arms).
**Status:** VERIFIED
**Evidence class:** prior-program
**Evidence:**
- `AGENTS.md#L17-L28` (schema source, bindings), `#L104-L116` (CC1, honest refusal, durable-before-visible, tiers as features), `#L141` (ceiling rule).
- `OPERATIONAL_READINESS.md#L54`: `hh-xcheck verify` 49/49 across six arms, recorded as `foreign-run-verified` and kept distinct from in-tree evidence.
- `CAPSTONE_GAP_ANALYSIS.md#L217-L218`: "New deferral rows opened by CAP.1: 0".
**Retrieved:** 2026-10-20T19:53:36Z
**Counter-evidence:** None of these was exercised against live services, so their behaviour under real latency, faults or provider drift is unknown.
**Implication for the spec:** These are the strongest port candidates (§2.1, P-01, P-02, P-06, P-10, P-12).
**Outline delta:** CONFIRMS landscape §3.4 "what carried over well".

---

## 2. Which HarnessHarness concepts to port, and which to avoid (Q-7 test)

### F8 — Q-7 is supported: no code port, selective concept port

**Claim:** Porting HarnessHarness code to Heniochos is infeasible and undesirable. About ten HarnessHarness concepts are worth porting, each re-derivable from public sources or first principles. About nine HarnessHarness choices are over-engineering that Heniochos should avoid or defer.
- Infeasible: the code is hermetic Rust; Heniochos is TS-first (Q-3) with curated dependencies (Q-6).
- Undesirable: the code encodes the over-large C0 (F4) and the hermetic posture (F2).
**Status:** VERIFIED (as a recommendation; operator confirmation at O5)
**Evidence class:** prior-program, plus public sources per candidate
**Evidence:** §2.1 and §2.2 tables, each citing its HarnessHarness path and a public re-derivation.
**Retrieved:** 2026-10-20T20:03:52Z
**Counter-evidence:** HarnessHarness's Round 4 chose TypeScript for its own surface layer ("H1 TypeScript", `00_MANIFEST.md#L778-L779`). A future HarnessHarness TS surface could in principle become reusable code. It does not exist yet, and its contracts follow the HarnessHarness schema, not a Heniochos one.
**Implication for the spec:** Record Q-7 as *supported, with the named port list* at O5. Each port is re-derived from public sources inside its owning unit, never copied.
**Outline delta:** CONFIRMS Q-7 working hypothesis (OL-025). CORRECTS landscape §3.4's open question by naming the port and avoid lists.

### 2.1 Concept-port candidates (deliverable)

Paths are relative to `local-only-docs/HarnessHarness/` at `7dbf63c`. "Re-derivation" names the public source or first-principles argument that lets a collaborator who cannot see `local-only-docs/` re-establish the concept.

| ID | Concept | HarnessHarness local path | Verdict | Rationale | Public / first-principles re-derivation | Owner |
|---|---|---|---|---|---|---|
| P-01 | One canonical schema source per contract; generated artefacts and clients; drift is a CI failure; one spelling per closed sum | `AGENTS.md#L17-L22`; `crates/hh-embed-schema/src/`; `scripts/check-drift.sh`; `schema/hh-embed-1.schema.json` | **Port** | Prevents divergent spellings (F6) and makes every binding and SDK client agree | MCP itself: "The schema is defined in TypeScript first, but made available as JSON Schema as well" (SRC-A4-043). First principles: two hand-maintained spellings of one contract diverge unless a generator owns both | U1, L7 |
| P-02 | One engine boundary, several bindings (in-process, stdio JSON-RPC, local HTTP) sharing one operation set and one conformance suite; surfaces are clients with no engine semantics | `AGENTS.md#L23-L28`; `spec/CANONICAL_SPEC.md#L1072-L1090` (§4.2) | **Port (adapt)** | Library-of-parts (Q-20) needs the in-process binding; the reference agent, web app and hosted use need the wire bindings | OpenCode 2.0: one background service that the TUI, web and desktop all talk to, plus `@opencode/sdk` = "the exact same code that powers our CLI" (SRC-A4-017). Landscape §3.1 engine/UI-seam convergence | K7, U1, U4, H2 |
| P-03 | Run ledger as the sole authoritative append-only record; projections as pure, rebuildable folds stamped with a `(run, seq)` watermark; single fenced writer with a monotonically increasing lease generation as fencing token; durable-before-visible; declared persistence policy that excludes secrets, streaming deltas and large payloads; durability means event reconstruction, never deterministic re-execution of model calls | `spec/CANONICAL_SPEC.md#L1290-L1330` (§05a.1); `AGENTS.md#L113-L114` | **Port (concept; R1/R2 re-derive the schema)** | The core of T1; keeps fork, replay, trace and eval on one identity | Event sourcing: complete rebuild, temporal query, snapshots as caches (Fowler, SRC-A4-045). Fencing tokens: storage rejects writes carrying a stale token (Kleppmann, SRC-A4-040) | R1, R2, R4 |
| P-04 | Effect lifecycle: write-ahead commit record gating dispatch; explicit `unknown` outcome resolved by probe; retries share one effect identity; ledger-derived idempotency key; per-risk-class delivery semantics; compensation as an audited best-effort saga with an `abandoned` terminal | `spec/CANONICAL_SPEC.md#L1423-L1432` (§05a.2) | **Port** | Where long-running agents break (§5, L-08) | Idempotency keys let a retry return the first result instead of repeating the effect (Stripe, SRC-A4-041). Fencing (SRC-A4-040). First principles: at-least-once execution plus non-idempotent effects yields duplicates | R3 |
| P-05 | One deterministic decision point for every proposed effect: no model call on the decision path; decision recorded before commit; `unknown` risk ⇒ treated as irreversible; children receive authority only by delegation | `spec/CANONICAL_SPEC.md#L4898-L4906` (§05g.1); `crates/hh-monitor/` | **Port (minimal C0 capability check; policy language and IFC deferred)** | T2 (enforced safety). The study found in-process prompts and LLM judges can be argued with | Reference-monitor concept, NEAT: non-bypassable, evaluable, always invoked, tamper-proof (Anderson 1972, via SRC-A4-044). Study §3: midpoint permission prompts provide "mostly the *feeling* of safety" (SRC-A4-015 L51) | S3, S7 |
| P-06 | Typed refusal: a missing capability answers `Unsupported` / `n/a{reason}`, never a fabricated result or silent zero; metrics inapplicable to a participant class are `n/a`, never 0 | `AGENTS.md#L110-L112`; `spec/CANONICAL_SPEC.md#L80-L98` (§1.3) | **Port** | Eval correctness and honest hosting (L-09, L-14) | First principles: zero is a measurement, so imputing zero for absence biases every mean downward. Rhēma ADR-015 (prior-program): a run with no research tools delivered as `completed` (F14) | K7, E1, E2, H3 |
| P-07 | Two participant classes, declared and never inferred; a thin observational hosting ABI (start/resume/cancel, stream events, supply context/tools/skills, request permission, account cost); capabilities reconciled with probes into `{declared, probed, unknown}` with `unknown` never coerced; a mediation stamp on every hosted event, so metrics claim only mediated properties | `spec/CANONICAL_SPEC.md#L80-L98` (§1.3), `#L7647-L7660` (§06.6); `crates/hh-hosting/` | **Port** | T4/H4: hosting black boxes without the lowest-common-denominator trap | First principles: a black box cannot be decomposed, so claims must be bounded by what was observed. Study §5 shows each harness exposes session-level adapter mechanisms (hooks, ACP, RPC/JSON modes), not its internals (SRC-A4-015 L80-L89). H1 verifies the verb set | H1, H3 |
| P-08 | Tier removability: the build with higher tiers removed passes the lower-tier acceptance suite; contract-only reach between extensions | `spec/CANONICAL_SPEC.md#L1110-L1118` (§4.3 X1–X6); `scripts/check-removability.sh` | **Adapt**, into a per-part standalone-adoption conformance test plus package-graph acyclicity | Q-20 makes standalone adoption the stronger, simpler test | First principles of layering; Q-20 and O4 item 4 | K7, U1, X4 |
| P-09 | Assumption-debt record on every model-conditioned rule: hypothesis, evidence, owner, expiry, removal test | `spec/CANONICAL_SPEC.md#L6425-L6432` (§05h.6); `crates/hh-debt/` | **Port (record only; the manager service is deferred)** | T5 | Study §3: "the honest designs *declare* the leak … the risky ones *hide* it" (SRC-A4-015 L54). Anthropic: start from a minimal prompt and add instructions for observed failure modes (SRC-A4-034) | I3, K4 |
| P-10 | Golden conformance corpus that an independent implementation replays byte-for-byte | `AGENTS.md#L47-L58`; `docs/build/OPERATIONAL_READINESS.md#L54`; `crates/hh-xcheck/` | **Adapt**, into golden ledger fixtures plus a conformance corpus for each externally consumable contract (ledger envelope, participant ABI); no multi-ecosystem build program | Lets third-party readers and writers (for example the Python interop of L2) prove compatibility | goose runs MCP conformance tests in CI (SRC-A4-020, release notes). First principles: a contract is only as precise as the tests a second implementation can pass | L7, R2, H1, L2 |
| P-11 | Lab as records-in/records-out over the ledger; un-budgeted comparisons refused; component-level analysis only for white-box participants | `AGENTS.md#L39-L46`; `spec/CANONICAL_SPEC.md#L66-L79` (§1.2, T-LCD-14) | **Port (concept)** | T3; keeps the eval plane adoptable on its own (Q-20) | Evals are experiments, so analyse paired differences with error bars (Miller, SRC-A4-037). Repeated adaptive evaluation overfits a holdout (Blum & Hardt, SRC-A4-038) | E2, E4 |
| P-12 | Acceptance-layer honesty ladder (engineered → fixture → live → public; a distinct class for foreign replay) and "never write a claim above the ceiling" | `docs/build/OPERATIONAL_READINESS.md#L8-L16` | **Already adopted**: CONFIRMS CONVENTIONS §3 and meta-plan §8 | — | First principles | O4, L7 |

### 2.2 HarnessHarness choices to avoid or defer (over-engineering)

| ID | HarnessHarness choice | Local path | Why it hurt | Heniochos stance | Owner |
|---|---|---|---|---|---|
| O-01 | Behavioural Harness IR (HIR/1) with a multi-target compiler and round-trip falsifiability tests as core | `spec/CANONICAL_SPEC.md#L610-L925` (§3.1–3.2); `crates/hh-hir/`, `crates/hh-compiler/`, `crates/hh-assembly/` (~60k lines together) | A large up-front abstraction that every part had to agree with before anything ran; carries a lowest-common-denominator risk | Declarative harness definitions plus component identities (K7, C1). No IR or compiler in C0 | K7 |
| O-02 | Formal ontology with seven planes, home-plane rule and classification tables as a C0 dependency | `spec/CANONICAL_SPEC.md#L188-L595` (§2); `AGENTS.md#L108-L109` (CC10) | Consistency defects consumed review capacity (F6) | Ontology seed as a glossary (A3/X1); enforce spelling mechanically; no formal model in C0 | A3, X1 |
| O-03 | Hermetic pure-std, zero-dependency workspace | `AGENTS.md#L97-L103` | Blocked live transport (F2) | Curated mature dependencies (Q-6, REQ-SCOPE-302) | L3 |
| O-04 | Language-neutral spec, with the language chosen by weighted scoring and no spike | `research/decisions/ADR-0050.md#L35` | Unmeasured criteria (F3) | Language set by evidence and spikes (L1, X3) | L1 |
| O-05 | Three-ecosystem split (kernel / lab / surfaces in different stacks) with byte-equality across implementations as acceptance | `spec/CANONICAL_SPEC.md#L1072-L1074` (§4.2); `OPERATIONAL_READINESS.md#L54` (E3 legs environment-pending) | Acceptance legs depended on unprovisioned foreign environments | One stack (Q-3). Conformance corpora only at genuine interop edges (P-10) | X3, L2 |
| O-06 | Spec mass: 216 ADRs, 469 open questions, 9.8k lines, 741-edge DAG, 24 C0 items | `spec/READINESS_REPORT.md#L3-L19`, `#L97`, `#L109` | Review and rounds spent on breadth (F4, F6) | Size discipline at O1/X4 (REQ-SCOPE-315) | O1, X4 |
| O-07 | IFC label lattice, taint labels and the Π policy table on the C0 decision path | `spec/CANONICAL_SPEC.md#L4898-L5148` (§05g.1–2) | Heavy C0 surface before any live run | Minimal capability check plus approvals at C0. IFC at C2 per meta-plan §5 row 33 (S5) | S3, S5 |
| O-08 | Fully specifying research-grade C3/C4 mechanisms: the evolution service, co-evolution, value-of-compute scheduler, causal attribution, belief-state reconciler | `spec/CANONICAL_SPEC.md#L4167-L4261`, `#L4653`, `#L6277-L6823`; `docs/3_…#L249` (ADR-0002 "fully in-scope, not stubbed") | Specification effort ahead of any evidence of value | Contract-level only in C3/C4; matched-budget conditionality kept | I1, I2, W4, X4 |
| O-09 | Per-event AEAD blob encryption and custody rules in the C0 audit path | `OPERATIONAL_READINESS.md#L50-L51` | Crypto in C0 compounded F2 | **Defer, not reject**: a hash-chain option is cheap, and encryption at rest is a C1+ option (R2, S4) | R2, S4 |

---

## 3. Coding-agent-harness study (2026-08): still valid vs stale

The study pinned six projects on 2026-08-04 (`research/00-scope.md#L9-L17`). Its release cadence warning ("some merge 400+ commits/month", `README.md#L7`) turned out to be accurate. This section uses release notes and READMEs only. Code-level re-verification belongs to P11 and the owning audits.

### F9 — Opencode's 2.0 overhaul invalidates the study's architecture, SDK and plugin claims; they now describe the 1.x line only

**Claim:** OpenCode 2.0 replaces the server API outright, breaks 1.0 plugins, ships the CLI's own code as an embeddable `@opencode/sdk`, promotes TUI plugins to stable, and opts every MCP server into Code Mode by default. The 1.x line continues separately (v1.19.3, 2026-10-16), and v1.19.1 discontinued session sharing.
**Status:** VERIFIED (vendor statements)
**Evidence class:** vendor-claim
**Evidence:**
- `https://anoma.ly/notes/opencode-2-0/`: "Server API is completely different", "1.0 plugins will not work in 2.0", "`@opencode/sdk` … the exact same code that powers our CLI", "promoted TUI plugins from experimental to stable", "All MCP servers in 2.0 are opted into code mode by default".
- `https://github.com/sst/opencode/releases` (redirects to `anomalyco/opencode`): v1.19.0 "Run `opencode upgrade --major` to upgrade to OpenCode 2"; v1.19.1 "Session sharing has been discontinued"; v1.19.2 "Homebrew Core installs … now track OpenCode 2".
**Retrieved:** 2026-10-20T19:54:56Z
**Counter-evidence:** Most users may still run 1.x (the install script refuses 2.x, per v1.19.2), so the study's 1.x dossier is still a valid audit of that line.
**Implication for the spec:** P4 and P11 must pin opencode 2.x as a separate audit target. The study's verdicts that depend on opencode no longer hold for 2.x: Q4 "best foundation" and the §3 "fork-to-modify" trade-off.
**Outline delta:** CORRECTS landscape §2.1 opencode row (2.0 is a full API/plugin break, not just "a Workerd SDK").

### F10 — Goose has replaced the loop the study audited and removed parts of its "agent of agents" surface

**Claim:**
- Goose deleted its legacy agent loop in favour of a state-machine loop.
- It removed background subagents and the orchestrator, MCP sampling code and Nostr session sharing.
- It moved auto-compaction to tool boundaries with a 225k-token default cap.
- It shipped a lean ACP-only binary.
**Status:** PARTIALLY VERIFIED (release notes, not code)
**Evidence class:** official-docs (release notes)
**Evidence:** `https://github.com/aaif-goose/goose/releases`:
- v1.55.0 (2026-10-16): "Delete the legacy agent loop", "Remove background subagents and orchestrator", "Cap auto-compaction at 225k tokens by default", "Propagate W3C trace context from ACP prompts to MCP tool calls", plus documentation "Agentic State Machines".
- v1.54.0 (2026-10-08): "Foreground subagents in the state machine loop", "Remove Nostr session sharing from goose core".
- v1.53.0 (2026-10-02): "Lean ACP-only Goose binary", "Remove MCP sampling code", "Auto-compact at tool boundaries in the unrolled agent loop".
**Retrieved:** 2026-10-20T19:54:56Z
**Counter-evidence:** ACP-provider brokerage, recipes and retry gates do not appear as removed, so the "protocol broker" species classification probably survives.
**Implication for the spec:** The study's goose findings about the loop and compaction (`research/04-goose.md#L111-L112`; `12-final-synthesis.md#L34`, `#L85`) are stale. Goose's move to an explicit state machine is public precedent for deterministic outer loops (§5, F17). P9/P11 re-audit.
**Outline delta:** CORRECTS study claims routed through landscape §3.1 ("common loop core").

### F11 — Pi moved organisations and grew durable, telemetry and plugin-host packages; "pure loop layer" is stale, "no permission system" still holds

**Claim:**
- The repository is now `earendil-works/pi` (about 7k commits), with `@earendil-works/*` packages.
- New packages include `pi-durable` ("Durable conversation, task, and document runtime"), `pi-telemetry` (contracts with conformance tests) and `chord` (typed host runtime for hot-reloadable plugins).
- The README still states that Pi has no built-in permission system.
**Status:** VERIFIED (README)
**Evidence class:** official-docs
**Evidence:** `https://github.com/badlogic/pi-mono` (redirects to `earendil-works/pi`): the Packages table, plus "Pi does not include a built-in permission system for restricting filesystem, process, network, or credential access".
**Retrieved:** 2026-10-20T19:54:56Z
**Counter-evidence:** Whether `pi-durable` is wired into the coding agent's default path is not established from the README (P3 owns).
**Implication for the spec:** P3 must audit pi as a loop plus durability plus plugin-host candidate, not a "pure loop layer" (`12-final-synthesis.md#L14`). The governance-risk note (single-author share, `00-scope.md#L48`) needs re-checking under the new organisation.
**Outline delta:** CONFIRMS landscape §2.1 pi row (org move). EXTENDS it with the new durable and telemetry packages.

### F12 — OpenHands SDK, cline and the official MCP TypeScript SDK have moved past the study's pins

**Claim:**
- OpenHands SDK v1.56.0 (2026-10-19) ships a TypeScript client in-repo, typed ACP capability/session contracts and Agent Profiles.
- Cline is rolling out hosted cloud sandbox sessions (extension v4.1.25) and allows plugins only in worker or subprocess sandboxes (SDK v0.0.94).
- The official MCP TypeScript SDK 2.3.x serves Tasks-extension calls on 2026-07-28 connections.
**Status:** VERIFIED (release notes)
**Evidence class:** official-docs
**Evidence:**
- `https://github.com/OpenHands/software-agent-sdk/releases`: v1.56.0 TS-client fixes; v1.54.0 "Define typed ACP capability and session contracts".
- `https://github.com/cline/cline/releases`: v4.1.25 "Cline Cloud sessions, rolling out gradually: run a task in a hosted sandbox"; SDK v0.0.94 "The `in_process` mode is removed".
- `https://github.com/modelcontextprotocol/typescript-sdk/releases`: 2.3.0 "`tasks/get` and `tasks/cancel` of the Tasks extension can be served and called on a 2026-07-28 connection".
**Retrieved:** 2026-10-20T19:54:56Z
**Counter-evidence:** Which MCP revision each harness negotiates by default is not shown. Goose toggled "prefer latest MCP version" on Sep 8, rolled it back on Sep 14 and reintroduced a preferred version on Sep 17 (goose releases).
**Implication for the spec:** The study's "nobody ships 2026-07-28 as latest" (`00-scope.md#L59`) is stale at SDK level. The protocol pins and negotiation fallbacks are A2's and K3's. OpenHands should be re-audited as a TS-consumable server (P6/P8).
**Outline delta:** EXTENDS OL-053 (protocol version negotiation): the TS SDK v1/v2 split is a pin decision.

### F13 — The study's two headline gaps survive at release-note depth for its six subjects; mini-swe-agent has not changed

**Claim:**
- Mini-swe-agent has not released since the study pin: v2.4.6 at `a83fcae` is the pin.
- No release note reviewed adds default-on OS isolation for local runs or mechanical requirement verification to the six subjects.
- Market-wide, the landscape survey already records Codex's default sandbox as a correction (unverified here).
**Status:** PARTIALLY VERIFIED
**Evidence class:** official-docs
**Evidence:**
- `https://github.com/SWE-agent/mini-swe-agent/releases`: v2.4.6 (2026-07-23) `a83fcae` equals `00-scope.md#L16`.
- Pi README (F11): no permission system. Cline's cloud sandbox is opt-in remote (F12).
- `docs/0_landscape_and_scope.md` §3.2 item 1: Codex default `workspace-write`, network off.
- Study gaps: `README.md#L22-L23`.
**Retrieved:** 2026-10-20T19:54:56Z
**Counter-evidence:** OpenHands release notes mention "critic checks" and an executable "verify-agent-server" feature map (v1.55.0/v1.56.0). Partial mechanical verification may exist and needs a code read (K6/P11).
**Implication for the spec:** Gaps 1 and 2 (OL-040, OL-041) still stand as differentiation hypotheses, pending S1/P6 (Codex) and K6 (verification) audits.
**Outline delta:** CONFIRMS landscape §3.2 gaps 1–2 (for the six). Codex correction carried, unverified.

### 3.1 Stale-claim list for the 2026-08 study (deliverable)

Status vocabulary: **STALE** (contradicted by a current primary source) · **PARTIALLY STALE** · **STILL VALID** (no contrary evidence at this depth) · **UNVERIFIED** (changed area; needs code). Locations are in `local-only-docs/coding-agent-harness-study/` at `098da71`.

| ID | Study claim (location) | Status | Current evidence (2026-10-20) | Route |
|---|---|---|---|---|
| S-01 | pi-mono pinned as `badlogic/pi-mono` (`research/00-scope.md#L15`) | STALE | Repo is `earendil-works/pi`, packages `@earendil-works/*` (SRC-A4-018) | P3 |
| S-02 | opencode server API "Hono HTTP+SSE, OpenAPI"; SDK "generated JS SDK"; plugin hooks `experimental.*` (`02-comparison-matrix.md#L15-L16`, `#L51`); "fork-to-modify loop" (`12-final-synthesis.md#L52`); plugin API "`experimental.*`-unstable" (`#L33`) | STALE for 2.x (still true of 1.x) | 2.0: "Server API is completely different"; `@opencode/sdk`; plugins stable; 80+ internal plugins (SRC-A4-017) | P4, P11 |
| S-03 | opencode MCP client negotiates **2025-11-25** via SDK 1.29.0 (`02-comparison-matrix.md#L42`) | UNVERIFIED (likely stale) | Official TS SDK now 2.3.x with 2026-07-28 support; opencode 2.0 Code Mode default for all MCP servers (SRC-A4-023, -017) | P4, A2 |
| S-04 | "nobody ships 2026-07-28 as latest" (`00-scope.md#L59`) | PARTIALLY STALE | Official TS SDK 2.3.0 serves Tasks-extension calls on 2026-07-28 connections (SRC-A4-023); harness defaults unverified | A2, K3 |
| S-05 | goose "core loop is a 1,000+ line single try_stream … state machine is implicit" (`04-goose.md#L112`); Q9 "two biggest loops are monoliths" (`12-final-synthesis.md#L34`) | STALE (goose half) | v1.55.0 "Delete the legacy agent loop"; v1.54.0 "state machine loop" (SRC-A4-020) | P9, P11 |
| S-06 | goose "auto-compaction can fire twice per user turn" plus tool-pair summarization, "three token-spending LLM passes" (`04-goose.md#L111`; `12-final-synthesis.md#L85`) | UNVERIFIED (mechanism changed) | v1.53.0 auto-compact at tool boundaries; v1.55.0 225k cap (SRC-A4-020) | P9, P11 |
| S-07 | goose "agent of agents is shipped" (`12-final-synthesis.md#L27`); MCP client and server roles (`02-comparison-matrix.md#L42-L43`) | PARTIALLY STALE | "Remove background subagents and orchestrator". MCP surface changed: "Remove MCP sampling code" (SRC-A4-020). Both roles not shown removed | P9, P11 |
| S-08 | pi "pure loop layer, by design" (`12-final-synthesis.md#L14`); "experimental CBOR remote-session layer"; single-author governance risk (`00-scope.md#L48`) | PARTIALLY STALE | New `pi-durable`, `pi-telemetry`, `chord` packages; organisation ownership (SRC-A4-018). "No built-in permission system" STILL VALID | P3 |
| S-09 | OpenHands "SDK if Python/infra" (`12-final-synthesis.md#L29`); agent-server 1.39.1 and `acp<0.11` drift (`00-scope.md#L44`) | PARTIALLY STALE | v1.56.0 with in-repo TypeScript client; typed ACP contracts (SRC-A4-021). Pin drift unverified | P6, P8 |
| S-10 | cline `@cline/core@0.0.69`, CLI 3.0.49 (`00-scope.md#L52`); "Only OpenHands offers true remote isolation" (`12-final-synthesis.md#L56`) | STALE (versions) / PARTIALLY STALE (isolation) | SDK v0.0.95, CLI v3.0.73; Cline Cloud hosted sandbox sessions; plugin subprocess sandbox (SRC-A4-022) | P11 |
| S-11 | opencode session sharing posts to a console API (`03-opencode.md#L12`) | STALE | v1.19.1 "Session sharing has been discontinued" (SRC-A4-016) | P4 |
| S-12 | Q4 best custom-harness foundation = pi-agent-core / cline SDK / OpenHands SDK (`12-final-synthesis.md#L29`) | STALE (incomplete set) | `@opencode/sdk` now embeddable; pi adds a durable runtime (SRC-A4-017, -018) | P11, P12 |
| S-13 | mini-swe-agent: 190-line agent, tool-calling default, v2 (`00-scope.md#L46`) | STILL VALID | Latest release v2.4.6 = pin `a83fcae` (SRC-A4-019) | P11 |
| S-14 | Gap: no OS-enforced isolation on the default local path, all six (`README.md#L22`) | STILL VALID for the six; market-wide CORRECTED (Codex) per landscape §3.2, unverified here | F13 | S1, P6 |
| S-15 | Gap: nobody mechanically distinguishes exit-0 from requirement demonstrated (`README.md#L23`) | UNVERIFIED | OpenHands "critic checks" and verify-agent-server in release notes (SRC-A4-021) | K6, P11 |
| S-16 | Portable layer = SKILL.md, AGENTS.md, mcpServers JSON, files+git (`12-final-synthesis.md#L37`) | STILL VALID | No contrary evidence; OpenHands marketplace loads skills from repositories (SRC-A4-021) | K5 |

---

## 4. Process lessons from Rhēma, Enargeia, Episteme and Eleutheria

### F14 — Rhēma: verify surfaces live by walking them, refuse silent degradation, and admit no unverified critique as evidence

**Claim:** Rhēma's build learned four things:
- HTTP-200 and DOM-marker batteries missed defects that only a real walk exposes (ADR-016).
- A paid production run delivered `completed` while every research tool was unavailable or starved by a run-wide budget, so verification needs a preflight, a reserved budget floor and an *Unverified* outcome (ADR-015).
- Its round-2 planning refused to cite an external critique as evidence ("only sources we fetch").
- Its original theses favoured a mature hosted harness wrapped by a thin owned orchestration layer.
**Status:** VERIFIED
**Evidence class:** prior-program
**Evidence:**
- `/Users/stevenvitali/Rhēma/docs/adr/ADR-016-browser-journey-acceptance.md` (Context and Decision).
- `docs/adr/ADR-015-research-integrity-unverified-delivery.md` (Context: "16/16 claims Unverifiable, 0 verified … the user was charged"; Decision 1–3).
- `docs/5_round2-ledger.md#L16-L25` ("No spec change may cite the critique itself as evidence"), `#L63-L70` (validation-first phasing).
- `docs/2_research-and-design-ledger.md#L38-L41` (T4).
**Retrieved:** 2026-10-20T20:00:48Z
**Counter-evidence:** Rhēma is a single-provider product, not a platform. Its lessons transfer as mechanisms, not as scope.
**Implication for the spec:** REQ-SCOPE-311 (silent-degradation guard), REQ-SCOPE-321 (walk the surface), and CONVENTIONS rule 6 (third-party summaries are leads) confirmed.
**Outline delta:** CONFIRMS OL-055 live-first. EXTENDS it with the budget-starvation failure mode, which X2 scenario S-f should walk.

### F15 — Episteme: coverage from the operator's own asks, must-answer questions, citation-and-substance audits, and a memory protocol that survives interruption

**Claim:** Episteme's Round-2 planning made completeness mechanical. Its measures were:
- a coverage matrix built by script from the operator's asks, reconciled with a blind matrix from a fresh agent;
- must-answer research questions with a coverage table in every note;
- a `What I did not examine` section, every item of which receives a disposition;
- seeded citation-and-substance audits (≥10% of citations, minimum 5, and at least one must-answer question checked for substance) before dependants dispatch;
- a pilot shakedown with a kill-and-resume drill;
- "if it isn't on disk, it doesn't exist".
Its Round-1 build also showed knobs without provenance: clustering thresholds were "uncalibrated literals".
**Status:** VERIFIED
**Evidence class:** prior-program
**Evidence:** `/Users/stevenvitali/Episteme/docs/build/planning/2026-09-30_planning-ledger.md`:
- `#L663-L676` (assurance layers L0–L8), `#L691-L750` (§3.10 completeness protocol), `#L751-L790` (§3.11 memory protocol).
- `#L937-L938` (A3 calibration: 80/727 sampled, 0% error).
- `#L294-L330` ("they are uncalibrated literals — ADR-0017 records them 'with no provenance, sweep record, or citation'").
**Retrieved:** 2026-10-20T20:00:48Z
**Counter-evidence:** Episteme's Round-1 claim calibration found 0% label error. Its labels were honest. The gap was composition and deployment (F5), not mislabelling.
**Implication for the spec:** The Heniochos packet already has the briefs, spot-checks and WIP paths. Three items are missing (proposed to the coordinator, §Open questions 5):
- a mandatory question-coverage table;
- a `What I did not examine` section;
- a blind coverage-matrix check at A1/O4.
**Outline delta:** EXTENDS OL-016 (systematic ledger) and OL-018.

### F16 — Eleutheria and Enargeia: synthesis loses source locators and promised appendices unless checked mechanically; Enargeia's packet mechanics are already in force here

**Claim:** Eleutheria's adversarial gap audit walked 480 obligations with the test "would a coding agent executing only the spec produce what the outline requires?". It found 58 partial and 27 gap rows, a source layer that "evaporated" (one URL, a placeholder, in 6,354 lines), and two appendices asserted as proof that did not exist. Enargeia generalised the response into units.json contracts, persisted briefs, independent spot-checks before dependants, scope-exclusion mechanics and the O1–O6 tail, all of which Heniochos already uses.
**Status:** VERIFIED
**Evidence class:** prior-program
**Evidence:**
- `/Users/stevenvitali/Eleutheria/docs/research/_meta/GAP_ANALYSIS.md#L1-L40`.
- `/Users/stevenvitali/Enargeia/docs/1_meta_plan.md#L112-L120` (dispatch, spot-checks, exclusions), `#L136-L145` (O4 audit), `#L159-L167` (process evidence pointing to the Eleutheria and Episteme lessons).
**Retrieved:** 2026-10-20T20:00:48Z
**Counter-evidence:** Eleutheria's spec covered 82% of obligations and was rated "genuinely excellent" on its core model. The loss was concentrated, not pervasive.
**Implication for the spec:** O1/O4 must check mechanically that:
- every cited source has a locator in a spec source appendix;
- every promised appendix or companion exists;
- every OL row passes the "agent executing only the spec" test (REQ-SCOPE-317).
**Outline delta:** CONFIRMS meta-plan §10–§11 (O4). EXTENDS O4 item 8 with the locator and appendix checks.

---

## 5. Generic production-harness lessons as design requirements (stated without attribution)

Each lesson below came from production-harness experience and is restated generically. Following AGENTS.md rule 1 and CONVENTIONS §7.3, each is **re-derived** from a public source or first principles. That re-derivation is the load-bearing evidence.

### F17 — Deterministic outer loops: put the model in the innermost, most bounded loop

**Claim:** Scheduling, admission, gating, acceptance and termination should be deterministic code with typed exits. The model should sit only in a bounded inner loop with explicit budgets.
**Status:** VERIFIED (mechanism)
**Evidence class:** official-docs, plus first principles
**Evidence:**
- Anthropic, "Building effective agents" (SRC-A4-033): workflows ("LLMs and tools orchestrated through predefined code paths") "offer predictability and consistency"; "find the simplest solution possible, and only increase complexity when needed"; programmatic "gates" between steps.
- Goose's move from an implicit-state loop to an explicit state machine (F10, SRC-A4-020).
- First principles: a deterministic controller around a stochastic component makes acceptance, retry and budget decisions reproducible, testable and replayable from the ledger. A stochastic controller makes them sample-dependent.
**Retrieved:** 2026-10-20T19:58:40Z
**Counter-evidence:** The same Anthropic post recommends *agents* where flexibility is needed, and orchestrator-workers patterns use a model as the controller. The lesson bounds the model's horizon. It does not forbid model-directed control inside a budgeted envelope.
**Implication for the spec:** REQ-SCOPE-303. K1's envelope and W2's deterministic workflows own it.
**Outline delta:** CONFIRMS landscape §3.3 bullet 1 and OL-055.

### F18 — Delivery semantics: fencing, timer heartbeats, idempotency keys, intent before side effects, re-sampled cancellation

**Claim:** A long-running agent needs:
- one fenced writer per run (monotonic fencing token checked by the store);
- lease heartbeats driven by a timer, independent of loop iterations, so long model or tool calls cannot outlive the lease;
- a lost lease as a hard stop;
- idempotency keys on side-effecting calls derived from (run, global step, call id);
- an intent record written before a side effect, so resume replays rather than re-decides;
- cancellation and pause re-read at every step or wave boundary.
**Status:** VERIFIED (mechanism)
**Evidence class:** official-docs, plus first principles
**Evidence:**
- Kleppmann (SRC-A4-040): a paused client whose lease expired can still write; "you need to include a *fencing token* with every write request", and storage rejects older tokens.
- Stripe (SRC-A4-041): retries with the same idempotency key "return the saved response", and reused keys with different parameters error.
- First principles: after a crash between a committed side effect and the checkpoint, a resumed model may re-issue the call, so without an intent record or idempotency key the effect duplicates.
**Retrieved:** 2026-10-20T19:58:40Z
**Counter-evidence:** Durable-execution engines (Temporal, Restate and others) provide much of this. The lesson is to adopt or adapt their semantics (R6, Q-8), not necessarily to hand-roll them.
**Implication for the spec:** REQ-SCOPE-307. R3, R4, W1 and R5 own it. X2 scenarios S-a and S-f walk it.
**Outline delta:** CONFIRMS landscape §3.3 bullet 5. EXTENDS it with timer heartbeats and lost-lease hard stop.

### F19 — Eval correctness: missing is not zero, one sample is not evidence, and adaptive reuse overfits

**Claim:**
- "Not scorable" outcomes must be recorded as missing, not as failures, and no-answer outcomes counted explicitly.
- A single stochastic sample per arm cannot decide KEEP/REVERT.
- Promotion needs concurrent incumbent and candidate arms on the same items, replicates, a paired or stratified test, an explicit INCONCLUSIVE outcome, and a holdout guarded against adaptive overfitting.
**Status:** VERIFIED (mechanism)
**Evidence class:** paper, plus first principles
**Evidence:**
- Miller 2024 (SRC-A4-037): "evaluations are experiments"; formulas for "measuring differences between two models, and planning an evaluation experiment".
- Blum & Hardt (SRC-A4-038): repeated evaluation lets participants "overfit to the holdout data".
- τ-bench (SRC-A4-039): pass^k reliability, with "pass^8 <25%" showing large run-to-run inconsistency.
- First principles: for two identically distributed stochastic runs, a single-sample comparison prefers the candidate in half of non-tied pairs by symmetry, so a one-sample KEEP rule accepts no-op changes at a high rate. Imputing 0 for missing scores biases means downward and can trigger spurious vetoes.
**Retrieved:** 2026-10-20T19:58:40Z
**Counter-evidence:** Replicates multiply cost (T3/Q-17). Power must be planned (Miller), and small item sets may never reach significance, so INCONCLUSIVE must be a first-class verdict rather than a failure.
**Implication for the spec:** REQ-SCOPE-308. E2, E4 and I1 own it. X2 scenario S-k walks it.
**Outline delta:** CONFIRMS landscape §3.3 bullet 6 and gap 6 (OL-045).

### F20 — Inert knobs pollute search spaces

**Claim:** A declared configuration knob with no runtime reader cannot change outcomes, so any measured "effect" from editing it is noise. In an optimisation loop it produces false discoveries and wasted rounds.
**Status:** VERIFIED (first principles, plus prior-program corroboration)
**Evidence class:** prior-program, plus first principles
**Evidence:**
- First principles: no causal path from a factor to the outcome means zero true effect, and with noisy evaluation (F19) a non-trivial share of null edits will appear to help.
- Episteme Round-1 thresholds "with no provenance, sweep record, or citation" (F15).
- HarnessHarness T-LCD-05 "reflexive expiry" applies the debt rule to the instrument itself (`spec/CANONICAL_SPEC.md#L66-L79`).
**Retrieved:** 2026-10-20T20:00:48Z
**Counter-evidence:** None found after searching the fetched sources for a defence of declared-but-unimplemented configuration.
**Implication for the spec:**
- Every declarable knob (config field, profile parameter, experiment factor) has a registered runtime reader and an effect test.
- The experiment engine refuses factors outside the live-field set.
- Knobs carry provenance.
This is REQ-SCOPE-304, owned by K7, E2, I3 and K4.
**Outline delta:** CONFIRMS landscape §3.3 bullet 2.

### F21 — Off-context artefacts need explicit, model-visible, durable, resume-safe handles

**Claim:** When observations are truncated or offloaded, the model needs a handle that is printed in the observation, stable across resume and backed by durable storage. Positional or step indices that the model cannot see, or that restart on resume, silently mis-resolve.
**Status:** VERIFIED (mechanism)
**Evidence class:** official-docs, plus first principles
**Evidence:**
- Anthropic context engineering (SRC-A4-034): agents "maintain lightweight identifiers (file paths, stored queries, web links, etc.) and use these references to dynamically load data into context at runtime"; it also names "tool result clearing" and structured note-taking as compaction levers.
- First principles: a handle the model cannot read cannot be used, and an index space that resets on resume aliases old references to new artefacts.
**Retrieved:** 2026-10-20T19:58:40Z
**Counter-evidence:** File-system-native harnesses get this for free by using paths. The lesson binds hardest on non-file offloads such as truncated tool results and compaction summaries.
**Implication for the spec:** REQ-SCOPE-305. K2, K3 and R2 own it. It is needed for gap 4 (OL-043): compaction must preserve handles.
**Outline delta:** CONFIRMS landscape §3.3 bullet 3.

### F22 — Typed validation at the agent–computer interface: validate, repair, then strict

**Claim:** Tool arguments must be validated against their schema before dispatch. Invalid calls are never executed. Errors return on the same call id with instructive messages, and the model gets a bounded repair budget. Final or submit outputs are validated the same way, and strict schema mode is available where the provider supports it.
**Status:** VERIFIED (mechanism)
**Evidence class:** paper, official-docs
**Evidence:**
- SWE-agent (SRC-A4-035): a custom agent-computer interface "significantly enhances" agent performance, and "the design of the ACI can impact agents' behavior and performance".
- Anthropic tool-call handling (SRC-A4-042): return `is_error: true` with "instructive error messages … what went wrong and what Claude should try next". The model retries 2–3 times on invalid or missing parameters. "Strict tool use … guarantees that tool inputs will always match your schema".
**Retrieved:** 2026-10-20T19:58:40Z
**Counter-evidence:** Strict mode constrains schema features, which can force nullable-everything shapes. That is why strict comes last in the pipeline and is per-tool optional.
**Implication for the spec:** REQ-SCOPE-306. K3 owns it.
**Outline delta:** CONFIRMS landscape §3.3 bullet 4.

### F23 — Prompt and guide inflation is real: budget instructions and prefer progressive disclosure and sensors

**Claim:** Static instruction mass degrades instruction-following and consumes context and budget on every call. Static prompts need enforced token budgets, progressive disclosure (skills) and just-in-time "sensor" feedback in place of accreted rules. Iteration and token caps must be consistent with prompt size × iterations.
**Status:** VERIFIED (mechanism); magnitude `provisional`
**Evidence class:** paper, official-docs
**Evidence:**
- IFScale (SRC-A4-036): "even the best frontier models only achieve 68% accuracy at the max density of 500 instructions", with a "bias towards earlier instructions".
- Anthropic context engineering (SRC-A4-034): context is "a finite resource with diminishing marginal returns"; prompts at "the right altitude", avoiding "hardcoding complex, brittle logic"; progressive disclosure.
**Retrieved:** 2026-10-20T19:58:40Z
**Counter-evidence:** IFScale uses a synthetic keyword-inclusion task, and newer models may hold up better. Treat the numeric decay as `provisional` and the mechanism as established.
**Implication for the spec:** REQ-SCOPE-309. K2, K5, I3 and T3 own it.
**Outline delta:** CONFIRMS landscape §3.3 bullet 7.

### F24 — Theses and working hypotheses touched by A4

**Claim:** A4's evidence bears on the following hypotheses and theses:
- **Supports:** Q-7, Q-6, the Q-19 ⚑ rationale, T2 need (study §3), T6 need (S-15, F14) and T10 need (F2, F4, F5).
- **Weak support:** Q-8 and T1. HarnessHarness implemented ledger, effects and projections without a durable engine, but only at fixture level.
- **Neutral:** T7 and Q-20 (HarnessHarness removability shows tier separation is checkable).
- **Not tested here:** whether a small live core is *feasible*, which is X4's question.
**Status:** VERIFIED (as an evidence map)
**Evidence class:** prior-program
**Evidence:** F1–F23.
**Retrieved:** 2026-10-20T20:03:52Z
**Counter-evidence:** HarnessHarness never ran T1-style projections at live scale, so it cannot refute the landscape's physical-layout counter-evidence (landscape §3.2 item 7).
**Implication for the spec:** O5 records Q-7 as supported with the §2.1 port list. X4 uses F4/F5 when sizing round 1.
**Outline delta:** CONFIRMS OL-025 for Q-7.

---

## 6. Lessons register (deliverable)

Columns: lesson → evidence → implication → owning unit. `REQ` names the proposed requirement in §Spec requirements emitted.

| ID | Lesson (generic) | Evidence | Implication | Owning unit(s) | REQ |
|---|---|---|---|---|---|
| L-01 | **Live-first.** Round 1 exercises a real model, sandbox, ledger and eval. Programs verified only on fixtures plateau | F1, F2, F3, F5 (HarnessHarness, Episteme, Rhēma) | No C0 requirement closes on fixture evidence alone | X4, L7, O4 | 300 |
| L-02 | **Built ≠ wired ≠ deployed.** Per-ticket acceptance passes while composition is missing | F5 (three programs) | Composition census in CI; composed reference path in the live smoke leg | L7, K7, U2 | 301 |
| L-03 | **Adopt, don't rebuild, commodity layers.** A zero-dependency rule blocks live paths | F2; Round-4 re-charter admits TLS | Curated mature dependencies for TLS/HTTP, crypto, validation, provider SDKs | L3, K4, S1 | 302 |
| L-04 | **Small first round.** C0 sized for one decompose round; research-grade tiers at contract level | F4, F6; Rhēma validation-first (F14) | Size bound and contract-only C3/C4 | X4, O1 | 315 |
| L-05 | **Measure during research.** Decisions with measurable criteria need spikes | F3 | Keep Q-17 spikes; unmeasured criteria stay `provisional` | A2, L1, X3 | — (process; CONFIRMS meta-plan §6.1) |
| L-06 | **Gates must gate.** Blanket acceptance, "document-and-proceed" or "carry" let rounds close without live evidence | F1 (HarnessHarness gates by blanket acceptance; Round 4 bans "carry"), F15 context (Episteme G1–G6 not met → proceed, ledger §1) | C0 live legs are non-waivable except by an explicit recorded operator ruling | O4, X4 | 316 |
| L-07 | **Deterministic outer loops**, with the model innermost and bounded | F17 | Typed exits; budgets; deterministic gating and acceptance | K1, W2 | 303 |
| L-08 | **Delivery semantics**: fencing, timer heartbeats, lost-lease stop, idempotency keys, intent before effect, re-sampled cancellation | F18; P-03, P-04 | Effect and recovery contracts | R3, R4, W1, R5 | 307 |
| L-09 | **Eval correctness**: missing ≠ 0; no single-sample verdicts; concurrent arms, replicates, paired tests, INCONCLUSIVE, holdout | F19; P-11 | Experiment statistics and promotion rules | E2, E4, I1 | 308 |
| L-10 | **No inert knobs**: every knob has a reader, an effect test and provenance | F20 | Live-field registry; factor refusal | K7, E2, I3, K4 | 304 |
| L-11 | **Explicit off-context handles**: model-visible, durable, resume-safe | F21 | Handle format plus durable artefact store | K2, K3, R2 | 305 |
| L-12 | **ACI typing**: validate → repair → strict; never dispatch invalid calls | F22 | Tool validation pipeline | K3 | 306 |
| L-13 | **Prompt budgets**: token budgets, progressive disclosure, sensors over rules, caps consistent with prompt size | F23 | Prompt-asset budgets enforced by test | K2, K5, I3, T3 | 309 |
| L-14 | **Typed refusal**: `n/a{reason}`, never a fabricated result or zero | F7; P-06 | Refusal and `n/a` vocabulary across parts and metrics | K7, E1, H3, T1 | 310 |
| L-15 | **No silent degradation**: preflight required tools; reserve a verification budget floor; zero coverage is not success | F14 (Rhēma ADR-015) | Run-outcome rules and budget allocation in fan-out | K1, K6, T3, W1 | 311 |
| L-16 | **One schema source**; drift fails CI; one spelling per closed sum | F6, F7; P-01 | Schema-first contracts | U1, L7 | 312 |
| L-17 | **One engine boundary, several bindings, one conformance suite** | F7; P-02 | In-process, stdio and HTTP bindings share operations | K7, U1, U4, H2 | 313 |
| L-18 | **Declared participant classes**; capability declared/probed/unknown; mediation stamps | P-07 | Hosted-participant contract | H1, H3 | 314 |
| L-19 | **Durability is reconstruction**: replay substitutes recorded outputs | P-03 | Replay contract never promises re-execution determinism | R2, R4 | 319 |
| L-20 | **Selective persistence**: secrets, streaming deltas and large payloads excluded or addressed | P-03 | Declared persistence policy | R2, S4 | 320 |
| L-21 | **Unknown ⇒ irreversible**; deterministic authority; model risk self-assessment is advisory only | P-05; study Q10 (`12-final-synthesis.md#L35`) | Authority and approval contracts | S3, S7, R3 | 322, 323 |
| L-22 | **Walk the surface** (visible, actionable state, not status codes) | F5, F14 (ADR-016) | Journey-level acceptance for user surfaces | U2, U3, L7 | 321 |
| L-23 | **Guard against synthesis loss**: source locators, appendices, executability walk | F16 | O1/O4 mechanical checks | O1, O4 | 317 |
| L-24 | **Must-answer questions and citation-and-substance audits**, plus `What I did not examine` | F15 | Process amendment proposed to the coordinator | coordinator, O2 | — (process) |
| L-25 | **Critiques and summaries are leads, not evidence** | F14 (Rhēma round 2) | CONFIRMS CONVENTIONS rule 6 | all | — |
| L-26 | **Worker context economy**: briefs cite ids and anchors, not whole files | HarnessHarness Round-4 re-charter (`00_MANIFEST.md#L795-L798`: whole-file reads of ledgers forbidden in contracts); Episteme context measurements per row (F15) | Keep persisted briefs anchor-based (already done by `plan.mjs brief`) | coordinator | — (process) |
| L-27 | **Golden conformance corpora** let independent implementations prove compatibility | F7; P-10 | Golden ledger fixtures and conformance suites at interop edges | L7, R2, H1, L2 | 318 |
| L-28 | **Declare model-conditioned behaviour** with assumption-debt records | P-09; study §3 | Profile rules carry hypothesis, evidence, owner, expiry, removal test | I3, K4 | — (covered by T5/I3) |

---

## Open questions

1. **Ledger envelope seed.** Should the HarnessHarness envelope fields (`participant_class`, `observability_level`, `producer`, `lease_generation`, `schema_version`) seed R1's candidate taxonomy, re-derived from public event-sourcing practice? Resolver: R1/R2 (unit).
2. **Codex default sandbox.** Does Codex's default OS sandbox hold at the current release? This is the market-wide correction to study gap 1 (S-14). Resolver: S1/P6 (unit).
3. **Opencode baseline.** Is the study's opencode 1.x dossier still a usable baseline, or must P4 audit 2.x from scratch? Also, which MCP revision does 2.x negotiate (S-02, S-03)? Resolver: P4/P11 (unit).
4. **Goose state machine.** Is goose's new state-machine loop an explicit deterministic outer loop worth citing as K1/W2 precedent (F10, F17)? Resolver: P9/P11 (unit).
5. **Program-process amendment.** Should RESUME/CONVENTIONS adopt Episteme's mandatory question-coverage table, `What I did not examine` section and a blind coverage matrix at O4 (F15)? Resolver: coordinator (CONVENTIONS amendment via A2, per its change-log rule). No operator ruling needed unless it changes acceptance policy.
6. **Promotion statistics tier.** Do concurrent-arm, replicate, permutation and holdout statistics belong in C1 (E2) or C2 (I1 promotion)? Resolver: E2/X4 (unit).
7. **Hash chain tier.** Is a hash-chained (tamper-evident) ledger C0 or a C1 option (O-09)? Resolver: R2 (unit).
8. **HarnessHarness Round-4 outcome.** Does HarnessHarness's live track reach `live-executed`, and what breaks first? This is informative evidence for T10/X4 (OBS-A4-001 below). Resolver: X5/O1 (unit).

No operator decision is required from A4. The Q-7 evidence goes to O5 for final confirmation.

## Spec requirements emitted

All are *proposed*; synthesis dispositions them. Acceptance layer per CONVENTIONS §3. Tier per meta-plan §5.

- REQ-SCOPE-300 — Every C0 requirement must be closed by at least one `live-executed` composed run (real model + real sandbox + real ledger + one eval). `fixture-verified` evidence alone cannot close a C0 requirement or round 1 · live-executed · C0 · F1, F2, F5
- REQ-SCOPE-301 — CI must fail when a registered part, tool, hook or surface entry has no production call site reachable from the composed reference agent or server (a composition census) · fixture-verified · C0 · F5
- REQ-SCOPE-302 — Commodity layers (TLS/HTTP transport, cryptography, schema validation, provider SDK protocol handling) must use curated mature dependencies under the dependency policy. The spec must not impose a zero-dependency constraint on any part · engineered · C0 · F2
- REQ-SCOPE-303 — Scheduling, admission, gating, acceptance and termination must be deterministic code with typed exits. Model calls occur only inside bounded inner loops with explicit step, token, cost and time budgets · fixture-verified · C0 · F17
- REQ-SCOPE-304 — Every declarable knob (configuration field, profile parameter, experiment factor) must have a registered runtime reader and an effect test. A schema/runtime parity test fails on knobs with no reader. The experiment engine refuses factors outside the live-field set · fixture-verified · C0 (registry) / C1 (experiment refusal) · F20
- REQ-SCOPE-305 — Off-context artefacts (truncated tool results, offloaded payloads, compaction sources) must be addressed by explicit handles. Handles are printed in the observation the model sees, monotonic per run, stable across resume and backed by durable storage. They are never positional indices · fixture-verified · C0 · F21
- REQ-SCOPE-306 — Tool arguments must be validated against the tool schema before dispatch. Invalid calls are never executed. Validation errors return on the same call id with instructive messages under a bounded repair budget. Final or submit outputs are validated the same way. Strict schema mode is available per tool · fixture-verified · C0 · F22
- REQ-SCOPE-307 — Each run has one fenced writer whose monotonic fencing token every append carries and the store checks. Lease heartbeats run on a timer independent of loop iterations, and a lost lease is a hard stop. Side-effecting calls carry idempotency keys derived from (run, global step, call id). An intent record is durable before any side effect. Cancellation and pause are re-read at every step and wave boundary · fixture-verified (crash/kill injection) then live-executed · C0 (single run) / C1 (fan-out) · F18, P-03, P-04
- REQ-SCOPE-308 — Evaluation records "not scorable" as missing, distinct from failure and excluded from denominators, and counts no-answer explicitly. Promotion decisions require concurrent incumbent and candidate arms on the same items, a declared replicate count, a paired or stratified test, an INCONCLUSIVE outcome and a holdout check. Single-sample KEEP/REVERT is prohibited · fixture-verified · C0 (missing ≠ 0) / C1 (promotion statistics) · F19
- REQ-SCOPE-309 — Every static instruction asset (system prompt, tool descriptions, guide, skill index) has a declared token budget enforced by a test. Procedural detail uses progressive disclosure. Configured iteration and token caps must be consistent with static-prefix size × maximum iterations · fixture-verified · C0 · F23
- REQ-SCOPE-310 — A part that cannot provide a capability returns a typed refusal or `n/a{reason}`, never a fabricated result or a silent zero. Metrics inapplicable to a participant class or run report `n/a`, never 0 · fixture-verified · C0 · F7, P-06
- REQ-SCOPE-311 — A run whose required tools or capabilities were unavailable (failed preflight, or removal by budget exhaustion) cannot terminate as success. Required tools are preflighted before the first dependent phase, and a verification budget floor is reserved that fan-out cannot consume · live-executed · C0 · F14
- REQ-SCOPE-312 — Each cross-part or wire contract has one schema source from which validators, types and clients are generated. Drift between source and generated artefacts fails CI. Each closed sum has one canonical spelling · fixture-verified · C0 · F6, F7, P-01
- REQ-SCOPE-313 — The engine boundary exposes one operation set through an in-process binding and at least one wire binding (stdio JSON-RPC or local HTTP). All bindings pass one conformance suite, and surfaces carry no engine semantics · fixture-verified · C0 (in-process + one wire) / C1 (others) · P-02
- REQ-SCOPE-314 — A hosted participant's class is declared, never inferred. Its capabilities are reconciled with probes into `declared | probed | unknown`, with `unknown` never coerced. Every hosted event carries a mediation stamp, and metrics may claim only mediated properties · live-executed · C1 · P-07
- REQ-SCOPE-315 — The C0 tier and build round 1 must be sized to fit one `decompose-spec` round with a live verification plan (bound set by X4). C3/C4 research-grade mechanisms are specified at contract and interface level only, with matched-budget conditionality · engineered (spec audit) · program · F4, F6
- REQ-SCOPE-316 — No C0 live verification leg may be closed by blanket acceptance, "carry" or "document-and-proceed". A waiver requires an explicit operator ruling recorded in DECISIONS with the leg named · engineered (O4 audit) · program · F1, L-06
- REQ-SCOPE-317 — The canonical spec carries a source appendix with a resolvable locator for every cited source. Every referenced appendix or companion contract exists. O4 walks every OL obligation with the test "would an agent executing only the spec produce this?" · engineered (O4 audit) · program · F16
- REQ-SCOPE-318 — Each externally consumable contract (ledger envelope and event stream, participant ABI) ships a golden conformance corpus that an independent implementation can replay and verify · fixture-verified · C1 · F7, P-10
- REQ-SCOPE-319 — Ledger durability means event reconstruction. Replay and fork substitute recorded model outputs and tool results, and the spec never promises deterministic re-execution of model calls · fixture-verified · C0 (reconstruction) / C1 (fork/replay) · P-03
- REQ-SCOPE-320 — The ledger enforces a declared persistence policy that excludes secret values and raw streaming deltas, and stores large payloads by content address · fixture-verified · C0 · P-03
- REQ-SCOPE-321 — Acceptance of any user-facing surface (CLI/TUI, web app) is a scripted walk asserting visible text and actionable controls, with captured evidence. Status codes or markers alone never suffice · live-executed · C0 (CLI) / C1 (web) · F5, F14
- REQ-SCOPE-322 — Effects whose risk class is unknown are treated as irreversible by the authority and effect layers · fixture-verified · C0 · P-05
- REQ-SCOPE-323 — Authorization and approval decisions are computed by deterministic code over structured inputs. A model's self-assessed risk or a model judge may only be an advisory input that can raise, never lower, the required approval · fixture-verified · C0 · P-05, study Q10

## Proposed register entries

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-A4-001,local-only-docs/HarnessHarness/README.md,HarnessHarness README,HarnessHarness program (local),2026-10-20T19:53:36Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only; collaborators cannot see it; load-bearing uses re-derived publicly
SRC-A4-002,local-only-docs/HarnessHarness/AGENTS.md,HarnessHarness AGENTS.md,HarnessHarness program (local),2026-10-20T19:53:36Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only
SRC-A4-003,local-only-docs/HarnessHarness/docs/3_MetaHarness_Meta_Plan_and_Research_Ledger.md,MetaHarness doc 3 meta-plan,HarnessHarness program (local),2026-10-20T19:53:36Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only; read §0-§3 §7-§11
SRC-A4-004,local-only-docs/HarnessHarness/spec/READINESS_REPORT.md,HarnessHarness decompose-readiness report,HarnessHarness program (local),2026-10-20T19:53:36Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only; read L1-L182
SRC-A4-005,local-only-docs/HarnessHarness/spec/CANONICAL_SPEC.md,HarnessHarness canonical spec (selected sections),HarnessHarness program (local),2026-10-20T19:53:36Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only; only §1.2-1.3 §4.2-4.3 §05a.1-2 §05g.1 §05h.6 §06.6 opening sections read
SRC-A4-006,local-only-docs/HarnessHarness/docs/build/OPERATIONAL_READINESS.md,HarnessHarness operational readiness (R3.10),HarnessHarness program (local),2026-10-20T19:53:36Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only; dated 2026-10-16
SRC-A4-007,local-only-docs/HarnessHarness/docs/build/CAPSTONE_GAP_ANALYSIS.md,HarnessHarness capstone gap analysis,HarnessHarness program (local),2026-10-20T19:53:36Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only; pre-R2 state of the build
SRC-A4-008,local-only-docs/HarnessHarness/docs/tickets/00_MANIFEST.md,HarnessHarness ticket manifest (Round 3 and Round 4 sections),HarnessHarness program (local),2026-10-20T20:03:52Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only; read L645-L660 and L776-L800
SRC-A4-009,local-only-docs/HarnessHarness/docs/build/BACKLOG.md,HarnessHarness backlog (BL-31 row),HarnessHarness program (local),2026-10-20T19:53:36Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only; grep-level read
SRC-A4-010,local-only-docs/HarnessHarness/research/decisions/ADR-0050.md,ADR-0050 language/ecosystem decision,HarnessHarness program (local),2026-10-20T19:53:36Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only; read L1-L40
SRC-A4-011,local-only-docs/coding-agent-harness-study/README.md,Coding-agent harness study README,Operator study (local),2026-10-20T19:53:36Z,098da71c8dbdcaf43de2b9cf5724307573ec31d5,prior-program,Snapshot 2026-08-04; stale by design
SRC-A4-012,local-only-docs/coding-agent-harness-study/research/00-scope.md,Study scope and pins,Operator study (local),2026-10-20T19:53:36Z,098da71c8dbdcaf43de2b9cf5724307573ec31d5,prior-program,Snapshot 2026-08-04
SRC-A4-013,local-only-docs/coding-agent-harness-study/research/02-comparison-matrix.md,Study comparison matrix,Operator study (local),2026-10-20T19:53:36Z,098da71c8dbdcaf43de2b9cf5724307573ec31d5,prior-program,Read sections 1-4
SRC-A4-014,local-only-docs/coding-agent-harness-study/research/04-goose.md,Study goose dossier (selected lines),Operator study (local),2026-10-20T19:53:36Z,098da71c8dbdcaf43de2b9cf5724307573ec31d5,prior-program,grep-level read L86 L111-L112
SRC-A4-015,local-only-docs/coding-agent-harness-study/research/12-final-synthesis.md,Study final synthesis,Operator study (local),2026-10-20T19:53:36Z,098da71c8dbdcaf43de2b9cf5724307573ec31d5,prior-program,Read in full
SRC-A4-016,https://github.com/sst/opencode/releases,opencode releases (redirects to anomalyco/opencode),Anomaly,2026-10-20T19:54:56Z,v1.19.3 (2026-10-16),official-docs,Release notes only
SRC-A4-017,https://anoma.ly/notes/opencode-2-0/,OpenCode 2.0 announcement,Anomaly,2026-10-20T19:54:56Z,2.0 note (undated page),vendor-claim,Vendor announcement; no code read
SRC-A4-018,https://github.com/badlogic/pi-mono,pi README (redirects to earendil-works/pi),Earendil Works,2026-10-20T19:54:56Z,main branch (7020 commits),official-docs,README only
SRC-A4-019,https://github.com/SWE-agent/mini-swe-agent/releases,mini-swe-agent releases,SWE-agent,2026-10-20T19:54:56Z,v2.4.6 a83fcae,official-docs,Release notes only
SRC-A4-020,https://github.com/aaif-goose/goose/releases,goose releases,Agentic AI Foundation,2026-10-20T19:54:56Z,v1.55.0 2bcb858 (2026-10-16),official-docs,Release notes only
SRC-A4-021,https://github.com/OpenHands/software-agent-sdk/releases,OpenHands software-agent-sdk releases,OpenHands,2026-10-20T19:54:56Z,v1.56.0 33d8aa2 (2026-10-19),official-docs,Release notes only
SRC-A4-022,https://github.com/cline/cline/releases,cline releases,Cline,2026-10-20T19:54:56Z,SDK v0.0.95; CLI v3.0.73; ext v4.1.25,official-docs,Release notes only
SRC-A4-023,https://github.com/modelcontextprotocol/typescript-sdk/releases,MCP TypeScript SDK releases,Model Context Protocol,2026-10-20T19:54:56Z,2.3.1 fcef852 (2026-10-05),official-docs,Release notes only
SRC-A4-024,/Users/stevenvitali/Enargeia/docs/1_meta_plan.md,Enargeia meta-plan,Operator prior program (local),2026-10-20T20:00:48Z,b72dd30e578c9eb609f763a4965849dbce4998d5,prior-program,Local-only
SRC-A4-025,/Users/stevenvitali/Eleutheria/docs/research/_meta/GAP_ANALYSIS.md,Eleutheria adversarial gap analysis,Operator prior program (local),2026-10-20T20:00:48Z,c965d6fbfd5879a6aa57ac6cf0be5c964ffd26ff,prior-program,Local-only; read L1-L80
SRC-A4-026,/Users/stevenvitali/Episteme/docs/build/planning/2026-09-30_planning-ledger.md,Episteme Round-2 planning ledger,Operator prior program (local),2026-10-20T20:00:48Z,a3d05b027bd70f031abd86ad30d9a7e53eabfc32,prior-program,Local-only; read L294-L330 L663-L800 L914-L938
SRC-A4-027,/Users/stevenvitali/Episteme/AGENTS.md,Episteme AGENTS.md,Operator prior program (local),2026-10-20T20:00:48Z,a3d05b027bd70f031abd86ad30d9a7e53eabfc32,prior-program,Local-only
SRC-A4-028,/Users/stevenvitali/Rhēma/docs/2_research-and-design-ledger.md,Rhēma research and design ledger,Operator prior program (local),2026-10-20T20:00:48Z,59cd35b4f7ee02b0301ed68ec769984ba873d40e,prior-program,Local-only; read L1-L50 L171-L188 L269-L277
SRC-A4-029,/Users/stevenvitali/Rhēma/docs/5_round2-ledger.md,Rhēma round-2 ledger,Operator prior program (local),2026-10-20T20:00:48Z,59cd35b4f7ee02b0301ed68ec769984ba873d40e,prior-program,Local-only
SRC-A4-030,/Users/stevenvitali/Rhēma/docs/adr/ADR-016-browser-journey-acceptance.md,Rhēma ADR-016 browser-journey acceptance,Operator prior program (local),2026-10-20T20:00:48Z,59cd35b4f7ee02b0301ed68ec769984ba873d40e,prior-program,Local-only
SRC-A4-031,/Users/stevenvitali/Rhēma/docs/adr/ADR-015-research-integrity-unverified-delivery.md,Rhēma ADR-015 research integrity,Operator prior program (local),2026-10-20T20:00:48Z,59cd35b4f7ee02b0301ed68ec769984ba873d40e,prior-program,Local-only
SRC-A4-032,/Users/stevenvitali/Rhēma/AGENTS.md,Rhēma AGENTS.md (round-3 invariants),Operator prior program (local),2026-10-20T20:00:48Z,59cd35b4f7ee02b0301ed68ec769984ba873d40e,prior-program,Local-only
SRC-A4-033,https://www.anthropic.com/engineering/building-effective-agents,Building effective agents,Anthropic,2026-10-20T19:58:40Z,2024-12-19 (page notes tooling has changed),official-docs,Vendor engineering guidance; mechanism only
SRC-A4-034,https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents,Effective context engineering for AI agents,Anthropic,2026-10-20T19:58:40Z,2025-09-29,official-docs,Vendor engineering guidance
SRC-A4-035,https://arxiv.org/abs/2405.15793,SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering,Yang et al.,2026-10-20T19:58:40Z,v3 2024-11-11,paper,Abstract read
SRC-A4-036,https://arxiv.org/abs/2507.11538,How Many Instructions Can LLMs Follow at Once? (IFScale),Jaroslawicz et al.,2026-10-20T19:58:40Z,v1 2025-07-15,paper,Abstract read; synthetic task; magnitude provisional
SRC-A4-037,https://arxiv.org/abs/2411.00640,Adding Error Bars to Evals,Evan Miller,2026-10-20T19:58:40Z,v1 2024-11-01,paper,Abstract read
SRC-A4-038,https://arxiv.org/abs/1502.04585,The Ladder: A Reliable Leaderboard for Machine Learning Competitions,Blum and Hardt,2026-10-20T19:58:40Z,v1 2015-02-16,paper,Abstract read
SRC-A4-039,https://arxiv.org/abs/2406.12045,tau-bench,Yao et al.,2026-10-20T19:58:40Z,v1 2024-06-17,paper,Abstract read
SRC-A4-040,https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html,How to do distributed locking,Martin Kleppmann,2026-10-20T19:58:40Z,2016-02-08,official-docs,Expert essay; mechanism only
SRC-A4-041,https://docs.stripe.com/api/idempotent_requests,Idempotent requests,Stripe,2026-10-20T19:58:40Z,fetched 2026-10-20,official-docs,API documentation
SRC-A4-042,https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls,Handle tool calls,Anthropic,2026-10-20T19:58:40Z,fetched 2026-10-20,official-docs,Vendor API docs
SRC-A4-043,https://github.com/modelcontextprotocol/modelcontextprotocol,MCP specification repository README,Model Context Protocol,2026-10-20T20:00:29Z,main (schema/2026-07-28),specification,README statement only
SRC-A4-044,https://en.wikipedia.org/wiki/Reference_monitor,Reference monitor,Wikipedia,2026-10-20T20:00:29Z,oldid 1318803847,official-docs,Tertiary summary of Anderson 1972; primary not read
SRC-A4-045,https://martinfowler.com/eaaDev/EventSourcing.html,Event Sourcing,Martin Fowler,2026-10-20T20:00:29Z,2005-12-12 draft,official-docs,Expert essay; mechanism only
SRC-A4-046,local-only-docs/HarnessHarness/docs/build/LEDGER.md,HarnessHarness build ledger (CURRENT STATE lines),HarnessHarness program (local),2026-10-20T20:03:52Z,7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Local-only; grep-level read of nextTicket/round/gate rows
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-A4-001,A4,major,Cross-program pattern: per-ticket fixture acceptance passes while composition/mounting/deployment is missing (HarnessHarness; Episteme; Rhēma); no Heniochos unit currently owns a composition-census check,open,Three independent programs; F5,L7 (test strategy) and K7 acceptance; proposed REQ-SCOPE-301,docs/research/A4_prior_program_lessons.md (F5)
FND-A4-002,A4,minor,Landscape §2.1 opencode row understates OpenCode 2.0 (full server-API and plugin break; @opencode/sdk embeddable),open,Vendor note SRC-A4-017,P4 note; X5 landscape delta,docs/research/A4_prior_program_lessons.md (F9)
FND-A4-003,A4,minor,P11 brief should re-pin opencode 2.x; goose post-state-machine; earendil-works/pi; OpenHands v1.56 TS client; cline cloud sandbox (study stale-claim list S-01..S-16),open,Release notes 2026-10,P11 brief (coordinator),docs/research/A4_prior_program_lessons.md#31-stale-claim-list-for-the-2026-08-study-deliverable
FND-A4-004,A4,minor,O4 checklist lacks an explicit rule that C0 live legs cannot be closed by blanket acceptance or carry; prior programs closed rounds that way,open,F1; Episteme ledger §1; HarnessHarness Round-4 'carry not allowed',Meta-plan §11 item 3 amendment (coordinator) or REQ-SCOPE-316,docs/research/A4_prior_program_lessons.md#6-lessons-register-deliverable
FND-A4-005,A4,note,Q-7 working hypothesis supported with a named port list (P-01..P-12) and avoid list (O-01..O-09),open,F8,O5 Q-7 confirmation,docs/research/A4_prior_program_lessons.md (F8)
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-A4-001,Does HarnessHarness's Round-4 live track reach live-executed evidence and what breaks first (TLS; providers; probes)?,X5 then O1,When HarnessHarness R4.5d lands (date unknown),HarnessHarness OPERATIONAL_READINESS row at live-executed with a dated probe record,Nothing (informs T10 and X4 sizing),docs/research/X5_risks_landscape_delta.md,open
OBS-A4-002,Status contribution to OBS-004: A4's load-bearing claims from local-only-docs each carry a public or first-principles re-derivation (§2.1 column; §5 F17-F23),O4,At O4,Per-claim derivation in this note,Readiness item 9,docs/research/A4_prior_program_lessons.md,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
A4,inference_usd,,USD,not-measured,A4 worker session; no paid API or sandbox calls made; agent inference not metered (blank is unknown never zero),2026-10-20T20:03:55Z
```

### requirement-map.csv (convenience; coordinator may merge)

```csv
req_id,unit_id,outline_ids,decision_ids,note_anchor,spec_anchor,tier,acceptance_layer,disposition
REQ-SCOPE-300,A4,OL-055;OL-023,Q-19,F5,,C0,live-executed,proposed
REQ-SCOPE-301,A4,OL-055,Q-19;Q-20,F5,,C0,fixture-verified,proposed
REQ-SCOPE-302,A4,OL-055,Q-6,F2,,C0,engineered,proposed
REQ-SCOPE-303,A4,OL-055,,F17,,C0,fixture-verified,proposed
REQ-SCOPE-304,A4,OL-055;OL-032,,F20,,C0/C1,fixture-verified,proposed
REQ-SCOPE-305,A4,OL-055;OL-043,,F21,,C0,fixture-verified,proposed
REQ-SCOPE-306,A4,OL-055,,F22,,C0,fixture-verified,proposed
REQ-SCOPE-307,A4,OL-055;OL-009,Q-8,F18,,C0/C1,fixture-verified;live-executed,proposed
REQ-SCOPE-308,A4,OL-055;OL-045,,F19,,C0/C1,fixture-verified,proposed
REQ-SCOPE-309,A4,OL-055,,F23,,C0,fixture-verified,proposed
REQ-SCOPE-310,A4,OL-055,,F7,,C0,fixture-verified,proposed
REQ-SCOPE-311,A4,OL-055;OL-035,,F14,,C0,live-executed,proposed
REQ-SCOPE-312,A4,OL-016,Q-20,F6,,C0,fixture-verified,proposed
REQ-SCOPE-313,A4,OL-054,Q-20,#21-concept-port-candidates-deliverable,,C0/C1,fixture-verified,proposed
REQ-SCOPE-314,A4,OL-033;OL-044,Q-10,#21-concept-port-candidates-deliverable,,C1,live-executed,proposed
REQ-SCOPE-315,A4,OL-023;OL-017,Q-19,F4,,program,engineered,proposed
REQ-SCOPE-316,A4,OL-023,Q-19,#6-lessons-register-deliverable,,program,engineered,proposed
REQ-SCOPE-317,A4,OL-016;OL-018,,F16,,program,engineered,proposed
REQ-SCOPE-318,A4,OL-046,Q-20,F7,,C1,fixture-verified,proposed
REQ-SCOPE-319,A4,OL-030,Q-8,#21-concept-port-candidates-deliverable,,C0/C1,fixture-verified,proposed
REQ-SCOPE-320,A4,OL-030,,#21-concept-port-candidates-deliverable,,C0,fixture-verified,proposed
REQ-SCOPE-321,A4,OL-055,Q-19,F14,,C0/C1,live-executed,proposed
REQ-SCOPE-322,A4,OL-031,,#21-concept-port-candidates-deliverable,,C0,fixture-verified,proposed
REQ-SCOPE-323,A4,OL-031,,#21-concept-port-candidates-deliverable,,C0,fixture-verified,proposed
```
