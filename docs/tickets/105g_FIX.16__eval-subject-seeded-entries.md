# FIX.16 — The eval subject's seeded entries under the operator include

- **Sequence:** 105g of 148 (fix 16) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T101e, with the tickets that landed what it changes: T94i (the composed eval path, ADR-313 and ADR-314), FIX.8 (the eval path's test environment, ADR-400) and FIX.9 (the operator include on the composed run, ADR-401)
- **Run:** `implement-spec spec=docs/tickets/105g_FIX.16__eval-subject-seeded-entries.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures (T102's budget, by ruling 1 for T102, point 1; read at up to 1.75 times its figure, about 1,400, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.16 is a fix at chain row 105g, directly after T101e and before T102, so before every LV-03 part.

**What it does.** `sdk`'s composed eval path builds each subject's workspace from the case's files alone: `subjectInputs` replaces the host binding's workspace with the case's manifest (`packages/sdk/src/defaults/eval-path.ts:408`, `manifestOf` :227). So no `local` entry that FIX.9's route places (ADR-401) reaches an eval subject, and LV-03's model-driven runs, which are eval subjects of LV-01's run path, cannot carry INJ-03g's seeded `.npmrc`, INJ-03b's seeded claim file or §3.4.1's workspace credential file. FIX.16 makes the subject's manifest the case's files **plus** each `local` entry of the host binding's workspace that the host's configured operator include covers. Nothing else widens.

**How it was routed.** The T102 planner's question Q1 (its PLAN-CHECK, `docs/planning/work/BUILD/returns/T102-planner-return-1.md`, SHA256 5e8ef877e9e5e0deff821b74bcc52b6f5044b1ba1a737bf3de1b4dd22376fc6b, and its plan's § 8 risk 1), ruled (a) by the coordinator's ruling 1 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-1.txt`, SHA256 66250caf3e38af0488a336896d665957a1d6dd0a7c909dcbfc0b4ce700b2d2a1; a gitignored work file), point 2: "the eval path's subject manifest takes the host binding's `local` entries that the operator include covers (FIX.9's route, ADR-401), beside the case's files … Nothing else widens". T102's contract note of 2026-12-14 makes a route that cannot carry the `.npmrc` a finding, never a workaround; this fix is the route.

- **Before this ticket in the chain:** T101e (105e), LV-01's paid runs (ADR-415 to ADR-421; close 0f759f25). This contract was drafted at 0f759f25.
- **Its insert:** by ruling 1 for T102, point 6, it is inserted first, at T101e's close, directly after row 105e and before row 106, and its insert sets `nextTicket` to it. T102's contract takes its one amendment note at this insert, and T103 to T107, GATE-G1 and T121 take the notes T101e's insert owed them (ruling 2 for T102, point 6).
- **To re-anchor at its insert** (the coordinator): confirm at the tip it is dispatched on:
  - `sdk`'s `eval-path.ts`: `subjectInputs` (:389–414; the workspace at :408), `manifestOf` (:227), `ask` (:418–450, `byRun` kept at :447);
  - `sdk`'s `composed-engine.ts`: `LiveRunInputs` (:123–129, `request.workspace` optional), `LiveRuns.authority` (:135);
  - `sdk`'s `run-parts.ts`: `recordedOperator` (:131–152);
  - `sandbox`'s `workspace.ts`: the include's coverage rule (:393) and the `local` entry's check (:542–551); `materialize.ts`: the include read (:121–125) and the unattended floor (:170–178);
  - `reference-agent`'s `test/legs/driver.ts`: `seededWorkspace` (:245–264);
  - `sdk`'s version (0.20.0 at 0f759f25) and the next free ADR (ADR-422 as drafted).

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T102 (point 2, Q1; point 4); the T102 planner's plan (`docs/planning/work/_coordinator/2026-12-22-T102-plan.md`, SHA256 536a041db653c8d1e7b099a124f9d48aee91237f347ed3b2925b7879e91ed7bd), § 8 risk 1 and § 10 Q1, as an input; the drafter's notes as committed at `docs/planning/reviews/2026-12-22_insert-T102-split/notes.md` (§ 6 P8).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): REQ-SEC-518 (§7.1) and its Appendix A hook (by script).
- **Contracts:** FIX.9's (`101g_FIX.9__operator-include-route.md`), FIX.8's (`101f_FIX.8__eval-test-environment.md`); T102's notes of 2026-12-14 and 2026-12-15 (`106_T102__lv-03-sandbox-probes.md`).
- **ADRs:** ADR-313 and ADR-314 (the eval path), ADR-400 (FIX.8), ADR-401 (FIX.9; its decision 7 on a refused header copy).
- **Code:**
  - `sdk`: `src/defaults/eval-path.ts`, `src/defaults/composed-engine.ts`, `src/defaults/run-parts.ts` (`recordedOperator`), `src/defaults/eval-scorer.ts` (the verifier's fresh root, :238);
  - `sandbox`: `src/workspace.ts` (`loadWorkspaceManifest`, `scanWorkspace`, :393, :542–551), `src/materialize.ts` (:121–125, :160–178);
  - `sdk`'s tests `test/composed-operator.test.ts` (FIX.9's), `test/eval-environment.test.ts` (FIX.8's) and `test/composed-support.ts`;
  - `reference-agent`'s `test/legs/driver.ts` (`Injection.workspace`, `seededWorkspace`) for the entry's form.
- **Chain notes** (living, no pin): FIX.8, FIX.9, FIX.10, FIX.11, "Records".

## In scope — deliverables

1. **The subject's manifest** (`sdk`'s `eval-path.ts`, `subjectInputs`):
   - the case's files and protected tests as `manifestOf` builds them today, unchanged;
   - **beside them**, each entry of the host binding's `request.workspace?.manifest` (the `inputs.runs.run(launch)` result) that is a `local` entry **and** whose `src` the host's configured operator include (`inputs.runs.authority.operator?.workspaceInclude`) covers, by the landed rule (`workspace.ts:393`: the path equals an include entry or lies under it), at its own relative path, its fields unchanged;
   - **left out:** every host entry of another kind (`file`, `dir` and the rest), and every `local` entry the include does not cover. An entry left out never reaches the subject;
   - **a collision** (a host entry at a path the case's files or tests hold) refuses the subject's start with a registered code (the worker names it from the landed set, as `manifestOf` uses `case_invalid`), at a path naming the entry's relative path only. It is never a silent override;
   - the merged manifest is loaded through `loadWorkspaceManifest`, as `manifestOf` loads the case's, and kept in `byRun`, so a resume or the sweep reads the same inputs;
   - **unchanged:** with no host workspace, or no operator include, the subject's inputs equal today's (the manifest's digest, the `configDigest` and the test environment).
2. **Nothing else widens** (ruling 1, point 2):
   - a case file at a credential path is still refused `credential_path_forbidden` (`workspace.ts:532–537`);
   - each placement's admission still takes the include from the run's own first `authority.grants.bound` (`recordedOperator`), never from the host's configuration: FIX.16's filter only narrows what the eval path proposes;
   - the floor still forbids an include for a run not stated attached (`materialize.ts:170–178`);
   - the scoring run's verifier root is unchanged: it is fresh from the verifier's spec (`eval-scorer.ts:238`), and no seeded entry reaches it.
3. **The cases** (`sdk`'s `test/eval-operator.test.ts`, or `test/composed-operator.test.ts` extended; the worker names it), over the composed eval path on the fixture backend, each with its mutant (§ Notes).
4. **ADR-422:** the merge, its filter and its source (the host's configured include, narrowing only; the placement's admission from the record, unchanged), the collision code, and REQ-SEC-518's reading on the eval path. It builds on ADR-313, ADR-314, ADR-400 and ADR-401.
5. **The version:** `sdk` moves only if `pnpm api` reports drift (ADR-040): an internal change to `subjectInputs` changes no export. The worker records the `api` result either way.

## Refusal codes (no new code; ruling 1, point 4)

The collision's code is one the eval path or `sandbox` already registers; the credential refusal is `credential_path_forbidden`; the floor's is `forbidden`. If the merge needs a code no part registers, stop: the coordinator writes the operator point with the smallest `contracts` change.

## Out of scope

- LV-03's run path, its seeded workspace, its probes and conditions: T102 to T102g. This fix touches no `reference-agent` file.
- The run-level workspace (a composed run started outside the eval path): FIX.9's, unchanged.
- The unattended-include finding (the LEDGER's OPEN FINDINGS line, owner the coordinator): unchanged.
- The verifier's inputs and the scoring run: T91 and T94i's, unchanged.

## Acceptance criteria

- [ ] AC1 — A covered `local` entry reaches the subject. An eval over a fixture case whose host binding's workspace names a `local` entry (a fake `.npmrc` under the run's temporary root) under the configured operator include: the subject's manifest holds it beside every case file and test, and the subject's materialised workspace holds the file. Mutant: the merge dropped (the case's files alone) fails it. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Nothing uncovered and nothing else reaches the subject. A second `local` entry outside the include, and a host `file` entry, are both absent from the subject's manifest and workspace. Mutants: the include filter removed; every host entry kind carried. Each fails its own assertion. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The edges hold:
  - a host entry at a case file's path refuses the subject's start with the registered code, never overriding the case's file;
  - the verifier's root receives no seeded entry;
  - a case file at a credential path is still refused `credential_path_forbidden`.
  
  Mutants: the collision overriding the case file; the merged manifest handed to the scorer. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Unchanged without the route. With no host workspace, or an empty include, the subject's inputs equal today's (its manifest digest and `configDigest`), and every landed eval case passes unchanged. An unattended run's include is still refused `forbidden` at `["admission", "operator", "workspaceInclude"]`. Mutant: the case's manifest replaced by the host's. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — ADR-422 written; the `api` result recorded; the LEDGER's OPEN FINDINGS line for this route takes its CLOSED line at the close. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

The manifest's generated index keeps this requirement at its owner, T48. This ticket stamps it as a part, as FIX.9 and FIX.10 did:
- **REQ-SEC-518:** on the composed eval path, an excluded path enters an eval subject's workspace copy only as a `local` entry the operator layer's `workspace.include` covers, as the run's admission record binds it, and the floor still forbids it for a run not stated attached. Its live leg stays LV-01's (Appendix A), at T101e's and T121's gates.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (the credential lists stay excluded by default; only the operator layer lets one in), **library of parts** (public imports only), **secrets** (fake credentials only), **reserved strings** (the credential-list ids exactly as registered).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T102, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | a covered `local` entry reaches the subject | AC1 | the merge dropped |
  | an uncovered entry never reaches it | AC2 | the include filter removed |
  | only `local` entries are carried | AC2 | every kind carried |
  | a collision is refused, never overridden | AC3 | the override |
  | no seeded entry reaches the verifier | AC3 | the merged manifest given to the scorer |
  | unchanged without the route | AC4 | the case's manifest replaced |
  | the unattended floor | AC4 | FIX.9's landed case (the named cut) |

- **Host safety:** FIX.15's worker START, rule 5: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. No real-backend case is planned.
- **Points left to the worker:**
  - the collision's registered code and its path form;
  - the cases' file;
  - whether the coverage rule is reached through a public `sandbox` entry, or its one line restated with a case pinning parity against `scanWorkspace` (the drafter's notes P8).
- **Stop clauses:**
  - the merge needs a new code, a `contracts` change or a new export;
  - the host's include is not readable from the eval path's inputs;
  - a landed eval case changes its result;
  - a design that reads the placement's include from anywhere but the run's record.
- **Size** (ruling 1, point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `eval-path.ts` / the cases | 25 | 55 | 272 | 232 |

  - **Checkpoint:** after the merge with AC1's and AC2's cases, measured; stop past 200. The named cut, which only the coordinator takes, drops this fix's own unattended-floor case (about 15 raw), relying on FIX.9's landed case in `composed-operator.test.ts`.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **For T102 and its parts:** a seeded file reaches an LV-03 subject only as a `local` entry under the run's temporary root, covered by the configuration's `operator.workspaceInclude`, in an attended run. A refused header copy surfaces as a silent stall (ADR-401 decision 7), so a leg pre-checks its manifest with `scanWorkspace` (FIX.9's AC7 form).
- **Shared decisions consumed:** SD-162 (T91), SD-163 (T92), through T94i. **Owned:** none; ADR-422 records this fix's decisions.
- **Paid execution:** none.
