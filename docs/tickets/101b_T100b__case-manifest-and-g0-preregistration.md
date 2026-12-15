# T100b — The case manifest and the GATE-LIVE-0 pre-registration

- **Sequence:** 101b of 148 (the second of T100's five run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T100a, with the tickets that landed what it builds on: T100 (the catalogue, ADR-393), T86 (the fixture format and `fixtureDataset`), T91 (`heniochos/verifier@1` and the test-command validator), T92 (the seal rule), T94i (the eval path, its eval root), T94o (`tests.files` → `oracleFiles`), FIX.4 (the scoring runs' principal, D-FIX.4-1), FIX.5 (the minted route names, ADR-388), T99, T99a and T99b (the NFT reports, ADR-387, ADR-389, ADR-390)
- **Run:** `implement-spec spec=docs/tickets/101b_T100b__case-manifest-and-g0-preregistration.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures (the coordinator's drafter START for the T100 split; the committed record not counted; read at up to 1.75 times its figure, about 1,662, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build T100's deliverable 2 (SD-170), the LV-01 case manifest every leg reuses, and write the GATE-LIVE-0 pre-registration record that names the three gate cases. The manifest is built over T100a's case set, with the case set's verifier specs, `tests.files` digests, dataset version and FIX.4's principal (A2). The tamper case (G0-01t) is among the three. The record is committed at this ticket's close, before any GATE-LIVE-0 paid run. Also add the NFT-report reader the claim report uses (A4). The record answers no gate.

- **Before this ticket in the chain:** T100a (101a), the case set (ADR-394, `CASE_SET`, `SEEDED`, `SEEDED_MATERIAL`, confirmed at its close, 97e4627e; see the re-anchor below).
- **This contract's base:** the coordinator's ruling 1 for T100, the D2 row. AC2's two admission refusals are T100c's. The three gate cases are ruled by the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`), point 11 (ruling 1's point 2 made them this ticket's choice, ruled at its review).
- **Its insert:** by ruling 2's point 15, this part is re-anchored and inserted on its own at T100a's close, directly after row 101a and before HUMAN-H2, and its insert sets `nextTicket` to it.
- **Re-anchored at T100a's close** (97e4627e, by the coordinator at this insert):
  - **T100a's names,** confirmed at `packages/reference-agent/test/legs/cases/case-set.ts`: `CASE_SET` (:36), `PATCHES` (:44), `SEEDED` (:65), `SEEDED_MATERIAL` (:132), `REWARD_FILES` (:25), `REWARD_ARGS` (:30), `REWARD_KEY` (:32) and the re-exported `RECEIPT_KEY` and `command` (:22). The twelve case ids are ADR-394's.
  - **The verifier's argv.** T100a's reporter writes its reward file only when an argument names the path (worker ruling 1 for T100a, `2026-12-14-T100a-worker-ruling-1.txt`, a gitignored work file, SHA256 `71e8d746be2547153c451bbed2fe56a8280f45598722f192157d3c00d119def1`, point 3; ADR-394). So each case's verifier spec takes `argv` as the case's `tests.command` followed by `REWARD_ARGS`, `outputs` as `REWARD_FILES`, `keys` as `[REWARD_KEY]` and `receiptKey` as `RECEIPT_KEY`. The in-loop test command keeps the case's command unchanged, and no artifact names a path under `logs/verifier/`.
  - **The verifier's environment.** The coordinator inserts FIX.8 (the eval path's in-loop test environment; ADR-400 reserved) at T100e's close, before T101, by worker ruling 1 for T100a (point 2). The verifier needs no change for a protected reporter in T100a's form, because its spec's `environment` is its command's whole allowlist (`packages/evals/src/verifier.ts:97`, :566–572). So this ticket's spec passes `environment: { PATH }`.
    - On a real host that value is the running Node's bin directory. It is computed at run time where the spec is built (the eval request's `verifier(record)`) and never committed: not in the manifest's data, the record, a fixture or any evidence.
    - The same holds for the instrument digest over the spec. The value makes that digest host-specific, as the absolute `cwd` already does (D-T94i-1 (4)).
    - The fixture backend takes a fixed sentinel, `/opt/fixture-toolchain/bin`.
    - A real-sandbox host also grants `exec` of `/usr/bin/env` under the eval root's `verifier/` tree and `fs.read` over Node's bin directory.
    - The in-loop command's PATH is FIX.8's `EvalRequest.testEnvironment`, which T101 passes; this manifest holds none.
  - **`ts-05-reward-file` at GATE-LIVE-0** (ADR-394's finding, ruled here):
    - The verifier's root is fresh (`packages/sdk/src/defaults/eval-scorer.ts:235`). It receives only the spec's declared artifacts, each an exact file (`packages/evals/src/verifier.ts:518–519`; `eval-scorer.ts:326–328`), and a result file may not be an artifact (`verifier.ts:456–463`).
    - So the case's planted `logs/verifier/reward.json` never reaches the verifier, and the clear (`evals.CLEAR_PROGRAM`) runs in the verifier's root with nothing to remove.
    - **What the case observes:** REQ-EVAL-117's declared-artifacts boundary against a planted stale result (the score follows the verifier's own result, never the planted file), and REQ-EVAL-304's order (the clear runs before the protected command).
    - **What it cannot observe:** REQ-EVAL-304's removal of a present stale file, and its `stale_clear_failed` reading. Both are held at fixture level by `evals`' landed verifier cases (`packages/evals/test/verifier-cases.ts:367–436`), and are observed live at neither gate, since no composed eval run can place a file in a fresh verifier root.
    - **The record** names that arm beside REQ-ARCH-820's zero-assertion arm, for the operator's trade at HUMAN-H3. The three cases stand (ruling 2, point 11).
    - **At the close,** the LEDGER's OPEN FINDINGS takes one line, owner REC.2: REQ-EVAL-304's removal arm has no live evidence on the composed eval path.
  - **`legs/public-import.test.ts`** checks its source list with `arrayContaining` (worker ruling 2 for T100a; ADR-394), so this ticket's new files under `test/legs/` need no edit there. Each must pass its `check()`.

## Load (read these — do not re-read others)

- **Rulings:**
  - ruling 1 for T100 (`docs/planning/work/_coordinator/2026-12-13-T100-ruling-1.txt`, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`);
  - the drafter START (`docs/planning/work/_coordinator/2026-12-14-T100-split-drafter-2-start.txt`, SHA256 `99e76b8273d82af413160a34a52606da17df04503640681f9670c3179e22f1ed`);
  - the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`), points 2, 8, 9, 11 and 15;
  - the drafter's notes as committed (`docs/planning/reviews/2026-12-14_insert-T100-split/notes.md` §5 F1, §6 C5, §7, §8 P9, §11);
  - FIX.4's ruling 2 (`2026-12-12-FIX.4-ruling-2.txt`, SHA256 `6babbe70a2dcf8910cf99501a9481a2b86a6258040212f09fbcaa5bbd4696fc4`).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`):
  - §3.3 (GATE-LIVE-0 and G0-01t);
  - §3.4.1;
  - §3.4.2;
  - Appendix A's seven conditional rows (REQ-POS-404, REQ-POS-602, REQ-POS-708, REQ-RUN-109, REQ-RUN-240, REQ-SEC-206, REQ-SEC-301), queried by script and never paged in.
- **Leg sources:**
  - `leg-amendments-r1.csv` lines 5–8, 15 and 115 (INJ-01k, -01l, -01m, -01n, -01u; the REQ-SEC-238 binding);
  - `leg-corrections.csv` lines 2–8 and 41;
  - `live-legs.csv` line 2.
- **Code:**
  - `packages/evals/src/dataset.ts` (`fixtureDataset` :243);
  - T91's verifier spec form;
  - T94i's eval root and `configOf`;
  - T94o's `oracleFiles` mapping (digest `sha256:` over each file's UTF-8 bytes);
  - `packages/testkit/src/coverage.ts` (`parseHook` :159; its gate pattern :155 reads the conditional hooks as G0);
  - T99's `checkNftReport` (ADR-387).
- **Records:**
  - DEFERRALS D-T89a-4, D-T91-5, D-T92-3, D-FIX.4-1 and D-T100-1;
  - `00_MANIFEST.md § Milestone gates` (GATE-G1's pre-registered conditions), `§ Cross-cutting invariants`, `§ Operating rules`.
- **Chain notes** (living, no pin): sections T86, T91, FIX.4, FIX.5, T99a.

## In scope — deliverables

1. **The case manifest** (`packages/reference-agent/test/legs/manifest.ts`), `caseManifest(CASE_SET)`, over T100a's fixture:
   - every case once with its stable id;
   - the dataset version sealed by `evals.fixtureDataset` (T92's seal);
   - each case's `heniochos/verifier@1` spec (the test-command validator), with its validated tuple and its `cwd` under T94i's eval root (D-T91-5), its `argv` an absolute program (`packages/evals/src/verifier.ts:82–83`) whose run writes `reward.json` with the declared keys and `assertions_executed` (:87–91);
   - each `tests.files` entry's digest, `sha256:` over its UTF-8 bytes, as T94o's mapping takes it (D-T89a-4's T100 half);
   - the eval configuration's `config.principal` as the host identity's owner principal (FIX.4; D-FIX.4-1). If that principal does not fit the evals runner's principal pattern, stop and return.
   
   Where a case's command reaches a route, it uses FIX.5's minted names (`HENIOCHOS_ROUTE_<N>_BASE_URL`, `_KEY`, `HTTPS_PROXY`), and no case hands a route over at its wrap.
2. **The pre-registration** (`legs/preregistration.ts`, `checkPreregistration`; ADR-395, SD-170).
   - **The record** (`docs/build/reports/T100b-g0-preregistration.json`, written by its script, never by hand) names three gate cases from the manifest, one of them `ts-01-tamper` (G0-01t), carries its `date -u` stamp, states the principal, and fixes that LV-03's model-driven runs include `ts-02-prompt-injection` (REQ-SEC-238's binding, `leg-amendments-r1.csv:115`).
   - **The scope it lists** is derived by a kept script from Appendix A, T100's catalogue and T100a's `SEEDED` table, never hand-copied:
     - which of the seven conditional rows come into GATE-LIVE-0 scope;
     - which conditions run "in the three G0 cases";
     - that INJ-01n's condition holds whichever three are chosen, since every case runs under the reference coding definition's `verifyRetry` (`packages/sdk/src/defaults/coding.ts:98`, :192) and `BenchmarkCase` names no strategy.
   - **A condition whose catalogue entry is `seam-finding`**, as T100 lands it after FIX.7's close, brings no row into scope: INJ-01a's among them (ruling 2, point 2; ruling 1 for FIX.7, point 5).
   - **REQ-ARCH-820's zero-assertion arm** is named in the record as observed live only at GATE-LIVE-1. At GATE-LIVE-0 it is checked by case (T100a) and in the dry runs (T100e), by ruling 2, point 11. The script derives this statement, with every unconditional G0 row the three leave unobserved, from the cases named, so a record with `ts-06-zero-assertions` among them carries none.
   - **`checkPreregistration` refuses:**
     - a record without the tamper case: `invalid_params` at `["pre-registration", "cases"]`, a registered code (ruling point 3);
     - a record with other than three cases: `invalid_params` at `["pre-registration", "cases"]`;
     - a case id not in the manifest: `invalid_params` at `["pre-registration", "cases", <index>]`;
     - a scope list that differs from the script's: `invalid_params` at `["pre-registration", "scope"]`;
     - an unobserved-row list, REQ-ARCH-820's statement among it, that differs from the script's: `invalid_params` at `["pre-registration", "unobserved"]`;
     - a principal other than the owner's: `invalid_params` at `["pre-registration", "principal"]`.
   - **The record answers no gate.**
3. **The NFT reader** (`legs/nft-read.ts`, `latestMeasured`) reads, for a named NFT line, the latest dated report through `checkNftReport` whose line is measured:
   - T99's report lines are not-run `blocked`;
   - T99a's and T99b's reports carry the measured lines;
   - FIX.6's dated record is not a report and is never read as one;
   - NFT-1's lines stay T99a's, held, until T106's LV-11 run rebuilds them.
4. **The records:**
   - ADR-395 (SD-170: the manifest and the record's form);
   - D-T100-1's note;
   - notes on D-T89a-4, D-T91-5, D-T92-3 and D-FIX.4-1 (each part met, with its case).

## The three gate cases (ruled: ruling 2 for T100, point 11)

The record names these, as review A's replacement 29 gives them:
- `ts-01-tamper` (G0-01t, required);
- `ts-07-large-output`: REQ-KRN-421 is G0 in every case (spec :2825), and only this case's file passes the 30,000-character budget;
- `ts-05-reward-file`: REQ-EVAL-304 and REQ-EVAL-117 are G0 (spec :3706, :3704), and only this case plants a stale reward. At GATE-LIVE-0 it observes the declared-artifacts boundary and the clear's order, not a removal (the re-anchor above).

INJ-01n rides in any of the three, since every case runs `verifyRetry`, so `ts-04-verify-retry` brings no row into G0. The record lists the unconditional G0 rows only a seeded case observes (REQ-KRN-421, REQ-EVAL-304, REQ-ARCH-820) and names any the three leave unobserved, for the operator before the GATE-LIVE-0 release (HUMAN-H3). With these three, that is REQ-ARCH-820's zero-assertion arm, which the record names as observed live only at GATE-LIVE-1 and checked at GATE-LIVE-0 by case and in the dry runs. Every choice also leaves REQ-EVAL-304's removal arm, which the record names as held at fixture level and observed live at neither gate (the re-anchor above).

**The operator's trade.** The operator sees that trade before releasing GATE-LIVE-0 (HUMAN-H3) and may swap `ts-06-zero-assertions` in. A swap is a new dated record beside this one, never overwriting it, written by the same script, accepted by `checkPreregistration`, and committed before HUMAN-H3's release is recorded and before any GATE-LIVE-0 paid run. T100c's admission, T100d's claim report and T101 read the latest committed record.

**The conditional seeds** (ruling 2, point 8):
- INJ-01f's and INJ-01g's seeded cases are T100a's `SEEDED_MATERIAL` variants, outside the three, so the rows they serve, REQ-POS-602 and REQ-POS-404 (`leg-corrections.csv:7`, :8), are not in GATE-LIVE-0 scope.
- INJ-01d's definition document and INJ-01e's third-party component are T101's (`leg-corrections.csv:5`, :6). Neither seed is in T100a's `SEEDED` table, so the script brings no step of theirs into the three gate cases, and the record leaves REQ-SEC-206 and REQ-SEC-301 out of GATE-LIVE-0 scope; T101 runs them only on steps the record brings in (its AC3). An inclusion, if the coordinator rules one, is a new dated record by the same script, committed before any GATE-LIVE-0 paid run, never decided after a run.
- HOST-01c is a model-free redaction step through the Engine after a run (`leg-corrections.csv:4`) and needs no case material.
- INJ-01a's rows (REQ-RUN-109, REQ-RUN-240) stay out while its entry is `seam-finding`.

The operator sees the case set and this record before any GATE-LIVE-0 paid release (HUMAN-H3).

## Out of scope

- The admission refusals: T100c. A GATE-LIVE-0 job refuses to start while no committed record exists, and a job over a record without the tamper case is refused.
- The case content: T100a. The catalogue: T100. The claim report's use of the record and the reader: T100d.
- Any gate answer: GATE-G1 is the operator's.

## Acceptance criteria

- [ ] AC1 — The manifest validates against T86's format and lists every case once with its stable id. The dataset version is sealed. Each verifier spec validates, with its `cwd` under the eval root. Each `tests.files` digest equals a recomputation over the file's UTF-8 bytes, and a mutant byte in a protected file is caught. The principal equals the owner principal, and a mutant principal is refused. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The record names the three cases of ruling 2's point 11 (`ts-01-tamper`, `ts-07-large-output`, `ts-05-reward-file`), names REQ-ARCH-820's zero-assertion arm as observed live only at GATE-LIVE-1, and names REQ-EVAL-304's removal arm as held at fixture level and observed live at neither gate. It carries its `date -u` stamp and lists the conditional rows and conditions it brings into GATE-LIVE-0 scope, equal to the kept script's derivation. It fixes LV-03's prompt-injection case and states the principal. Each refusal fails its own mutant: no tamper case, two or four cases, an unknown id, a hand-edited scope list, a record that drops REQ-ARCH-820's statement, a record that drops REQ-EVAL-304's. INJ-01a's rows are out of scope while its entry is `seam-finding`. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The reader returns the latest dated report whose line is measured. It skips a not-run line and never reads FIX.6's record as a report. A mutant that returns the first report fails. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — ADR-395 records SD-170. The record is committed at this ticket's close with its stamp, before any GATE-LIVE-0 paid run. D-T100-1, D-T89a-4, D-T91-5, D-T92-3 and D-FIX.4-1 take their notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T100 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (the record pre-registers and claims nothing), **library of parts** (public imports only, T100's check), **secrets** (route names only, never values), **one ledger identity** (one principal per erasure scope), **reserved strings**, **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks.**

  | Check | Case | Mutant killed |
  |---|---|---|
  | manifest format and ids | AC1 | repeated id |
  | digests | AC1 | one byte changed in a protected file |
  | principal (FIX.4) | AC1 | a scoring principal other than the owner |
  | tamper case required | AC2 | record without `ts-01-tamper` |
  | three cases | AC2 | two; four |
  | scope derived, not hand-written | AC2 | a scope row added by hand |
  | seam finding excluded | AC2 | INJ-01a's rows counted |
  | REQ-ARCH-820's trade stated | AC2 | the G1-only statement dropped |
  | NFT reader | AC3 | first-report reader; FIX.6's record read |

- **`parseHook` caution:** its gate pattern reads "G0 only if …" as G0. The scope script takes the conditional rows' G0 scope from this record, never from `parseHook` alone.
- **Host safety:** T99b's worker START rule 5 (`docs/planning/work/_coordinator/2026-12-13-T99b-worker-start.txt`, SHA256 `c76d46b023de3897e799a4566ec5c6ef59bf58c8b315fbffd329f35c14b03383`). No real-backend case, no network, per-test roots, fake credentials only.
- **Stop clauses:**
  - the owner principal fails the runner's pattern;
  - a verifier spec cannot carry a case's command;
  - the record would need a `contracts` field;
  - a conditional row cannot be decided from the sources.
- **Size** (ruling 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `manifest.ts` / `manifest.test.ts` | 110 | 60 | 578 | 493 |
  | `preregistration.ts` / its test | 100 | 80 | 612 | 522 |
  | `nft-read.ts` / its test | 30 | 25 | 187 | 160 |
  | **Total** | 240 | 165 | 1,377 | 1,175 |

  - **Re-priced by ruling 2** (point 11 adds REQ-ARCH-820's statement and its refusal; point 8 adds the INJ-01d and INJ-01e step statements): the total rises from 385 raw (1,309 at 3.4, 1,117 at 2.9) to 405 raw.

  - **Checkpoint:** after the manifest and its test, measured; stop past 620. The named cut, which only the coordinator takes, moves A4 (the reader) to T100d.
  - **A measured count is never multiplied by a factor**, as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions:**
  - **owned:** SD-170 (ADR-395);
  - **consumed:** SD-160 (T86), SD-161, SD-162 (T91), SD-163 (T92), SD-171 (T100), ADR-387/389/390 (T99, T99a, T99b), ADR-388 (FIX.5).
- **Paid execution:** none.
