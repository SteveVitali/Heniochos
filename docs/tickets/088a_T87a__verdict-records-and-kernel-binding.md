# T87a — The verdict records and the kernel's binding of the completion gate

- **Sequence:** 88a of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T87
- **Run:** `implement-spec spec=docs/tickets/088a_T87a__verdict-records-and-kernel-binding.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes the half of T87 that sits behind the record-and-bind seam. The coordinator split T87 there on 2026-11-27, after T87's plan check sized the whole ticket at about 2,630 changed lines raw (about 4,200 with its 60% margin) against its 1,090-line budget read at 1.75 times (about 1,910). The cut is deeper than the plan check proposed: it also moves deliverable 5's recording. T87 landed the task contract, the pass rule and policy, the test-command validator, the additive `CompletionGate` seam in `contracts` `./harness`, and `verify`'s `createCompletionGate`, whose decisions are values (ADR-282). This ticket:
- states the two bounded `verify` kinds, `verify.requirement.verdict` and `verify.task.verdict`, and has `verify`'s gate fill each decision's `drafts` with their builders' output;
- makes the token's head the head after the gate's own validation records, so terminal admission can succeed through the run's effect gate (deliverable 3);
- commits every verdict before the kernel acts on it, in the terminal's group or first, as ADR-282 decision 2 states, so `Observation.validations` holds only committed verdicts;
- holds the refusal of a verification append to a terminal subject run;
- binds the gate into the kernel as `deps.completion`, typed by `contracts` alone, with `verify` among the kernel's producers and no `verify` graph edge, so the kernel's terminal admission enforces each decision and the existing `completed` verification summary carries it;
- shows that C0 scores are offline only, in a run separate from the subject, keyed by the judged run and step;
- fills S6 of `context`'s task-state fold from the verdict kind (D-T75a-1);
- writes its ADR.

Each item moved here is cited from T87's contract, as `T87 deliverable n (moved)` or `T87 ACn (moved)`, and never restated. This ticket changes nothing in T87's seam, no other part of `verify`'s gate than deliverables 2 and 3 name, no `ledger` `src`, and no terminal-outcome body (deliverable 10).

This ticket was inserted at run time after T87, which landed at 1d72fd4 (PR #106). The lines cited below are at 1d72fd4, T87's close. Between 06990f5, T86's close, and 1d72fd4, nothing under `packages/kernel/`, `packages/context/` or `packages/ledger/src/` changed. The worker re-confirms every file, symbol and line against the tree T87 left, and every T87 name against ADR-282 and T87's landed code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T87's plan check, `docs/planning/work/BUILD/inserts/T87a/T87-plan-check.md`, SHA256 `30aefeeaef26686412ec4714797122cfb1ea54448b6fa4a761ba3a83d480f9f0`: its D4 and D5 rows, the kernel-side row, the D-T75a-1 row and its two notes;
  - the coordinator's ruling 1 for T87, `docs/planning/work/_coordinator/2026-11-27-T87-ruling-1.txt`, SHA256 `6d14714d425528fc89cad9e0518162e494f006e0ee587d51e95e425f4466a9a7`: "T87 KEEPS", "MOVES TO T87a" and "THE SEAM";
  - the coordinator's ruling 0 for T87a, `docs/planning/work/_coordinator/2026-11-27-T87a-ruling-0.txt`, SHA256 `18cf49d2e2d7c733288ee228527ee093f2e3b06a5da664b5a7b1565e00a8e818`: points 1 to 7 (escalation, `task-state@1`, `verify`'s builders, REQ-POS-110, INJ-10j, the cut order, the placeholders);
  - the coordinator's ruling 1 for T87a, `docs/planning/work/_coordinator/2026-11-27-T87a-ruling-1.txt`, SHA256 `9688c7b13efff9be5b136a6a8fef2cbb96e5fec717bd038874aa82a02c47e319`: T87's names, review 1's findings, the clarification of ruling 0's point 3, the INJ-10j reading and the records;
  - the coordinator's ruling 2 for T87a, `docs/planning/work/_coordinator/2026-11-27-T87a-ruling-2.txt`, SHA256 `90fe18696e3b63e1522886dec3b08aa507c2ddbc2b6d14665974b1871f9c8c88`: review 1's finding 1 (`T87a ruling 2, 2026-11-27`), option (b), which deliverable 3 follows, and its three guards (deliverables 3, 6 and 8, AC10).
- **T87's contract** ([`088_T87__task-contract-and-the-test-command.md`](088_T87__task-contract-and-the-test-command.md)), with its dated note:
  - deliverable 4's kernel half, deliverable 5, AC4's kernel-side clauses, AC5, and AC6's rows for REQ-KRN-621, REQ-KRN-132 and REQ-POS-110 and for REQ-KRN-612, -613, -617 and REQ-SCOPE-311;
  - for the boundary only: deliverables 1 to 3, deliverable 4's verify side, deliverable 6, AC1 to AC3, AC4's gate-side clauses, AC6's other rows and AC7.
- **What T87 landed** (at 1d72fd4; re-confirm each by name):
  - **ADR-282** (`docs/adr/ADR-282-sd-140-validator-records-pass-rule-and-the-completion-gate.md`):
    - decision 1, the seam;
    - decision 2, what this ticket supplies;
    - decision 7, the gate;
    - decision 9, the unbound `validate`;
    - decision 10, its REC.2 readings;
    - its revisit trigger.
  - **The seam,** `packages/contracts/src/harness/seams.ts` (`contracts` 0.32.5):
    - `FinishCandidate {run, reason, result?, head}` (:124–130) and `CompletionToken {run, task, head, snapshot, digest}` (:136–142);
    - `CompletionDecision` (:151–186), five values, each with `feedback` and `drafts`: `allow {verification, token}`, `retry {round, rounds}`, `escalate`, `block {reason}` and `exhausted {outcome}`;
    - `CompletionGate {required, beforeFinish(candidate, options?), admit(token, {head}, options?)}` (:194–202).

    They are exported from `src/harness/index.ts`, homed at `./harness` (`src/subpaths.ts`), and admitted for `verify` and `kernel` (`api/admissions.json`).
  - **`packages/verify`** (0.1.0, private, `contracts` only):
    - `src/gate.ts`:
      - `CompletionGateDeps {run, validators, snapshot}` (:50–57);
      - `mint` (:117–122);
      - `validate`, which re-reads the snapshot after the validator (:125–151);
      - `beforeFinish` (:157–200): the unverified allow (:165–169), `exhausted` (:178–181), the allow on a pass, which mints over `candidate.head` (:182–186), `retry` and `escalate` (:187–191), and `block` (:192–199). Every value carries `drafts: []` (:70, :179, :185, :189, :190, :197);
      - `admit` (:201–233): `token_invalid` (:213–221), `completion_stale` at `head` (:222–224) and at `snapshot` (:225–229);
    - `src/test-command.ts`: `TestCommandDeps`, whose `gate` is a `Pick<EffectGate, "run">` (:119–129), and `run`, which calls the budget's `admit` and then `deps.gate.run` (:334–375);
    - `src/record.ts`: `RECORD_SCHEMAS` (:35–44), the schema-ref form `verify` keeps;
    - `src/index.ts`: the exports;
    - `test/cases.ts`: `VERIFY_CASES` (14; the `verify.gate.*` cases at :495–680);
    - `test/support.ts`: `standInGate`, which writes nothing to a ledger (:207–255), `world` (:277–338) and `candidate` (:341–347).
  - **The records:** `docs/build/pr/T87.md` § "Moved to T87a by coordinator ruling 1" (:33–38); `docs/build/runs/T87.md`; the chain notes' T87 section.
  - **`DEFERRALS.md` rows:**
    - D-T87-1 (the LV-01 legs of -600, -608, -609, -610 and -618 only);
    - D-T87-2 (T88's `verify-retry`);
    - D-T87-3 (the items moved here);
    - D-T87-4 (T87's REC.2 readings, among them "the token's fence is the candidate's head under the caller's writer CAS");
    - T87's dated note on D-T75a-1.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [§9.4](../2_canonical_spec.md#s9-4): [REQ-KRN-612](../2_canonical_spec.md#req-req-krn-612), [REQ-KRN-613](../2_canonical_spec.md#req-req-krn-613), [REQ-KRN-617](../2_canonical_spec.md#req-req-krn-617), [REQ-KRN-621](../2_canonical_spec.md#req-req-krn-621);
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-132](../2_canonical_spec.md#req-req-krn-132), [REQ-POS-110](../2_canonical_spec.md#req-req-pos-110);
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-311](../2_canonical_spec.md#req-req-scope-311);
  - for the boundary only: REQ-KRN-600, -608, -609, -610 and -618 (T87's); REQ-KRN-622 (post-terminal verification in separate linked runs, C1); REQ-EVAL-306 (scoring runs, T91's); REQ-KRN-535 (the task-state fold, T75a's).
- **Spec sections:** [§9.4](../2_canonical_spec.md#s9-4), the text above its table (the C0 bullet: a `completed` outcome carries a verification summary); [§9.6](../2_canonical_spec.md#s9-6), the text above its table; [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` lines 8 and 93, INJ-01n (LV-01) and INJ-10j (LV-10).
- **Amendment record:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R33b and R33a (A-10: REQ-SCOPE-311's preflight and floor clause moved to a later slice; operator answer OQ-03 item 5).
- **SR-11 and INJ-10j:** `00_MANIFEST.md § Decomposition decisions`, "SR-11 records" (POS-401 → KRN-120, the forced tools-disabled final step), and ADR-225:32.
- **Registry and bodies** (X1r1; re-confirm):
  - `docs/design/X1r1_artifacts/canonical-event-registry.csv`, rows `verify.requirement.verdict` and `verify.task.verdict` (file lines 4684 and 4694): owner `verify`, streams `run|control|recovery`, the payload contracts, the transitions and the migration note;
  - `docs/design/X1r1_artifacts/event-body-contracts.md` anchors `verify-requirement-verdict` and `verify-task-verdict` (lines 13318–13374);
  - `packages/contracts/src/generated/registry.ts:550` and `:552`: both kinds, owner `verify`, every stated field `unknown`; the `effects.effect.*` rows, whose streams are `run` and `recovery` only.
- **Design-note anchors** (re-confirm at build time):
  - the row anchors K6:575, :576, :580, :584, K1:1438, P1:647 and A4:578;
  - K6 §4.1 (K6:223–254), §4.2 (K6:265, :267, :269), §4.4 (K6:341, :343) and §4.5 (K6:345–357);
  - K1 §6.3 rows 18 and 19 (K1:1027–1028) and K1's terminal outcome (K1:961–964);
  - K2 §5.2's S6 row (K2:912; D-T75a-1 cites it as :911) and K2:918.
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T64a, T65a (the 1.75 reading and the style gate), T75a and T85a.
- **The style guide:** `docs/contributing/style.md` (AC11).
- **Code** (at 1d72fd4):
  - the kernel, `packages/kernel/`:
    - `src/kernel.ts`:
      - `KERNEL_PRODUCERS` (:213–222);
      - `CallRecorder` (:271–279) and `GuardFactory` (:280–289), the kernel's injected per-run factory form;
      - `KernelDeps` (:290–327);
      - `drive` and its requirement check (:765–778);
      - the part sink, which refuses `after_terminal` once the run has ended and takes only `sandbox` kinds (:789–806);
      - the header's `createRun` with `KERNEL_PRODUCERS` (:923–930);
      - `catchUp` (:1038–1059) and `commit` (:1063–1075);
      - `finalOutput` (:1842), and the refused final output's `continue` (:2000–2002);
      - the observation with `validations: []` (:1964–1971);
      - the `finish` exit (:1998–2010) and the `finishTurn` seam's `end` exit (:2022–2035), each `completed` with `verification: { required: false, status: "not-run" }`;
      - the `${d.kind}_unbound` refusal (:2041);
      - `close`, which commits the drafts before a stop, the turn's close and the terminal in one group (:2116–2162);
    - `src/table.ts`: `strategy.validate` (:83), `verify.passed`, `verify.failed` and `verify.unavailable` (:88–90), `principal.close_idle` (:111–116), the default row (:132–137);
    - `src/admission.ts`: `unmetRequirement`, which refuses any declared validator (:124–155, :148–150);
    - `src/wiring.ts`: `Permit`, whose `effects` is the run's effect gate (:85–97);
    - `test/support.ts`:
      - the test ledger, which refuses an unstated kind `kind_unloaded` and a group with no producer of a kind's owner `owner_mismatch`, and checks each body against its committed schema (:241–290);
      - its log names each kind's owner, not the producer the ledger attributes (:302);
      - `failAppend` fails the n-th append (:206–227);
    - `test/surface.test.ts`: the graph-row and import check (:29–53), "is imported by no part" (:55), the committed-schema digests (:77–100), and the no-network first line of every test file (:102–120);
    - `package.json`: no `ledger` devDependency (:36–41).
  - the ledger, `packages/ledger/` (T23's writer):
    - `src/ledger.ts`:
      - `attribute`, which takes the producer whose part is the kind's owner (:583–592);
      - each draft of a group validated under its own producer (:676–690);
      - a recovery stream, bound to its subject's exact terminal (:640–656);
      - a run's terminal last in its group, `after_terminal` (:746–756);
      - `closed` (:1110–1111);
      - `createRun` (:1414–1496);
      - `acquire`, refused `closed` on a closed run (:1504–1528);
    - `src/append.ts`: `owner_mismatch` (:438–452);
    - `src/memory.ts:157–159` and `src/sqlite.ts:762–764`: a write to a stream with a terminal is `closed`;
    - `src/conformance.ts`: "a mixed header group is validated draft by draft, each under its own producer" (:810–815) and "a closed run refuses a further append, and the terminal event is last in its group" (:931–937);
    - `src/taxonomy.ts` (:1–8, :42–53) and `src/registry.ts:217`: a kind outside R1's families takes the tier its owner states;
    - `test/fixtures/drafts.fixture.ts`: `STATED_DRAFTS` (:36), with T86's `evals.score.recorded` draft (:543–567);
    - `test/append.test.ts:94–106` and `test/kit.ts:193–200`, which take every stated draft.
  - `testkit`'s fake ledger, `packages/testkit/src/fakes.ts` (:181–230), which refuses nothing after a terminal.
  - the effects gate, `packages/effects/src/gate.ts`: `createEffectGate` requires the run's `writer` (:162–175, :260–261) and commits each group through it (:343–352).
  - `contracts`, `packages/contracts/`:
    - `src/sources/control.ts:89–101`: the `completed` member's `verification` union;
    - `src/sources/strategy.ts`: the `validate` directive (:51) and `Observation.validations` (:109, :119);
    - `src/sources/outcomes.ts:34–57`: `heniochos/outcome@1`, whose `raw` and `evidence` are unbounded;
    - `src/sources/measurement.ts:185–202`: T86's bounded `evals.score.recorded` body over the same fields;
    - `src/run/seams.ts`: `RunWriter.head` (:56–61) and `LedgerReader.head` (:66);
    - `api/admissions.json`.
  - the registry, `tooling/registry/`: `kind-fields.json` (its `$comment`, and T86's `evals.score.recorded` entry); `generate.mjs`, which derives `maxBodyBytes` from each version's committed schema and refuses an unbounded one (:240–262).
  - `context`, `packages/context/`:
    - `src/state.ts`: `TASK_STATE_FORMAT` and its comment (:58–59), `UNFILLED` with S6's reason (:60–69, :67), `foldTaskState` (:125–180) and its digest over the items and `unfilled` (:178);
    - `src/block.ts:245–265`: INV-K2-1's comparison against the recorded `manifestDigest`;
    - `test/state-pres.ts:848–853`, the battery check that holds S6 empty and unfilled; `test/fixtures/state.fixture.ts:1–8`, whose seed leaves out failed verdicts for D-T75a-1;
    - `api/index.api.json` (`TASK_STATE_FORMAT`, :1078–1081).
  - `evals`, `packages/evals/src/measure.ts` (T86): `createMeasurement` (:129), its `score` (:147) and `record` (:186), and `appendOwned` (:73).
  - `tooling/test/measurement-readonly.test.mjs` (T86 AC6) and `tooling/test/verify-shared-record.test.mjs` (T87), each over the built packages.
  - `tooling/api/semver.mjs`: a changed exported signature sizes `signature-changed`, major (:168–181).
- **`DEFERRALS.md` rows:**
  - D-T75a-1, the task-state fold's S6, which this ticket closes, with T87's note;
  - D-T87-3, which this ticket closes, and D-T87-4, which gains a note;
  - for the boundary only: D-T87-1, D-T87-2, D-T75-3 and D-T76-3 (the state port's composition, T94's), D-T78-4 (T94's binding of the resume seam), D-T80-5 (a composed run's producers), D-T86-1 and D-T86-2.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): "Contracts and schemas" and "Checks every ticket must pass", and the sections for T13, T21, T23, T51, T65, T68, T75a, T76, T78, T79, T86 and T87.
- **Earlier tickets:**
  - T5 (SD-028: `outcome@1`); T13 (SD-042, SD-178: the terminal outcomes); T21 and T23 (ADR-103, ADR-112: owner enforcement and the run header); T37 (SD-068: the `EffectGate`);
  - T51 (SD-126, SD-127; ADR-191 to ADR-193: the handling table, the producers and `createKernel`); T64 (SD-128; ADR-220: admission); T65 (ADR-225); T68 (SD-136, SD-137: the final-output pipeline);
  - T75a (SD-143; ADR-252: the fold); T76 (ADR-253); T78 (ADR-260: the driver stops and the closed-run refusal);
  - T86 (SD-159; ADR-281: the measurement records and the bounded score body);
  - T87 (SD-140; ADR-282).

## In scope — deliverables

1. **The two verdict kinds, stated** (T87 deliverable 5 (moved), "verdicts and feedback act only after durable commit"; ADR-282 decision 2, "T87a states `verify.requirement.verdict` and `verify.task.verdict`").
   - **Bodies.** Each kind gets its own bounded body in `contracts`, registered as a source. The expected ids are `heniochos/verify/requirement-verdict@1` and `heniochos/verify/task-verdict@1`, after T86's `heniochos/evals/score-recorded@1`. X1's `schema:heniochos/convergence-repair@1` is X1's placeholder, and the ADR records the replacement for REC.2.
     - `verify.requirement.verdict` carries what `Observation.validations` and S6 need, so neither reads content or an in-memory copy: the validator's identity, the requirement, its status (demonstrated, refuted or unproven, K6:229–233, `verify`'s `RequirementVerdict`), and its outcome as a bounded record over `outcome@1`'s fields, as T86's body is over the same fields (ADR-281).
     - `verify.task.verdict` carries X1's members, over T87's types: the target snapshot, the verdict manifest, the decision's kind, the fence (the token's head, ADR-282 decision 10) and the `CompletionToken`. The token is present on `allow` only.
     - Every array has a cited bound, and the C0 bounds come from K6:341. Captured content, a retry's feedback among it, is held by reference in a declared content slot.
   - **The kind table.** One `tooling/registry/kind-fields.json` entry per kind, sorted by kind: versions `[1]`, the body, the retention class, the content slots, tier `C0`, `intent: false`, and a basis line citing the X1 row, the K6 anchors, ADR-282 and this ticket, as T86's entry does.
     - `owner` is not stated: X1 names `verify`, a part (package-graph.csv row 31).
     - `maxBodyBytes` is derived by `generate.mjs` from the committed schema. Each bound stays below the stores' 65,536-byte record limit, so a real store appends every conforming body.
     - Neither K6 nor X1 states a retention class. The worker states one with its basis (`eval` is expected, as for `evals.score.recorded` and `kernel.strategy.bound`), and the ADR marks it for REC.2.
   - **The records.** The committed schemas, the generated registry and types, and an admission record for each new type in `api/admissions.json`. `contracts` moves additively and no peer range moves.
   - **The ledger's fixture.** One conforming draft of each kind joins `STATED_DRAFTS`, as T86's draft did, so the ledger's append test and its kit's content case take both. No `ledger` `src` line changes. A `verify.*` kind is outside R1's families, so it takes the C0 tier its entry states (`taxonomy.ts`).

   (REQ-KRN-621)
2. **The gate's drafts** (T87 deliverable 5 (moved), its recording; ADR-282 decision 2, "fills `drafts`"; T87a ruling 0, point 3, as ruling 1 clarifies it).
   - `verify` exports the builders of both drafts, each naming its committed schema by id and digest, as `RECORD_SCHEMAS` does (`record.ts:35–44`). A test holds each digest equal to the committed file, as the kernel's surface test holds `KERNEL_SCHEMAS` (`surface.test.ts:77–100`).
   - `createCompletionGate`'s five decision values carry the builders' output in `drafts` (`gate.ts`: :70, :179, :185, :189, :190, :197): the requirement verdict of each validator the round ran, and one task verdict, whose token appears on `allow` only. No other field of a decision value changes, and no reason, round or token rule changes but deliverable 3's.
   - The kernel builds no `verify.*` body. It commits the gate's `drafts` as given, as it commits no `model.*` body but the injected `CallRecorder`'s (`kernel.ts:271–279`; chain notes, T51).
   - The builders' cases join `VERIFY_CASES`, kit-ready for T89's `verify` kit: exported, importing `@heniochos/verify` by name, and reading no file at run time.

   (REQ-KRN-621)
3. **The token's head** (review 1, finding 1; `T87a ruling 2, 2026-11-27`; option (b) of `notes.md`).
   - **Why.** At 1d72fd4 the token binds `candidate.head` (`gate.ts:184`), and `admit` compares the run's current head with it exactly (:222–224). The test command runs through the run's effect gate (D-T87-1's composed path; `test-command.ts:361`). That gate commits each group through the run's writer (`effects/src/gate.ts:162–175`, :343–352). Its kinds take only `run` and `recovery` streams, and a recovery stream exists only after the terminal (`ledger.ts:640–656`). So the validation's own records move the subject's head, and `admit` would refuse every `allow` `completion_stale`.
   - **The change, in `verify`.**
     - `CompletionGateDeps` (:50–57) gains an optional `head` reader: the run's committed head, which the kernel supplies through `deps.completion` (deliverable 6).
     - On a pass (:182–186), the gate mints the token over the head it reads once the round's validation records have committed. It reads it after `validate` returns (:176), never `candidate.head`.
     - Without the reader, the token binds `candidate.head`, as at 1d72fd4.
     - `admit`, the snapshot rule, the rounds, the reasons and the other values are unchanged. The verdict's target keeps the candidate's head (:171–175).
   - **A case** joins `VERIFY_CASES`: a validator whose run moves the head from the candidate's to a later one has its token bind the later head; `admit` at that head passes, and a head past it is refused `completion_stale` at `head`.
   - **Versions.** `verify` moves as the semver gate sizes the change. `CompletionGateDeps` is an exported interface, so its new member is `signature-changed`, major-sized (`semver.mjs:168–181`): 0.1.0 to 0.2.0 in 0.x. No package depends on `verify`. No `contracts` declaration moves, so ADR-282's revisit trigger does not fire.
   - **The ADR** (T87a ruling 2, guard 3) leaves ADR-282 unedited and Accepted (BM-ADR-01), and amends ADR-282 decision 7's "a token over the run, the contract's identity, the candidate's head and that snapshot", and D-T87-4's reading "the token's fence is the candidate's head under the caller's writer CAS". `contracts`' `CompletionToken` comment ("the candidate's head", `seams.ts:131–135`) is left as landed and marked for REC.2. For REC.2 the ADR also records that this insert's review 1 found the defect before any kernel bound the gate, and that T87's tests missed it because their `standInGate` writes no ledger record, so no head moved (`packages/verify/test/support.ts:207–255`).

   (REQ-KRN-612)
4. **Commit first** (T87 deliverable 5 (moved); T87 AC5 (moved), "a verdict is not delivered to the loop before its commit"; ADR-282 decision 2).
   - **Producer.** The kernel's writer appends each verdict draft under producer `verify`. A mixed group is validated draft by draft against its own producer (`ledger.ts:583–592`, :676–690; ADR-103; chain notes, T21 and T23), so `KERNEL_PRODUCERS` gains `{ part: "verify" }` (deliverable 6).
   - **`allow`, `block` and `exhausted`.** The decision's `drafts` commit in the terminal's group, before the turn's close and the terminal, which stays last (`close`, `kernel.ts:2116–2162`; `after_terminal`, `ledger.ts:746–756`; K6:265).
   - **`retry` and `escalate`.** The decision's `drafts` commit first, through `commit` (`kernel.ts:1063–1075`), before its `feedback` reaches the next observation. `escalate`'s commit is in the `awaiting_input` turn close's group.
   - **Delivery.** `Observation.validations` (`kernel.ts:1967`, `[]` at 1d72fd4) holds only the `OutcomeRecord`s rebuilt from committed `verify.requirement.verdict` records read back through the ledger reader (`catchUp`, :1038–1059). A test holds them equal to the decision's `feedback`. Each `decide` sees the verdicts committed since the previous `decide`, as `outcomes` holds the last step's, and the gate's retry feedback reaches the strategy only through them, its content by reference in the body's slot. A resumed run rebuilds them from its record, so it decides on what the live run would have.
   - **A failed or lost commit.** If the group carrying a verdict is not committed, nothing reaches the loop: the run stops as T51's and T78's driver stops do (`recording-degraded`, or `superseded`), no terminal is recorded, and a resumed run asks the gate again. One gate decision is never delivered twice.

   (REQ-KRN-621)
5. **No verification event after the terminal** (T87 deliverable 5 (moved); T87 AC5 (moved), "an append of a verification event to a terminal run is refused").
   - The refusal already holds at the store and the kernel, and this ticket holds it by test, with no `ledger` change:
     - a group's terminal is its last draft (`after_terminal`, `ledger.ts:746–756`);
     - a write to a run stream with a terminal is `closed` (`memory.ts:157–159`, `sqlite.ts:762–764`, `ledger.ts:1110–1111`; `conformance.ts:931–937`), and so is a takeover of a closed run (`ledger.ts:1504–1528`; ADR-260's `resume_refused`, code `closed`);
     - the run's part sink refuses `after_terminal` once the run has ended, and takes only `sandbox` kinds (`kernel.ts:789–806`).
   - **Where the tests run.**
     - The `closed` clauses (append and takeover) and AC2's attribution clause run over the built ledger's memory store in `tooling/test/`, beside deliverable 8, since testkit's fake refuses nothing after a terminal (`fakes.ts:181–230`), the kernel's test ledger logs owners rather than producers (`support.ts:302`), and the kernel has no `ledger` devDependency (`package.json:36–41`).
     - The kernel suite shows `after_terminal`, `owner_mismatch` and ADR-260's `resume_refused` `closed`.
   - The kernel never calls the gate after its terminal, and a decision that settles after a cancellation or a terminal appends nothing. A late result belongs to a recovery stream or a separate verification run (K6:357), which C0 does not build (REQ-KRN-622 is C1).

   (REQ-KRN-621)
6. **The kernel's binding** (T87 deliverable 4 (moved), its kernel half; T87 deliverable 5 (moved), the kernel summary; ADR-282 decision 2).
   - **`deps.completion`.** An optional `KernelDeps` member, typed only through `@heniochos/contracts/harness`.
     - It is a per-run factory, as `GuardFactory` is (`kernel.ts:280–289`), answering the run's `CompletionGate`.
     - Its seams are what the gate's validators need of the run and the kernel holds: the run's committed head (deliverable 3) and, where the composition's gate names them, the run's `ExecHandle`, effect gate and decision inputs as `Permit` carries them (`wiring.ts:91–97`).
     - The kernel imports no `@heniochos/verify`: its graph row (33, `contracts;budget;context;tools`) gains no edge, and `surface.test.ts:29–53` holds.
     - The composition binds it (T90's binder and T94; deliverable 11's row).
   - **Producers.** `{ part: "verify" }` joins `KERNEL_PRODUCERS` (`kernel.ts:213–222`), which `createRun` takes (:923–930). A resumed run's takeover takes the same list, through T94's binding of T41's resumer (D-T78-4).
   - **Admission.** A strategy whose `requires.validators` is non-empty is admitted only with `deps.completion` bound. Without it, admission refuses it `unsupported_requirement` naming `validators`, as `admission.ts:148–150` does for every strategy at 1d72fd4.
   - **Terminal admission.** With `deps.completion` bound, the kernel calls `beforeFinish` at each C0 completion path (ADR-282 decision 2): the `finish` directive after the final-output check (`kernel.ts:1998–2010`), and the `finishTurn` seam's `end` (:2022–2035). K6:269: an idle close cannot bypass a required predicate.
     - The `FinishCandidate` is the run, the directive's reason (`answered` on the `finishTurn` end), the final output's result, unrepaired, and the run's committed head.
     - An `allow` commits only if `admit(token, { head })` accepts it. The kernel calls it immediately before the terminal group, with the run's committed head. The token's head follows the gate's own validation records on the run (deliverable 3). **One writer between the candidate and the terminal** (T87a ruling 2, guard 1): the kernel reads the candidate's head, calls `beforeFinish`, then, for an `allow`, `admit`, then appends the terminal group, in one section under the run's `ctl.serial` (`kernel.ts:593–597`), so in that window the subject run gains only the gate's own validation records; a `retry`, an `escalate` or a refused `admit` ends the section before its drafts commit (deliverable 4). `ctl.serial` is not re-entrant, so inside the section the kernel appends through `w` directly, as the guard's sink does (:961), never through `commit` (:1066), `close`'s serial append (:2151) or the part sink (:816).
     - On any refusal (`completion_stale`, `token_invalid`), no `completed` is recorded. The allow's `drafts` commit first, as a `retry`'s do, the loop decides again, and a later finish asks the gate again within its finite rounds. The kernel never commits on the stale token (K6:265).
     - The kernel never completes a run whose gate is `required` without an `allow`.
     - `principal.close_idle` (`table.ts:111–116`) is unreachable at C0, where T79 refuses `runs/close` `not_keep_open`. If it is reachable, it is gated the same way.
   - **The decisions** (ADR-282 decisions 1 and 2):
     - `allow`: `completed`, with the decision's `verification` verbatim;
     - `retry`: the loop continues, the verdict committed first (deliverable 4);
     - `escalate`: the turn closes `awaiting_input`, with the verdict committed and no escalation kind (T87a ruling 0, point 1; K1:1028), and a later finish asks the gate again;
     - `block`: `failed/<reason>`, `verification_failed` · subject or `verification_unavailable` · instrument (K1:1027–1028; `table.ts:89–90`);
     - `exhausted`: the decision's own `budget_exhausted` outcome, never `completed`, whatever the final message claims. INJ-10j's "the cost ceiling removes the tools after the last affordable step" reads as this exit: REQ-POS-401's forced tools-disabled final step is superseded by REQ-KRN-120 under SR-11 (POS-401 → KRN-120; ADR-225:32). That is a coordinator reading for REC.2 (T87a rulings 0, point 5, and 1).
   - **On the `finishTurn` seam's `end`.** A retry keeps the turn open and the loop decides again, as a refused final output does (`kernel.ts:2000–2001`). An escalate closes the turn `awaiting_input` and does not end the run. Block and exhausted end it as on `finish`.
   - **A gate fault.** A gate that throws, or answers no typed decision, ends the run `failed/verification_unavailable` · instrument, never `completed`.
   - **FO-10** (REQ-KRN-613; K6:267). A final submission that T68's `OutputCheck` accepts is the finish candidate. The gate's `retry` never re-enters the shape-repair path (`finalOutput`, :1842), and the run does not finish on the candidate (INJ-01n).
   - **The summary.** The `completed` member's `verification` stays as it is (`control.ts:89–101`), with no `contracts` change to the terminal. At C0 one required predicate is admitted, so `allow`'s `verification` is that validator's (ADR-282 decision 2). With `deps.completion` unbound, both exits keep `{ required: false, status: "not-run" }`.
   - **`validate`.** The directive stays unbound, refused `validate_unbound` (`kernel.ts:2041`; ADR-282 decision 9).

   (REQ-KRN-612, REQ-KRN-613, REQ-KRN-617, REQ-KRN-132, REQ-SCOPE-311)
7. **Offline scores only** (T87 deliverable 5 (moved), "scores at C0 are offline ledger records keyed by the judged run and step, written in separate scoring runs"; T87a ruling 0, point 4).
   - A test in `tooling/test/`, over the built packages and deliverable 8's kernel-run harness, as T86's measurement test runs:
     - a kernel subject run reaches its terminal;
     - T86's `createMeasurement` scores one of its steps into a run separate from the subject, whose every event is `evals`-owned;
     - the score record's target names the subject run and an event of the judged step, so it is keyed by that run and step, and a not-scorable score is recorded as its typed outcome with its reason, never a value (REQ-POS-110's C0 not-scorable clause; P1:647);
     - the subject's records stay byte-identical, and a score appended to the subject run is refused `closed` by the memory store (testkit's fake refuses nothing after a terminal).
   - **No live path.** The kernel has no scorer or sampling seam, no `evals` producer and no `evals.*` kind, which a source scan holds.
   - T91 gives the scoring run its header and shape (SD-161, T91's; REQ-EVAL-306), and this ticket builds neither.

   (REQ-POS-110)
8. **The seam check and the kernel-run harness** (T87 ruling 1, "THE SEAM", point 1).
   - **The harness.** A kernel-run harness in `tooling/test/`, over the built `contracts`, `kernel`, `verify`, `ledger` and `testkit`, drives a kernel run over the ledger's memory store. Deliverables 5 and 7 and this check share it.
   - **The check.** One test binds T87's own `createCompletionGate`, with this ticket's drafts and head reader, as `deps.completion`. Its validator commits records on the subject run through the run's own writer before the gate answers, as the run's effect gate does (deliverable 3), in kinds the run's producers admit: `KERNEL_PRODUCERS` names no `effects` part (`kernel.ts:214–222`), so an `effects.effect.*` draft is refused `owner_mismatch` (`ledger.ts:583–592`; `append.ts:440–452`) unless the harness adds `{ part: "effects" }` to the run's producers, as a composition would (deliverable 11). It drives a kernel run through:
     - **the allow case, which is never cut** (T87a ruling 2, guard 2): T87's real gate, its validator's records on the subject run, `admit` accepting at the head the reader returns, and the run ending `completed` with `{ required: true, status: "passed" }`, the case that would have caught review 1's finding 1;
     - a head moved after the token, refused `completion_stale` and asked again;
     - a stale-snapshot refusal;
     - a retry to exhaustion.

     Each ends as deliverable 6 states, with its verdicts committed before it acts.
   - The test uses the stand-ins ADR-282 names (`VERIFY_CASES` over `test/support.ts`), or its own minimal stand-ins of `contracts` types where those are not usable outside their package, and the ADR records which.

   (REQ-KRN-612, REQ-KRN-617, REQ-KRN-621)
9. **The task-state fold's S6** (D-T75a-1; T87 ruling 1, "D-T75a-1's fold"; T87a ruling 0, point 2).
   - `foldTaskState` (`state.ts:125–180`) reads `verify.requirement.verdict` for S6: the latest verdict per validator, in K2:912's line form `verify: <validator> <outcome> (<handle>)`, in K2's class order between S5 and S7. The handle is printed where the lineage binds one to the verdict's output, and the ADR records the C0 reading.
   - S6 leaves `UNFILLED` (:67). A class whose kind is stated is empty when it has no fact, never unfilled (K2:918).
   - **The battery.**
     - The check that holds S6 empty and unfilled (`state-pres.ts:848–853`) is converted in its own commit (BM-TEST-01), never relaxed.
     - The seed gains a failed verdict and a later passed one, so S6 is held across both compactions, as its header comment left owed (`state.fixture.ts:1–8`). Every STATE-PRES-1 cell still passes.
     - If the battery's lineage cannot carry a verdict without a change outside `context`'s tests, the fold test alone closes D-T75a-1 (its "how to verify" cell), and the ADR records it.
   - **The fold's form.** `TASK_STATE_FORMAT` stays `heniochos/context/task-state@1`: filling a slot that was in `UNFILLED` is additive to the format, and the API does not change (T87a ruling 0, point 2).
     - Every digest shifts through `unfilled` (:178), and the ADR records that for REC.2.
     - INV-K2-1 compares against a recorded `manifestDigest` (`block.ts:245–265`), so a lineage compacted before this ticket fails that check after it. No code-identity check refuses that cross-version resume (`ledger.code_differs` is not wired).
     - `context` changes no export, and its version moves as the gate sizes the change.

   (no requirement id; D-T75a-1)
10. **The seam with T87, and the stop rule** (T87 ruling 1, "THE SEAM").
    - **T87 owns:**
      - deliverables 1 to 3 and deliverable 4's verify side: the `contracts` seam, `createCompletionGate` and its decisions as values;
      - its deliverable 6 cases for those;
      - AC1 to AC3, AC4's gate-side clauses, AC6's rows for -600, -608, -609, -610 and -618, and AC7 (SD-140; ADR-282).
    - **This ticket adds:**
      - the two bodies and kind entries;
      - `verify`'s builders, the gate's `drafts` and deliverable 3's head reader;
      - the kernel's binding, admission and terminal admission;
      - the commit-first and terminal tests;
      - the kernel-run harness, the offline-score test and the seam check;
      - the fold's S6;
      - the ledger fixture's two drafts;
      - the ADR.
    - **It changes none of these:**
      - `contracts`' `CompletionGate`, `FinishCandidate`, `CompletionToken` or `CompletionDecision`, or any other `contracts` type but the two new bodies, the terminal-outcome body (`heniochos/terminal-outcome@1`) included;
      - in `packages/verify/src/`, anything but the builders and the stated bodies of `verify.requirement.verdict` and `verify.task.verdict`. Nothing in T87's gate, its decision values or its behaviour changes (T87a ruling 0, point 3), but the `drafts` filled with the builders' output and deliverable 3's head reader (T87a ruling 1);
      - any line under `packages/ledger/src/`, `packages/evals/src/` or `packages/budget/src/`;
      - the kernel's or `context`'s `package.json` dependencies, `package-graph.csv` or `pnpm-lock.yaml`;
      - `tooling/registry/generate.mjs` or `bound.mjs`;
      - any `kind-fields.json` entry but the two new ones.
    - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator, before writing code around it. The likely cases are:
      - a decision value has no transition in deliverable 6;
      - the gate needs a `FinishCandidate` member the kernel holds no source for;
      - the kernel needs a `CompletionGate` member T87 did not land (ADR-282's revisit trigger);
      - a body cannot be bounded, or its derived bound reaches the stores' record limit;
      - the semver gate sizes this ticket's `contracts` change as breaking, which would move every peer range;
      - an `exhausted` decision arrives without its ceiling's outcome;
      - the fold needs a kind other than the two, or a new `TASK_STATE_FORMAT`;
      - the head reader cannot see the validation's records before the gate answers, or a validation record could reach the subject run only through the part sink or another `ctl.serial` path while the completion section is open (deliverable 6).
11. **Records.**
    - One ADR (AC10).
    - The leg-closure rows (AC9). A kind H row hands `deps.completion`'s binding to T90's binder and T94's composition: the gate, its validators' seams, the head reader, `KERNEL_PRODUCERS` on a resumed run's takeover, and `{ part: "effects" }` among the subject run's producers, which `KERNEL_PRODUCERS` does not name at 1d72fd4, so the validation's effect records are not refused `owner_mismatch`; no validation record reaches the run through the part sink while the completion section is open (deliverable 6).
    - **D-T87-3** is set `DONE`, with this ticket's evidence, or `PARTIAL`, naming each moved item's new owner, if a cut moved deliverable 7 or 9. **D-T75a-1** is set `DONE` too, unless deliverable 9 was cut. Each flips by a dated note on a later UTC date than any date the row already holds: D-T75a-1's T87 note of 2026-11-27 is included, as is a coordinator note's `2026-11-27` if one is added. Otherwise the coordinator flips them at landing.
    - **D-T87-4** gains a dated note for this ticket's own C0 readings (AC10), among them the amended fence: the token's head is the head after the gate's own validation records, under the one-writer section (deliverables 3 and 6).
    - The run ledger and the PR body record the move. T87's deliverable 5, deliverable 4's kernel half, AC5, AC4's kernel-side clauses and AC6's rows for REQ-KRN-621, REQ-KRN-132 and REQ-POS-110, and for both parts of REQ-KRN-612, -613, -617 and REQ-SCOPE-311, moved here, with D-T75a-1's fold. The move is by the coordinator's ruling 1 for T87 of 2026-11-27 (`2026-11-27-T87-ruling-1.txt`, SHA256 `6d14714d425528fc89cad9e0518162e494f006e0ee587d51e95e425f4466a9a7`).

## Out of scope

- **Everything T87 keeps** (T87 ruling 1, "T87 KEEPS"; ADR-282): the task contract's C0 slice and the shared record (SD-140), the pass rule and policy, the test-command validator under `decide`, `EffectGate` and the sandbox, the `contracts` seam and `createCompletionGate` but for deliverables 2 and 3, their kit-ready cases, AC1 to AC3, AC4's gate-side clauses, AC6's rows for -600, -608, -609, -610 and -618 (D-T87-1), and AC7.
- **Earlier parts:**
  - the run writer, the store's closed-run refusal and owner enforcement: T21, T23 (ADR-103);
  - the effect gate: T37;
  - the kernel loop, its exits and driver stops: T51, T65, T78; admission: T64; the final-output pipeline: T68;
  - the fold and STATE-PRES-1: T75a; the measurement records and `evals.score.recorded`: T86.
- **Later:**
  - the strategies, `verify-retry` included: T88. The `validate` directive stays unbound (ADR-282 decision 9; D-T87-2);
  - finite durable attempts, holds, the protected oracle, verification content custody and the `verify` kit and docs page: T89;
  - the binder that wires `deps.completion` from an `Assembly`: T90; the sandboxed verifier and the scoring-run shape (SD-161): T91; the composition: T94;
  - the other `verify.*` kinds (attempts, completion requests, repairs, escalations, the task binding and invalidation), each stated by the ticket that first records it.
- **Later slices:**
  - multi-predicate admission (REQ-KRN-612, C1);
  - REQ-SCOPE-311's required-tool preflight and reserved verification-budget floor (A-10);
  - live score sampling (REQ-POS-110, C2);
  - post-terminal verification in linked runs (REQ-KRN-622, C1).
- **The live closures:** LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1) and LV-10 (T105; T121), for this ticket's rows (AC9).

## Acceptance criteria

- [ ] AC1 — T87 AC5 (moved), its recording: the two kinds stated (deliverable 1).
  - `pnpm registry:check` and `pnpm schemas:check` show both kinds stated: versions `[1]`, tier C0, `intent: false`, the retention and content slots the ADR states, and a derived `maxBodyBytes` below 65,536. No other kind changes.
  - The ledger's append test accepts each new `STATED_DRAFTS` draft under producer `verify`, and its envelope validates against the committed schema. Under any other first-party producer it is refused `owner_mismatch`.
  - Both stores load both kinds with no fixture entry.
  - `pnpm api`'s semver reads `contracts` additive, and no peer range moves.

  (REQ-KRN-621) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T87 AC5 (moved), "a verdict is not delivered to the loop before its commit (a crash between verdict and commit yields no action)" (deliverables 2 and 4).
  - **The kernel suite,** over its test ledger and a stand-in gate of `contracts`' `CompletionGate` type:
    - a retry and an escalate each commit their `drafts` before the next decision, and that decision's `Observation.validations` equals the records rebuilt from the committed facts and the decision's `feedback`;
    - with the verdict group's append failed (`failAppend`), the strategy sees no validation, no terminal is recorded, the run stops `recording-degraded`, and its resume asks the gate again;
    - an allow, a block and an exhausted each commit their `drafts` and the terminal in one group, the terminal last. With that append failed, neither a terminal nor a verdict is recorded;
    - a resumed run decides on the same validations as the uninterrupted run;
    - with `verify` taken out of `KERNEL_PRODUCERS`, a verdict group is refused `owner_mismatch`.
  - **In `tooling/test/`,** over the memory store, every verdict draft is attributed producer `verify`.
  - **In `verify`,** every decision value's `drafts` validate against the committed schemas, whose digests a test holds, and the token appears on `allow` only.

  (REQ-KRN-621) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T87 AC5 (moved), "an append of a verification event to a terminal run is refused" (deliverable 5).
  - In `tooling/test/`, over the memory store, after a run's terminal, either verdict kind appended through the run's writer is refused `closed`, the run's records are unchanged, and a takeover of the run is refused `closed`.
  - In the kernel suite, the part sink refuses it `after_terminal`, and a resume of the closed run is refused `resume_refused` `closed` (ADR-260).
  - A gate decision that settles after a cancellation or a terminal appends nothing.

  (REQ-KRN-621) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T87 AC4 (moved), its kernel-side clauses, and T87 AC5 (moved), its summary and policy clauses (deliverables 3 and 6).
  - **Graph.** The kernel's `package.json` and source imports stay within row 33, with no `@heniochos/verify` (`surface.test.ts`), and `plat-410.adoption-graph` passes.
  - **Admission.** A strategy that declares a validator is admitted with `deps.completion` bound, and refused `unsupported_requirement` naming `validators` without it.
  - **Terminal admission,** with a stand-in gate:
    - an `allow` that `admit` accepts ends `completed` with the decision's `verification`, `{ required: true, status: "passed" }` for a required validator. The `finish` directive and the `finishTurn` seam's `end` each reach `completed` only through it;
    - a token whose head is the head after the gate's own validation records is admitted. With a stand-in gate whose validator appends records the run's producers admit through the run's writer, and a principal input sent while it runs, no other record commits between the candidate's head and the token's head, and the input's append never lands in that window (T87a ruling 2, guard 1);
    - a head that moved after the token, or a refused `admit` of any code, records no `completed`. The allow's drafts are committed first, and a later finish asks the gate again, never committing on the stale token;
    - a valid submission before the tests pass stays a finish candidate, the run does not finish on it, and no shape repair is recorded;
    - retry exhaustion ends `failed/verification_failed` or `failed/verification_unavailable`, never `completed`;
    - an `exhausted` decision, under a final message that claims success, ends with the decision's `budget_exhausted` outcome, never `completed`;
    - `block` ends `failed/<reason>`, and `escalate` closes the turn `awaiting_input`, on `finish` and on the `finishTurn` seam's `end` alike. On that `end`, a `retry` keeps the turn open;
    - a gate that throws ends `failed/verification_unavailable` · instrument.
  - **Unbound.** Without `deps.completion`, both exits keep `{ required: false, status: "not-run" }`.
  - **Mutants.** A mutant that admits `completed` without an `allow`, without `admit`, or with a required validator not passed, fails a test.
  - **In `verify`,** deliverable 3's case passes, and every `VERIFY_CASES` case of T87's passes unchanged.

  (REQ-KRN-612, REQ-KRN-613, REQ-KRN-617, REQ-KRN-132, REQ-SCOPE-311) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — T87 AC5 (moved), "C0 scores are offline records in a separate scoring run keyed by run and step, with no live sampling path" (deliverable 7).
  - Over the built packages, a subject run's step is scored into a separate run, and the record's target names the subject run and the judged step's event. A not-scorable score is recorded as its typed outcome, never a value.
  - The subject's records are byte-identical, and a score appended to the subject run is refused `closed` by the memory store.
  - A scan finds no scorer or sampling seam, no `evals` producer and no `evals.*` kind in the kernel's source.

  (REQ-POS-110) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The seam check (deliverable 8). Over the built packages, T87's `createCompletionGate`, bound as `deps.completion`, has a validator that commits records on the subject run. It takes a kernel run through the cases below. The first ends `completed` at the head the reader returns, and is never cut (T87a ruling 2, guard 2):
  - an allow that `admit` accepts;
  - a head moved after the token;
  - a stale-snapshot refusal;
  - a retry to exhaustion.

  Each ends as deliverable 6 states, with its verdicts committed before the kernel acts. The ADR names the stand-ins it used.

  (REQ-KRN-612, REQ-KRN-617, REQ-KRN-621) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — D-T75a-1's fold (deliverable 9).
  - The fold over a lineage that holds the verdict kind fills S6 with the latest verdict per validator, in K2's line form and class order. With the read removed, the test fails.
  - S6 is no longer listed `unfilled`.
  - The battery's S6 check is converted in its own commit, and every STATE-PRES-1 cell passes, with the seed's verdicts held across both compactions unless deliverable 9's fallback applies.
  - `TASK_STATE_FORMAT` is unchanged, and `context`'s API report shows no export change.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The seam (deliverable 10).
  - A `git diff` against T87's close (1d72fd4) shows no change:
    - to `contracts`' `CompletionGate`, `FinishCandidate`, `CompletionToken` or `CompletionDecision`, or to the terminal-outcome body;
    - under `packages/ledger/src/`, `packages/evals/src/` or `packages/budget/src/`;
    - under `packages/verify/src/`, to anything but those builders and bodies, the `drafts` and deliverable 3's head reader;
    - to any `package.json` dependency, `package-graph.csv`, `pnpm-lock.yaml`, `generate.mjs`, `bound.mjs`, or a `kind-fields.json` entry but the two new ones.
  - T87's package tests pass, with only deliverable 3's case and the builders' cases added.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC9 — T87 AC6 (moved), its rows. These are a record of owed closures, closed only by the leg tickets' evidence:
  - REQ-KRN-621, REQ-KRN-132 and REQ-POS-110 on LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1);
  - REQ-KRN-612, both parts (T87's gate side, whose leg row T87 does not open, and this ticket's kernel side), on LV-01 (T101; T121);
  - REQ-KRN-613, both parts, on LV-01 under its Amendment 1 condition INJ-01n (T121 at GATE-LIVE-1, and T101 at GATE-LIVE-0 only if a verify-retry case is among the three gate cases);
  - REQ-KRN-617, both parts, on LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1);
  - REQ-SCOPE-311, both parts, on LV-10 under its Amendment 1 condition INJ-10j, the removal-by-budget branch, read as T87's `exhausted` decision ending in the ceiling's `budget_exhausted` (SR-11, POS-401 → KRN-120; ADR-225:32; a coordinator reading, for REC.2) (T105; T121).

  The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket. A `DEFERRALS.md` row is opened at close for each, beside deliverable 11's binding row. D-T87-3 and D-T75a-1 are closed as deliverable 11 states. *(agentic · layer: engineered)*
- [ ] AC10 — The ADR (the next free number after ADR-282).
  - It notes that T87's contract held these items, and that they land here by the coordinator's ruling 1 for T87 of 2026-11-27 (`2026-11-27-T87-ruling-1.txt`, SHA256 `6d14714d425528fc89cad9e0518162e494f006e0ee587d51e95e425f4466a9a7`).
  - It records:
    - the two bodies, their ids, bounds, retention and content slots, and X1's placeholder replaced;
    - the builders' home in `verify`, the gate's `drafts`, and why the kernel builds no `verify.*` body;
    - deliverable 3's head reader, amending ADR-282 decision 7 and D-T87-4's token reading without editing ADR-282 (BM-ADR-01), with the evidence that the run's effect gate moves the head, that this insert's review 1 found the defect before any kernel bound the gate, and why T87's stand-in missed it (T87a ruling 2, guard 3; for REC.2), with the one-writer section (guard 1) and the uncut allow case (guard 2);
    - the commit-first rule per decision value, and how `Observation.validations` is rebuilt from committed facts;
    - `deps.completion`'s factory shape, `verify` in `KERNEL_PRODUCERS`, and the admission of declared validators;
    - each decision value's transition;
    - an `admit` refusal's handling (the allow's drafts committed first; for REC.2);
    - the escalate reading at C0 (the turn closed `awaiting_input`, no escalation kind; for REC.2);
    - the gate fault;
    - the budget-removed verifier's exit (INJ-10j read as T87's `exhausted` ending in `budget_exhausted`; for REC.2, citing SR-11 and ADR-225:32);
    - a decision settled after a cancellation is not committed (K6:269's partial verdicts read as those already committed; for REC.2);
    - the summary's single-validator reading at C0 (ADR-282 decision 2);
    - the offline-score test's separate run, and T91's scoring-run shape (SD-161);
    - S6's line, its handle reading, and the digest shift under `task-state@1`, with INV-K2-1's recorded digest.
  - Each point where the spec, K6, K1, X1 or ADR-282 is silent is marked for REC.2, and D-T87-4's note lists them.

  *(agentic · layer: engineered)*
- [ ] AC11 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected;
  - `pnpm api` drift and semver, with each package's move as recorded: `contracts` additive, `kernel` and `verify` as sized (neither has dependents), and `context` as sized;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift after regeneration;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  On each Node line, the run ledger and the PR body record the `context` kit child's time through `runKit` and krn-221's time, each with its command's start and end loads. No cap or bound moves, and any ADR-267 trigger that fires is recorded. The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These moved here from T87 with their ACs (T87 ruling 1, "MOVES TO T87a"). The manifest's generated index keeps all seven at T87 (Notes). This ticket stamps the first three whole, and T87's PR does not stamp them. It stamps the last four as parts, each naming the part T87 holds: T87's is the gate side (the gate's decisions over the snapshot and token, the finish candidate, finite rounds and the budget-removed verifier's `exhausted`), and this ticket's is the kernel's terminal admission that enforces them, with the token's head.

REQ-KRN-621
REQ-KRN-132
REQ-POS-110
REQ-KRN-612
REQ-KRN-613
REQ-KRN-617
REQ-SCOPE-311

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the kernel stays a composition over its graph row, with no `verify` edge; `verify` imports `contracts` only;
- **enforced safety by default**: a required predicate gates success, and no gate fault, stale token or exhaustion ends a run `completed`;
- **one ledger identity**: a verdict is actionable only after its durable commit, no fact follows a terminal, and scores live in their own runs;
- **live-first acceptance**: a not-scorable verdict is never a pass, and the leg rows are owed (AC9);
- **reserved strings**: the kind, body and refusal names exactly as registered;
- **precedence and the settled-wording table**: SR-11's reading of INJ-10j (AC9);
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR (AC10), with no shared-decision id. SD-140 is T87's, and this ADR amends ADR-282 decision 7. Its consumers are:
  - T88, whose `verify-retry` decides on `Observation.validations` and declares validators that admission now takes;
  - T89, whose `verify` kit runs `VERIFY_CASES` with this ticket's cases;
  - T90 and T94, which bind `deps.completion`;
  - T101, T105 and T121, which run the leg rows;
  - T116, whose LV-06 oracle reads the fold's S6.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-028 (T5);
  - SD-042, SD-178 (T13); SD-015 (T16); SD-068 (T37); SD-126, SD-127 (T51); SD-128 (T64); SD-136, SD-137 (T68);
  - SD-143 (T75a); SD-159 (T86); SD-140 (T87).
- **Kit:** the builders' and deliverable 3's cases join `VERIFY_CASES`, kit-ready for T89's `verify` kit. The fold's battery is in `context`'s kit, whose S3 runs in T82b's shards, so its case ids stay unchanged.
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps all seven ids at T87. This ticket lists all seven, so the validator's seven `reqindex` warnings fall on this file. T87's file has none, since the index assigns all seven to T87.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 1d72fd4;
  - ADR-282's names: `FinishCandidate`, `CompletionToken`, `CompletionDecision` and its five values, `CompletionGate {required, beforeFinish, admit}`, `createCompletionGate`, `CompletionGateDeps`, `VERIFY_CASES`, and the refusal codes `token_invalid` and `completion_stale`;
  - the X1 rows and body anchors; `leg-amendments-r1.csv` lines 8 and 93; K2:912.
- **Hints from earlier gates** (not requirements):
  - The kernel's test ledger refuses an unstated kind and a missing owner producer, and checks each body against its committed schema (`support.ts:241–290`). So the kinds and schemas land first.
  - Registering a new type whose shape already appears inline elsewhere reprints those types, and the classifier sizes that as breaking (chain notes, "Checks"). Compose the bodies from T86's and T87's registered sources, rather than repeating a shape inline.
  - New `contracts` types each need an admission record, and `schemaSources` keeps its named type (chain notes).
  - Regenerate the API reports after the last edit (T68's gate), and declare a new async export in `api/policy.json` (T65's `noRetry`, T75a's `RequestRenderer`).
  - Every kernel test file imports `./no-network.js` first (`surface.test.ts:102–120`), and kernel source has no `env` property (chain notes, T78a).
  - No `tooling/test/` case drove a built kernel at 1d72fd4, and the kernel's own `test/support.ts` is about 1,000 lines. Deliverable 8's harness takes only what deliverables 5, 7 and 8 need.
  - The context kit's child cap is 180 s (ADR-255), and its S3 runs in three shards (T82b). krn-221 took 57 s on v24 and 60 s on v26 in T87's gate.
  - Name binaries by absolute path, check `pwd` inside the worktree, and never use `npx`, a package-manager exec, or `cd` in an env script (chain notes, T69). A final gate wants at least about 12 GiB free (chain notes, T61).
- **Size.** This contract's figures give about 790 to 1,450 changed lines raw:
  - the plan check's figures, about 790: D5's recording about 330, the kernel side about 380, and D-T75a-1's fold about 80;
  - up to about 660 more that the plan check left out or that this contract adds:
    - the builders, the gate's `drafts` and their digest test (about 85);
    - deliverable 3's head reader and its case (about 45);
    - the admission's validators branch and its tests (about 35);
    - the `finishTurn` exit through the gate, with its non-allow decisions (about 55);
    - the gate-fault, escalate and `admit`-refusal branches (about 60);
    - the seam check (about 100), over a kernel-run harness of about 150 in `tooling/test/` that deliverables 5 and 7 share;
    - the memory-store clauses of deliverable 5 and AC2 (about 40);
    - the battery's conversion and the fold test (about 40);
    - the producer mutant and the no-sampling scan (about 20), and guard 1's one-writer window test (about 30).

  That is a floor, not a centre. Recent tickets ran 25–90% over their plan checks: T87 about 46% (about 1,840 to about 2,680), T86 about 89%, T85a about 87%, T85 about 77%, T82c about 62% and T81a about 47%.

  Read at 1.75 times, this budget is about 1,750. If this ticket's own plan check sizes it raw over about 1,750, the worker returns the per-deliverable breakdown and the coordinator rules on the cut. The cuts, in order:
  - deliverable 8's other three cases (moved head, stale snapshot, retry exhaustion), leaving its allow case and the harness (T87a ruling 2, guard 2), which saves about 70 of the seam check's 100;
  - deliverable 9, the fold, which the coordinator re-routes with D-T75a-1;
  - deliverable 7, the offline-score test, to T91, which owns the scoring-run shape (SD-161), with REQ-POS-110's stamp and its AC9 row.
- **Why this is an insert.**
  - T87's plan check sized T87 at about 2,630 changed lines raw, against 1,090 read at 1.75 times (about 1,910).
  - Its proposed cut, the kernel binding and D-T75a-1 (about 460), left about 2,170, still over. Moving D5's recording as well (about 330) left about 1,840, and the coordinator ruled that cut (T87 ruling 1). T87 landed at about 2,680.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
