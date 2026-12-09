# T94o: the drafter's notes (both parts)

Drafted 2026-12-08 (first stamp 2026-12-08T06:54:30Z) under the drafter START `docs/planning/work/_coordinator/2026-12-08-T94o-drafter-start.txt` (SHA256 `f6f97c36a653383f010414cb5a2524c0bc1345a99e2b43efa46762fa48e7f058`, verified). Revised 2026-12-09 (first stamp 2026-12-09T07:37:57Z) under ruling 3 for T94o (`2026-12-09-T94o-ruling-3.txt`, SHA256 `7565e82dd70d66e62c4fb75b1ba5f80adf25887e19b75a9f62f15b565fcbb444`, verified), with ruling 2 for T94o (`2026-12-08-T94o-ruling-2.txt`, SHA256 `f16b22fa067279bfb2599f2ca214c3f71562849380cb4257846b43c832129023`). Every repository read for this revision is at 2e20d25460c323ad0e09afeda0ed6aa8ded0bd0d (T94n.9a's close), one file at a time, plus one archive for the validator. Every work file was re-hashed before reading and matched its pin: the five working files (review 1's applied snapshot), the coordinator's D-T49-4 note (`43ea8486…5bb4`), the chain notes (`7b8bb69a…cccb`), review 1 (`3245f51a…7f61`), T94n.8a's landing note (`1367259d…e121`) and ruling 1 for T94o (`ed090c4c…a7a1`).

## 1. What this draft holds, and the split

The unit priced past the read budget, so it is split by the coordinator's ruling 3 in the START (`§ 7`):

| part | files | holds | ADR | middle |
|---|---|---|---|---|
| T94o | `T94o/095o_T94o__trust-binding-notice-and-oracle-mapping.md`, `T94o/ledger-lines.md` | the code: the plan's trust binding, the budget notice, the eval path's oracle mapping with the eval world's seeded listing, D-T89a-4's real case, D-T49-4's egress clause, the model client's refused-body fix (D-T94n.9-1), `evals`' comment, and the D-T80-5, D-T67-3 and D-T94n.9-1 flips | ADR-365 | about 1,332 |
| T94o.1 | `T94o.1/095o_T94o.1__sdk-docs-page-and-closes.md`, `T94o.1/ledger-lines.md` | the `sdk` docs page, its snippet and docs test, and the closes, D-T49-4's flip among them | ADR-366 | about 1,606 |

The seam is the START's expected one, and I found no weaker one. The page describes every unit's ADR, T94o's included, and the closes need every item landed, so the page and the closes go last together. Moving the closes alone would leave the page part at about 1,606 and gain nothing. Moving the notice into T94o.1 would put T94o.1 at about 1,858.

## 2. The choices

1. **The trust binding resolves an identified plan at its fresh start only** (T94o deliverable 1).
   - **Why identified only:** ADR-301 decision 1 and the stop clause. An unidentified plan's components have no digest, so `checkPlacement` would refuse them `trust/not_admitted` (`compose/src/placement.ts:131–140`, :55–62).
   - **Why not on a resume:** REQ-KRN-217 (revalidation on resume) is `later-slice` at T22 in the index. No composed resume can hold an admitted in-process component, since `definitionComponents` builds only the parts' own kinds (`sdk/src/defaults/assembly.ts:217–233`). So a `resume: true` wiring would have no case that fails without it. A resume keeps the compiled resolution, the header having recorded the start's binding; the plan binder compares digests only (`compose/src/bind.ts:111–115`). Recorded as REC.2 reading 1.
   - **`firstParty`** is the host port's own digests: `implDigests` digests only `@heniochos/*` kinds (`host.ts:131`, :264–295), over the installed package's `dist/`, which is what `ResolveContext.firstParty` names (`compose/src/source.ts:102`). A shipped cell's components are all first-party, so its binding is `toPlan`'s exactly (`resolve.ts:571–578` keeps `resolution.binding` when nothing is listed).
   - **`admissions` by kind** come from `AdmissionReader.current(implDigest)` (`contracts/src/authority/seams.ts:134–137`) over `runTrust`'s reader (`run-trust.ts:51–100`), read before `resolvePlan`, which is synchronous.
   - **Observability.** At C0 the composed start never produces `binding.trust` (nothing third-party is assembled), so the cases are: the function called directly (AC1, T94k.1's R17 form); a `vi.mock` seam case proving the start binds the function's result (AC2), which no other case can show; and a no-`firstParty` mutant that refuses the shipped cell, showing the first-party reading is load-bearing.
   - **No `compose` change:** `resolvePlan`, `ResolveContext`, `PlanResolution` and `CompileOptions` are exported (`compose/src/index.ts:30`, :34, :41–42), and `ResolveContext extends CompileOptions` (`source.ts:98`), so `compileDefinition`'s options (`resolveEnvelope`, `production`, `credentialChecks`; `assembly.ts:116–120`) pass as they are. `DefinitionCompileOptions` (`assembly.ts:55–`) is in `sdk`'s API report, so the shared helper adds no member to it. `compose` is at 0.4.1, unmoved since T94k.1, so its anchors hold.
2. **The notice reads the lineage `inputOf` reads** (`run-context.ts:371–405`). `budget.limit.warned` is no transcript source (ADR-234), so the reader cannot take it from the `TranscriptView`; the lineage is the same one the request's input is folded from. No warning means `null`, so no request's bytes change on a run that never warns. The guard warns once per dimension a run (`budget/src/guard.ts:438–480`, :713; its header :19–20).
3. **The map hashes the bytes** (T94o deliverable 3).
   - `root` is the subject's workspace, `configOf`'s `cwd` (`eval-path.ts:275`), as T94n.8's protection view requires (ADR-359).
   - Each digest is `sha256:` over the UTF-8 bytes `manifestOf` hands the materialiser (:143–152), since `intact` compares the backend's listing, which hashes bytes (`sandbox/src/macos/backend.ts:175–176`, the link-free walk's digest :376; `testkit/src/fakes.ts:492`, :573–583).
   - The fixture schema bounds `tests.files` to 1 to 16 entries (`evals/src/dataset.ts:165–171`, `files(16)` at :200), inside `ORACLE_FILES_SCHEMA`'s 1 to 64 (`verify/src/protect.ts:52–73`, :60–61), so no new refusal.
   - The map is its own internal module, `src/defaults/eval-oracle.ts`, off `src/index.ts`, so `sdk`'s API report is unchanged and AC4's mutant can replace it by its dist path (review 1).
4. **D-T89a-4's real case is the mapping's** (§ 12, point 3).
5. **The page's public text** follows DOC.0's rules as ruling 1 states them. Three landed lines break them today: README:232 names a build-memory rule id, and README:236–241 name build tickets in the owed column, which `docs.test.ts:67` requires (`LEG_TICKETS`). T94o.1 rewrites those lines and inverts that check (T94o.1 deliverable 3). T93a's other text stays byte-unchanged.
6. **Versions.** From the versions at T94n.9a's close (`sdk` 0.17.2, `model` 0.8.0, `evals` 0.3.0):
   - **T94o, `sdk`:** `pnpm api` shows no drift but the `version` line of `api/package.api.json`, which moves with `package.json`'s; no export of `src/index.ts` changes, since the run-plan function, the notice's reader and the map are internal. `pnpm semver` sizes none. The contract takes a patch, 0.17.3, for the behaviour change, as T94n.9's and T94n.9a's no-API-change patches did (ruling 1 for T94o, point 4).
   - **T94o, `model`:** unmoved at 0.8.0. `pnpm semver` sizes none: the fix changes no export. A bump is not a version line alone here: `WIRE_VERSION` (`model/src/wire.ts:69–70`, "held equal to the package version by a test", `test/wire.test.ts:153–163`) would move with it, and so would `api/wire.api.json`'s `WIRE_VERSION` signature (:66–71, `const WIRE_VERSION = "0.8.0";`) and the wire backend's identity (`wire.ts:400`), which each call's `start` carries as `adapter` (`client.ts:580`). T94n.8a's own `model` fix left it unmoved (ADR-362; chain notes, T94n.8a), and D-T94n.9-1's done-when reads "likely unmoved". Ruling 3 for T94o, point 7, expected a patch (§ 12, point 1).
   - **T94o, `evals`:** unmoved at 0.3.0. The comment sits on `ABSENT`, an unexported constant, so `evals`' API report does not move and `pnpm semver` sizes none.
   - **T94o.1:** docs and tests only; `pnpm api` no drift, `pnpm semver` none, nothing moves.
   - No `contracts`, `compose`, `context`, `verify` or `budget` change is needed. Any is a stop.
7. **The eval world's listing: `backend`'s `files`, seeded** (ruling 3 for T94o, point 5; ruling 2's point 5(b)).
   - **How T94n.8 landed its fixture backend:** `backend` takes `files` (`composed-support.ts:208–209`); `handleOf` seeds each placement's fake from them (:257–267); the fake lists only its in-memory files, each digest `sha256:` over the bytes (`testkit/src/fakes.ts:573–583`, :492); and T94n.8's strong cases seed through it (`composed-strong.test.ts:132–135`).
   - **The form:** `eval-support.ts:146` gives `backend` the union of `CASES`' `tests.files` (:55–68). Each case's test file has its own path (`tests/a.test.ts`, `tests/b.test.ts`), so the union has no clash, and the check reads only the declared entries (`protect.ts:154–165`, :199–205).
   - **Why it changes no landed eval case:** the in-loop test command's script reads the host's disk (`eval-support.ts:134–138`); the verifier's default verdict ignores the staged files (`passed`, :112); and no `evalWorld` caller gives another verdict (`composed-mount.test.ts:269`, `composed-placements.test.ts:262`, `eval-path.test.ts:96`, :221, :259, :302, :338, :350).
   - **Rejected:** an opt-in disk listing in `composed-support.ts`, a second fixture listing beside T94n.8's, about 12 lines against about 4.
8. **The model client's refused body** (T94o deliverable 4b; ruling 3 for T94o, point 7).
   - **The hang, re-read at 2e20d254:** the refused body's branch (`client.ts:565–572`) awaits `it.return()` (:570). The backend's pending `next()` is the gated fetch at `await go` (:239), and `go` is released only at :584, after `start`. The composed run asks for `digest+artifact` (`composed-run.ts:2335`), and the run writer's content store can refuse (`ledger/src/content.ts:409`, :426, :433).
   - **The fix's order:** abort `ac` (:369; the gate holds its signal, :512), then `gate.release()`. The gated fetch checks the signal right after `await go` and throws its reason (:240–241), before the credential and the transport. A release with no abort would send the request; a release made synchronously just before the abort would not, since the gated fetch resumes only in a later microtask, so the abort, not the order, is the fix. The `finally` (:778–783) then finds the signal aborted and does not abort it again.
   - **Unchanged:** the other two waits on the iterator (:542–553, :554–562) follow a fetch that has already been refused or a part already yielded, so neither waits on the gate.
   - **The case** joins `client.test.ts` beside the body-store case (:315–333), which already drives `digest+artifact` through `support.ts`' `run`; a new file is not needed, so no list changes. Its bound is a timer the case races, so the landed await fails by name.
9. **`evals`' comment** (T94o deliverable 4c; ruling 3 for T94o, point 8). Its truth needs only reading:
   - macOS backend, after the read decision: `openFile`'s `ENOENT` is `not_found`; any other failure, or a non-regular entry (`ENOTREG`), is `entry_unreachable` (`sandbox/src/macos/backend.ts:830–837`, `openFile` :194–215, whose open is link-free through `openFree`);
   - testkit's workspace: an absent file is `not_found` (`testkit/src/fakes.ts:545–553`);
   - `ABSENT` (`evals/src/verifier.ts:415`) keeps both, used at :520, where any other code is `verifier_infrastructure`.
10. **D-T89a-4's real case, re-anchored** (T94o deliverable 4). The real cases' file is `tooling/test/sdk-composed-containment.test.mjs`, where T94n.8's strong cases landed (:763–938). No real case there materialises a workspace manifest, so the case takes `strongCase`'s form (:789–806): `setup` writes the case's files host-side, and `real` passes the mapped `oracleFiles` (:238). The map is imported from the built `sdk` by path, as the file imports `sandbox/dist/macos/index.js` (:78).

## 3. Settled from the code (at 2e20d254)

1. `resolvePlan` lists in-process admission ids in `binding.trust`, sorted, with `domains: []`, and keeps the binding unchanged when none is listed (`resolve.ts:534–580`, :571–578).
2. `checkPlacement` returns no issue and no admission for a first-party digest or an `application` origin (`placement.ts:131–134`); otherwise it needs an active admission with the component's installed digest, the run's scope, and for `in-process` the `tcb` statement (:55–94).
3. `compileDefinition` keeps `source` and the `toPlan` resolution on `CompiledPlan` (`assembly.ts:102–148`); the start takes `compiled.value.resolution` and binds it with `definitionDigest` (`composed-run.ts:1224–1231`) after `runTrust` (:821–831).
4. `plan-binding@1` already has the optional `trust` member (`contracts/src/generated/types.ts:6850–6869`), so no schema changes.
5. `budgetNotice` keys its line `budget-<dimension>-<event.seq>` (`context/src/budgets.ts:133`) and renders the consumed and remaining figures (:123–138).
6. The plane's notices are the plan's alone (`run-context.ts:230`).
7. `composed-spend.test.ts:146–167` warns after the fourth of five allowed model calls' consumption, with no request after it, so it is unchanged by the notice.
8. `configOf` builds no `oracleFiles` and no `custody` (`eval-path.ts:263–292`); `subjectInputs` roots the subject's workspace and placement at `root` (:295–316).
9. The census's cells are identified with the census digest (`test/census.ts:55–66`), and its world's host gives every kind that digest (`census-world.ts:208–212`), so every census component is first-party under the trust resolution; its oracles read kinds and a settled call, never a request body (`census.ts:101–124`); its 42 `REGISTERED` entries (:133–182) are each "a production call site reachable from `src/index.ts`" (ADR-323 decision 7; REQ-SCOPE-301), and ADR-323's Revisit trigger names a later insert's new registered entry.
10. `docs.test.ts` requires the claims to name `T101`, `T102` and `T121` (:67, :164), and checks every claims row's layer (:148–171).
11. The composed run binds authority's egress check to `checkEnforceability` over `BROKER_ENFORCEMENT` (`run-admission.ts:181–184`; `egress/src/broker.ts:98–106`); a raw-TCP rule is `unenforceable_bound` (`egress/src/enforce.ts:71–72`), forwarded by authority per issue (`authority/src/enforce.ts:164–172`) and refused at admission through `fromIssues` (`admit.ts:687–697`, :289–298).
12. `plaintext_unavailable` appears nowhere under `packages/`; `drain` revokes every live disclosure, marks every slot and latches (`sdk/src/defaults/run-disclosure.ts:17–18`, :94); governance's content-bearing export stays refused `release_required` (`engine-governance.ts:8–9`); the run's plan document is kept in the `plans` erasure scope (`run-parts.ts:115`). These are the forms T94o.1's page states.

## 4. Reading notes, the re-anchor and the defects it found

- **Addenda 27 and 28** are not in the decisions file, which ends at addendum 26. They are separate files, pinned by DOC.0's final ledger lines: `2026-12-07-operator-addendum-27.txt` (`3e50adb7…89d3`) and `2026-12-07-operator-addendum-28.txt` (`3f2885bd…9e37`, addenda 28 and 29). I hashed each against those pins before reading, in the first pass. They name example repositories, which no file here names.
- **The re-anchor at 2e20d254** (from the first pass's 1a29f1b8):
  - `composed-run.ts`: `compileDefinition`'s call :659–664 → :685–689 (the host's digests :684); `runTrust` :783–793 → :821–831; the resolution and the plan binder :1147–1156 → :1224–1231; `identified` :2275 → :2365; the request body's capture is :2335;
  - `run-budget.ts`: `RUN_WARN_FRACTION` :63–64 → :65; `assembly.ts`: `DefinitionCompileOptions` :58 → :55;
  - `verify/src/protect.ts`: :24–73 → `ProtectedEntry` :25, `ORACLE_FILES_SCHEMA` :52–73; `oracle_unprotected` for an unlisted entry :199–202 → :199–201;
  - the listing's digest: `backend.ts:170–171`, :737 → `sha` :175–176 and the link-free walk's :376, `list` :894–913 (FIX.2 moved the listing onto a link-free walk);
  - `composed-support.ts`: :194–334 → `backend` :203–, `files` :208–209, the seeding :257–267;
  - landed assertions: `composed-run.test.ts:157–162` → :157–163; `composed-spend.test.ts:146–169` → :146–167; `composed-validation-budget.test.ts:14–52` → :37–53; `composed-lease.test.ts:110–` → :116–; `composed-mount.test.ts:269–271` → :268–275;
  - `sidecar.test.ts:92–97` → :94; `composed-egress.test.ts:70–83` → `over` :69–83 and `brokerWorld` :87–96; `authority/src/enforce.ts:163–172` → :164–172; `admit.ts:687–696` → :687–697;
  - `live-safety.test.ts`: T94n.9a's entries are :283–287 (the comment and four files), `TESTS` :182–288;
  - every stub tag `[T94n.6a]` to `[T94n.9a]` is dropped: each landed as its contract said, and the forms ruling 3 names were checked in the code (§ 3, items 11 and 12).
- **Defects the re-anchor found:**
  1. **`Depends on` lacked FIX.1 and FIX.2,** in both parts. T94n.9a's landed header lists them between T94n.8 and T94n.8a; both parts now do.
  2. **T94o's deliverable 4 gave its world as a workspace manifest the materialiser writes on the real backend.** No real case does that at 2e20d254, and the "file T94n.8 adds" is `sdk-composed-containment.test.mjs` itself. Re-anchored to `strongCase`'s host-side form (§ 2, item 10).
  3. **The `model` patch ruling 3 expected would move `WIRE_VERSION`** and its API report signature (§ 2, item 6). The contract keeps `model` at 0.8.0 (§ 12, point 1).
  4. **T94o's landed-assertion list missed eval-world cases** that the mapping makes strong: `eval-path.test.ts:220–246`, :248–299, :301–335, :337–357 and `composed-placements.test.ts:261–268`. Added.
  5. **T94o.1's section sources carried the stubs' ADR numbers** (T94n.8a 360, T94n.9 361, T94n.9a 362, T94o 363, T94o.1 364). At 2e20d254 FIX.1 is ADR-360 and FIX.2 ADR-361, so T94n.8a is ADR-362, T94n.9 ADR-363, T94n.9a ADR-364, T94o ADR-365 and T94o.1 ADR-366. Section 5 also lacked the handle's protections and T94n.8a's `direct` route, which FIX.1's, FIX.2's and T94n.8a's consumer lines give the page.
  6. **T94o's ledger lines' § 4.3** (a note on T94n.8's contract) is not needed: the landed contract names T94o for the mapping (`095n_T94n.8__…md:207`, :211, :246). Dropped.
  7. **The API report holds 34 namespaces** at 2e20d254, not the 33 of 1a29f1b8.
- **An observation, not a defect of these drafts:** ADR-360's consumer line names FIX.2 as "ADR-362" and T94n.8a as "ADR-361", the numbers before FIX.2's insert; the landed files are ADR-361 (FIX.2) and ADR-362 (T94n.8a). The page reads the landed titles.
- **The forms ruling 3 names, against these drafts:**
  - the START's rule against a test-only `modelPolicy` on a resume is withdrawn; no text here carried it, so nothing changes;
  - T94n.8a's `direct` route takes no lease gate (ADR-362 decision 3); nothing of T94o meets it, since the trust binding, the notice and the `model` fix are route-independent;
  - FIX.1's and FIX.2's handle forms meet only T94o's real case, through the oracle's listing (T94o deliverable 4);
  - the disclosure gate's terms are T94o.1's deliverable 1, stated as landed.
- **T94k.2's `guard.ts:663–668`** does not hold; the once-per-dimension set is :438–480, with its check at :713 (as at 1a29f1b8).

## 5. Every note and consumer line naming T94o's docs page or its code, and how each is carried out

| source | the note | carried out |
|---|---|---|
| T94k.1 `notes.md` § 13 | the trust binding (cut 5), its stops, its case | T94o deliverable 1, AC1 and AC2 |
| T94k.2 `notes.md` § 14 | the notice (cut 1), its case and mutant, D-T67-3's flip, REQ-KRN-511 bound | T94o deliverable 2, AC3, deliverable 7 |
| T94m round 3, § 8 | `packages/sdk/README.md` is T94o's | T94o.1 deliverable 1 |
| T94m.1 § 8.4 | Depends gains T94m.1 to T94m.3; the page describes ADR-329's five kinds, the recorder, the custody stream, the held-store refusal and the restore fact, with REQ-PLAT-530's LV-08 leg; ADR-334 too | both parts depend on them; T94o.1 § 6 sections 3 and 7, with the claims naming REQ-PLAT-530 on LV-08 as owed |
| T94n r2-coord | the relief's receiver is the coordinator's | § 8 (moot) |
| T94n.1 (ADR-336) | reconnection and rebind | T94o.1 section 4 |
| T94n.1a (ADR-337) | the exec turn push, a resumed run's push and binding, the transcript's withdrawal | sections 3 and 4 |
| T94n.1b (ADR-338) | custody loss failing closed | section 7 |
| T94n.2 (ADR-339) | F3, the write form, `runs/cancel`, the operations kept per run (D-T94h-3 reading 4) | section 4 |
| T94n.2a (ADR-340) | the restore, its checks, the answered set, the outcome form | section 4 |
| T94n.2b (ADR-342) | the first attempt's read, the reopen's three members, the sandbox made once | section 4 |
| T94n.3 (ADR-345) | the real-backend cases, the fence across two takeovers and its record, fingerprints, the validator's budget; no LV-02 or LV-03 cell claimed | section 5, with ADR-345 (ADR-343 and ADR-344 are kit ADRs); the claims name the legs as owed |
| T94n.4 (ADR-346, ADR-347) | the consult before `credentialPlan`, the request-bound authorization, the model-request record, the 2 s deadline; no LV-05 | section 5; REQ-OBS-319 on LV-05 owed |
| T94n.4a (ADR-348) | the mint from the unmatched default and its readings; no LV-04 | section 5 |
| T94n.4b (ADR-349), T94n.4c (ADR-351) | the request authorization and its check | section 5 |
| DOC.0 | the root README links the page by path (README.md:92); repoint if it moves | the page does not move (T94o.1 deliverable 1, last bullet) |
| T94n.5 (ADR-352), T94n.5a (ADR-353), T94n.5b (ADR-354) | the mount, `skill.script`, credentialed MCP egress | sections 3 and 5 |
| T94n.6 (ADR-355) | revision 2 and its readers, chunk reuse; D-T44-8 and D-T66-5 are T94n.6's | section 3; the accounting counts them as T94n.6's |
| T94n.6a (ADR-356) | the views, the strict warning, the usage lines, the byte scan; the D-T52-7, D-T53-3, D-T75-3 and D-T94g.1-1 flips | section 7; accounting |
| T94n.7 (ADR-357) | `run-created@2` and the receipt journal; D-T77-4 and D-T94h-1 closed | section 4; accounting |
| T94n.7a (ADR-358) | the intent revision, the answered ids, the nested call's own id; D-T68-5 and D-T94n.2a-1 closed | section 4; accounting |
| T94n.8 (ADR-359) | strong verification on the composed run; the mapping is T94o's (D-T89a-4) | T94o deliverables 3 and 4; T94o.1 section 6 |
| FIX.1 (ADR-360) | the page states strong verification's protections | T94o.1 section 6 (the case-insensitive volume) and section 5 |
| FIX.2 (ADR-361) | the page states the floor's git reading and the handle's protections | T94o.1 section 5 |
| T94n.8a (ADR-362) | the `direct` member, its conditions, the REQ-SEC-521 check, the held attempt and the refused response; its finding, the model client's hang | T94o.1 sections 4 and 5; the hang is T94o deliverable 4b (D-T94n.9-1) |
| T94n.9 (ADR-363) | the plaintext export, its gate, its callers of `revoke` and `erase`, governance's form; D-T94n.9-1 for T94o | T94o.1 section 7, in ruling 3's terms; T94o deliverable 4b |
| T94n.9a (ADR-364) | the resumed lease gate (its three paths, its refusal, brokered routes only), a held run's export over its own meter, `releases` on the secret-use check, the held-orchestrator case and `drain`'s revokes | T94o.1 sections 3, 4 and 7 |
| FIX.1's review 3, point 3 | `ABSENT`'s stale comment | T94o deliverable 4c |

Every claim from these notes and lines is described from its landed ADR, and T94o.1's AC3 has the worker check each against its ADR and tests.

## 6. The page's outline and claims-table plan (T94o.1)

**The outline** (headings are the worker's within this order):

| § | section | sources | about |
|---|---|---|---|
| — | the scope paragraph (README:3) | ADR-296, ADR-299 | 4 |
| — | T93a's sections (README:7–228) | ADR-294 | unchanged |
| 1 | What the package exports: the namespaces, read from `api/index.api.json` (34 at 2e20d254), and the named exports by group | ADR-296 | 46 |
| 2 | The composition: `createLiveCoreComposition` and its seven fields, the start order, the sidecar, the host port and readers, the policy files, `AUTHORITY_PLACEMENTS` (`placement.ts:66`) | ADR-297 to ADR-299, ADR-311, ADR-338 | 40 |
| 3 | A composed run: start and plan (with T94o's trust binding), admission and producers; the tools and model ports; revision 2 and the readers; spend, the warning and the notice; context and compaction; instructions; trust and MCP; skills, the mount and scripts; flow facts and secret use, with the engine's `releases`; the lease gate; turn and interrupt; custody facts; the registered parts (read from `REGISTERED`) | ADR-300 to ADR-305, ADR-309, ADR-310, ADR-319 to ADR-322, ADR-326, ADR-328 to ADR-331, ADR-352 to ADR-356, ADR-364, ADR-365 | 110 |
| 4 | Resume: takeover, hand-over, rebind, approvals, parked runs, proposed and approved calls, re-executions, the resumed lease gate, the held attempt across a takeover, the durable receipt, intent revision 2 | ADR-306 to ADR-308, ADR-335 to ADR-337, ADR-339 to ADR-342, ADR-357, ADR-358, ADR-362, ADR-364 | 40 |
| 5 | Containment, egress and credentials: the real backend's cells, the fence, fingerprints, the handle's protections, the broker's checks, the mint, the model request's authorization and check, the `direct` route, credentialed MCP egress | ADR-303, ADR-316 to ADR-318, ADR-345 to ADR-349, ADR-351, ADR-354, ADR-360 to ADR-362 | 43 |
| 6 | Verification on a composed run: strong verification and its protections on a case-insensitive volume, the eval path's mapping | ADR-359, ADR-360, ADR-365 | 20 |
| 7 | Records, data and export: views, usage, strict warning, scan; release and export; governance and erasure; held store, retention and restore ports; the disclosure gate in ruling 3's terms, a held run's export and the held-orchestrator case; decision 5's two later-phase items in plain words | ADR-324, ADR-325, ADR-329, ADR-334, ADR-356, ADR-363, ADR-364 | 38 |
| 8 | The eval path and the census | ADR-313 to ADR-315, ADR-323, ADR-327 | 20 |
| 9 | Starting a composed run: `test/run.snippet.ts`, shown as it is | ADR-366 | 62 |
| — | Claims and their evidence layers: the intro and owed column rewritten; new rows | — | 68 |

**The claims-table plan.**
- Columns as landed: claim | layer | evidence | the rest is owed to.
- One row per factual sentence, or per short run of sentences with one evidence. About 58 new rows: sections 1 and 2 about 8, section 3 about 18, section 4 about 9, section 5 about 10, sections 6 to 8 about 11, the snippet 1, the scope paragraph 1.
- **Layers:** `fixture-verified` for a sentence with a passing case (the real-backend cases too, as the landed claims do); `engineered` for a sentence an ADR records with no case. Nothing higher.
- **Evidence:** tracked test files (`test/…` under the package, `tooling/test/…` from the root), or the ADR's number and title in words for an `engineered` row. The docs test checks each path.
- **Owed legs, by REQ and LV id only:** REQ-DX-110 on LV-01; REQ-KRN-231 on LV-01; REQ-DX-303, -305 and -307 on LV-01 and REQ-POS-508 on LV-03 (the landed rows); REQ-POS-204 on LV-01, REQ-KRN-507 on LV-02, REQ-KRN-503 and REQ-POS-324 on LV-06 (revision 2); REQ-POS-209 and REQ-POS-1306 on LV-03; REQ-KRN-704, REQ-SEC-328 and REQ-DX-616 on LV-07; REQ-SEC-413 on LV-10; REQ-OBS-319 on LV-05; REQ-PLAT-530 on LV-08; REQ-DX-330 on LV-11; and FIX.1's and FIX.2's legs (REQ-SEC-100, REQ-SEC-104 and REQ-SEC-211 on LV-03, ADR-361's consumers). Each row with none says "nothing live".
- **The data rows** say what is refused at this phase and that the two LV-08 checks are later work, in plain words, naming no decision.
- **The disclosure gate's rows** state ruling 3's four facts as built, with no "refused until" and no refusal that is gone.

## 7. Size by file, at the three prices for each kind

Code at the earlier prices, 2.1 times and 2.8 times; the page's prose at the earlier prices, 1.7 times and 2.1 times (ruling 2).

**T94o** (all code):

| file | earlier | 2.1 | 2.8 |
|---|---|---|---|
| `sdk/src/defaults/run-plan.ts` (new) | 32 | 67 | 90 |
| `sdk/src/defaults/assembly.ts` (the shared options) | 5 | 11 | 14 |
| `sdk/src/defaults/composed-run.ts` (the start's wiring) | 8 | 17 | 22 |
| `sdk/src/defaults/run-context.ts` (the notice and its reader) | 25 | 53 | 70 |
| `sdk/src/defaults/eval-oracle.ts` (new) and `eval-path.ts` (the map, `configOf`) | 14 | 29 | 39 |
| `sdk/test/` the trust cases, AC1 and AC2 (new files) | 70 | 147 | 196 |
| `sdk/test/` the seam's mutant file | 25 | 53 | 70 |
| `sdk/test/` the notice case and its mutant file | 65 | 137 | 182 |
| `sdk/test/` the mapping case and its mutant | 46 | 97 | 129 |
| `sdk/test/eval-support.ts`, the seeded files | 4 | 8 | 11 |
| `tooling/test/` the real case and its mutant | 70 | 147 | 196 |
| `sdk/test/` the egress case and its mutant file (D-T49-4) | 45 | 95 | 126 |
| landed tests' comment lines | 8 | 17 | 22 |
| `sdk/package.json`, `live-safety.test.ts` | 7 | 15 | 20 |
| `sdk/test/census.ts`, the two entries | 3 | 6 | 8 |
| `model/src/client.ts`, the fix | 8 | 17 | 22 |
| `model/test/client.test.ts`, the case (its mutant run and recorded) | 40 | 84 | 112 |
| `evals/src/verifier.ts`, the comment | 1 | 2 | 3 |
| **total** | **476** | **1,000** | **1,332** |

The 2.1 column's rows round each; the total is the whole's, 476 × 2.1.

**T94o.1:**

| file | kind | earlier | lower rate | higher rate |
|---|---|---|---|---|
| `sdk/README.md` | prose | 461 | 784 (1.7) | 968 (2.1) |
| `sdk/test/run.snippet.ts` (new) | code | 55 | 116 (2.1) | 154 (2.8) |
| `sdk/test/docs.test.ts` | code | 170 | 357 (2.1) | 476 (2.8) |
| `live-safety.test.ts` | code | 3 | 6 (2.1) | 8 (2.8) |
| **total** | | **689** | **1,263** | **1,606** |

The README's 461 is the first pass's 450, plus about 3 lines for the disclosure gate's four facts, 3 for the handle's protections and the `direct` route, 1 list line (34 namespaces), and 4 claims rows.

**Against the first pass:** T94o was 435 earlier (1,218 at 2.8); the listing falls from 12 to 4, and the `model` fix (48) and the comment (1) are added, so 476 (1,332). T94o.1 was 678 (1,583); now 689 (1,606).

**Checkpoints:**
- **T94o:** the two bindings and the census's entries, about 233 earlier (652 at 2.8); stop past 1,750 × 652 / 1,332 ≈ 857. The planned cut (the real case, about 196 at 2.8, owner T100) is taken only if the whole passes about 1,750; at about 1,332 it is not needed, and the whole stays under the budget without it.
- **T94o.1:** the test-bound half without the snippet, code 138 (386 at 2.8) and prose 65 (137 at 2.1), about 523 at the middle; stop past 1,750 × 523 / 1,606 ≈ 570. The rest: the prose sections and claims rows (334, about 701 at 2.1), then the snippet (about 382 at the middle). The named move is the snippet, to T95 (§ 12, point 3).

## 8. The relief: moot

The notice's priced move into T94n.9 or T94n.9a (first pass: no move recommended; ruling 1 for T94o, point 2) is moot: both landed without it, and T94o carries both bindings at about 1,332, about 418 under the read budget.

## 9. The rows: the provisional accounting table (D-T94-1) and the rows in scope

**The rows in scope,** read in full at 2e20d254 with every dated note:

| row | state at 2e20d254 | its last note | here |
|---|---|---|---|
| D-T80-5 | OPEN | 2026-12-02 T94k.2 (ADR-322): stays OPEN for `binding.trust`, T94o's | T94o flips it (deliverable 7) |
| D-T67-3 | OPEN | 2026-12-02 T94k.2 (ADR-322): stays OPEN for its notice clause, T94o's | T94o flips it |
| D-T94n.9-1 | OPEN (kind F, owner T94o) | 2026-12-09 coordinator: opened at T94n.9's insert | T94o flips it (deliverable 4b) |
| D-T89a-4 | OPEN | 2026-12-08 T94n.8 (ADR-359): "the eval path's mapping … is T94o's, and its T100 half … stays T100's. Stays OPEN for both." | T94o notes it; OPEN for T100 |
| D-T49-4 | OPEN | 2026-11-30 T94c: the composition clause met; the composed case under the real probe moved to T94d, "Stays OPEN for T94d" | T94o notes its egress clause; the coordinator's note names each landing; T94o.1 flips it |
| D-T81-4 | OPEN, met not flipped | 2026-12-02 T94k.2: every clause met or succeeded | T94o.1 flips it |
| D-T82-4 | OPEN, met not flipped | 2026-12-08 coordinator (with its notes of 2026-12-02) | T94o.1 flips it |
| D-T79-6 | OPEN, met not flipped | 2026-12-02 T94l | T94o.1 flips it (ruling 1 for T94o, point 7) |
| D-T84-5 | OPEN, met not flipped | 2026-12-03 T94m.3: "the coordinator flips it on or after 2026-12-04" | T94o.1 flips it (the same ruling) |
| D-T94-2 | OPEN | none: REQ-KRN-231's and REQ-DX-110's T94 part on LV-01 | T94o.1 notes it, and opens REQ-DX-110's leg row |
| D-T94-1 | OPEN | 2026-12-09 T94n.9a (ADR-364); each insert's note, "the closes stay T94o's" | T94o notes it; T94o.1 flips it with the table |

**D-T49-4 against the coordinator's note** (`coord-d-t49-4-note.txt`, `43ea8486…5bb4`). Each clause it claims landed has landed at 2e20d254:
- the composed case under the macOS backend's real probe, at T94d (ADR-302 and ADR-303, BUILD_INDEX's T94d row names both): `tooling/test/sdk-composed-macos.test.mjs:122–140` admits the run, runs the model's command and the gate's test command in the real sandbox (`["shell", "ok"]`, `["verify.test-command", "ok"]`, the fence registry's groups) and reads the probe with every target `unreachable` and none `reachable` or `readable` (:138–139); :142–148 refuses a `none` probe at admission with no effect dispatched and nothing spawned; T94d wrote no note on the row;
- T61's half (the row's note of 2026-11-18) and T64a's kernel half (2026-11-19) are met as those notes record; T94c's composition clause (2026-11-30) likewise;
- the egress clause is T94o's deliverable 4a, met only at T94o's close.

So T94o.1's flip and its accounting agree with the note: the row is counted closed at T94o.1's close, with T94o's close note on the egress clause; until then it stays OPEN.

**The provisional accounting table** (one row per moved item; the worker re-reads every row at T94o.1's close and lists each difference):

| item (D-T94-1's routing) | landed at | row's state at 2e20d254 | the remainder's owner |
|---|---|---|---|
| D3, the sidecar entry and placement table (T94a) | T94a (ADR-297) | — (no row) | none |
| D4, the policy-file reader (T94a) | T94a (ADR-298) | — | none |
| D-T32-5, the custody report record (T94a) | T94e | DONE | none |
| D-T59-5, its hosting and bindings halves (T94a, T94c) | T94a, T94c, then T94j.1, T94n.3, T94n.8a, T94n.9, T94n.9a | OPEN (last note 2026-12-09, T94n.9a) | T97 (`BROKER_CASES`) |
| D2's assembly and the seven fields (T94b) | T94b (ADR-299) | — | none |
| D-T85-3, the production host port (T94b) | T94h (ADR-311) | DONE | none |
| D-T61-4, the macOS backend wiring (T94b) | T94n.3 (ADR-345) | DONE 2026-12-07 | none |
| SD-164's assembly half and the implementation digests (T94b) | T94b | — | none |
| D-T87a-6 (T94c) | T94d, T94f | DONE | none |
| D-T89-5 (T94c) | T94c, T94n.8a (ADR-362) | DONE 2026-12-09 | none |
| D-T89a-4 (T94c) | T94n.8 (ADR-359), T94o | OPEN | T100 (its half) |
| D-T90a-2 (T94c) | T94d, T94f | DONE | none |
| D-T49-4 (T94c) | T61, T64a, T94c (the composition clause), T94d (the composed case under the real probe; ADR-302, ADR-303), T94o (the egress clause) | OPEN; last note 2026-11-30 (T94c); the coordinator's note before T94o.1's insert names each landing | none: T94o.1 flips it (ruling 2 for T94o, point 5(a)) |
| D-T64a-1 (T94c) | T94n.3 | DONE 2026-12-07 | none |
| D-T68-5 (T94c) | T94d, T94n.7a (ADR-358) | DONE 2026-12-08 | none |
| D-T69-5 (T94c) | T94n.1 | DONE | none |
| D-T69-6 (T94c) | T94d | OPEN | REC.2 (two readings) and LV-10's INJ-10l (T105) |
| D-T90b-5 (T94c) | T94d | DONE | none |
| D-T36-6 (T94c) | T94e, T94f | OPEN | REC.2 (the joint-commit reading, D-T94e-1) |
| D-T77a-1 (T94c) | T94n.1 | DONE | none |
| D-T78-4 (T94d) | T94n.2b | DONE 2026-12-05 | none |
| D-T84-5's gate (T94d) and ports (T94f) | T94f, T94m.3 (ADR-334) | OPEN, met not flipped since 2026-12-03 | none: T94o.1 flips it (ruling 1 for T94o, point 7) |
| D-T55-6, D-T57-5, D-T58-5, D-T62-4, D-T65-5 (T94d) | T94j | DONE 2026-12-02 | none |
| D-T56-5 (T94d) | T94c, T94f | DONE | none |
| D-T63-3 (T94d) | T94n.3 | OPEN | REC.2 (the compensation routing) |
| D-T66-5 (T94e) | T94k.2, T94n.6 | DONE 2026-12-08 | none |
| D-T67-3 (T94e) | T94k.1, T94k.2, T94o | OPEN | none after T94o |
| D-T75-3 (T94e) | T94g.1, T94n.6a (ADR-356) | DONE 2026-12-08 | none |
| D-T76-3 (T94e) | T94, T94g.1 | OPEN | T95 (its compile) |
| D-T52-7, D-T53-3 (T94e) | T94n.6a (ADR-356) | DONE 2026-12-08 | none |
| D-T54-4 (T94e) | T94n.6a, met in part (ADR-356) | OPEN | REC.2 (D-T94n.6a-1's reading 1) |
| D-T80-5 (T94e) | T94k.1, T94k.2, T94o | OPEN | none after T94o |
| D-T81-4 (T94e) | T94k.2 | OPEN, met not flipped | none after T94o.1 |
| D-T81-5 (T94e) | T94n.5a | DONE 2026-12-08 | none |
| D-T82-4 (T94e) | T94k.1, T94k.2, T94n.5b | OPEN, met not flipped | none after T94o.1 |
| D-T77-4 (T94f) | T94n.3, T94n.7 (ADR-357) | DONE 2026-12-08 | none |
| D-T79-6 (T94f) | T94l | OPEN, met not flipped since 2026-12-02 | none: T94o.1 flips it (ruling 1 for T94o, point 7) |
| D-T79-7 (T94f) | T94l | DONE 2026-12-02 | none |
| D-T79-8 (T94f) | T94l, T94l.1, T94n.9 (ADR-363) | DONE 2026-12-09 | none |
| D-T70-8 (T94f) | T94l.1, T94n.1, T94n.9 (ADR-363) | DONE 2026-12-09 | none |
| D-T71-6, D-T83-3 (T94f) | T94l | DONE 2026-12-02 | none |
| D-T50-4 (T94f) | T94m.1 and the coordinator | DONE 2026-12-07 | none |
| D-T91-5, D-T92-3, the `eval` field (T94g) | T94i (ADR-313) | OPEN | T100 (each row's own half) |
| D6, the `sdk` S0 stage (T94g) | T94i (ADR-314) | — | none |
| D6, the docs page (T94g) | T94o.1 | — | none after T94o.1 |
| D5, the census, REQ-DX-330 (T94g) | T94k.3 (ADR-323, ADR-327) | D-T94-3 OPEN | T106 (LV-11) |
| REQ-DX-110's close (T94g) | T94o.1 | — | D-T94o.1-1 (LV-01: T101, T121) |
| the instance-bearing producers, REQ-RUN-216 (T94c) | T94c (ADR-300, ADR-301) | — | none |
| D-T46-7 (T94c) | T94c (ADR-301) | DONE 2026-11-30 | none |
| D-T48-3's start and takeover clauses (T94c, T94f) | T94c, T94n (ADR-335) | OPEN | REC.2 (D-T94n-2, as its note of 2026-12-03 leaves it) |
| D-T44-8 (T94d) | T94n.6 (ADR-355) | DONE 2026-12-08 | none |
| D-T94c-1, with D-T89-5's takeover clause | T94n.8a (ADR-362) | DONE 2026-12-09 | none |
| the cut rows D-T94-4, D-T94f-2, D-T94j-1, D-T94m.2-1 | T94c, T94n.3, T94n.2b, T94n.1a | DONE | none |
| D-T94g.1-1 (T94g.1's cuts) | T94n.6a (ADR-356) | DONE 2026-12-08 | none |
| D-T94h-1 (T94h's cuts) | T94n.3, T94n.7 (ADR-357) | DONE 2026-12-08 | none |
| D-T94h-2 (D-T85-3's `verify` clause) | — | OPEN | round 2's decomposition (C1) |
| D-T94n.9-1, the model client's hang (T94n.9's insert) | T94o (deliverable 4b) | OPEN | none after T94o |
| D-T94n-1 (T94n's readings) | reading (10) met at T94n.9a (ADR-364) | OPEN | REC.2 (readings 1 to 9) |
| the REC.2 rows D-T94k.2-1, D-T94n-2, D-T94n.1b-1, D-T94n.4c-1, D-T94n.5-1, D-T94n.6a-1, D-T94n.7-1, D-T94n.7a-1, D-T94n.8-1, D-T94n.8a-1, D-T94n.9-2, D-T94n.9a-1 and D-T94o-1 | successor rows | OPEN | REC.2 |

**Items the dated notes route by name, not row id** (the table names each with its row): strong verification (T94j.1's ruling 2 → T94o; landed T94n.8, ADR-359; its mapping T94o); `binding.trust` (T94k.1's ruling 5 → T94o; D-T80-5); the budget notice (T94k.2 → T94o; D-T67-3); the disclosure gate with the plaintext export (T94l.1 → T94o, read T94n.9; landed T94n.9, ADR-363); the held-orchestrator case (T94m → T94o, read T94n.9; landed T94n.9a, ADR-364); the rebind (T94l.1 → T94n.1, ADR-336).

**REQ-DX-110's parts by insert** (the PR's list at T94o.1's close; ADRs by their titles, re-read from `BUILD_INDEX.md` at the close): T94 (ADR-296), T94a (297, 298), T94b (299), T94c (300, 301), T94d (302, 303), T94e (304, 305), T94f (306 to 308), T94g (309), T94g.1 (310), T94h (311, 312), T94i (313 to 315), T94j (316, 317), T94j.1 (318), T94k (319), T94k.1 (320, 321), T94k.2 (322), T94k.3 (323, then 327), T94l (324, 325), T94l.1 (326), T94m (328), T94m.1 (329), T94m.2 (330 to 333), T94m.3 (334), T94n (335), T94n.1 (336), T94n.1a (337), T94n.1b (338), T94n.2 (339), T94n.2a (340, 341), T94n.2b (342), T94n.3 (345; the kit's 343 and 344), T94n.4 (346, 347), T94n.4a (348), T94n.4b (349), T94n.4c (351), T94n.5 (352), T94n.5a (353), T94n.5b (354), T94n.6 (355), T94n.6a (356), T94n.7 (357), T94n.7a (358), T94n.8 (359), T94n.8a (362), T94n.9 (363), T94n.9a (364), T94o (365), T94o.1 (366). DOC.0 (ADR-350), FIX.0 (no ADR), FIX.1 (ADR-360) and FIX.2 (ADR-361) are not T94's parts.

## 10. The PHASE LOG lines' byte counts (UTF-8, newline excluded)

- T94o's `inserted` line: 1,979 bytes with the placeholders as written; 2,003 filled (`<date>` 2026-12-09, `<base>` 7 characters, `<rounds>` 2, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-9a`), 45 under 2 KiB.
- T94o.1's `inserted` line: 1,763 bytes as written; 1,784 filled (`<chainTip>` `stevenvitali/heniochos-spec1-t94o`).

## 11. The census

- **Active** (ruling 4): the notice is on every run's context plane, and the trust resolution on every fresh start.
- **How it stays passing:** the census cells are identified with the census digest, and the census world's host gives every kind that digest (`census-world.ts:208–212`), so every component is first-party and each binds as before; no census run warns, so no notice renders; no census test command declares `oracleFiles` (`census-world.ts:591`), so the mapping does not reach it (ADR-359).
- **What re-runs:** the `sdk` suite's census cases on each Node line, the real-tree cases of `tooling/test/composition-census.test.mjs`, and LV-11's krn-224, with their times recorded against ADR-327's bounds.
- **A change, the coordinator's** (point 4, ruled in by ruling 1 for T94o, point 5): two `REGISTERED` entries in `packages/sdk/test/census.ts`, after `entry("lastSurface", "@heniochos/tools"),` (:181):

  ```ts
  // The plan's trust binding and the budget notice (ADR-365).
  entry("resolvePlan", "@heniochos/compose"),
  entry("budgetNotice", "@heniochos/context"),
  ```

  No change to `census-world.ts`. T94o.1 changes neither file.

## 12. Points for the coordinator

1. **`model`'s version.** Ruling 3, point 7, expected a patch. The contract keeps `model` at 0.8.0: `pnpm semver` sizes none, and a bump would move `WIRE_VERSION` (held equal to the package version by `model/test/wire.test.ts:153–163`), its signature in `api/wire.api.json` (:66–71) and the wire backend's identity that each call's `start` carries, as T94n.8a's fix left it unmoved. If the coordinator wants the patch, the contract needs `WIRE_VERSION` moved with it, `pnpm semver`'s sizing of that signature checked before the gate, and a stop on any landed assertion that reads the adapter's version.
2. **D-T89a-4's real case, re-anchored** to `strongCase`'s host-side setup in the file T94n.8's real cases landed in (§ 2, item 10), not a manifest the materialiser writes on the real backend, which no real case does. It stays the planned cut, owner T100, taken only past about 1,750; at about 1,332 it is not needed.
3. **T94o.1's checkpoint and named move.** The snippet moves to the end of T94o.1's order, so its named move, the second snippet to T95 (about 382 at the middle), is still open at the checkpoint (about 523, stop past about 570).
4. **T94o's PHASE LOG line** fills to 2,003 bytes, 45 under 2 KiB. Any text the review adds needs a cut elsewhere in it.
5. **D-T49-4's note agrees with the code** at 2e20d254: every clause it claims landed has landed (§ 9); only the egress clause waits on T94o.
6. **The root README's line for `sdk`** ("the default definitions, as data", README.md:92) will describe less than the page holds after T94o.1. It is DOC.0's text, outside both parts; DOC.3 or DOC.4 may take it.

## 13. The validator

Run once (2026-12-09T07:54:13Z, the report's `now`; placed at 2026-12-09T07:53:49Z), in the foreground, in tree mode, over a fresh `git archive` of 2e20d254 under the scratch directory, with TMPDIR, a `mktemp` shim first on PATH and `--json` into scratch. Placed after T94n.9a's `95n` row: T94o's and T94o.1's rows and contracts, both Plan extensions lines, T94o's CURRENT STATE and PHASE LOG line, both amendment notes of each part (T95's twice, T100's, T101's), and every insert-time DEFERRALS note of both parts. T94o.1's own CURRENT STATE and PHASE LOG line, which fall at T94o's close, were not placed.

- **Placed DEFERRALS notes:** T94o's on D-T80-5, D-T67-3, D-T89a-4, D-T94-1, D-T49-4 and D-T94n.9-1; the coordinator's D-T49-4 note; T94o.1's on D-T94-1, D-T94-2, D-T81-4, D-T82-4, D-T79-6 and D-T84-5. Placeholders filled: `<date>` as the stamp or its date, `<base>` 2e20d25, `<rounds>` 2, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-9a`.
- **Result:** exit 0, no violations, 109 warnings: the 107 lines of `BUILD/tools/accepted-warnings.txt`, each present, and the two new `reqindex` lines each part's § 6 appends (T94o's and T94o.1's, REQ-DX-110 kept at T94 in the index). No other warning. The archive copy and the scratch directory were deleted afterwards.
