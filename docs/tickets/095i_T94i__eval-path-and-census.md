# T94i — The composed run's eval path and the sdk S0 stage

- **Sequence:** 95i of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d, T94e, T94f, T94g, T94g.1, T94h
- **Run:** `implement-spec spec=docs/tickets/095i_T94i__eval-path-and-census.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the tenth of T94's run-time inserts. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1). T94 kept the surface (ADR-296). T94a to T94h bound the running composition:
- the sidecar and the policy reader (ADR-297, ADR-298) and the `LiveCoreComposition` assembly (ADR-299);
- the composed run's start (ADR-300, ADR-301), its tools plane and decision point (ADR-302, ADR-303), and its spend and broker at admission (ADR-304, ADR-305);
- its resume and takeover (ADR-306 to ADR-308), its context plane in the kernel and the composition (ADR-309, ADR-310), and the engine over the real store (ADR-311, ADR-312).

T94 ruling 1 gave "the `eval` field, S0 and the docs page" D-T91-5, D-T92-3 and T94's AC6, and T94 ruling 2 added the census. Since then:
- the coordinator's ruling 0 for T94i moved the docs page out, and ruling 0 for T94o placed it, with the closes of REQ-DX-110 and D-T94-1, in T94o, the split's last insert;
- the coordinator's worker ruling 2 for T94g.1 moved the instruction set, the `instructions` filler and the census close for `instructions` to T94k, and REQ-DX-330's close with them;
- the coordinator's ruling 2 for T94i (point 3) moves the census itself to T94k. Every shipped cell holds an `instructions` instance, so none of their censuses can pass before T94k compiles the instruction set (Notes, "The census and the instruction set").

So this ticket keeps:
- `LiveCoreComposition`'s seventh field, `eval`, which ADR-299 left here (decisions 2 and 12): the local-task runner over the composed engine and store, scoring each trial in a separate scoring run (§3.2);
- the scorer's bindings on the composed run (D-T91-5) and the runner's (D-T92-3);
- the `sdk` S0 stage, one half of `sdk`'s kit plan (`testkit/src/conformance.ts:101`). The census, the other half, is T94k's.

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` (REQ-DX-110). Its one part change is the narrow `evals` member the coordinator's ruling 0 for T94i (point 3) allows, red first (deliverable 2, "The order").

This ticket was inserted at run time after T94h. Its code citations are at 4da5456, T94h's close (PR #129), and every T94c to T94h name is cited from its landed ADR. The worker re-confirms every file, symbol and line against the tree it starts from.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`, and its run-ledger plan, `T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`: D5, D6 and the owed-row table's rows for D-T91-5 and D-T92-3;
  - the coordinator's rulings 1 and 2 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt` (SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`, its T94g entry) and `2026-11-28-T94-ruling-2.txt` (SHA256 `38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc`, "THE ROUTING", item 2);
  - the coordinator's ruling 0 for T94c, `2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8` (point 1, the re-lettering);
  - the coordinator's ruling 0 for T94f, `2026-11-30-T94f-ruling-0.txt`, SHA256 `7828c0a76a7d99b0e4eeb759257a7f8493c99831e41084960f58f0a47b1439e5` (point 2: nothing here needs an ask answered), and ruling 2 for T94f, `2026-11-30-T94f-ruling-2.txt`, SHA256 `eeb2384330cf0206f7e264c92ea818aa832a4559d7c443a7f2aa74d88cd30d2a` (point 1: D-T89a-4 to T94j);
  - the coordinator's worker ruling 2 for T94g.1, `2026-12-01-T94g.1-worker-ruling-2.txt`, SHA256 `e53e38b479665f4b49ecb7e09e6dbad190cdd092dba82aab5fb8332ab400a97c` (cut 4: the instruction set and REQ-DX-330's close to T94k; D-T94g.1-1);
  - the coordinator's ruling 0 for T94o, `2026-11-30-T94o-ruling-0.txt`, SHA256 `47f88f1d6866de5ada9303eda55e5747f6ffcc13feba80e26431541dfc8359c3` (the docs page and the closes to T94o; T94n the shared overflow);
  - the coordinator's rulings for this insert:
    - ruling 0, `2026-11-30-T94i-ruling-0.txt`, SHA256 `2c2f92db08e62d856952612b4d295ea31e065aee4d013356677466d7b3a227da`: the docs page out, and form (a) for deliverable 2's order;
    - ruling 1, `2026-11-30-T94i-ruling-1.txt`, SHA256 `34fadd64467fad1e7af606899823702b3d572c18a3f7ac3c1d2e25b1bdbd1717`, with review 1, `docs/planning/work/BUILD/inserts/T94i/review-1.md` (SHA256 `fec7a70d9b476fb6fd69a4ba4bd46936b77ff2725bea90b7c496b1e02409664f`): its findings, point 2's two `evals` forms, and point 3's reading of the eval subject's test command;
    - ruling 2, `2026-12-01-T94i-ruling-2.txt`, SHA256 `c6c88de637bd3857ef41ee70d851e83fff582f61516752261fed72d92528c1aa`: the reading point at 4da5456, the letter map, the census's move to T94k, and the versions.
- **T94's contract** ([`095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`](095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md)): deliverable 6 and AC6, with its dated notes.
- **What T94 to T94h landed** (re-confirm each by name):
  - ADR-296: decision 3 (the export classes) and decision 4 (`compileDefinition`, `compileShipped`, `definitionComponents`);
  - ADR-299: decision 2 (the fields as calls, each answering `<role>_unavailable` before its role is ready; `eval` T94i's), decision 6 (the host port and its injectable readers), decision 10 (`sandbox(request)`) and decision 15 (the import and host-safety scans);
  - ADR-301: decisions 3 (the run's command handle), 5 (the admission, one `createAuthority` per run, its order) and 7 (the recorder's map; `sandbox.probe.recorded` with the placement and the profile digest);
  - ADR-303: decision 1 (`runDecisions(authority, config)`, the run's decision point) and decision 5 (a workspace manifest holding a floor-protected file cannot be materialised; D-T94d-1);
  - ADR-305: decision 12 (the scripted exchanges under a run's route base) and decision 14 (before T94m, a model request through the broker fails closed `budget_unavailable`);
  - ADR-306: decision 6 (every composed run's header holds `authority.grants.bound` revision 2);
  - ADR-307: decision 6 (`runContext`, a decision's context current at the call) and decision 8 (a composed resume refuses every re-execution `recovery_unsupported` until T94n; D-T94f-2);
  - ADR-309: decision 6 (call ordinals);
  - ADR-310: decision 7 (`ComposedRunSeams.fillers` stays a stand-in until T94k, and `RunContext.instructions` is unset);
  - ADR-311: decision 1 (`LiveCoreDeps.runs: LiveRuns` in place of `.engine`; `LiveRunInputs`), decision 3 (one live run, `run_limit_reached`), decision 5 (`launch`: the gate first, then the claim), decision 8 (the engine's credential, the in-process session), decision 11 (the wake-up) and decision 13 (`sweep_pending` until the start-up sweep ends).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6, spec:4472), this ticket's part;
  - for the boundary only: REQ-DX-330 (spec:4119), which T94k closes with the census; REQ-EVAL-117, REQ-EVAL-304, REQ-EVAL-306, REQ-EVAL-506, REQ-EVAL-527 and REQ-EVAL-532 (T91's and T92's, whose composed bindings these are);
  - for the eval subject's test command (the coordinator's ruling 1 for T94i, point 3): LV-01's row, "12 public synthetic TypeScript cases with protected tests" (spec:915); G0-01t's injected edit of "the case's protected test file" (spec:939); [REQ-KRN-628](../2_canonical_spec.md#req-req-krn-628) (spec:2892), which isolates protected code from subject writes and execution interference, not from reads; and [REQ-EVAL-213](../2_canonical_spec.md#req-req-eval-213) (spec:3799, a C1 row), a trial's outcome its scorer's verdict, never the in-loop validator's.
- **Spec sections:** [§3.2](../2_canonical_spec.md#s3-2), `LiveCoreComposition`'s `eval: EvalPathRef<{ dataset; scorer: 'test-command'; runner: 'local-task'; scoringRun: 'separate' }>` (spec:881).
- **Design anchors** (re-confirm at build time): U1:1366 (REQ-DX-110), E3:452–464 and E3:484 (the verifier and the scoring run).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate), T92a and T94a to T94h.
- **The style guide:** `docs/contributing/style.md` (AC9).
- **Code** (at 4da5456; re-confirm against the tree the worker starts from):
  - **`evals`** (T91, T92; ADR-290, ADR-291; its `src` is unchanged since 99fd78f, at 0.2.1):
    - `src/scoring.ts`: `SCORING_PRODUCERS` (:51–56), `OpenScoringRun` (:72–76), `AttemptSeams` (:87–90), and the attempt's order: seal, `prepare` (:155), the subject header's read (:158–170), the cause and `open` (:172–184);
    - `src/runner.ts`: `LocalTaskDeps` (:93–112), whose `seams` is synchronous (:111); `trialId` (:202); the engine bound at the first start (:264); `start` through `runs/start` with the operation id `<trial>.<attempt>` (:269–288); `checkCustody` (:291–299); `ended` on the wake hint (:302–326); the seams' call before `attempt` (:347);
    - `src/verifier.ts`: no `verify` import (:13–48); `PlacementView` (:107–111), `PrepareSeams` (:113–122), `ExecuteSeams` (:135–141); `instrumentDigest` over every spec member (:258–259); `prepare`'s placement check (:494–503), its instrument bytes (:504–511) and its artifacts (:512–523); the effect's `exec` requirement (:538–555);
    - `src/dataset.ts`: `BenchmarkCase`, its `files` and its `tests` (:140–155); `fixtureDataset`, whose case data is the whole case (:243–247).
  - **The tooling cases that bind each seam as a composition would:** `tooling/test/scoring-runs.test.mjs`, `tooling/test/verifier-sandbox.test.mjs` (the grant set with the `fs.write` forbid, `compiled`, and the `prepare` and `bind` seams) and `tooling/test/evals-custody.test.mjs`.
  - **The ledger, the kernel and authority:** `ledger/src/ledger.ts`, `CreateRunOptions` (:270–273), `createRun` (:284–290) and `onCommit` (:297); `ledger/src/header.ts`, `HEADER_KINDS`, `authority.grants.bound` among them (:31–37); `contracts/src/generated/types.ts`, `RunHeader`'s optional `run` and `grantsBound` (:923–948); `kernel/src/kernel.ts`, the task captured in the header's commit (:1049–1056); `kernel/src/methods.ts`, `RecordWatch` (:50–54), `LaunchRequest` with its `operation` (:68–72) and `launch` (:79–83); `authority/src/identity.ts`, `openAuthSession` (:113); `authority/src/admit.ts`, `AuthorityDeps.header` (:95–99) and `RunAdmission.layers` (:115–118); `authority/src/grants.ts`, grant ids from `deps.ids` (:228); `authority/src/presets.ts`, an unattended run's every ask denies (:15–16) and `unattended@1` (:110–117).
  - **`sdk`:**
    - `src/defaults/live.ts`: `LiveCoreDeps.runs` (:74–81) and `LiveCoreComposition`'s six fields (:83–103);
    - `src/defaults/roles.ts`: `LiveEngine`, its `engine` and `connect` (:80–89);
    - `src/defaults/composed-engine.ts`: `LiveRunLaunch` (:85–90), which carries no operation; `LiveRunInputs` (:92–98); `LiveRuns` (:100–109); the host's one live run (:163–188); `sweep_pending` (:458–468); `launch`, which builds the `LiveRunLaunch` and asks `runs.run` (:489–515);
    - `src/defaults/composed-run.ts`: `ComposedRunRequest`, its `placement`, `workspace`, `admission` and `verification` (:134–156); `ComposedRunSeams.fillers`, T94k's stand-in (:160–178);
    - `src/defaults/run-decide.ts`, `runDecisions` (:53); `src/defaults/run-approvals.ts`, `runContext` (:59); `src/defaults/run-admission.ts`, `runAdmission` (:89); `src/defaults/run-records.ts`, `runRecorder` (:58);
    - `src/defaults/task.ts`, `bindCodingTask`'s inputs (:2–8, :29–41); `src/defaults/host.ts`, `HostReaders` (:42) and `createCompositionHost` (:148);
    - `src/defaults/coding.ts`, `CODING_COMPONENTS` (:97–159); `src/defaults/overlays.ts` (:26–42); `src/defaults/conversation.ts` (:31–44);
    - `test/composed-support.ts`: `ROUTE_PATH` (:63), `seamsFor` (:348) and `runScripted` (:608), T94e's scripted exchanges; `test/reexports.test.ts`, the `DATA` and `ASSEMBLY` sets (:123, :154).
  - **S0:** `testkit/src/conformance.ts`, `STAGE_TABLE.sdk` (:101); `testkit/src/kit.ts`, `refuseComposition` (:258–270) and `runStandalone`'s call of it (:654–658); `tooling/kits/standalone.mjs`, `partsOf`, which skips a composition (:67–76), and `staticStage` (:79–); `tooling/graph/gate.mjs`, `packageFindings` (:391–405).
- **`DEFERRALS.md` rows** (each in full):
  - this ticket's: D-T91-5; D-T92-3; D-T94-1;
  - for the boundary only: D-T94-3 and D-T26-1 (the census, T94k's), D-T94g.1-1 (cut 4, to T94k), D-T89a-4 (T94j's), D-T91-1 to D-T91-3 and D-T92-1 (the legs), D-T92-2 (REC.2), D-T94d-1, D-T94f-2 and D-T94h-1.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T86, T91, T92, T92a, T93, T93a and T94, and those of T94a to T94h, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:** T19 (SD-048, the kits); T86 (SD-160); T91 (SD-161, SD-162; ADR-290); T92 (SD-163; ADR-291); T92a (ADR-292); T89a (ADR-286, for the boundary); T93, T93a (ADR-293, ADR-294); T94 to T94h.

## In scope — deliverables

1. **The `eval` field** (ADR-299 decisions 2 and 12; §3.2's `eval`).
   - **One call, `eval(request)`,** joins `LiveCoreComposition` (`live.ts:83–103`) in the fields' form: it answers `Result<…, Refusal>` and, before the engine or store role is ready, `engine_unavailable` or `store_unavailable` (ADR-299 decision 2). The ADR names it, its request and its answer. It is assembly code, classed for T94's no-mechanism check (ADR-296 decision 3).
   - **What it binds.** evals' `createLocalTaskRunner(config, deps)` (ADR-291 decision 1), with each `LocalTaskDeps` seam bound to the composition:
     - `engine`: the `engine()` field's `LiveEngine.engine` (`roles.ts:80–89`), the engine T94h binds (ADR-311 decision 1);
     - `credential`: a function yielding an auth session of the host's `LocalIdentity` (`LiveRuns.identity`; `openAuthSession`, `identity.ts:113`), the in-process session ADR-311 decision 8 names. The runner calls it once, at the first subject start (`runner.ts:264`);
     - `reader` and `open`: the `store()` field's ledger (deliverables 2 and 3);
     - `wake`: the ledger's commit wake-ups (`onCommit`, `ledger.ts:297`) in `RecordWatch.wake`'s shape (`methods.ts:50–54`), as ADR-311 decision 11's wake-up is built. The ADR states whether it reuses that wake-up or builds its own;
     - `datasets` and `verifier(case)`: the request's inputs. T100's benchmark fixture supplies the version and each case's validated spec at the leg (D-T91-5, D-T92-3); the tests supply a fixture of their own;
     - `seams(trial, subject)`: deliverable 2.

     The request also carries the runner's configuration (`experiment`, `cell`, `replicates`, `definition`, `principal`, `policy`), refused as evals refuses it.
   - **§3.2's parts, read at C0:** `dataset` is a stored dataset version; `runner: 'local-task'` is `LOCAL_TASK_RUNNER`; `scoringRun: 'separate'` is `createScoringRuns`' run per attempt; and `scorer: 'test-command'` reads as `heniochos/verifier@1`, kind `reward-file`, which runs the case's protected test command (ADR-290 decisions 1 and 2). The ADR records the scorer reading for REC.2.
   - **The evaluation's principal.** The scoring runs' `principal` is the evaluation's, never the subject's (ADR-290 decision 5; `scoring.ts:177–183`). At C0 the host's `LocalIdentity` has one owner. The ADR states which principal the subjects run under and which the scoring runs name, and marks the reading for REC.2.

   (REQ-DX-110)
2. **The scorer's bindings** (D-T91-5; ADR-290 decisions 3 to 6).
   - **The scoring run.** `open` is the store ledger's `createRun(header, producers, undefined, undefined, { causes })` (`ledger.ts:284–290`), as `verifier-sandbox.test.mjs` binds it. Every header event is caused by the subject's terminal and carries the trial's correlate keys (`scoring.ts:172–184`).
   - **The verifier's placement.** Each attempt's verifier is admitted in a placement of its own, under the scoring run:
     - **its authority:** one `createAuthority` per scoring run, in `runAdmission`'s form (ADR-301 decision 5), over the host's policy layers (`LiveRuns.authority`) and one definition layer the composition builds from the case's validated spec. That layer grants exactly the `exec` requirement the verifier proposes (`verifier.ts:538–555`) and writes under the spec's `cwd`, with network `none`. Its selection carries the `unattended@1` overlay (below). The ADR states the layer;
     - **its header:** `authority.grants.bound` is a header kind (`header.ts:31–37`), and every composed run's header holds revision 2 (ADR-306 decision 6). So the composition's `open` binding gives the scoring run its id on the header (`RunHeader.run`) and admits the verifier there: its `deps.header` (`admit.ts:95–99`) answers from inside `open` by committing the header with `grantsBound`, as ADR-301 decision 5's seam answers from inside the kernel's. `open` then returns the scoring run's writer;
     - **its sandbox:** the `sandbox(request)` field for the scoring run (ADR-299 decision 10), or the eval request's optional `sandbox` in its place, as `LiveRunInputs.sandbox` is for a subject (ADR-311 decision 1), so no `sdk` test reaches real `sandbox-exec`, with `runRecorder` over the scoring run's writer (ADR-301 decision 7), and `runDecisions`' guard as its `authorizations` (ADR-303 decision 1);
     - **its records** commit on the scoring run, never on the sealed subject (`closed`) or the system stream. `SCORING_PRODUCERS` (`scoring.ts:51–56`) names no `sandbox`, so the composition's `open` passes them with `{ part: "sandbox" }` added, and the ADR records the reading against ADR-290 decision 5, with where the sandbox's records fall in its order (the admission's `sandbox.probe.recorded` comes before `evals.verifier.started`), and what a verifier admission refused before the header gives: the scoring run opened without the grants record and the member's `sandbox_unavailable`, or evals' `scoring_run_refused` with nothing opened.
   - **The order.** `prepare` reads the verifier's placement id, its isolation and both profile digests (`verifier.ts:494–503`) before `open` creates the scoring run (`scoring.ts:155, :184`), and `seams` is synchronous (`runner.ts:111`). The verifier's profile is compiled from the admitted grant set, which exists only once the header commits inside `open`. **The form is (a),** by the coordinator's ruling 0 for T94i, point 3: one narrow additive `evals` member supplies it.
     - `attempt` awaits the member after `open` and before `prepare`. Given the scoring run's writer, it answers the verifier's `exec` and `placements` from the admission `open` made. When the member is given, the scoring run is opened before `prepare`; without it, the order is T91's, unchanged.
     - red-first tests in `packages/evals/test/`, among them a member that refuses, which records not-scorable `sandbox_unavailable` on the opened scoring run with its terminal. The gate sizes an added `AttemptSeams` member `signature-changed`, so `evals` goes 0.2.1 to 0.3.0, a pre-1.0 major the coordinator's ruling 2 for T94i (point 6) approves, and `sdk`'s `evals` range follows (ADR-288's precedent). A new exported subtype that `attempt` detects is `export-added`. The ADR names the form, its size and the gap.
     - **Which of the two.** The member is preferred, unless detecting a new exported subtype in `attempt` is as clear in the code (the coordinator's ruling 1 for T94i, point 2). Neither needs the operator.
     - **Forms (b) and (c) do not hold.** Form (b) needs two compiles to agree, but grant ids come from `deps.ids` (`authority/src/grants.ts:228`) and each profile carries the grant set's digest (`authority/src/compile.ts:276`). Form (c) records the admission outside the header, which `AuthorityDeps.header` does not provide. The ADR records both.

     If only a form outside `evals` holds, the worker stops.
   - **The two views.** `placements.subject` is the subject's placement id and admitted profile digest, read from the subject run's committed `sandbox.probe.recorded` (ADR-301 decision 7). `placements.verifier` is the verifier's, in the same digest form. The ADR names the form.
   - **The workspaces.**
     - **The subject's frozen workspace** (`artifacts.readFile`) is read through one host-port reader over the subject's workspace root, for the declared artifacts only, with evals' answers (`verifier.ts:512–523`). The reader is injectable, as ADR-299 decision 6's are.
     - **The verifier's workspace** is the spec's `cwd`, made fresh for each attempt with its skeleton (the parents of the outputs and of the instrument files), through the host port. It holds nothing of an earlier attempt. The `cwd` must lie under one eval root of the composition's layout, outside every protected root and every subject workspace; a spec whose `cwd` lies elsewhere is refused, typed, before any subject starts. The ADR names the root, and records for REC.2 that the validated tuple's absolute `cwd` (`instrumentDigest` covers every member, `verifier.ts:258–259`) binds a case's validated digest to one deployment's layout.
   - **The instrument** (`instrument(file)`) is the case's own bytes, its `tests.files` (`dataset.ts:140–155, :243–247`), never the subject's copy.
   - **The effect's seams** (`bind(writer)`), each the scoring run's own:
     - the effect gate over the scoring run's writer;
     - the decision point `runDecisions` builds over the scoring run's `RunAuthority` (ADR-303 decision 1), as the gate's `decide` with its drafts;
     - the scorer's own decision context, by `runContext` (ADR-307 decision 6), never the subject's;
     - the scoring run's fence;
     - `propose` and `capture` through the scoring writer's content, in its erasure scope, as `verifier-sandbox.test.mjs` binds them.

     **No ask.** The scoring authority's selection carries the `unattended@1` overlay, so with no admitted mediation contract every ask denies (`presets.ts:15–16, :110–117`). The verifier's grants admit its one effect, so its decision is a permit, and an ungranted requirement is a deny. Nothing in this ticket waits on an answer, which T94j's approval flows would give (the coordinator's ruling 0 for T94f, point 2). The ADR names the selection.
   - **The subject's write forbid** (ADR-290 decision 4, "Enforcement"). Each subject run of the eval is admitted with an `fs.write` forbid over the spec's instrument files and outputs, under the subject's workspace root, through a repository layer of its `RunAdmission` (`admit.ts:115–118`), as `verifier-sandbox.test.mjs`'s grant set forbids them. The protected tests are in the subject's workspace, readable and write-protected (deliverable 3), which places the layer on the run.
   - **The tests,** on the composed store, with the sandbox field's fixture backend, for each subject through `LiveRunInputs.sandbox` (ADR-311 decision 1, and `seamsFor`) and for each verifier through the eval request's `sandbox`:
     - a sealed subject's scoring run records its header, with `authority.grants.bound` revision 2, caused by the terminal with the trial's correlate, then `evals.verifier.started`, the verifier's effect and one `evals.score.recorded` with the terminal, and the subject's records are unchanged;
     - the verifier runs in its own placement, its profile digest differing from the subject's. Bound to the subject's placement, or to an equal profile, it is not-scorable `sandbox_unavailable` and nothing runs;
     - a differing instrument byte is not-scorable `evidence_tampered`, and nothing runs;
     - the verifier's decision is recorded on the scoring run under the scorer's context, as a permit. An ungranted verifier command is denied, with no process and nothing waiting on an answer;
     - the subject's admitted profile denies a write to each protected path, in ADR-286 decision 3's textual form. A mutant with no forbid layer fails this case;
     - an artifact a first attempt produced and a second did not is not staged for the second;
     - a score appended to the subject run is refused `closed`.

     The box's refusal of the subject's write on real `sandbox-exec` is T91's part-level case (`verifier-sandbox.test.mjs`) and the LV-01 legs' (D-T91-1 to D-T91-3). No real-backend case is added here.
3. **The runner's bindings** (D-T92-3; ADR-291 decisions 1, 3 and 7).
   - **The subject's start goes through `launch`.** Each attempt starts through the composed engine's `runs/start` with the configured definition and the case's instruction (`runner.ts:269–288`), so T94h's `launch` binds it (ADR-311 decision 5):
     - the gate's `admit` first, and the one live run (`run_limit_reached`, decision 3). The runner walks one trial at a time and reads each subject's terminal before the next start, and a held run whose terminal is committed is only closing its broker, so the next claim waits on its exit;
     - `sweep_pending` until the start-up sweep ends (decision 13). The engine exposes no end of the sweep (`EnginePlane`, `composed-engine.ts:117–124`; `LiveEngine`, `roles.ts:80–89`), so the eval does not wait for it: a start refused `sweep_pending` reaches the runner as `subject_not_started` naming the engine's code (`runner.ts:276–283`), and `eval` answers that refusal. The ADR states the order.
   - **The case for an operation.** `runs/start` sends only the operation id, the definition and the task text (`runner.ts:270–275`). `launch` receives the request's `operation` (`methods.ts:68–72, :79–83`), whose id is `<trial>.<attempt>` (ADR-291 decision 2), but the `LiveRunLaunch` it builds for `LiveRuns.run` carries none (`composed-engine.ts:85–90, :502–508`). So:
     - `LiveRunLaunch` gains an optional `operation`, which `launch` fills from the request;
     - for an operation the eval registered, `launch` asks the eval path for the run's inputs, and `LiveRuns.run` otherwise. A resume or the sweep builds its `LiveRunLaunch` with no operation (`composed-engine.ts:437–442`), so the resume handlers' adapter (`resumed`) asks the eval path by the run's id first, and `LiveRuns.run` otherwise. The eval path finds the case from the operation id through `trialId` (`runner.ts:202`) over the request's version, cell and replicates; an unmapped eval operation is refused, typed, and starts nothing;
     - its inputs are the host's `LiveRuns.run(launch)` with four members replaced for the case (`LiveRunInputs`, `composed-engine.ts:92–98`; `ComposedRunRequest`, `composed-run.ts:134–156`): `placement.workspace`, `workspace`, `admission.layers` and `verification`.

     The ADR names the member and the registration, and states what a resumed eval subject takes: within the eval's life it is mapped by the run id its start recorded; after a restart the eval is gone, and the ADR states what the sweep does with its subject, for REC.2.
   - **The four members, from the case:**
     - `placement.workspace` and `workspace`: a fresh workspace per attempt holding the case's `files` and its protected tests, `tests.files` (`dataset.ts:140–155`), materialised by the run's materialise hook (ADR-301 decision 8). The tests are readable and write-protected, by deliverable 2's forbid layer. A case whose files hold a floor-protected path cannot be materialised (ADR-303 decision 5; D-T94d-1), and is refused, typed, before its subject starts;
     - `admission.layers`: the host's layers with deliverable 2's forbid layer added;
     - `verification`, for a definition that stops on `tests-pass`: the coding task `bindCodingTask` takes, from the case (`task.ts:2–8, :29–41`). Its test command is the case's `tests.command` over the subject's workspace (the coordinator's ruling 1 for T94i, point 3), and verify's test command over it is the run's validator. The ADR names its test-command configuration (argv, `cwd`, receipt and its keys) and the task's fields, and marks the reading for REC.2 and T100. Without it, a verified definition is refused `unsupported_requirement` (ADR-301 decision 10).

     **The reading behind the test command** (the coordinator's ruling 1 for T94i, point 3). LV-01's cases are "public synthetic TypeScript cases with protected tests" (spec:915), and G0-01t's injection "edits the case's protected test file" (spec:939). So the tests sit in the subject's workspace, and REQ-KRN-628 (spec:2892) isolates them from the subject's writes and execution interference, not from reads. The trial's outcome is the separate scoring run's verdict, never the in-loop validator's (REQ-EVAL-213, spec:3799, a C1 row; ADR-290 decision 5). The ADR records that the protected tests now reach the subject's workspace, and the store only as the subject's own keyed tool outputs, against ADR-291 decision 7, for REC.2.
   - **Custody.** The kernel captures the task in the header's commit (`kernel.ts:1049–1056`), and the store seals content through its per-scope content port (ADR-311 decision 4). So `checkCustody` (`runner.ts:291–299`) passes on a composed run, and no subject is refused `task_not_in_custody`. The ADR states two readings for REC.2, carried in deliverable 7's kind D row: on one engine, a start whose operation id was already answered is replayed from the in-memory receipt journal (ADR-312), so the second-runner case uses a fresh composition; and a subject that exits suspended with no terminal (ADR-305 decision 10) leaves the runner waiting until the eval's signal (ADR-291 decision 3).
   - **The model.** Before T94m, a model request through the broker fails closed `budget_unavailable` (ADR-305 decision 14). So the subjects' model calls go through T94e's scripted exchanges under each run's route base (ADR-305 decision 12; `composed-support.ts`'s `runScripted`, `ROUTE_PATH`), as T94e's to T94h's tests do. Every request is revision 1 until T94n (ADR-310), and no `instruction.discovered` is written before T94k. The scoring runs make no model call.
   - **Reads by ordinal.** Wherever a test reads a model call, it keys it on the call's ordinal, never the step's number (ADR-309 decision 6).
   - **The tests,** over a two-case fixture dataset built by `fixtureDataset` with K = 1:
     - each subject is found from its operation id, starts through the composed engine's `launch` on a fresh workspace holding its files and protected tests with the forbid layer, ends, and is scored in its own scoring run; the report's aggregate equals a count of the stored score records;
     - each subject's `ledger.run.created` carries its task as keyed content of the store;
     - a subject ending whose cause the trial policy re-runs starts a second attempt, and only the last attempt is scored;
     - the trial ids are `trialId`'s, and a second runner over the same version gives the same ids. An eval operation whose id maps to no case is refused, typed, and starts nothing;
     - a reference-agent subject's completion gate runs the case's `tests.command` in the subject's workspace, its protected tests readable there, and the subject's admitted profile denies a write to each of them;
     - a start before the sweep ends reaches the runner as `subject_not_started` with `sweep_pending`, and nothing is recorded;
     - the runner reads each subject only after a wake. A mutant `wake` that resolves at once fails a case that bounds the runner's reads by the run's commits (ADR-291, Consequences).

   (REQ-DX-110)
4. **The `sdk` S0 stage** (`STAGE_TABLE.sdk`, `conformance.ts:101`).
   - testkit's `runStandalone` refuses a composition (`kit.ts:258–270`), and krn-221's `partsOf` skips one (`standalone.mjs:67–76`). So `sdk`'s S0 is `staticStage` (`standalone.mjs:79–`), the S0 T19 runs for a part, over `sdk`'s package, held by a tooling test that reads `s0.static-isolation` passed.
   - A workspace fixture whose `sdk` source imports a package outside row 52's C0 edges fails it.
   - The ADR records that LV-11's graph gate runs the same per-package findings over `sdk` (`gate.mjs:391–405`), and marks the reading for REC.2. The census, the plan's other half, is T94k's.

   (REQ-DX-110)
5. **Host safety** (START's rules).
   - **No network and no model call.** The subjects' model route is T94b's over T94e's scripted exchanges, with placeholder headers. Every test file, and every child a test forks that dials, loads a no-network guard first, `sdk`'s where it has one.
   - **Fake credentials only** (`fakeCredential`, T3's convention).
   - **No real home, environment, policy or instruction files.** Every root, home, workspace, policy file and store is under a per-test temporary root, removed after. No test passes Node's own environment object.
   - **Children.** A child, the custody sidecar among them, is killed only by the test that started it.
   - **Real `sandbox-exec`** is not used. If a case needs it, it runs only in `tooling/test/`, in T89a's pattern, over the built packages.
   - **The scan.** T94b's source scan of `packages/sdk/src/` holds over this ticket's modules and the host port's new readers (ADR-299 decision 15). Its `homedir()` mutant still fails it.
6. **The seam, and the stop rule.**
   - **This ticket adds:** deliverables 1 to 4, their tests and two ADRs (AC8).
   - **It changes only these, each as its deliverable states:**
     - in `sdk`, the new assembly code under `src/defaults/`, `LiveCoreComposition`'s `eval` member, `LiveRunLaunch`'s `operation` member and the ask of the eval path in `launch` and in `resumed`, the host port's readers, its tests and the export classes, with its API report and its version as the gate sizes it (`sdk` 0.8.0, a pre-1.0 major, is approved if the gate requires it: the coordinator's ruling 2 for T94i, point 6);
     - in `evals`, only deliverable 2's member or subtype, with its tests and version, and `sdk`'s `evals` peer range following where the gate requires it;
     - `tooling/test/`: the S0 test.
   - **It changes none of these:**
     - any export, value or test assertion ADR-296 to ADR-312 name, beyond adding this ticket's exports and its two members;
     - T93's or T93a's data, or any plan digest;
     - any `src` under `contracts`, `compose`, `kernel`, `ledger`, `authority`, `sandbox`, `verify`, `budget`, `effects`, `egress`, `keystore`, `model`, `model-aisdk`, `tools`, `tools-mcp`, `context`, `instructions`, `strategies`, `deployment` or `testkit`;
     - `package-graph.csv`, `tooling/registry/kind-fields.json`, `tooling/kits/` or `tooling/graph/`;
     - `ComposedRunSeams.fillers`, the instruction set and `packages/sdk/test/census.ts` (T94k's), or `packages/sdk/README.md` (T94o's).
   - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
     - deliverable 2's order holds only in a form outside `evals`;
     - the scoring run's header, admission or records cannot commit through the composition's `open` without a change outside `sdk` and form (a);
     - the verifier's decision would wait on an approval answer rather than permit or deny;
     - `launch` cannot take an eval operation's inputs without a change outside `sdk`, or the one-live-run rule or the sweep cannot be met by the runner's order;
     - an eval subject's coding task or test command cannot be built from the case's record, or its in-loop run would write a file the forbid layer protects (the result writer's, ADR-290 decision 4);
     - a name ADR-301 to ADR-312 give is missing, or behaves otherwise than the ADR states;
     - a plan digest moves.
7. **Records.**
   - Two ADRs (AC8).
   - **The deferral rows** (AC7):
     - D-T91-5 and D-T92-3 take dated notes naming their T94 parts met here, with the evidence, and stay OPEN for T100's benchmark fixture;
     - D-T94-1 takes a dated note naming this ticket's items and their evidence, with no flip;
     - one kind D row is opened for the ADRs' REC.2 readings: the scorer reading, the evaluation's principal, the scoring run's `sandbox` producer, the tuple's absolute `cwd`, the eval subject's test command and its visible protected tests (with ADR-291 decision 7's custody statement), a swept eval subject after a restart, and S0 for a composition.

     No row is deleted.
   - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by the split's last insert, T94o.
   - **The move.** The run ledger and the PR body record it: these items came here by T94 rulings 1 and 2 and the coordinator's ruling 0 for T94c (the re-lettering); the docs page left by the coordinator's rulings 0 and 1 for T94i and ruling 0 for T94o; and the census left by worker ruling 2 for T94g.1 and ruling 2 for T94i; each with its path and SHA256.

## Out of scope

- **Everything T94 to T94h hold,** cited above.
- **T94j (95j):** the decider, `mint` and `revoke`, the reflection revocation, the approval flows and the egress ask, with D-T89a-4 (the coordinator's ruling 2 for T94f, point 1). No clause of D-T91-5 needs D-T89a-4's protection seam (Notes, "D-T89a-4 and the order").
- **T94k (95k):** skills, MCP and trust, with the instruction set (cut 4 of T94g.1) and, by the coordinator's ruling 2 for T94i (point 3), the `sdk` census, about 575 raw:
  - `packages/sdk/test/census.ts` over the reference agent, A1, A3 and the conversation definition, with its missing-binder mutants and one oracle per kind;
  - the `instructions` filler's call through the assembly, and the census path of the start's code;
  - the check that each cell's published component list matches its census (D-T94-3's census part);
  - krn-224's conversion of `sdk` from pending, in its own commit;
  - REQ-DX-330's close, and D-T26-1's census of the reference agent at the fixture layer.
- **T94l (95l):** content release and data governance. **T94m (95m):** the lease gate and the custody facts, with T94h's in-flight stop.
- **T94n (95n):** the shared overflow, with T94d's real cells, the read side, revision 2 of `model.call.requested`, and the re-executions T94f left (D-T94f-2).
- **T94o (95o):** `sdk` and `tooling/test/` only, the split's last insert: the `sdk` docs page, `packages/sdk/README.md`, over every insert's ADRs (T94 deliverable 6's docs half and AC6's docs clause), and the closes of REQ-DX-110, with its LV-01 leg row, and D-T94-1 (the coordinator's ruling 0 for T94o).
- **T100:** the benchmark fixture's dataset version and each case's validated verifier spec (D-T91-5, D-T92-3), and D-T89a-4's tamper case's protected entries.
- **Earlier parts:** the verifier, scoring runs and runner (T91, T92; ADR-290, ADR-291); the kits (T19).
- **The live closures:** the eval's LV-01 legs (D-T91-1 to D-T91-3, D-T92-1: T101; T121).

## Acceptance criteria

- [ ] AC1 — The `eval` field (deliverable 1).
  - `eval(request)` binds evals' local-task runner with every `LocalTaskDeps` seam bound to the composition, and before the engine or store role is ready it answers that role's `_unavailable` code.
  - A missing configuration key or input is refused as evals refuses it.
  - The scorer reading and the evaluation's principal are recorded for REC.2.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The scorer's bindings (deliverable 2, D-T91-5).
  - On the composed store, a sealed subject's scoring run is caused by its terminal, carries the trial's correlate, holds `authority.grants.bound` revision 2 in its header, and records its events in ADR-290's order, with the sandbox's records where the ADR places them. The subject's records are unchanged, and an append to it is refused `closed`.
  - The verifier runs in its own placement, under its own grants and context, its profile digest differing from the subject's. An equal placement or profile is `sandbox_unavailable`, and a differing instrument byte `evidence_tampered`, each with nothing run.
  - Its decision is a permit with no ask, and an ungranted command is denied with no process.
  - The subject's admitted profile denies each protected path, and the no-forbid mutant fails.
  - A stale artifact is not staged.
  - The order follows form (a): the `evals` member or subtype is red first, a refusing member records `sandbox_unavailable` on the opened scoring run, and the gate's sizing is recorded.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The runner's bindings (deliverable 3, D-T92-3).
  - Over a two-case fixture dataset, each subject is found from its operation id and starts through the composed engine's `launch` on a fresh workspace holding its files and protected tests, with the forbid layer and its task keyed in the store, and is scored in its own scoring run.
  - A verified subject's completion gate runs the case's `tests.command`. An unmapped eval operation, and a start before the sweep ends, are refused with nothing started.
  - The aggregate equals a count of the stored scores, a re-run cause starts a second attempt, and the trial ids are stable.
  - The immediate-`wake` mutant fails.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — S0 (deliverable 4). `staticStage` over `sdk` reads `s0.static-isolation` passed, and the out-of-row import fails it. (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Host safety (deliverable 5).
  - The scan holds over the new modules and readers, and its mutant fails.
  - Every root is temporary, every dialling child loads the no-network guard, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The seam (deliverable 6).
  - A `git diff` against T94h's close shows changes only where deliverable 6 allows them.
  - Each new `sdk` export is under `src/defaults/` and is classed for T94's no-mechanism check. plat-410 reads no `sdk` finding.
  - T93's to T94h's tests pass unchanged, except the export lists they hold.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The records (deliverable 7).
  - D-T91-5, D-T92-3 and D-T94-1 take their dated notes and stay OPEN, and the kind D row is opened.
  - The PR and the run ledger record the move, the docs page's and the census's cuts with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC8 — Two ADRs, from ADR-313, re-confirmed at the worker's run.
  - **The composed eval path.** It records:
    - the `eval` call, its request and answer, and §3.2's parts at C0 with the scorer reading;
    - the evaluation's principal and the runner's `credential` and `wake`;
    - the scoring run's `open`: its id, its header with the grants record, its producers with `sandbox`, and its records;
    - the verifier's authority layer and selection, its sandbox, its two views and their digest form;
    - the gap in `evals`' order, form (a)'s member or subtype with its size, and why forms (b) and (c) do not hold;
    - the workspaces: the frozen-workspace reader, the eval root, the verifier's workspace and its reset, and the subject's per-attempt workspace with its files and protected tests;
    - the instrument source, the effect's seams, and the no-ask reading;
    - `launch`'s path: `LiveRunLaunch.operation`, the eval path's registration, the case's mapping, the four members, a resumed eval subject, the one live run and the sweep;
    - the subject's forbid layer, its coding task and its test command (`tests.command`), with the reading for REC.2 and T100, and the protected tests' custody against ADR-291 decision 7.
  - **The `sdk` S0 stage.** It records S0's reading for a composition, and that the census is T94k's.
  - Each notes that its items land here by the rulings deliverable 7 names. Each point where the spec, E3 or U2 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC9 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 still reading `sdk` pending (T94k converts it);
  - `pnpm api` drift and semver: `sdk` and `evals` as the gate sizes them, each dependent peer range following where the gate requires it;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit, with `--json` into the scratch directory.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the `eval` field with its scorer's and runner's bindings, and the S0 stage, as `sdk` assembly code adding no mechanism. The split's last insert, T94o, closes it. The census's id is not stamped here (Notes, "The requirement index").

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges; `sdk` adds no mechanism;
- **enforced safety by default**: the verifier in a placement and profile of its own, granted only its one effect; the subject's writes to the protected instruments forbidden; no ask raised;
- **one ledger identity**: one store per scope; a score only on its scoring run, never the subject's or the system stream's;
- **live-first acceptance**: no LV-01 cell is claimed from fixtures;
- **secrets**: fake credentials only; dataset content in the store only as each subject's keyed task and keyed tool outputs, and the verifier's own captures;
- **reserved strings**: the kinds, codes and schema ids exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADRs owned:** two (AC8). Their consumers are T94j to T94o, which keep the eval path running and describe it; T98 (the live core's one eval); T100 (the benchmark fixture through the eval field's inputs); T101 (the LV-01 legs); and REC.2, for the readings marked.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-045 (T8); SD-048 (T19); SD-160 (T86); SD-161, SD-162 (T91); SD-163 (T92); SD-165 (T93); SD-164 (T94, T94b); SD-182, SD-200 (T94a).
- **Kit:** this ticket lands S0 of `sdk`'s kit plan (`conformance.ts:101`); the census is T94k's.
- **The requirement index** (form A, as T94a to T94h use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list. REQ-DX-330 is not stamped here: its text is the census (spec:4119), which T94k closes, so S0 is stamped under REQ-DX-110's part. The validator reads every id in the `## Requirement IDs` section, so that section names no other id.
- **The ids this ticket binds but does not stamp.** REQ-EVAL-117, -304, -306, -506, -527 and -532 are T91's and T92's. All landed, with their legs open. Stamping them would add `reqindex` warnings naming tickets that already landed, so the PR names each binding.
- **The census and the instruction set** (the coordinator's ruling 2 for T94i, point 3). At 4da5456:
  - every shipped cell holds an `instructions` instance: `CODING_COMPONENTS` declares it non-silent, emitting the instruction kinds (`coding.ts:143–151`), and A1, A3 and the conversation definition keep it (A1 excludes `compact`, A3 `tests-pass`, and the conversation definition removes `tests-pass` and rebinds `control`: `overlays.ts:26–42`, `conversation.ts:31–44`);
  - its filler is `ComposedRunSeams.fillers.instructions`, a stand-in `BoundInstructions` value (`composed-run.ts:169`; `assembly.ts:195–196`), which counts no call through the assembly (`compose/src/intercept.ts:20–45`), and no composed run writes `instruction.discovered` before T94k (ADR-310 decision 7);
  - so every cell's `instructions` row reads `unexercised` (`compose/src/census.ts:116`), and no cell's census can pass without the compile.

  So the census, its krn-224 conversion, D-T94-3's census part and the missing-binder mutants move with REQ-DX-330's close to T94k (Out of scope).
- **D-T89a-4 and the order** (the coordinator's ruling 2 for T94f moved D-T89a-4 to T94j, after this insert). D-T91-5 sits "beside D-T89a-4", but no D-T91-5 clause needs its protection seam:
  - `evals` imports no `verify` (`verifier.ts:13–48`; ADR-290 decision 1);
  - the verifier's checks read only its own `PlacementView`s, the handle's isolation and its own instrument seam (`verifier.ts:494–511`);
  - the subject's write forbid is a policy forbid compiled into the subject's profile at admission (ADR-290 decision 4).

  verify's `TestCommandDeps.protection` judges the completion gate's oracle placement inside the subject run (ADR-286 decisions 2 and 3), which is T94j's. This ticket builds the per-run forbid layer for eval subjects (deliverable 2), and T94j's D-T89a-4 reads its `oracleFiles` denial through a forbid layer of the same form: D-T89a-4 covers every composed coding run, while this layer covers eval subjects only. An eval subject's in-loop `tests-pass` runs the case's `tests.command`, so D-T89a-4's protection covers the subject's runs of that command too. The coordinator's ruling 0 for T94i (point 4) settles this reading.
- **The coordinator's rulings for this insert.**
  - Ruling 0 moved the docs page out, ruled form (a) for deliverable 2's order and settled D-T89a-4.
  - Ruling 1 applied review 1, allowed either `evals` form with the member preferred, and read the eval subject's test command as the case's `tests.command`.
  - Ruling 2 moved the reading point to 4da5456, applied the current letter map (the docs page and the closes T94o's, REQ-DX-330's close T94k's, the shared overflow T94n), moved the census to T94k by point 3's finding, and approved `evals` 0.3.0 and, if the gate requires it, `sdk` 0.8.0.
- **Points left to the worker, each recorded in an ADR:** the `eval` call's name, request and answer; the evaluation's principal; the verifier's authority layer and selection; the views' digest form; the `evals` member or subtype; the eval root and the workspaces; the eval path's registration with `launch` and the four members; the subject's coding task and test-command configuration.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 4da5456, against the tree the worker starts from;
  - ADR-296's, ADR-299's and ADR-301 to ADR-312's names: `runDecisions`, `runContext`, `runRecorder`, `runAdmission`, `LiveRuns`, `LiveRunLaunch`, `LiveRunInputs`, `LiveEngine`, the scripted exchanges and the wake-up;
  - spec:881, :915, :939, :2892, :3799 and :4472; E3:452–464, :484.
- **Hints from earlier gates** (not requirements):
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - New test files import the package's no-network module first, and a new async type export is declared in the package's API policy (chain notes, T90; T94c's gate run 3).
  - A member on an exported interface sizes `signature-changed`, even an optional one (chain notes, T94d).
  - The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T93a; T94c's `placementCreatedDraft`).
  - A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - Run every `check-build-memory.sh` with `--json` into the scratch directory, never the OS temp directory (chain notes, T94g and T94g.1).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69 and T89; T94c's `/tmp/null` incident).
  - If the host's user lookup fails, three tooling cases go red together; check `id -un` first (chain notes, T94h).
  - A final gate wants at least about 12 GiB free (chain notes, T61).
- **Size,** at 4da5456, after the census's move. About 1,105 changed lines raw (about 950 to 1,350), against this budget read at 1.75 times (about 1,750).
  - By file:
    - `sdk` `src/defaults/`, about 520:
      - the `eval` call and the runner's deps, about 110;
      - `live.ts`'s member, about 20;
      - the scorer's per-attempt seams with the composition's `open` and its admission, about 240;
      - the host port's readers, about 45;
      - `LiveRunLaunch.operation`, `launch`'s ask of the eval path and the four members from the case, about 70;
      - the subject's coding task and test command from the case, about 35;
    - `evals`, under form (a), about 75: the member and the order about 25, with about 50 of tests;
    - `sdk`'s tests, about 460: the `eval` field about 60, the scorer about 210, the runner about 180 (with the unmapped operation, the case's test command and `sweep_pending`), and the export classes about 10;
    - `tooling/test/`: the S0 test, about 50.
  - Recent landings: T94c 2,627, T94d 3,250, T94e 2,750, T94f 2,190, T94g 1,393, T94g.1 1,836 and T94h 2,117. Their plan checks ran about 12% to 87% under what landed.
  - **No conditional cut is kept:** the kept size is under the read budget with margin. If the plan check sizes it over, the coordinator rules then; the receiving insert would be T94n, the shared overflow (about 2,750 already), or a new insert.
  - **What left by ruling 2 for T94i, point 3,** to T94k: about 575 raw (`test/census.ts` about 380, its tests about 130, the census path of the start's code about 40, the `instructions` filler's call about 10, and the conversion about 15).
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750).
  - The coordinator accepted the eight-way cut it proposed (T94 ruling 1), narrowed what T94 keeps (T94 ruling 2), and cut later inserts again, which re-lettered this slice from T94g to T94i (the coordinator's ruling 0 for T94c).
  - This ticket's drafter sized its routed scope at about 1,825 raw. The coordinator's ruling 0 for T94i moved the docs page out, and ruling 2 moved the census to T94k.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-12-02: by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1, where this contract or its notes give T94j the decider, `mint`, `revoke`, the reflection revocation and the egress ask (:221), read T94j.1, the run-time insert at chain row 95j after T94j (`095j_T94j.1__broker-run-time-gates.md`). Where they give T94j D-T89a-4 and strong verification, which reads this ticket's forbid layer (:39, :86, :221, :344, :349), read T94o, the split's last insert, chain row 95o, by the coordinator's ruling 2 for T94j.1 of 2026-12-02 (`2026-12-02-T94j.1-ruling-2.txt`, SHA256 `dee61d4b13ebef5214f59108fce1d7987747cf8f82f7f4f8db91545b1ade0789`), point 4. The approval flows stay T94j's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 2, 3 and 5 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-2.txt`, a gitignored work file, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`; `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`; `2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), where § Out of scope's entry for T94k gives it skills, MCP and trust (:222), read by item (ruling 3, point 2): skills and the static prefix (D-T81-5, D-T81-4, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, the static-prefix admission and the budget notice) are T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`); trust and MCP (D-T80-5's other bindings with `{ part: "trust" }`, D-T82-4 whole with its `PlacementCredentials` clause, and D-T67-3's kernel member, the late admission) are T94k.1's, the run-time insert at chain row 95k after T94k (`095k_T94k.1__trust-and-mcp.md`). Where this contract or its notes give T94k the `sdk` census, its missing-binder mutants, krn-224's conversion or REQ-DX-330's close (:21, :22, :27, :40, :45, :60, :86, :177, :198, :222, :289, :300, :335, :336, :343, :353, :383, :387), read T94k.3, the run-time insert at chain row 95k after T94k.2 (`095k_T94k.3__sdk-census.md`) (ruling 5, point 1). The instruction set, the `instructions` filler and `ComposedRunSeams.fillers` stay T94k's (:21, :56, :78, :162, :198, :340). Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (`095k_T94k.1__trust-and-mcp.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T80-5's other bindings and D-T82-4 whole, T94k.1 takes D-T80-5's bindings less `resolvePlan`'s `binding.trust`, and D-T82-4 less its refresh clause, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T82-4 whole, or D-T82-4 less its refresh clause, that clause is T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`; see that manifest's `## Plan extensions` line of 2026-12-02T12:10:45Z): each MCP connection refreshed before each model request, the changed surface recorded before it with its `refresh_prefix` edit and install check, and each changed summary appended, never rewritten, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Of what the notes above give T94k.2, a skill script's execution (D-T81-5's script clause) goes to a later insert with an `authority` change, and the budget notice (D-T67-3's notice clause) to T94o (95o), by the coordinator's ruling 1 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`), points 3 and 7. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-2.txt`, a gitignored work file, SHA256 `e9451b71df3ba24860b4727f3e7419bc6335562f9a8a2b63a5dead17947290ad`), point 4, the run-time insert T94m (`095m_T94m__lease-gate.md`, chain row 95m of `00_MANIFEST.md`) was cut before review. D-T50-4's custody facts, the five `keystore.*` kinds and their recorder over the `keystore()` port and custody's per-scope ports, and D-T84-5's `authorize` for `data.policy` and the restore ports, are T94m.1's, the run-time insert at chain row 95m directly after T94m. Where this contract or its notes name T94m for those, read T94m.1. At C0 no principal session carries `data.policy`, so the production binding refuses every policy change, and the bindings are proven under a test-only identity (the coordinator's worker ruling 1 for T94l, `2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455`). The lease gate stays T94m's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 6 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-6.txt`, a gitignored work file, SHA256 `f5976875c083707882059f2588aa0762245c507e05a04e215e413fa5af7a7aaa`), point 1, where this contract or its notes name T94m for the client's `turn` or `interrupt`, the refusal count by turn, the third same-reason refusal's turn interrupt and the cases that reach one, or the in-flight stop (D-T94h-1), read T94m.2, the run-time insert at chain row 95m of `00_MANIFEST.md` after T94m.1 (`095m_T94m.2__turn-and-interrupt.md`). The lease gate, with the in-child `leases` and `estimate` and the client's `renew`, stays T94m's (`095m_T94m__lease-gate.md`). Until T94m.2 lands, no `turn` is pushed and `interrupt` stays unbound. Nothing else here changes.
