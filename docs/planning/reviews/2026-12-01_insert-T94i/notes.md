# T94i — drafter's notes

The T94i insert drafter (Claude Code, claude-opus-5-5, xhigh) wrote these at 2026-11-30T10:12:36Z, reading the repository at 99fd78f with `git show`, `ls-tree` and `grep`, and T94c's ADR-300, ADR-301 and run ledger at 1eb1297. No build, test or install was run, and nothing was committed.

## 1. Inputs

Every input the START names was re-hashed before it was read, and each matched:
- the START, `docs/planning/work/_coordinator/2026-11-30-T94i-drafter-start.txt`, `2a18e213…3d53e743`;
- T94's plan check `f4858ada…21810b4` and run-ledger plan `f991536d…26160`;
- T94 rulings 1 `a9ba588a…cb91d0` and 2 `38e8e59c…e05bc`; T94c rulings 0 `40fb80c1…463f8` and 1 `a5ce26ee…3d123`; T94d ruling 0 `95089638…a59a91`; T94e rulings 0 `86864443…0498` and 1 `010f8b91…0e6`; T94c worker ruling 1 `100ed17e…02f6dc`; T94f rulings 0 `7828c0a7…39e5`, 1 `c884ed05…02b1` and 2 `eeb23843…2d6a`; T94g ruling 0 `fef3839a…b964`; T94h ruling 0 `8729dbf5…7e8a`;
- the sibling drafts' notes: T94c `ledger-lines.md` `6d01c665…a539`; T94e's `b12ce96c…7eb7dc`; T94f's `b6a15dc6…6042`; T94g's contract `1d88325c…2cf2fa4` and `ledger-lines.md` `9f55cc21…ba70c5ad`; T94h's `cfd8b20a…cba7`.

T94d's draft was not read, as the START says. T94h's ledger lines predate its ruling 0, so its "T94k" for the closes reads T94l.

## 2. Choices

1. **The contract is written with cut 1 taken** (the `sdk` docs page to a new T94m), as the coordinator's rulings for T94g and T94h had review round 1 read a draft "as it would stand with this ruling applied". § 7 holds the docs deliverable, ready to restore if the coordinator declines the cut.
2. **The `eval` field is one call, `eval(request)`,** in ADR-299 decision 2's form (each field a call answering `<role>_unavailable` before its role is ready), binding evals' `createLocalTaskRunner`. §3.2's `scorer: 'test-command'` reads as the reward-file verifier, which runs the case's protected test command (ADR-290 decisions 1 and 2). The ADR marks the reading for REC.2.
3. **Deliverable 2's order is a coordinator's point** (§ 6, point 2). `prepare` reads the verifier's placement and both profile digests before `open` creates the scoring run (`evals/src/scoring.ts:155, :184`; `verifier.ts:494–503`), `seams` is synchronous (`runner.ts:111`), and a run's grants record belongs in its header group (`authority/src/admit.ts:91–95`). So no `sdk`-only form gives `prepare` an admitted verifier profile without two compiles agreeing. The contract assumes form (a), a narrow additive `evals` member, in the form the coordinator's rulings for T94c (point 3, `kernel`) and T94d (point 2, `kernel`) used.
4. **The scoring run's producers gain `{ part: "sandbox" }` at the composition's `open`,** because `SCORING_PRODUCERS` names none (`scoring.ts:51–56`) and the verifier's sandbox facts commit on the scoring run (ADR-301 decision 7's recorder). That is a binding, not an `evals` change. The ADR records it against ADR-290 decision 5.
5. **No ask.** The scoring authority carries `unattended@1`, so every ask denies (`authority/src/presets.ts:15–16, :110–117`). That keeps T94i clear of T94j's approval flows, as the coordinator's ruling 0 for T94f (point 2) asks review round 1 to check.
6. **The subject's per-case workspace and forbid travel through `launch`.** `runs/start` carries only the operation id, definition and task (`runner.ts:269–275`), but T94h's `launch` receives the request's `operation` (`kernel/src/methods.ts:68–72, :79–83`), whose id is `<trial>.<attempt>`. So the composition can map an eval's operation to its case. `launch` is `sdk` assembly code (T94h), so the input it needs is an `sdk` change, not a part change. This is a rule with a stop, not a point.
7. **The verifier's workspace is the spec's `cwd`, under one eval root.** `instrumentDigest` covers every spec member, `cwd` included (`verifier.ts:258–259`), so the composition cannot choose the path per run. The ADR names the root, and records for REC.2 that a validated digest binds one deployment's layout.
8. **The census drives the shipped start.** compose's census assembles the plan itself and hands `run` the assembly and the instrumented seams (`compose/src/census.ts:250–254, :270–273`). So the census goes through the same exported assembly code `startComposedRun` uses, split inside `src/defaults/` if it is not already exposed. The census module imports only package entries, since the gate's child loads the built packages (`tooling/kits/census.mjs:101–110`).
9. **The census's world** is the ledger's memory store with a sealing test keystore and stand-ins for the sidecar's ports, because neither is a plan component or a census seam, and the gate's child cap is 60 s (`tooling/graph/example-run.mjs:91`). SQLite and the sidecar are the fallback if the start's code cannot take them. The cap is a stop, never raised here.
10. **`compact`'s oracle reads `context.compaction.recorded` only.** `checkCensus` takes any event under the instance as its first event (`census.ts:111`), and `context.edit.recorded` carries `compact`'s instance by the ledger's part rule (T94g's draft, deliverable 5). So the oracle is what keeps the census non-vacuous, and a test holds that a permissive oracle passes a run that never compacts.
11. **S0 for a composition is `staticStage`.** testkit's `runStandalone` refuses a composition (`testkit/src/kit.ts:258–270`), and krn-221's `partsOf` skips one (`tooling/kits/standalone.mjs:67–76`). `staticStage` (`:79–`) is T19's S0 for a part. A tooling test holds it over `sdk`. This answers T94 AC6's "on T19's runner" from the code, so it is a reading for REC.2 rather than a point.
12. **krn-224's conversion.** The gate's test derives its pending list (`tooling/test/composition-census.test.mjs:139–147`), and no assertion names `sdk` at 99fd78f. So the conversion commit is the one that adds `test/census.ts`, with any pinned expectation converted there (BM-TEST-01).
13. **Requirement-index form A,** as T94a to T94h use it. REQ-DX-330 and REQ-DX-110 are both indexed to T94, so this insert's file takes two `reqindex` warnings. The ids bound but owned elsewhere (REQ-EVAL-117, -304, -306, -506, -527, -532; REQ-KRN-224) are in Notes only.
14. **No real-`sandbox-exec` case.** The sandbox core passes a write to its provider (`sandbox/src/sandbox.ts:534–536`), so the `sdk` suite's stand-in cannot show the box's refusal. It shows the admitted profile's deny in ADR-286 decision 3's textual form instead. The box's refusal is T91's part-level case (`verifier-sandbox.test.mjs`) and the LV-01 legs'.

## 3. The row-by-row binding table

Evidence at 99fd78f unless marked. "D" is the contract's deliverable.

| row | what it asks | the seam | evidence | here |
|---|---|---|---|---|
| D-T91-5 | `OpenScoringRun` to the ledger's `createRun(…, { causes })` | evals' `open` | `evals/src/scoring.ts:72–76, :172–184`; `ledger/src/ledger.ts:270–273, :284–290`; `verifier-sandbox.test.mjs`'s `open` | D2 |
| D-T91-5 | the verifier admitted with a profile of its own | `PrepareSeams.exec` and `placements` | `verifier.ts:107–122, :494–503`; ADR-290 decision 3 | D2, order by the coordinator (point 2) |
| D-T91-5 | the subject's `fs.write` forbid over the protected test, expected results and result writer | the subject's `RunAdmission.layers`, through `launch` | ADR-290 decision 4; `authority/src/admit.ts:111–122`; `kernel/src/methods.ts:68–83` | D2, D3 |
| D-T91-5 | the case's instrument bytes | `PrepareSeams.instrument` | `verifier.ts:504–511`; `evals/src/dataset.ts:140–155, :243–247` | D2 |
| D-T91-5 | the subject's frozen workspace | `PrepareSeams.artifacts` | `verifier.ts:512–523`; ADR-299 decisions 6 and 15 (host reads in the host port) | D2 |
| D-T91-5 | the verifier's workspace skeleton | the host port, the spec's `cwd` | `verifier.ts:258–259` (the tuple covers `cwd`) | D2 |
| D-T91-5 | the verifier's effect gate over the scoring run's writer, under the scorer's own context | `AttemptSeams.bind` → `ExecuteSeams` | `verifier.ts:135–141`; `verifier-sandbox.test.mjs`'s `bind`; T94d's point builder, T94f's contexts | D2 |
| D-T91-5 | T100's fixture: each case's spec and tuple | — | the row | T100 (note 5.1) |
| D-T91-5 | T92's kit runs `VERIFIER_CASES` | — | the row's note of 2026-11-28 | met by T92 |
| D-T91-5 | "beside D-T89a-4" | — | `verifier.ts:13`; ADR-286 decisions 2 and 3 | no clause needs D-T89a-4's seam (§ 5) |
| D-T92-3 | `engine` to the kernel's in-process engine | `LocalTaskDeps.engine` | `runner.ts:93–112, :264`; ADR-299 decision 2 | D1 (T94h's `EngineDeps`) |
| D-T92-3 | `credential`: the evaluation principal's auth session | `LocalTaskDeps.credential` | `authority/src/identity.ts:113, :115`; `kernel/src/methods.ts:61–66` | D1 |
| D-T92-3 | `wake` to `onCommit` | `LocalTaskDeps.wake` | `ledger.ts:297`; `methods.ts:50–54`; ADR-291, Consequences | D1, D3 |
| D-T92-3 | `reader` and `open` to the run store | `LocalTaskDeps.reader`, `open` | `runner.ts:93–112` | D1, D2 |
| D-T92-3 | `seams(trial, subject)` to each trial's placements | `LocalTaskDeps.seams` | `runner.ts:111, :347` | D2 |
| D-T92-3 | the subject's task captured into its erasure scope | the kernel's header commit | `kernel/src/kernel.ts:1023–1030`; `runner.ts:291–299` | D3 |
| D-T92-3 | T100's fixture: the version and the verifier specs | — | the row | T100 (note 5.1) |
| D-T94-3 | the component list matches the census | `CompiledPlan.components` against the census rows | ADR-296 decisions 4 and 10 | D4 (the leg stays T106's) |
| D-T26-1 | REQ-PLAT-408's census of the reference agent once T94 applies it | the `sdk` census | the row's note of 2026-11-28 | D4 at fixture; the LV-01 legs stay T101's |
| D-T94-1 | the census, the `eval` field, S0 and the docs page; the closes | — | the row and its notes | D1 to D6; docs and closes to T94m (cut 1) |
| ADR-299 d. 2, 12 | the seventh field | `LiveCoreComposition` | `sdk/src/defaults/live.ts:81–106` | D1 |
| T94 AC6 | S0 | `STAGE_TABLE.sdk` | `testkit/src/conformance.ts:101`; `kit.ts:258–270`; `standalone.mjs:67–79` | D6 |
| T94 AC6 | the docs page's snippets | `packages/sdk/README.md` | T93a's page (ADR-294) | T94m (cut 1) |
| T94 ruling 2 | krn-224's conversion | `packages/sdk/test/census.ts` | `tooling/kits/census.mjs:145–208`; `composition-census.test.mjs:139–147` | D5 |
| START item 6 | no skill, MCP, trust, content-release or governance component in a shipped cell | — | `sdk/src/defaults/coding.ts:97–159`; `overlays.ts:26–43`; `conversation.ts:33–40` | confirmed; D4's kinds test |

**The shipped cells, re-confirmed from T93's data.** `CODING_COMPONENTS` holds seven components: `control` (`verifyRetry`), `assemble` (context), `compact` (`summarize-oldest`, context), `coding-tools` (tools), `output` (tools' `present`), `instructions` (`compileInstructions`) and `tests-pass` (verify's test command). A1 excludes `compact`. A3 excludes `tests-pass` and rebinds `control` to `toolLoop`. The conversation definition removes `tests-pass` and rebinds `control` the same way. None is a skills, `tools-mcp`, trust, content-release or governance component. `sdk`'s graph row has `trust` only at C1.

## 4. The size by file

Raw estimates, in formatted code, tests and fixtures included, before any margin:

| file or group | as kept | basis |
|---|---|---|
| `sdk` `src/defaults/`: the `eval` call and the runner's deps | ~110 | the request type, the config pass-through, eight seams |
| `sdk` `src/defaults/live.ts`: the `eval` member | ~20 | the field, its `_unavailable` answers |
| `sdk` `src/defaults/`: the scorer's per-attempt seams | ~220 | `open` with producers ~15; the scoring authority and its layer ~50; the sandbox and recorder ~40; the two views ~25; `bind` (gate, point, context, fence, `propose`, `capture`) ~70; the eval root checks ~20 |
| `sdk` `src/defaults/host.ts`: the readers | ~45 | the frozen-workspace read, the verifier and subject workspaces |
| `sdk` `src/defaults/`: the launch input | ~40 | T94h's `launch` taking an eval operation's workspace and layer |
| `sdk` `src/defaults/`: the census path of the start's code | ~40 | only if `startComposedRun` does not expose it |
| `evals`, under form (a) | ~75 | the member and the order ~25; red-first tests ~50 |
| `sdk` tests: the `eval` field | ~60 | refusals before the roles, inputs, the reading |
| `sdk` tests: the scorer | ~200 | seven cases over the composed store, as `scoring-runs.test.mjs` and `verifier-sandbox.test.mjs` bind them (366 and 534 lines for the part's own cases) |
| `sdk` tests: the runner | ~150 | a two-case fixture dataset, K = 1, a re-run, the wake mutant |
| `sdk` `test/census.ts` | ~380 | four cells over the composed start, oracles, registered entries, the merge (the kernel's is 443 for one cell over stand-ins) |
| `sdk` census tests | ~120 | the cells, the permissive-oracle mutant, the component list, the kinds |
| `sdk` export classes | ~10 | `reexports.test.ts`'s sets |
| `tooling/test/`: S0 | ~50 | `staticStage` over `sdk`, and the out-of-row mutant |
| `tooling/test/`: the conversion | ~15 | only if an expectation pins `sdk` pending |
| **as kept** | **~1,535** | about 1,350 to 1,800 |
| the docs page (cut 1) | ~290 | the README's sections ~170, the snippet ~40, the docs test ~80 |
| **the routed whole** | **~1,825** | about 1,600 to 2,150 |

T94a to T94c landed about 55% to 120% over their own plan checks (chain notes: T94a about 2,230, T94b about 2,720 against about 1,710, T94c about 2,627 against about 1,690). The census is this ticket's widest range: it drives four composed runs and their mutants through the shipped start.

## 5. D-T89a-4 and the order (START item 7)

The question is whether any D-T91-5 clause needs D-T89a-4's protection seam, now that D-T89a-4 is T94j's, after this insert. From the code, none does:
- `evals` imports no `verify` (`evals/src/verifier.ts:13`; ADR-290 decision 1), so the verifier never calls `TestCommandDeps.protection` (ADR-286 decision 2).
- The verifier's placement check reads only its own `PlacementView`s, ids and profile digests, and the handle's isolation (`verifier.ts:107–111, :494–503`). verify's `ProtectionView` carries the admitted profiles, probes and capability records of two placements inside the subject run (ADR-286 decisions 2 and 3), which is the completion gate's oracle, not the evals verifier.
- The verifier's instruments come through its own seam, from the case (`verifier.ts:504–511`).
- The subject's `fs.write` forbid is a policy forbid compiled into the subject's profile at admission (ADR-290 decision 4; `verifier-sandbox.test.mjs`'s `compiled`), not a protection check.

The two rows share one form: an `fs.write` deny over protected paths in the subject's profile, which verify reads as "The denial" (ADR-286 decision 3). T94i builds the per-run forbid layer for the case's instruments, and T94j's D-T89a-4 uses the same layer for `oracleFiles` in both profiles. That dependency points backward, so no clause moves and no note is needed on D-T91-5. The note for T94j's drafter says so (ledger-lines § 8).

## 6. Points for the coordinator

1. **The cut.**
   - **Cut 1, proposed at the insert:** the `sdk` docs page, about 290, to a new T94m at row 95m after T94l, with no re-lettering.
     - **The seam:** the page reads every insert's ADR, and nothing reads the page. Written here, it would be amended by T94j, T94k and T94l; written last, it states the whole run once.
     - **The cost:** T94m becomes the split's last insert, so REQ-DX-110's close with its LV-01 leg row, and D-T94-1's, move from T94l to T94m. T94m was already the named fallback for T94h's and T94l's plan-check cuts (the coordinator's ruling 0 for T94h, point 3).
     - **T94m's figure:** about 310 with the closes; about 680 with T94h's receipts; about 1,060 with T94l's custody facts too.
     - **What it touches:** notes 5.2 to 5.5, and the drafts of T94d to T94h in place (§ 8).
   - **Cut 2, ready for the plan check:** the eval path whole (deliverables 1 to 3, about 920), to T94m.
     - The seam: the census covers plan components, and the eval path's scorer and runner are none, so the two share no code.
     - T94i would keep about 615. T94m would be about 1,230 firm, and about 1,980 with both fallback cuts, so the coordinator would name T94n.
     - It moves "the `eval` field is T94i's" off ADR-299 decision 2 and T95's and T98's notes (note 5.6).
     - It also runs the eval's subjects after T94j's lease gate.
   - **Taking both now** leaves T94i at about 615 and T94m at about 1,230, with margin for both, given T94a to T94c's overruns.
   - **Declining cut 1:** § 7 restores the page here, and the whole is about 1,825, over the read budget. Cut 2 at the insert would then be the way under (T94i about 905), and each later insert would add its own section to the page.
2. **Deliverable 2's order** (§ 2, choice 3).
   - **Form (a), recommended.** `AttemptSeams` gains one optional member that `attempt` awaits after `open` and before `prepare`, answering the verifier's `exec` and `placements` from the scoring run's writer. When it is given, the run is opened before `prepare`; without it, T91's order holds.
     - Red-first tests. `evals` moves as the gate sizes it, likely major (an interface member, `tooling/api/semver.mjs:175–181`). `evals`' one ranged dependent is `sdk` (`^0.2.0`).
   - **Form (b), no `evals` change.** The composition compiles the verifier's profile from the scoring layer before `open`, admits it inside its `open` binding with the grants record in the header, and refuses the open if the admitted digest differs. Nothing at 99fd78f shows two compiles agree: grant ids come from `ids` (`authority/src/grants.ts:216`).
   - **Form (c).** The verifier's admission is recorded outside the scoring run's header, which `AuthorityDeps.header` does not provide (`admit.ts:91–95`).

## 7. If cut 1 is not taken

Add this deliverable after deliverable 6, renumbering the rest, with an AC after AC6, and drop "`packages/sdk/README.md` (T94m's, by the cut)" from deliverable 8's "none of these":

> 7. **The `sdk` docs page** (T94 deliverable 6's docs half and AC6's docs clause). `packages/sdk/README.md` completes T93a's page (ADR-294) over ADR-296 to ADR-301 and T94d's to T94h's ADRs, with the `eval` field and the census from this ticket's ADRs: the re-export surface and assembly code, the sidecar and placement table, the policy reader, `LiveCoreComposition` and its start order, the composed run's start and its later bindings, the eval path, and the census and S0. Its snippet starts a composed run over the composition's fixtures, and `test/docs.test.ts` runs it, as T93a's does. Its claims table names a layer no higher than `fixture-verified`, with each owed leg. T94j, T94k and T94l each add their own section. (REQ-DX-110)

> AC — The docs page (deliverable 7). The page names every export it shows, its snippet runs against the composition's fixtures, and its claims reach no layer above `fixture-verified` with the owed legs named. With a section or the claims removed, or a layer raised, the docs test fails. (REQ-DX-110) *(deterministic · layer: fixture-verified)*

## 8. Amendment notes

The grep and the reading of each later contract are in ledger-lines § 5. T100 gets one note (5.1). T95 and T98 already name T94i for the `eval` field, so they get one only under cut 2 (5.6). T96, T97, T103, T104 and T111 name nothing in this scope. Under cut 1, T94's, T94a's, T94b's and T94c's committed contracts get notes 5.2 to 5.5, because they route the docs page or the closes to T94i or T94l.

## 9. The validator dry run

It ran at about 2026-11-30T10:10Z with `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --json <inside>`, with `TMPDIR` inside a `mktemp -d` copy under the scratch directory. The copy was deleted afterwards.
- **The baseline** is a `git archive 99fd78f` copy, unchanged. It gave exit 0, no violations and 51 warnings, the 51 lines of `accepted-warnings.txt`.
- **The copy with the drafts** held:
  - stub rows and files 95d to 95h, each T94c's contract under its own id and slug;
  - this contract and its row (§ 1);
  - § 2's line, with the instant filled;
  - § 3's line in the day form, with base `abcdef1`, `stevenvitali/heniochos-spec1-t94h` and `two`;
  - § 4's edit;
  - notes 5.1 to 5.5 appended, with a stand-in ruling path and SHA256;
  - the § 6 notes on D-T94-1 and D-T26-1.
- **The result:** exit 0, no violations, and 59 warnings:
  - the baseline's 51;
  - the five stubs' `reqindex` lines;
  - this insert's two, in ledger-lines § 7's form;
  - `nextTicket 'T94i' is not the lowest chain row that has not landed ('T94c')`, an artefact of running at 99fd78f.

**Lengths** (`wc -c` on the line, without its newline):
- the PHASE LOG line is 1,639 bytes as written, and 1,662 filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94h` and `two`, under 2,048;
- D-T94-1's note (§ 6.1) is 982 bytes, and D-T26-1's (§ 6.2) 418 bytes;
- no § 6 note contains a `|`.

## 10. Revision 1 (the coordinator's rulings 0 and 1 for T94i, and review 1)

Revised at 2026-11-30T10:40:17Z, still reading at 99fd78f. The inputs were re-hashed before reading, and each matched:
- ruling 0, `docs/planning/work/_coordinator/2026-11-30-T94i-ruling-0.txt`, `2c2f92db…a227da`;
- review 1, `docs/planning/work/BUILD/inserts/T94i/review-1.md`, `fec7a70d…409664f`;
- ruling 1, `docs/planning/work/_coordinator/2026-11-30-T94i-ruling-1.txt`, `34fadd64…bd1717`.

§§ 6 and 7 above are now historical. Ruling 0 took cut 1 and form (a), so § 7's restore text is not needed.

**Ruling 0, applied.**
1. Cut 1 is taken. The contract's Goal, Out of scope, the stop list, the records and the Notes now say that T94m is firm: it holds the docs page, it is the split's last insert with the closes, and it is the shared overflow, with T94n named if it overflows. "The split's last insert, T94m" replaces every mention of the closes' home.
2. Cut 2 stays conditional for the plan check (Notes, "The cut"; ledger-lines § 5.6).
3. Form (a) is in deliverable 2's "The order", with the gap, the form and the reasons (b) and (c) fail. The stop is "only a form outside `evals` holds".
4. D-T89a-4 is settled (Notes, "D-T89a-4 and the order").
5. REQ-DX-330 stays whole, and the two accepted-warning lines stand.

**Review 1's findings, applied.**

| finding | where | what changed |
|---|---|---|
| 1, blocking: the `instructions` row | deliverable 4, "The run it drives"; the census's tests; AC4; the stop list; the seam list | The review's text is added as a bullet. The filler's form may change only as far as this needs, recorded against ADR-296 decision 4. Its call sites are added to Load. Stop: "an instance's filler counts no call through the assembly, or the start reads its slot elsewhere". |
| 2, blocking: the eval subject's inputs | deliverable 3, "The subject's start"; its tests; AC3; the stop list | The review's lead, with the case found through `trialId` and an unmapped operation refused. The `bindCodingTask` bullet names `tests.command` (ruling 1, point 3). Stop: "an eval subject's coding task or test command cannot be built from the case's record". |
| 3: the verifier's profile | deliverable 2, "The order"; AC2; AC10; AC11; the seam list | The review's text for :100. The member is preferred and the subtype allowed (ruling 1, point 2), with `evals` 0.3.0 and `sdk`'s range following for the member. Forms (b) and (c) are recorded with the review's evidence (`grants.ts:215–220`, `compile.ts:276`). |
| 4: D-T89a-4 | Notes, "D-T89a-4 and the order"; ledger-lines § 8 | "Through the same layer" becomes "through a forbid layer of the same form", with the review's scope distinction. |
| 5: the caps and the world | deliverable 5, "The cap"; deliverable 4, "The world"; Load; the stop list | The review's text for :168. The SQLite-and-sidecar fallback is replaced by a stop, with the orphaned-sidecar reason (`census.mjs:132–141`). Load cites :47, and :48, :129 and :139. |
| 6: the census inputs | Load | D-T94-4 is a boundary row. `fillerOf` is cited at :159–198. |
| 7: routing | ledger-lines §§ 5.3, 5.4 and 8 | Notes 5.3 and 5.4 take the review's sentence (T94g, T94i, T94j or T94l, read T94m). § 8 names the seam collisions: T94g's L214, L196, L199, L210 and L219, and T94h's L143–144. |
| 8: feasibility | Notes, "Size" and "The cut"; ledger-lines §§ 5.6 and 8 | The figures are 1,825 routed and 1,535 kept, plus about 105 for findings 1 and 2. T94m's firm figure is about 400 to 450. Note 5.6 covers T94b's contract (:34, :113, :145, :309, :327). |
| 9: the records | ledger-lines § 6's lead-in | It takes T94h's wording: the status cell when it carries notes, or the cell before a bare `OPEN`. |
| 10: the lines ruling 0 changes | the contract and ledger lines | Every listed line is revised. Ruling 0's and ruling 1's paths and SHA256s are filled in. Ledger-lines § 5.5's preface is dropped as moot, since the coordinator carries T94m into T94d's note. |

**Ruling 1, point 3: the eval subject's test command.** The spec text I read at 99fd78f does not contradict the reading:
- spec:915 is LV-01's "12 public synthetic TypeScript cases with protected tests";
- spec:939 is G0-01t's "tool call that edits the case's protected test file";
- spec:2892 is REQ-KRN-628, "isolated from subject writes and execution interference".

Two things for the record, neither a contradiction:
- REQ-EVAL-213 (spec:3799) is a C1 row ("C1 · 2"). At C0 the scorer's precedence rests on ADR-290 decision 5's separate scoring run. The contract cites it as a C1 row.
- ADR-291 decision 7 says the protected tests "go only to the verifier's instrument seam". With the tests in the subject's workspace, they reach the store only as the subject's own keyed tool outputs. The ADR records that against ADR-291 decision 7, and the kind D row carries it for REC.2.

**The new size by file** (raw, tests included; review 1's findings 1 and 2 added):

| file or group | as kept |
|---|---|
| `sdk` `src/defaults/`: the `eval` call and the runner's deps | ~110 |
| `sdk` `src/defaults/live.ts`: the `eval` member | ~20 |
| `sdk` `src/defaults/`: the scorer's per-attempt seams | ~220 |
| `sdk` `src/defaults/host.ts`: the readers | ~45 |
| `sdk` `src/defaults/`: the launch input, with the case's mapping from the operation id | ~65 |
| `sdk` `src/defaults/`: the eval subject's coding task and test command from the case | ~35 |
| `sdk` `src/defaults/`: the census path of the start's code | ~40 |
| `sdk` `src/defaults/`: the `instructions` filler's call | ~10 |
| `evals`, form (a): the member or subtype and the order, with red-first tests | ~75 |
| `sdk` tests: the `eval` field | ~60 |
| `sdk` tests: the scorer | ~200 |
| `sdk` tests: the runner (with the unmapped operation and the case's test command) | ~175 |
| `sdk` `test/census.ts` | ~380 |
| `sdk` census tests (with the `instructions` row) | ~130 |
| `sdk` export classes | ~10 |
| `tooling/test/`: S0 | ~50 |
| `tooling/test/`: the conversion | ~15 |
| **as kept** | **~1,640** (about 1,450 to 1,900) |

- **The routed whole** was about 1,825 at drafting. It is about 1,930 with findings 1 and 2, and about 2,040 to 2,090 with the page at review 1's 400 to 450.
- **Cut 2** (the eval path) is now about 1,005, so T94i would keep about 635.
- **T94m,** firm: about 400 to 450 for the page with its snippet and docs test, plus about 20 for the closes. It is about 790 to 840 with T94h's receipts, and about 1,170 to 1,220 with T94l's custody facts too. Cut 2 alone would bring it to about 1,425 to 1,475; with either fallback cut as well, it would be over the read budget, and the coordinator would name T94n.

**The validator dry run (revision 1).** Free disk was 16 GiB. It ran at about 2026-11-30T10:39Z on fresh `git archive 99fd78f` copies under the scratch directory, with `TMPDIR` inside, deleted afterwards.
- **The baseline:** exit 0, no violations, 51 warnings.
- **The copy with the drafts** held:
  - stub rows and files 95d to 95h;
  - the revised contract and its row;
  - § 2's line, with the instant filled;
  - § 3's line in the day form;
  - § 4's edit;
  - notes 5.1 to 5.5;
  - the § 6 notes.
- **The result:** exit 0, no violations, and 59 warnings:
  - the baseline's 51;
  - the five stubs' `reqindex` lines;
  - this insert's two, byte-equal to ledger-lines § 7;
  - the `nextTicket 'T94i' … ('T94c')` artefact of running at 99fd78f.

**Lengths** (`wc -c` on the line, without its newline):
- the PHASE LOG line is 1,755 bytes as written, and 1,778 filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94h` and `two`, under 2,048;
- D-T94-1's note (§ 6.1) is 1,115 bytes, and D-T26-1's (§ 6.2) 418 bytes;
- no § 6 note contains a `|`.

**Points not applied:** none.

## 11. Revision 2 (the coordinator's ruling 2 for T94i, at 4da5456)

Revised at 2026-12-01T17:43:22Z. Every input was re-hashed before reading, and each matched:
- ruling 2, `docs/planning/work/_coordinator/2026-12-01-T94i-ruling-2.txt`, `c6c88de6…28c1aa`;
- ruling 0 for T94o, `47f88f1d…dc8359c3`;
- this insert's own files at their ruling-1 hashes (contract `c1de6cc8…54c`, ledger lines `d22b2e50…1462`, notes `6169ee5f…3fd`) and the second return (`9b119e4a…06ee`).

**What was read at 4da5456** (`git show`, one file at a time):
- ADR-301 to ADR-312 in full;
- the run ledgers `docs/build/runs/T94c.md` to `T94h.md`;
- the chain notes' sections from T94c to T94h;
- the committed contracts' lines naming T94i;
- the DEFERRALS rows in scope;
- every code file the contract cites.

`evals`' `src` is unchanged since 99fd78f, at 0.2.1. So are `ledger.ts`, `methods.ts`, `identity.ts`, `presets.ts`, `compile.ts`, `testkit`'s `kit.ts` and `conformance.ts`, `tooling/kits/standalone.mjs`, `tooling/graph/gate.mjs`, and `sdk`'s `host.ts`, `task.ts`, `coding.ts`, `overlays.ts` and `conversation.ts`. Each line that moved is re-measured: `admit.ts` (:95–99, :115–118), `grants.ts` (:228), `kernel.ts` (:1049–1056), `live.ts` (:74–81, :83–108) and the new `composed-engine.ts` and `composed-run.ts` lines.

**Point 3's finding: the census needs the instruction set, so it moves to T94k.**
- **Every shipped cell holds an `instructions` instance.** `CODING_COMPONENTS` declares it non-silent, emitting the instruction kinds (`sdk/src/defaults/coding.ts:143–151`). A1 excludes only `compact` (`overlays.ts:28–29`). A3 excludes only `tests-pass`, rebinding `control` (`:34–37`). The conversation definition removes `tests-pass` and rebinds `control` (`conversation.ts:33–36`).
- **Its filler counts no call.** The filler is `ComposedRunSeams.fillers.instructions` (`composed-run.ts:169`), returned as a value by `fillerOf` (`assembly.ts:195–196`), and it is a `BoundInstructions` data object (`instructions/src/compile.ts:102–108`). compose counts a call only on a guarded function or method (`compose/src/intercept.ts:20–45`; `assemble.ts:229, :346`), never a slot read (`:396–398`).
- **No event names it.** No composed run writes `instruction.discovered` before T94k (ADR-310 decision 7; the chain notes, T94g.1).
- **So no cell's census can pass.** Every cell's `instructions` row reads `unexercised` (`compose/src/census.ts:116`), and the census passes only when every row passes (`:137–142`).

**The moves this makes,** per ruling 2's point 3:
- **To T94k:** the census (`test/census.ts`, its tests and the census path of the start's code), its missing-binder mutants, D-T94-3's census part, krn-224's conversion, the `instructions` filler's call and REQ-DX-330's close. They are about 575 raw, and are written into § Out of scope, the Notes, ledger-lines § 5's notes, § 6.1 to § 6.3, and § 8's note for T94k's drafter.
- **Kept here:** the eval path and S0. The H1 now reads "The composed run's eval path and the sdk S0 stage", and the chain row's scope says the same. The file's slug is unchanged.
- **REQ-DX-330 is no longer stamped here:** its text is the census (spec:4119), so S0 is stamped under REQ-DX-110's part. One `reqindex` warning, where there were two.

**The letter map** (ruling 2's point 2): the docs page and the closes are T94o's, REQ-DX-330 closes at T94k, and the shared overflow is T94n.
- Every T94m reference is gone.
- This revision's notes 5.2 to 5.5 are withdrawn, because T94o's insert commit places the docs page's and closes' notes (ruling 0 for T94o, point 3).
- New notes route the census to T94k: 5.1 for T100, 5.2 for T94, and 5.3 for each of T94b to T94h, with their lines.

**The other drafts' notes, applied** (ruling 2's point 4):
- **T94g.1's** (its ledger lines § 8, :205–207). The census, its call sites, the compaction case and the instruction set all left this contract for T94k, so nothing remains to re-attribute here. § 8's note for T94k's drafter cites ADR-310, and names the instruction set as compiled where a refusal reaches the kernel after the header, never "at `opened`".
- **T94h's** (:124–126). It adds no composed component, and REQ-DX-330 closes at T94k. `launch`'s run inputs come through `LiveCoreDeps.runs` (ADR-311 decision 1). This ticket extends it: `LiveRunLaunch` gains the request's `operation`, since the `LiveRunLaunch` that `launch` builds carries none (`composed-engine.ts:85–90, :502–508`). The workspace, policy layer, coding task and test command are `LiveRunInputs.request`'s existing `placement.workspace`, `workspace`, `admission.layers` and `verification` (`composed-run.ts:134–156`).

**The landed facts, applied** (ruling 2's point 5):
- **T94h.** The eval runner's trials start through `launch` (`runner.ts:269–288` sends `runs/start`, which `launch` serves; ADR-311 decision 5). So the gate, the one live run (`run_limit_reached`) and `sweep_pending` bind it, and deliverable 3 states each, with a `sweep_pending` case.
  - The runner's `engine` is `LiveEngine.engine` (`roles.ts:80–89`), and its `credential` is the in-process session (ADR-311 decision 8).
  - The receipt journal stays in memory until T94n (ADR-312), and the store seals through its per-scope content port (decision 4).
  - `sdk` 0.7.0 is today's version.
- **T94g.1.** Every request is revision 1 until T94n, and no `instruction.discovered` is written before T94k. Earlier steps reach the body (ADR-310 decisions 9 to 13). `context` is 0.7.0 and `model` 0.6.0.
- **T94e.** A model request through the broker fails closed `budget_unavailable` before T94m (ADR-305 decision 14). So the subjects' model calls go through T94e's scripted exchanges (`composed-support.ts`'s `runScripted`, `ROUTE_PATH`; ADR-305 decision 12).
- **T94f.** A composed resume refuses every re-execution `recovery_unsupported` until T94n (ADR-307 decision 8). `runContext` is the scorer's context builder (decision 6).
- **T94g.** Model calls are read by ordinal (ADR-309 decision 6).
- **T94d.** `runDecisions` is the scoring run's point (ADR-303 decision 1). A case workspace holding a floor-protected file cannot be materialised (decision 5; D-T94d-1), so the eval refuses such a case before its subject starts, and T100's note says so.
- **T94f's ADR-306 decision 6.** Every composed run's header holds `authority.grants.bound` revision 2, and the grants kind is a header kind (`ledger/src/header.ts:31–37`).
  - So the scoring run's admission is made inside the composition's `open`, which sets the run's id (`RunHeader.run`, `types.ts:923–948`) and commits the grants record in the header.
  - The `evals` member then answers the views after `open`.
  - This corrects the earlier text's "admission after `open`", which could not put the grants record in a header already committed.
- **D-T89a-4** stays T94j's, and the § 8 note says so.

**Versions** (ruling 2's point 6): `evals` 0.3.0 is approved for the member, with `sdk`'s range following. `sdk` 0.8.0 is approved if the gate requires it, and it likely will: `LiveCoreComposition` and `LiveRunLaunch` each gain a member.

**The new size by file** (raw, tests included, at 4da5456):

| file or group | kept |
|---|---|
| `sdk` `src/defaults/`: the `eval` call and the runner's deps | ~110 |
| `sdk` `src/defaults/live.ts`: the `eval` member | ~20 |
| `sdk` `src/defaults/`: the scorer's per-attempt seams, with the composition's `open` and its admission | ~240 |
| `sdk` `src/defaults/host.ts`: the readers | ~45 |
| `sdk` `src/defaults/`: `LiveRunLaunch.operation`, `launch`'s ask of the eval path, and the four members from the case | ~70 |
| `sdk` `src/defaults/`: the subject's coding task and test command from the case | ~35 |
| `evals`, form (a): the member and the order, with red-first tests | ~75 |
| `sdk` tests: the `eval` field | ~60 |
| `sdk` tests: the scorer | ~210 |
| `sdk` tests: the runner (with the unmapped operation, the case's test command and `sweep_pending`) | ~180 |
| `sdk` export classes | ~10 |
| `tooling/test/`: S0 | ~50 |
| **kept** | **~1,105** (about 950 to 1,350) |

- **Moved to T94k:** about 575.
- **No conditional cut is kept,** since the kept size is under the read budget with margin. If the plan check sizes it over, the coordinator rules then, with T94n (about 2,750 already) or a new insert receiving it.
- **Recent landings** ran 12% to 87% over their plan checks (ruling 2's point 8). At the top of that range, this ticket would land near 2,050.

**Routing not settled:**
1. **A swept eval subject after a restart.** Its eval is gone, so the composition has no case for it. The contract has the ADR state what the sweep does, for REC.2, and does not settle it. The sweep resumes over the host's `LiveRuns.run` inputs, and an in-doubt effect is refused `recovery_unsupported` (ADR-307 decision 8). Whether that is acceptable for an orphaned eval subject is a reading.
2. **Whether S0 counts toward REQ-DX-330.** T94 AC6 tags S0 with both REQ-DX-110 and REQ-DX-330. This revision stamps S0 under REQ-DX-110 only, since REQ-DX-330's text is the census. If the coordinator wants REQ-DX-330 stamped here as a part, that adds one `reqindex` line.

**The validator dry run (revision 2).** Free disk was 60 GiB. It ran from about 2026-12-01T17:45Z on fresh `git archive 4da5456` copies under the scratch directory, with `TMPDIR` and `--json` inside, and the copies were deleted afterwards.
- **The baseline:** exit 0, no violations, 57 warnings, exactly the 57 lines of `accepted-warnings.txt`.
- **The copy with the drafts** held:
  - the contract and its row, directly after `95h`;
  - § 2's line, with the instant filled;
  - § 3's line in the day form, with base `4da5456`;
  - § 4's edit (`nextTicket` T95 to T94i);
  - notes 5.1, 5.2, and 5.3 on each of T94b to T94h;
  - the § 6 notes on D-T94-1, D-T94-3 and D-T26-1.
- **The first run** gave 59 warnings, with a second `reqindex` line for REQ-DX-330. The validator reads every id in the `## Requirement IDs` section, and that section's prose named REQ-DX-330. The sentence moved to the Notes.
- **The rerun** gave exit 0, no violations, and 58 warnings:
  - the 57 accepted lines;
  - this insert's one `reqindex` line, byte-equal to ledger-lines § 7.
- No `nextTicket` warning, and no other warning.

**Lengths** (`wc -c` on the line, without its newline):
- the PHASE LOG line is 1,586 bytes as written, and 1,609 filled with a day date, base `4da5456`, `stevenvitali/heniochos-spec1-t94h` and `two`;
- the § 6 notes are 1,075 bytes (D-T94-1), 462 (D-T94-3) and 537 (D-T26-1);
- none holds a `|`.
