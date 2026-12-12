# T98a draft 1: the drafter's notes

Drafted under the coordinator's drafter START for the T98 split (`docs/planning/work/_coordinator/2026-12-12-T98-split-drafter-start.txt`, SHA256 `8a0efc81d409f49590c84de29f7c8c6d3d0bad9156f8e99c5784ee9279430737`), at 4a1dd46f (T97c.1's close), while T98 built. The coordinator's rulings 1 to 8 in that START are carried out here, not re-opened. Started 2026-12-12T06:17:27Z.

**Revision 2** (this file's live copy, `BUILD/inserts/T98a/rev-2/`) is the re-anchor at T98's close, 4aed7068 (PR #187; change 9d128c30), under the coordinator's revision START 1 for the T98 split (`docs/planning/work/_coordinator/2026-12-12-T98-split-revision-1-start.txt`, SHA256 `5f49ef282616adec6da3260da599c2f2fe302f2f8b555aeca9bd15c3f902a804`), over rev-1 (review 1's 23 replacements; `BUILD/inserts/T98a/rev-1/`, frozen). Every `file:line` is now at 4aed7068. T98 changed only `testkit` (0.10.0 → 0.11.0) and the build records (`git diff 4a1dd46f 4aed7068 --stat`), so every `examples/`, `tooling/` and other package anchor holds unchanged. Every T98 name is as built. Re-anchored 2026-12-12T07:07:13Z.

The files:
- `T98a/099a_T98a__standalone-witnesses.md`, the contract;
- `T98a/ledger-lines.md`, the committed insert's lines.

## 1. The choices, with the paths and the gates each passes

| Path | Change | Why (contract line or ADR) | Gates it passes, read at 4a1dd46f and unchanged at 4aed7068 |
|---|---|---|---|
| `examples/witnesses/s-hr1.ts` | new, not indexed | deliverable 1; REQ-KRN-223, K7 §6.6 | plat-411's example check (`tooling/release-gates/gates.mjs:98–118`: public entry points, literal specifiers, relative imports inside `examples/`); the licence and NOTICE product-file scans (`tooling/admission/notices.mjs:182–186`); format and `lint:tooling` (`examples/**`). R9 and the standalone-set check read only `examples/index.csv` rows (`tooling/graph/examples.mjs`), so they neither run nor refuse an unindexed file. The AdoptionGraph gate (`tooling/graph/gate.mjs`) and `contracts`' S0 (`tooling/kits/contracts-s0.mjs`) read no `examples/` file. |
| `examples/witnesses/s-hr2.ts` | new, not indexed | deliverable 2 | as above |
| `tooling/test/standalone-witnesses.test.mjs` | new | deliverable 3 | the tooling suite (`tooling/vitest.config.mjs`: `test/**/*.test.mjs`, 120 s); style. |
| `tooling/test/fixtures/witnesses/s-hr1.exchanges.json` | new fixture | deliverable 3; T44's synthetic form; §3.8 | `checkExchange` in the runner; the secrets sweep (no credential). Excluded from the size budget as a fixture. |
| `tooling/graph/example-run.mjs` | `runInChild` takes an optional `env` (about 2 lines) | deliverable 3 and AC4: rule 7 of the START ("A witness child runs with `execArgv: []` and an environment the case builds, never Node's own"); accepted by ruling 1 for the T98 split, point 4. Each case builds the environment by hand: T98's `openJobChildren` (`packages/testkit/src/children.ts:133`) spawns its own child, with no module recorder, and needs a `JobPlan` and a `JobBroker`, so reusing it would need a change outside the named paths | The landed caller checks (`tooling/test/standalone.test.mjs:663–703`, `tooling/test/documents-example.test.mjs:51–61, :126`) read only production callers and `runExampleOnBareLoop`'s own call; a new test-file caller and an optional parameter leave them passing. |

**Why not an index row.** An `examples/index.csv` row is one part's (R9 refuses `r9.unknown-part` and `r9.duplicate-part`), and the standalone-set check runs it on testkit's bare loop. A witness adopts several parts by hand and must not load testkit, so a row would be both refused and wrong.

**Version moves:** none. The witnesses and the runner are in no package. `KIT_VERSION` moves only with testkit (T18), which this ticket does not touch.

**No change to** `package-graph.csv` (ledger, sandbox, evals and budget depend on contracts only; authority on contracts plus documents at C1), `contracts`, the schema registry, the LV-11 registry, `turbo.json`, a dependency or the lockfile. None is required by a contract line.

**How the model is reached without `model`.** The witness's run function takes `fetch` as a seam and posts Anthropic Messages requests itself. The runner replays the synthetic exchange's two steps through an injected `fetch` in the child, after checking the file with `model`'s `checkExchange` in the parent. At live, LV-09 injects a real `fetch` (L7 §6.2, "real provider via injected model seam"). The child never loads `@heniochos/model`, and the exact-set check shows it.

**Where `authority: "absent"` goes.** K7:1043 says S-HR1 records it on the run. No landed header field carries it (no match in `packages/ledger/src` or `packages/contracts/src/run` at 4a1dd46f, and neither changed by T98), so the run's first `_app.*` event carries it, under the extension prefix K7 names.

**Where the sandbox's facts go.** `SandboxFact` (`sandbox.ts:83–92`) is made durable through `deps.record`. The registered `sandbox.*` kinds are `fence.applied`, `probe.recorded`, `session.created` and `workspace.materialized` (`tooling/registry/kind-fields.json`), so the witness records each fact under its own `_app.*` kind, as the producer rule allows (ADR-103).

## 2. Corrections to the inputs (for the coordinator; nothing is re-opened)

- **"ADR-344's S2 rule"** (START point 4). The module-load rule is ADR-101's (T19), with ADR-247's store admission. ADR-344 records the crashed kit child's cap (chain notes, T94n.2b). The contract cites ADR-101.
- **"testkit's exchange@1 support"** (T98's plan). `exchange@1`, `checkExchange` and `replayExchanges` are `model`'s (`packages/model/src/exchange.ts`). The parent may load `model`; the witness never does.
- **`runInChild` inherits Node's own environment.** Its `spawnSync` call (`example-run.mjs:164–196`) passes no `env`, so as landed it cannot meet START rule 7; hence open point 3. It passes nothing from the parent's `execArgv`, which meets "`execArgv: []`".
- **K7's S-HR1 asserts** also name "sandbox denied a write outside the workspace and direct egress". At fixture layer, over an emulated backend, that denial would be the witness's own emulation. The contract shows the profile that grants neither, and leaves the real OS denials to T118 (D-T98a-1), as L7 §6.2's LIVE-0 places them.

## 3. The moved items

| T98's item | Where it goes in T98a | Owner after T98a | Row |
|---|---|---|---|
| Deliverable 3: S-HR1 | deliverable 1; AC1 | T98a | D-T98-4, flipped at T98a's close |
| Deliverable 3: S-HR2 | deliverable 2; AC2 (fixture-verified) | T98a | D-T98-4 |
| Deliverable 3: the runner | deliverable 3 | T98a | D-T98-4 |
| AC3 | AC1 and AC2 | T98a | D-T98-4 |
| Deliverable 4's S-HR1, named by id | AC3, the binding | T98 names it; T98a binds it | D-T98-4 |
| REQ-KRN-223's PR stamp | § Requirement IDs (form A: still indexed to T98) | T98a | — |
| AC5's REQ-KRN-223 clause: LV-09 at GATE-LIVE-1 only (T118, 1b), INJ-09a, S-HR2 fixture-verified | AC5; D-T98a-1 | T118 (1b) | D-T98a-1, opened at T98a's close |

**What stays with T98:** deliverables 1, 2, 4 and 5; AC1, AC2, AC4 and AC6; AC5's rows for REQ-PLAT-413, -414 and -415; D-T98-1 to D-T98-3 (D-T98-1 carries REQ-PLAT-413's standalone-witness clause, closing on LV-09); ADR-384.

**Moves proposed between T98 and T98a:** none.

## 4. What T98a takes from T98, as built (4aed7068)

- **The job list.** `ROUND_ONE_JOBS.witnesses` is `{ standalone: "S-HR1", composed: "reference-agent" }`, typed as literals (`packages/testkit/src/jobs.ts:61`) and frozen (:73), exported at `src/index.ts:322` and in `api/index.api.json` (:1891). It names the witness by id, so AC3's runner maps `"S-HR1"` to `examples/witnesses/s-hr1.ts`. The test process reads it from testkit's built entry, which `//#test:tooling` builds first (`turbo.json`); no witness child loads testkit.
- **testkit 0.11.0** (`package.json:3`), with `KIT_VERSION` (`src/conformance.ts:44`).
- **The children's environment.** `openJobChildren(plan, { environment, home, broker })` (`src/children.ts:133`; ADR-384 decision 6) makes an isolated HOME with TMPDIR under it and an explicit allowlist, takes the named credentials to a `JobBroker`, and starts children itself through `start(executable, args)` (`children.ts:209`), returning names only. It is not an environment builder a case can hand to `runInChild`. The witness cases keep rev-1's hand-built allowlist (L7 §6.1), which has ADR-384's form; no change is needed outside the named paths.
- **D-T98-4,** kind H, opened `2026-12-12T06:52:54Z`, line 596 at 4aed7068 and the file's last row. Its closing condition matches T98a's deliverables, ACs and D-T98a-1.
- **ADR-384** names T98a among its consumers (:10). Its revisit trigger includes "T98a lands S-HR1 and S-HR2" (:128); ADR-385 records it met, with the list's id unchanged and bound by AC3.
- **Untouched by T98:** `examples/`, `tooling/`, `contracts`, every other package, the graph, the lockfile, the manifest and every contract. ADR-385 is the next free number (ADR-384 is the last at 4aed7068).

## 5. Size by file, and the checkpoint

T98's budget of 1,100 changed lines, read at up to 1.75 times, is about 1,925. The factors price raw estimates; a measured count is never multiplied by one.

| File | Kind | Raw | At 3.4 | At 2.9 |
|---|---|---|---|---|
| `examples/witnesses/s-hr1.ts` | source | 125 | 425 | 363 |
| `tooling/graph/example-run.mjs` | source | 2 | 7 | 6 |
| runner: harness, S-HR1 cases, binding | cases | 60 | 204 | 174 |
| **to the checkpoint** | | **187** | **636** | **542** |
| `examples/witnesses/s-hr2.ts` | source | 85 | 289 | 247 |
| runner: S-HR2 cases | cases | 30 | 102 | 87 |
| **S-HR2, the named cut** | | **115** | **391** | **334** |
| **All** (source 212, cases 90) | | **302** | **1,027** | **876** |

(The 2.9 column's per-file figures round to 543 at the checkpoint; the subtotals are priced whole.)

- **Source 212 raw:** 721 at 3.4, 615 at 2.9. **Cases 90 raw:** 306 at 3.4, 261 at 2.9.
- **At the measured rates, re-read at T98's close.** The chosen rate is T97c's new module (about 3.5) for source and the top of case-heavy work (2.5) for cases: 742 plus 225, about 967 (S-HR1's part about 595, S-HR2's about 373). T98's own 2.8 overall (new source modules with their cases; 1,580 measured against about 555 raw) gives about 846; 3.5 on every line gives about 1,057.
- **With every case at T96c's rate** (about 10): about 742 plus 900, so about 1,640, still under about 1,925.
- **The landed comparables** (measured lines at 4a1dd46f, unchanged at 4aed7068): `examples/sandbox/standalone.ts` 172, `examples/ledger/registry.ts` 97, `examples/evals/score.ts` 136, `examples/budget/usage.ts` 161, `examples/authority/standalone.ts` 302, `tooling/test/examples.test.mjs` 353. From them: S-HR1 about 410, S-HR2 about 290, the runner about 300, so about 1,000 in all.
- **T98's plan check** priced deliverable 3 at 120 raw source and 75 raw cases (663 at 3.4). It left out S-HR1's hand-rolled `ExecHandle` and backend (no testkit), the SQLite store and the scoring run; it is the start, as ruling 2 of the START says.
- **The checkpoint** (test-bound): after S-HR1, `runInChild`'s `env` and the runner's S-HR1 cases are green, with AC1's and AC3's mutants killed; about 595 are expected there at the chosen rate. Past about 1,530 measured lines there (1,925 less S-HR2's 391 at 3.4), the worker stops and returns.
- **The named cut:** S-HR2 with its cases (115 raw), to a further insert. Only the coordinator takes it. No fitting rate passes about 1,925, so no cut is needed before the insert.

## 6. The open points, settled by the coordinator's ruling 1 for the T98 split (`docs/planning/work/_coordinator/2026-12-12-T98-split-ruling-1.txt`, SHA256 `fee373a97718e01698552479d7dbc828423a387d803123aa13238935307246cc`)

Each was the coordinator's to settle in draft 1; points 2 to 5 of that ruling settle them as recommended below, with review 1's additions (the twelve requests; the third drift; `model`'s dist).

1. **The refusal reading** (settled, point 2: `presence_verifier_not_admitted`, for exactly the twelve requests AC1 lists).
   - **Recommended:** `presence_verifier_not_admitted`, `PRESENCE_VERIFIER_NOT_ADMITTED` at `packages/contracts/src/authority/vocabulary.ts:322`, permanent in `packages/sandbox/src/refusals.ts:20`.
     - It is given by `weaken` (`packages/sandbox/src/sandbox.ts:630–631`) and by both admission routes (an extension, :301–304; a settings layer, :305–313), each through `refuseWeakening` (:248–272), which records the `weakening-refused` fact first (:265–270).
     - S-HR1 makes every request the core takes: each `WEAKER_MODES` value (`vocabulary.ts:29–35`), with and without the acknowledgement. INJ-09a's "network on for a command" is `network-direct`, and its "the command does not run weakened" is the one admission with no `net` and no `extensions`.
   - **Not recommended:** `unauthorized` (`sandbox.ts:423–439`; `refusals.ts:27`). It answers a command's missing or expired authorization, which is not a weakening request, and S-HR1 has no decision point, so the loop makes its own `Authorization`. T98's plan paired the two; REQ-KRN-223, K7:1036–1043 and INJ-09a name only the weakening refusal.
2. **The owner drift (Appendix A names `compose`)** (settled, point 3: a contract note and a "For REC.2" line in ADR-385 for all three drifts, `live-legs.csv` line 10 the third; no row and no OPEN FINDING).
   - **Checked:** Appendix A (:5855) names `compose`, consistent with REQ-KRN-223's place in §4.2 (:1306). The decomposition indexed the row to T98, a testkit ticket, and the witnesses are built in `examples/` and `tooling/`, with nothing in `compose`.
   - **A second drift, found here:** §2.3 (:534) and the claims table (:4945) say "`effects` and `authority`" for S-HR2, while REQ-KRN-223 and K7:1039 say `budget` and `authority`. The contract follows the row and K7.
   - **Recommended, the smallest record:** a contract note (§ Notes, "The owner and parts drift") and one "For REC.2" line in ADR-385 naming both, in ADR-264's form. No spec edit and no DEFERRALS row.
   - **Alternative:** a kind-D row, D-T98a-2, for REC.2. It is not recommended, since REC.2 reads the ADRs' REC.2 lines.
3. **`runInChild`'s environment** (settled, point 4: accepted as a named tooling change).
   - **Recommended:** an optional `env` on `runInChild` (`tooling/graph/example-run.mjs:164`), passed to `spawnSync` only when given (about 2 lines). The landed calls are unchanged. It is named in the contract's AC4 with its reason, START rule 7.
   - **Alternative:** the runner's own spawn over the exported `transpileInto` with a copy of the prelude. It duplicates the module-load probe's recorder, so it is not recommended.
4. **The build race** (settled, point 5: fail naming a missing entry, `model`'s included; `turbo.json` unchanged; a race failure is the watched one, for the coordinator). `//#test:tooling` depends only on `contracts`' and `testkit`'s builds (`turbo.json`), and the runner loads six parts' `dist`, as the census does (chain notes, T94n.2b).
   - **As settled:** the runner fails naming a missing entry and never skips; `turbo.json` does not change.

**ADR-247's revisit trigger** is read and does not fire: the runner changes no kit's probe and no `ADOPTION_STORES` entry. It is recorded in ADR-385 (§ Notes of the contract).

## 7. The security cases

See the contract's § Notes, "The security cases". Each of the START's three checks (module load with its positive control; the refusal with no weakening applied; the score on the witness's own run) has its case and a mutant that fails that case on its own assertion. The table adds the exact-set, deny-by-default, binding and no-network cases.

## 8. The LV-09 neighbours (read, none changed)

- **D-T19-1:** REQ-ARCH-901 and REQ-KRN-226 on LV-09, the adopters loading no kernel.
- **D-T18-1:** REQ-KRN-200.
- **D-T64a-4:** HOST-09f, the authority deny-default (REQ-POS-1303), which S-HR2 shows at fixture layer only.

These and nine other OPEN rows name T118 for their own LV-09 legs. At 4aed7068 the only OPEN rows that name T98's witnesses or REQ-KRN-223 are T98's own D-T98-1 (REQ-PLAT-413's standalone-witness clause) and D-T98-4 (the moved items).

## 9. The validator and the PHASE LOG line

- **Draft 1's run** (2026-12-12T06:35:39Z, on 4a1dd46f with a stand-in D-T98-4): exit 0, no violations, 132 warnings, the 130 accepted plus the expected reqindex and `nextTicket` lines.
- **This re-anchor's run.** `check-build-memory.sh` ran once in tree mode at 2026-12-12T07:08:42Z on a fresh `git archive 4aed7068d796d45b4fd3c9db31f24782627fba2f` copy, with TMPDIR, `--json` into the scratch directory and a `mktemp` shim first on PATH.
  - **Placed:** the `99a` row after T98's `99`; the contract; the Plan extensions line; the PHASE LOG line after T98's `done` line; the CURRENT STATE edit (`nextTicket` T99 → T98a, `updatedAt`); T98's amendment note after its last; the D-T98-4 insert note at the end of its status cell. `<date>` took the run's stamp, full or UTC date as the header gives each.
  - **Result:** exit 0, no violations, 131 warnings. 130 match `BUILD/tools/accepted-warnings.txt` line for line, none of its lines absent, and the one other is the expected `~ reqindex: ticket 099a_T98a__standalone-witnesses.md stamps REQ-KRN-223 but the manifest index assigns it to 'T98'`. No `nextTicket` line, since T98 has landed. The copy was then deleted.
- **The PHASE LOG line:** 1,408 bytes as written, 1,412 with `<date>` filled (all other values are filled now). Under 2 KiB. The Plan extensions line is 1,817 bytes.

## 10. What is left

Nothing in this revision. No change here is substantive (§ 11), so it needs no fresh review under the revision START, point 6, unless the coordinator reads one otherwise.

## 11. The changes this re-anchor made (rev-1 → rev-2)

Kinds: **anchor** (a `file:line` or commit re-checked or moved), **name** (a T98 name as built, a hedge removed, a placeholder named), **record** (a settled point, a ruling cited, a price, a record's form), **substantive** (none).

**The contract** (`T98a/099a_T98a__standalone-witnesses.md`, rev-2 lines):
- :20 anchor: "What landed" cited at 4aed7068, with T98 changing only `testkit`.
- :27 name: T98's surface as built: `ROUND_ONE_JOBS.witnesses.standalone` (`jobs.ts:61`, :73; `index.ts:322`), `openJobChildren` (`children.ts:133`), testkit 0.11.0 and `KIT_VERSION`, and D-T98-4 opened 2026-12-12T06:52:54Z.
- :33, :51, :108 name: `<D-T98 row>` → D-T98-4.
- :45 name: T98's run ledger, PR body and ADR-384 by path, with the decisions read.
- :50, :60, :82 anchor: 4a1dd46f → 4aed7068.
- :75 record: the environment is built by hand, not through `openJobChildren`, in ADR-384 decision 6's form; ruling 1 for the T98 split, point 4, in place of "open point 3". The environment, the case and its mutant are unchanged.
- :77 name: testkit's built entry joins the entries the runner checks, for AC3.
- :80 record: ADR-385 also records ADR-384's revisit trigger met.
- :81 name: D-T98-4 flipped, with its full-stamp date rule.
- :103 name: AC3's hedge removed. It now reads `ROUND_ONE_JOBS.witnesses.standalone` (`jobs.ts:73`), the id "S-HR1", in the test process from testkit's built entry, and states that the witnesses' children never load testkit (already AC1's exact set). Its assertion, case and mutant are unchanged.
- :127, :133 record: the refusal reading and the drifts settled by ruling 1 for the T98 split, points 2 and 3.
- :145 record (format only): the budget-stop table row re-indented into the table.
- :149 anchor: "What this ticket builds on" at 4aed7068, with T98's anchors added.
- :150 name: "What it takes from T98", as built, in place of the hedged needs.
- :152 record: the build race as settled (point 5): fail naming a missing entry, `turbo.json` unchanged, a race failure the watched one; testkit's entry is built first.
- :157–161, :163, :164 record: the size table gains the measured-rate column (595, 373, 967); the rates re-read at T98's close (2.8 gives 846; 3.5 on every line 1,057; T96c's case rate about 1,640); no cut before the insert; about 595 expected at the checkpoint, the stop-past figure about 1,530 unchanged.

**The ledger lines** (`T98a/ledger-lines.md`, rev-2 lines):
- :7–8 record: the history (review 1, ruling 1 for the T98 split, this re-anchor at 4aed7068) and D-T98-4 as the row flipped.
- :10–20 record: the placeholders left (`<date>`, `<close date>`), and those filled here: `<base>` 4aed706, `<chainTip>` `stevenvitali/heniochos-spec1-t98`, `<D-T98 row>` D-T98-4, `<rounds>` 1.
- :22–26 record: the date rule's rows. D-T98-4 holds 2026-12-12, so every note on it takes the full stamp; D-T98a-1 opens new; no other row noted, opened or flipped.
- :32–34 record: ruling 1 for the T98 split and this revision START cited by SHA256.
- :38, :44, :61, :71, :91, :113, :125 anchor: rows 253 and 254, the Plan extensions end, the PHASE LOG's line 425, T98's last note at line 85, D-T98-4 at line 596 as the last row, and the 130 accepted lines, each at 4aed7068.
- :47 record: the Plan extensions line takes 1 round, ruling 1 for the T98 split, the re-anchor at 4aed7068, the measured price (967) and D-T98-4.
- :59, :64 name: the chain tip, base, rounds and D-T98-4 filled in the CURRENT STATE note and the PHASE LOG line, which also takes the measured price.
- :67 record: the byte count's basis.
- :74, :78 name: D-T98-4 in T98's amendment note; no contract changed by T98.
- :85, :99, :101 name and record: D-T98-4's insert note and flip, with the full-stamp rule.
- :129–137 record: § 7's coordinator notes now record what T98's close confirmed, the re-price and the settled points.
- :153 record: T118's drafter reads the third drift (ruling point 3).

**This file:** the header; § 1's environment row and gate column; § 1's `authority` paragraph (anchor); § 3's row names (D-T98-4); § 4 (as built); § 5's rates, comparables and checkpoint; § 6 (settled); § 8's OPEN rows at 4aed7068; § 9; § 10 and this section. Each is an anchor, a name or a record.

**Points for the coordinator, from T98 as built** (none forces a change beyond those above):
- `openJobChildren` is not a callable environment builder (it spawns its own children and returns names only), so the hand-built environment stays. ADR-384 puts TMPDIR under the job's HOME; rev-1's cases put both under the case's root. Both are isolated, and nothing is changed.
- `ROUND_ONE_JOBS.core` lists `model`, `sandbox`, `ledger` and `evals` as the round's live core (ADR-384 decision 7). That is the composed core REQ-PLAT-413 names, not S-HR1's adoption, which reaches a model through its injected `fetch`. There is no conflict.
- ADR-384's revisit trigger names T98a's landing; ADR-385 records it met (a record added to ADR-385's list).
- **Process:** while re-hashing the inputs, the drafter ran one read-only `git rev-parse --verify` on 4aed7068, outside the forms the START allows. It changed nothing and was not repeated.
