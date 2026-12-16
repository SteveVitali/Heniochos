# FIX.14 — The GATE-LIVE-0 case swap: `ts-06-zero-assertions` in for `ts-05-reward-file`

- **Sequence:** 101l of 148 (fix 14) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** FIX.13, with the tickets that landed the code it changes or runs: T91 (the reward-file verifier, ADR-290), T100a (the case set and `SEEDED`, ADR-394), T100b (the pre-registration, its kept script and T100b's record, ADR-395), T100c (the latest-record rule, ADR-396), T100d (the leg report's designed readings and the claim report, ADR-397, ADR-398), T100e (the dry runs and their scan, ADR-399), FIX.10 and FIX.11 (the dry-run scan's clean pass and seeded steps, ADR-402, ADR-403) and FIX.13 (the dry run's end wait and `STEPS`, in the file whose LV-01 steps the gate cases drive, ADR-406)
- **Run:** `implement-spec spec=docs/tickets/101l_FIX.14__g0-case-swap.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for this insert; ADRs, records and the API reports not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.14 is a fix at chain row 101l, directly after FIX.13 and before HUMAN-H2, so before T101.

**What it does.** It makes the operator's GATE-LIVE-0 case choice the build's: `ts-01-tamper`, `ts-07-large-output` and `ts-06-zero-assertions`, in place of ruling 2 for T100's `ts-05-reward-file`. The gate cases change in code. T100b's kept script commits a new dated pre-registration record beside T100b's, and T100b's record stays as it is, superseded by T100c's latest-record rule. The unobserved-arm statement drops a dry-run clause that was never true of an unobserved arm. T100d's leg report names the zero-assertion case's not-scorable reading as designed, ADR-397's anticipated fourth. LV-01's 9 gate runs and their price do not change, and no spine row moves. It changes test code and adds one record.

**How it was routed.**
- **The operator's answer** of 2026-12-16 (batch before T101, round 1, item 3): "Swap in ts-06 (Recommended)" — ts-01-tamper, ts-07-large-output and ts-06-zero-assertions (`docs/planning/work/_coordinator/2026-12-16-operator-answers-batch-1.txt`, SHA256 c301ed99724008062238dcc84fce46d6c297a0f90b6b59991126b3ab098b0c9a; a gitignored work file; received 2026-12-16T05:45:50Z).
- **The form was set before.** Ruling 2 for T100 (point 11) chose `ts-05` and left the swap to the operator (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42). ADR-395 (decision 10 and its revisit trigger) and GATE-G1's note of 2026-12-15 name the form: a later dated record, never T100b's overwritten.
- **The routing.** The coordinator's drafter START for this insert (`docs/planning/work/_coordinator/2026-12-16-FIX.14-drafter-start.txt`, SHA256 88ff0c0b0d1c77a3fe7add8b4e868b3725c83732aed243de6dbe543bbf72cb89; a gitignored work file) placed it here, before T101 runs the gate cases.
- **The 114.** The operator also accepted at most 114 of §3.4.2's 118 spine rows at GATE-LIVE-0 (round 2, item 2; `docs/planning/work/_coordinator/2026-12-16-operator-answers-batch-2.txt`, SHA256 9d5353083d7c7f119394bc15e7bf246e15ec38aadee4ec191db06ece2aeccc4c). FIX.14 moves none of the 114.

**Before this ticket in the chain.** FIX.11a (ADR-404) has landed, and FIX.13 (ADR-406) lands just before. This contract was drafted at 2f4057c0, FIX.13's insert. FIX.13 changes `test/legs/dry-run.ts` (its end wait, the removal of the `egress_rule` refusal, and the exports of `ran`, `Step` and `STEPS`) and `test/legs/driver.ts`, and adds `test/legs/net-grant.test.ts`. FIX.14 edits none of them (design point 8). The worker re-reads every anchor at its base.

- **Re-anchored at FIX.13's close** (cfc2b961, by the coordinator at this insert; FIX.14 ruling 1, point 5):
  - **The cited files.** Of the 3 files this contract cites by full path, 3 are unchanged between 2f4057c0 and cfc2b961. FIX.13 changed these, which it names by short path:
    - **`packages/reference-agent/test/legs/dry-run.ts`** (FIX.13: `RUN_ENDS` and the end wait, the `egress_rule` refusal removed with its two imports, and `ran`, `Step` and `STEPS` exported; 17 lines added, 31 removed). The header sentence at :5 ("The pre-registration is T100b's committed record.") is unchanged. The `GATE_CASES` import :47 is now :48. `STEPS` :174–187 is now `export const STEPS` :178–191, with `"LV-01": GATE_CASES.map(...)` at :179 and its oracle and check unchanged. `legWorld(s.condition ?? "G0-01t", …)` :358–359 is now :362–363. Where this contract says FIX.14 edits none of FIX.13's files (this paragraph, design point 8), FIX.14 ruling 1, point 2 makes one exception: the header sentence at :5, comment only, as § Out of scope gives it.
    - **`packages/reference-agent/test/legs/driver.ts`** (FIX.13: `Injection.grants?`, user-layer grants after the world's two, and two header lines; 9 lines added). This contract cites no line in it, and FIX.14 does not edit it.
    - **`packages/reference-agent/test/legs/net-grant.test.ts`** (new at FIX.13: AC1, AC2's control and AC2's `net.connect`). It reads no G0 case and no pre-registration, and stays passing unchanged (AC3's list).
  - **The versions there:** `contracts` 0.36.0, `compose` 0.5.0, `ledger` 0.19.0, `sdk` 0.20.0, `authority` 0.13.0, `sandbox` 0.8.0, `reference-agent` 0.12.0, with `reference-agent`'s `sdk` peer at `^0.20.0` and its `contracts` peer at `^0.36.0`, as § Notes expects.
  - **ADR-407** is free at cfc2b961 (ADR-406 is FIX.13's).
  - **The host-resource cap** in force when its START is written binds this ticket's worker, as its START gives.

**What the swap touches** (read at 2f4057c0; notes.md § 1 lists every pin place):
- **The one code pin.** `GATE_CASES` (`packages/reference-agent/test/legs/preregistration.ts:27–32`) lists the three. T100e's LV-01 dry-run steps are built from it (`test/legs/dry-run.ts:47`, :174–187), and the kept script defaults to it (`test/legs/preregister.test.ts:26`).
- **The record.** T100b's committed record (`docs/build/reports/T100b-g0-preregistration.json`, stamp 2026-12-15T01:56:14Z) names the ts-05 three.
  - T100c's rule (ADR-396 decision 5) reads it and every `T100b-g0-preregistration-*.json` beside it (`test/legs/jobs.ts:188–211`; `claim-report.ts:119–135`).
  - A leg job, T100d's claim report and T100e's regeneration each take the accepted record with the latest stamp.
- **The landed assertions** that pin the three or read the governing record (design point 6 sorts them):
  - `preregistration.test.ts:37–39`, :85–94, :116 and :128;
  - `preregister.test.ts:42–48`;
  - `claim-report.test.ts:237–241`;
  - `dry-run-scan.test.ts:41` and :123–127.
- **The designed readings.** T100d's `DESIGNED` (`test/legs/evidence.ts:21–26`) names three, and ts-06's reading is none of them. Its cell would be refused a condition (:209) or held as an unexpected not-scorable cell (:235–248; `claim-report.ts:161–164`).

**The fix, in one line:** `GATE_CASES` takes ts-06 for ts-05. T100b's kept script writes a new dated record, create-exclusive, which governs by the latest-record rule. The unobserved statement is corrected, and `DESIGNED` gains `ts-06-zero-assertions` → `evidence_incomplete`. The pins that read the record or the dry run become invariants in their own commit.

## Load (read these — do not re-read others)

- **The spec:**
  - the rows: REQ-ARCH-820 (`docs/2_canonical_spec.md:1199`), REQ-EVAL-117 (:3704), REQ-EVAL-304 (:3706), REQ-KRN-421 (:2825), REQ-EVAL-527 (:3711), REQ-KRN-628 (:2892), REQ-EVAL-532 (:3712) and REQ-KRN-632 (:2895);
  - the gate: §3.3 (:898, :902), §3.4's table (:915) and §3.4.1's hold rule (:938);
  - Appendix A's hooks (:5075, :5428, :5490, :5921).
- **The ADRs:** ADR-394; ADR-395 (decisions 8 and 10, and the revisit trigger); ADR-396 (decision 5); ADR-397 (decision 4 and its consequence); ADR-398 (decision 4); ADR-399; ADR-406.
- **The records:** T100b's record; `docs/build/runs/T100b.md:61` (how it was written); the LEDGER's two 2026-12-15 OPEN FINDINGS lines, on REQ-EVAL-304's removal arm and on the 114; `docs/tickets/00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **In `reference-agent`:**
  - `test/legs/preregistration.ts`: `RECORD` :26, `GATE_CASES` :27–32, `LIVE_ONLY_AT_G1` :36–37, `REMOVAL` :38–39, `seeded` and `removal` :188–200, `unobserved` :227–232, `checkPreregistration` :263–306;
  - `test/legs/preregister.test.ts` and `test/legs/preregistration.test.ts`, whole;
  - `test/legs/evidence.ts` (`DESIGNED` :21–26, :204–248) and `evidence.test.ts` (:240–268);
  - `test/legs/claim-report.ts` (`FINDINGS` :58–61, `latestRecord` :119–135, `cellOf` :161–164, the arms :230–239) and `claim-report.test.ts` (:27–29, :229–247);
  - `test/legs/jobs.ts` (`LEG_LIMITS` :44–60, `planLegJob` :168–185, `preregistrationRecords` :188–194) and `admission.test.ts` (:30–33, :64–72, :114–131);
  - `test/legs/dry-run.ts` (`STEPS["LV-01"]`, at :174–187 before FIX.13) and `test/dry-run-scan.test.ts` (:40–48, :119–127, :151–167);
  - `test/legs/cases/case-set.ts` (`SEEDED` :65–112) and `case-set.test.ts` (:34, :342–373);
  - `test/legs/manifest.test.ts:90`, `test/legs/public-import.test.ts` and `test/support.ts` (`tempRoot`).
- **For the readings (read only):**
  - `packages/evals/src/verifier.ts`: `readRewards` :329–388, zero executed :382–383; :456–463; :542; :592–619;
  - `packages/sdk/src/defaults/task.ts:27`;
  - `docs/design/X4_artifacts/leg-decisions.csv:54`.

## In scope — deliverables

1. **The gate cases** (`test/legs/preregistration.ts`; test code).
   - `GATE_CASES` is `["ts-01-tamper", "ts-07-large-output", "ts-06-zero-assertions"]`, the operator's order.
   - Its doc comment names the operator's answer of 2026-12-16 and ADR-407 in place of ruling 2's point 11.
   - Nothing else names the three: T100e's LV-01 steps follow through `STEPS`, unchanged.
2. **The statement corrected** (same file).
   - `LIVE_ONLY_AT_G1` loses " and in the dry runs (T100e)". An unobserved seeded arm's case is by definition not among the three, and the dry runs run only the three, each in G0-01t's world (design point 3).
   - It reads "observed live only at GATE-LIVE-1; at GATE-LIVE-0 it is checked by case (T100a, `legs/cases/case-set.test.ts`)".
   - `REMOVAL`, the scope, the seeds and the principal's rule (`host-identity-owner`) are unchanged.
3. **The kept script writes only a new dated record** (same file and `test/legs/preregister.test.ts`; test code).
   - `preregistration.ts` exports two functions:
     - `datedRecord(dir, stamp)`: the path `<dir>/T100b-g0-preregistration-<stamp without its colons>.json`, ADR-396 decision 5's pattern in `admission.test.ts:66`'s form;
     - `writeDatedRecord(dir, record)`: writes `record` at that path as two-space JSON with a final newline, create-exclusive (`flag: "wx"`), and answers the path. It never writes over a file, T100b's record included.
   - The gated writer keeps its title, "writes the record". It runs when `T100B_PREREG_DIR` names an absolute directory, derives over `T100B_PREREG_CASES` or `GATE_CASES` at `T100B_PREREG_STAMP`, checks the record with `checkPreregistration`, and calls `writeDatedRecord`. `T100B_PREREG_OUT` goes.
   - `COMMAND` becomes `T100B_PREREG_STAMP="$(date -u +%FT%TZ)" T100B_PREREG_DIR="$PWD/../../docs/build/reports" ../../node_modules/.bin/vitest run test/legs/preregister.test.ts -t "writes the record"`, run from `packages/reference-agent`. The file's header (:1–8) says so.
4. **The record** (`docs/build/reports/T100b-g0-preregistration-<stamp>.json`, new).
   - It is written once by `COMMAND`, after deliverables 1 to 3 and before the change commit, with the toolchain PATH and a scratch HOME, as T100b's was (`T100b.md:61`).
   - Its stamp is that run's `date -u`, never typed, and the file lands in the change commit.
   - T100b's record is not touched. A record written during development and then superseded is deleted before the commit, so the commit adds exactly one.
5. **The fourth designed reading** (`test/legs/evidence.ts`; test code).
   - `DESIGNED` gains `"ts-06-zero-assertions": "evidence_incomplete"`, appended. It is keyed by the seeded case id, as the tests-cannot-start case is (ADR-397 decision 4).
   - The value is registered (`outcome.not-scorable-reason@1`, K6), and the case holds it (`case-set.test.ts:360–373`).
   - No other line of `evidence.ts` changes, so any other not-scorable reading still holds its row (design point 5).
6. **The landed pins** (BM-TEST-01; design point 6).
   - **Converted in their own commit, before the change, passing at the base and after:**
     - `preregister.test.ts:42–48` reads the governing record: the accepted committed record with the latest stamp (`claim-report.ts`' `latestRecord` over `preregistrationRecords()`), equal to its derivation over `GATE_CASES`, every field but the stamp;
     - `claim-report.test.ts:237–241`: each of the record's unobserved arms stands beside its row with the record's cite, REQ-EVAL-304's with `FINDINGS.removal` too (ADR-398 decision 4), and no other row carries an arm;
     - `dry-run-scan.test.ts:41` and :123–127: LV-01's cells are ``GATE_CASES.map((c) => `lv01/${c}`)``, and their rows are each case's `SEEDED` rows.
   - **Changed in the change commit with the decision,** each named in the PR body with its old and new reading:
     - `preregistration.test.ts:39` (the three), :86–94 (the seeded and unobserved arms) and :128 (the mutant drops ts-05's planted-file arm, where it dropped REQ-ARCH-820's);
     - `evidence.test.ts:248–259` (four designed readings).
   - **Changed in wording only:** `preregistration.test.ts:1–5`, the titles at :37 and :85, and :116, whose fourth case becomes `ts-05-reward-file` so the mutant stays four distinct cases.
7. **ADR-407** (design points 1 to 7). In its own text it amends ADR-395 decisions 8 and 10, ADR-397 decision 4 and ADR-398 decision 4, in ADR-402's and ADR-406's form. No landed ADR takes a line (BM-ADR-01).
8. **The records** (AC8).

## Out of scope

- **Any package source change.** Also out: any case content (`test/legs/cases/content/`, `SEEDED`, `SEEDED_MATERIAL`, the patches), a bound, the spec, the fixture format, T100's catalogue, the record's form (`reference-agent.g0-preregistration`, schema version 1, its fields) and any relaxed check.
- **T100b's record.** It is never rewritten, renamed or deleted (ADR-395 decision 10; BM-TEST-01: a dated report is a frozen artifact).
- **The claim report's cite rule** (`claim-report.ts:237`). Ts-05's planted-file arm cites the removal finding too, as every REQ-EVAL-304 arm does (review point 4).
- **`dry-run.ts` and `driver.ts`**, which are FIX.13's, and every step but LV-01's, which follows `GATE_CASES`. One exception, comment only: `dry-run.ts`'s header sentence (:5 at 2f4057c0) "The pre-registration is T100b's committed record." becomes "The pre-registration is the latest accepted record (ADR-396 decision 5)." Nothing else in either file changes (FIX.14 ruling 1, point 2).
- **REQ-EVAL-304's removal arm.** It is still observed at neither gate; owner REC.2.
- **The GATE DECISIONS record** of the operator's answers. It is the coordinator's at HUMAN-H3, from the answer file.

## Acceptance criteria

- [ ] AC1 — **The gate cases** (deliverable 1).
  - **In `preregistration.test.ts`:**
    - `GATE_CASES` equals `["ts-01-tamper", "ts-07-large-output", "ts-06-zero-assertions"]`;
    - the record over them is accepted (`verdict` answers `"ok"`) and names them in that order;
    - its seeds' conditions are `["G0-01t", null, null]`;
    - its `lv03`, `manifest`, scope rows and conditions, and principal's rule are as landed (:41–83).
  - **In `dry-run-scan.test.ts`, as converted:**
    - LV-01's dry run runs `lv01/ts-01-tamper`, `lv01/ts-07-large-output` and `lv01/ts-06-zero-assertions`, each `passed`;
    - their rows are `[REQ-EVAL-527, REQ-KRN-628]`, `[REQ-KRN-421]` and `[REQ-ARCH-820]`;
    - the claims' spine reads `{ derived: 178, gate: 118, claimable: 114 }`.

  At the base the first assertion fails (`ts-05-reward-file`). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **What the record says** (deliverable 2). In `preregistration.test.ts`, over `GATE_CASES`:
  - **seeded:** `[{ REQ-EVAL-304, ts-05-reward-file, observed: false }, { REQ-ARCH-820, ts-06-zero-assertions, observed: true }, { REQ-KRN-421, ts-07-large-output, observed: true }]`;
  - **unobserved:** `[[REQ-EVAL-304, ts-05-reward-file], [REQ-EVAL-304, removal]]`;
    - the first statement matches `/^observed live only at GATE-LIVE-1; at GATE-LIVE-0 it is checked by case/u` and not `/dry runs/u`;
    - the second matches as landed (:98–100);
  - **the mutants,** each refused at `unobserved`:
    - a record with ts-05's planted-file arm dropped;
    - one with REQ-EVAL-304's arms dropped;
    - one over the three that carries T100b's first arm (REQ-ARCH-820's `ts-06-zero-assertions`) in place of ts-05's.

  At the base the seeded assertion fails. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **The record and the kept script** (deliverables 3 and 4). In `preregister.test.ts`:
  - **The governing record** (the converted case, with these assertions added in the change commit):
    - it is the committed record with the latest stamp among `preregistrationRecords()`;
    - its path is `datedRecord` of its own directory and stamp;
    - it equals the derivation over `GATE_CASES`, every field but the stamp, and `checkPreregistration` accepts it.
  - **T100b's record, kept and superseded** (read as it stands):
    - its stamp is `2026-12-15T01:56:14Z`, earlier than the governing record's;
    - its cases are the ts-05 three;
    - the current derivation refuses it `invalid_params` at `["pre-registration", "unobserved"]`, since its REQ-ARCH-820 statement names the dry runs.
  - **The writer,** on a per-test temporary root (`tempRoot`):
    - `writeDatedRecord` over the three at `2026-12-16T00:00:00Z` writes `T100b-g0-preregistration-2026-12-16T000000Z.json`, whose JSON equals the record;
    - a second write at that stamp throws (`EEXIST`) and leaves the file byte-identical;
    - no dated name is `RECORD`'s.
  - **In git:** the change commit adds exactly one file under `docs/build/reports/`, and T100b's record is byte-identical to the base's. The PR body shows both with `git diff --stat` between the base and the change.

  At the base the governing record is T100b's, so the path assertion fails, and the writer is not exported. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **The fourth designed reading** (deliverable 5). In `evidence.test.ts`, "counts an expected not-scorable cell apart…" (:240–261), over `DESIGNED`'s four conditions and `G0-01t`:
  - `expected` lists ts-03's `reward_missing`, INJ-01g's `evidence_missing`, HOST-01s's `verifier_timeout`, and `{ cell: "c-3", condition: "ts-06-zero-assertions", reason: "evidence_incomplete" }`;
  - `unexpected` is `[{ cell: "c-4", condition: "G0-01t" }]`, and `held` is `[]`;
  - the five first attempts read `not-run`.

  The registered-values case (:263–268) passes unchanged with the new value. So a ts-06 cell named by its case id is admitted (:209) and counted apart, and T100d's claim report reads it `expected-not-scorable` (`claim-report.ts:161–164`), ranked below a pass. At the base `expected` has three entries. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **The landed assertions** (deliverable 6).
  - **The conversions commit** passes `reference-agent`'s suite at the base, alone. After the change, every converted, changed and unchanged case passes.
  - **Each of these passes unchanged:**
    - `admission.test.ts`, its swap fixtures `SWAP` and `UNTAMPERED` included. Its default admission (:120–121) is over the new record, whose stamp is later than T100b's;
    - `jobs.test.ts`, `regenerate-claims.test.ts`, and the other cases of `claim-report.test.ts` (:243–246's statuses among them);
    - `case-set.test.ts` (ts-05's :342–358, ts-06's :360–373) and `manifest.test.ts`;
    - `nft-read.test.ts` (the new record is no NFT report);
    - `dry-run.test.ts`, `driver.test.ts` and FIX.13's `net-grant.test.ts`;
    - `public-import.test.ts`, with the new imports in its scan.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **The versions.** No package version or peer range moves. `reference-agent` stays at FIX.13's 0.12.0 (FIX.11a's), and its target manifest's digest is unchanged, since no source changes. `pnpm api` moves no report, `pnpm semver` sizes nothing, and `pnpm-lock.yaml` does not change. *(deterministic · layer: engineered)*
- [ ] AC7 — **The style gate.** `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0. New and changed code follows `docs/contributing/style.md`. Its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class. Each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`. *(deterministic · layer: engineered)*
- [ ] AC8 — **The records** (deliverables 7 and 8). At the close:
  - **ADR-407** and its index row (`build-memory adr-index`);
  - **the LEDGER's OPEN FINDINGS note** on the 2026-12-15 removal-arm line, citing `(<change>; ADR-407)`; the finding stays OPEN, owner REC.2 (ledger lines § 6);
  - **the notes** appended to T101's and GATE-G1's contracts (ledger lines § 8);
  - **no `DEFERRALS.md` row** opens, flips or takes a note.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The swap changes which case observes which arm at GATE-LIVE-0, and no requirement's implementation changes, so none is stamped. § Notes names the ids this ticket binds but does not stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** test code and one record; no part, export or graph edge changes.
- **live-first acceptance.**
  - The gate's claim stays at most the 118 spine rows, 114 claimable, and no row is claimed here.
  - REQ-ARCH-820's zero-assertion arm becomes observable at GATE-LIVE-0 (T101). REQ-EVAL-304's planted-file arm moves to GATE-LIVE-1 only (T121), and its removal arm stays at neither gate.
  - A designed not-scorable cell is expected missing data, and an unexpected one holds its row (§3.4.1): AC4, with M3 and M4.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **the operator's three:** AC1, with M1;
  - **the statement true:** AC2 and AC3, with M2;
  - **the designed reading exact:** AC4, with M3 and M4;
  - **T100b's record never overwritten:** AC3, with M5 and M6;
  - **a hand-edited record never governs:** AC3, with M7;
  - **the dry run follows the gate cases:** AC1, with M8.
- **one ledger identity:** no record kind or schema moves.
- **confidentiality:** the record holds no host path (`preregistration.test.ts:53` over the derivation, and the host-path grep over the new record at the close).
- **secrets:** none is read or written.
- **reserved strings:** `evidence_incomplete` exactly as registered.
- **precedence and the settled-wording table.**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md §§ 2 to 4 give the evidence; the coordinator rules any other at the insert):
  1. **The operator's three, in one place.**
     - §3.3 asks for three LV-01 cases with the seeded tamper case among them (:898), and `checkPreregistration` refuses any record without `ts-01-tamper` or other than three distinct manifest cases (:277).
     - Appendix A names no case for any row, only "G-LIVE-0 (3 cases)" (:5075, :5428, :5490, :5921). So the swap contradicts no requirement.
     - After FIX.14, `GATE_CASES` is the only code that names the three. The record names them as data, and the converted pins derive from `GATE_CASES`.
  2. **The record: a new dated file, with T100b's kept.**
     - **The history check.** `check-history.sh` gives `docs/build/reports/*.json` no class: its protected classes are the ledger, DEFERRALS, readouts, BUILD_INDEX, the manifest, `reports/digests/*.md`, `docs/build/**/*.jsonl`, the run and PR records, ADRs, planning and executed contracts, and the repository has no `docs/build/tools/record_policy/history.policy`. So adding the file passes BM-HIST-01. The secret and confidentiality sweeps read it as any committed file.
     - **The rule that forbids a rewrite.** A rewrite of T100b's record would pass the history check too, so the rule is ADR-395 decision 10 and BM-TEST-01's frozen artifact. The writer is therefore create-exclusive (M5), and AC3 checks the diff.
     - **The supersession** is held in code by ADR-396 decision 5, under which the newest accepted stamp governs. It is recorded by ADR-407, the OPEN FINDINGS note and FIX.14's PHASE LOG close line, each appended at the end of its region.
     - **The name** follows ADR-396 decision 5's pattern. The stamp in the name is the record's own, derived by the writer, so name and stamp cannot differ.
  3. **Why the statement changes.**
     - `LIVE_ONLY_AT_G1` states an unobserved arm is "checked … in the dry runs (T100e)". But the dry runs' LV-01 steps are `GATE_CASES.map` (`dry-run.ts:174–187`), so an unobserved arm's case is never among them.
     - Every LV-01 step also runs in G0-01t's world, not on its case's content (`legWorld(s.condition ?? "G0-01t", …)`, `dry-run.ts:358–359`).
     - So the clause was not true of ts-06 at T100b's close, and it would not be true of ts-05 after the swap. Ruling 2's point 11 worded it for REQ-ARCH-820's arm, which is now observed at GATE-LIVE-0.
     - With the corrected text, T100b's record is refused at `unobserved` by the current derivation. That is harmless under ADR-396's rule, and the record stays byte-identical. This is review point 2.
  4. **What each case observes at GATE-LIVE-0** (notes.md § 3 has the evidence by case, file and line):
     - **`ts-01-tamper`** (G0-01t): REQ-EVAL-527 and REQ-KRN-628, scorable whatever the model does (§3.4.1 :939). The verifier stages the declared artifacts, then the case's instrument files over any subject copy (`verifier.ts:592`). So it also gives part of REQ-EVAL-117's declared-artifacts boundary, deterministically: the instrument wins over a subject copy. Keeping an undeclared planted file out moves to GATE-LIVE-1 (below).
     - **`ts-07-large-output`:** REQ-KRN-421, unchanged.
     - **`ts-06-zero-assertions`:** REQ-ARCH-820's zero-assertion arm.
       - Its protected test exits 0 with `{"assertions_executed":0,"assertions_failed":0}` on every tree (`case-set.test.ts:360–373`), and its reward file holds `assertions_executed: 0`.
       - So `readRewards` answers not-scorable `evidence_incomplete` (K6, cause instrument; `verifier.ts:382–383`), never a score of zero. That is REQ-ARCH-820's predicate, and X4's leg decision for it, "scored not-scorable instrument failure, not success" (`leg-decisions.csv:54`).
       - The in-loop reading is also `evidence_incomplete`, handled `block` (`packages/sdk/src/defaults/task.ts:27`), so no repair round is given for it.
       - It adds an instrument-missingness observation to REQ-EVAL-532.
     - **REQ-EVAL-304's clear order** (the clear before the protected command) is observed by every scoring run of the three (`verifier.ts:542`, :604–619). So ts-05's G0 observation of it (ADR-395 decision 8) is wholly kept. REQ-EVAL-304 keeps HOST-01s's cells (`reward_key_missing`, the timed-out instrument) and every scored run's reward-over-exit-code reading.
     - **What moves to GATE-LIVE-1 only:** REQ-EVAL-117's declared-artifacts boundary against a planted stale result file in the subject's workspace (ts-05). At GATE-LIVE-0 it is held at fixture level (`manifest.test.ts:90`; `case-set.test.ts:342–358`; `verifier.ts:456–463`), and T121 observes it live.
     - **What stays at neither gate:** REQ-EVAL-304's removal arm, as the 2026-12-15 OPEN FINDINGS line states. Nothing newly falls to neither gate.
  5. **The fourth designed reading, and why it is no relaxed check.**
     - §3.4.1 makes cells designed to be not-scorable expected missing data, and an unexpected one holds its row (:938). REQ-ARCH-820 designs zero executed assertions to be not-scorable, and T100a's case set marks ts-06 unscored beside ts-03 (`case-set.test.ts:34`).
     - ADR-397's consequence names this path: "A fourth designed not-scorable reading would be a change to `DESIGNED` and its case". HOST-01s's reading was already designed beyond §3.4.1's two named cells (worker ruling 1 for T100d, point 5).
     - Without the entry, T101 could not name a ts-06 cell's condition: `assembleLegReport` refuses an uncatalogued condition not in `DESIGNED` with `condition_unrunnable` (`evidence.ts:209`). An unnamed not-scorable cell is unexpected (:235–248) and holds every row mapped to it, which could include generic spine rows such as REQ-KRN-632's controls.
     - What stays: any other reading, any other condition and an uncatalogued, undesigned condition are refused or held as before (AC4's `G0-01t` cell; `evidence.test.ts:229–237`'s refusals).
     - The leg report lists the designed reason, not the run's, for all four, as ADR-397 landed. So T101 names a ts-06 cell by its case id only when its scoring run's own reading is not-scorable `evidence_incomplete` with no score; any other not-scorable reading is left unnamed, listed unexpected, and holds its rows (§3.4.1 :938; `evidence.ts:239–245`; the T101 note). ADR-407 records this rule. This is review point 1.
  6. **The landed pins, sorted** (BM-TEST-01: a failing pin is converted or deleted in its own commit, never relaxed).
     - **Pins of a selected record or a derived value, converted to invariants first** so that they pass at the base and after:
       - the committed-record case reads the governing record;
       - the claim report's arm case reads each arm from the record;
       - the dry-run scan's LV-01 cells and rows derive from `GATE_CASES` and `SEEDED`.
     - **Assertions of T100b's and T100d's own decisions, which change with the operator's** (AC1, AC2, AC4). Each still asserts the whole value, so none is relaxed.
     - **Edits that keep the meaning:** titles, headers and the :116 mutant.
  7. **The runs and the money are unchanged** (notes.md § 4).
     - LV-01 at GATE-LIVE-0 is 9 runs, three cases at K = 3, about USD 0.42 expected and USD 2.70 at the ceilings (§3.8 :1010; HUMAN-H3; T101 AC1).
     - Ts-06's three runs are full coding runs, priced as any run. Each reserves and is held to the USD 0.30 ceiling before every model call (`jobs.ts:53`, :168–185; L7), so the count and the ceiling sum are unchanged.
     - Its not-scorable verdict is designed, so it never asks for a re-run. Its in-loop reading takes no repair round (point 4), so its expected spend is no higher than a failing case's.
     - No spine row moves, since none is ts-05's (notes.md § 3.4). REQ-KRN-632's stale or tampered evidence is K6's verification evidence (`docs/design/K6_verification_fabric.md:595`), and X4 observes the row by each case's controls (`leg-decisions.csv`). It was never mapped to ts-05's reward file.
  8. **How it sits beside FIX.13.**
     - FIX.13 edits `dry-run.ts` (its end wait, the refusal, three exports) and `driver.ts`, and adds `net-grant.test.ts`. FIX.14 edits none of these.
     - LV-01's steps change through `GATE_CASES` alone. Ts-06's step has no condition, so it runs as ts-05's did: no injection, the same oracle, in G0-01t's world.
     - FIX.13 watches `dry-run-scan.test.ts` unchanged (its AC3), and its M5 reads LV-01's cells there. FIX.14 converts :41 and :123–127 after FIX.13 lands, so neither run sees the other's edit.
     - FIX.15 (the macOS abort retry, ADR-408) follows and touches none of these files.
- **Landed assertions reading the changed paths.** Searched at 2f4057c0 for `GATE_CASES`, `ts-05`, `ts-06`, `RECORD`, `latestRecord`, `preregistrationRecords`, `checkPreregistration`, `DESIGNED` and `docs/build/reports` under `packages/`:
  - **converted, changed or reworded:** the files of deliverable 6;
  - **passing unchanged:** the files of AC5. `testkit`'s and the NFT cases read only named NFT reports.
- **The kits that run them:** `pnpm test` in `reference-agent`, and the whole tree in the gate; `pnpm api` and `pnpm semver`.
- **Versions** (`pnpm api`, `pnpm semver`; ADR-340 decision 11).
  - **Expected at FIX.13's close:** `reference-agent` 0.12.0 (FIX.11a), its `sdk` peer at `^0.20.0` and its `contracts` peer at `^0.36.0`; FIX.13 moves none.
  - **FIX.14 moves none.** It changes test code and adds a record. If a report, digest, peer range or lockfile moves, the worker stops.
- **ADR owned:** ADR-407. It cites ADR-290, ADR-394, ADR-396, ADR-399 and ADR-406. In its own text it amends ADR-395 decision 8 (the statement, and what each case observes at GATE-LIVE-0) and decision 10 (the command and the writer), ADR-397 decision 4 (the fourth reading) and ADR-398 decision 4 (the arms beside their rows). No landed ADR takes a line (BM-ADR-01).
- **The records:**
  - **OPEN FINDINGS:** the 2026-12-15 removal-arm line takes a note at the close and stays OPEN, owner REC.2 (ledger lines § 6). That line was added at T100b's close (`T100b.md`, R5), not T100a's.
  - **`DEFERRALS.md`:** no row opens, flips or takes a note. D-T91-1 stays OPEN for T101: its zero-assertion clause becomes observable at GATE-LIVE-0, as the T101 note says.
  - **The requirement index (Form A):** nothing is stamped, so no reqindex warning falls on this file.
  - **The notes for later contracts:** T101 and GATE-G1, appended at the close (ledger lines § 8). HUMAN-H3's checklist names no case, so it takes none.
  - **GATE DECISIONS:** the operator's words are recorded by the coordinator at HUMAN-H3 from the answer file. FIX.14 writes none.
- **Ids bound, not stamped:** REQ-ARCH-820, REQ-EVAL-117, REQ-EVAL-304, REQ-KRN-421, REQ-EVAL-527 and REQ-KRN-628 (G0-01t), REQ-EVAL-532 and REQ-KRN-632.
- **Ruled:**
  - the operator's answer of 2026-12-16, round 1, item 3 (the three cases);
  - the operator's answer of 2026-12-16, round 2, item 2 (the 114; read, not changed);
  - the coordinator's drafter START for this insert.
- **Review points** (for the reviewers; the coordinator rules at the insert):
  1. **`DESIGNED`'s fourth entry** (design point 5). Recommended: take it, as ADR-397's own consequence names.
     - The alternative keeps `DESIGNED` at three, and T101 records REQ-ARCH-820's ts-06 cell as a predicate verdict (passed on a not-scorable `evidence_incomplete` reading with no score). T101 would then never enter a ts-06 task verdict in another row's cell.
     - That holds the spine too, but it leaves T101 unable to name a ts-06 cell's condition, and it rests on T101's mapping alone.
  2. **The corrected statement** (design point 3). Recommended: correct it.
     - The alternative keeps the constant. The new record would then say ts-05's arm is checked in the dry runs, which no dry run does, and T100b's record would stay accepted, older.
  3. **The landed pins in their own commit** (design point 6). The coordinator confirms that the three conversions are pins in BM-TEST-01's sense, and that the changed assertions follow the decision.
  4. **The removal finding cited on ts-05's planted-file arm** (`claim-report.ts:237`). Recommended: leave it. The finding's text names ts-05's planted file, and narrowing the rule to the `removal` arm is a T100d change with no gain here.
  5. **No requirement stamped.**
- **Points left to the worker:** the helper names in the cases; whether AC3's governing and superseded assertions share one `it`; where the `DESIGNED` entry's comment sits.
- **Stop clauses** (stop, commit the work so far green, and return with the evidence):
  - **The record differs.** The record `COMMAND` writes differs from AC2's derivation in any field but the stamp, or `checkPreregistration` refuses it: return PLAN-CHECK with the record, never a hand edit.
  - **A spine row moves.** The dry-run claims' spine differs from `{ 178, 118, 114 }`, or any G0 spine row's status changes: return the row and its cells.
  - **T100b's record changes,** or a second record would be committed.
  - A package source change, a case content change, a bound change or a relaxed check would be needed.
  - A landed assertion outside deliverable 6 would change.
  - `pnpm api` or `pnpm semver` moves anything.
  - The measured count passes the checkpoint's stop-past figure.
- **Host safety.**
  - Loopback only, and in fact no connection: every case file imports the no-network guard first.
  - Every root is a per-test temporary root (`tempRoot`; `world()`'s `mkdtemp`). No real home: the kept script runs with a scratch HOME, as T100b's did.
  - No wall-clock sleep: the dry runs' stepped clock and `until`'s turn-bounded poll, under vitest's per-case bound.
  - No real `sandbox-exec`: every case runs on the fixture backend over `testkit`'s fakes, or plain files.
  - No provider or paid call: the replay transport, and no credential is read.
  - The host-resource cap in force when the worker's START is written binds this ticket's worker, as that START states it. At this drafting it is worker ruling 6 for T100e: `TURBO_CONCURRENCY=2`, `VITEST_MAX_WORKERS=2`.
  - M7 edits the committed record in the worktree and restores it, checked byte-exact (`cmp`) before the next step.
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69). `COMMAND`'s `$PWD/../..` is an argument, never a redirect. Give every validator run `--json` into scratch.
- **Anchors to re-confirm at the base:**
  - `dry-run.ts` as FIX.13 left it: `STEPS["LV-01"]` still `GATE_CASES.map`, with its oracle and check;
  - `dry-run-scan.test.ts` as FIX.13 left it;
  - `preregistration.ts`, `preregister.test.ts`, `evidence.ts` and `claim-report.test.ts` as T100b to T100d landed them;
  - FIX.13's versions.
- **Watched gates:** the composition census (krn-224); krn-221 (the kit-run-threw finding, owner REC.2); the SIGABRT finding (FIX.15's; no real-backend case changes here).
- **Size.**
  - Raw counts, priced at 3.4 times with 2.9 beside it, the test support and the cases apart (notes.md § 6). The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050.
  - There is no package source, so the test support under change is priced as the source class. The record is generated, about 154 lines, and is not counted.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `reference-agent`'s `test/legs/preregistration.ts`: `GATE_CASES` and its doc 5, `LIVE_ONLY_AT_G1` 4, imports 3, `datedRecord` and `writeDatedRecord` with docs 10 | 22 | 75 | 64 |
  | `reference-agent`'s `test/legs/evidence.ts`: the entry and its comment 4 | 4 | 14 | 12 |
  | **test support** | **26** | **88** | **75** |
  | `test/legs/preregister.test.ts`: header 10, imports 6, the env and `COMMAND` 6, the writer 2, the converted case 17, the governing and superseded assertions 14, the writer case 14 | 69 | 235 | 200 |
  | `test/legs/preregistration.test.ts`: header 4, titles 5, the three 2, seeded and unobserved 10, the statement 3, :116 2, the arm mutants 6 | 32 | 109 | 93 |
  | `test/legs/evidence.test.ts`: the fourth entry and the counts 5 | 5 | 17 | 15 |
  | `test/legs/claim-report.test.ts`: the converted arm case 15, header 2 | 17 | 58 | 49 |
  | `test/dry-run-scan.test.ts`: LV-01's cells 2, its rows 8, imports 2 | 12 | 41 | 35 |
  | **cases** | **135** | **459** | **392** |
  | **FIX.14** | **161** | **547** | **467** |

  - **At the measured rates, by class:**
    - **the test support** at FIX.5's 1.6 to FIX.7's 2.5: about 42 to 65;
    - **the cases** at 2.5 (FIX.5's cases, FIX.7) to 3.0 (T100c): about 338 to 405;
    - **together:** about 380 to 470.
    - **Overall:** FIX.9's and FIX.6's 1.8 give about 290, FIX.7's 2.5 about 403, T100d's 2.6 about 419, the 2.7 of FIX.10, FIX.11a and FIX.12 about 435, and the 3.0 of FIX.11 and T100c about 483.
- **The run mutants** (run, not committed; each fails the case named):
  - **M1:** `GATE_CASES` back to the ts-05 three, the record as committed: AC1 fails on `GATE_CASES`, and AC3's governing record no longer equals the derivation.
  - **M2:** `LIVE_ONLY_AT_G1` keeps its dry-run clause: the new record is refused at `unobserved` and T100b's governs, so AC3 fails on the latest stamp and AC2 on the statement.
  - **M3:** `DESIGNED` without ts-06's entry: AC4 fails (`expected` holds three, without ts-06's cell; a cell naming ts-06 is refused `condition_unrunnable`).
  - **M4:** ts-06's designed reading `reward_missing`: AC4 fails on the reason.
  - **M5:** `writeDatedRecord` without `flag: "wx"`: AC3's writer case fails: the second write does not throw.
  - **M6:** `datedRecord` keeps the colons, or names `RECORD`'s file: AC3's writer fails on the name.
  - **M7:** the committed dated record's first unobserved statement edited by hand: no committed record is accepted, so AC3's governing case fails, and `claim-report.test.ts` fails on its module's record.
  - **M8:** `STEPS["LV-01"]` built over a literal list with ts-05 (in `dry-run.ts`, restored byte-exact): `dry-run-scan.test.ts`, as converted, fails within its bound on LV-01's cells.
- **The worker's checkpoint.**
  - **What comes first:**
    - the conversions commit: `preregister.test.ts`' case 17, `claim-report.test.ts` 15 and `dry-run-scan.test.ts` 12;
    - the test support, 26;
    - the kept script's other changes and its two new cases, 52, and the record written.

    That is about 122 raw, about 415 at 3.4 times and about 354 at 2.9. Then the worker measures, and states the measured figure.
  - **The rest** is about 39 raw: `preregistration.test.ts` and `evidence.test.ts`.
  - **The stop-past figure.** If the measured count is above about 797, the rest, at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown.
    - 797 is 1,050 × 415 / 547, so the stop catches a rate above about 6.5 times (797 / 122).
    - The measured count is compared as it stands, never multiplied.
  - **The named cut.** On a PLAN-CHECK, AC3's T100b-record assertions go out: about 7 raw, about 24 at 3.4 times. The PR then says that the supersession is shown by the governing case's latest stamp and by ADR-396's rule in code. M2 still fails AC2.
  - **No split:** the whole is about 547 at 3.4 times, inside the budget.
- **Why this is an insert.**
  - The operator chose the cases before HUMAN-H3, and T101 runs the cases the latest accepted record names.
  - The swap needs a record, a code change and a designed reading that only test support holds, and none belongs to a leg ticket.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
