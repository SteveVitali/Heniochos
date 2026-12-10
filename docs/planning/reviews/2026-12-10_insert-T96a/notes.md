# The T96 split's inserts, T96a and T96b: the drafter's notes (revision 1)

Drafted under the coordinator's drafter START (`_coordinator/2026-12-10-T96a-drafter-start.txt`, SHA256 `a3f8bd3b69c6a6e6cb9f0985e3eeba27ee1159ce49b8ee5ff0decc558928cd5f`), as its scope was changed mid-draft by the coordinator's message to this drafter: two inserts in place of one, by the coordinator's ruling 3 for T96 (`_coordinator/2026-12-10-T96-ruling-3.txt`, SHA256 `5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5`, hash checked before it was read). Ruling 3 is the record of that change; the message added one read (T96's work at 0a8a2686), the output layout, and the pricing instruction to give 2.8 times its own column and say which figure each checkpoint uses.

Revised in place under the coordinator's revision START (`_coordinator/2026-12-10-T96-split-revision-start.txt`, SHA256 `434ca3ae3ee424e0ed1ba67ee0264a7d354e0d2a15dd1bfb0bd58bdd77488058`, hash checked before it was read), after T96 landed (PR #178, close f735cecf5d644b3c4a186e6e0272f548e53acedc) and review 1's 41 replacements were applied by the coordinator's ruling 2 for the T96 split. This revision starts from `r1-applied/`, keeps every replacement review 1 made (none is changed; § 9 lists two it left unapplied elsewhere and this revision completes), re-anchors both parts on T96 as it landed, names D-T96-1 for the moved-items row, and re-prices each part at 2.9 times raw.

Outputs:
- `T96a/097a_T96a__headless-run-path.md` and `T96a/ledger-lines.md` (row 97a; inserted at T96's close);
- `T96b/097b_T96b__live-controls-and-gates.md` and `T96b/ledger-lines.md` (row 97b; inserted at T96a's close);
- this file.

## 1. What was read

### Draft 1

- **Work files, each hashed before it was read, all matching the START:** rulings 1, 2 and 3 for T96; T96's plan check and run ledger plan (`BUILD/inserts/T96a/`); T96's worker START; T95c's and FIX.3's final ledger lines; the frozen chain notes (`_coordinator/2026-12-10-chain-notes-at-f915b5aa.md`, `94922914…f796`).
- **At f915b5aa** (`git show` / `grep` / `ls-tree` only): T96's contract (`ad4fee8d…30d5`), T95c's (`f7c75a47…f58755`), the contracts of T100, T101, T105, T110, T115 and T121 for their rows and notes; the spec (`116c9cc4…fb36`) rows REQ-DX-315, -316, -318, -320, -321 and -333, §12.1 and §3.4.2; `leg-amendments-r1.csv` lines 12, 40 and 92; X4r1's `leg-corrections.csv` line 14 and `gate-scope.csv` line 15; U2 §5 and its row anchors; `reference-agent`'s `src/` and `test/`, `package.json` and `api/policy.json`; `sdk`'s `index.ts`, `README.md`, `composed-engine.ts`, `composed-run.ts`, `overlays.ts`; `contracts`' engine sources, engine vocabulary and authority seams and vocabulary; `kernel`'s `approvals.ts`; `ledger`'s `waits.ts`; `testkit`'s `approval-view.ts`, `approval-revocation.ts` and index; `authority`'s test surfaces; the manifest, LEDGER and DEFERRALS.
- **At 0a8a2686** (T96's checkpoint commit, the one added read): `src/headless-request.ts`, `src/headless-exit.ts`, `src/index.ts`, `src/target-manifest.ts`, `package.json`, `api/policy.json`, `test/scan.test.ts`, `test/headless-request.test.ts` and `test/headless-exit.test.ts`.
- **Not read:** T96's second plan-check return (`BUILD/returns/T96-plan-check-2.md`), which ruling 3 cites; its figures here are ruling 3's.

### Revision 1

- **Work files, each hashed before it was read, all matching the revision START:** review 1 (`BUILD/inserts/T96a/review-1.md`, `fa8cea28…e7`); rulings 1 and 2 for the T96 split (`976a376b…8e`, `5cb6a168…50`); ruling 4 for T96 (`76a14c4a…1e`); T96's return (`BUILD/returns/T96.md`, `8c8e88f6…5f`); the chain notes frozen at T96's close (`_coordinator/2026-12-10-chain-notes-at-f735cecf.md`, `423eeb23…b1`), its section on T96 and "Records". The live files in `rev-1/` matched `r1-applied/`'s hashes as ruling 2 for the split lists them before any edit.
- **At f735cecf** (`git show`, `grep` and `ls-tree`; and three read-only `git diff` runs, recorded here since the first START names no `diff` form: `--stat` from f915b5aa to f735cecf, to diff T96's change as the revision START allows; `--stat` of `packages` from 0a8a2686 to f735cecf; and `src/headless-exit.ts` from 0a8a2686 to f735cecf, which read the checkpoint commit the revision START replaced as a read commit. Each was harmless and wrote nothing): `reference-agent`'s `src/headless-request.ts`, `src/headless-exit.ts`, `src/index.ts`, `src/target-manifest.ts`, `src/commands.ts`, `src/call-map.ts`, `src/onboarding.ts`, `src/conversation-view.ts`, `api/policy.json`, `package.json`, `test/scan.test.ts`, `test/call-map.test.ts` and `test/headless-request.test.ts`; `docs/adr/ADR-375-the-headless-clients-request-and-exit-table.md`; `docs/build/runs/T96.md` and `docs/build/pr/T96.md`; DEFERRALS' rows D-T96-1 to D-T96-3 (:576–578), D-T93a-2 (:499), D-T62-2 (:308), D-T74-2 (:372), D-T95-1 (:565), D-T95a.1-2 (:570) and D-FIX.3-1 (:575); the manifest's chain rows 97 to 102 (:244–249), its requirement index (REQ-DX-315 to -321 :845–851, -333 :863, -537 :939) and `## Plan extensions` (:3196 to the file's end, :3277); the LEDGER's CURRENT STATE (:15–38) and its PHASE LOG's end (:404–407); the contracts of T96 (its notes, :88–98), T97, T100, T101, T105, T110, T115 and T121 (their last notes); U2:140–141.
- **What T96's close changed:** besides records, only `reference-agent`'s two new modules, their tests, the index, the scan pin, the target manifest's data, the version and the API report. Between 0a8a2686 and the close, only `exitCodeOf`'s unrecorded-outcome branch (`src/headless-exit.ts:163–167`, the self-review's M16) moved lines, so every anchor after `:162` in that file moved by 3.

## 2. The moved-item table

Each item of T96's contract that left T96, its source, and its insert. "Contract" is `097_T96__headless-and-ci-client.md` at f735cecf; "plan" is T96's run ledger's plan (`docs/build/runs/T96.md` § Plan, :69–81, the same prices as `T96-run-ledger-plan.md`).

| item | source | insert |
|---|---|---|
| D2: `cli-output@1` framing, the five classes, bounds, slow consumer and replay, `run wait`, `run inspect` | contract D2, AC2; plan D2; ruling 3, point 2 | T96a (its deliverables 2, 3 and 4) |
| the wiring: the headless flow's declarations, exports, scan pins, test support, version | plan "wiring"; ruling 3, point 2 | T96a (deliverables 1 and 6) |
| the start through T95b's onboarding over the Session wrapper | ruling 2, point 6; ruling 3, point 2 | T96a (deliverable 1) |
| D-T93a-2's refusal before admission, exit 2, and the row's flip | contract notes of 2026-12-09 and 2026-12-10; ruling 1, point 1; ruling 3, points 2 and 4 | T96a (deliverables 1 and 5) |
| AC8's INJ-01r branch | contract AC8; ruling 3, point 2 | T96a (AC4) |
| AC7's rows for REQ-DX-318 and -333 | contract AC7; ruling 3, points 2 and 4 | T96a (AC8; D-T96a-1) |
| D4: the signal, pipe and wait dispatcher, bounded drain, resume through the CLI | contract D4, AC4; plan D4; ruling 2, point 1; ruling 3, point 2 | T96b (deliverable 1) |
| D5: the unattended deny through `ApprovalView` | contract D5, AC5; plan D5; ruling 3, point 2 | T96b (deliverable 2) |
| D5: the long-wait authority check | contract D5, AC5; plan D5 | T96b (deliverable 3) |
| D5: the `presentation@1` gate | contract D5, AC5; plan D5 | T96b (deliverable 4) |
| the `presentation@1` destination's join through `createComposition` | ruling 2, point 6 ("T96's only as far as D2's framing needs it") | T96b (deliverable 4), by ruling 1 for the T96 split, point 1 |
| D6: encryption from the first write and the byte scan | contract D6, AC6; plan D6; ruling 3, point 2 | T96b (deliverable 5) |
| AC8's INJ-10i branch | contract AC8; ruling 3, point 2 | T96b (AC2) |
| AC7's rows for REQ-DX-315, -316, -320 and -321 | contract AC7; ruling 3, points 2 and 4 | T96b (AC11; D-T96b-1 to -4) |
| D-T62-2's clause naming the headless renderer | DEFERRALS D-T62-2; ruling 1, point 2; ruling 3, point 4 | T96b (deliverables 2 and 6) |
| the moved-items row's flip | ruling 3, point 4; D-T96-1 | T96a notes it; T96b flips it |
| ADR-375's hand-offs: a throwing reader's exit 2, `CliResult.view` narrowed, an `outcome-unknown` start exiting 8; the onboarding task the embedder's | ADR-375's consequences and rejected option; review 1, finding 6; ruling 2 for the T96 split, point 5 | T96a (deliverable 1, AC1) |
| the headless declarations' entry beside `FLOWS`, and its extension with `runs/cancel`, `approvals/list`, `approvals/answer` and `runs/resume` | review 1, finding 8; ruling 2 for the T96 split, point 3 | T96a builds it; T96b extends it |
| the envelope member beside the compiled definitions | review 1, finding 10; ruling 2 for the T96 split, point 4 | T96b (deliverable 3) |
| the rows owed to T100 (no `bin`) and to REC.2 (the readings) | ruling 1 for the T96 split, points 4 and 7; ruling 2, point 6 | T96b (D-T96b-5, D-T96b-6) |

Kept by T96 (ruling 3, points 1, 3 and 4): D1 (the request), D3 (the exit table, whole, every row as data), AC1, AC3, AC7's rows for REQ-DX-317, -319 and -537, AC9's ADR-375. `approvals: "external"` is already refused there (`engine/feature_unavailable`, `src/headless-request.ts:274–277` at 0a8a2686), so neither insert carries that item. T96's records at its close: D-T96-1 routes every row above, and D-T96-2 and D-T96-3 are its own leg rows.

## 3. Choices

### T96a

1. **The entry takes the reference engine,** not a bare Session, since the onboarding, the connection and the drain are the engine's (U2:141 gives `runHeadless(session, request, io)`); it reads the command line and its one input through T96's `readInvocation`, since ADR-375's consequences give the entry the wiring of stdin and files and a throwing reader's exit 2; it touches no `process` member, so T96b's in-process cases and child process share it.
2. **No plaintext and no answer in T96a,** stated as a deliverable with a case and a mutant, so the landed tree between the two inserts has no plaintext path and no auto-approval. An approval in that window waits on the engine's own route to its deadline; T96b closes it.
3. **Backpressure, never loss:** past the queue bound the client stops reading the engine and resumes from its cursor, so a committed fact cannot be dropped by the client.
4. **`run wait` without `--wait-ms`:** the switch is D4's expiry, so it joins T96's grammar in T96b.
5. **D-T93a-2's refusal is the onboarding's own** (T95b, ADR-372), mapped to exit 2 through T96's `exitCodeOf` (operation `invalid`): no new refusal code.

### T96b

1. **The deny is the client's own `approvals/answer`.** At f915b5aa a composed run's decision context reads the definition's mediation (`sdk/src/defaults/composed-run.ts:803–807`), the shipped coding definition is `attended`, and an engine-held run's channel is the hold (`composed-engine.ts:707`, `:782`), so an ask is held, not denied. Admission facts `mode: "unattended"` would refuse uncovered required requests at admission but leave a matched `ask` grant asking; a definition overlay changes only the plan (`overlays.ts:17–23`). The only form inside `reference-agent` is the client's deny answer; every other form changes a shipped definition (T95c's target manifest) or `sdk`, which is a stop.
2. **The renderer's adapter keeps the whole intent state machine** (approve with an offered scope and a separate confirmation among it), since `approvalViewSuite` checks it; the unattended policy only ever feeds it `deny`.
3. **The long wait at C0** is refused by construction: T96's request has no member for a wait or a profile and `runs/start` takes no envelope override. T96b pins each form's refusal and shows the earliest bound read with `ledger.longHitl` (the shipped coding envelope's earliest is the no-progress guard, below the approval deadline, which the case and mutant use). Adding a request member that `longHitl` refuses `long_hitl_unsupported` is the alternative (§ 5, point 3).
4. **The gate writes after the export's committed answer,** never at `deliver`, and exports before the drain, since a drain latches the revocations (T94n.9a).
5. **The resume through the CLI** is a later invocation's engine: its start-up sweep resumes the open run (`composed-engine.ts:714–723`), or T95a's declared `resume` operation does where the sweep has not taken it.
6. **The child cases run the built entry over a recording stand-in;** the run semantics are proven in process over the composed world.

## 4. What each insert needs from the part before it

### T96a, from T96 (as built, at f735cecf)

Settled at T96's close; the contract cites each as T96 built it.
1. **The request** (`src/headless-request.ts`): `CLI_REQUEST_SCHEMA` (:22) and `INPUT_LIMIT_BYTES` (:24); `CliFormat` (:27); `HeadlessRequest` (:29–40: `schema`, `definition`, `input`, `operationId`, `test`, `content`, `approvals`) and its schema `REQUEST` (:73–88, `additionalProperties: false`); `HeadlessInvocation` (:42–45: `run` with its request, `wait` or `inspect` with a run id); `HeadlessInput` (:47–52: `stdin`, `open`, `mint`); `formatOf` (:110–113); `readInvocation` (:231–279), which refuses `approvals: "external"` at :274–277.
2. **The table** (`src/headless-exit.ts`): `EXIT_TABLE` (:24–75, the 12 rows); `OBSERVED` (:78); `OperationSummary` (:103–108); `CliResult` (:110–127, `view?: object` at :126); `ExitFacts` (:129–136); `exitCodeOf` (:153–176, the unrecorded-outcome branch at :163–167); `verificationOf` (:178); `usageOf` (:194); `CLI_RESULT_EXAMPLES` (:215–257). No row needs T96a's code: ADR-375 says a row the inserts would need is a new ADR.
3. **The exports:** `src/index.ts:67–91`; `readInvocation` in `api/policy.json`'s `asyncExports`.
4. **The pins and the version:** `test/scan.test.ts:66–80` and `:83–97`, with the two modules; `reference-agent` 0.5.0 (`package.json`); `src/target-manifest.ts:74` (0.5.0) and `:182–183` (`sha256:028cacc9…`), recomputed with `contracts.digest` (ADR-375 decision 8).
5. **ADR-375:** decisions 1 to 8; its consequences (:53–56) hand T96a a throwing reader's exit 2 and `run inspect`'s narrowing of `CliResult.view`; its rejected option (:62) keeps an `outcome-unknown` start at 8, never 3.
6. **The records:** D-T96-1 (DEFERRALS :576), routing each moved item; D-T96-2 and D-T96-3 (:577–578), T96's own leg rows; T96's notes of 2026-12-10T12:37:15Z on D-T93a-2 (:499, its refusal moved to T96a) and D-T62-2 (:308, its clause moved to T96b); D-T74-2, D-T95-1 and D-T95a.1-2 untouched; the LEDGER at `nextTicket: T97`, `chainTip: stevenvitali/heniochos-spec1-t96`, its PHASE LOG ending at T96's `done` line (:407); no contract note added; no Plan extensions line added.
7. **Nothing T96 added:** no entry, no `bin`, no signal handler, no destination (`content/export` still answers `export_unconfigured`).

### T96b, from T96 (as built) and T96a (to confirm at T96a's close)

From T96, at f735cecf:
1. `ExitFacts` (:129–136) and `exitCodeOf` (:153–176) for the dispatcher's facts; `EXIT_TABLE`'s rows 3, 7, 130, 143 and 141.
2. `VALUED` (`src/headless-request.ts:90–98`) and the `run wait` and `run inspect` check (:254–265) where `--wait-ms` joins; no landed case pins it refused (`test/headless-request.test.ts:117` uses `--yes`). ADR-377 amends ADR-375 decision 2.
3. `HeadlessRequest` and `REQUEST` (:29–40, :73–88) for the long-wait refusals; the `"external"` refusal (:274–277).
4. The target manifest (:74, :182–183) for the next recompute, after T96a's.

From T96a, at its close:
1. Its entry and `io` (the writers, the injected clock, the embedder's onboarding task), and where a dispatcher's triggers join it.
2. Its frame writers for `approval` and `content`, the presentation cache's bound, and the `result` writer.
3. Its observation loop, `run wait`, and the drain at a run's end.
4. Its headless declarations' entry beside `FLOWS`, which T96b extends, and its run-path test support.
5. ADR-376's number; D-T96-1's notes at T96a's insert and close; D-T95-1's and D-T95a.1-2's state.
6. Its measured rate, from which the coordinator re-prices T96b (§ 6).

## 5. Points for the coordinator

### Draft 1's nine points, as drafted

Ruled by the coordinator's ruling 1 for the T96 split (`_coordinator/2026-12-10-T96-split-ruling-1.txt`, SHA256 `976a376b539bc7e168dcf0058118add0a439f000777185bc9dd3091b00692e8e`); the contracts state each ruling.

1. **A proposed move, T96a to T96b: the `presentation@1` destination's join.** Ruling 2, point 6, gave T96 the join "only as far as D2's framing needs it". D2's framing needs the `content` writer and its chunk bounds, which T96a tests over fixture bytes. A destination joined without its gate would put a configured plaintext export target in T96a's landed tree with nothing gating its bytes, and would change what a `content/export` to it answers (today `export_unconfigured`, `src/call-map.ts:96–110`). Proposed: the join goes with its gate to T96b (+10 there, 0 in T96a). If not taken, T96a's out-of-scope line and T96b's deliverable 4 change.
2. **The resume through the CLI.** T96's note of 2026-12-09 binds AC4's resume to T95a's declared `resume` operation. At f915b5aa a later invocation's engine runs the start-up sweep, which resumes every open run and holds it, so an explicit `runs/resume` after it would answer `held` or `run_limit_reached`. T96b accepts either path, the worker recording the one its base serves in ADR-377. Rule if one path is required.
3. **The long wait at C0.** T96's request has no member for a declared wait or a long-HITL profile, so the draft reads AC5's long-wait branch as: every form refused before admission, and the earliest bound shown from `ledger.longHitl`. The alternative adds an optional request member to `cli-request@1` (T96's schema) that `longHitl` refuses `long_hitl_unsupported` with its earliest clock; the plan named `long_hitl_unsupported`. Rule which.
4. **No shipped process entry.** Neither T96's plan nor these drafts add a `bin`. INJ-10i's live seam is "the reference agent CLI's public options and pipes", run by T100's harness for T105. A `bin` moves the manifest that T95c's target manifest and packed box cover. The drafts leave it out: T96b's child cases use a test fixture. Rule whether T96b ships one.
5. **INJ-04g's headless answers** (T115, GATE-LIVE-1). At C0 the headless client takes no answer input and `"external"` is refused, so INJ-04g's "answers given through ... its headless JSONL approval frames" needs a reading at T115's extend round. Noted for T115's drafter; no change here.
6. **An anchor in the START.** The START names U2's row anchors ":738, :741 and :742"; REQ-DX-321's is U2:743 (U2:741 is REQ-DX-319, T96's). The contracts cite :737, :738, :740, :742, :743 and :755.
7. **The deny's explicit outcome.** The mediator records the client principal's `deny`; "no eligible mediator" appears in the client's frame and stderr code, not in the record. A recorded `no-approver` denial needs a run-level unattended mediation (a definition or `sdk` change). Noted for REC.2.
8. **D-T95-1 and D-T95a.1-2.** Ruling 3, point 4, passes their flips "to the next close", so neither insert's notes flip them; each close's lines carry the conditional flip.
9. **The interim between the inserts.** From T96a's landing to T96b's, a headless run's approval waits to its deadline, a SIGINT ends the process with no drain (the next start's sweep recovers the run), and a broken pipe surfaces as a write failure with no drain. The package is private with no `bin`, and T96b follows directly.

### Revision points (this revision; none needs a ruling to proceed)

1. **T96a's entry reads the command line itself.** Review 1's replacement gives a throwing reader exit 2, and ADR-375's consequences give "T96a's entry, which wires stdin and files" that mapping, so the entry takes the command line with T96's `HeadlessInput` and calls `readInvocation`, rather than taking an invocation already read. This changes deliverable 1's first bullet (not a review 1 replacement) and T96a's REC.2 note.
2. **T96a's AC1 gains a case:** a verified start with its test argv and the embedder's onboarding task starts one verified run, so ruling 2 for the split's point 5 (the task is the embedder's) has a case.
3. **T96b's margin.** At 2.9 times T96b is about 1,958, about 142 under about 2,100; a rate above about 3.1 times raw would pass it. T96b's ledger lines ask the coordinator to re-price it at T96a's close from T96a's measured rate. The seam, if needed, is parts 4 and 5 (the gate and the byte scan); a fourth part at row 97c is the coordinator's to make.
4. **The stop-past method.** As the revision START asks, each checkpoint's figure is 2,100 less the rest at its 2.9-times price: T96a about 1,462, T96b about 1,114. The draft's share method (2,100 times the checkpoint's share) would give about 1,212 and about 1,042.
5. **D-T95-1 and D-T95a.1-2.** The chain notes at f735cecf say the flip "passes to the next close or insert on a later UTC date"; ruling 1 for the split, point 8, names closes. The drafts write nothing on them at either insert and carry the conditional flip in each close's lines. If an insert falls after 2026-12-10, a flip there is the coordinator's.
6. **`<base>`.** Filled `f735cecf`, as the revision START gives; the earlier `inserted` and `done` lines write seven characters (T96's `done` line reads `base f915b5a`), so `f735cec` would be one byte shorter.
7. **Review 1's fixes completed elsewhere** (no replacement changed): finding 7's `runHeadless` anchor, left at `(:140)` in T96a's Load, now `(:141)`; finding 10's `definitionEntry` range, left at `:41–51` in T96b's Notes and anchors, now `:42–52`.
8. **Reads outside the named forms:** the three read-only `git diff` runs § 1 records.

## 6. The size by file

At T96's run-ledger prices ("earlier"), with what review 1 and ruling 2 for the T96 split added, at 2.2 times and at 2.9 times. T96 landed at 1,046 measured lines (D1 506, D3 504, wiring 36) against 365 raw: about 2.9 times raw and about 1.3 times its 2.2-times price, with its tests about half of each deliverable (227 of D1's 506; 247 of D3's 504). The 2.9-times price is each part's stop price, and each checkpoint's stop-past figure is 2,100 less the rest at 2.9 times. A measured count is never multiplied by a factor.

### T96a

| file | earlier | 2.2 | 2.9 |
|---|---:|---:|---:|
| `src/headless.ts`: the entry reading the command line, the Session wrapper, the start's class kept, a throwing reader's exit 2, D-T93a-2's mapping, the end and drain | 65 | 143 | 189 |
| `src/headless.ts`: the onboarding task beside the `io` | 10 | 22 | 29 |
| `src/call-map.ts`: the headless declarations' entry beside `FLOWS` | 20 | 44 | 58 |
| `src/index.ts`, `api/policy.json`, `package.json`, `src/target-manifest.ts` | 15 | 33 | 44 |
| `test/scan.test.ts`: the pins | 5 | 11 | 15 |
| test support: the run-path harness over the composed world (captured stdout and stderr, a stopping reader) | 40 | 88 | 116 |
| `test/headless.test.ts`: the start cases, D-T93a-2's refusal, the entry's registration, the class, reader and task cases, the mutants (the start sent, unknown mapped to 3) | 50 | 110 | 145 |
| **checkpoint part 1** | **205** | **451** | **595** |
| `src/headless-output.ts`: the kinds, JSON and JSONL, the classes apart | 70 | 154 | 203 |
| `test/headless-output.test.ts`: the framing cases and mutants | 25 | 55 | 73 |
| **checkpoint total (parts 1 and 2)** | **300** | **660** | **870** |
| `src/headless-output.ts`: the bounds, the queue, deltas, chunks, cache | 50 | 110 | 145 |
| `src/headless.ts`: the observation loop, replay, resync | 40 | 88 | 116 |
| `test/headless-output.test.ts`: the bounds, the slow consumer, INJ-01r, the mutants | 55 | 121 | 160 |
| `src/headless.ts`: `run wait` and `run inspect`, with `CliResult.view` narrowed in `src/headless-exit.ts` | 45 | 99 | 131 |
| `test/headless.test.ts`: `run wait` and `run inspect` | 30 | 66 | 87 |
| **T96a** | **520** | **1,144** | **1,508** |

Review 1 and ruling 2 for the split added 65 to the draft's 455: the declarations' entry 15 (10 in `src`, 5 in its case), the start's class 20 (10 and 10), the reader's exit 2 10 (5 and 5), the onboarding task 15 (10 and 5), the view's narrowing 5. The whole at 2.9 times is about 1,508, about 592 under about 2,100. Checkpoint: about 870 at 2.9 times (660 at 2.2); the rest is about 220 raw, about 638 at 2.9 times, so the worker stops past about 1,462 measured (parts 1 and 2 above about 4.9 times raw).

### T96b

| file | earlier | 2.2 | 2.9 |
|---|---:|---:|---:|
| `src/headless-dispatch.ts`: the triggers, cancel once, the drain bound, the outcomes | 110 | 242 | 319 |
| joins: T96a's entry, `--wait-ms` in T96's grammar | 25 | 55 | 73 |
| `src/call-map.ts`: `runs/cancel` and `runs/resume` in T96a's declarations' entry | 10 | 22 | 29 |
| `test/headless-dispatch.test.ts`: in process over the composed world, with the resume's pass condition | 125 | 275 | 363 |
| `test/fixtures/headless-child.mjs` and the child cases, no process a child started outliving its case | 50 | 110 | 145 |
| exports, version, target manifest, scan pins | 15 | 33 | 44 |
| **checkpoint (part 1 and the wiring)** | **335** | **737** | **972** |
| `src/headless-approvals.ts`: the renderer and its adapter | 60 | 132 | 174 |
| `src/headless-approvals.ts`: the unattended deny | 35 | 77 | 102 |
| `src/call-map.ts`: `approvals/list` and `approvals/answer` in the entry | 10 | 22 | 29 |
| the earliest bound, with the envelope member beside the compiled definitions (`src/commands.ts` or `src/engine.ts`) | 35 | 77 | 102 |
| `test/headless-approvals.test.ts` with the composed world's ask option | 65 | 143 | 189 |
| `src/headless-presentation.ts`: the destination's join and the gate | 45 | 99 | 131 |
| `test/headless-presentation.test.ts` | 30 | 66 | 87 |
| `test/headless-scan.test.ts`: the byte scan, its canaries and controls | 60 | 132 | 174 |
| **T96b** | **675** | **1,485** | **1,958** |

Review 1 and ruling 2 for the split added 40 to the draft's 635: the declarations' entry extended with four methods 15, the envelope member 10, the resume's pass condition 10, the child's own children 5. The whole at 2.9 times is about 1,958, about 142 under about 2,100 (§ 5, revision point 3). Checkpoint: about 972 at 2.9 times (737 at 2.2); the rest is about 340 raw, about 986 at 2.9 times, so the worker stops past about 1,114 measured (the dispatcher and the wiring above about 3.3 times raw).

Neither whole passes about 2,100 at 2.9 times, so no move is named. If a checkpoint stops, the seams a ruling could take are T96a's `run wait` and `run inspect` (to T96b) and T96b's gate and byte scan (to a fourth part at row 97c, the coordinator's to make); nothing moves back into T96 or past T97.

## 7. The PHASE LOG lines' byte counts

UTF-8, newline excluded:
- **T96a:** 1,525 bytes as written; 1,545 filled (`<date>` 2026-12-10, `<base>` `f735cec`, `<chainTip>` `stevenvitali/heniochos-spec1-t96`, `<rounds>` 2).
- **T96b:** 1,480 bytes as written; 1,501 filled (`<base>` seven characters, `<chainTip>` `stevenvitali/heniochos-spec1-t96a`).

Both are under 2 KiB.

## 8. The validator run

One run, in the foreground, in tree mode, at 2026-12-10T12:58:56Z (the drafter's `date -u`). It ran on a fresh `git archive` of f735cecf5d644b3c4a186e6e0272f548e53acedc under this drafter's scratch directory, with `TMPDIR` and a `mktemp` shim both kept in that directory, and `--json` pointing at a scratch path.

Placed in the copy, each once (checked by count):
- both chain rows after row 97, T96a's then T96b's;
- both contracts in `docs/tickets/`;
- T96a's insert lines only:
  - the Plan extensions line, at the section's end;
  - `nextTicket: T96a` (from T97) and `updatedAt`;
  - the PHASE LOG line after T96's `done` line, 1,546 bytes filled;
  - the three amendment notes, on T96, T100 and T101;
  - the insert notes on D-T96-1 and D-T93a-2, each with the full stamp, since both rows hold 2026-12-10.

The fills were `<base>` = f735cecf, `<chainTip>` = stevenvitali/heniochos-spec1-t96 and `<rounds>` = 2.

Result: exit 0, **no violations, 126 warnings**. Of these, 120 are the lines of `BUILD/tools/accepted-warnings.txt`, every one seen. The 6 new lines are each expected:
- the 2 reqindex lines of T96a (REQ-DX-318, REQ-DX-333), as in T96a's § 6;
- the 4 reqindex lines of T96b (REQ-DX-315, -316, -320, -321), as in T96b's § 6.

No `ledger` warning appeared: T96 has landed, so T96a is the lowest unlanded row. The copy, the shim and the report were deleted afterwards.

## 9. The changes this revision made, for review 2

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
