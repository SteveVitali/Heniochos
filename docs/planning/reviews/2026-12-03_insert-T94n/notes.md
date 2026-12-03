# T94n r2: the drafter's notes at the size check (DRAFT-BLOCKED)

Written 2026-12-03T13:22:59Z under START `2026-12-03-T94n-r2-drafter-start.txt` (SHA256 cfd386c2baa37db5ce6a175ef454fc81a59f0de1483696354e1ce85758437a7a) and the coordinator's ruling 2 for T94n (`2026-12-03-T94n-ruling-2.txt`, SHA256 fa9da71c0c8a91fa114196c0cb46cc4f209d7ba9c4f7463428de3b6b5f130096). Every file and line is read at 0d081b55.

## 1. Status

Ruling 2, point 3 asks for a re-price with points 1 and 2 included. The middle at 1.7 times comes to about 2,208, which is past about 1,750. So, as that point directs, I stopped and took no further cut. The contract and `ledger-lines.md` are not written. The validator was not run, since there is no draft for it to check.

## 2. The re-price, by deliverable

The prices are T94m.3's: an `sdk` case is about 46 lines, a part's case about 40, and source about 1.975 times its plan. The base is plan-r2 § 3's T94n, 910 / 1,547, less ruling 2's cut of about 105 / 180, which leaves 805.

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, the re-attach: `run-takeover.ts` 15; the fixture backend's `resume` keeping the files 8; two `sdk` cases 92 (plan-r2's figure) | 115 | 196 |
| 2, the three executes: `sdk` source 167. This is plan-r2's 305 less its three cases. It takes 10 off because the intent comes from the export, and adds 10 for the authorization wiring. `verify` source 98: the constructor's frame, its index line and policy entry, about 30, plus the move of `intentOf` and `attempt` (`test-command.ts:277–345`, about 68 lines), which a changed-line count reads as added. `verify`'s one case 40. Five `sdk` cases 230: materialise through `rematerialize`; the edit under its recorded precondition with `alreadyApplied`; the test command's one command; the requirement-equality case and mutant (point 1); the refused command without recovery's authorization, with its mutant (point 4) | 535 | 910 |
| 3, AC3's placement cases, less the cut: re-dispatch with the revoked-grant denial 46; the open materialisation's `recovery_required` 46; the checkpoint case about 60; deliverable 3's mutants list about 83 (plan-r2's 340 less 105) | 235 | 400 |
| 4, the resumed lease gate, with T94m.2's in-flight host-stop lease (ADR-331 decision 13). Source 60: the settle from `meter.exposure` 40; `closingBefore` on the resumed writer and the suspended exit 10; the pinned id 5; the host stop 5. Five `sdk` cases 230: an earlier child's model reservation released with proof and its `exec` one consumed whole; the host stop's live lease settled at the resume (one case also covers ADR-328 decision 8's "suspended under a live lease"); `renew` gated and fail-closed on the resumed run; the pin on the real lease child, with its derivation mutant (point 2); and the fail-closed case for an unmatched reservation or lease (point 2) | 290 | 493 |
| 5, the resumed turn push and `interrupt` (ADR-331 decision 12). Source 12; two `sdk` cases 92: the open turn pushed at the hand-over before the first model call, with its no-push mutant; and a third refusal in the pushed turn that interrupts it, while one in no pushed turn interrupts nothing, with its unbound mutant | 104 | 177 |
| shared source, support and the scan's `TESTS` entries (plan-r2's figure) | 20 | 34 |
| **T94n** | **about 1,299** | **about 2,208** |

**What moved the figure:** it rose by 494 over the 805 left after the cut.
- **The `verify` export:** +138, of which the move is 68.
- **Two new cases:** the requirement case +46 and the authorization case +46.
- **The lease gate and the turn:** plan-r2's 130 becomes 394, so +264. That 130 priced one resumed case and its mutant. Rebuilt case by case, the turn and lease checks of the START and ruling 2 take 7 cases:
  - the release-or-consume case;
  - the host-stop lease;
  - `renew`'s fail-closed refusal;
  - the pin;
  - the unmatched case;
  - the turn push;
  - the interrupt.

**Sensitivity:**
- If the move is not counted, the totals are about 1,231 and about 2,093.
- At the last four inserts' landed ratios to the earlier prices (1.07, 1.27, 1.59, 1.78), it lands between about 1,390 and about 2,312.
- The most favourable reading I can defend puts the cases at the plan's rate and adds only ruling 2's minimum: about 1,171 and about 1,991. Even that passes 1,750.

## 3. By file (earlier prices / at 1.7 times)

| file | earlier prices | at 1.7 times |
|---|---|---|
| `sdk` `src/defaults/` (`run-takeover.ts`, `composed-run.ts`, `composed-resume.ts`, `run-leases.ts`) | 264 | 449 |
| `verify` `src/test-command.ts`, `src/index.ts`, `api/policy.json` | 98 | 167 |
| `verify` test (its one case) | 40 | 68 |
| `sdk` cases | 879 | 1,494 |
| `sdk` test support (`composed-support.ts`, `lease-support.ts`) | 13 | 22 |
| the scan (`live-safety.test.ts`, `TESTS`) | 5 | 8 |
| **total** | **1,299** | **about 2,208** |

## 4. The checkpoint

The first part is what the rest rests on: deliverables 1 and 2, 650 at the earlier prices.
- **Full scope:** 1,750 × 650 / 1,299 ≈ **876**.
- **Under candidate A below:** 1,750 × 650 / 1,009 ≈ **1,127**.

## 5. Candidate cuts, for the coordinator's ruling (none taken)

To fit, T94n has to come down to about 1,029 at the earlier prices. That means taking out at least about 270 (about 458 at 1.7 times).

- **A. The resumed lease gate, deliverable 4 (290 / 493).** It carries T94m.2's host-stop lease and ruling 2's point 2 with it. This is the only single cut that fits.
  - **What it leaves:** T94n at about 1,009 / 1,715 (about 941 / 1,600 without the move).
  - **Receivers:**
    - a new insert directly after T94n, which keeps the interim short;
    - or T94n.9 ("budget's lease-module gates", 670 / 1,139), which rises to about 960 / 1,632. T94n.9 already holds ADR-328 decision 12's held-orchestrator case on the same module.
  - **Interim:** ADR-328 decision 9 and ADR-331 decision 13 stand. An earlier child's reservation, and a host-stopped run's live lease, stay open, holding capacity only. D-T59-5 stays OPEN for it.
- **B. The test command's re-execution, with the `verify` export (about 255 / 434).** This takes `verify` 138, the `sdk` test-command source about 25, its case 46 and the requirement case 46. If the edit's call carries the authorization, the authorization case stays with T94n.
  - **What it leaves:** T94n at about 1,044 / 1,775, which is still past 1,750 if the move counts (976 / 1,659 if not).
  - **Receivers:** T94n.8 (740 / 1,258) rises to about 995 / 1,692, and passes 1,750 if T94n.3's own cut also lands there. T94n.3 (840 / 1,430 after ruling 2) would pass 1,750.
  - **Interim:** the test command keeps `recovery_unsupported`, so D-T94f-1 reading (8)'s interim stays for it.
- **C. The resumed turn push and `interrupt`, deliverable 5 (104 / 177).**
  - **Receiver:** T94n.1, which already takes the `exec` placement's push, so the turn plane stays together. T94n.1 goes from 885 / 1,505 to about 989 / 1,682, before D-T94m.2-1, which plan-r2 does not price.
  - **Alone it is not enough:** T94n is left at about 1,195 / 2,032.
  - **With A:** T94n is about 905 / 1,539.

## 6. The forms as designed (`sdk`-only except point 1's `verify` export)

1. **Re-attach.**
   - `recordedRun` (`run-takeover.ts:36–70`, the pick at :62–64) returns `SandboxSessionRef`'s five fields, `{backend, provider, run, placement, fence}`, with `run` the stream's own run. The recorded body has no `run` (`sandbox/src/records.ts:71–78`).
   - `attach` refuses `not_admitted` on a run mismatch (`sandbox/src/sandbox.ts:603–611`), and is reached through `placementHandle` (`run-parts.ts:103–`).
   - The fixture backend's `resume` (`test/composed-support.ts:291`) keeps the placement's files from `placements` (:210, :224–230) instead of building a new `createFakeExec`.
2. **The executes.**
   - **Recovery's call path:** the gate builds a `recovering` retry for each step.
     - It calls `request.actions.propose(subject)` synchronously at `effects/src/gate.ts:1286`, then the revalidator at :1289.
     - Its `execute: (permit) => request.actions.execute(subject, permit, options)` is at :1299.
     - In `reattempt`, `retry.execute(a.permit)` runs at :1240, after its `argsDigest`/`args.digest` check (:1168–1173).
   - **`recovery` becomes async.** The binding at `composed-run.ts:1497–1502`, which today gives `recoveryActions()` (`run-takeover.ts:118–137`), folds each open effect's committed intent arguments first. Then `propose` can rebuild synchronously, and it refuses `recovery_unsupported` for a step it cannot rebuild.
   - **Materialise:** `rematerialize(request, deps, permit)` (`sandbox/src/materialize.ts:253–258`) runs over the hook's inputs and the intent's stored `MaterializeIntent` arguments. An OPEN prior reads `recovery_required` (:269–292).
   - **The edit:** it goes through `tools`' public `intake` and `dispatch`, already imported at `run-tools.ts:101–103`. The permit's recorded precondition is the digest pair (`coding.ts:93`, `:108`, `:110`). A file at its post-image reports `alreadyApplied` (`files.ts:177–180`).
   - **The test command:** its intent comes only from `verify`'s new export, and its one-command attempt runs through `validatorExec` inside `validatorGate`'s `broker.dispatch` and `settled` (`composed-run.ts:815–870`). `sdk`'s proposal records only `{argv}` (:1166–1182). Default class `irreversible` (`test-command.ts:88`): only its `dispatch` row (permitted, never dispatched) re-runs. In doubt it is surfaced (`effects/src/recovery.ts:28–65`).
   - **The `verify` export (point 1):** one constructor, `testCommandAttempt(config, deps)` or a name the glossary lint accepts. It returns `intentOf(purpose)` and the one-command `attempt(permit)`. `Facts` stays internal. `createTestCommand` calls it. Export-added, 0.4.1 → 0.4.2. `api/policy.json` lists only `foldAttempts`, and the constructor is synchronous, so it needs an entry only if the API check asks for one.
3. **The re-executed command's authorization (point 4).**
   - **The gap:** recovery's revalidation goes through `createRevalidator` over `runApprovals`' `point` (`run-approvals.ts:257–258`), and `composed-run.ts:1109` passes `decisions.point`, not the recording wrapper (`:780–796`). So nothing in `sdk` holds the authorization recovery mints.
   - **The form:**
     - pass the wrapper, so `redecided` holds it by ordinal;
     - the re-execution's command carries `redecided.get(permit.effect)`.
   - **Without it,** the guard refuses `absent` or `forged` (`authority/src/point.ts:508–530`), with no process.
4. **The resumed lease gate (ADR-328 decisions 8 and 9; point 2).**
   - **The resumed writer** is wrapped in `closingBefore` (`composed-run.ts:1804`; on a fresh run at :1558). On a resume, `closingWith(handle, broker.value)` (`composed-resume.ts:164`) has no suspended callback.
   - **After `budget.open`,** a new `RunLeases` member reads `meter.exposure` (`budget/src/meter.ts:994–1019`; the member's frame is as at `run-leases.ts:141–145`). Then it settles each `lease-` reservation:
     - one the run's `egress.request.decided` records name for the model placement is settled with proof, that is, released;
     - one for the `exec` placement, or one unnamed or unmatched, is held and consumed whole.
   - **The id** is `sdk`'s internal copy of `budget/src/lease.ts:287`. Its pin is a case on the real lease child, with a derivation mutant. Test support already holds the same derivation (`lease-support.ts:151–153`).
   - **`renew`** is bound on both starts already (`composed-run.ts:618`).
5. **The resumed turn and `interrupt` (ADR-331 decision 12).**
   - **The turn push:**
     - wrap the resumed writer with run-model's observe-only `opened` wrap (today on `createRun` only; the `opened` binding is at `composed-run.ts:603`);
     - push the kept open turn in `finish` after `broker.admit`. The kernel keeps it through `reenter`'s `held(open)` (`kernel.ts:2434–2445`).
   - **The binding:** `broker.value.interrupts((t) => handle.interrupt(t))` after `kernel.resume` or `unpark` (`composed-resume.ts:162`), as `startRun` does at `composed-run.ts:454`.

## 7. The census (confirmed at 0d081b55)

- **Resume-only, so no entry.** The census drives fresh starts only (`startCensusRun`; `test/census.ts:1–10`). `REGISTERED` (:133–181) lists the parts a fresh start binds. Every binding above runs only inside `recovery`, or in `finish` after a takeover, so no cell reaches it.
- **One re-run:** `test/census.ts` passes unchanged, and krn-224 still reads `sdk` passed.
- **Run-bound parts:** nothing binds into a slot's filler or a seam the census instruments. The resumed-run bindings touch the run's writer, broker and meter, and only on a resume.

## 8. Row binding table (full scope; under A, D-T59-5 and D-T94m-1 move with deliverable 4)

| row | this insert | status after |
|---|---|---|
| D-T48-3 | `rematerialize` (deliverable 2) | flips at the close |
| D-T59-5 | the resumed lease (deliverable 4) | stays OPEN for T94n.8 and T97 |
| D-T94f-2 | the executes and AC3's placement cases, less the cut | stays OPEN: T94n.1 (AC5, the hand-over cases) and T94n.3 (the cut) |
| D-T63-3 | the re-dispatch case | stays OPEN: the unfenced repeat (T94n.3), the recovery operations (T94n.2), compensation (REC.2) |
| D-T69-5 | the re-executed edit | stays OPEN for the spill handle's refold (T94n.1) |
| D-T78-4 | the checkpoint case and the executes | stays OPEN for the ordinal case and F7 (T94n.2) |
| D-T94f-1 | reading (8)'s interim ends (for the test command, not under B) | REC.2 |
| D-T94m-1 | readings for the resumed lease, if any (the pinned copy that a `budget` export would retire) | REC.2 |
| D-T94m.2-2 | reading (7)'s resumed half, if any | REC.2 |
| D-T61-4 | none (its stand-in read-back is now T94n.3's, by ruling 2, point 3) | — |

## 9. Re-points (plan-r2 § 6), checked at 0d081b55

- **Already carried:** D-T59-5's T94m.2 note of 2026-12-03 names T94n.8 for the credential handle and REQ-SEC-521. T104:82 and T97:93 ("The lease gate on a resumed run is T94n's") stand under the full scope; under A they need a note.
- **Still needing dated notes:**
  - **To T94n.8:**
    - T95:98 ("Admitting a `direct` handle … is T94n's");
    - T104:74 ("Read T94n's ADR … for the model call's credential admission (REQ-SEC-440) and REQ-SEC-521's composed cells").
  - **To T94n.6:** T95:102 ("`inspect`'s transcript and handle views (D-T52-7) are T94n's").
  - **To T94n.9:**
    - D-T70-8's T94l.1 note ("its disclosure clause to T94o");
    - D-T94l-1's T94l.1 note ("the disclosure gate moved to T94o");
    - D-T94l.1-1's readings (4) ("until T94o") and (8) ("the gate's request key, budgets, operation and settlement are T94o's");
    - D-T43-4's T94m note ("moved to T94o (95o)");
    - D-T94-1's T94l.1 and T94m notes;
    - T95's export note at :122 (it reads "T94l.1's disclosure gate");
    - T94l.1's contract, AC6's "Moved to T94o" (:459, :482).
  - ADR-326 and ADR-328 are frozen, so T94n.9's ADR records it.

## 10. What a resumed draft carries over

If the coordinator rules a cut, the draft goes on from these forms and figures. Scratch copies are kept for that resume under `scratchpad/T94n-draft/`, and are deleted at the final return.

## 11. Under ruling 3 (appended 2026-12-03T13:38:56Z)

The coordinator's ruling 3 for T94n (`2026-12-03-T94n-ruling-3.txt`, SHA256 601cc761317fc7ffcbc6424d1bce1ea832243eaf9e8163a1223c4ee11aeb2e17) took cut A. The resumed lease gate (deliverable 4 above, 290 / 493) goes to T94n.9, with T94m.2's host-stop lease and ruling 2's point 2 whole. Cut C was not taken. Sections 1 to 10 above are the size check's record and are kept as written. This section supersedes them where they differ.

**The outputs:**
- the contract, `095n_T94n__resumed-placement-and-re-executions.md`;
- `ledger-lines.md`;
- this section.

The validator's dry-run result is given in the drafter's return, which comes after the last edit.

### 11.1 The deliverables, renumbered

The contract numbers them:
1. the re-attach;
2. the executes, with the `verify` export and the authorization;
3. AC3's placement cases;
4. the resumed turn's push and binding;
5. host safety;
6. the seam, the census and the stop rule;
7. records.

The ACs are AC1 to AC9, then the universal phase-gate AC. AC8 is the ADR (ADR-335 expected, after T94m.3's ADR-334) and AC9 is the gate.

### 11.2 The size after both cuts

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, the re-attach | 115 | 196 |
| 2, the executes, with `verify`'s export (98 + 40) and the requirement and authorization cases | 535 | 910 |
| 3, AC3's placement cases, less ruling 2's cut | 235 | 400 |
| 4, the resumed turn's push and `interrupt` | 104 | 177 |
| 5 to 7, shared lines | 20 | 34 |
| **T94n** | **about 1,009** | **about 1,715** |

- **By file:**

  | file | earlier prices | at 1.7 times |
  |---|---|---|
  | `sdk` `src/defaults/` | 204 | 347 |
  | `verify` src and policy | 98 | 167 |
  | `verify` case | 40 | 68 |
  | `sdk` cases | 649 | 1,103 |
  | `sdk` test support | 13 | 22 |
  | the scan | 5 | 9 |
- **Without the move's 68 lines:** about 941 and about 1,600.
- **At the landed ratios** (0.92 to 1.78, T94m.3's 0.92 included): about 928 to about 1,796.
- **The checkpoint:** deliverables 1 and 2 come first, at 650 on the earlier prices and 1,105 at 1.7 times. The stop-past figure is about 1,127 (1,750 × 650 / 1,009). No conditional cut is left; the coordinator rules any overflow (ruling 3, point 3).

### 11.3 Row binding table, final

| row | at insert (coordinator, `ledger-lines.md` § 5) | at T94n's close (worker, deliverable 7) |
|---|---|---|
| D-T48-3 | none (its notes name T94n) | flipped DONE under the date rule, or met-not-flipped |
| D-T94f-2 | the split of its items: here, T94n.1, and T94n.3 (ruling 2, point 3) | items met; stays OPEN; flips at the later of T94n.1's and T94n.3's closes |
| D-T63-3 | re-dispatch here; unfenced repeat T94n.3; recovery operations T94n.2 | re-dispatch met; stays OPEN |
| D-T69-5 | re-executed edit here; spill refold T94n.1 | the edit met; stays OPEN for T94n.1 |
| D-T78-4 | checkpoint and executes here; ordinal case and F7 T94n.2 (flips there) | met here; stays OPEN for T94n.2 |
| D-T59-5 | resumed `turn` and `interrupt` here; resumed lease T94n.9 (ruling 3) | push and binding met; stays OPEN for T94n.1, T94n.8, T94n.9, T97 |
| D-T61-4 | all its T94n clauses are T94n.3's; flips there | — |
| D-T94f-1 | none | reading (8)'s interim ends for the three executes; stays OPEN (REC.2) |
| D-T94m.2-2 | none | the resumed turn's readings, if any |
| D-T94m-1 | none (its readings join at T94n.9, ruling 3, point 4) | none |
| D-T94-1 | insert note, with the T94o → T94n.9 re-point | items and evidence; no flip |
| D-T70-8, D-T94l-1, D-T94l.1-1, D-T43-4 | re-point T94o → T94n.9 (`plan-r2.md` § 6) | — |
| new kind-D row (D-T94n-1 expected) | — | opened for REC.2 |

### 11.4 The re-points, as carried

- **Already carried at 0d081b55:** D-T59-5 → T94n.8, by T94m.2's note of 2026-12-03.
- **Carried as dated notes in `ledger-lines.md`:**
  - **§ 4 (contracts):**
    - T95's notes at :98 (→ T94n.8), :102 (→ T94n.6) and :122 (→ T94n.9);
    - T104's at :74 (→ T94n.8) and :82 (→ T94n.9, ruling 3);
    - T97's at :93 (→ T94n.9, ruling 3);
    - T94l.1's AC6 "Moved to T94o" at :459 and :482 (→ T94n.9).
  - **§ 5 (rows):** D-T70-8, D-T94l-1, D-T94l.1-1 (readings (4) and (8)), D-T43-4 and D-T94-1 (T94o → T94n.9).
- **ADR-326 and ADR-328** are frozen. T94n.9's ADR records the move.
- **The citation.** The T94o → T94n.9 move is cited as the coordinator's ruling 2 for the T94n split, points 1 and 2, with `plan-r2.md` § 6. Point 1 accepts the units, including T94n.9's scope, and point 2 the re-points. Ruling 1 for the split, point 3, had placed both items in T94o before `plan-r2.md` moved them.

### 11.5 The choices this draft makes (each for review)

1. **The superseded-generation case** is stated as "the resumed run's commands carry the taker's generation, never the recorded one". The fixture's `createFakeExec` refuses a request under another fence `stale_fence` (`testkit/src/fakes.ts:450–451, :513–515`), built at the attach's fence (`composed-support.ts:225–231`); the real backend's refusal stays `sandbox`'s own case. The recorded-generation mutant fails the `sdk` case.
2. **The checkpoint case** restates `checkpointFindings`' check in `sdk`'s test instead of importing `kernel`'s test support, keeping the library-of-parts edge.
3. **The verify case** goes in a new test file, so `verify`'s kit (`test/cases.ts`) does not change.
4. **`api/policy.json`** is touched only if the API check asks, since the constructor is synchronous.
5. **The authorization's form** is left to the worker: a recovery-only recorder over the `point` and `approved` passed to `runApprovals`, filing under `redecided` while `recover` runs (final review: the recording wrapper would file under `minted` and `decided`, since the revalidator answers through `point.decide`). The ADR records its form, and the stop rule covers a change in the approval flows' behaviour.
6. **The resumed turn's cases** use a host-stopped run, since an in-flight host stop now suspends (ADR-331 decision 13). They assert nothing about its live lease, which is T94n.9's.
7. **An unrebuildable step's `recovery_unsupported`** is an assertion beside deliverable 3's mutants list, within that list's price.
8. **The PHASE LOG line** carries `<rounds>` beside `<base>` and `<chainTip>`, for the review rounds the coordinator fills.

### 11.6 The PHASE LOG line

It is 1,553 bytes with its placeholders, and about 1,580 once they are filled. The `## Plan extensions` line is 3,640 bytes.

## 12. Under ruling 4 (appended 2026-12-03T14:26:30Z)

The coordinator's ruling 4 for T94n (`2026-12-03-T94n-ruling-4.txt`, SHA256 94ff22de3db1bdd2a92142e8eb37a0c94647e287bfdb23c157da5108bb2cb136) answers review 1 (`r2-coord/review-1.md`, SHA256 eaa51ed5ad078c38328d5748ff90983b06710b73fb8dbe287146b4828bd1ecb8). Both hashes were checked before any edit. So were the applied drafts this revision starts from (contract 0d6e7da7…882c, ledger lines efb6f3a7…d4c3, this file a7829b04…75d9), each equal to its `r2-coord/round-2/` copy. Sections 1 to 11 are kept as written; this section supersedes them where they differ.

### 12.1 What changed in the contract

- **The reading point is cadf25dc.** `sdk` is 0.14.0, and the other versions are unchanged. T94m.3 changed none of the cited `src` files. Each new line is read at cadf25dc.
- **The title** drops the resumed turn and names the admission.
- **Deliverable 4** was the resumed turn. It is now the run's one admission at the hand-over (point 2), so AC1 to AC9 keep their numbers.
  - The resumed turn, its two cases, its AC, its seam lines (`composed-resume.ts`, `run-model.ts`) and its two invariants come out.
  - The cut is stated in the goal, in the out-of-scope section and in the notes' cuts (point 3).
- **Deliverable 2's test command** now points at deliverable 4 for the admission. Its authorization case shows both the admission and the authorization.
- **REQ-SEC-413 and REQ-KRN-122** came in only for the turn's count and the interrupt, so they leave the bound ids and the spec rows.
- **D-T59-5 and D-T94m.2-2** take nothing at T94n's close. They join the boundary rows as T94n.1a's (D-T59-5's resumed lease stays T94n.9's).

### 12.2 The admission's form, and where it departs from point 2's words

1. **The hook is synchronous.** `ResumerDeps.effects` returns a gate, not a promise (`effects/src/resume.ts:116–120`). The resumer calls it unawaited (:603–604, :632), and `broker.admit` is async. So "move into the takeover hook ... before `handOver`" cannot hold literally without an `effects` change.
   - **The form.** The hook binds the admission over the taken-over writer. The gate it returns wraps `recover`'s request guard, so the admission is awaited once the crash-loop guard passes (`effects/src/gate.ts:1628–1629`), before the fold and any action (:1643–).
   - **What follows.** A parked run is never admitted. `handOver` runs before the admission, but it only builds the gate and dispatches nothing.
   - This is `sdk`-only.
2. **The throw path does not release the lease today.**
   - **What lands now.** A throw from the hook rejects `resumer.resume`. Neither the resumer (`resume.ts:897–915`) nor the port (`composed-run.ts:1490–1495`) catches it. The kernel answers `suspended` `ledger_unavailable`, before it takes the lease (`kernel/src/kernel.ts:2969–2977`). Only `finish`'s own refusals release the lease and answer typed (`composed-run.ts:1474–1476`).
   - **So T94f's reading does not hold for a throw.** Its reading is that the lease is released and the run stays open, with its takeover recorded. That holds for `finish`'s refusals only, not for `admission.resumed`'s throw.
   - **The form.** The port catches a refusal the hand-over throws, closes, releases the lease the hook recorded, and answers `resume_refused` with its code.
   - **What else changes.** This also changes `admission.resumed`'s refusal and `runApprovals`' (:1141–1143) from `ledger_unavailable` with the lease kept to `resume_refused` with the lease released. No landed `sdk` case asserts either: at cadf25dc, `resume_refused` appears only at `composed-resume.test.ts:165` and `composed-skills-direct.test.ts:155`, and `ledger_unavailable` nowhere.
   - **The narrower alternative,** for the coordinator: catch only the new admission's refusal. That would leave the two landed throws as they are, against the reading.
3. **The close a later refusal makes.**
   - **What `finish` does.** It calls `broker.leases.end()` (`run-leases.ts:199–204`), the close a fresh run makes ahead of its last group (`closingBefore`, `composed-run.ts:1558–1565`; ADR-328 decision 8), then releases the lease.
   - **The broker's stop** stays `closingWith`'s, at the handle's exit (`composed-run.ts:500–530`). The minted model credential lives until then, with no model call in between. Each dispatch's credentials are revoked at its own settle (ADR-318).
   - **Not taken: stopping the broker inside `finish`.** It would need `RunBroker.close` to tolerate a second call from `closingWith`: the egress client's `close` sends `stop` again (`egress/src/client.ts:888–893`). That is a `run-broker.ts` change, whose lease members are T94n.9's.
4. **The landed cases.** No assertion changes. `composed-skills-direct.test.ts:132–` keeps its assertions: it is admitted in the hand-over now, and `finish` closes before the release. `composed-restart.test.ts:44` and `composed-trust.test.ts:124` assert nothing about the admission's place. T94f's resume cases and the census are re-run.
5. **The cases.**
   - **Admitted** adds assertions and a mutant to deliverable 2's test-command and authorization cases.
   - **Refused after the hand-over** runs over the lease world. It grants one renewal once the test has sent a model request body through the restarted broker, so a lease exists for the close to close (final review: `renew` answers null until the child posts an estimate, `run-leases.ts:181–184`). It is refused by the skills tree's `digest_mismatch` in `finish`.
   - **Its mutants:** no close (the lease stays open), and the lease kept (the next takeover is not `released`).

### 12.3 The size (earlier prices / at 1.7 times)

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, the re-attach | 115 | 196 |
| 2, the executes | 535 | 910 |
| 3, AC3's placement cases | 235 | 400 |
| 4, the admission: source 40, assertions 20, one case 60 | 120 | 204 |
| 5 to 7, shared lines | 20 | 34 |
| **T94n** | **1,025** | **about 1,743** |

- **By file:**
  - `sdk` `src/defaults/` 232 / 394;
  - `verify` src and policy 98 / 167;
  - `verify` case 40 / 68;
  - `sdk` cases 637 / 1,083;
  - `sdk` test support 13 / 22;
  - the scan 5 / 9.
- **The move from round 2:** the resumed turn out (104 / 177, to T94n.1a), the admission in (120 / 204). The margin under 1,750 is about 7.
- **Without the move's 68 lines:** 957 / 1,627.
- **At the landed ratios** (0.92 to 1.78): 943 to 1,825. The whole passes 1,750 above about 1.71 times.
- **The checkpoint:** deliverables 1, 4 and 2 first, at 770 / 1,309. The rest is 255. Stop past about 1,315 (1,750 × 770 / 1,025).

### 12.4 The records

- **Ledger lines:**
  - **The chain row, the Plan extensions line and the PHASE LOG line** name the admission and the cut to T94n.1a, and carry the new size and checkpoint.
  - **The T95, T94m, T94m.2 and T94f notes** (§§ 4.1, 4.5 to 4.7) give the resumed turn to T94n.1a, by ruling 4 with its SHA256, with ADR-331 decision 12's interim. They keep their T94n.9 interim sentences.
  - **D-T94-1** names the admission and both of ruling 4's moves.
  - **D-T59-5** re-points its resumed `turn` and `interrupt` to T94n.1a, and stays OPEN for T94n.1a, T94n.8, T94n.9 and T97.
  - **D-T94m.2-2** gets no resumed-turn reading. Its one T94n mention is the `exec` count, which is T94n.1a's by ruling 1 for T94n.1.
- **The drafter notes:**
  - **T94n.1's** note now names the admission and the port's catch, since its refused hand-over's recurrence case meets them.
  - **T94n.1a** has a new note: the design base, the form at cadf25dc, the two cases and mutants, about 104 / 177, and the interim.
  - **T94n.9's** note names T94n's `broker.leases.end()` close.
- **A naming difference.** Ruling 4 calls the resumed turn "deliverable 5". In the round-2 contract (`r2-coord/round-2/`) it is deliverable 4, and T94n.1a's note cites it so.

### 12.5 The PHASE LOG line

It is 1,677 bytes raw, and about 1,684 once filled with short ids (about 1,750 with two full SHAs). Either way it is under 2 KiB. The `## Plan extensions` line is 4,203 bytes.
