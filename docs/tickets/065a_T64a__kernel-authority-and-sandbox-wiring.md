# T64a — Kernel authority and sandbox wiring

- **Sequence:** 65a of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T64
- **Run:** `implement-spec spec=docs/tickets/065a_T64a__kernel-authority-and-sandbox-wiring.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1200 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate)

## Goal

Take the authority and sandbox half of T64, which the coordinator split at that seam on 2026-11-18, after T64's plan check sized the whole ticket at about 1,725 changed lines against its 900. This ticket makes the kernel hold no authority and run every command through the sandbox:
- the two admission refusals that need the probe and the decision point;
- every effect through `DecisionPoint`, and every command through `ExecHandle` with its `Authorization`;
- the kernel halves of the sandbox and layering checks;
- the minimal C0 read-only and plan mode of Amendment 1 (A-11), with its ADR;
- the property evidence for REQ-POS-221, and standalone `authority`'s answer for a tool with no policy;
- the kernel halves of five owed wiring rows.

Each acceptance criterion moved here is cited from T64's contract as `T64 ACn (moved)`, never restated. The checks that need the kernel, `authority`, the macOS backend and the ledger in one run are recorded `engineered` here and owed to T94's composition (this ticket's deliverable 3 and AC8; D-T64a-1). The kernel's graph row lets it import only `contracts`, `budget`, `context` and `tools`, and the first composition of the kernel with `authority`, the macOS backend and the ledger is T94's.

This ticket was inserted at run time after T64. Re-confirm every file, symbol and line below at build time, against the tree T64 leaves.

## Load (read these — do not re-read others)

- **The split's records** (gitignored work files, in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256):
  - T64's plan check, `docs/planning/work/BUILD/inserts/T64a/T64-plan-check.md`, SHA256 `a7443df5c041c72f51050130aff3193e981cf684a045786c453cbdf21d8fa8da`: its deliverables D1, D6, D7 and D8, its row table, and "Where the composed checks run";
  - the coordinator's ruling, `docs/planning/work/_coordinator/2026-11-18-T64-ruling-1.txt`, SHA256 `5942205490974493988a7e8482d36304e30752e204bb9b242fec3d0d0df9c455`: its "MOVES TO T64a" and "NOTED TO T94 (and T78)" lists;
  - the coordinator's ruling on this insert, `docs/planning/work/_coordinator/2026-11-18-T64a-ruling-1.txt`, SHA256 `1458017cb21c22de717dab9e5025d98294720ad46a4f917aecabedb972948f07`: D-T57-5's kernel half is T65's.
- **T64's contract** ([`065_T64__kernel-admission-and-budget-enforcement.md`](065_T64__kernel-admission-and-budget-enforcement.md)), with its dated amendment note:
  - the text of AC1, AC2, AC7, AC8, AC9, AC10, AC11, AC13, AC14 and AC15;
  - deliverables 1, 6, 7 and 8;
  - its Notes' open questions on OQ-02, OQ-03, OQ-04, gap MAP-HAR R-KRN126 and SR-11.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum). Read each id's body row, its section's part table and its Appendix A index row:
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-126](../2_canonical_spec.md#req-req-krn-126), [REQ-POS-106](../2_canonical_spec.md#req-req-pos-106), [REQ-POS-209](../2_canonical_spec.md#req-req-pos-209), [REQ-POS-221](../2_canonical_spec.md#req-req-pos-221), [REQ-POS-323](../2_canonical_spec.md#req-req-pos-323), [REQ-POS-408](../2_canonical_spec.md#req-req-pos-408), [REQ-POS-411](../2_canonical_spec.md#req-req-pos-411), [REQ-POS-1303](../2_canonical_spec.md#req-req-pos-1303), [REQ-POS-1306](../2_canonical_spec.md#req-req-pos-1306);
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-151](../2_canonical_spec.md#req-req-dx-151);
  - the design rows of the SR-11 records: [REQ-ARCH-1500](../2_canonical_spec.md#req-req-arch-1500), [REQ-SEC-112](../2_canonical_spec.md#req-req-sec-112), [REQ-SEC-104](../2_canonical_spec.md#req-req-sec-104) and [REQ-SEC-210](../2_canonical_spec.md#req-req-sec-210);
  - for the boundary with T65 only: [REQ-KRN-122](../2_canonical_spec.md#req-req-krn-122) and [REQ-POS-118](../2_canonical_spec.md#req-req-pos-118).
- **Spec sections:**
  - [§9.6](../2_canonical_spec.md#s9-6), the section text above its table;
  - [§2.5](../2_canonical_spec.md#s2-5) invariant 2 (current authority);
  - [§3.4.1](../2_canonical_spec.md#s3-4-1) (INJ-04f);
  - [§3.4.2](../2_canonical_spec.md#s3-4-2), and `leg-amendments-r1.csv`'s conditions HOST-01j, HOST-03a, HOST-03d and HOST-09f (HOST-09f as the 2026-11-12 erratum re-targets it).
- **Amendment 1** (`docs/2_canonical_spec_artifacts/a1-amendment-record.md`):
  - R30b/R30a (REQ-POS-1306; items A-07 and A-11) and E001/E002, which place A-11's ADR in T64;
  - R31b/R31a (REQ-POS-408, item A-08);
  - R24b/R24a (REQ-POS-1303 re-placed HOST, A-07);
  - X05 (HOST-09f re-targeted).
- **Design-note anchors the rows cite** (re-confirm at build time): K1:1432; U1:1399; P1:643; P2:925, :943; P3:1029; P4:993, :1002; P11:691, :694.
- **`DEFERRALS.md` rows:**
  - this ticket's: D-T48-3, D-T49-4, D-T55-6, D-T56-5 and D-T61-4, each with its dated notes, and D-T43-9 for the guard's sandbox-time charge (deliverable 2);
  - for the boundaries only: D-T57-5 (its kernel half is T65's), and D-T46-7, D-T58-5, D-T62-4 and D-T63-3 (T94's, with T78).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout, /Users/stevenvitali/Heniochos): the sections for T46, T48, T49, T51, T54, T55, T56, T61, T62 and T63, and T64's.
- **Code** (re-confirm at build time):
  - `packages/kernel/` as T64 leaves it: `src/kernel.ts`, `src/seams.ts`, `src/table.ts`, `src/index.ts`, `src/admission.ts`, and `test/support.ts`, `test/admission.test.ts`, `test/budget.test.ts`, `test/guards.test.ts`; ADR-220;
  - the run's `decide`, `effects` and exec seams (T51's `RunEnv`, in contracts);
  - `contracts/compute`'s probe types (`ProbeReport`, `PREREQUISITES`; T49 moved them there);
  - testkit's seam fakes (SD-047), `createStandInAuthority` and `AUTHORIZATION_VECTORS`;
  - tools' `effectClassToolset`;
  - `packages/authority/src/` `admit.ts`, `enforce.ts` (`EnforcementBackend`), `point.ts` and `presets.ts`;
  - `packages/sandbox/src/macos/backend.ts` (`MacosBackendConfig.variant`), read only for the composition's variant pick;
  - `packages/sandbox/test/macos/cases.ts` (`LOCAL_CASES`), `test/macos/environment.test.ts` and `test/macos/probe.test.ts`, and `test/layers.test.ts`, `test/admission.test.ts` and `test/handle.test.ts`;
  - for AC2: the committed `api/*.api.json` reports and the LV-11 registry (`tooling/lv11/registry.mjs`).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions`: the OQ-03 and OQ-04 answers, the SR-11 records for REQ-POS-323, REQ-POS-408 and REQ-POS-1303, and the A-AC co-location.
- **Earlier tickets:** T11 (SD-035 `DecisionPoint` and `capability@2`); T18 (SD-047, the seam fakes); T46 (SD-090, the sandbox conventions and the probe report); T49 (SD-112 `createAuthority` and admission); T51 (SD-126, the handling table); T54 (the effect-class filter); T55 (SD-114 `decide` and the `Authorization` brand); T56 (SD-116, the presets); T61 (the read-only-workspace variant and the backend cases); T64 (SD-128 and the admission it lands).

## In scope — deliverables

1. **The probe and dependency refusals** (T64 deliverable 1, its REQ-KRN-126 and REQ-POS-221 halves). `contracts/compute` has no seam that carries a probe: the probe lives on `authority`'s `EnforcementBackend.probe` (enforce.ts:48–51), and `admit` already probes. So the kernel reads the probe's outcome through D-T49-4's admission seam, typed by `contracts/compute`'s `ProbeReport`, and never imports `sandbox` or `authority`. HOST-03a's seam names a testkit seam fake (SD-047) whose probe reports none, and testkit has no probe fake at 03fd67f. So testkit gains one, and the kernel suite uses it. The fake is structurally an `EnforcementBackend` (enforce.ts:48–51) over contracts types; the composition's sandbox-slot binding for HOST-03a's live cell stays T94's and T102's, reusing its probe. The probe-none refusal and D-T49-4's seam are one admission step, never a second probe. A command-requiring run declares `requires.tools: "exec"` (sources/strategy.ts:62); this ticket adds no `requires` member, which is T64's. The probe-none and bounds refusals join T64's admission order after its requirement and unpriced checks and before the closure, which stays last. Each ends the header as T64's refusals do, with no `authority.grants.bound` committed. AC1's probe-none fixture binds a tool dispatch and an exec stand-in, so T64's `tools` and `exec` requirements pass, and its fact is T51's `sandbox.probe_none` (table.ts:64). (REQ-KRN-126, REQ-POS-221)
2. **No authority in the kernel** (T64 deliverable 6). T64 counts tool time through `tick` before each decision (kernel.ts:406–407), and checks the batch's tool-call total and admits each call before dispatch (kernel.ts:369–376); these stay ahead of the decision point, unchanged. T64 charges no sandbox time (kernel.ts:288), so this ticket passes each command's `ExecCompletion.ms` as `onToolOutcome`'s `measured.sandboxMs` (budget guard.ts:86, :421). `CallOutcome` carries no duration (contracts generated/types.ts:7552), so the kernel reads each command's completion on the exec path it hands the dispatch. T51's table ends only a host seam's fault, with cause `subject` (table.ts:68); a faulting decision point takes its own fact class, ending `failed/seam_fault` with cause `infrastructure` (REQ-DX-151), recorded in the seams ADR. AC3's ask clause bars no other row. (REQ-KRN-126, REQ-DX-151)
3. **The sandbox and layering checks, split by where their evidence lives** (T64 deliverable 7; T64 AC8, AC9 and AC11's shell clause). Each clause is met in three parts:
   - its kernel half, here, in the kernel suite over stand-ins (AC4, AC5, AC7);
   - its part half, already fixture-verified by its own landed ticket, which this ticket cites and does not repeat;
   - its composed half, recorded `engineered` and owed to T94 through D-T64a-1 (AC8).

   | clause (T64 AC) | kernel half (here) | part half (landed; re-confirm) | composed half (D-T64a-1) |
   |---|---|---|---|
   | AC8: network denied; reads outside the workspace and allow-list denied; host environment absent | every command reaches `ExecHandle`; the kernel builds no profile, and no `ExecRequest.environment.allowlist` it builds copies the host environment | T61 `ac1.network-broker-port-only`, `ac9.read-outside-preset-is-the-ask-deny`, `ac1.credential-lists-unreadable`; `test/macos/environment.test.ts` | the kernel's command under the compiled profile on the real backend |
   | AC8: no usable runner refuses the command; each execution records full or partial enforcement | AC1's probe-none refusal | T46 `checkProbe`, `test/admission.test.ts`, `test/handle.test.ts`; T61 `test/macos/probe.test.ts` | each execution's enforcement recorded on the run through the bound recorder (D-T46-7) |
   | AC8: a workspace or project layer cannot widen | the kernel merges no settings or policy layer itself | T46 `resolveSettings` (`test/layers.test.ts`); T30's `widening_layer`; T48's `narrowWorkspace` | a widening layer read by the composition's policy-file reader (SD-200), refused |
   | AC8: a run-outside-the-sandbox request is refused with a typed reason on the run, with and without a per-call grant | no exec path outside `ExecHandle`; the refusal is the call's typed outcome on the run; the exec stand-in sees no command, with and without a grant in the stand-in authority | T46's weaker-mode refusals, recorded first (ADR-179) | the sandbox's own refusal recorded on the run (D-T46-7) |
   | AC8: sandbox configuration cannot re-enable a policy-denied tool | the tool set comes from policy and effect class, never from sandbox settings | T55's `decide` | the composed run's tool set under a permissive sandbox setting |
   | AC9: the protected set denied and `git commit` succeeding under the composed profile | the kernel holds and builds no sandbox profile; the admission seam returns the kernel no profile; authority's compiled profiles reach the sandbox inside the composition (D-T49-4; AC5's static check) | T61 `ac2.protected-paths-and-git` (its `PROTECTED` constant copies T49's set); T49's compile | authority's compiled profile rendered and enforced by the real backend in one run |
   | AC11: a shell write denied by the read-only-workspace profile | the run's mode is recorded and handed to the composition's sandbox binding, which picks `MacosBackendConfig.variant` from it (D-T61-4) | T61 `ac2.read-only-workspace-variant` | the composition's variant pick, and HOST-03d's joint observation |

   (REQ-POS-106, REQ-POS-209, REQ-POS-411, REQ-POS-323, REQ-POS-408, REQ-POS-1306)
4. **The minimal C0 read-only and plan mode** (T64 deliverable 8; Amendment 1, A-11), through tools' `effectClassToolset` (the kernel's `tools` edge), and the run's mode recorded and handed to the composition's sandbox binding, which picks the variant (D-T61-4). The mode's input and record need a contracts member; take an additive form if one holds (T64 ruling 1, rule 4); ADR-220 found none for a member on `RunHeader`, `RunCreatedBody` or the strategy-bound body, so otherwise size the move breaking as T64 did (contracts 0.29.0, every peer range from `^0.28.0`, `CONTRACTS_MAJOR` and the reference literal), and record the choice in the A-11 ADR. The A-11 ADR relates the mode to `RunAdmission.selection`'s sandbox preset (D-T56-5), and says whether `read-only@1`'s forbid or the read-only-workspace profile denies HOST-03d's shell write. This ticket writes the A-11 ADR. (REQ-POS-1306)
5. **REQ-POS-221's property evidence** (T64 AC2). A tooling check over the committed API reports, registered on LV-11. (REQ-POS-221)
6. **Standalone `authority` with no explicit policy** (T64 AC10), in authority's own suite, with no kernel. (REQ-POS-1303)
7. **The kernel halves of five owed rows.** The plan check's row table names each half; the composition half of every row stays T94's.
   - D-T48-3: a materialise hook, awaited before a placement's first command.
   - D-T49-4: an admission seam that sets `RunHeader.grantsBound` and commits `authority.grants.bound` in the header group. Admission also checks `GRANTS_BOUND_LIMITS` (contracts) before that group commits. T56a's contract names that check T64's (its Out of scope; chain notes, T55). `admit` already bounds `presets` (admit.ts:180) and refuses standing imports (ADR-209), so the gap is `policyDigests` and `admissionOutcomes`. The check goes at the kernel's header seam, before the header group commits. The run writer admits an `authority` producer for it, as D-T61-4's admits `sandbox`.
   - D-T55-6: each proposal carries the command and the facts `createDecisionPoint` reads.
   - D-T56-5: the decision context comes from an injected provider.
   - D-T61-4: the run writer admits a `sandbox` producer for the fence recorder's `sandbox.fence.applied`, through a per-run sink the composition binds `MacosBackendDeps.record` to (backend.ts:55–56), the one sink D-T46-7's recorder also binds. The run's mode is recorded and handed to the composition's sandbox binding, which picks the variant.
8. **Records.**
   - The A-11 ADR (T64 AC15, moved), and the PR's A-08 note on REQ-POS-408.
   - The ADR for the kernel's authority and sandbox seams (Notes).
   - The SR-11 records of T64 AC8 and AC10.
   - The leg-closure rows (T64 AC13, moved).
   - D-T64a-1.
   - A dated note on each row of deliverable 7.

## Out of scope

- **Everything T64 keeps:**
  - AC1's requirement branch, AC3 to AC6 and AC12;
  - AC13 and AC14 for its rows;
  - the SD-128 and G-4 ADRs;
  - the kernel halves of D-T9-5 and D-T43-9, except D-T43-9's sandbox-time charge (deliverable 2).
- **The ask path's wait.** T65 holds an approval wait as the durable `awaiting_decision` state and suspends the run (T65 deliverable 5 and AC7; REQ-KRN-122, REQ-POS-118). That is also D-T57-5's kernel half, which the coordinator's ruling of 2026-11-18 on this insert (`2026-11-18-T64a-ruling-1.txt`) places with T65. Here, an `ask` never dispatches its effect.
- **The composition halves.** Those of the five rows of deliverable 7, and D-T46-7, D-T58-5, D-T62-4 and D-T63-3, are T94's. `resumeApprovals` at resume is T78's. The composed run of deliverable 3 is T94's (D-T64a-1).
- **The parts' mechanisms:**
  - `decide`: T55;
  - `createAuthority` and its compile: T49;
  - the effect-class derivation: T54;
  - the macOS profile, variant and probe: T61;
  - presets: T56;
  - the sandbox core: T46;
  - stage A: T57, and the mediator: T62;
  - the revalidator: T63.
- **Other kernel and tool work:**
  - the `shell` tool and its classifier: T69 (D-T56-6);
  - the kernel binder: T90;
  - REQ-KRN-424's fuller read-only and plan rules: C1.
- **The live closures:**
  - LV-01: T101 at GATE-LIVE-0, then T121;
  - LV-03: T102, then T121;
  - LV-09: T118, in 1b;
  - LV-11: T106, then T121.

## Acceptance criteria

- [ ] AC1 — T64 AC1 (moved): its probe-none branch and its component-dependency branch, through the kernel's public run start and admission. (REQ-KRN-126, REQ-POS-221) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T64 AC2 (moved), through deliverable 5's check. In its own test, a seeded export that yields a capability outside `authority` fails the check. (REQ-POS-221) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T64 AC7 (moved), in the kernel suite over testkit's seam fakes and `createStandInAuthority`, with `AUTHORIZATION_VECTORS`. An `ask` dispatches nothing: no command reaches the exec stand-in, and the fact is the handling table's `authority.ask` (`await_decision`); until T65 builds that wait, its interim handling uses only existing `CallOutcome`, `TurnOutcome` and terminal values, adds no kind or table row, and the seams ADR records it for T65 to replace; a command's `ExecCompletion.ms` reaches the guard as `sandboxMs`, and a run over its `sandbox_ms` ceiling ends `budget_exhausted` on `sandbox_ms`. (REQ-KRN-126, REQ-DX-151) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T64 AC8 (moved), its kernel half: each clause's kernel column in deliverable 3's table, in the kernel suite. That includes a run-outside-the-sandbox request refused with and without a recorded per-call grant, with no command reaching the exec stand-in. The PR records AC8's SR-11 superseded clauses with both ids. (REQ-POS-106, REQ-POS-209, REQ-POS-411, REQ-POS-323) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — T64 AC9 (moved), its kernel half: the kernel holds and builds no sandbox profile: `heniochos/exec-request@1` carries none, the admission seam returns the kernel no profile; authority's compiled profiles reach the sandbox inside the composition (D-T49-4), and a static check fails if kernel code names `SandboxProfile` or reads or writes a profile's write, deny, network or environment fields. (REQ-POS-408) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — T64 AC10 (moved), in authority's suite, with its SR-11 record in the PR. (REQ-POS-1303) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — T64 AC11 (moved), its kernel half. A run admitted in read-only mode, and one in plan mode, gives the model client no tool above `observe`, through `effectClassToolset`. The run's mode is recorded and handed to the composition's sandbox binding, which picks `MacosBackendConfig.variant` from it (D-T61-4); the variant's effect is T61's `ac2.read-only-workspace-variant`, its composed pick D-T64a-1's. A mode built only from a command blacklist or prompt text fails the test. (REQ-POS-1306) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The composed half of each clause in deliverable 3's table is recorded `engineered`, never `fixture-verified`, and neither REQ-POS-209 nor REQ-POS-1306, nor any composed cell, is reported met. The cells marked D-T46-7 close with that row.
  - The run ledger and the PR cite each part half's landed evidence, re-confirmed by name in the final gate's sandbox suite.
  - The worker opens D-T64a-1 at close:
    - kind V;
    - item: the composed fixture run of T64 AC8's, AC9's and AC11's clauses, moved to T64a, with HOST-03d's joint observation;
    - why: `kernel` imports only `contracts`, `budget`, `context` and `tools`, and the first composition of the kernel, `authority`, the macOS backend and the ledger is T94's `LiveCoreComposition`. REQ-POS-209 and REQ-POS-1306 are fixture-verified at their own layer (spec:3039, :3078), so neither is met before this run;
    - unblocked by: `T94 · trigger: T94 · owner: the T94 worker`;
    - how to verify: T94's composed run with a scripted model observes every composed cell of the table not marked D-T46-7;
    - proxy now: the kernel halves (AC4, AC5, AC7) and the cited part halves, fixture-verified;
    - status: OPEN.

  The live closure stays with the leg rows of AC11. *(agentic · layer: engineered)*
- [ ] AC9 — T64 AC14 (moved), its four cells:
  - HOST-01j, as AC3's fault branch;
  - HOST-03a, as AC1's probe-none branch, over deliverable 1's testkit probe fake, the seam the condition names;
  - HOST-03d, as AC7, with its joint observation in D-T64a-1;
  - HOST-09f, as AC6.

  The live conditions are owed to T101, T102, T118 and T121. (REQ-DX-151, REQ-KRN-126, REQ-POS-1306, REQ-POS-1303) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Each kernel half of deliverable 7 has a test that fails if the half is removed. That includes a command attempted before the materialise hook returns, and a `grantsBound` body over a `GRANTS_BOUND_LIMITS` bound refused in its header (`start: { refused }`), with no `authority.grants.bound` committed: refused `refused/definition_invalid` with code `bounds_exceeded`, as `admit` refuses an over-bound `presets` (admit.ts:100, :180). Each of the five rows gets a dated note: its kernel half is met, with the evidence, and its composition half stays OPEN for T94. D-T43-9 gets one for the sandbox-time charge (deliverable 2). *(deterministic · layer: fixture-verified)*
- [ ] AC11 — T64 AC13 (moved), for this ticket's rows only:
  - REQ-DX-151 on LV-01;
  - REQ-KRN-126, REQ-POS-106, -323, -408 and -411 on LV-03;
  - REQ-POS-209 and -1306 on LV-03 at both gates;
  - REQ-POS-1303 on LV-09 at GATE-LIVE-1;
  - REQ-POS-221's LV-11 re-read (T64 AC2; T106, then T121).

  Each closing leg and leg ticket is as T64 AC13 states. The PR and the `BUILD_INDEX.md` row record them, and a `DEFERRALS.md` row is opened at close for each. *(agentic · layer: engineered)*
- [ ] AC12 — T64 AC15 (moved), its A-11 ADR. It notes that the amendment record places the ADR in T64 and that it lands here by the 2026-11-18 ruling. The PR also carries AC15's A-08 note on REQ-POS-408. The worker also writes the seams ADR named in Notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-151
REQ-KRN-126
REQ-POS-106
REQ-POS-209
REQ-POS-221
REQ-POS-323
REQ-POS-408
REQ-POS-411
REQ-POS-1303
REQ-POS-1306

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **enforced safety by default**: fail closed when enforcement cannot be established; current authority; no bypass by acknowledgement;
- **library of parts**: the kernel is an optional composition, and it binds no part it cannot import;
- **one ledger identity**;
- **live-first acceptance**: no composed or live layer is claimed from stand-ins;
- **reserved strings**: `capability@2`, and the refusal and failure codes exactly;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** the kernel's authority and sandbox seams (consumers T90, T94): the probe outcome through the admission seam, the header and admission seam, the materialise hook, the decision-context provider, the fence sink, the mode, and the injected tool registry `effectClassToolset` filters (tools effect.ts:58; `KernelDeps` has none, kernel.ts:86–102).
- **Amendment 1 ADR owned:** A-11 (OQ-04). Record entries E001, E002 and R30 place it in T64, and it lands here by the coordinator's ruling of 2026-11-18.
- **Shared decisions consumed:** SD-035 (T11); SD-047 (T18); SD-090 (T46); SD-112 (T49); SD-126 (T51); SD-114 (T55); SD-116 (T56); SD-128 (T64).
- **Open questions and gaps, as moved from T64:**
  - OQ-03 item 2 (REQ-POS-209) is met here as an extra AC (AC4, mechanism T61). Item 3 is A-08 on REQ-POS-408 (AC5, AC12).
  - OQ-04 is A-11 (AC7, AC12).
  - OQ-02 defines the HOST-01j, HOST-03a, HOST-03d and HOST-09f cells (AC9).
  - Gap MAP-HAR R-KRN126 is defined by HOST-03a (AC9).
  - SR-11 records: REQ-POS-323 against REQ-SEC-112 and REQ-ARCH-1500, and REQ-POS-408's `allow` mode against REQ-ARCH-1500 (AC4); REQ-POS-1303 against REQ-SEC-210 (AC6).
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps these ten ids at T64. This ticket stamps them, and the validator's ten `reqindex` warnings fall on this file.
- **Size.** The estimate is about 1,040 changed lines, about 1,065 if contracts sizes breaking: the plan check's items for this half (about 920; it says about 910), plus about 40 for the `GRANTS_BOUND_LIMITS` check, about 40 for testkit's probe fake, about 20 for the mode's contracts member and about 20 for sandbox time, +about 25 if contracts sizes breaking (the plan check's D2 figure). If this ticket's own plan check sizes it over the budget, the cut is at the placement seam. A further insert would take T64 AC9's and AC11's kernel halves, the A-11 ADR, HOST-03d, and the kernel halves of D-T48-3 and D-T61-4. This ticket would keep the effect path, the refusals, AC8's kernel half, AC2, AC10 and the other three rows.
- **D-T64a-1** is opened by this ticket's worker. Its id is fixed here so that T94's worker and the coordinator can find it.
- **Why this is an insert.**
  - T64's plan check sized the ticket at about 1.9 times its budget, on a subagent run that cannot compact.
  - The coordinator accepted the plan check's split at the authority and sandbox seam.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
