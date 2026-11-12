# T46 — Sandbox core

- **Sequence:** 47 of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T31, T37
- **Run:** `implement-spec spec=docs/tickets/047_T46__sandbox-core.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1050 changed lines excl. generated/fixtures

## Goal

Build the backend-neutral core of `sandbox` for C0. It provides `createSandbox`, the `ExecHandle` seam and the local slice of the `SandboxProvider` SPI. Each backend gets a versioned capability record, re-checked dimension by dimension at admission against the run's real profile. Every unsupported capability, missing prerequisite or unenforceable grant gets a typed refusal, and every weaker mode is refused at C0. Policy layers can only narrow, and operator-layer settings are recorded only through admission records. The support statement claims only platforms whose legs passed, and platform dispatch refuses on Windows. The ticket also adds the public ExecHandle crash and timeout injection seam, the credential path lists as data, and the sandbox kit skeleton and docs page.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-POS-503](../2_canonical_spec.md#req-req-pos-503)
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-POS-811](../2_canonical_spec.md#req-req-pos-811)
  - [§5.3](../2_canonical_spec.md#s5-3): [REQ-POS-604](../2_canonical_spec.md#req-req-pos-604), [REQ-POS-605](../2_canonical_spec.md#req-req-pos-605), [REQ-POS-623](../2_canonical_spec.md#req-req-pos-623)
  - [§7.1](../2_canonical_spec.md#s7-1): [REQ-ARCH-1005](../2_canonical_spec.md#req-req-arch-1005), [REQ-ARCH-1203](../2_canonical_spec.md#req-req-arch-1203), [REQ-SEC-101](../2_canonical_spec.md#req-req-sec-101), [REQ-SEC-107](../2_canonical_spec.md#req-req-sec-107), [REQ-SEC-112](../2_canonical_spec.md#req-req-sec-112), [REQ-SEC-500](../2_canonical_spec.md#req-req-sec-500), [REQ-SEC-501](../2_canonical_spec.md#req-req-sec-501)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-111](../2_canonical_spec.md#req-req-scope-111), [REQ-SCOPE-310](../2_canonical_spec.md#req-req-scope-310)
- **Spec sections:** [§7.1](../2_canonical_spec.md#s7-1) section text above its table (backends, the capability record, platforms, the C0 read default and its credential lists); [§3.7](../2_canonical_spec.md#s3-7) (platforms: macOS claimed, Linux conditional on LV-12, Windows refuses); [§3.4.1](../2_canonical_spec.md#s3-4-1) (INJ-04f: a typed refusal in both branches); [Appendix D.2](../2_canonical_spec.md#appx-d) (`heniochos/credential-stores@1`, `heniochos/credential-files@1`).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A1:695 (`docs/research/A1_inputs_and_obligations.md`)
  - A4:577 (`docs/research/A4_prior_program_lessons.md`)
  - P5:706 (`docs/research/P5_batteries_harness_libraries.md`)
  - P6:767, :768, :786 (`docs/research/P6_vendor_harness_sdks.md`)
  - P7:684 (`docs/research/P7_ts_durable_runtimes.md`)
  - S1:513, :519, :524 (`docs/research/S1_local_sandbox.md`)
  - S2:1105, :1106 (`docs/design/S2_remote_sandbox_manifest.md`)
  - X3r1:1226 (`docs/design/X3r1_readout_repair.md`)
  - X4:945 (`docs/design/X4_tier_ladder_live_core.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 records for REQ-POS-503 and REQ-POS-604).
- **Earlier tickets:** T3 (SD-175: credential patterns and the fake-credential fixtures); T9 (SD-032: `ComputeFence`, `StopEvidence`); T10 (SD-034: `ExecHandle` and capability-record types); T11 (SD-193: the backend-neutral `SandboxProfile`); T17 (SD-183: `RoundOneExit.platformsClaimed`); T19 (SD-048: the kit runner); T31 (SD-111: no presence verifier, typed refusal); T37 (SD-068: the EffectGate a command runs under).

## In scope — deliverables

1. **`ExecHandle` and `SandboxProvider` (SD-090).** `createSandbox`; the authority-free, RPC-able `ExecHandle` seam with the operations REQ-SEC-500 lists, C0 local slice; the provider SPI for a local backend; the handle contract of REQ-POS-503 (lazy creation, attach by reference, reference recorded before fallible setup, exit code as data, typed transient and permanent errors, a declared file-only or execution-capable capability), with run-end teardown governed by the design row; the compute side holds no approval authority and enforces only the policy it is given. (REQ-SEC-500, REQ-POS-503, REQ-POS-623)
2. **Capability record and probe.** A versioned capability record per backend (isolation class, the per-dimension enforcement half, the lifecycle half, and the machine-readable features REQ-POS-604 lists), with a per-dimension probe re-checking each claim at admission under the run's real profile. (REQ-SEC-501, REQ-POS-604)
3. **Typed refusals.** A command refused with a typed reason naming the failed prerequisite when enforcement cannot be established; an unenforceable permission or network grant refused at configuration time, never a silent no-op setter; an unsupported capability or unmeasured quantity answered by a typed refusal, `n/a{reason}` or typed unknown, never a fabricated result or zero. (REQ-SEC-101, REQ-POS-811, REQ-SCOPE-111, REQ-SCOPE-310)
4. **Weaker modes refused at C0.** No unconfined executor presented as a sandbox; unconfined execution a named weaker mode granted only through `authority`, refused at C0 with a typed reason in both branches, with and without an unsafe acknowledgement (INJ-04f); network deny-by-default. Operator-layer settings recorded only through admission records, and mid-run changes refused (OQ-07 #3). (REQ-POS-605, REQ-SEC-112)
5. **Narrow-only layering (SD-094).** Destination grants, writable-path grants and weakening knobs accepted only from user or operator scopes; repository configuration may tighten, never widen. (REQ-SEC-107)
6. **Support statement and platform dispatch (SD-091).** The C0 support statement filling `RoundOneExit.platformsClaimed` plus a docs entry: macOS 14.4 arm64 claimed by its legs; Linux a declared unverified tier until LV-12 passes; Windows refusing sandboxed execution with a typed reason. Dispatch by platform to the macOS backend (T61), the Linux satellite (T108, T109) or the Windows refusal; no second remote backend. (REQ-ARCH-1203, REQ-ARCH-1005)
7. **Credential lists (SD-093) and the injection seam (SD-189).** `heniochos/credential-stores@1` and `heniochos/credential-files@1` as data; the public ExecHandle crash and timeout seam (kill at a boundary, ignore a cooperative stop once) for INJ-01f and the LV-02 and LV-10 conditions, entered through the public API only.
8. **Sandbox kit skeleton and docs page** on T19's runner, with the S0–S2 cases this ticket can serve; `ComputeFence` only as T9's seam with a fake for those cases (the local process-group implementation is T61's, SD-097).

## Out of scope

- The macOS backend, its profile generator and the macOS fixtures: T61, which also owns the local process-group `ComputeFence` implementation with its stop evidence (SD-097). The Linux helper and LV-12 matrix: T108, T109 (1b). The workspace manifest and materialise effect: T48.
- Egress policy and presets: T47. Compiling authority into per-placement profiles: T49. `decide`: T55. Presets and axes: T56.
- The compute conformance kit at full stage: T97. Kernel use of the sandbox: T64, T69.
- Later slices: full Windows enforcement and Bun/Deno conformance (C1), remote backends and their fenced sessions (C1), snapshots, PTY and ports beyond the declared C0 slice, and REQ-SEC-500's C1 slice (hand-off §5.1). `capability@3` and port exposure: refused (hand-off §4.8).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-03 (T102; T121), LV-04 (T115, 1b), LV-11 (T106; T121), LV-12 and LV-14 (T120, 1b).

## Acceptance criteria

- [ ] AC1 — The `ExecHandle` contract suite runs against a fake local provider: creation is lazy, attach is by reference, the reference is recorded before any fallible setup step (a failing setup still leaves it), exit codes are data, transient and permanent errors are typed, and the file-only versus execution-capable capability is declared. The PR records the SR-11 superseded clause (REQ-POS-503 against REQ-SEC-500, "no teardown at run end") with both ids. (REQ-POS-503, REQ-SEC-500) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A static check finds no approval or decision call inside `sandbox`; a gated action reaches the sandbox only with a decision supplied by the caller. (REQ-POS-623) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Each backend's capability record validates against its schema; a probe that disagrees with a claimed dimension at admission refuses the run with a typed reason; a policy can refuse a backend before start from the record alone. The PR records the SR-11 superseded clause (REQ-POS-604 against REQ-SEC-501) with both ids. (REQ-SEC-501, REQ-POS-604) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — For each missing prerequisite in REQ-SEC-101 a command is refused naming it; an allow-list grant on an all-or-nothing backend is refused at configuration; every unsupported capability returns a typed refusal or `n/a{reason}` (a mutant returning zero fails). (REQ-SEC-101, REQ-POS-811, REQ-SCOPE-111, REQ-SCOPE-310) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — An unsandboxed request is refused with a typed reason recorded on the run, with and without the unsafe acknowledgement, and nothing executes (fake process spawner records zero spawns); an operator-layer setting change mid-run is refused, and settings appear only in admission records. (REQ-POS-605, REQ-SEC-112) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A repository-scope configuration that widens a destination, a writable path or a weakening knob is refused; one that tightens is applied. (REQ-SEC-107) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The support statement lists macOS 14.4 arm64 only, Linux as declared unverified, Windows as refusing; on a simulated Windows platform the start refuses with a typed reason; a fixture that feeds the support statement a simulated engine start failure on the Windows runner yields the typed status "refusal unverified" (OQ-22). The runner observation itself is LV-14's (T120, a round-1b skeleton), recorded in this contract's AC10. (REQ-ARCH-1203, REQ-ARCH-1005) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The credential lists load as data and match the T3 fake-credential fixtures; the SD-189 seam kills a process at a named boundary and ignores one cooperative stop as a test asks. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The sandbox kit skeleton runs its cases on T19's runner; the docs page exists; its fence cases run against a `ComputeFence` fake through T9's seam, and no local process-group fence is implemented here (a static check; T61 owns it, SD-097). *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-POS-503 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-ARCH-1005, REQ-POS-604, -605, -623, REQ-SEC-107 and -501 on LV-03 (T102; T121); REQ-SEC-112 on LV-04 at GATE-LIVE-1 only (T115, 1b); the HOST rows REQ-POS-811, REQ-SCOPE-111, -310 and REQ-SEC-101 on LV-03, bound to the composed run's build and stores (SR-03; T102, T121); the CI row REQ-SEC-500 on LV-11 by CI-11b (T106; T121); the HOST row REQ-ARCH-1203 on LV-12 at GATE-LIVE-1 (T120, 1b), with LV-03 for macOS and LV-14 for the Windows refusal, held and not blocking exit while Linux is unclaimed (REQ-ARCH-1502 (2)). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — ADRs: SD-090, SD-091, SD-093, SD-094 and SD-189; the OQ-07 #3 reading (admission records; mid-run changes refused); the support-statement typing (gap MAP-MC G5); the REQ-POS-503 clauses implemented from the A-AC text (gap MAP-F G-5). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-1005
REQ-ARCH-1203
REQ-POS-503
REQ-POS-604
REQ-POS-605
REQ-POS-623
REQ-POS-811
REQ-SCOPE-111
REQ-SCOPE-310
REQ-SEC-101
REQ-SEC-107
REQ-SEC-112
REQ-SEC-500
REQ-SEC-501

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (default-on and fail-closed; no bypass by acknowledgement; the platforms rule; the credential lists), **library of parts** (`sandbox` is standalone-required; native helpers behind the exec boundary), **live-first acceptance**, **reserved strings** (`capability@2`; `capability@3` unplaced, so port exposure refuses), **secrets**, **precedence and the settled-wording table**, **out of scope** (no second remote backend, no Docker); and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-090 ExecHandle/SandboxProvider conventions, sandbox typed refusals, ProbeReport/capability record shapes; SD-091 Support statement content (declared unverified tiers; Windows refusal) filling F-7's platformsClaimed; SD-093 Credential path lists credential-stores@1 and credential-files@1 as data; SD-094 Narrow-only layering for sandbox policy and manifests; SD-189 Public ExecHandle crash and timeout seam (INJ-01f; kill at a boundary).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-150, SD-151 (T2); SD-024, SD-026, SD-175 (T3); SD-032 (T9); SD-034 (T10); SD-193 (T11); SD-015 (T16); SD-183 (T17); SD-048 (T19); SD-111 (T31); SD-068 (T37).
- **Anchors to re-confirm at build time:** S1:513–524; X3r1:1226; X4:945; P5:706; P6:767, :786; P7:684; A1:695; A4:577.
- **Open questions and gaps:**
  - OQ-07 #3 (answered, no amendment): operator-layer settings recorded only through admission records; mid-run changes refused; ADR here.
  - OQ-22 (answered A, no amendment): a Windows-runner start failure is recorded as "refusal unverified" (AC7).
  - Gap MAP-F G-5 (class 2): REQ-POS-503's run-end clause is superseded by the design (SR-11); its other clauses are implemented from the A-AC text, with an ADR.
  - Gap MAP-MC G5 (class 2): the support statement typed as `RoundOneExit.platformsClaimed` plus a docs entry; ADR.
  - Gap MAP-MC R5 (class 1): REQ-SEC-112 is a typed refusal in both branches (INJ-04f; REQ-ARCH-1500).
  - Gap MAP-MC R6 (class 1): `SandboxProfile` (T11) and `ExecHandle` (T10) types precede this ticket.
  - Coordinator ruling (plan revision 4, B-11): T61 owns the local process-group `ComputeFence` (SD-097); this ticket keeps only T9's seam and a fake.
