# T97c — The secret-path census scanner

- **Sequence:** 98c of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T97b, T97a, T97, with T97's own (T20, T94 and T94's run-time inserts, by T97's notes); T3, T60, T72, T94n.6a
- **Run:** `implement-spec spec=docs/tickets/098c_T97c__census-scanner.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures (T97's budget; ADRs and records not counted; read at up to 1.75 times its figure, about 1,660, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the third of T97's four run-time inserts, at chain row 98c, directly after T97b and before T97c.1.
- **Ruling 1 for T97** kept the kits at T97 and moved the probes, the measurements and the census to three inserts, each inserted at its predecessor's close.
- **The coordinator's ruling 1 for the T97 split** (point 3) split the census, priced past the budget, at the drafter's seam:
  - this ticket takes the scanner;
  - T97c.1, at row 98c after it, takes the census run.

- **What landed.**
  - **T3** (SD-175): the credential-pattern set, keyed-fingerprint matching and the fake-credential convention.
  - **T60** (SD-101, SD-102): the fingerprint keys.
  - **T72** (SD-186): the store-file byte scan.
  - **T94n.6a** (ADR-356): the three-pass byte scan of one composed world, with its canary forms and positive controls, in `sdk`'s test tree.
  - **`tooling/sweeps/secrets.mjs`:** the build's secret scan, with its exit form.
  - **T97, T97a and T97b** (ADR-379, ADR-380 and ADR-381): the kits, the S1 probes and NFT-5's record, and the broker probe set with its overhead record. None of them changed a file this ticket builds on (§ Notes): `egress` moved to 0.6.1, and the rest are tests, test support, two reports and records (`git diff 810591cb 81ac8372`). Only AC3's example in the real-backend file moved.
- **The gap this ticket closes.** No tool scans S4 §6's sinks for a secret value and reports where, so neither the C0 census (T97c.1) nor LV-05's (T104) has one.

**What this ticket does.**
- **The census scanner** (deliverable 1): `tooling/scan/secret-census.mjs`.
- **Its seeded leaks** (deliverable 2): one per sink kind, Host included.
- **The records** (deliverable 3): the moved-items row noted.
- **ADR-382,** on the scanner. It serves SD-103, which T97c.1's ADR-383 records.

**Where its items come from.** Ruling 1 for T97 moved T97's deliverable 3 and AC3 to the census (point 1). Ruling 1 for the T97 split, point 3, and ruling 2 for the T97 split, point 2, gave this ticket:
- deliverable 3's scanner;
- AC3's seeded-leak clause, with Host seeded at the scanner only (ruling 1 for the split, point 6).

D-T97-1 routes each item by name, and T97a's and T97b's closes noted it met in part. This ticket's close notes it met in part, and T97c.1's close flips it.

**What follows.** T97c.1 (the census run), then T98. Nothing moves past T97c.1.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, cited by path and SHA256):
  - **Ruling 1 for T97,** `docs/planning/work/_coordinator/2026-12-11-T97-ruling-1.txt`, SHA256 `230fea0675d2a33fd63c2a912570dd5fe7be7c04770586a249e19416d7a8887f`: the cut, and the census's own split (point 1); the rows and the flip (point 4).
  - **T97's plan check,** `docs/planning/work/BUILD/returns/T97-plan-check-1.md`, SHA256 `014ca97f8a9ac731fa4574462ea4cae60229d7a76c28450ae7bb69b1bdbb2edf`: the census's raw price (an input, not a ruling).
  - **The drafter START for this split,** `docs/planning/work/_coordinator/2026-12-11-T97-split-drafter-start.txt`, SHA256 `20a87cf7d071b248da5dec960a597926c2a61a44b78cb20b09888115226f8db1`: its rulings 2 to 7.
  - **T97's worker START,** `docs/planning/work/_coordinator/2026-12-11-T97-worker-start.txt`, SHA256 `3c8b3ee4ce6b55cca577a086495bae01c34eadb7e2bff7a2d02505478cecaa81`: rule 5 (host safety); the gate's forms.
  - **Ruling 1 for the T97 split,** `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-1.txt`, SHA256 `493ec3f8600b332f5534fe01b21533cf6617f1396a94193e34e5d85f7ec26579`: this ticket and T97c.1 (point 3); Host seeded at the scanner only (point 6); re-pricing at each re-anchor (point 8).
  - **Ruling 2 for the T97 split,** `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-2.txt`, SHA256 `8ed4e5c4c7e5725f7f5f18e4cc28c227131c21fadf554c01a833507189b1d382`: this ticket's items (point 2).
- **The records** (committed): ADR-356 (T94n.6a's scan); ADR-379 decision 13, the cut's accounting, which routes deliverable 3 to "T97c (98c)" and which ruling 1 for the T97 split, point 3, divides between this ticket and T97c.1.
- **The contracts** (committed): T97's (deliverable 3, AC3, and its notes); T104's (AC4: INJ-05l's census of child environments and argv, which runs this scanner).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin): REQ-SEC-445 (:2174), with its Appendix A row (:7216); [§7.2](../2_canonical_spec.md#s7-2) (:2127).
- **Design note:** `docs/design/S4_credentials_egress.md` §6, the secret path inventory (:1068–1117), for its seven sinks and its rows' numbers.
- **Code** (cited at 81ac8372, T97b's close; § Notes, "What this ticket builds on").
- **`DEFERRALS.md` rows** (each in full, with every dated note): D-T97-1, with T97a's and T97b's met-in-part notes.
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, `§ Requirement-ID → ticket index` (REQ-SEC-445, :2781 at 81ac8372) and `§ Plan extensions` (this insert's line).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`; a living file, so it takes no pin): the sections for T2/T3/T5, T60, T72, T94n.6a, T97, T97a, T97b and "Records".

## In scope — deliverables

1. **The census scanner** (deliverable 3's scanner; REQ-SEC-445 as a part). A new tooling module, `tooling/scan/secret-census.mjs`.
   - **What it is given:** a census of sinks, each with its kind (Ctx, Tool, Env, Log, Exp, Ldg or Host, S4 §6's seven), its location and the S4 §6 row that reaches it. A sink is given as bytes, a file or a SQLite store. The caller holds the bound fake credentials and their registered fingerprints in memory only.
   - **Three passes over every sink:**
     - each canary in each of T94n.6a's canary forms;
     - T3's credential patterns (`findCredentials`);
     - each pattern match's keyed fingerprint against the registered ones (`credentialFingerprint`, `matchFingerprint`; T60's keys).
   - **Store sinks:** T72's `scanStoreFiles` over each store's files, then T94n.6a's TEXT-column and whole-blob passes, read-only, rebuilt in the scanner since a tooling module imports no package's test tree.
   - **The report** names locations only (sink kind, location, path row and pass), never a value, a fingerprint or the bytes around a find. A pass that reads nothing, or misses its positive control, fails the report, as T94n.6a's does.
   - **Its own command,** `node tooling/scan/secret-census.mjs --census <file>`, exits 0 when clean, 1 on a finding and 2 on setup, in `tooling/sweeps/secrets.mjs`'s form. So T97c.1 runs it on the C0 census, and T104 on LV-05. It loads the patterns from the built `contracts`, as that sweep does.
2. **The seeded leaks** (AC3's seeded-leak clause). A new tooling test, `tooling/test/secret-census.test.mjs`, in `pnpm test:tooling`:
   - one seeded leak into each of the seven sink kinds is found at its location, in each canary form. Host is seeded by a fixture file standing for a hosted participant's environment, since no C0 path reaches Host;
   - a clean census reports nothing, and passes only with each pass's positive control found;
   - a pattern-shaped value whose fingerprint is registered is reported as a fingerprint find, at its location;
   - a store sink's leak is found in its files, its TEXT columns and its blobs;
   - the command's three exits;
   - neither the report nor the command's standard output and error holds any canary form.
   
   Fake credentials only, made at run time by `fakeCredential` (T3's convention).
3. **The records.**
   - D-T97-1's met-in-part note, after T97b's, naming this ticket's items with ADR-382.
   - No row is opened: REQ-SEC-445's leg row is T97c.1's.

## Out of scope

- **T97c.1's:**
  - the C0 census run over S4 §6's C0 paths;
  - the OS rows on the real backend;
  - the C0 path subset by tier, the residuals, and SD-103's ADR (AC6; ADR-383);
  - REQ-SEC-445's LV-05 leg row and the REC.2 row;
  - D-T97-1's flip.
- **T97's, T97a's and T97b's:** the kits, the S1 probes, NFT-5's record, the broker probe set and its overhead record.
- **The LV-11 build secret scan** (`scope-107.secret-scan`, `tooling/sweeps/secrets.mjs`): unchanged. The scanner joins no LV-11 entry.
- **The live legs:** LV-05 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1).
- **Later slices:** the C1 paths, `oauth-token-set` bindings, hosted participants.

## Acceptance criteria

- [ ] AC1 — The scanner (deliverable 1):
  - it reports each find by location only;
  - a store sink is read through T72's scan and T94n.6a's two record passes, read-only;
  - a vacuous pass, or a missed positive control, fails the report;
  - its command exits 0, 1 or 2 as stated.
  
  Each mutant fails its case:
  - one that skips a sink kind;
  - one that drops a canary form;
  - one that prints a value;
  - one that passes without its control. (REQ-SEC-445) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The seeded leaks (deliverable 2; T97's AC3, its seeded-leak clause): a seeded leak into each of the seven sink kinds is found at its location, in each canary form, Host at the scanner only. Fake credentials only (T3's convention). No canary form reaches the report or the command's output. (REQ-SEC-445) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The package boundary and host safety:
  - **Changes:** no `src` change in any package, and no version move. Only these paths change: the two new tooling files. No dependency, lockfile, `package-graph.csv`, `contracts`, schema-registry or LV-11 registry change.
  - **Imports:** literal only in every package file. A `tooling/` file loads a built package entry as the landed tooling files do (`tooling/sweeps/secrets.mjs:67–76`, whose computed import gives the command its exit 2 when `contracts` is not built; `sdk-composed-containment.test.mjs:88–91`).
  - **Host safety:** rule 5 of T97's worker START holds in every case: no keychain call; fake credentials only; per-test roots under `/private/var`. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The records (deliverable 3): D-T97-1 noted met in part, with this ticket's items, their ADR, close commit and PR. No row is opened. *(agentic · layer: engineered)*
- [ ] AC5 — The gate passes on the final tree in the build's forms, as T97's worker START gives them, with the size recorded per deliverable against this budget, read at up to 1.75 times. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR owned: one, ADR-382, the next number at 81ac8372 (T97a took ADR-380 and T97b ADR-381), as T97's note of T97a's insert names it. It records:
  - the scanner's census input, its passes and its report;
  - its command and exits;
  - Host seeded at the scanner only;
  - the cut's accounting for this ticket's items.
  
  It cites SD-103 as the decision it serves; T97c.1's ADR-383 records SD-103. It names its consumers: T97c.1, T104 and T121. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved from T97 by ruling 1 for T97, divided between this ticket and T97c.1 by ruling 1 for the T97 split. The manifest's generated index keeps it at T97 (Notes). This ticket stamps REQ-SEC-445 as a part (the census tool and its seeded leaks); T97c.1 stamps it at its C0 slice.

REQ-SEC-445

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** the scanner is tooling, and imports no package's test tree;
- **secrets:** no value in any record; the scanner reports locations only; fake credentials only;
- **live-first acceptance:** no live result is claimed, and the leg is T97c.1's row;
- **reserved strings;**
- **precedence and the settled-wording table;**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points:**
  - **Tooling, so the legs can run it.** T97c.1 runs it on the C0 census, and T104 on LV-05's stores and captures. It reaches packages only through their built entries (`contracts`, and `ledger/sqlite` for T72's scan), as `tooling/sweeps/secrets.mjs` does. T94n.6a's two record passes are rebuilt in its form.
  - **Host at the scanner only.** No C0 path reaches Host (S4 §6 rows 18 and 25 are C1), so the Host sink is seeded here and recorded by ADR-383 (ruling 1 for the T97 split, point 6).
- **What this ticket builds on** (each at 81ac8372, T97b's close; none of these files changed since 810591cb, so the lines are as drafted):
  - **`contracts`:** `src/credentials.ts` (`credentialPatterns` :28, `findCredentials` :109, `FINGERPRINT_DOMAIN` and `credentialFingerprint` :123–124, `matchFingerprint` :136, `fakeCredential` :218).
  - **`ledger`:** `src/scan.ts` (`storeFiles` :46, `scanStoreFiles` :53), through `@heniochos/ledger/sqlite`.
  - **T94n.6a's form** (read, not imported): `packages/sdk/test/scan-support.ts` (`canaryForms` :33, `CLEAN` :52, `ScanReport` :55, `ScanCut` :66, `scanWorld` :73; its header on the three passes).
  - **Tooling:**
    - `tooling/sweeps/secrets.mjs` (its exit form, and its loading of the built patterns at :67–76);
    - `tooling/lv11/registry.mjs` (`scope-107.secret-scan` :116, unchanged);
    - `tooling/vitest.config.mjs` (`pnpm test:tooling`: 719 cases at T97b's gate).
- **ADR owned:** one (AC6; ADR-382). Its consumers: T97c.1 (the census run), T104 and T121 (LV-05).
- **Shared decisions consumed:** SD-001 and SD-004 (T1); SD-146, SD-147 and SD-148 (T2); SD-024, SD-026 and SD-175 (T3); SD-015 (T16); SD-101 and SD-102 (T60); SD-186 (T72). It serves SD-103, which T97c.1 owns.
- **Kit:** none of its own.
- **Security cases** (the drafter START's ruling 5; each mutant run at the gate by a test-name filter, its source restored, and recorded in the run ledger):

  | check | case | mutant that fails it |
  |---|---|---|
  | every sink kind scanned | a seeded leak per kind, found | the scanner skipping a kind |
  | every encoding scanned | each canary form, found | a canary form dropped |
  | locations only | no canary form in the report or the output | the report printing a value |
  | no vacuous scan | each pass's positive control | a pass passing without its control |

- **The requirement index** (form A). The index keeps REQ-SEC-445 at T97, so the validator's `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **Ruled:**
  - by ruling 1 for T97, the census's items (point 1);
  - by ruling 1 for the T97 split, this ticket (point 3) and Host at the scanner (point 6);
  - by ruling 2 for the T97 split, this ticket's items (point 2).
- **Points left to the worker, each recorded in ADR-382:**
  - the census file's shape;
  - the set of canary forms;
  - how the TEXT-column and blob passes read a store (`node:sqlite`, read-only, as T94n.6a reads it).
- **Confirmed at T97b's close** (81ac8372; the coordinator's revision START 4 for the T97 split): every anchor above, with AC3's containment-file anchor moved to :88–91; REQ-SEC-445's index line; D-T97-1 with T97a's and T97b's met-in-part notes; ADR-382; the gate's tooling count.
- **Hints from earlier gates** (not requirements):
  - T94n.6a reads each blob whole, so a canary that SQLite splits across overflow pages is still found (`scan-support.ts`'s header).
  - A mutant counts as killed only when its case fails on its own assertion. Five of T97b's mutants first failed `tsc` and never rebuilt their `dist`, so they were run again in a valid form (T97b's chain notes). A mutant in this ticket's tooling file needs no build; one in a package needs its `dist` rebuilt and checked first.
- **Size** (raw by file, priced at 3.4 times with 2.9 times beside it, and at the rate each file class has measured; T97's plan check priced the census's tooling at 130 raw):

  | file | class | raw | 3.4 times | 2.9 times | measured rate | at that rate |
  |---|---|---|---|---|---|---|
  | `tooling/scan/secret-census.mjs` | a standalone module with its command | about 130 | about 442 | about 377 | about 2.96 times | about 385 |
  | `tooling/test/secret-census.test.mjs` | a new case file | about 110 | about 374 | about 319 | about 2.27 times | about 250 |
  | **T97c** | **130 of source, 110 of cases** | **about 240** | **about 816** | **about 696** | | **about 635** |

  - **The rates** (ruling 1 for the T97 split, point 8: price from measured rates). T97, T97a and T97b landed at about 2.2, 2.0 and 2.2 times in all (841 against about 383, 787 against about 400, and 1,040 against about 470; the chain notes at 81ac8372).
    - **The scanner** is priced at T97a's script, `nft5.ts`, a standalone module with its own command and report: 237 against about 80, about 2.96 times. T97b's `probe-support.ts`, at about 3.95 times (237 against about 60), is the high end of the support classes.
    - **The cases** are priced at T97a's record checks: 68 against about 30, about 2.27 times. That is the high end of the T97 inserts' case files: T97b's `sdk`-suite cases measured about 1.63 times (376 against about 230), and its real-backend probes about 2.12 (191 against about 90). T97b's overhead file, a timed record run that replaced a script, measured about 3.15 (236 against about 75), near the scanner's rate. It sits beside T94n.6a's byte scans, which this scanner rebuilds, at about 2.35 times (ruling 3 for the T97 split, point 2).
  - **At 3.4 times,** this ticket is about 816, about 844 under the read limit of about 1,660; at 2.9 times about 696; **at the measured rates** about 635. With the scanner at T97b's support rate, it would be about 764.
  - **At T96c's measured rates** (source about 1.8 times, cases about 10 times), it is about 1,334. With its source at the measured rate (about 385), it passes about 1,660 only once its cases land above about 11.6 times their raw lines. No cut is named before this insert.
- **Checkpoint.**
  - **What is measured.** The first half is the scanner over byte and file sinks, test-bound: the census input, the three passes and the report (about 90 raw of source), measured when their seeded-leak cases (about 70 raw) are green. That is about 160 raw (about 544 at 3.4 times, about 425 at the measured rates), a share of about 0.67 of the whole at either rate. Its stop-past figure is about 1,660 × 0.67, about 1,110 measured lines.
  - **If the first half passes about 1,110,** the worker commits it green and returns `PLAN-CHECK T97c` with the measured counts. The named cut is the store passes and the command with their cases (about 80 raw, about 272 at 3.4 times, about 209 at the measured rates), to T97c.1, whose margin at 3.4 times is about 572. Only the coordinator takes a cut.
  - **Otherwise** the worker finishes and records the checkpoint's figure either way.
  - **A measured count is never multiplied.** A measured line count is never multiplied by a factor (2.9, 3.4 or any other), which prices only lines not yet written (the coordinator's ruling 2 for T95, point 1, `2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
  - **At the gate,** a code fix is measured again. One that takes the total past about 1,660 is a stop, and the coordinator rules. Nothing moves back into T97, T97a or T97b, or past T97c.1.
- **Why this is an insert.** T97's plan check sized T97 past its budget more than three times over at 3.4 times. Ruling 1 for T97 moved the census to the last of three inserts and allowed it to split again. Priced past the budget whole (about 1,904 at 3.4 times), it was split at the drafter's seam by ruling 1 for the T97 split. This half was drafted at 810591cb while T97 built, as T97c's first half, and re-anchored at T97b's close (81ac8372) before its insert. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
