# The T96 split's inserts: the drafter's notes (revision 2, T96b and T96c)

Drafted under the coordinator's drafter START (`_coordinator/2026-12-10-T96a-drafter-start.txt`, SHA256 `a3f8bd3b69c6a6e6cb9f0985e3eeba27ee1159ce49b8ee5ff0decc558928cd5f`), as its scope was changed mid-draft by the coordinator's message to this drafter: two inserts in place of one, by the coordinator's ruling 3 for T96 (`_coordinator/2026-12-10-T96-ruling-3.txt`, SHA256 `5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5`, hash checked before it was read). Ruling 3 is the record of that change; the message added one read (T96's work at 0a8a2686), the output layout, and the pricing instruction to give 2.8 times its own column and say which figure each checkpoint uses.

Revised in place under the coordinator's revision START (`_coordinator/2026-12-10-T96-split-revision-start.txt`, SHA256 `434ca3ae3ee424e0ed1ba67ee0264a7d354e0d2a15dd1bfb0bd58bdd77488058`), after T96 landed (PR #178, close f735cecf5d644b3c4a186e6e0272f548e53acedc) and review 1's 41 replacements were applied by the coordinator's ruling 2 for the T96 split. Review 2 then applied 11 more (ruling 4 for the split); T96a was inserted from `BUILD/inserts/T96a/final/` and landed as PR #179 (change bcdfcfb0, close 445dca636d78351b9bb7b47ea10b97408689bd64).

Revised again under the coordinator's REVISION START 2 (`_coordinator/2026-12-10-T96b-revision-start.txt`, SHA256 `7c4ba2bc3d6f2ecbc9b83292e506fb79c8e6b230718ce332ee93ee165f2b7fcf`, hash checked before it was read), at T96a's close, by the coordinator's ruling 5 for the T96 split (`_coordinator/2026-12-10-T96-split-ruling-5.txt`, SHA256 `6863b320eb5c1a7dc155c1ba22a177cef4f301cf2edf1fba3fbd4c6da1abe76b`): T96b re-priced at T96a's measured rate, its parts 4 and 5 moved to a new T96c at row 97c, and T96a's surface named as built. This revision starts from `BUILD/inserts/T96b/base/` (the coordinator's copy of `BUILD/inserts/T96a/final/T96b/` and `final/notes.md`).

Outputs, in `BUILD/inserts/T96b/rev-1/`:
- `T96b/097b_T96b__live-controls-and-gates.md` and `T96b/ledger-lines.md` (row 97b; inserted at T96a's close);
- `T96c/097c_T96c__presentation-gate-and-byte-scan.md` and `T96c/ledger-lines.md` (row 97c; inserted at T96b's close, and revised there first);
- this file.

T96a's contract and ledger lines are in `BUILD/inserts/T96a/final/T96a/`; T96a landed from them.

## 1. What was read

### Draft 1

- **Work files, each hashed before it was read, all matching the START:** rulings 1, 2 and 3 for T96; T96's plan check and run ledger plan (`BUILD/inserts/T96a/`); T96's worker START; T95c's and FIX.3's final ledger lines; the frozen chain notes (`_coordinator/2026-12-10-chain-notes-at-f915b5aa.md`, `94922914…f796`).
- **At f915b5aa** (`git show` / `grep` / `ls-tree` only): T96's contract (`ad4fee8d…30d5`), T95c's (`f7c75a47…f58755`), the contracts of T100, T101, T105, T110, T115 and T121 for their rows and notes; the spec (`116c9cc4…fb36`) rows REQ-DX-315, -316, -318, -320, -321 and -333, §12.1 and §3.4.2; `leg-amendments-r1.csv` lines 12, 40 and 92; X4r1's `leg-corrections.csv` line 14 and `gate-scope.csv` line 15; U2 §5 and its row anchors; `reference-agent`'s `src/` and `test/`, `package.json` and `api/policy.json`; `sdk`'s `index.ts`, `README.md`, `composed-engine.ts`, `composed-run.ts`, `overlays.ts`; `contracts`' engine sources, engine vocabulary and authority seams and vocabulary; `kernel`'s `approvals.ts`; `ledger`'s `waits.ts`; `testkit`'s `approval-view.ts`, `approval-revocation.ts` and index; `authority`'s test surfaces; the manifest, LEDGER and DEFERRALS.
- **At 0a8a2686** (T96's checkpoint commit, the one added read): `src/headless-request.ts`, `src/headless-exit.ts`, `src/index.ts`, `src/target-manifest.ts`, `package.json`, `api/policy.json`, `test/scan.test.ts`, `test/headless-request.test.ts` and `test/headless-exit.test.ts`.
- **Not read:** T96's second plan-check return (`BUILD/returns/T96-plan-check-2.md`), which ruling 3 cites; its figures here are ruling 3's.

### Revision 1

- **Work files, each hashed before it was read, all matching the revision START:** review 1 (`BUILD/inserts/T96a/review-1.md`, `fa8cea28…e7`); rulings 1 and 2 for the T96 split (`976a376b…8e`, `5cb6a168…50`); ruling 4 for T96 (`76a14c4a…1e`); T96's return (`BUILD/returns/T96.md`, `8c8e88f6…5f`); the chain notes frozen at T96's close (`_coordinator/2026-12-10-chain-notes-at-f735cecf.md`, `423eeb23…b1`), its section on T96 and "Records".
- **At f735cecf** (`git show`, `grep` and `ls-tree`; and three read-only `git diff` runs outside the START's forms, each harmless and recorded then): `reference-agent`'s request, exit, index, target-manifest, commands, call-map, onboarding and conversation-view modules, its API policy, package file and three test files; ADR-375; T96's run ledger and PR body; the DEFERRALS rows; the manifest's chain rows, index and Plan extensions; the LEDGER's state and PHASE LOG end; the contracts of T96, T97, T100, T101, T105, T110, T115 and T121; U2:140–141.

### Revision 2

- **Work files, each hashed before it was read, all matching REVISION START 2:** review 2 (`BUILD/inserts/T96a/review-2.md`, `e9ae34f6…c1`); ruling 4 for the T96 split (`eb2c6628…e9e`); `BUILD/inserts/T96a/apply-review-2.py` (`faf53db7…c90`, hashed, not run); ruling 5 for the T96 split (`6863b320…76b`); T96a's return (`BUILD/returns/T96a.md`, `bdb9b7d6…013`); the chain notes frozen at T96a's close (`_coordinator/2026-12-10-chain-notes-at-445dca63.md`, `98a1f026…b93`), its section on T96a and "Records". The live files in `rev-1/` and the frozen `base/` matched ruling 4's hashes (contract `c5b583ff…`, ledger lines `086b7a80…`, notes `623ff7bd…`) before any edit.
- **At 445dca63** (`git show`, `grep`, `ls-tree`; one `git diff a67d5ed1 445dca63 --stat` and one `git diff a67d5ed1 445dca63 --` over nine `reference-agent` paths, the form REVISION START 2 allows, the second naming several paths in one run; one `git archive` for the validator):
  - `reference-agent`: `src/headless.ts`, `src/headless-output.ts`, `src/headless-exit.ts`, `src/call-map.ts`, `src/engine.ts`, `src/index.ts`, `src/headless-request.ts` (by grep); `test/headless.test.ts`, `test/headless-output.test.ts`, `test/headless-support.ts`, `test/composed-world.ts`, `test/scan.test.ts`; and T96a's diffs of `package.json`, `api/policy.json`, `src/target-manifest.ts` and `test/call-map.test.ts` (by grep);
  - ADR-376 whole (ADR-375 as revision 1 read it; T96a did not change it);
  - `docs/build/pr/T96a.md` (§ Summary to § Deviations, § The landed assertions, § Host safety to § Size, § Errata and § Known limits in full) and `docs/build/runs/T96a.md` (its headings and the lines naming T96b);
  - DEFERRALS' rows D-T96-1 (:576), D-T96-2 (:577), D-T96-3 (:578), D-T96a-1 (:579), D-T93a-2 (:499), D-T62-2 (:308), D-T74-2 (:372), D-T95-1 (:565) and D-T95a.1-2 (:570), each with every note, and D-T94-1's status cell (:502) for the flip form; no `D-T96b-` or `D-T96c-` id exists;
  - the manifest's chain rows 97 to 102 with 97a (:244–250), its index (REQ-DX-315 to -321 :846–852, -333 :864, -537 :940) and `## Plan extensions` (:3197 to the file's end, :3279);
  - the LEDGER's CURRENT STATE (:17–38) and its PHASE LOG's end (T96a's `done` line, :409);
  - the contracts of T96 (its notes, :88–100), T96a (whole, no notes), T97, T100 (last note :111), T101 (:77), T105 (:77), T110 (none), T115 (:30), T121 and REC.2 (no T96 item);
  - outside the named inputs, for anchors this revision cites: U2 :200–206, :379–382, :395–424, :440–447 and :737–743; the spec's rows :4111–4117 and :5285–5291; `testkit/src/approval-view.ts:1–80`; `authority/test/surfaces.ts:1–70` and a grep of its test directory for the suite's mutants; `sdk/src/defaults/engine-content.ts:50–110`; `sdk/src/defaults/live.ts:93–96`; `kernel/src/content.ts:203–212`; a grep of `contracts` and `kernel` for the approval record kinds; the manifest rows of T41, T42, T62, T70, T74, T77 and T79.
- **Not run:** `git status`, `git log`, or a `git diff` between other commits.

## 2. The moved-item table

Each item of T96's contract that left T96, its source, and the part that now holds it. "Contract" is `097_T96__headless-and-ci-client.md`; "plan" is T96's run ledger's plan (`docs/build/runs/T96.md` § Plan, :69–81). Ruling 5 for the T96 split moved the rows marked T96c from T96b.

| item | source | part |
|---|---|---|
| D2: `cli-output@1` framing, the five classes, bounds, slow consumer and replay, `run wait`, `run inspect` | contract D2, AC2; plan D2; ruling 3, point 2 | T96a (landed, ADR-376) |
| the wiring: the headless flow's declarations, exports, scan pins, test support, version | plan "wiring"; ruling 3, point 2 | T96a (landed) |
| the start through T95b's onboarding over the Session wrapper | ruling 2, point 6; ruling 3, point 2 | T96a (landed) |
| D-T93a-2's refusal before admission, exit 2 | contract notes; ruling 1, point 1; ruling 3, points 2 and 4 | T96a (landed; the row's flip by ruling 5 for the split, point 4, at T96b's or T96c's close) |
| AC8's INJ-01r branch; AC7's rows for REQ-DX-318 and -333 | contract AC7, AC8; ruling 3 | T96a (landed; D-T96a-1) |
| ADR-375's hand-offs | ADR-375; ruling 2 for the split, point 5 | T96a (landed) |
| D4: the signal, pipe and wait dispatcher, bounded drain, resume through the CLI | contract D4, AC4; plan D4; ruling 3, point 2 | T96b (deliverable 1; AC1 to AC3) |
| D5: the unattended deny through `ApprovalView` | contract D5, AC5; plan D5 | T96b (deliverable 2; AC4, AC5) |
| D5: the long-wait authority check | contract D5, AC5; plan D5 | T96b (deliverable 3; AC6) |
| D5: the `presentation@1` gate | contract D5, AC5; plan D5 | **T96c** (deliverable 1; AC1) |
| the `presentation@1` destination's join through `createComposition` | ruling 2, point 6; ruling 1 for the split, point 1 | **T96c** (deliverable 1) |
| D6: encryption from the first write and the byte scan | contract D6, AC6; plan D6 | **T96c** (deliverable 2; AC2) |
| AC8's INJ-10i branch | contract AC8; ruling 3, point 2 | T96b (AC2) |
| AC7's rows for REQ-DX-320 and -321 | contract AC7; ruling 3, points 2 and 4 | T96b (AC9; D-T96b-1, D-T96b-2) |
| AC7's rows for REQ-DX-315 and -316 | contract AC7; ruling 3, points 2 and 4 | **T96c** (AC5; D-T96c-1, D-T96c-2) |
| D-T62-2's clause naming the headless renderer | DEFERRALS D-T62-2; ruling 1, point 2; ruling 3, point 4 | T96b (deliverables 2 and 4) |
| the moved-items row | ruling 3, point 4; ruling 5 for the split, point 3; D-T96-1 | T96a and T96b note it met in part; **T96c** flips it |
| `HEADLESS_FLOWS`' extension: `runs/cancel`, `approvals/list`, `approvals/answer`, `runs/resume` | ruling 2 for the split, point 3 | T96b (deliverables 1 and 2) |
| `content/export` in `HEADLESS_FLOWS` | ADR-376 decision 8 (every method the client calls is declared) | **T96c** (deliverable 1; added in this revision) |
| the envelope member beside the compiled definitions | ruling 2 for the split, point 4 | T96b (deliverable 3) |
| the rows owed to T100 (no `bin`) and to REC.2 (the readings) | ruling 1 for the split, points 4 and 7; ruling 2, point 6 | T96b (D-T96b-3, D-T96b-4) |
| T96a's errata and the module comment | ruling 5 for the split, point 5 | T96b (ADR-377's "Errata to ADR-376"; deliverable 5) |

Kept by T96 (ruling 3, points 1, 3 and 4): D1 (the request), D3 (the exit table), AC1, AC3, AC7's rows for REQ-DX-317, -319 and -537, ADR-375.

### 2.1 Where each item of revision 1's T96b went

The left column is `base/097b_T96b__live-controls-and-gates.md` (revision 1, with review 2 applied).

| item in base | T96b now | T96c |
|---|---|---|
| deliverable 1, the dispatcher | deliverable 1 | — |
| deliverable 2, the unattended deny | deliverable 2 | — |
| deliverable 3, the long-wait check | deliverable 3 | — |
| deliverable 4, the gate with the destination's join | — | deliverable 1 |
| deliverable 5, no client persistence and the byte scan | — | deliverable 2 |
| deliverable 6, the records | deliverable 4 (D-T96-1 met in part; D-T62-2; D-T74-2; the owed flips; four rows) | deliverable 3 (D-T96-1 flipped; the owed flips; two rows) |
| deliverable 7, versions and host safety | deliverable 5 | deliverable 4 |
| AC1 to AC6 | AC1 to AC6 | — |
| AC7, the gate | — | AC1 |
| AC8, no client persistence | — | AC2 |
| AC9, the package boundary | AC7 | AC3 |
| AC10, the records | AC8 | AC4 |
| AC11, the legs | AC9 (REQ-DX-320, -321) | AC5 (REQ-DX-315, -316) |
| AC12, the gate passing | AC10 | AC6 |
| AC13, ADR-377 | AC11 (ADR-377) | AC7 (ADR-378) |
| requirement ids | REQ-DX-320, REQ-DX-321 | REQ-DX-315, REQ-DX-316 |
| security cases (nine rows) | seven rows, and one added (no plaintext in an `approval` record) | two rows (no plaintext before a committed decision; no client persistence), and one added (every byte accounted for) |
| mutants | AC1 to AC6's; AC4's "preview text kept after an auth change" replaced by "a hold's reason hidden" and "a record carrying the preview's text" (§ 3, revision 2, point 3) | "writes at `deliver`" (AC1) and "a transcript spooled" (AC2); "a buffer written in part" added (AC1) |
| rows | D-T96b-2 → D-T96b-1 (REQ-DX-320, LV-10); D-T96b-3 → D-T96b-2 (REQ-DX-321, LV-04); D-T96b-5 → D-T96b-3 (kind H, T100); D-T96b-6 → D-T96b-4 (kind D, REC.2) | D-T96b-1 → D-T96c-1 (REQ-DX-315, LV-01); D-T96b-4 → D-T96c-2 (REQ-DX-316, HOST-04a) |
| ADR-377's consumers | T96c, T100, T101, T105, T110, T115 (INJ-04g, D-T62-2, D-T74-2), T121, REC.2 | ADR-378's: T101 and T121 (the LV-01 byte scan), T110 (the docs page), T115 (HOST-04a) |
| design points | 1 to 3, and 4 replaced (no plaintext before T96c's gate) | the old point 4 (bytes after the decision), with two added |
| anchors | the dispatcher's, the renderer's, the deny's and the long wait's, re-anchored at 445dca63 | the destination's and the gate's (`src/engine.ts:79`, `:293–309`; `engine-content.ts`; `live.ts:95`; `contracts/src/sources/engine.ts:237–245`; `kernel/src/content.ts`; `authority/src/release.ts`; `ledgerSqlite`; U2 :204, :380, :396–405, :419, :737, :738; spec :4073, :4111, :4112, :5285, :5286; X4r1's CSV lines) |
| hints | T94m.2, T95a.1, and T96a's times and decision 7 | T94n.9a's drain-before-export, T94n.9's unsettled `deliver` |
| contract notes at the insert | T96 and T96a (new), T100, T101, T105, T110, T115, each naming T96b and T96c by item | T101 and T115 at T96c's insert |

## 3. Choices

### T96a (draft 1 and revision 1; landed as chosen)

1. **The entry takes the reference engine,** reads the command line and its one input through T96's `readInvocation`, and touches no `process` member.
2. **No plaintext and no answer in T96a,** stated as a deliverable with a case and a mutant.
3. **Backpressure, never loss.**
4. **`run wait` without `--wait-ms`.**
5. **D-T93a-2's refusal is the onboarding's own,** mapped to exit 2.

### T96b (draft 1 and revision 1)

1. **The deny is the client's own `approvals/answer`.** At f915b5aa a composed run's decision context reads the definition's mediation (`sdk/src/defaults/composed-run.ts:803–807`), the shipped coding definition is `attended`, and an engine-held run's channel is the hold (`composed-engine.ts:707`, `:782`), so an ask is held, not denied. The only form inside `reference-agent` is the client's deny answer; every other form changes a shipped definition or `sdk`, which is a stop.
2. **The renderer's adapter keeps the whole intent state machine,** since `approvalViewSuite` checks it; the unattended policy only ever feeds it `deny`.
3. **The long wait at C0** is refused by construction, with the earliest bound read with `ledger.longHitl`.
4. **The gate writes after the export's committed answer,** never at `deliver`, and exports before the drain (now T96c's).
5. **The resume through the CLI** is a later invocation's engine.
6. **The child cases run the built entry over a recording stand-in;** the run semantics are proven in process over the composed world.

### Revision 2 (at T96a's close)

1. **The broken pipe is the embedder's report.** T96a's writer swallows a failed stdout write and cuts the output (`src/headless-output.ts:305–319`), and a landed case pins that cut at `outputComplete: false` and exit 8 (`test/headless-output.test.ts:243–254`; ADR-376 decision 5). So T96b's 141 comes from the embedder's broken-pipe trigger (its stdout's `EPIPE`), which sets `detached`, and T96's precedence puts 141 before 8; a write failure the embedder does not report stays 8. The landed case is unchanged.
2. **The observation's abort.** T96a's `observe` waits on frames and its writer waits for room, and the entry offers no way to stop either: ADR-376's revisit trigger names exactly this join. T96b adds it, and ADR-377 amends ADR-376 decision 1.
3. **The `approval` kind is widened, and the preview stays a reference.** T96a built U2's `approval` kind as `approval`, `class`, `deadline`, `state` and an optional `preview` reference, closed by `additionalProperties: false`. T62's headless stand-in, which the suite runs, shows the scope lines, the controls and the history, and the preview by reference only. So T96b widens the kind with optional members, priced at 10, and writes the preview by reference only, never its text: with the gate in T96c, a preview's text in the record would be a plaintext path in T96b's landed tree with nothing gating it. The suite's "preview text kept after an auth change" mutant cannot be expressed on a surface that never shows the text, so AC4 names the suite's mutants that apply (and the hidden hold reason) and adds its own (a record carrying the preview's text).
4. **The gate's bytes and T96a's cache.** T96a built the presentation cache as 32 receipts, the oldest leaving first (`src/headless-output.ts:205–257`), not a byte store. So T96c's destination holds the delivered bytes in a per-export bounded buffer, the export's `success` answer is the receipt the cache keeps, and a `content` record is written only for a reference whose receipt the cache holds. "A cache past its bound is discarded" becomes "a buffer past its bound is discarded whole".
5. **The `hello` record and the landed plaintext case.** T96a writes `content: "references"` in every `hello`, and its plaintext-mode case asserts no export and no `content` record. Both change with the gate, so T96c names them (priced at 10) and ADR-378 amends ADR-376 decisions 4 and 9.
6. **`content/export` is declared.** ADR-376 decision 8 holds every method the client calls in `HEADLESS_FLOWS`, so T96c adds `content/export` with T95a's `EXPORT` as landed (priced at 5). That declaration still lists `plaintext_unavailable`; changing it would change `FLOWS`' landed declaration, so it stays.
7. **Each resume case names its path.** The sweep path, expected, starts `run wait` only once the sweep's resumed run has reached its held model request, as T96a's swept case does, so no case depends on a wait reading past a suspension (ruling 5 for the split, point 6). The explicit path's CLI form is ADR-377's, and if it needs a command T96's grammar lacks, ADR-377 amends ADR-375 decision 2.
8. **The notes name both parts.** T96b's insert notes already name T96c, its row and its ADR for each item it holds, so T96c's insert adds notes only on the two contracts whose legs its rows record (T101, T115).
9. **T96c needs no checkpoint** (§ 6).

## 4. What each insert needs from the part before it

### T96b, from T96 and T96a (as built, at 445dca63)

The contract cites each by file and line (its § Notes, "What this ticket builds on"):
1. **T96's** `ExitFacts` (`src/headless-exit.ts:130–137`, with `signal` and `detached`), `exitCodeOf` (`:154–177`), `EXIT_TABLE` (`:25–76`), `CliResult` (`:111–128`); the grammar (`VALUED` `:90–98`, `IN_REQUEST` `:102`, the switch check `:254–265`, the `"external"` refusal `:274–277`). T96a moved only `CliResult.view` and the lines after it.
2. **T96a's entry:** `runHeadless` (`src/headless.ts:345–389`), `HeadlessIO` (`:45–50`), `resultOf` (`:86–113`, its facts `:94–99`), `DRAIN_BUDGET_MS` (`:52`) and the drain (`:386–388`).
3. **T96a's writer and kinds:** `createOutput` (`src/headless-output.ts:293–392`), `CliOutput` (`:212–226`), `OutputWriters` (`:228–233`), `pump` (`:305–319`), `enqueue`'s room wait (`:321–324`), `diagnose` (`:367–373`); `OUTPUT_KINDS` (`:28–37`), `CliRecordBody` (`:65–110`, `approval` `:90–97`), `CLI_OUTPUT_RECORD` (`:139–203`, `approval` `:168–174`).
4. **T96a's observation:** `observe` (`src/headless.ts:200–229`), `readOn` (`:128–166`), `woken` (`:171–198`), `LIFE` (`:58–64`); `ReferenceConnection.frames` (`src/engine.ts:85`, `:223`); `run wait` and `run inspect` (`:300–337`).
5. **T96a's declarations:** `HEADLESS_FLOWS` (`src/call-map.ts:305–323`), `START` (`:297–304`), beside `FLOWS` (`:123`) and `VIEW_FLOWS` (`:280`); `resumeOf` (`:88–95`).
6. **T96a's test support and pins:** `test/headless-support.ts` (`writer` `:15–44`, `ioOf` `:45–50`, `stdin` `:51–56`, `instrumented` `:59–108`, `fixtureRun` from `:128`); the composed world's `clock` (`test/composed-world.ts:251–252`); the swept wait case (`test/headless.test.ts:356–393`); `DECLARED`, `listeners` and `SOURCE` (`:47–54`, checked at `:120`, `:128–130`).
7. **The package:** 0.6.0; exports (`src/index.ts:20`, `:93–103`); `api/policy.json` (`runHeadless` in `asyncExports`); the scan pins (`test/scan.test.ts:66–82`, `:85–101`); the target manifest (`src/target-manifest.ts:74`, `:182–183`, `sha256:48249429…`).
8. **ADR-376:** decisions 1 (the join), 4 (the kinds), 5 (the cut stdout), 6 and 7 (the loop, the wait's reading), 8 (the declarations), 9 (nothing leaves), its consequences and its revisit trigger; and the three errata of T96a's PR body (§ Errata found after the change commit, :169–174).
9. **The records:** D-T96-1 met in part at T96a's close (2026-12-10T19:55:49Z); D-T93a-2 met, OPEN for the date rule; D-T95-1 and D-T95a.1-2 untouched; the LEDGER at `nextTicket: T97`, `chainTip: stevenvitali/heniochos-spec1-t96a`, its PHASE LOG ending at T96a's `done` line (:409); no contract note added by T96a's close.

### T96c, from T96b (to confirm at T96b's close)

1. T96b's dispatcher: its stops and their drain, which the gate must precede and the byte scan's signalled and broken-pipe runs use; its child fixture.
2. `HEADLESS_FLOWS` as T96b extends it, and the lines T96b's change moves in `src/headless.ts`, `src/headless-output.ts` and `test/headless.test.ts`.
3. The version, the target manifest's digest and the scan and source pins at T96b's close.
4. ADR-377's number and consumers; whether T96b's close flipped D-T93a-2, D-T95-1 and D-T95a.1-2; the last DEFERRALS row.
5. T96b's measured rate, from which the coordinator re-prices T96c.

## 5. Points for the coordinator

### Draft 1's nine points (ruled by ruling 1 for the T96 split)

1. The `presentation@1` destination's join moves with its gate (ruled: point 1; now T96c's).
2. The resume through the CLI by either path (ruled: point 2).
3. Every long wait refused at C0, no request member (ruled: point 3).
4. No shipped `bin`; a row owed to T100 (ruled: point 4).
5. INJ-04g's headless answers are T115's (ruled: point 5).
6. U2:742 is REQ-DX-320 and U2:743 REQ-DX-321 (ruled: point 6).
7. "No eligible mediator" in the client's output, not the record; a REC.2 row (ruled: point 7).
8. D-T95-1's and D-T95a.1-2's flips in each close's lines (ruled: point 8).
9. The interim between the inserts (ruled: point 9).

### Revision 1's points (no ruling needed)

The entry reads the command line itself; T96a's AC1 gained the embedder's task case; T96b's thin margin and the seam at parts 4 and 5 (taken by ruling 5 for the split); the stop-past method; the conditional flips; `<base>` in seven characters (review 2, finding 2); two of review 1's findings completed; three `git diff` runs outside the START's forms.

### Revision 2's points

1. **T96b's stop-past figure is about 1,369, not ruling 5's about 1,403.** This revision adds 10 raw to parts 2 and 3 (the `approval` kind widened; § 3, revision 2, point 3), so the rest is 215 raw, about 731 at 3.4 times. T96b's whole is about 1,870 at 3.4 times, about 230 under about 2,100. Without the 10, the figures are ruling 5's (540 raw, about 1,836, stop past about 1,403).
2. **No `ledger` warning appeared.** REVISION START 2 expected one; with T96a landed, T96b is the manifest's first unlanded row, so `nextTicket: T96b` matches it (§ 8), as at T96a's insert.
3. **Neither part passes the budget at 3.4 times:** T96b about 1,870, T96c about 561. No move is named.
4. **Three behaviours named against T96a's code** (§ 3, revision 2, points 1, 3 and 4): the broken pipe is the embedder's report, T96a's cut stdout staying 8; the `approval` kind is widened and the preview never written as text; the gate's bytes go in a per-export buffer and the receipt in T96a's cache. Each changes contract wording that review 1 or review 2 had settled (§ 10).
5. **The explicit resume path may need a command.** T96's grammar has `run`, `run wait` and `run inspect`, none of which sends `runs/resume`, and ADR-376 says neither `run wait` nor `run inspect` mutates the run. If the worker's base needs the explicit path, its CLI form changes T96's grammar or that reading, and ADR-377 records the amendment. The sweep path, which T96a's swept case already exercises, needs neither.
6. **T96c's insert notes** are only on T101 and T115 (§ 3, revision 2, point 8). If the coordinator wants a note on every contract at each insert, T96, T96a, T100, T105 and T110 would take one more each.
7. **A `git diff` run named several paths.** REVISION START 2 allows `git diff a67d5ed1 445dca63 -- <path>`; one run named nine `reference-agent` paths after the `--`.

## 6. The size by file

At the earlier prices, at 3.4 times (T96a's measured rate, the stop price) and at 2.9 times (ruling 5 for the split, point 1). T96a landed at 1,756 measured lines against 520 raw: about 3.38 times, with its parts 1 and 2 at 1,057 against 300 (about 3.5 times). A measured count is never multiplied by a factor. Rows are rounded; each total is priced from its raw sum.

### T96b

| file | earlier | 3.4 | 2.9 |
|---|---:|---:|---:|
| `src/headless-dispatch.ts`: the triggers, cancel once, the drain bound, the outcomes | 110 | 374 | 319 |
| joins: the trigger source on `HeadlessIO`, the observation's abort, `signal` and `detached` in `resultOf`, `--wait-ms` in T96's grammar | 25 | 85 | 73 |
| `src/call-map.ts`: `runs/cancel` and `runs/resume` in `HEADLESS_FLOWS` | 10 | 34 | 29 |
| `test/headless-dispatch.test.ts`: in process over the composed world, with the resume's pass condition and each case's path | 125 | 425 | 363 |
| `test/fixtures/headless-child.mjs` and the child cases, no process a child started outliving its case | 50 | 170 | 145 |
| exports, version, target manifest, scan and source pins, `src/headless.ts`' module comment | 15 | 51 | 44 |
| **checkpoint (part 1 and the wiring)** | **335** | **1,139** | **972** |
| `src/headless-approvals.ts`: the renderer and its adapter | 60 | 204 | 174 |
| `src/headless-output.ts`: the `approval` kind widened | 10 | 34 | 29 |
| `src/headless-approvals.ts`: the unattended deny | 35 | 119 | 102 |
| `src/call-map.ts`: `approvals/list` and `approvals/answer` in `HEADLESS_FLOWS` | 10 | 34 | 29 |
| the earliest bound, with the envelope member beside the compiled definitions (`src/commands.ts` or `src/engine.ts`) | 35 | 119 | 102 |
| `test/headless-approvals.test.ts` with the composed world's ask option | 65 | 221 | 189 |
| **T96b** | **550** | **1,870** | **1,595** |

Checkpoint: about 1,139 at 3.4 times (972 at 2.9); the rest is 215 raw, about 731 at 3.4 times, so the worker stops past about 1,369 measured (the dispatcher and the wiring above about 4.1 times raw). The whole is about 230 under about 2,100.

### T96c

| file | earlier | 3.4 | 2.9 |
|---|---:|---:|---:|
| `src/headless-presentation.ts`: the destination's join, the buffer and the gate | 45 | 153 | 131 |
| `src/headless.ts`: the `hello` record's mode; `test/headless.test.ts`: the landed plaintext case | 10 | 34 | 29 |
| `src/call-map.ts`: `content/export` in `HEADLESS_FLOWS` | 5 | 17 | 15 |
| `test/headless-presentation.test.ts` | 30 | 102 | 87 |
| **part 1, the gate** | **90** | **306** | **261** |
| `test/headless-scan.test.ts`: the byte scan, its canaries and controls | 60 | 204 | 174 |
| exports, version, target manifest, scan and source pins, the comments naming the gate | 15 | 51 | 44 |
| **T96c** | **165** | **561** | **479** |

No checkpoint: the whole is about 561 at 3.4 times, about 1,539 under about 2,100, and passes it only above about 12.7 times raw. The coordinator re-prices it at T96b's close.

### The three together

T96b and T96c are 715 raw against revision 1's T96b at 675: the `approval` kind 10, T96c's own wiring 15, the `hello` record and the landed case 10, and the declaration 5.

## 7. The PHASE LOG lines' byte counts

UTF-8, newline excluded:
- **T96a** (revision 1, landed): 1,525 bytes as written; 1,545 filled (`<date>` 2026-12-10, `<base>` `f735cec`, `<chainTip>` `stevenvitali/heniochos-spec1-t96`, `<rounds>` 2).
- **T96b** (revision 1: 1,480 bytes as written; 1,501 filled (`<base>` seven characters, `<chainTip>` `stevenvitali/heniochos-spec1-t96a`)). Revision 2: 1,667 bytes as written; 1,688 filled (`<date>` 2026-12-10, `<base>` `445dca6`, `<chainTip>` `stevenvitali/heniochos-spec1-t96a`, `<rounds>` 3).
- **T96c:** 1,264 bytes as written; 1,285 filled with a 10-character date, a 7-character base, `stevenvitali/heniochos-spec1-t96b` and a one-digit round count.

Each is under 2 KiB.

## 8. The validator runs

### Revision 2

One run, in the foreground, in tree mode, at 2026-12-10T20:31:35Z (the drafter's `date -u`). It ran on a fresh `git archive` of 445dca636d78351b9bb7b47ea10b97408689bd64 under this drafter's scratch directory, with `TMPDIR` and a `mktemp` shim both kept in that directory, and `--json` pointing at a scratch path.

Placed in the copy, T96b's insert lines only, each once (checked by count):
- the `97b` row after the `97a` row;
- T96b's contract in `docs/tickets/`;
- the Plan extensions line at the section's end, after T96a's;
- `nextTicket: T96b` (from T97) and `updatedAt`;
- the PHASE LOG line after T96a's `done` line, 1,688 bytes;
- the seven amendment notes, on T96, T96a, T100, T101, T105, T110 and T115;
- the insert notes on D-T96-1 and D-T62-2, each with the full stamp, since both rows hold 2026-12-10, and on D-T74-2 with the date alone.

The fills were `<date>` from the stamp 2026-12-10T20:31:25Z (the full stamp or its date, as the ledger lines' header gives them), `<base>` = 445dca6, `<chainTip>` = stevenvitali/heniochos-spec1-t96a and `<rounds>` = 3. The placing script's last check, for a placeholder left in the LEDGER, matched the LEDGER's own header text (`base_branch=<chainTip>` in its orient line, at 445dca63) after every placement had been made and checked; it was not a placed line.

Result: exit 0, **no violations, 124 warnings**, every one a `reqindex` line. Of these, 122 are the lines of `BUILD/tools/accepted-warnings.txt`, every one seen. The 2 new lines are T96b's (REQ-DX-320, REQ-DX-321), as its ledger lines' § 6 gives them. No `ledger` warning appeared (§ 5, revision 2, point 2). T96c's lines were not applied: they are committed at T96b's close. The copy, the shim, the script and the report were deleted afterwards.

### Revision 1

One run at 2026-12-10T12:58:56Z on f735cecf with T96a's insert lines and both contracts: exit 0, no violations, 126 warnings (the 120 accepted lines then, and the six reqindex lines of T96a and T96b), no `ledger` warning.

## 9. Revision 1's changes, for review 2 (kept as history)

By file and line in `rev-1/`, against `r1-applied/` (from `diff`). No review 1 replacement was changed. Two of its findings had occurrences it did not reach, and this revision completes them: finding 7 at T96a :45, finding 10 at T96b :138 and :163.

### `T96a/097a_T96a__headless-run-path.md`

- **:18:** T96 as landed (PR #178, f735cecf), with ADR-375's three hand-offs.
- **:29:** the wiring's source is T96's run ledger; D-T96-1 named.
- **:41–43:**
  - ruling 2 for the split added to Load;
  - T96's committed run ledger and PR body replace the two work files;
  - ADR-375's decisions and consequences.
- **:45–47:**
  - `runHeadless` at U2 :141 (finding 7);
  - code cited at f735cecf;
  - D-T96-1.
- **:49:** the index lines at f735cecf.
- **:55:** the entry reads the command line and `HeadlessInput` through `readInvocation` (§ 5, revision point 1).
- **:57–58:** `exitCodeOf` at :153–176 with ADR-375 decision 4; `CliResult` and `ExitFacts` anchors; ADR-375's new-ADR rule.
- **:60:** the exports beside T96's (:67–91).
- **:65:** `formatOf` at :110–113.
- **:71:** `CliResult.view` at :126.
- **:73–74:** D-T93a-2 after T96's note; D-T96-1.
- **:78:** the target manifest at :74 and :182–183.
- **:92:** AC1 adds the verified start with the embedder's task (revision point 2).
- **:98:** AC7's pins.
- **:100:** AC9 names D-T96-1.
- **:102:** AC11: ADR-376 amends ADR-375.
- **:135–136:** "What this ticket builds on" at f735cecf.
- **:156:** "Ruled" adds rulings 1 and 2 for the split.
- **:158:** the anchors.
- **:160–177:** the size, the checkpoint and "Why this is an insert", re-priced at 2.9 and 2.2 times.

### `T96a/ledger-lines.md`

- **:7:** the dates D-T93a-2 and D-T96-1 hold at f735cecf.
- **:9–10:** `<base>` is f735cecf.
- **:12–13:** D-T96-1 replaces the `<D-T96 row>` placeholder.
- **:19–20:** ruling 2 for the split.
- **:24:** the chain row's anchor at f735cecf.
- **:33:** the Plan extensions line:
  - T96's landing;
  - ADR-375's hand-offs (ruling 2 for the split, point 5);
  - the declarations' entry;
  - the view;
  - the sizes;
  - D-T96-1.
- **:50:** the PHASE LOG line: the hand-offs, the sizes and D-T96-1.
- **:57:** § 4 at f735cecf.
- **:62:** T96's note gains T96's 1,046 lines and D-T96-1's routing.
- **:74:** T101's note names D-T96-2.
- **:85, :116:** D-T96-1 headings.
- **:94:** D-T93a-2's insert note follows T96's note.
- **:98–100:** the rows that take no note at the insert, now including D-T96-2 and D-T96-3, with ruling 1 for the split, point 8.
- **:108, :113:** the close's D-T93a-2 text follows T96's note.
- **:119:** D-T96-1's close note adds ADR-375's hand-offs.
- **:125:** the conditional flips cite ruling 1 for the split, point 8.
- **:130:** where the new row goes, and that it duplicates no existing row.
- **:143:** T96's close added no accepted warning.
- **:147–149:** § 7's settled "Confirm" items removed.
- **:173:** the REC.2 note follows the entry's change.

### `T96b/097b_T96b__live-controls-and-gates.md`

- **:17:** T96 as landed.
- **:30:** D-T96-1.
- **:36–37:** ruling 2 for the split added to Load; T96's committed records.
- **:41–42:** code cited at f735cecf; D-T96-1.
- **:44:** the index lines at f735cecf.
- **:50:** the `ExitFacts` and `exitCodeOf` anchors.
- **:53:** where `--wait-ms` joins, that no landed case pins it, and that ADR-377 amends ADR-375 decision 2.
- **:59, :62:** the request's anchors, with ADR-375 decisions 2 and 1.
- **:73–74:** D-T96-1; D-T62-2 after T96's note.
- **:98:** AC10 names D-T96-1.
- **:101:** AC13: ADR-377 amends ADR-375 decision 2.
- **:136:** T96's surface at f735cecf.
- **:138:** the other anchors at f735cecf; `definitionEntry` at :42–52 (finding 10).
- **:161:** "Ruled" adds rulings 1 and 2 for the split.
- **:163:** the anchors (finding 10).
- **:165–183:** the size, the checkpoint and "Why this is an insert", re-priced.

### `T96b/ledger-lines.md`

- **:3:** drafted against T96's close.
- **:7:** the dates each row holds at f735cecf.
- **:10, :12–13:** D-T96-1 replaces the placeholder.
- **:19–20:** ruling 2 for the split.
- **:33:** the Plan extensions line: ruling 2's items, the sizes and D-T96-1.
- **:50:** the PHASE LOG line: the sizes and D-T96-1.
- **:57:** § 4 at f735cecf.
- **:97, :125:** D-T96-1 headings.
- **:106:** D-T62-2's insert note follows T96's note; the row stays T115's.
- **:115:** where each insert note goes, replacing the conditional drop.
- **:123:** § 5.3 names D-T96-1.
- **:128:** D-T96-1's flip note names the hand-offs, D-T96-2, D-T96-3, D-T96b-5 and D-T96b-6.
- **:179–180:** § 7:
  - T96a's declarations' entry is to be confirmed;
  - a re-price at T96a's close (revision point 3);
  - the settled D-T62-2 bullet removed.

### `notes.md`

- the title and the revision paragraph;
- § 1's "Revision 1";
- § 2:
  - the plan's source;
  - four rows: the hand-offs, the declarations' entry, the envelope member and the two owed rows;
  - the line on what T96 kept;
- § 3, T96a's choice 1;
- § 4, rewritten;
- § 5's subheading and its revision points;
- §§ 6 to 8, rewritten;
- this § 9.

## 10. The changes revision 2 made, for the next review

By file and line in `rev-1/` as it now stands, against `base/` (revision 1 with review 2's replacements, ruling 4), from a line diff. Every other line is unchanged.

### `T96b/097b_T96b__live-controls-and-gates.md` (194 lines; `base/` had 183)

- **:5** Depends on: T70 dropped (the content release is T96c's).
- **:14** Goal: the second of T96's three run-time inserts.
- **:18–19** What landed: T96a by PR #179, bcdfcfb0 and 445dca63, with its surface as built; the gap without the gate and the byte scan.
- **:23** `approval` record for "approval frame".
- **:25–26** The gate and the byte scan items removed; the records are deliverable 4; ADR-377 with its "Errata to ADR-376" and the module comment.
- **:28** The items held: T96's deliverable 4, deliverable 5's deny and long-wait check, AC4, AC5's deny clauses, AC8's INJ-10i branch, AC7's rows for REQ-DX-320 and -321.
- **:30** What follows: T96c, then T97.
- **:34–48** Load: the rulings as a list, rulings 4 and 5 for the split added; T96a's run ledger and PR body; the contracts and ADR-376; the spec and U2 rows for this part only; code cited at 445dca63; D-T93a-2 among the rows.
- **:50–51** The manifest's index lines at 445dca63 (REQ-DX-320 :851, -321 :852); the chain notes' sections.
- **:56–60** Deliverable 1: the dispatcher joined at `runHeadless` (`:345–389`); the observation's abort, amending ADR-376 decision 1; SIGINT and SIGTERM; the broken pipe as the embedder's trigger, T96a's cut stdout staying exit 8; `--wait-ms`.
- **:62–67** The resume through the CLI: each case names its path (the sweep's resume record, or the explicit `runs/resume` path), by ruling 5 for the split, point 6.
- **:70–71** Deliverable 2's renderer: T96a's `approval` kind widened (amending ADR-376 decision 4), the preview written by reference only.
- **:75** Deliverable 3: the earliest bound in the `approval` record.
- **:77–78** Deliverable 4, the records (the base's deliverables 4 and 5, the gate and the byte scan, are T96c's deliverables 1 and 2).
- **:80–86** The conditional flips with D-T93a-2 added (ruling 5 for the split, point 4); the rows D-T96b-1 to -4; deliverable 5 with the module comment (`src/headless.ts:11–12`, `:19–20`).
- **:90–92** Out of scope: T96a's items as built; T96c's.
- **:94–95** The row owed to T100 is opened by deliverable 4.
- **:100** AC2: a broken pipe the embedder reports.
- **:102–109** AC4 (the widened record validates; the suite's mutants that apply, and this ticket's) to AC11 (ADR-377 with the Errata and the amendments to ADR-375 decision 2 and ADR-376 decisions 1 and 4); the base's AC7 and AC8 are T96c's AC1 and AC2.
- **:114–115** Requirement ids: REQ-DX-320 and -321 only.
- **:123, :125–126** The invariants: no plaintext in an `approval` record; the legs are AC9.
- **:137, :140** Design points 1 and 4 (no plaintext before T96c's gate).
- **:142–153** What this ticket builds on: T96's and T96a's surface named as built, by file and line at 445dca63.
- **:156–157** ADR-377's consumers, T96c first; the shared decisions.
- **:166–170** The security cases: the gate's and the persistence rows removed (T96c's), "no plaintext in an `approval` record" added.
- **:172–178** REC.2's row D-T96b-4; the requirement index; Ruled with ruling 5; the points left to the worker; the anchors at 445dca63; the hints with T96a's measured times and decision 7.
- **:180–194** The size at 3.4 and 2.9 times; the checkpoint at about 1,139 and the stop past about 1,369; no named move.

### `T96b/ledger-lines.md` (217 lines; `base/` had 204)

- **:3, :7–10** The header at 445dca63: `<base>` 445dca6, `<chainTip>` the t96a branch, `<rounds>` 3; the full stamp on D-T96-1 and D-T62-2.
- **:13** D-T96-1 met in part again at this close; T96c's close flips it.
- **:21–23** Rulings 4 and 5 for the split added.
- **:27, :30** The chain row's anchor (97a, line 245) and its text (T96c named).
- **:36** The Plan extensions line: T96c at row 97c, the sizes at 3.4 and 2.9 times, ADR-377 with its Errata, two reqindex warnings.
- **:50, :53** The PHASE LOG line's anchor (line 409) and its text.
- **:60–101** The amendment notes at 445dca63: T96's (new, after its :100) and T96a's (new, its first), then T100, T101, T105, T110 and T115, each naming T96b or T96c by item, with the renumbered rows.
- **:104–106** No other note: T97, T121, REC.2.
- **:115, :121, :130** The insert notes on D-T96-1 and D-T62-2, and where each goes.
- **:138–143** The flip form (D-T94-1's); D-T96-1 met in part at T96b's close, not flipped.
- **:155** D-T62-2's close note: the `approval` record.
- **:158–166** The conditional flips of D-T93a-2, D-T95-1 and D-T95a.1-2 by ruling 5 for the split, point 4; nothing on a close dated 2026-12-10.
- **:168–176** Two kind-V rows, then the kind-H and kind-D rows: D-T96b-1 to -4.
- **:182–186** T96c's two reqindex lines removed; no `ledger` warning (§ 8).
- **:190–217** Notes for T96c's revision, and for T100, T105, T110, T115, T121 and REC.2's drafters, with the renumbered rows.

### `T96c/097c_T96c__presentation-gate-and-byte-scan.md` (new, 159 lines)

The base's deliverables 4 and 5, AC7 and AC8, the gate's and the persistence security rows, REQ-DX-315 and -316, and the destination's anchors, moved from T96b (§ 2.1), with:
- the bytes in a per-export bounded buffer and the receipt in T96a's presentation cache (§ 3, revision 2, point 4);
- the `hello` record's mode and T96a's plaintext-mode case (point 5); `content/export` declared (point 6);
- its own records (deliverable 3), wiring (deliverable 4), ACs (AC1 to AC7), ADR-378, size and Notes.

### `T96c/ledger-lines.md` (new, 147 lines)

The chain row 97c, the Plan extensions line, the LEDGER lines, two amendment notes (T101, T115), D-T96-1's insert and close notes, the conditional flips, the rows D-T96c-1 and -2 (the base's D-T96b-1 and D-T96b-4), two reqindex lines, and the notes for its revision.

### `notes.md`

Rewritten for revision 2: the title and opening; § 1's revision 2 reads; § 2's table with a T96c column and § 2.1; § 3's revision 2 points; § 4; § 5's revision 2 points; §§ 6 to 8; § 9 kept as revision 1's history; this § 10.

### The review replacements this revision changed

Review 2's (ruling 4): replacements 1 to 4 are T96a's (landed). Replacement 6 moved to T96c verbatim; 8 is kept in T96b's ledger lines (and used in T96c's); 9, 10 and 11 are kept. Two were changed as they moved to T96c:
- **5** ("Its `deliver` fills T96a's bounded presentation cache, writes nothing, …"): now "holds each chunk in the export's bounded buffer", since T96a built the cache as receipts, not bytes (`src/headless-output.ts:205–257`).
- **7** ("at f735cecf `export_unconfigured`, …"): now "at 445dca63", the commit the contract cites; the codes are unchanged there.

Review 1's (ruling 2), each for the reason given:
- **Moved to T96c, its wording following** (the join and the gate): 17 and 18 (the destination; the export's answer), 26 (the join "wholly this ticket's, with its gate").
- **The rows renumbered or reduced** (ruling 5 for the split, point 3): 19, 23, 25, 28, 30, 31, 32, 34 and 36 (four kind-V rows to two; D-T96b-5 and -6 to D-T96b-3 and -4; D-T93a-2 added to the conditional flips).
- **The resume cases name their path** (ruling 5 for the split, point 6), with `approval` records for frames: 14 and 21.
- **T96a's surface named as built:** 15 (`compileAll` at `src/engine.ts:145`, called at `:274`, for `:271`), 24 (the declarations as `HEADLESS_FLOWS`, `src/call-map.ts:305–323`), 20 (deliverable 6 renumbered 4).
- **The rulings listed with rulings 4 and 5, the join now T96c's:** 13, 27, 29 and 33.
- 38 and 41 (`notes.md`) were already superseded in revision 1.

## 11. The re-anchor at T96b's close (REVISION START 3), for T96c

Under the coordinator's REVISION START 3 (`_coordinator/2026-12-10-T96c-reanchor-start.txt`, SHA256 `ca8ee3c058e51e4b7d403dcc602b234b8150dbff558c0ec80c1b77dce3357190`) and ruling 6 for the T96 split, point 5. Read at 60189232 (T96b's close; PR #180, change aec31b05), with one `git diff 11e00d53 60189232 --stat` and two `-- <paths>` runs, over seven and two `reference-agent` paths. The inputs were review 3, ruling 6, `apply-review-3.py`, T96b's return and the chain notes frozen at 60189232, each hashed and matching. Lines are in `rev-1/T96c/`, against `BUILD/inserts/T96c/base/`. Kinds: **A** an anchor, **N** a name, **R** a record, **S** a substantive change.

### `097c_T96c__presentation-gate-and-byte-scan.md` (161 lines; base 159)

- :19 N. What landed: T96b by PR, change and close, as built (the dispatcher over `HeadlessIO.triggers`, the stop, the widened `approval` record, 0.7.0; no plaintext yet).
- :44 R. Ruling 6 for the split added to the rulings.
- :45 R. T96b's run ledger and PR body, with the sections read.
- :46 N. ADR-377's decisions named.
- :48 A. Code cited at 60189232.
- :51 A. The index lines: REQ-DX-315 :847 and -316 :848.
- :58 A and N. The gate sits in `started`, between `followed` and `ended` (`src/headless.ts:436–437`, `:358–369`), before the connection closes (`:551–553`) and the drain (`:512–516`). The result's `content` is at `:151` and `:160`, and the writer's anchors are `:224–311`. The refusal codes are cited "at 60189232" (they are unchanged there). "No export after a stop" is now named as `Dispatch.stop` (`src/headless-dispatch.ts:23`, `:33`).
- :59 **S.** A stop that comes while the gate writes ends the writing: no later `content` record of that export is written, and a written result says `outputComplete: false` (see point 1 below).
- :60 A. The `hello` record is at `:530–537` and `:534`.
- :61 A. `HEADLESS_FLOWS` is at `src/call-map.ts:313–345`, with its `methods` (`:323–332`) and `operations` (`:334–343`).
- :62 A. The landed case is at `test/headless.test.ts:92–138`, with its assertions at `:123–128`.
- :65 N. The byte scan's signalled and broken-pipe runs: in process with `triggers()`, or in T96b's child form.
- :68 R. All three conditional-flip rows are OPEN at 60189232, since T96b's close left them.
- :71 N. Host safety now names T96b's forms: the signal is sent once stdout shows `model.call.requested`, and the child loads its `--import` denial, whose record `contained` checks.
- :72 A and N. The anchors are `SOURCE` `:52–59` and the comment at `:224`. `src/headless.ts:26` already names T96c's gate, and it now says plaintext leaves only through it.
- :73 N. The version is 0.7.0, and the digest is `sha256:00d54a71…d115`.
- :84 **S.** AC1: a stop while the gate writes leaves no later chunk of that export written.
- :87 R. AC4: a row flips unless the coordinator has flipped it first.
- :122–130 A and N. "What this ticket builds on" names T96a's and T96b's surface as built, at 60189232. That covers the entry, the dispatcher, the writer with `interrupt` and the JSON framing, the widened kind, the declarations, the landed case, the child and the triggers, the `ask` option, the package, and T95's anchors.
- :146 R. "Ruled" gains ruling 6.
- :147 A. The two candidates for how the entry reaches the destination's buffer are anchored: `ReferenceEngine` and `HeadlessIO`.
- :148 A. The re-confirm list is at 60189232.
- :149 N. The hints gain T96b's facts: the signal timing, the pipe shown only on a write, a stalled `end`, and the `coding` definition for a resumed run.
- :159 R. T96b landed at about 3.0 times, so the prices stand. The stop rule is priced within part 1.
- :160 R. The last sentence no longer speaks of a re-price at T96b's close.
- :161 R. Why this is an insert: the re-anchor by ruling 6.

### `ledger-lines.md` (148 lines; base 147)

- :3 R. The header records the re-anchor by ruling 6.
- :7–9 R. The date rule: at 60189232 D-T96-1, D-T93a-2, D-T95-1 and D-T95a.1-2 hold 2026-12-10, and none holds 2026-12-11. `<rounds>` is 3 and `<base>` is `6018923`.
- :23 R. Ruling 6 for the split added.
- :27 A. Row 97b is at :246 and row 98 at :247.
- :36 R. The Plan extensions line: the re-anchor, the stop rule, and the prices with T96b's rate.
- :41 R. CURRENT STATE at 60189232: nextTicket is T97, and updatedAt is 2026-12-10T22:37:49Z.
- :50 A. T96b's `done` line is at :411.
- :53 R. The PHASE LOG line: the re-anchor, the stop rule, and the three flips that T96b's close left.
- :60 R. The notes go after T101's :79 and T115's :32.
- :86 R. D-T96-1's note goes after T96b's close note (2026-12-10T22:16:16Z). It takes the full stamp on 2026-12-10 and the date alone on 2026-12-11.
- :108 R. All three flip rows are OPEN at 60189232.
- :118 R. The last row is D-T96b-4 (:583). No `D-T96c-` id exists.
- :132 R. 124 accepted lines.
- :136–140 R. Notes for the coordinator at T96c's insert.

**Count:** 12 A (three of them also N), 6 N, 20 R and 1 S, written at two places (:59 and :84). No raw figure changed, so there is no re-price: about 165 raw, about 561 at 3.4 times and about 479 at 2.9 times, with no checkpoint.

### The validator

One run at 2026-12-10T22:50:50Z, on a fresh archive of 60189232 in this drafter's scratch directory, with `TMPDIR` and a `mktemp` shim kept there. T96c's lines were placed once each and checked by count: row 97c after 97b; the contract; the Plan extensions line after T96b's; `nextTicket: T96c` and `updatedAt`; the PHASE LOG line after T96b's `done` line; the notes on T101 and T115; and D-T96-1's insert note, with the full stamp because the run fell on 2026-12-10. The fills were stamp 2026-12-10T22:50:45Z, `<base>` `6018923`, `<chainTip>` `stevenvitali/heniochos-spec1-t96b` and `<rounds>` 3.
- **Result:** exit 0, no violations, and 126 warnings, all `reqindex`. The 124 lines of `accepted-warnings.txt` were all seen. The 2 new lines are T96c's (097c, REQ-DX-315 and -316), as § 6 of the ledger lines gives them. There was no `ledger` warning.
- **The PHASE LOG line** is 1,360 bytes as written and 1,381 filled, under 2 KiB. It supersedes § 7's T96c figure. At rev-2 (review 4) it is 1,441 bytes as written and 1,462 filled.
- The copy, the shim, the script and the report were deleted afterwards.

### Points for the coordinator

1. **A stop while the gate writes** (S, above). T96b's first stop calls `CliOutput.interrupt()` (`src/headless.ts:503`). That ends a wait for the queue's room, and the record waiting is dropped (`src/headless-output.ts:345–351`; ADR-377 decision 3), while later records are still written.
   - A SIGINT or an expired wait that comes while a buffer's `content` records stream could therefore drop one chunk and write the next, which breaks "written whole or not at all".
   - The contract now says no later chunk of that export is written after a stop, and AC1 checks it. This is priced within part 1.
2. **The JSON framing is not addressed** (not changed). JSON is T96's default framing (`formatOf`, `src/headless-request.ts:116–118`, `:255`), and under it T96a's writer writes only the result (`written`, `src/headless-output.ts:364–368`; U2:403: "Final JSON contains this envelope and bounded content references").
   - So a plaintext request in JSON framing would record a disclosure decision whose bytes are never shown.
   - The contract does not say whether the gate exports only under JSONL, or what JSON framing does with `content: "plaintext"`. That needs a ruling, or a point left to the worker for ADR-378.
3. **`child` is local to `test/headless-child.test.ts`**, so the byte scan's child runs either export it or build their own in its form. This is the worker's choice, within part 2's 60.

## 12. Ruling 7 for the T96 split (the coordinator), for T96c

Ruling 7 (`2026-12-10-T96-split-ruling-7.txt`, SHA256 `2e8b8a27361ab779148efb4c9742dbc419a9f1d3cbdd8e9011cc5d98aa2cc950`) accepted the re-anchor's anchors, names and records (point 1) and its stop rule (point 2), and ruled plaintext under JSON framing (point 3): the gate exports only under `--format jsonl`; under `--format json` a `content: "plaintext"` request makes no export, records no decision and writes no `content` record, its result keeps references, and one stable stderr code is written; the request is not refused. The byte scan's child is the worker's (point 4). The coordinator wrote point 3 into rev-2 with `BUILD/inserts/T96c/apply-ruling-7.py`:
- the contract: the rulings read; deliverable 1's gate (JSONL only) and its new "JSON framing" bullet; AC1's case and mutant; AC7; "Ruled"; the points left to the worker (the stderr code, the child); the size (part 1 about 100 raw; T96c about 175, about 595 at 3.4 times and about 508 at 2.9); the no-checkpoint figure (about 12.0 times); why this is an insert;
- the ledger lines: the header; the rulings list; the Plan extensions line; the PHASE LOG line; the note on the prices.
Review 4, one fresh context, reads rev-2 at 60189232 (ruling 7, point 5). `<rounds>` is 4.

## 13. Ruling 8 for the T96 split (the coordinator), for T96c

Review 4 (`BUILD/inserts/T96c/review-4.md`, SHA256 `89fc915676d6db9efcbc88c5fd4519396615767dd40329a075320aecc3524001`) read rev-2 at 60189232: REVIEW REVISE, 4 blocking and 6 advisory findings, 17 replacements, 2 operator points. Ruling 8 (`2026-12-10-T96-split-ruling-8.txt`, SHA256 `02b9e6f3c6b53d0d2a955e69783c1cc0ed3e0bce174e3412bcdbabe4ac79fb27`) accepted all 17, changing two: finding 7's `byteLength` check gains the worker's fallback and the discard on a mismatch, and finding 10's `ask`-option run is a fifth scan run beside the completed run. The coordinator decided both operator points under the operator's delegation: D-T96c-3, a kind-D row for REC.2 recording the JSON-framing reading against U2:380 and U2:405; and a refused export leaves the run's own exit. Ruling 7's U2:403 is read as U2:405. `BUILD/inserts/T96c/apply-review-4.py` wrote `final/`. The PHASE LOG line is now 1,457 bytes as written and 1,478 filled. No raw figure changed: about 175 raw, about 595 at 3.4 times and about 508 at 2.9.
