# T78a — Engine resume and unpark, the store kill and the no-Harness-store check

- **Sequence:** 79a of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T78
- **Run:** `implement-spec spec=docs/tickets/079a_T78a__resume-unpark-methods-and-store-kill.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 400 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes the three parts of T78 that sit outside the kernel loop. The coordinator split T78 at the engine and ledger-store seam on 2026-11-25. T78's plan check had sized the whole ticket at about 1,780 changed lines raw (about 2,490 with the build's 40% margin). That was against its 990-line budget read at 1.75 times (about 1,730), and the proceed line of about 2,080. This ticket:
- binds `runs/resume` and `runs/unpark` into `createEngine` on T77's registry and router, with receipts and `operationId` replay. The handlers wrap the kernel's resume and unpark entry points and its typed refusal of a resume on a closed run, which T78 exported (ADR-260 decision 2);
- runs the SIGKILL with a commit group held open in the ledger suite, through the SQLite store's existing fault hook, and re-confirms T24's durability setting against REQ-POS-206;
- adds the whole-tree graph and static check that no Harness-plane package keeps a durable store;
- writes its ADR.

Each item moved here is cited from T78's contract, as `T78 deliverable n (moved)` or `T78 ACn (moved)`, and never restated. This ticket changes no landed body, schema or kind table, no kernel behaviour and no ledger store code (deliverable 5).

This ticket was inserted at run time after T78. The lines cited below are at 4c97c94, T78's close. Re-confirm every file, symbol and line at build time.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T78's plan check, `docs/planning/work/BUILD/inserts/T78a/T78-plan-check.md`, SHA256 `e47676557b8dac2b0588675c12104ef119d77eec942d91d19a3b623ba2644fa7`: its items 1, 5 and 6 and its proposed cut;
  - the coordinator's ruling 1 for T78, `docs/planning/work/_coordinator/2026-11-25-T78-ruling-1.txt`, SHA256 `2c1bf2bc32579cc5adfe164702f8fd193dc452dc0a60810b37ab435a5b208b2b`: its "MOVES TO T78a" list, "THE SEAM" and "RULES FOR THE SPLIT";
  - ruling 2 for T78, `docs/planning/work/_coordinator/2026-11-25-T78-ruling-2.txt`, SHA256 `aeff0949e25d871f813088147f50b0bff1503d7eecee7e5aa4c756036f5e34d1`: deliverable 4's last clause, REQ-POS-405's park clause, and the legs of the split rows;
  - ruling 3 for T78, `docs/planning/work/_coordinator/2026-11-25-T78-ruling-3.txt`, SHA256 `ab3c7db838d311cc445753de9485d7557ea9f31cfe80a57a3d7cd5789069cbfa`: the evidence for REQ-POS-405's parts;
  - ruling 0 for T78a, `docs/planning/work/_coordinator/2026-11-25-T78a-ruling-0.txt`, SHA256 `550f487804ae4123713325c53e764c7abefcc128265db8bc26276d3eb7eaac12`: the drafter's four points, the budget and the index form.
- **T78's contract** ([`079_T78__kernel-durability-and-resume.md`](079_T78__kernel-durability-and-resume.md)), with its dated notes:
  - deliverable 5, deliverable 4's last clause (the store's durability asserted against T24), AC1's clause "a graph and static check finds no Harness-plane durable store", AC5, AC6, and AC7 and AC8 for this ticket's rows;
  - for the boundary only: deliverables 1 and 2, AC1's other clauses and AC2.
- **What T78 landed** (at 4c97c94; re-confirm each by name):
  - ADR-260 decision 2, which names `Kernel.resume`, `Kernel.unpark` and `Kernel.replay`, their exits, and the closed-run refusal `resume_refused { code: "closed" }` (ruling 1, seam item 1);
  - the kernel's injected resumer type, `ResumePort` (`packages/kernel/src/resume.ts:63–70`), which has no `cancel`, and T78's stand-in of it, `standInResumer` (`packages/kernel/test/resume-support.ts:28–32`);
  - `docs/build/pr/T78.md` and `docs/build/runs/T78.md`, which list the items moved here (runs/T78.md:96) and the evidence for REQ-POS-405's parts (pr/T78.md:39–59; runs/T78.md:129–149);
  - D-T78-1, T78's leg-closure row in `DEFERRALS.md`, which names REQ-KRN-131 and REQ-ARCH-101 as parts.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-131](../2_canonical_spec.md#req-req-krn-131), [REQ-POS-206](../2_canonical_spec.md#req-req-pos-206) and [REQ-POS-405](../2_canonical_spec.md#req-req-pos-405);
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-101](../2_canonical_spec.md#req-req-arch-101);
  - for the boundary only: [REQ-DX-204](../2_canonical_spec.md#req-req-dx-204) (T77's: the `operationId` on the event the operation produces) and [REQ-RUN-406](../2_canonical_spec.md#req-req-run-406) (T41's: the park, and an unpark by a principal or operator).
- **Spec sections:**
  - [§9.6](../2_canonical_spec.md#s9-6): the section text above its table, and its engine method inventory, which has the `runs.resume` and `runs.unpark` rows and the paragraph on the C0 resume path below them;
  - [§2.1](../2_canonical_spec.md#s2-1)'s runtime/harness seam and [§9](../2_canonical_spec.md#s9)'s opening paragraph (Harness parts keep no private durable state);
  - [§3.4.2](../2_canonical_spec.md#s3-4-2), and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` rows INJ-02p (line 26) and INJ-02i (line 19).
- **Design anchors** (re-confirm at build time):
  - the rows' anchors: K1:1437, P2:922, P4:983 and A3:747;
  - the methods: U2:190–191 (§9.6 cites :189–190) (`docs/design/U2_reference_agent_cli.md`);
  - R4:263, :357, :405 and :444 (`docs/design/R4_recovery_fork_replay.md`): who resumes, `unpark`'s signature, the parked state's exit, and resume and unpark as principal or operator actions.
- **ADRs:**
  - ADR-260 (T78's kernel durability and resume): decision 2, the resume seam, and decision 3, the driver stops;
  - ADR-256 (the engine registry, router and receipts): decisions 4, 5, 7 and 11, and its Consequences;
  - ADR-161 (the resumer): decisions 3 and 6;
  - ADR-115 (the chain and `verify`), ADR-116 (the SQLite store: its open settings, its transaction and fault hook, and "Fsync per batch") and ADR-117 (`durableCommit`);
  - ADR-118 (the run lease and takeover);
  - ADR-047 (T8's graph rules);
  - ADR-214 (the whole-tree bound and its closed list).
- **Code** (at 4c97c94; re-confirm at build time):
  - `packages/kernel/src/engine.ts`:
    - `EngineDeps.methods` (:67–74) and `createEngine` (:115);
    - the mutation path (:229–282): with no handler, `unavailable` and `feature_unavailable`; a handler's `refused` answer becomes `refused-before-mutation`; an `accepted` answer becomes the receipt; a throw becomes `outcome-unknown`;
    - the operation id's lock, held while the handler runs (:388–398).
  - `packages/kernel/src/kernel.ts`: `KernelExit` (:333–344), `Kernel.resume`, `unpark` and `replay` (:355–359, :2493–2501), `resumeRun` (:2325), with its refusals before the resumer (:2338–2351) and after the takeover (:2387–2414), and `KernelRunHandle` (:347) with `cancel` (:2462).
  - `packages/contracts/src/engine/registry.ts:191–206`: `runs/resume` and `runs/unpark`, with action `run.control`, errors `engine/not_found` and `engine/conflict`, and `rpc-only` routes.
  - `packages/contracts/src/sources/engine.ts`:
    - the two methods' params and results (:190–197);
    - `EngineMutationResultSchema` (:95–116), whose refused class carries a `Refusal` with its `code`.
  - `packages/contracts/src/run/vocabulary.ts:246–253`: `RESUME_REFUSALS`.
  - Bodies:
    - `packages/contracts/src/sources/bodies.ts:130–143`: `RunResumedBodySchema`, which has no member for an operation id;
    - `packages/contracts/src/sources/run.ts:555–561`: `RunUnparkedBodySchema`, `{ by, operation }`, with no member for a reason;
    - `run.ts:592–616`: `LeaseRequestSchema` and `TakeoverRefusalSchema`.
  - `packages/effects/src/resume.ts:899–915`, read only. This is T41's `unpark`: `run_unknown`, a closed run's `closed`, a recorded repeat returned with `repeated: true` and nothing appended, and `not_parked`. Its `cancel` is at :917.
  - `packages/kernel/test/engine-support.ts`: T77's stand-ins. Its receipt journal survives an engine restart, and it is D-T77-4's proxy. Also `packages/kernel/test/engine.test.ts`.
  - `packages/kernel/test/no-network.ts`: every kernel test file imports it first.
  - `packages/ledger/src/sqlite.ts`:
    - `SqliteStoreDeps.fault` (:102–107);
    - the group transaction's `BEGIN IMMEDIATE` (:686), with the hook called before each blob and record (:743, :776);
    - `runMetadata` (:133) and `localHost` (:143).
  - `packages/ledger/src/ledger.ts:285`: `RunLedger.verify`.
  - `packages/ledger/test/multiprocess.test.ts` and `test/fixtures/writer.child.mjs`: T24's and T25's child-process pattern. The child speaks JSON lines on stdout, and teardown kills every child and deletes every file.
  - Graph tooling:
    - `tooling/graph/graph.mjs`: its rules over the graph file, with `LEASE_CONSUMERS` and `LEDGER_PACKAGES` (:36–37) and `lease-outside-seam` (:174–176);
    - `tooling/graph/isolation.mjs` (:85–110): each package's manifest and import graph;
    - `tooling/test/adoption-graph.test.mjs`: the rule tests.
  - `docs/2_canonical_spec_artifacts/package-graph.csv`: its `layer` column, whose `Harness` rows are the Harness-plane packages.
  - `packages/instructions/src/files.ts:8–11`: read-only file access, the check's boundary case.
  - `packages/kernel/src/wiring.ts:257–258` and `packages/tools/src/files.ts:199`: `ExecHandle.writeFile` calls, which the check passes.
  - `tooling/test/whole-tree.mjs`: ADR-214's list rule (:1–5), the closed list (:21) and the AdoptionGraph tree case already on it (:209–216), held by `whole-tree.test.mjs`.
  - `packages/authority/src/operations.ts:16` and `:62`, read only: the recovery operations' unpark, which D-T63-3 has T94 serve behind the Engine's run-control methods.
- **`DEFERRALS.md` rows:** D-T77-4, which gets this ticket's dated note (AC6), and D-T78-1, T78's leg-closure row. For the boundary only: D-T78-4 (T94 binds the kernel's resume seam), D-T41-2 (T41's INJ-02i rows), D-T24-2, D-T25-1 and D-T63-3 (T94 serves `createRecoveryOperations` behind the Engine's run-control methods, unpark to the resumer's `unpark`).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T21, T23 (with T24 and T25), T41, T77 and T77a, and T78's once it is written.
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and T65a's (the 1.75 reading and the style gate).
- **The style guide:** `docs/contributing/style.md` (AC8).
- **Earlier tickets:**
  - T8 (SD-045; ADR-047: the graph rules and per-package isolation);
  - T21 (SD-056: the `AppendError` union);
  - T24 (SD-059; ADR-115 to ADR-117: the chain, the SQLite store and the durable profile);
  - T25 (SD-061; ADR-118, ADR-119: the lease and takeover);
  - T41 (SD-073; ADR-161: the resumer, its refusals, park and unpark);
  - T77 (SD-141; ADR-256: the registry, router, receipts and journal seam);
  - T78 (ADR-260 decision 2: the kernel's resume and unpark entry points).

## In scope — deliverables

1. **`runs/resume` and `runs/unpark` in process** (T78 deliverable 5 (moved)).
   - **The handlers.** Two handlers for `createEngine`'s `methods`, exported from `@heniochos/kernel` under a name the ADR states. Each wraps T78's exported entry point, by the name ADR-260 decision 2 gives it: `runs/resume` wraps `Kernel.resume`, and `runs/unpark` wraps `Kernel.unpark`. Neither re-implements the resumer's procedure, its park and unpark rules or its refusal order (ADR-161).
   - **Through the router.** Each runs only through T77's router. The router asks the injected authority for `run.control` with the principal as subject (ADR-256 decision 4), and a denial runs nothing.
   - **Before any mutation.** A stale `expectedHead` and an unknown run are refused with the codes the method's registry entry declares (the refusal codes `conflict` and `not_found`, the declared `engine/` codes without their prefix, in a `refused-before-mutation` result; `engine.ts:249–255`). The refusal takes the form T77's engine gives a handler's refusal.
   - **The outcome classes.** Each kernel exit or refusal gets exactly one class, and the answer never depends on when the handler reads:
     - **success, with a continued run:** the receipt names the takeover's `ledger.run.resumed`;
     - **success, with a new park:** the resume's crash-loop guard parked the run after its takeover (`effects/src/resume.ts:624–683`; the stand-in, `resume-support.ts:100–124`), and the receipt names `ledger.run.parked`;
     - **an unpark:** the receipt names the `ledger.run.unparked` that carries the call's `operationId` as `operation` and the router's principal as `by`; once that group commits, the answer is never `refused-before-mutation`, and the ADR states which record it names when a refusal, a suspension or a park follows;
     - **`refused-before-mutation`,** for a refusal that appended nothing: `held`, `not_parked`, `closed` (T78's typed refusal of a resume on a closed run), every other `RESUME_REFUSALS` value (`vocabulary.ts:246–253`), the kernel's first replay's other refusals (`kernel.ts:2338–2351`), a resumer error before its takeover (`effects/src/resume.ts:512–602`, :899–916, returned at `kernel.ts:2361–2363`), `seam_missing` (`kernel.ts:2333–2336`), as `refused-before-mutation` or `unavailable` as the ADR states, and `run_unknown` as `not_found`, with a stale `expectedHead`'s `conflict` (above). The refusal's `code` is the kernel's typed reason, unchanged, apart from `not_found`;
     - **a refusal or a resumer error after the takeover** (from `effects/src/resume.ts:633–769` through `kernel.ts:2361–2363`, or `kernel.ts:2387–2414`): never `refused-before-mutation`, and its answer names the takeover;
     - **a `suspended` exit** (`kernel.ts:2340`, :2359, :2411), answered in the form the ADR states;
     - **a kernel `unparked { repeated: true }` exit** (the resumer's own repeat, when the engine holds no receipt for the id): never `refused-before-mutation`, answered in the form the ADR states;
     - an `awaiting_decision` exit after the takeover (`kernel.ts:2416–2421`): never `refused-before-mutation`, its answer naming the takeover.
   - **Receipts.** The engine records each receipt through T77's injected journal (ADR-256 decision 5).
   - **The constraints.** The handler answers once its class is settled, and never waits for the run's exit. `Kernel.resume` and `Kernel.unpark` return a handle whose `exit` settles only when the kernel stops driving the run (`kernel.ts:333–350`), and the engine holds the operation id's lock while the handler runs (`engine.ts:388–398`). The handler leaves the run driving on its handle. The ADR states the mechanism, who holds the handle, and why the mechanism holds on T41's real procedure as well as on the stand-in. Notes' hints list facts it must survive. The ADR marks the class mapping for re-confirmation on T94's composed run.
   - **Idempotency.** `runs/unpark` repeated with the same `operationId` returns the original receipt with `replayed: true`, and the run gains no second unpark. The resumer's own repeat rule also appends nothing (T41, `resume.ts:907–911`).
   - **What the bodies cannot carry.** `ledger.run.resumed@1` has no member for an operation id, and `ledger.run.unparked@1` none for the unpark's `reason`. The ADR states where a resume's `operationId` and an unpark's `reason` are recorded at C0, given T77's journal and committed request (ADR-256 decision 5), and marks it for REC.2 against REQ-DX-204. No body gains a member: that is the stop rule's case (deliverable 5).
   - **The tests** run in the kernel suite, over `createEngine` with T77's stand-ins and T78's `standInResumer`. The kernel cannot import `effects`, so the real resumer and this engine first meet on T94's composed run (chain notes, T41).

   (REQ-POS-405, REQ-KRN-131)
2. **INJ-02i's engine branches at fixture layer** (T78 AC8 (moved), its INJ-02i branch). The case runs through the engine on a run that T78's resume path has parked, the park that T78 AC2 shows: a refused resume, the unpark and its repeat, the continued run, its close, and a refused resume of the closed run (AC2). The counter, the park record and the boot sweep's skip are T78's, T41's and T42's. The engine's `runs/cancel` is T79's. `ResumePort` has no `cancel`, so the run is closed through what T78 leaves: the kernel's own close (the resumed loop's terminal), or `KernelRunHandle.cancel` (`kernel.ts:347`, :2462). The ADR says which. (REQ-POS-405)
3. **The store kill** (T78 AC5 (moved), with deliverable 4's last clause).
   - **The kill.** It runs in `packages/ledger/test/`. A child process that the test spawns opens a SQLite store with `SqliteStoreDeps.fault` armed at a write point of a multi-record group, after at least one of the group's records is written. The hook reports the point and blocks, so the group's `BEGIN IMMEDIATE` transaction stays open, and the test kills the child with SIGKILL.
     - This is INJ-02p's mid-append branch at fixture layer.
     - Its seam is the store's existing hook, in place of the leg's wrapper on the injected SQLite dependency (ruling 1, seam item 2). So no line of `packages/ledger/src` changes.
     - The child may be a new mode of `writer.child.mjs` or a new child fixture.
   - **The checks** are T78 AC5's, on the reopened store: the partial write truncated, the chain verifying, and one exclusive writer per run (AC3).
   - **The re-confirmation** (gap MAP-HAR R-POS206). The case reads the reopened store's `runMetadata(run).settings`, which are the child's store's settings when the run's first group committed (`sqlite.ts:118–126`, :753–772), and the reopened store's own `settings()` with `durabilityOf(…).durableCommit` (:131, :170–184). The PR re-confirms ADR-116's "Fsync per batch" against REQ-POS-206's row, citing that reading.
   - **Host safety.** The case kills only a child process its own test started, by the handle `spawn` returned. It never signals a pid it did not spawn, and never runs `pkill` or `killall`. Its teardown kills every child still running and deletes every database file, as `multiprocess.test.ts` does.

   (REQ-POS-206)
4. **The whole-tree check** (T78 AC1's clause (moved)). This is a graph and static check that no Harness-plane package keeps a durable store. It runs over the real tree:
   - the `Harness` rows of `package-graph.csv`, which are the Harness-plane packages;
   - their workspace manifests;
   - each one's runtime import graph, through the inputs `isolation.mjs` already takes.

   A Harness row with no workspace package is checked on the graph file only. At 4c97c94 only `context`, `tools`, `instructions` and `kernel` have one.

   It is a rule in T8's graph tooling, run by the AdoptionGraph gate, or a whole-tree test in `tooling/test/`; the ADR names which. A new real-tree case follows ADR-214's list rule. Its finding cites REQ-ARCH-101. The ADR states what counts as a durable store. That includes at least:
   - an edge to a store package (`LEDGER_PACKAGES`);
   - a `node:sqlite` import;
   - a file-system write in runtime source (a write-capable `node:fs` or `node:fs/promises` import or call, never a method name; `ExecHandle.writeFile` in kernel `wiring.ts:257–258` and tools `files.ts:199` passes).

   It also states how `open` is treated, since `instructions`' read-only `files.ts` imports it. No existing rule's findings change. Existing cases that seed a Harness row on a store package with an exact list (`adoption-graph.test.mjs:126–148`) gain only the new rule's findings, listed in the PR. (REQ-ARCH-101, its static part)
5. **The seam with T78, and the stop rule** (ruling 1, "THE SEAM").
   - **T78 owns:**
     - the driver stops, re-fold and resume, park, the fork binding, stream recovery and in-doubt effects;
     - the resume reconciliation of D-T77a-1's kernel half, and `resumeApprovals` (D-T63-3);
     - the exported entry points this ticket wraps, and ADR-260 decision 2 naming them.
   - **This ticket adds:**
     - the two handlers and their export;
     - the store-kill case and its child;
     - the whole-tree check;
     - their tests and the ADR.
   - **It changes none of these:**
     - a landed event body, its source or its `kind-fields.json` entry;
     - the generated kind table;
     - `contracts/engine`'s registry and sources, the six generated engine artifacts and the recorded transcript (`packages/kernel/test/fixtures/engine.transcript.json`);
     - `packages/ledger/src`;
     - any kernel behaviour: T78's tests pass unchanged.
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator, before writing code around it. The likely cases are:
     - a T78 entry point that lacks what a handler needs, such as a refusal the handler cannot tell apart, so that a kernel export would have to change;
     - a member on `ledger.run.resumed@1` or `ledger.run.unparked@1` for the operation or the reason (deliverable 1);
     - a change to either method's params or result (`sources/engine.ts:190–197`), which re-records the transcript (ADR-256's Consequences);
     - a change to `packages/ledger/src`, if the fault hook cannot hold the transaction open until the kill;
     - a `package-graph.csv` row that the check would fail, since that graph is the spec's.
6. **Records.**
   - One ADR (AC7).
   - The leg-closure row and two dated notes (AC6).
   - The run ledger and the PR body record the move. The items are:
     - T78's deliverable 5, deliverable 4's last clause, AC5, AC6 and AC1's whole-tree clause;
     - AC8's INJ-02p and INJ-02i branches, and those rows' AC7 legs.

     They moved from T78 by the coordinator's rulings 1 and 2 for T78 of 2026-11-25 (`2026-11-25-T78-ruling-1.txt`, SHA256 `2c1bf2bc32579cc5adfe164702f8fd193dc452dc0a60810b37ab435a5b208b2b`; `2026-11-25-T78-ruling-2.txt`, SHA256 `aeff0949e25d871f813088147f50b0bff1503d7eecee7e5aa4c756036f5e34d1`).
   - The PR records REQ-POS-405's park clause as met at fixture layer by T78's AC2, and its other parts as Notes maps them, with this ticket as the row's stamping ticket.

## Out of scope

- **Everything T78 keeps** (ruling 1, "T78 KEEPS"):
  - deliverables 1 to 4, except deliverable 4's last clause;
  - AC1 without its whole-tree clause, AC2 to AC4, and AC8's HOST-01v branch;
  - the kernel behind the entry points this ticket wraps.
- **Earlier parts:**
  - the resumer, its refusals, park, unpark and cancel: T41 (SD-073);
  - the waits and the start-up sweep: T42;
  - the store, its settings, its chain and its fault hook: T24 (ADR-115 to ADR-117);
  - the lease and takeover: T25 (ADR-118, ADR-119);
  - the registry, router, receipts and journal seam: T77 (SD-141, ADR-256);
  - the graph rules: T8.
- **Later tickets:**
  - the other C0 methods, `runs/cancel` among them: T79;
  - the composition's binding of these handlers, the real authority, and the ledger-backed journal with its lookup by operation: T94 (D-T77-4);
  - the reference agent's resume and unpark flows: T95.
- **Later slices:** the wire forms of both methods (C1), `runs.fork` (C1), and the `operations.*` port (C1, §9.6's inventory).
- **The live closures:** LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — T78 AC6 (moved), over `createEngine` in the kernel suite (deliverable 1).
  - `runs/resume` and `runs/unpark` run in process through the router. A router spy shows authority asked for `run.control`, with the principal as subject, before each handler runs. With it denied, the handler does not run and nothing is appended.
  - A resume of a suspended run returns `success`, and its receipt names the takeover's `ledger.run.resumed`. A resume on a closed run returns `refused-before-mutation` with the code `closed`, and appends nothing.
  - A resume over an unknown its policy cannot answer (`unresolved_effects`) is not `refused-before-mutation`, and its answer names the takeover the resumer wrote.
  - With the stand-in model's next response held, `runs/resume` returns `success` before the run's exit.
  - A resume whose crash-loop guard parks the run returns `success`, and its receipt names `ledger.run.parked`, not the takeover committed before it.
  - A resume refused `held` while the holder appends is `refused-before-mutation` with the code `held`, and appends nothing.
  - An unpark of a parked run returns `success`. Its receipt names a `ledger.run.unparked` whose `operation` is the call's `operationId` and whose `by` is the principal.
  - Repeated with the same `operationId`, the unpark returns the original receipt with `replayed: true`. That holds on an engine built again over the same journal, and the run gains no second unpark. The same id with another `reason` is refused `operation_conflict` (ADR-256 decision 5).
  - An unpark of a run that is not parked is refused `not_parked`, and appends nothing.
  - A stale `expectedHead` and an unknown run are each refused before mutation with the registry's declared code, and append nothing.
  - Each `RESUME_REFUSALS` value maps to the refusal code of the same name, by one rule that a test checks over the list.
  - With either handler unbound, its tests fail: the engine answers `unavailable` with `feature_unavailable`.

  (REQ-POS-405, REQ-KRN-131) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T78 AC8's INJ-02i branch (moved), at fixture layer, through the engine (deliverable 2). The run starts parked after `maxResumesWithoutProgress` resumes without progress, by T78's resume path.
  - `runs/resume` returns `refused-before-mutation` with the code `parked`, and appends nothing.
  - `runs/unpark` returns `success`. Repeated once with the same `operationId`, it returns the original receipt with `replayed: true`.
  - The run continues to a progress fact. No effect is dispatched again across the sequence.
  - The run is closed, and its closing records are distinct from the unpark.
  - `runs/resume` on the closed run returns `refused-before-mutation` with the code `closed`, and appends nothing.

  (REQ-POS-405) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T78 AC5 (moved), in the ledger suite (deliverable 3).
  - The child, with the store's `fault` hook armed after at least one record of a multi-record group is written, is killed with SIGKILL while that group's transaction is open.
  - The reopened store's head is the last committed group's head, and none of the open group's records can be read. The partial write is truncated: the group is absent, not half-present.
  - `verify` from genesis reports `verified` over the run.
  - The run has one exclusive writer. One takeover succeeds, and a second writer on the same run is refused while the first holds it.
  - The reopened store's `runMetadata(run).settings`, the child's from the run's first group, read WAL, `synchronous` FULL and `fullfsync` on (ADR-116's open settings), and the reopened store's `settings()` give `durabilityOf(…).durableCommit` true. The PR re-confirms ADR-116's "Fsync per batch" against REQ-POS-206's row (gap MAP-HAR R-POS206).
  - The case kills only the child it started. Its teardown kills every child still running and deletes every database file.

  (REQ-POS-206) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T78 AC1's whole-tree clause (moved) (deliverable 4).
  - On the real tree, the check finds no Harness-plane durable store.
  - Each seeded violation fails it with its code at its location:
    - an edge to a store package, in a Harness row of a graph fixture and in a Harness package's manifest;
    - a `node:sqlite` import in a Harness package's runtime source;
    - a file-system write in that source.
  - `instructions`' read-only file access in `files.ts` passes, and both `ExecHandle.writeFile` calls pass, under the rule the ADR states.
  - With the rule removed, its test fails.

  (REQ-ARCH-101) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — T78 AC8 (moved), its INJ-02p and INJ-02i conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)):
  - REQ-POS-206 on LV-02 by INJ-02p (a SIGKILL with a commit group held open);
  - REQ-POS-405 on LV-02 by INJ-02i (five restarts without progress, then a resume, an unpark, a cancel and a resume on the closed run).

  At fixture layer, AC3 covers INJ-02p's branch, and AC2 covers INJ-02i's engine branches on T78 AC2's park. The live conditions are owed to T103 and T121, and AC6 records them. (REQ-POS-206, REQ-POS-405) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — T78 AC7 (moved), for this ticket's rows. These are leg closures, a record of the owed legs, closed only by the leg tickets' evidence:
  - REQ-POS-206 and REQ-POS-405 on LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1).

  The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket. The legs run later, so a `DEFERRALS.md` row is opened at close.

  The worker also adds two dated notes:
  - **On D-T78-1, T78's leg-closure row.** REQ-KRN-131's and REQ-ARCH-101's LV-02 legs stay on that row, because T78 stamped those rows' other parts (pr/T78.md, "Requirement ids"). The note names this ticket's parts and their fixture evidence (AC1, AC4).
  - **On D-T77-4.** It adds a resume's `operationId` and an unpark's `reason` to T94's `contracts` move (ADR-256 decision 6), sized when it lands. It says where the ledger-backed journal finds each operation: `runs/unpark`'s on `ledger.run.unparked`'s `operation`, and `runs/resume`'s wherever the ADR records it at C0 (deliverable 1). It also owes T94 the re-confirmation of the ADR's class mapping (deliverable 1) on the composed run, over the real resumer and gate, with `sandbox.fence.applied` between the takeover and the guard's park.

  *(agentic · layer: engineered)*
- [ ] AC7 — The ADR. It notes that T78's contract held these items, and that they land here by the coordinator's rulings 1 and 2 for T78 of 2026-11-25 (`2026-11-25-T78-ruling-1.txt`, SHA256 `2c1bf2bc32579cc5adfe164702f8fd193dc452dc0a60810b37ab435a5b208b2b`; `2026-11-25-T78-ruling-2.txt`, SHA256 `aeff0949e25d871f813088147f50b0bff1503d7eecee7e5aa4c756036f5e34d1`). It records:
  - the handlers' export, and how a composition binds them into `createEngine`'s `methods` (T79's handler set, and T94);
  - the T78 entry points they wrap, by the names ADR-260 decision 2 gives them;
  - the class mapping, one line per class of deliverable 1, marked for re-confirmation on T94's composed run:
    - success, with a continued run: the receipt names `ledger.run.resumed`;
    - success, with a new park: the receipt names `ledger.run.parked`;
    - an unpark: the receipt names `ledger.run.unparked`;
    - `refused-before-mutation`: `held`, `not_parked`, `closed`, the first replay's refusals, `run_unknown` as `not_found` and a stale `expectedHead` as `conflict`, with every other `RESUME_REFUSALS` value passed through unchanged;
    - a refusal or a resumer error after the takeover: never `refused-before-mutation`, its answer naming the takeover;
    - a `suspended` exit (`kernel.ts:2340`, :2359, :2411), in the form the ADR states;
    - a kernel `unparked { repeated: true }` exit (the resumer's own repeat, when the engine holds no receipt for the id): never `refused-before-mutation`, in the form the ADR states;
    - an `awaiting_decision` exit after the takeover (`kernel.ts:2416–2421`): never `refused-before-mutation`, its answer naming the takeover;
  - how `expectedHead` is compared with the run's committed head, and when;
  - `by`'s kind at C0, where the router's subject is a principal and REQ-RUN-406 names a principal or an operator;
  - where a resume's `operationId` and an unpark's `reason` are recorded at C0 (deliverable 1), marked for REC.2 against REQ-DX-204;
  - the mechanism by which each handler settles its class without waiting for the run's exit, including how a resume's answer tells a new park from a continued run; who holds the run's handle; and why the mechanism holds on T41's real procedure as well as on the stand-in;
  - how AC2's run is closed (the kernel's own close, or `KernelRunHandle.cancel`), without the engine's `runs/cancel`;
  - how T94 puts D-T63-3's recovery-operation unpark in front of this handler, so `runs/unpark` has one path;
  - INJ-02p's fixture seam: the store's `fault` hook in place of the leg's wrapper, and how the child holds the transaction open until the kill;
  - the whole-tree check's rule: what counts as a durable store, how `open` and read-only file access are treated, where the check runs, and its finding codes;
  - REQ-POS-405's park clause, met at fixture layer by T78's AC2.

  Each point where the spec and the design notes are silent is marked for REC.2. *(agentic · layer: engineered)*
- [ ] AC8 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected;
  - `pnpm api` drift and semver, with `kernel`'s version moved as the semver gate requires, and `contracts` and `ledger` unmoved;
  - `pnpm engine:check`, `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. If the stop rule fired, the run ledger records the stop and the coordinator's ruling. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These moved here from T78 with their ACs (T78 ruling 1, rule 1). The manifest's generated index keeps all four at T78 (Notes). The first two are stamped as parts, and T78 stamped their other parts.

REQ-ARCH-101 (part: the whole-tree static check, AC4)
REQ-KRN-131 (part: resume and unpark through the engine, AC1)
REQ-POS-206
REQ-POS-405

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **one ledger identity**: harness state is rebuilt from Run-plane facts, which the whole-tree check holds; receipts and the unpark are ledger facts; a refused resume appends nothing;
- **enforced safety by default**: current authority, since the router asks before each method;
- **library of parts**: the engine stays an optional kernel export. The kernel takes the resumer injected and imports no `effects` or `ledger`. The store is unchanged;
- **live-first acceptance**: no LV-02 cell is claimed from fixtures, and the legs are owed (AC6);
- **reserved strings**: the method names, `run.control`, the `ResumeRefusal` values and `not_parked`, exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR for the engine's resume and unpark, the store kill's seam and the whole-tree check (AC7), with no shared-decision id. T78's contract owned none. Its consumers are T79 (the handler set), T94 (the binding; D-T77-4), T95 (the flows) and T103 (LV-02).
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16);
  - SD-045 (T8); SD-056 (T21); SD-059 (T24); SD-061 (T25); SD-073 (T41); SD-141 (T77).
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps these four ids at T78. This ticket stamps REQ-POS-206 and REQ-POS-405, and T78's PR did not (T78 ruling 1, rule 1). Both tickets stamp REQ-KRN-131 and REQ-ARCH-101, each as a part. So the validator's four `reqindex` warnings fall on this file, as T76a's four fell on its own.
- **REQ-POS-405.** The PR maps each of its five parts to landed evidence, read from the tree T78 left (4c97c94): the execution claim at run start (T25's run lease; re-confirm), the boot sweep (T42), the counter persisted before each attempt (T41), the park (T78 AC2), and per-class delivery with in-doubt reconciliation (T78 AC4). T78's evidence by part is `docs/build/pr/T78.md:39–59` and `docs/build/runs/T78.md:129–149`. T78 did not re-confirm the boot sweep or the persisted counter; the PR cites T42's and T41's own tests. Its engine branches are AC1 and AC2 here. This ticket stamps the row.
- **Anchors to re-confirm at build time:** the lines in § Load, which are at 4c97c94, T78's close; K1:1437, P2:922, P4:983 and A3:747; U2:190–191 (§9.6 cites :189–190); R4:263, :357, :405 and :444.
- **Hints from earlier gates** (not requirements):
  - Every kernel test file imports `./no-network.js` first.
  - On macOS, a write to a pipe from `process.stdout` is asynchronous. A child that reports its fault point and then blocks synchronously should report with a synchronous write (`fs.writeSync`), or the line may never reach the parent.
  - The fault hook is synchronous (`sqlite.ts:104`), so the child must block inside it synchronously, for example with `Atomics.wait`.
  - The child opens its ledger with `host: localHost()`, as `lease` mode does (`writer.child.mjs:47–51`); `write` mode passes no host (:69–72), and the dead-holder takeover needs one.
  - Await the child's exit before the takeover, so the dead-holder probe finds the reaped pid gone (`sqlite.ts:154–160`; `multiprocess.test.ts:283–286`).
  - `multiprocess.test.ts`'s teardown is the pattern for every child and file.
- **Facts the class mechanism must survive** (deliverable 1; facts, not a design):
  - On T41's real procedure, the gate records `sandbox.fence.applied` on the run between the takeover and the guard's park (`effects/src/gate.ts:1613–1617`; `sandbox/src/macos/fence.ts:13–15`). The stand-in has no fence, so a kernel-suite test alone does not show the mechanism survives it.
  - A `held` refusal appends nothing, but it comes while another holder's appends move the head (`effects/src/resume.ts:590–592`; T78's test "takes the fenced claim: a second resumer is refused held while the first drives, and appends nothing").
  - `run_unknown` and a replay divergence arise both before the resumer (`kernel.ts:2346–2349`) and in the resumer before its takeover (`effects/src/resume.ts:521`, :596, :902) and after the takeover (:2407, :2414), so a code alone does not settle the class.
  - `suspended` exits come before the resumer is called (`kernel.ts:2340`), around its call (:2359) and after the takeover (:2411).
  - The handle's `events(after)` reads only what is committed (`kernel.ts:2470–2471`; `contracts/src/run/seams.ts:67–75`), so a reader sees a record only once it commits, and sees later records only by reading again.
  - A resumer error after its takeover is on the takeover's side (`kernel.ts:2361–2363`; `effects/src/resume.ts:694–705`).
  - The resumer's `onRefusal: "close"` path appends a takeover and a terminal (`effects/src/resume.ts:617–645`), but the kernel's `ResumeRequest` has no `onRefusal` (`kernel/src/resume.ts:38–43`), so no `closed` answer reaches the handler at C0.
  - The class mapping is re-confirmed on T94's composed run, over the real resumer and gate.
- **Size.** The estimate is about 450 to 550 changed lines raw:
  - the plan check's figures: about 180 for AC6 (80 source, 100 tests), about 100 for AC5's tests, and about 70 for the tooling check;
  - up to about 100 more that the plan check may have left out: AC2's INJ-02i sequence (about 40), the declared-code and `not_parked` cases with the refusal mapping (about 30), the check's seeded violations (about 20), and AC3's settings read and second writer (about 10);
  - about 80 to 100 more from reviews 2 to 4: the outcome classes (a refusal after the takeover, a new park, `held` and `suspended`) and answering once the class is settled, with their tests.

  With the build's 40% margin that is about 630 to 770, against 400 read at 1.75 times (about 700) and under the proceed line of about 840. If this ticket's own plan check sizes it, with the margin, over the proceed line of about 840, the worker returns the per-deliverable breakdown and the coordinator rules on the cut.
- **Why this is an insert.**
  - T78's plan check sized T78 at about 2,490 changed lines with the margin, against 990 read at 1.75 times (about 1,730) and the proceed line of about 2,080.
  - It proposed this cut, and the coordinator accepted it (T78 ruling 1).
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-11-25: by the coordinator's ruling 1 for T78a of 2026-11-25 (`2026-11-25-T78a-ruling-1.txt`, a gitignored work file, SHA256 `442498062abea2ebb8870215d9f2a33d0c091739081e8ebccb712a626aceba03`), the size budget above reads as 550 changed lines, not 400. Ruling 0's 400 assumed about 350 raw, before the five review rounds added deliverable 1's outcome classes and four AC cases. The worker's plan check sized the ticket at about 750 raw, about 1,050 with the margin, and the coordinator kept D4 here, with no cut. The ticket landed at about 1,130 changed lines, which its PR body records as an overrun.
