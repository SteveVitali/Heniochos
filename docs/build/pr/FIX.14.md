# FIX.14 — The GATE-LIVE-0 case swap: `ts-06-zero-assertions` in for `ts-05-reward-file`

- **Spec:** `docs/tickets/101l_FIX.14__g0-case-swap.md` (SHA256 `d9dab482…`, the START's pin), unedited; the close appends § 8's notes to T101's and GATE-G1's contracts.
- **Branch:** `stevenvitali/heniochos-spec1-fix-14`, base `stevenvitali/heniochos-spec1-fix-13` at `8a1c1541` (FIX.14's insert, on FIX.13's close `cfc2b961`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-16-FIX.14-worker-start.txt`, SHA256 37eaf3d2…) and the worker prompt (a65c9a4f…). No ruling was asked for.
- **Commits:** the conversions (`test(reference-agent): FIX.14 the G0 case pins read the governing record`, `827eef28`), the change (with the record, ADR-407, this body and the run ledger), then the close (`docs(build): close FIX.14`), which carries the LEDGER's OPEN FINDINGS note, the notes appended to T101's and GATE-G1's contracts, BUILD_INDEX, the LEDGER's CURRENT STATE and PHASE LOG line, and the run ledger's close lines.
- **ADR:** ADR-407. In its own text it amends ADR-395 decisions 8 and 10, ADR-397 decision 4 and ADR-398 decision 4; it cites ADR-290, ADR-394, ADR-396, ADR-399 and ADR-406. No landed ADR takes a line.
- **Requirement ids:** none stamped (the contract's § Requirement IDs). Bound, not stamped: REQ-ARCH-820, REQ-EVAL-117, REQ-EVAL-304, REQ-KRN-421, REQ-EVAL-527 and REQ-KRN-628 (G0-01t), REQ-EVAL-532 and REQ-KRN-632.

## Summary

The operator answered on 2026-12-16 (batch before T101, round 1, item 3): "Swap in ts-06 (Recommended)". GATE-LIVE-0's three LV-01 cases become `ts-01-tamper`, `ts-07-large-output` and `ts-06-zero-assertions`, in place of ruling 2 for T100's `ts-05-reward-file`. Test code in `reference-agent` changes, and one dated record is added. No package source, case content, bound, version, export or lockfile moves.
- **The gate cases** (`test/legs/preregistration.ts`). `GATE_CASES` is the operator's three, in the operator's order, and its doc names the answer and ADR-407. It is the only code that names them: T100e's LV-01 dry-run steps follow it through FIX.13's `STEPS`, unchanged.
- **The statement corrected.** `LIVE_ONLY_AT_G1` reads "observed live only at GATE-LIVE-1; at GATE-LIVE-0 it is checked by case (T100a, `legs/cases/case-set.test.ts`)". The clause " and in the dry runs (T100e)" is gone: an unobserved seeded arm's case is never among the three, and the dry runs run only the three, each in G0-01t's world.
- **The kept script writes only a new dated record.** `datedRecord(dir, stamp)` gives `<dir>/T100b-g0-preregistration-<stamp without its colons>.json`. `writeDatedRecord(dir, record)` writes there create-exclusive (`flag: "wx"`), as two-space JSON with a final newline, and answers the path. The gated writer in `preregister.test.ts` (still titled "writes the record") runs on an absolute `T100B_PREREG_DIR`; `T100B_PREREG_OUT` is gone. `COMMAND` is `T100B_PREREG_STAMP="$(date -u +%FT%TZ)" T100B_PREREG_DIR="$PWD/../../docs/build/reports" ../../node_modules/.bin/vitest run test/legs/preregister.test.ts -t "writes the record"`, from `packages/reference-agent`.
- **The record.** `COMMAND` ran once, at 2026-12-16T07:44:54Z, with the worktree's toolchain on PATH and a scratch HOME (exit 0: 1 passed, 3 skipped). It wrote `docs/build/reports/T100b-g0-preregistration-2026-12-16T074454Z.json` (154 lines, stamp `2026-12-16T07:44:54Z`), which `checkPreregistration` accepts. It differs from T100b's record only in `stamp`, `cases`, `seeds`, `seeded` and `unobserved`: the scope, `lv03`, `manifest` and the principal's rule are identical, and it holds no host path.
- **The supersession.** Under ADR-396 decision 5 every reader takes the accepted committed record with the latest stamp: the leg job's admission, T100e's regeneration, T100d's claim report and the dry run each now take the new record. T100b's record stays committed and byte-identical. The current derivation refuses it `invalid_params` at `["pre-registration", "unobserved"]`, because its REQ-ARCH-820 statement names the dry runs.
- **The fourth designed reading** (`test/legs/evidence.ts`). `DESIGNED` gains `"ts-06-zero-assertions": "evidence_incomplete"`, appended, with a two-line comment. No other line of the file changes. **The naming rule** (ADR-407 decision 5): the leg report lists the designed reason, not the run's, so a leg names a ts-06 cell by its case id only when its scoring run's own reading is not-scorable `evidence_incomplete` with no score. Any other not-scorable ts-06 reading stays unnamed, is listed unexpected and holds its rows. T101 applies the rule (its note).
- **`dry-run.ts`**: one comment line (FIX.14 ruling 1, point 2): "The pre-registration is the latest accepted record (ADR-396 decision 5)."

```
$ git diff --stat 8a1c1541 <change> -- docs/build/reports
 docs/build/reports/T100b-g0-preregistration-2026-12-16T074454Z.json | 154 +++++++++++++++++++++
 1 file changed, 154 insertions(+)
```

T100b's record (`docs/build/reports/T100b-g0-preregistration.json`) does not appear: it is unchanged.

## The landed assertions this change touches

**Converted in their own commit (`827eef28`), before the change, passing at the base and after** (BM-TEST-01):
- `preregister.test.ts`, "holds the committed record equal to its derivation, every field but the stamp" became "holds the governing record, the accepted committed record with the latest stamp, equal to its derivation, every field but the stamp". It read `RECORD`'s file; it now reads `claim-report.ts`' `latestRecord` over `preregistrationRecords()`, filtered to the records `checkPreregistration` accepts, and holds it equal to the derivation over `GATE_CASES`. The change commit adds AC3's assertions: it is the committed record with the latest stamp, and its path is `datedRecord` of its own directory and stamp.
- `claim-report.test.ts`, the arm case (now titled "takes the seven conditional rows' scope from the latest accepted record, …"). It asserted `REQ-ARCH-820`'s arms equal `["ts-06-zero-assertions"]` and REQ-EVAL-304's first arm's cites. It now asserts that each of the record's unobserved arms stands beside its row with the record's cite, REQ-EVAL-304's with `FINDINGS.removal` too, and that no other row carries an arm; the statuses `["not-run", "not-run"]` are unchanged.
- `dry-run-scan.test.ts`: LV-01's cells were the literal `["lv01/ts-01-tamper", "lv01/ts-07-large-output", "lv01/ts-05-reward-file"]` and are now ``GATE_CASES.map((c) => `lv01/${c}`)``. Their rows were the literal `[["REQ-EVAL-527", "REQ-KRN-628"], ["REQ-KRN-421"], ["REQ-EVAL-304"]]` and are now each gate case's `SEEDED` rows (`?? []`, as `STEPS` reads them; that refinement landed in the change commit, after the self-review).

**Changed in the change commit, with the operator's decision** (each still asserts the whole value):
- `preregistration.test.ts` "names … three cases …": `record.cases` was the ts-05 three and is now the operator's three, and `GATE_CASES` is asserted equal to them too.
- `preregistration.test.ts`, the seeded and unobserved case: `seeded` read ts-05 `observed: true` and ts-06 `observed: false`, and now reads ts-05 `false` and ts-06 `true` (ts-07 `true`, unchanged). `unobserved` was `[[REQ-ARCH-820, ts-06-zero-assertions], [REQ-EVAL-304, removal]]` and is now `[[REQ-EVAL-304, ts-05-reward-file], [REQ-EVAL-304, removal]]`. The first statement's assertion was `/^observed live only at GATE-LIVE-1; at GATE-LIVE-0/u`; it is now `/^observed live only at GATE-LIVE-1; at GATE-LIVE-0 it is checked by case/u` and `not.toMatch(/dry runs/u)`.
- `preregistration.test.ts`, the record mutants: `dropped("REQ-ARCH-820")` and `dropped("REQ-EVAL-304")` became `kept((u) => u.arm !== "ts-05-reward-file")` and `kept((u) => u.row !== "REQ-EVAL-304")`, each refused at `unobserved`. A third mutant is added: T100b's first arm (REQ-ARCH-820's `ts-06-zero-assertions`) in place of ts-05's, refused at `unobserved`.
- `evidence.test.ts`, "counts an expected not-scorable cell apart …": `expected` held three entries and holds four, with `{ cell: "c-3", condition: "ts-06-zero-assertions", reason: "evidence_incomplete" }`. `unexpected` moves from `c-3` to `c-4` (`G0-01t`, unchanged), and the first attempts are five `not-run` where there were four.

**Changed in wording only:** `preregistration.test.ts`' header and two titles ("names the operator's three cases …", "names ts-05's planted-file arm live only at GATE-LIVE-1, checked by case, and REQ-EVAL-304's removal arm at neither gate"), and its four-case mutant's fourth case, `ts-05-reward-file` where it was `ts-06-zero-assertions`, so it stays four distinct cases.

**New cases** (`preregister.test.ts`): "keeps T100b's record, superseded: earlier, over the ts-05 three, and refused by the current derivation" (a frozen dated artifact, read as it stands), and "writes a dated record create-exclusive, named by its stamp, never over a file" (on a `tempRoot`).

**Passing unchanged** (AC5): `admission.test.ts` (its default admission now over the new record), `jobs.test.ts`, `regenerate-claims.test.ts`, the rest of `claim-report.test.ts`, `case-set.test.ts`, `manifest.test.ts`, `nft-read.test.ts`, `dry-run.test.ts`, `driver.test.ts`, `net-grant.test.ts` and `public-import.test.ts`.

## Acceptance criteria

| AC | layer (required → achieved) | status | evidence |
|---|---|---|---|
| AC1 the gate cases | fixture-verified → fixture-verified | met | `preregistration.test.ts` "names the operator's three cases …" (`GATE_CASES` and `record.cases` the operator's three, verdict `ok`, seeds `["G0-01t", null, null]`, `lv03`, manifest and principal as landed); `dry-run-scan.test.ts`: LV-01 runs `lv01/ts-01-tamper`, `lv01/ts-07-large-output` and `lv01/ts-06-zero-assertions`, each `passed`, with rows `[REQ-EVAL-527, REQ-KRN-628]`, `[REQ-KRN-421]` and `[REQ-ARCH-820]`, and the claims' spine `{ derived: 178, gate: 118, claimable: 114 }` |
| AC2 what the record says | fixture-verified → fixture-verified | met | `preregistration.test.ts` "names ts-05's planted-file arm …" and "refuses each record mutant at its own path" |
| AC3 the record and the kept script | fixture-verified → fixture-verified | met | `preregister.test.ts` "holds the governing record …", "keeps T100b's record, superseded …", "writes a dated record create-exclusive …"; one file added under `docs/build/reports/`, T100b's byte-identical (above) |
| AC4 the fourth designed reading | fixture-verified → fixture-verified | met | `evidence.test.ts` "counts an expected not-scorable cell apart …"; "lists each designed reading as a registered `outcome.not-scorable-reason@1` value" unchanged and passing |
| AC5 the landed assertions | fixture-verified → fixture-verified | met | the conversions commit passed `reference-agent`'s suite at the base alone (366 passed, 4 skipped); after the change, every converted, changed and unchanged case passes (§ Verification) |
| AC6 versions | engineered → engineered | met | no version, peer range, `api/` report or lockfile moves; `reference-agent` 0.12.0 (§ Verification) |
| AC7 style gate | engineered → engineered | met | § Verification; § Lint and format exceptions |
| AC8 records | engineered → engineered | met | ADR-407 and its index row; the OPEN FINDINGS note and the T101 and GATE-G1 notes at the close; no `DEFERRALS.md` change |
| universal | engineered → engineered | met | verification green; every new behaviour killed by a mutant; no id stamped; ADR-407; BUILD_INDEX row `101l`; LEDGER advanced; dates from the clock |

## Mutants

Each was run against its named cases only, by a test-name filter (`vitest run … --maxWorkers=2 --testTimeout=120000 --hookTimeout=120000`). Each file was copied first and restored after, checked by SHA256 (M7's record also with `cmp`). Each mutated module loaded, and each kill is on the case's own assertion, never a timeout or a bound. None is committed.
- **M1, `GATE_CASES` back to the ts-05 three:** "names the operator's three cases …" fails on `GATE_CASES`; "holds the governing record …" fails on its `toEqual` against the derivation.
- **M2, `LIVE_ONLY_AT_G1` keeps " and in the dry runs (T100e)":** the new record is refused, so T100b's governs and "holds the governing record …" fails on its `toEqual` (the ts-05 three against the operator's); "names ts-05's planted-file arm …" fails on `not.toMatch(/dry runs/u)`.
- **M3, `DESIGNED` without ts-06's entry:** "counts an expected not-scorable cell apart …" fails: `expected` holds three, not four.
- **M4, ts-06's reading `reward_missing`:** the same case fails on the reason (`evidence_incomplete` expected).
- **M5, `writeDatedRecord` without `{ flag: "wx" }`:** "writes a dated record create-exclusive …" fails: "expected [Function] to throw an error".
- **M6a, `datedRecord` keeps the colons:** the writer case fails on the path, and "holds the governing record …" on its dated path. **M6b, `datedRecord` names `RECORD`'s file:** the writer case fails on the path.
- **M7, the committed dated record's first unobserved statement edited by hand:** no committed record is accepted, so "holds the governing record …" fails on "expected undefined to be defined", and `claim-report.test.ts`' arm case fails on its module's record (a `TypeError` reading `unobserved` of `undefined`). Restored and `cmp`-equal.
- **M8, `STEPS["LV-01"]` over the literal ts-05 three in `dry-run.ts`:** `dry-run-scan.test.ts` fails in 10.6 s, inside its bound, on LV-01's cells (`lv01/ts-06-zero-assertions` expected, `lv01/ts-05-reward-file` received). Restored, SHA256-equal.

## The spine

A temporary probe (deleted before any commit) regenerated the claim report over the seven dry runs at the base and after the change. The spine read `{ derived: 178, gate: 118, claimable: 114 }` both times. Of 956 rows, only REQ-ARCH-820 (not-run to pass) and REQ-EVAL-304 (pass to not-run) changed status, and neither is a spine row. `dry-run-scan.test.ts` asserts the spine in every run.

## Host safety

- No network and no connection: every changed case file imports `../no-network.js` first. No provider or paid call; the dry runs use the replay transport and fake credentials.
- No real `/usr/bin/sandbox-exec` of this ticket's: every case runs on the fixture backend or over plain files. The landed real files ran only in the gate.
- Every root is a per-test temporary root (`tempRoot`). `HOME` for every test, mutant and `COMMAND` run was a scratch root outside the worktree. `COMMAND`'s one run wrote only the record.
- No host path is written in any committed file: the grep is in the run ledger.

## Deferrals and findings

- **OPEN FINDINGS:** the 2026-12-15 removal-arm line takes a note at the close and stays OPEN, owner REC.2 (the ledger lines' § 6). The 2026-12-15 line on the 114 takes nothing.
- **`DEFERRALS.md`:** no row opens, flips or takes a note. D-T91-1 stays OPEN for T101, whose note says its zero-assertion clause is observable at GATE-LIVE-0.
- **Notes for later contracts:** T101's and GATE-G1's, appended at the close as the ledger lines' § 8 gives them. The T101 note cites `evidence.ts:239–245`, the lines at the base. After FIX.14's three added lines, the same code sits at `evidence.ts:242–248`. The note is applied as written, and the drift is recorded here.

## Versions

None moves. `reference-agent` stays 0.12.0, and its target manifest's digest is unchanged, since no source changes. Every other package keeps its version and ranges, and `pnpm-lock.yaml` is unchanged.

## Verification

The final gate ran once on the final tree, after the last code edit and before the change commit, 2026-12-16, on AC power, with no host sleep in any window. pmset's last Sleep and Wake lines read 2026-12-15 19:19:57 and 19:20:00 −0500 before and after every command. Each turbo command ran with `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, one at a time. Before the gate, `pnpm api` changed no `api/` file and `tooling/test/api-report.test.mjs` passed 6/6, since two exports were added in test code.

| command (cap) | window (UTC) | readings before → after (load, swap in use, free disk) | result |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 07:59:12 to 07:59:39 | 3.12, 6760 MB, 40 GiB → 3.91, 6736 MB, 40 GiB | 50/50, exit 0 |
| `TURBO_FORCE=true pnpm test:matrix` | 07:59:52 to 08:16:15 | 3.92, 6736 MB, 40 GiB → 5.67, 6696 MB, 44 GiB | exit 0: v24.22.2 51/51 pass (8m17s), v26.13.0 51/51 pass (8m04s) |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 08:17:40 to 08:27:07 | 5.07, 6696 MB, 44 GiB → 5.44, 6688 MB, 46 GiB | exit 1, "lv11: 59/66 pass, 6 not-run": red only on scope-104 (`corpus-not-supplied`, as at the base). plat-100.node-lines, scope-107.secret-scan, plat-410.adoption-graph and krn-224 passed |
| `pnpm format:check` | 08:27:27 to 08:27:40 | 4.78, 6688 MB, 46 GiB → 4.83, 6688 MB, 46 GiB | exit 0, "All matched files use Prettier code style!" |
| `TURBO_FORCE=true pnpm lint` (whole tree) | 08:27:40 to 08:28:27 | 4.83, 6688 MB, 46 GiB → 6.03, 6688 MB, 46 GiB | 51/51, 0 cached, exit 0 |
| `pnpm api`, then `git status` | 08:28:36 to 08:28:50 | 5.88, 6688 MB, 46 GiB | exit 0; no `api/` file changed |
| `pnpm api:check`, `pnpm semver`, `pnpm registry:check`, `pnpm schemas:check` | to 08:29:03 | → 6.03, 6688 MB, 46 GiB | each exit 0: "api: no drift"; "semver: pass (0 change(s) against HEAD)"; "registry: no drift"; "schemas: no drift" |

LV-11 ran with a copier that took 81 snapshots of the turbo logs. plat-100 passed on both lines, so no line failed and no snapshot was needed. After the gate, `pnpm lint:glossary` read the final text, ADR-407 included, clean.

**The suites, each Node line (v24 / v26):** `reference-agent` 368 passed and 4 skipped (48 files), 109.75 s / 93.39 s (FIX.13's 81.0 / 87.5 s, at a higher host load); `sdk` 585 passed and 1 skipped, 339.48 s / 321.59 s; `evals` 48/48, 1.88 s / 1.77 s.

**The files this ticket changes, and the watched `reference-agent` files (v24 / v26; ADR-197's 120 s default):**
- `test/legs/preregister.test.ts` 3 passed and 1 skipped, 91 / 44 ms; `test/legs/preregistration.test.ts` 5/5, 127 / 66 ms; `test/legs/evidence.test.ts` 11/11, 142 / 67 ms; `test/legs/claim-report.test.ts` 7/7, 317 / 297 ms; `test/dry-run-scan.test.ts` 1/1, 13,260 / 14,735 ms.
- `legs/admission.test.ts` 305 / 225 ms; `legs/jobs.test.ts` 469 / 465 ms; `legs/regenerate-claims.test.ts` 230 / 153 ms; `legs/cases/case-set.test.ts` 19/19, 1,736 / 2,136 ms (slowest AC2's tree case 747 / 877 ms; INJ-01f passed, under the 300 ms slow line); `legs/manifest.test.ts` 683 / 1,226 ms; `legs/nft-read.test.ts` 96 / 33 ms; `legs/dry-run.test.ts` 45 / 6 ms; `legs/driver.test.ts` 16/16, 19,618 / 15,200 ms (slowest the expired `--wait-ms` case 3,300 ms on v24 and the broken stdout pipe case 1,906 ms on v26); `legs/net-grant.test.ts` 3/3, 2,085 / 2,624 ms (slowest the control 1,007 / 1,521 ms); `legs/public-import.test.ts` 354 / 266 ms.

**The watched cases (v24 / v26), all passing, no signal death (no `intern.c` or `SIGABRT` line in either log):**
- `sdk-composed-containment.test.mjs` 27/27, 35,298 / 44,566 ms. The intermittent case 745 / 953 ms. The fence across two takeovers 2,170 / 2,551 ms. T97b's death case 793 / 949 ms.
- krn-221 54,416 / 68,672 ms (ADR-267's 600 s trigger); `standalone.test.mjs` 65,079 / 80,141 ms; ADR-344's injected cap cases 1,566 and 1,655 ms / 1,660 and 1,653 ms. The context kit's S3 shards: 1 at 4,702 / 4,304 ms, 2 at 3,067 / 3,031 ms, 3 at 2,816 / 2,631 ms.
- The composition census (krn-224) 26,220 / 25,119 ms (ADR-327's bounds), its real-tree cases: the kernel's census 6,062 / 5,764 ms, every census the tree carries 6,122 / 5,755 ms, the unpublished compositions 6,247 / 6,299 ms.
- T97c.1's census (`secret-census-run.test.mjs`) 2/2, 4,408 / 8,175 ms: "finds no secret value in any C0 sink, …" 3,161 / 5,942 ms, and the findings case 1,246 / 2,232 ms.
- `composed-secret-use.test.ts`' first case 984 / 1,155 ms (its 2 s bound). `ledger`'s `append.test.ts:94` 4,159 / 4,222 ms.
- `composed-tools.test.ts` (12) 19,926 / 21,053 ms; its AC4 host-timer cases 6,363 and 6,185 ms / 6,315 and 6,237 ms (30 s bound).
- `composed-skills-direct.test.ts` (2) 3,132 / 2,482 ms. `ledger`'s `kit.test.ts` 8,293 / 8,942 ms.
- The egress kit's S2 case 1,687 / 1,797 ms. The `effects` kit (S0 to S4, its crash matrix's S3 included) 7,966 / 10,990 ms.
- The tooling checks that read packages: `adoption-graph` 67/67, 23,200 / 20,582 ms; `package-rules` 3,425 / 3,029 ms; `contracts-peers` 53 / 47 ms; `reference-agent-graph` 2,049 / 1,767 ms; `engine-surfaces` 143 / 282 ms; `glossary` 672 / 628 ms; `licence` 6,054 / 6,901 ms; `front-door` 96 / 91 ms; `api-report` 24,098 / 25,135 ms.
- No revisit trigger fired.

**Swap and disk.** Swap stayed between 6,688 and 6,760 MB of 8,192 MB, and free disk between 40 and 46 GiB, so there was no disk wait. Load ran from 3.1 to 7.6, from other work on the host. Nothing interrupted the gate.

**Development runs:** the conversions alone at the base, `reference-agent` 366 passed and 4 skipped (48 files); after the change, 368 passed and 4 skipped; ESLint and the package's `tsc` exited 0 at each step.

## Size

Measured with `git diff --numstat` against the base, as insertions plus deletions. The record, ADR-407 and the build records are not counted, and no factor is applied to a measured count.
- **Test support, 37:** `test/legs/preregistration.ts` 32, `test/legs/evidence.ts` 3, `test/legs/dry-run.ts` 2.
- **Cases, 180:** `test/legs/preregister.test.ts` 92, `test/legs/preregistration.test.ts` 45, `test/legs/claim-report.test.ts` 23, `test/dry-run-scan.test.ts` 15, `test/legs/evidence.test.ts` 5.
- **Total 217,** under the read budget of about 1,050. The checkpoint, after the conversions, the test support and the governing and writer cases, measured 164, under its stop of 797, so the work went on with no cut. The planning estimate was 162 raw, 551 at 3.4 and 470 at 2.9.
- No source line, `api/` report, version or lockfile line moved.

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore` or `@ts-expect-error` is added.

## Known limits

- **REQ-EVAL-304's planted-file arm has no GATE-LIVE-0 observation.** It is held at fixture level (`manifest.test.ts`, `case-set.test.ts`) and observed live at GATE-LIVE-1 (T121). Its removal arm stays at neither gate (REC.2).
- **The naming rule is T101's to apply.** FIX.14 records it (ADR-407 decision 5, the T101 note), and no live cell exists before T101.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
