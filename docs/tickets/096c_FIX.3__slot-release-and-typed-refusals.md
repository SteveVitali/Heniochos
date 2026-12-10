# FIX.3 — Slot release and typed refusals

- **Sequence:** 96c of 148 (fix 3) · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T95c, T95b, T95a.1, with the tickets that landed the code it changes: T94e, T94f, T94h, T94n.2, T94n.8, T94n.9
- **Run:** `implement-spec spec=docs/tickets/096c_FIX.3__slot-release-and-typed-refusals.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1150 changed lines excl. generated/fixtures (T95's budget, as T95b's and T95c's; ADRs and records not counted; read at up to 1.75 times its figure, about 2,012, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.3 is a fix at chain row 96c, directly after T95c and before T96. It is not one of T95's run-time inserts. Review 1 of T95b found a landed `sdk` defect outside T95b's scope, and review 2 widened it. The coordinator confirmed it at T95a.1's close and routed it here under the operator's delegation (ruling 1 for T95b, point 2; ruling 2 for T95b, points 2 and 3), in the form of FIX.0 to FIX.2. It owns one row, **D-T95a.1-2** (kind F): the composed engine's one live-run slot, and the run's broker, leak on a throw after the claim, and a request the build refuses is thrown rather than answered.

**Before this ticket in the chain.** T95c has landed (ADR-373), on T95b's close (ADR-372), on T95a.1's close (80bf339a, PR #174, ADR-371).
- **This contract's base.** It is drafted at T95b's insert (f0d85e18), whose code is 80bf339a's, with T95b's committed contract and T95c's draft as stubs (tagged `[T95b]` and `[T95c]`). Neither changes `sdk`, so every `sdk` file:line below is read at f0d85e18 and should stand at FIX.3's insert. The coordinator re-checks that at T95c's close.
- **The versions at the base:** `sdk` 0.17.3, `kernel` 0.13.0, `contracts` 0.35.8, `testkit` 0.10.0, `reference-agent` 0.3.0, whose peer range on `sdk` is `^0.17.0` (`packages/reference-agent/package.json:33`).
- **The row:** D-T95a.1-2 is OPEN, opened at T95b's insert.

**What happened** (read at f0d85e18; re-confirm at the tree the worker starts from; the census is in notes.md § 1):

- **Three paths claim the slot.** `claim` is called at three places only (`packages/sdk/src/defaults/composed-engine.ts`):
  - **the launch** (`launch`, :722–765, claim :731), behind `runs/start`;
  - **the resume** (`taking`, :610–635, claim :615), behind `resumed` (:605–608): the `runs/resume` and `runs/unpark` handlers' late handle (:868–878), F7's held answer (:781) and the start-up sweep (:698–710);
  - **the parked cancel** (`cancelled`, :637–647, claim :638), behind `runs/cancel` for a run no engine holds (:883–908).

  Each releases the slot only on an `err` (:744, :761; :621, :631) or after an answer (:645), and `keep` (:578–600) owns it from there. A throw between the claim and the `keep` leaves it claimed, so that engine refuses every later start and resume `run_limit_reached` (`composedHost`, :231–245).
- **The broker is connected before the build.** `startRun` connects the run's broker (`composed-run.ts:536`) and closes it only on `buildRun`'s `err` (:555–560). `resumedBuild` does the same (`composed-resume.ts:217`, :260–264, :307–311), and `cancelRun` closes it only after `built.cancel` returns (:121–123). A broker left open makes the next run's connect fail `config_invalid` ("a broker serves one run's listener", `packages/egress/src/broker.ts:835–837`; ADR-305 decision 13). So a slot released without its broker closed still blocks the next start.
- **A client's request is thrown, not answered.** Three constructions in `buildRun` throw the construction convention's `RefusedError`, after the broker connects and outside any catch:
  - `createTestCommand` at the early validator binding (:1165–1174), for a `verification.config` outside its schema (`packages/verify/src/test-command.ts:342–365`);
  - `definitionComponents` in the assembly (:1261–1266), for a plan with a validator and no `verification`: `fillerOf` calls `refuse` (`assembly.ts:207–211`, `task.ts:44–46`), `config_invalid` at `["fillers","validator"]`;
  - `bindCodingTask` (:1287–1290; `task.ts:97–`), for a conversation definition given `verification` (`["definition","verify","stopOn"]`), or a config that is not the definition's (`["config"]` and its members).

  The kernel's engine answers a handler's throw `outcome-unknown`, `handler_fault` (`packages/kernel/src/engine.ts:244–247`), though nothing was appended: a fresh start's first record is the kernel's header group, after `kernel.start` (`composed-run.ts:575`).
- **The resume's late handle stays held.** The resume handlers hold the late handle at once (`packages/kernel/src/runs.ts:258–261`). When its build throws, `lateHandle`'s exit rejects (:320–360), and the composed host's `hold` never drops it, since its `then` has no rejection branch (:221–228). So the run reads as held: a later `runs/cancel` of it takes the driven cancel (:886–888) and fails `handler_fault`, and the engine's `drain` rejects (:973–995). `lateHandle`'s derived `done` (:349), the host's `then`, and the engine's commit hint, which the kernel's `settle` calls while the handle is held (`wake` :535; `runs.ts:223–225`), leave rejections no one observes.
- **The parked cancel's lease.** After the takeover, the parked cancel's gate captures the reason, asks the recovery operation and appends the closing group (:1986–2005). `answered` releases the taken lease only for a `RefusedError` (:1964–1976), so any other throw there leaves the writer lease held and renewed while the process runs, with the slot and the broker.

**The fix, in one line:**
- **Typed refusals at the source** (form (a)): each of the three constructions answers its `RefusedError` as the build's `err`, with its code, reason and path. So the landed `err` paths close the broker and release the slot, and the Session answers `refused-before-mutation` with nothing appended.
- **A release on every path** (form (b)): from the claim to the `keep`, a throw releases the slot, closes any broker the path connected, releases the parked cancel's taken lease, and leaves no held handle, before it propagates.
- **The answer after a throw** stays the kernel's `outcome-unknown`, `handler_fault`. No check is relaxed, no fallback is added, and no `kernel`, `contracts` or `reference-agent` file changes.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/_coordinator/`, cited by path and SHA256):
  - **This insert's drafter START,** `2026-12-10-FIX.3-drafter-start.txt`, SHA256 `ff4d5dd50dc25301a4c305a216e49a480aa93401dc7f5398985cec2441d4fc17`: the scope, the census, the forms, the tests, the host-safety rules.
  - **Ruling 1 for T95b,** `2026-12-10-T95b-ruling-1.txt`, SHA256 `fce81a6d1b4b34ef2509196c37a3ad232c7183f5f52600cd67145273af8b16b9`: point 2, the defect, the route and the row.
  - **Ruling 2 for T95b,** `2026-12-10-T95b-ruling-2.txt`, SHA256 `d1d825be1c349aa6e580337979e6b61249759753ba33721413d30a93d620401e`, with its erratum `2026-12-10-T95b-ruling-2-erratum.txt`, SHA256 `dd982c3bc5f419b951d7cf768a97f86e8d36c8b7b0f7c720b72efbcd5ed8a049`: points 2 and 3, the row widened to the three claiming paths, all in `sdk`.
  - **Review 1 of T95b** (its finding 1), `docs/planning/work/BUILD/inserts/T95b/review-1.md`, SHA256 `a8969873189c133d605f26992b7aa49c6b5644172fcf75a9ccba9a80eb9309fa`, and **review 2 of T95b** (its finding 6), `docs/planning/work/BUILD/inserts/T95b/review-2.md`, SHA256 `93dca9144405e26ceafa979cf63a927cd4f1fa103c7ab26f543940c04adf1f4d`.
  - **The coordinator's later rulings and reviews,** with their paths and SHA256s, as the coordinator gives them at the insert.
- **The drafter's notes** (`docs/planning/reviews/<date>_insert-FIX.3/notes.md` once committed with the reviews): § 1, the census; § 2, the forms and their reasons; § 3, the tests and mutants; § 4, the consumers; § 5, the versions; § 6, the size.
- **The ADRs** (committed; cited, never amended):
  - ADR-311, the composed engine over the real store: decision 3 (the one live run, refused `run_limit_reached` before any record), decision 5 (`launch`), decision 12 (the resume handlers: a refusal becomes the late handle's exit `resume_refused`, appending nothing) and decision 13 (the sweep);
  - ADR-371, T95a.1's: decision 1 (`buildRun` refuses a request without verify's test command, `config_invalid` at `["fillers","validator"]`) and decision 9 (the slot is invisible, for REC.2);
  - ADR-297 decision 3 and ADR-305 decision 13, the sidecar's one broker and its `config_invalid` for a second;
  - ADR-307, the composed run's resume and takeover;
  - ADR-339 decision 7, the parked cancel: after the close, the takeover's lease is released and the build's broker abandoned and closed;
  - ADR-359, strong verification's effective config, which the early binding reads;
  - ADR-363, the resume's per-run order (`resumed`, `claim(resuming)`);
  - ADR-317 and ADR-323, read for the approval route and the census;
  - ADR-340 decision 11, a dependent's peer range moved for the depended-on package's minor (`sdk`'s on `kernel`, `^0.12.0` → `^0.13.0`) with the dependent's own version unmoved; a patch inside the range moves no range;
  - ADR-372 `[T95b]` and ADR-373 `[T95c]`, read for their statements of the throw (§ Notes, "The consumers").
- **The contracts** (committed): FIX.2's (its form), T95b's `[T95b]` (`docs/tickets/096b_T95b__session-diff-and-install-views.md`: :51, :85–87, :101–102, :117, :198–200), and T95c's `[T95c]`.
- **Spec rows** (`docs/2_canonical_spec.md` at the manifest's Identity pin): REQ-DX-126 (:4480), REQ-POS-316 (:3057) and REQ-PLAT-323 (:4687). Read only: REQ-DX-127 (:4481).
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, and `§ Plan extensions` (this insert's line).
- **The style guide:** `docs/contributing/style.md` (AC9).
- **Code** (read at f0d85e18; re-confirm each at the tree the worker starts from):
  - **`sdk`'s `src/defaults/composed-engine.ts`:**
    - `composedHost` :214–249: `hold` :221–228 (its `then` :227), `held`, `claim` :231–245;
    - `lateHandle` :320–360: `settled` :327–335, `exit` :336–338, `driven` :339–345, `done` :349;
    - the engine's `claim(resuming?)` :437–445;
    - `keep` :578–600 (its `then(done, done)` :596); `inputsOf` :602–603; `resumed` :605–608;
    - `taking` :610–635; `cancelled` :637–647; `buildOf` :649–688;
    - the sweeper :698–713, its `catch` :708;
    - `launch` :722–765;
    - `heldMediator` :772–793;
    - the resume handlers' binding :868–878, `hold` :876;
    - the `runs/cancel` handler :883–908;
    - `wake` :520–537, its exit hint :535;
    - `drain` :973–995.
  - **`sdk`'s `src/defaults/composed-run.ts`:**
    - `startComposedRun` :490–500, its doc comment :490–494;
    - `startRun` :518–604: `connectRunBroker` :536, `buildRun` :555, its `err` path :556–560, `kernel.start` :575;
    - `buildRun` :673–: the tariff seam :764; the effective config :815–822; the early binding :1158–1174; the assembly :1260–1266; the task :1287–1290; the parked cancel's `closed` :1872–1877, `finish` :1917–1923, `answered` :1964–1976, `cancelGate` :1986–2005, `cancelParked` :2007–2017; `instructionSet`'s typed catch :2195–2205; the built run's `cancel` :2398–2400.
  - **`sdk`'s `src/defaults/composed-resume.ts`:** `resumeRun` :63–104; `cancelRun` :111–125; `resumedBuild` :128–313 (`connectRunBroker` :217, `runAuthority` :240–264, `buildRun` :266–306 with `takenAccount` at :290, its `err` path :307–311); `composedSweeper` :320–352.
  - **`sdk`'s other files:** `src/defaults/task.ts` (`refuse` :44–46, `bindCodingTask` :97–); `src/defaults/assembly.ts` (`fillerOf`'s test-command case :207–213, `definitionComponents` :227–243); `src/defaults/live.ts:299–315` (the composition's `sandbox`, which answers a `RefusedError` typed and rethrows any other: this fix's precedent); `src/defaults/run-broker.ts` (`abandon` and `close`, :230–234); `src/index.ts:70–72`; `package.json` (0.17.3); `api/package.api.json:4`.
  - **Read for the census only:** `packages/kernel/src/engine.ts:191–282` (`mutate`), `methods.ts:226–271` (`start`), `runs.ts:194–273` (`settle`, the handlers); `packages/effects/src/resume.ts:579–602` (`acquire`) and :917–947 (`cancel`); `packages/authority/src/operations.ts:57–63` and :305–321 (the recovery operation's `authorize`); `packages/egress/src/broker.ts:830–837`.
  - **Tests:**
    - `sdk`'s `test/engine-support.ts`: `engineWorld` :74–172 (its `identity` option :80–81 and wrapper :99–103, its mutable `seams` and `request`, read by its `run` binding :115–131), `exitOf` :228, `recordsOf`, `runsOf`, `terminalOf`, `until` :196–215, `LATER`;
    - `sdk`'s `test/composed-support.ts`: `MODEL` and `CHECK` :66–67, `backend` :204, `composed` :411–500 (its `brokers` :402–403), `seamsFor` :507–515, `requestOf` :518–571, `depsOf` :648–720 (its watched broker :673–694);
    - `sdk`'s `test/engine-resume.test.ts`: `evicted` :34–46 and `resume` :79–80, whose form the new file repeats;
    - `sdk`'s `test/composed-engine.test.ts`: `codeOf` :30–33, the gate's refusal case :120–130, the one-live-run case :133–156;
    - `sdk`'s `test/composed-refused-fingerprints.test.ts:39–41`, a closed broker's `egress_unavailable`;
    - `sdk`'s `test/digests.test.ts:205–217` and `test/verification.test.ts:105–127`, the pure functions' throws, unchanged;
    - `sdk`'s `test/live-safety.test.ts`, its `TESTS` list :182–305 and `testReaches`;
    - `sdk`'s `test/no-network.ts`.
- **`DEFERRALS.md` rows** (in full, at the tree the worker starts from): D-T95a.1-2, with the coordinator's insert note.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, cited by section; frozen at T95a.1's close as `_coordinator/2026-12-10-chain-notes-at-80bf339a.md`, SHA256 `ac0f56d0f8c23f0642156c7487ddb1e6af8dbe0b11426649ef69c66f402b5207`): T94h, T94f, T94n.2, T94n.7, T94n.9, T95a.1, FIX.2 and "Records".

## In scope — deliverables

1. **Typed construction refusals in `buildRun`** (form (a); ADR-374 decision 1, refining ADR-371 decision 1 and ADR-311 decision 12). At each of the three constructions, the early test command binding (:1165–1174), `definitionComponents` in the assembly (:1264) and `bindCodingTask` (:1288–1290), a thrown `RefusedError` is answered as `buildRun`'s `err`, with the refusal as thrown: its code, reason and path. Any other throw propagates.
   - **What follows, with no other change:**
     - `startRun`'s landed `err` path abandons and closes the broker (:556–560), and `launch` releases the slot (:760–762). `runs/start` answers `refused-before-mutation`, `config_invalid` with the path, appending nothing.
     - On a resume, `resumedBuild`'s `err` path closes the broker (:307–311), and `taking` releases the slot (:630–633). The late handle's exit is `resume_refused` with the refusal (:336–338), which the handler answers before any takeover (`runs.ts:150–153`, `answerBefore`).
     - On the other claiming paths, through the same landed `err` paths, where each threw: a parked cancel's `runs/cancel` answers `refused-before-mutation` with the refusal, appending nothing (:897–901); F7's held answer answers `unavailable` with the refusal's code as its reason (:782–791; `kernel/src/approvals.ts:158–161`), as for any refused resume; and the start-up sweep's resume answers `{ kind: "refused", code }` (`composed-resume.ts:337–339`), which the sweeper keeps in its report only, appending nothing (`ledger/src/sweep.ts:185–188`), and the engine discards (`composed-engine.ts:705–710`): the run stays suspended and listed, for a later restart's sweep or a `runs/resume` with the input its build needs, its children wait (`sweep.ts:232–234`), and the sweep goes on to its later runs, where the throw ended it (`composed-engine.ts:708`).
     - `startComposedRun` and `resumeComposedRun` resolve that refusal as a value.
   - **Unchanged:** `refuse`, `fillerOf`, `definitionComponents`, `bindCodingTask` and `createTestCommand`, with their throws and their landed tests. Under compose's census (`options.census`) the assembly is the census's and is not built (:1260–1266), as landed.
2. **The slot released on every way out** (form (b); ADR-374 decision 2, refining ADR-311 decisions 3 and 5, ADR-339 decision 7 and ADR-363's order). In `launch`, `taking` and `cancelled`, from the claim to the `keep` (or, for the parked cancel, to its answer), a throw releases the slot before it propagates, by a `try`/`finally` or a catch that releases and rethrows. The release stays idempotent (`composedHost`'s `held` flag, :238–243). Once `keep` runs, the handle's exit owns the release (:596), as landed. The landed `err` releases stay or fold into the same form.
3. **The broker closed on a throw** (form (b); ADR-374 decision 3, refining ADR-305 decision 13 and ADR-339 decision 7). A throw after the broker connects abandons and closes it, as the landed `err` paths do, then propagates:
   - in `startRun`, a throw in `buildRun` (:555);
   - in `resumedBuild`, a throw after the connect (:217): in the run authority's construction (:240), `takenAccount` (:290) or `buildRun` (:266);
   - in `cancelRun`, the broker is abandoned and closed after `built.cancel` settles or throws (:121–123).

   A throw after `buildRun` returns (`kernel.start` or `resume`/`unpark`, `interrupts`, `closingWith`) is outside this catch. The census found none, and ADR-374 names it as left (§ Out of scope).
4. **The parked cancel's lease on a throw after its takeover** (ADR-374 decision 4, refining ADR-339 decision 7). In `cancelParked` (:2007–2017), a throw that `answered` rethrows with `taken` set releases the taken lease through `closed` (:1872–1877) before it propagates, as `answered`'s `RefusedError` branch already does (:1969–1975). `answered` itself, and the resumed drive's use of it, are unchanged.
5. **No held handle whose resume threw** (ADR-374 decision 5, refining ADR-311 decision 12). The composed host's `hold` (:221–228) drops a handle whose exit rejects, as it drops one whose exit resolves, `lateHandle`'s derived `done` (:349) carries a handler, and the engine's commit hint `wake` observes the exit's rejection too (`then(done, done)` at :535), which also drops its commit listener. The late handle's `exit` still rejects, so the kernel's `settle` still throws and the handler still answers `handler_fault` (`runs.ts:198–229`, `engine.ts:244–247`). The `kernel` is unchanged.
6. **The cases** (AC1 to AC6), in one new file, `packages/sdk/test/engine-claim-release.test.ts`, over `engineWorld` and `composed-support.ts`, with `./no-network.js` imported first. It builds no host port and reads no host, as `engine-resume.test.ts` does, so it takes no `TESTS` entry (`live-safety.test.ts:182–305`).
7. **The mutants** (AC7), run and not committed.
8. **Versions and the records** (§ Notes, "Versions" and "The records"):
   - `sdk` 0.17.3 → 0.17.4, a patch;
   - D-T95a.1-2's close note;
   - D-FIX.3-1 opened at the close (kind D, REC.2);
   - ADR-374.

## Out of scope

- **The answer after a throw.** The kernel answers any handler throw `outcome-unknown`, `handler_fault`, since it cannot know what the handler appended. FIX.3 does not map a throw to a refusal or to `unavailable` in `sdk`: that would be a fallback, and a throw after the parked cancel's takeover follows an appended `ledger.run.resumed` (ADR-374 decision 6).
- **The `kernel`, `contracts`, `effects`, `authority`, `egress` and `reference-agent` packages.** None changes. `run_limit_reached` stays `sdk`'s own code, and `config_invalid` stays the construction convention's.
- **The pure constructions' throws.** `refuse`, `fillerOf`, `definitionComponents`, `bindCodingTask` and `createTestCommand` throw by the construction convention (REQ-DX-126's "construction refusals"), and their landed tests assert it.
- **A throw after `buildRun` returns** (`kernel.start`, `kernel.resume`, `kernel.unpark`, `broker.interrupts`, `closingWith`; `composed-run.ts:575–600`, `composed-resume.ts:88–97`). These are synchronous constructions over built parts, and the census found no throw there. Deliverable 2 still releases the slot. A broker left by such a throw is ADR-374's to name, and D-FIX.3-1's reading (2).
- **The resumed drive's `answered`.** A non-refusal throw after a resume's takeover happens inside `kernel.resume`'s drive, after `keep`, so the handle's exit owns the slot and `closingWith` the broker. Whether that path releases its lease is the kernel exit's question, not read here; it is D-FIX.3-1's reading (3).
- **The sweep's stop at a rejected resume.** The engine swallows the sweep's rejection (:708), as landed, and the sweep's later runs wait for a restart. Deliverable 2 frees the slot, so the engine serves starts. Beside it, as landed: a drain begun while a resume's build runs holds its late handle and answers `completed: false` if that build throws (:981, :989); and the run scope's content port that a resume's or parked cancel's build may open (`rebindRunSet`, `composed-run.ts:1214`) is retired only at a kept run's exit (:592). And a parked cancel, F7's answer or a resume whose build the host's own inputs refuse answers that construction's code and path, so such a run is cancelled only once its host gives the build what it needs (the parked cancel is the resume's build, ADR-339 decision 7). These are D-FIX.3-1's reading (4).
- **The kernel's `settle`.** It observes a rejected exit through its first `race` (`runs.ts:206` and :226). FIX.3's cases inject the resume's throw after the broker connects, which comes after that race is set (§ Notes, "Hints").
- **The parked cancel's typed `append_refused`** after the takeover (`effects/src/resume.ts:943–948`). `cancelParked` releases the lease only on an `ok` answer (:2011–2013), and `finish` releases it only when `admitted` (:1917–1923). This is not a throw, and FIX.3 does not change it: D-FIX.3-1's reading (5).
- **The slot's visibility.** No Session read shows the slot (ADR-371 decision 9), and FIX.3 adds none.

## Acceptance criteria

- [ ] AC1 — A coding start without `verification` (deliverables 1 and 2), in `engine-claim-release.test.ts`. On an `engineWorld` whose `request` is `{ verification: undefined }`, `runs/start` with `{ tag: "coding" }` answers:
  - `class: "refused-before-mutation"`, code `config_invalid` and path `["fillers","validator"]`;
  - nothing appended: `runsOf` is unchanged, in `composed-engine.test.ts`' form (:120–130).

  Then, with `request` reset to `{}`, the same engine starts a coding run that ends `ledger.run.completed` with `verification: { required: true, status: "passed" }`.
  - **Through the public entry:** `startComposedRun` over `composed()` and `depsOf` (`composed-support.ts`), with `requestOf(…, CODING)`'s `verification` removed, resolves `{ ok: false }` with the same refusal. The run's watched broker is closed: `k.brokers[0].fingerprints([])` answers `egress_unavailable`, `composed-refused-fingerprints.test.ts:39–41`'s form. No event of the run is appended.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Other refused constructions (deliverables 1 and 2), in AC1's form:
  - **A conversation definition given `verification`.** On an `engineWorld` whose `definitions` add `conversation: referenceConversationDefinition({ model: MODEL })` and whose `request` carries the coding request's `verification` (`requestOf(…, CODING)`), `runs/start` with `{ tag: "conversation" }` answers `refused-before-mutation`, `config_invalid` at `["definition","verify","stopOn"]`, appending nothing.
  - **A config outside the test command's schema.** A coding start whose `verification.config` carries one field the schema refuses (the worker names it) answers `refused-before-mutation`, `config_invalid`, at the path `createTestCommand` gives, appending nothing.
  - **A resume without `verification`.** On AC4's form of run, with the world's `request` `{ verification: undefined }`, `runs/resume` with the run's head answers `refused-before-mutation`, `config_invalid` at `["fillers","validator"]` (the late handle's exit `resume_refused`, answered before any takeover), and the run's records are unchanged.
  - **After each:** the same engine starts a verified coding run to `ledger.run.completed`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A throw on the launch after the claim (deliverables 2 and 3). Each throw is made by the case, with no timing, and each leg's engine then starts a coding run to `ledger.run.completed`, so the slot is released and no broker is left open:
  - **Before the broker:** a throwing getter on the world's `request`, which its `run` binding reads (`engine-support.ts:115–131`), so `inputsOf` throws. `runs/start` answers `outcome-unknown`, `handler_fault`, as landed, and `runsOf` is unchanged.
  - **After the broker:** the world's `seams` set to `{ tariff: () => { throw … } }`, which `buildRun` calls after the connect (:764). The answer and `runsOf` are as in the first leg.
  - **Through the public entry:** `startComposedRun` with that throwing seam rejects with the thrown error, and `k.brokers[0].fingerprints([])` answers `egress_unavailable`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A throw on the resume after the claim (deliverables 2, 3 and 5). A run made in `engine-resume.test.ts`' `evicted` form (:34–46) is suspended and held by no engine. With the world's `seams` throwing at the tariff, `runs/resume` with the run's head answers `outcome-unknown`, `handler_fault`, and the run's records are unchanged. With the seams reset, the same engine:
  - starts a coding run to `ledger.run.completed`;
  - answers `runs/cancel` of the evicted run through the parked cancel's takeover: `success`, with `ledger.run.cancelled` on its stream. So the host does not hold the failed resume's handle;
  - drains (`e.k.c.drain(LATER)`) to `completed: true`.

  The file's run reports no unhandled rejection.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A throw on the parked cancel before its takeover (deliverables 2 and 3). On AC4's form of run, with the seams throwing at the tariff, `runs/cancel` answers `outcome-unknown`, `handler_fault`, and the run's records are unchanged. With the seams reset, the same engine starts a coding run to `ledger.run.completed`, and a second `runs/cancel` of the evicted run answers `success` with `ledger.run.cancelled`. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A throw on the parked cancel after its takeover (deliverables 2 to 4). On AC4's form of run, over an `engineWorld` whose `identity` option wraps `authorize` to throw, when the case arms it, for the recovery operation's own call. That call is `method: "runs.cancel"`, `action: "run.control"` (`authority/src/operations.ts:57–63`, :318–321), which the Session's authorization of `runs/cancel` does not make under that name; the worker confirms the names from the world's `asked`.
  - **Armed:** `runs/cancel` answers `outcome-unknown`, `handler_fault`, and the run's stream gains the takeover's `ledger.run.resumed` and no `ledger.run.cancelled`.
  - **Disarmed,** the same engine:
    - starts a coding run to `ledger.run.completed` (the slot and the broker);
    - answers a second `runs/cancel` of the run `success`, with `ledger.run.cancelled`, and that takeover's `ledger.run.resumed` reads `reason: "released"` (`ledger/src/ledger.ts:1583`), as `engine-held-answer.test.ts:998` reads a reason. The answer alone proves nothing: the store's lease expiry runs on the composition's stepped clock (`composed-support.ts:475`; `ledger/src/sqlite.ts:877`, `ledger.ts:977`), so after the coding run's commits an unreleased lease is taken over `lease_expired` (`ledger.ts:1577–1583`; `lease.ts:16`).

  If the recovery operation answers the identity's throw typed, the worker moves the injection to another deterministic seam after the takeover, names it in the PR, and keeps the leg's assertions.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The mutants, each failing its named cases, none committed; the PR names each mutant, its diff and its failing cases:
  - **The typed refusals:**
    - **M1a, the early binding's conversion removed:** AC2's schema leg, which then answers `handler_fault`;
    - **M1b, the assembly's conversion removed:** AC1, both legs (the engine's `handler_fault`, the public entry's rejection), and AC2's resume leg;
    - **M1c, the task's conversion removed:** AC2's conversation leg.
  - **The slot:**
    - **M2a, `launch`'s release on a throw removed:** AC3's two engine legs, whose next start is then refused `run_limit_reached`;
    - **M2b, `taking`'s:** AC4's start;
    - **M2c, `cancelled`'s:** AC5's and AC6's starts.
  - **The broker:**
    - **M3a, `startRun`'s close on a throw removed:** AC3's second leg, whose next start is then refused `config_invalid` by the open broker (`egress/src/broker.ts:835–837`), and its public-entry leg;
    - **M3b, `resumedBuild`'s:** AC4's and AC5's starts, refused the same way;
    - **M3c, `cancelRun`'s on a throw:** AC6's start.
  - **M4, the parked cancel's lease release on a throw removed:** AC6's second `runs/cancel`, refused `held` while the lease is unexpired, or taken over `lease_expired` once the stepped clock passes it, where the fix's takeover reads `released`.
  - **The held handle:**
    - **M5a, the host's `hold` without its rejection branch:** AC4's `runs/cancel`, which then answers `handler_fault` through the driven cancel, and its drain, which answers `completed: false` (the supervisor's answer to an engine drain that rejects, `deployment/src/supervisor.ts:483–488`);
    - **M5b, `lateHandle`'s `done` without its handler:** AC4's file, whose run then reports an unhandled rejection;
    - **M5c, `wake`'s exit hint without its rejection branch:** AC4's file, the same way.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — No landed assertion changes, and no key, secret or credential.
  - **Every landed assertion passes unchanged,** and the PR lists each file that reads the changed paths:
    - in `sdk`:
      - `test/digests.test.ts:205–217` and `test/verification.test.ts:105–127`, the pure throws;
      - `test/composed-engine.test.ts`' one-live-run case (:133–156);
      - `test/engine-resume.test.ts`, `test/engine-held-answer.test.ts` (the parked cancel, F7), `test/engine-disclosure.test.ts` and `test/engine-export.test.ts` (the resume's order);
      - `test/composed-refused-fingerprints.test.ts`;
      - every other `sdk` case;
    - `reference-agent`'s cases `[T95b]` `[T95c]`: `test/resume.test.ts`, the composed world's flows, T95b's onboarding and views, and T95c's packed and release cases;
    - the real kits: `tooling/test/sdk-composed-containment.test.mjs` (`resumeComposedRun` on real `sandbox-exec`) and `tooling/test/sdk-composed-macos.test.mjs` (`startComposedRun`). Each gives every run its `verification` and throws nowhere on these paths.

    If another must change, the worker stops and returns.
  - **The additive change:** none beyond the new file. `engine-support.ts` and `composed-support.ts` are unchanged; an additive option there, if the worker needs one, leaves every landed case unchanged and is named in the PR.
  - **Secrets:** fake credentials only, and no credential value anywhere.
  - **Host safety:**
    - no network: the new file imports `./no-network.js` first;
    - the landed fixture backend (`composed-support.ts`' `backend`), with no real `sandbox-exec`;
    - per-test temporary roots, as `engineWorld` makes them;
    - nothing reads the real home;
    - no wall-clock sleep: every wait is `until`'s or `terminalOf`'s.

  *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines, `pnpm test:tooling` with it;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 and krn-224 passing;
  - `pnpm api` drift and semver:
    - `sdk` 0.17.4, a patch: `index.api.json` unchanged, or, if the worker extends `startComposedRun`'s doc comment (:490–494) to name the throw, moved only by that doc hash; `package.api.json` moves only its version line;
    - every other package is unmoved. If the gate sizes anything else, the worker stops and returns;
    - `pnpm-lock.yaml` does not move;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - the composition census passes, with no entry added (§ Notes, "The census and the kits");
  - krn-221's member kits pass unchanged;
  - both sweeps;
  - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADR owned: one (ADR-374). It records:
  1. the three constructions' refusals answered as `buildRun`'s `err`, as thrown, with every other throw propagated; the pure functions unchanged; the precedent (`live.ts:299–315`; `instructionSet`, :2195–2205); and the forms not taken: an early check before the broker, which would restate the assembly's and the task's rules, and Result-returning constructions, which would change exports and their landed tests;
  2. the slot released on every way out of the three claiming paths before `keep`, the release idempotent, and `keep` its owner after;
  3. the broker closed on a throw after its connect, in `startRun`, `resumedBuild` and `cancelRun`;
  4. the parked cancel's taken lease released on a throw after the takeover;
  5. the host dropping a handle whose exit rejects, with `lateHandle`'s `done` and `wake`'s hint observing it and its `exit` still rejecting;
  6. the answer after a throw: `outcome-unknown`, `handler_fault`, kept, with the census's reason (the kernel cannot know what a handler appended, and the parked cancel's takeover appends);
  7. what it leaves, each with its reason (§ Out of scope), as D-FIX.3-1's readings.

  It cites, never amends, ADR-297, ADR-305, ADR-307, ADR-311, ADR-317, ADR-323, ADR-339, ADR-340, ADR-359, ADR-363, ADR-371, ADR-372 and ADR-373, and names its consumers (§ Notes). It says that no `@heniochos` package has been published, so the fix lands at these pre-release versions. *(agentic · layer: engineered)*
- [ ] AC11 — The records (deliverable 8). At the close:
  - **D-T95a.1-2** takes FIX.3's close note: flipped DONE under the date rule where AC1 to AC6 are met. If the row already holds the close's UTC date, the note says the row is met and stays OPEN for the coordinator's flip (§ Notes, "The records").
  - **Opened:** D-FIX.3-1 (kind D, REC.2), with ADR-374's readings.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These ids stay indexed to their owners in the manifest's generated index: REQ-DX-126 at T2, REQ-POS-316 at T77 and REQ-PLAT-323 at T85. This ticket stamps each as a part, naming what it holds:
- REQ-DX-126: a composed start's or resume's request that a construction refuses (no test command for a plan with a validator, a definition and config that do not match, a config outside its schema) is answered as a value of the operation's `Result`, never thrown past `startRun`, `resumeRun` or `cancelRun`. The constructions themselves still throw, as construction refusals (ADR-374 decision 1);
- REQ-POS-316: such a `runs/start`, `runs/resume`, `runs/unpark` or parked `runs/cancel` answers `refused-before-mutation` (F7's held answer `unavailable`), appending nothing, where it answered `outcome-unknown`; a throw keeps `outcome-unknown`, and nothing retries it (ADR-374 decisions 1 and 6);
- REQ-PLAT-323: the engine's bounded run limit (the admitted `activeRuns`, at most one composed run) is held only by a live run. A start, resume or parked cancel that refuses or throws before its handle is kept frees its slot and its broker, so the bound never narrows silently to none (ADR-374 decisions 2 to 5).

The owners' and the LV legs' rows stay theirs.

REQ-DX-126 REQ-POS-316 REQ-PLAT-323

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:**
  - `sdk` owns the composed engine, its slot and its build;
  - `kernel` owns the answer to a handler's throw, unchanged;
  - no new graph edge, no new export, and no export's signature moves.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **a request the build refuses is answered typed:** AC1 and AC2, with M1a to M1c;
  - **a throw never keeps the slot:** AC3 to AC6, with M2a to M2c;
  - **a throw never leaves a broker open:** AC3 to AC6, with M3a to M3c;
  - **a throw after the parked cancel's takeover releases its lease:** AC6, with M4;
  - **no failed resume stays held:** AC4, with M5a to M5c.
- **one ledger identity:** a refused start appends nothing; a resume or cancel refused before its takeover appends nothing; the parked cancel's takeover stays its own record;
- **secrets:** fake credentials only;
- **live-first acceptance:** no LV cell is claimed;
- **reserved strings:** `config_invalid`, `run_limit_reached`, `handler_fault`, `resume_refused`, `egress_unavailable` and the answer classes, exactly as landed;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md § 2 gives the evidence; the coordinator rules any other at the insert):
  1. **Where the refusal is typed.** At `buildRun`'s three constructions, after the broker connects: the landed `err` paths already close the broker and release the slot, and the build is the one place both the start and the resume pass. An early check before the connect would restate the assembly's and the task's rules, a second source that can drift, and would still need the build's conversion for the resume (notes.md § 2.1).
  2. **Only `RefusedError` is typed.** It is the construction convention's typed refusal, and `live.ts:299–315` and `instructionSet` already answer it so. Any other throw is a fault, propagated to the kernel's `handler_fault`, never mapped (notes.md § 2.2).
  3. **The release's form** is the worker's: a `try`/`finally` with a "kept" flag, or a catch that releases and rethrows. The `keep` stays outside it, so a kept run's slot is never released early.
  4. **The broker's catch ends at `buildRun`'s return.** Past it, the kernel's handle exists and `closingWith` closes the broker with the exit. A throw there has no case and is named (§ Out of scope).
  5. **The lease** is released in `cancelParked`, not in `answered`, so the resumed drive's use of `answered` is unchanged (§ Out of scope).
  6. **The held handle.** The kernel's handlers hold the late handle before it settles (`runs.ts:258–261`), so the host must forget one whose exit rejects. Mapping the rejection to an exit would invent a refusal, which form (b) forbids.
- **The consumers** (notes.md § 4). FIX.3 makes these landed statements outdated. Each is recorded without an edit of a landed record:
  - **T95b's contract** `[T95b]`: :51 (the Load's "Nothing on the start path catches it … the slot is never released"), :85 (deliverable 4's "throws … the slot stays claimed"), :86 ("or none, which throws as above and costs that engine its slot"), :102 ("Without one the start throws in `sdk` … never released"), :117 (AC4's mutant "or throws `outcome-unknown`") and :200 (Notes). After FIX.3 each such start or resume answers `refused-before-mutation`, `config_invalid`, and frees the slot. Recorded in D-T95a.1-2's close note and the T96 note below. :87 (`reference-agent`'s own `bindCodingTask` throw, answered as a value by the onboarding) and :101 and :198 (the slot is invisible while a run is held) stay true.
  - **ADR-372** `[T95b]`, where it records how the onboarding routes around the throw: cited by ADR-374, never amended.
  - **T95c's contract** `[T95c]` (`docs/tickets/096c_T95c__packaging-and-release-admission.md`): :106 (deliverable 2's "T95a.1's three facts hold": "no case sends the coding start without it that throws in `sdk` and holds the slot") and :223 (the hint "A coding run needs its test command": "A request without `verification` throws in `sdk` and leaves that engine's live-run slot claimed"). After FIX.3 such a start answers `refused-before-mutation`, `config_invalid`, and frees the slot. Recorded as T95b's are. The coordinator added this entry at the insert (ruling 1 for T95c, point 4).
  - **ADR-371 decision 1** becomes literal: `buildRun` refuses, as a value. **Decision 9** stays true for a held run, and ADR-374 adds that a start, resume or parked cancel that fails before its handle is kept frees its slot before it answers. D-FIX.3-1's reading (1) carries it to REC.2.
  - **T96's contract**, whose note of 2026-12-10 says such a start throws and keeps the slot, takes this insert's amendment note (ledger lines § 4.1).
  - **The chain notes'** T95a.1 facts on the throw are the coordinator's to update.
- **The census and the kits.**
  - **The composition census** (ADR-323) stays passing, with no entry added: no shipped component and no `RunEnv` seam is new, and its run (`startCensusRun`, `options.census`) does not build the assembly (:1260–1266).
  - **krn-221's member kits** run unchanged.
  - **The real kits:** `sdk-composed-containment.test.mjs` and `sdk-composed-macos.test.mjs` read `startComposedRun` and `resumeComposedRun` with `verification` on every run, so they pass unchanged.
  - **Landed assertions that read the changed paths:** AC8 lists them; each passes unchanged.
- **Versions** (notes.md § 5):
  - **`sdk` moves 0.17.3 → 0.17.4, a patch,** as the last three internal `sdk` fixes moved (chain notes, T94n.9, T94n.9a and T94o). `index.api.json` is unchanged unless the worker extends `startComposedRun`'s doc comment, and `package.api.json` moves its version line. The gate fails only a recorded bump smaller than the one it sizes, so 0.17.4 passes.
  - **`reference-agent`'s peer range** `^0.17.0` (`package.json:33`) holds 0.17.4, so by ADR-340 decision 11's rule it does not move. Its `workspace:*` dev edge (:37) and the lockfile do not move. No other package depends on `sdk`.
  - **If a T95c case pins `sdk`'s version** `[T95c]` (its target manifest's closure or a fixture bundle), the coordinator rules at the insert whether that pin moves with 0.17.4, as a named landed change, or `sdk` stays 0.17.3, which the gate sizes as none. The worker does not choose.
  - `kernel` 0.13.0, `contracts` 0.35.8, `testkit` 0.10.0 and every other package stay.
- **ADR owned:** ADR-374 (AC10). Its consumers are:
  - T96, whose headless client meets the typed refusal (§ 4.1 of the ledger lines);
  - T103, whose LV-02 resumes run over the composed engine (a resume's construction refusal is `resume_refused` typed, and a build's fault answers `handler_fault` and frees the engine);
  - T110, whose interactive client shows the refusal;
  - REC.2, for D-FIX.3-1's readings.
- **The records.**
  - **At the insert,** the coordinator's note on D-T95a.1-2 (ledger lines § 5.1). A note, no flip.
  - **At the close** (ledger lines § 5.3). A flip needs a dated note whose date is not already in the row (chain notes, "Records"). D-T95a.1-2 holds 2026-12-10 and the insert note's date:
    - **D-T95a.1-2** flips DONE where met: AC1 and AC2 show the typed refusals with nothing appended, and AC3 to AC6 show a throw on each claiming path releasing the slot and closing the broker, with the same engine then starting a run. ADR-374 names what it leaves. If the row already holds the close's UTC date, it stays OPEN for the coordinator's flip;
    - **D-FIX.3-1** (kind D, REC.2) opens with ADR-374's readings.
- **The ids this ticket binds but does not stamp:** REQ-DX-127 (T2's, a thrown error's shape), read only: every error that propagates is the one thrown. The PR names it.
- **The spec.** REQ-DX-126 asks that expected failures be values of the operation's outcome type, with throws only for construction refusals, broken preconditions and infrastructure faults. `startRun`, `resumeRun` and `cancelRun` have a `Result`, so a request's refusal is answered there (deliverable 1), and the constructions keep their throws. REQ-POS-316's classes are unchanged, and `refused-before-mutation` is the exact one for a request refused before any record. REQ-PLAT-323's bounded run limit is kept honest by deliverables 2 to 5. No spec change is needed.
- **Ruled:**
  - **By ruling 1 for T95b, point 2:** the defect, the route (a fix insert before T96, inserted at T95c's close) and the row.
  - **By ruling 2 for T95b, points 2 and 3:** the row widened to the three claiming paths and their throws, `bindCodingTask`'s included, all in `sdk`.
  - **By this insert's START:** the census, the forms, the tests, the versions, the host-safety rules and ADR-374.
  - **By the coordinator's rulings at the insert:** any change to the above, and the version point above.
- **Points left to the worker,** each recorded in the ADR:
  - the conversion helper's name and form, if any;
  - the release's form (design point 3);
  - the schema leg's malformed field (AC2);
  - the new file's fixture names, and AC6's seam if the identity's throw is answered typed.
- **Stop clauses** (each returns to the coordinator):
  - a landed assertion would change (AC8);
  - a refusal's code, reason or path would change, or a throw other than a `RefusedError` from the three constructions would be answered typed;
  - an answer would change other than those deliverable 1 names;
  - the `kernel`, `contracts` or `reference-agent` would need a change, or an `sdk` export's signature would move;
  - the gate sizes a version other than `sdk`'s patch;
  - AC4's file reports an unhandled rejection that none of deliverable 5's three sites explains (the kernel is unchanged; § Notes, "Hints");
  - any change outside `sdk`'s `src/defaults/composed-engine.ts`, `src/defaults/composed-run.ts`, `src/defaults/composed-resume.ts`, `package.json`, `api/` reports and `test/`.
- **Anchors to re-confirm at build time:**
  - the code and test lines in § Load, read at f0d85e18, against the tree the worker starts from (FIX.3's insert commit on T95c's close);
  - `sdk`'s version 0.17.3 and `reference-agent`'s `^0.17.0`;
  - the `TESTS` list's last entry (`live-safety.test.ts:304`, `"test/run.snippet.ts"` at f0d85e18);
  - spec :3057, :4480, :4481 and :4687.
- **Hints from earlier gates** (not requirements):
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e). Vitest fails a run on an unhandled rejection, which M5b relies on.
  - **The resume's injection.** Throw at the tariff seam (:764), after the broker's connect, which is a sidecar round trip. The kernel's `settle` has set its first `race` on the exit by then (`runs.ts:206–226`), so the rejection is observed. A throw before the connect (`buildOf`'s `inputsOf`) may reject the exit before that race, so AC4 does not use it.
  - **The one broker.** A start while a run's broker is open is refused `config_invalid` by the broker module (ADR-305 decision 13), which tells M3a to M3c from M2a to M2c (`run_limit_reached`).
  - **The slot after a kept run.** A run's handle frees the slot only at its exit (ADR-371 decision 9). The engine's `claim` awaits a held run's exit once its terminal is committed (:437–445), so a call through the engine after `terminalOf` needs no wait of its own. A start outside the engine, on the world's broker, waits through `engine-support.ts`' `exitOf` :228 (worker ruling 3 for T94n.9). Never sleep.
  - **Commands.** Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69). Run `pnpm api` before a part's suite when an export's report moves (chain notes, T94n.7). Give every validator run `--json` into scratch.
  - **ADRs.** BM-ADR-01 refuses any appended note on a landed ADR other than a "Superseded by" line (chain notes, T94n.4).
  - **Records.** A DEFERRALS flip needs a dated note whose date the row does not already carry (chain notes, "Records").
  - **Watched gates:** the composition census; krn-221.
- **Size.** Prices: a source change about 5 to 9 lines a site, an engine case about 20 to 30, as the T94 family's. The table also gives 2.2 and 2.8 times those. The 2.2-times price is the one the checkpoint and the stop use, against the read budget of about 2,012.

  | deliverable | earlier prices | at 2.2 times | at 2.8 times |
  |---|---|---|---|
  | 1, the typed refusals: the helper 8, the three sites 9, comments 4 | about 21 | about 46 | about 59 |
  | 2, the slot: `launch` 7, `taking` 7, `cancelled` 4, comments 5 | about 23 | about 51 | about 64 |
  | 3, the broker: `startRun` 7, `resumedBuild` 9, `cancelRun` 5, comments 7 | about 28 | about 62 | about 78 |
  | 4, the lease: `cancelParked` 6, comments 3 | about 9 | about 20 | about 25 |
  | 5, the held handle: `hold` 2, `done` 2, comments 3 | about 7 | about 15 | about 20 |
  | 6, the cases: header and helpers 34, AC1 28, AC2 22, AC3 34, AC4 30, AC5 20, AC6 30 | about 198 | about 436 | about 554 |
  | 8, `sdk`'s `package.json` | about 1 | about 2 | about 3 |
  | **FIX.3** | **about 287** | **about 632** | **about 803** |

  Reports and the lockfile are generated or unmoved, and the mutants are run, not committed.
  - **By file,** at the earlier prices, 2.2 times and 2.8 times:
    - `sdk`'s `src/defaults/composed-run.ts`: 40, 88 and 112 (deliverables 1, 3's `startRun` and 4);
    - `sdk`'s `src/defaults/composed-resume.ts`: 18, 40 and 50 (deliverable 3's `resumedBuild` and `cancelRun`);
    - `sdk`'s `src/defaults/composed-engine.ts`: 30, 66 and 84 (deliverables 2 and 5);
    - `sdk`'s `test/engine-claim-release.test.ts`: 198, 436 and 554;
    - `sdk`'s `package.json`: 1, 2 and 3.

    By file the rows sum to 287, 632 and 803.
  - **At the landed ratios.** Recent inserts landed at about 1.30 to 2.35 times their earlier prices (chain notes, FIX.1 and FIX.2). At 2.35 the whole is about 674, far under the read budget.
- **The worker's checkpoint.**
  - **What comes first:** the `src`, deliverables 1 to 5: `composed-run.ts`, `composed-resume.ts` and `composed-engine.ts`. That is about 88 at the earlier prices, about 194 at 2.2 times and about 246 at 2.8 times. Then the worker measures.
  - **The rest** is about 199 at the earlier prices: the cases and the `package.json` line.
  - **The stop-past figure.** If the count is above about 618, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown. Here 618 is 2,012 × 194 / 632.
  - **The named cut.** On a PLAN-CHECK, the parked cancel's lease moves out first, to a later insert the coordinator rules: deliverable 4, AC6's second cancel and M4, about 24 at the earlier prices (about 53 at 2.2 times). D-T95a.1-2's verify text is still met without it, and the lease becomes D-FIX.3-1's reading (6).
  - **No split is planned:** the whole is about 632 at 2.2 times, under a third of the read budget. On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Points for the coordinator** (from the drafter; none is the worker's):
  1. **The version pin** `[T95c]`: at T95c's close, check whether a landed T95c case or record pins `sdk` 0.17.3 (the target manifest's closure, a fixture bundle). If so, rule the pin's move or `sdk` unmoved (§ Notes, "Versions").
  2. **The `sdk` tree at T95c's close:** re-check that neither T95b nor T95c changed a file this contract anchors, and that no T95b or T95c case reads the throw or the leaked slot (each would be a landed assertion this changes).
  3. **The lease and the held handle** (deliverables 4 and 5) go past the row's text, which names the slot and the broker. They are on the same claiming paths, and the census found each held after a throw; the lease is the named cut.
  4. **The answer after a throw** stays `handler_fault`, even where nothing was appended (design point 2; D-FIX.3-1's reading (1)).
  5. **T96's amendment note** (ledger lines § 4.1) replaces, for T96's drafter, the throw its note of 2026-12-10 describes.
- **Why this is an insert.** Review 1 of T95b found the defect in landed `sdk` code, outside T95b's scope, and review 2 widened it. Rulings 1 and 2 for T95b routed it here, after T95c and before T96, inserted at T95c's close. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
