# T76a insert: the drafter's choices and their evidence

Drafted 2026-11-20T20:32:40Z by the fresh-context drafter (`claude-code/claude-opus-5-5/xhigh`).
- **The repository** was read only at 99e137f, through `git -C /Users/stevenvitali/Heniochos-heniochos-spec1 show/ls-tree/grep 99e137f`.
- **The work files** the START names were read in the main checkout: the plan check and ruling 1 (both SHA256s matched the START) and the chain notes. For the index question I also read `docs/planning/work/BUILD/tools/accepted-warnings.txt` and `docs/planning/work/BUILD/manifest/` (`gen.sh`, `apply-extensions.mjs`, and `extensions.json`'s keys), and T75a's `ledger-lines.md` and `notes.md` for form.
- **Nothing was built, run or tested.** The one script run was the validator, over a scratch reconstruction (§ 1).

## 1. Placement and grammar

- **The file name.** `077a_T76a__summariser-role-and-compaction-charging.md` matches the validator's `FNAME_RE` (`check-build-memory.sh:379–380`). Its key is `077a`, its id `T76a` and its number `077` (:447–448).
- **Its dependency.** `Depends on: T76` points backward (:497–521).
- **The chain row** goes under `### Round 1`, between rows 77 and 78 (manifest :153–154).
- **The run.** I rebuilt `docs/tickets`, `docs/build`, `docs/adr` and the spec at 99e137f into the scratch directory with `git show`, 594 files.
  - The validator on that copy: exit 0, no violations, 13 warnings, exactly the 13 lines of `accepted-warnings.txt`.
  - With § 1, § 2, § 4 and § 5 of `ledger-lines.md` applied, and the contract added: exit 0, no violations, 17 warnings. These are the 13, plus the four `reqindex` lines in `ledger-lines.md` § 6. There is no filename, manifest, dependency or reqcov finding.
  - The scratch copies and their JSON reports are deleted.
- **The PHASE LOG line** is about 1,500 bytes with its placeholders filled, under the 2 KiB entry bound.

## 2. The requirement-index form (the START's question)

**How the validator reads it** (`check-build-memory.sh:1166–1213`):
- An index row's owner must be one chain ticket id. An id listed twice is a violation (:1193), so no row can name both T76 and T76a.
- For each Round-1 ticket, every id named in its `## Requirement IDs …` section, up to the next `##` heading, must be indexed to that ticket. Otherwise it warns, never fails (:1203–1211).
- T76's frozen contract lists all ten of its ids in that section. Contracts only gain dated notes at their end, after `## Notes`, so the section cannot change.

**What follows.** Every form in which both contracts list the four ids gives exactly four warnings. I ran both forms (§ 1):

| form | warnings | where |
|---|---|---|
| **A (proposed).** The index keeps the four ids at T76; T76a lists and stamps them, as T64a did. | 4 | on T76a's file: `stamps REQ-KRN-5nn but the manifest index assigns it to 'T76'` |
| **B.** `replace` entries in `extensions.json` re-own the four rows to T76a. | 4 | on T76's file: `stamps REQ-KRN-5nn but the manifest index assigns it to 'T76a'` |
| **C.** T76a's section names no literal id, as the coordinator's correction to T75a's section did. | 0 | — |

**Why A.**
- **The index is generated.** The manifest says it comes from `req-index.csv` at a stated SHA256 (manifest :478). Its only stated amendment path is a later round re-owning its `deferred(round-N)` rows (:482). Form B rewrites a generated section for a split, and makes that header less true.
- **The warnings fall where a reader looks.** Under form A they fall on the new file, whose Notes say why. Under form B they fall on a frozen contract that cannot say so.
- **It follows precedent.** T64a's ten warnings took this form and are on the accepted list.

**Why not C.** T75a stamped nothing, so its correction was honest. T76a does stamp the four ids, so hiding them from its section would blind the check to a real mismatch.

**What the coordinator does.** Append the four lines of `ledger-lines.md` § 6 to `docs/planning/work/BUILD/tools/accepted-warnings.txt` at the insert's commit. No unaccepted warning is then left. T76's own section still lists the four ids, and the index still assigns them to T76, so T76's file raises no warning under form A.

## 3. The seam, the stop rule and the grid (evidence at 99e137f)

- **T75 already holds the summariser's plumbing.** `ChainConfig.summariser` (compact.ts:349), `summaryRequest` returning a `summarize` need, purpose `compaction` and a span digest (:408–412, :607–619), `RecordedSummary` and `pendingSummary` (:359, :467), and `finish`'s summary branch. That branch writes `model: { role }`, a `summary` member with `attempts: 1`, and a summary replacement item (:776–790, :849, :860–884).
  - So deliverable 1 builds on those seams and names them for re-confirmation.
  - "Unimplemented" in ruling 1 means the template, the cap, the nudge, the fallback, the update rule and the exclusion, none of which exist.
- **The assembler's `summarize` view** already renders the stable tier and the span, with no context tier and tools disabled (assemble.ts:506–519, :805–869). So instruction files stay out by construction. The previous block is the case T76's exclusion option covers (ruling 1, seam item 3).
- **The body already holds every record the ruling needs, so no contracts change is expected** (contracts `sources/context.ts:121–210`):
  - `summary.attempts` (1 to 8), the optional `fallback: 'evict'` and the optional `template`;
  - `model` as `'none' | { role }`;
  - `applied[].op` from `COMPACTION_OPS`, which includes `evict` (`harness/vocabulary.ts:100`).
- **The stop cases are the three places a misfit is likely.** `contextNeed`'s `summarize` member carries only `span` (calls.ts:146–157), so a nudge's extra items may not fit it. `covered` is one contiguous span (ADR-251), so an update that must cover the earlier summary may not fit it. The segment sources are closed sets (calls.ts:176–195).
- **The grid's driver makes one call.** `runOnce` records one requested and one completed `compaction` call with the stub's answer (state-pres.ts:346–360). The nudge needs a second call. Ruling 1 says T76a adds the component and the stubs "with no change to your runner". If T76's grid does not take the summariser's exchange as an input, an additive driver step is the smallest way through. Deliverable 4 allows exactly that, with T76's cells unchanged, and stops on anything more. **For the coordinator:** if you would rather any driver change be a stop, delete the "The grid." bullet's second sentence onward and AC4's last bullet.
- **The stubs predate the template.** T75a's four stub texts (`fixtures/state.fixture.ts:120–126`) have none of K2's template headings (K2:709). Under REQ-KRN-523's check, all four would fall back after one nudge, and no stub cell would apply a summary. Then X's summary-reuse clause and the update rule would never run on the grid.
  - So deliverable 3 passes template-shaped forms for the three stubs whose meaning is a summary, through the grid's stub-list input, leaving T75a's fixture untouched.
  - `empty` stays off-template, as a real empty reply would be.
  - K2:949 names only the four meanings, so the ADR records the forms, for REC.2 if K2 meant otherwise.
- **The kit's S2.** K2:781 says the kit's S2 runs `summarize-oldest` on the bare loop "with a recorded summariser fixture". T76 keeps S0 to S4, but the summariser is T76a's. So deliverable 5 registers that S2 case as a T76a kit case, in the way T75 and T75a registered their cases.
- **Overflow cells are model-free.** On the overflow trigger the chain runs in eviction mode (K2:748; compact.ts:280, :689), so a stub cell there makes no call. Deliverable 3 says so, so that the cell is not read as a summariser pass.

## 4. Later contracts (T77 to T94, T116)

I grepped `T76`, `summar` and `compaction` across `078_` to `095_` and `124_` at 99e137f.
- **T84 needs a note** (`ledger-lines.md` § 5). Its `Depends on: T76, T83` (:5), its Load ("T76 (the summariser and the state block)", :25) and its Out of scope ("The summariser and state block: T76.", :39) name T76 as the summariser's source. Its deliverable 4 and AC4 suppress a derived summary (:32, :48).
- **T90 needs no note.** It depends on T76 (:5) among "the parts and methods the binder wires" (:29). That names `context` as a part, not the summariser's source. T76a, at row 77a, lands before T90 at row 91, and T76's note redirects a reader.
- **T93 needs no note.** "Compaction mechanics: T75, T76." (:40) is an out-of-scope pointer. T75a's insert, which also moved compaction work, left it unamended.
- **T94 needs no note.** It does not name T76. The summariser's composition half reaches it through D-T75-3 (DEFERRALS :377), which AC7 extends by a dated note.
- **T116 needs no note.** It is a skeleton whose scope line names no ticket (:15). The round-1b extend reads the Plan extensions line and the leg rows.
- **The rest.** T77 to T83, T85 to T89, T91 and T92 hit only on unrelated "summary" words (T80, T82, T83, T85, T87 to T89), or not at all.
- **Earlier contracts** that name T76 (T34 :43, :83; T52 :40, :44; T66; T67; T75) have landed, and the START does not ask for notes on them.

## 5. Choices inside the contract

- **REQ-KRN-539.** Ruling 1 keeps AC8 for REQ-KRN-535 to -539 at T76, so T76 stamps REQ-KRN-539. The row's "for each summariser stub" clause is met only when T76a's stub cells pass. The contract has T76a's PR record that clause as met here, citing the row without stamping it, and T76's note says so. **For the coordinator:** confirm this reading of rule 1.
- **The composition half** is a dated note on D-T75-3, not a new D-T76a row. That row already owns "`plan`, `summaryRequest` and `finish` follow K2 §4.3's commit groups" for T94. The note adds the nudge's call, the refusal hand-off and the charge.
- **The refused reservation.** The ruling's form is written into deliverable 2, AC3 and AC9. K2 records this case as `summary.fallback: 'evict'` "with the refusal" (K2:761, :850), and `summary.call` is required (context.ts:167–176). So AC9 marks the deviation for REC.2, and says how a reader tells the three eviction records apart.
- **A summariser error or timeout** (K2:848, K2 §4.12 row 1) is not REQ-KRN-523's. It is placed in Out of scope with the kernel's retry and T94's binding, so that no worker builds it here unasked.
- **Leg rows.** One `DEFERRALS.md` row is opened per leg, as T76 AC8 words it. Their ids are left to the worker, as T64a's leg rows were.
- **Kit time.** AC5 adds the CI-11a 60 s child cap (chain notes, T73 section). Four stubs on the grid add the most cells of any context stage, and ruling 1 asks T76 to measure kit time through `runKit`.

## 6. The budget

- **The plan check's figures:** about 920 raw, which is D1 at about 580, D2 at about 240, and about 100 for the stub cells. The plan check counted tests, kit cases and fixtures.
- **What this contract adds** beyond what the plan check may have counted: template-shaped stub forms (fixtures, so mostly excluded), a possible driver step for the nudge, and effect tests for the summariser knobs. That is up to about 60, giving about 920 to 980 raw, or about 1,290 to 1,370 with the 40% margin.
- **The proposal: 800**, read at 1.75 times (1,400).
- **The precedent.** T75a's contract estimated about 720 to 800 raw against 750 and landed at about 1,818 against 1,312 (LEDGER, T75a's done line). The cut named in Notes is at deliverable 2: usage and charging, with AC3, INJ-10m and REQ-KRN-557's leg, would go to a further insert. A higher budget, about 900, would absorb a T75a-sized miss only partly. I did not propose it, because the ruling sets the 1.75 reading as the room for formatting.

## 7. Points for the coordinator

1. **The index form** (§ 2): form A, with the four warning lines added to the accepted list.
2. **REQ-KRN-539's stub clause** (§ 5): T76 stamps the row, and T76a records its per-stub clause as met.
3. **The grid's driver extension** (§ 3): allowed additively, or a stop.
4. **The stub forms** (§ 3): template-shaped forms through the stub-list input.
5. **Notes**: T84's only; none for T90, T93, T94 or T116 (§ 4).
6. **The budget**: 800 (§ 6).

## 8. Revision 2 (2026-11-20T20:56:42Z)

Review round 1 (`review-1.md`, SHA256 `9cda5b651d33d0154364deb5c696621195ce7bf57a0ede271a5dc24a37551bdf`) returned REVIEW REVISE, with one blocking finding and nine advisory ones. The coordinator accepted all ten (T76a ruling 1). Each was applied to the contract as the review words it, and nothing else changed. `ledger-lines.md` is unchanged.

| # | where in the contract | change |
|---|---|---|
| 1 | deliverable 1; Out of scope's T75 line; AC6 | the "chain's seams" bullet, verbatim; the appended clause "; this ticket extends the chain's seams only as deliverable 1 says"; "lists the new exports and each changed signature" |
| 2 | Notes, Size | the fallback cut carries "AC7's legs for REQ-KRN-529 and REQ-KRN-557" |
| 3 | AC3, the charge bullet | the cost is the call's `CostRecord`, checked by `checkCost` and summed with `sumMoney`; `context` prices nothing |
| 4 | AC3, the usage bullet; AC9, the usage-line bullet | two iterations, one excluded and one included, each resolved to its record, with the line's tokens equal to `combineIterations` over them; iterations inside a `main` call are C1's, marked for REC.2 |
| 5 | AC4 | the `empty` stub's nudge-boundary crash, resumed with the nudge's call alone; if the driver step cannot add it, the ADR marks it for REC.2 |
| 6 | deliverable 5 | the S1 sentence, verbatim |
| 7 | AC5 | the review's sentence verbatim, after one sentence that names the 120-run stub grid it refers to (the review's own count) |
| 8 | deliverable 6; Out of scope's T76 line | the docs-page summariser section, verbatim; "… and its docs page, apart from deliverable 6's section" |
| 9 | Cross-cutting invariants | "the summariser role `compaction`" among the reserved strings |
| 10 | AC9, the refused-reservation bullet | it also says which of the three forms a summariser error (K2:848) takes once T94 binds it |

**The size (findings 1 and 8).**
- The plan check counted `finish`'s change in D1 ("changes to the assembler and the chain's `finish`"). Finding 1's other seams, `pendingSummary`, `summaryRequest`'s return and the knob registration, add about 20.
- Finding 5's crash cell adds about 20.
- Finding 8's docs section and its snippet add about 40, since the page was T76's D4 and outside the plan check's T76a figures.
- That gives about 920 to 1,060 raw, about 1,290 to 1,485 with the margin. 800 read at 1.75 (1,400) no longer covers the upper end, so the budget is now **850** (about 1,490). The header and the Notes' Size entry carry it. **For the coordinator:** keep 850, or restore 800 and let a plan-check overrun go to the fallback cut.

**Checks after the revision.** The stamp section still lists exactly the four ids. Every REQ id the contract names has its anchor in the spec at 99e137f. The four expected `reqindex` warnings (`ledger-lines.md` § 6) are unchanged.
