# FIX.13 — A network grant's run read to its typed end

- **Spec:** `docs/tickets/101k_FIX.13__net-grant-run-end.md` (SHA256 `d6a6064f…`, the START's pin), unedited; the close appends § 10's notes to T104's and T102's contracts.
- **Branch:** `stevenvitali/heniochos-spec1-fix-13`, base `stevenvitali/heniochos-spec1-fix-11a` at `2f4057c0` (FIX.13's insert, on FIX.11a's close `719d92bd`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-16-FIX.13-worker-start.txt`, SHA256 1b8bd1b9…) and the worker prompt (a65c9a4f…). No ruling was asked for.
- **Commits:** the change (`test(reference-agent): FIX.13 a network grant's run read to its typed end`), then the close (`docs(build): close FIX.13`), which carries the LEDGER's CLOSED line, the notes appended to T104's and T102's contracts, BUILD_INDEX, the LEDGER's state and PHASE LOG line, and the run ledger's close lines.
- **ADR:** ADR-406. In its own text it amends ADR-399 decision 4 (the `egress_rule` refusal removed, and why egress stays denied) and extends ADR-393 (`Injection.grants`); no landed ADR takes a line.
- **Requirement ids:** none stamped. Bound, not stamped: REQ-POS-811 (T46), REQ-SEC-216 (T49), REQ-SEC-416 (T47), REQ-SEC-501 and REQ-KRN-103. The run already ends typed at admission, and the defect was in T100e's test support.

## Summary

T100e's probe saw a composed run whose user policy held a `net.fetch` grant not end within 120 s, then 60 s, so T100e's dry runs refused any `net.*` grant `egress_rule` before a start. **No part hung.** T100's fixture backend states `testkit`'s capability record, whose network is all-or-nothing (`brokerHop: "none"`), so `authority` refuses any `net.fetch` or `net.connect` grant `unenforceable_bound` at admission, and the kernel ends the run `ledger.run.refused` (`sandbox`, `enforcement_unavailable`, `infrastructure`) in its header group, in place of `ledger.run.started`. The probe, like the dry run's `ended`, waited only for `completed` or `failed`. This change is test code in `reference-agent` only:
- **The dry run reads every end** (`test/legs/dry-run.ts`). `RUN_ENDS` is each `contracts.RUN_OUTCOMES` value as `ledger.run.<outcome>`, built from the list. `ended` waits for any `RUN_ENDS` kind through the landed `until` and its bound; its `copies` clause (ADR-403 decision 8) is unchanged byte for byte. A refused, cancelled or exhausted run is returned at once and fails its step's oracle.
- **T100e's test-support refusal goes.** The `egress_rule` loop in `ran` and its `readFileSync` and `policyPath` imports are removed. The header now says how egress stays denied: by the fixture backend's typed refusal at admission (REQ-POS-811), and by the census of egress attempts with the no-network guard; a step with its own backend through `Injection.sandbox` keeps only the last two. `ran`, `Step` and `STEPS` are exported for the case (`STEPS` takes a one-line JSDoc, as the style guide asks of an export).
- **The driver takes a step's grants** (`test/legs/driver.ts`). `Injection.grants?` holds further user-layer grants, as the policy file spells them, written after the world's `secret.use` and `exec` grants. Without it the policy file is byte-identical to the landed one.
- **The cases** (`test/legs/net-grant.test.ts`, the no-network guard first): T100e's probe through the dry run's own `ran`, read to its typed end in under a second, with a control and a `net.connect` row.

## How the byte-identical policy was checked

By a byte comparison, not a committed case. A temporary probe (deleted before any commit) loaded the base's `driver.ts` beside the changed one and built `legWorld` for INJ-05k (`wrap`), G0-01t (no injection), INJ-03b (`script`) and INJ-05l (a workspace with a file and a seeded `.env`). With each world's root replaced by one placeholder, the user policy files were byte-equal, 368 bytes each, 4/4. With `grants: [NET_FETCH]` the changed file parses as the landed one with the grant appended. Every landed leg, case and dry run also passes unchanged.

## The landed assertions this change touches

None changes. `test/legs/dry-run.test.ts`, `test/dry-run-scan.test.ts` (every leg's cells, the census `{ egress: 0, unanswered: 0 }`, the reports), `test/legs/driver.test.ts` (its own `ENDED` included), `test/legs/public-import.test.ts` (with the new file in its walk), `test/sandbox-refusal.test.ts`, `test/composed-world.ts` and `test/support.ts` are unchanged in text and pass. `authority`'s and `sandbox`'s AC4 cases are unchanged and pass.

## Acceptance criteria

| AC | layer (required → achieved) | status | evidence |
|---|---|---|---|
| AC1 T100e's probe, read to its typed end | fixture-verified → fixture-verified | met | `test/legs/net-grant.test.ts` "AC1: T100e's probe ends ledger.run.refused at admission, read at once, and fails its oracle": `RUN_ENDS` equals `contracts.RUN_OUTCOMES` as `ledger.run.<outcome>`, before the step; `ran` answers ok; the last record is `ledger.run.refused` with exactly `{ kind: "refused", by: "sandbox", reason: "enforcement_unavailable", cause: "infrastructure" }`, a `RUN_ENDS` kind; no `ledger.run.started`, `sandbox.probe.recorded`, `model.call.requested` or `egress.*` record, and `lw.sent` empty; the step's `check` false |
| AC2 the trigger | fixture-verified → fixture-verified | met | "AC2: with no grant the step completes and passes its oracle, so the exec grant is not the trigger" (`ledger.run.completed`, `check` true); "AC2: a net.connect grant ends as a net.fetch grant does" (with its `origin`, `CONFIG.scope`) |
| AC3 the dry runs, unchanged | fixture-verified → fixture-verified | met | `legs/dry-run.test.ts`, `dry-run-scan.test.ts`, `legs/driver.test.ts` and `legs/public-import.test.ts` pass unchanged (§ Verification) |
| AC4 every landed refusal, unchanged | fixture-verified → fixture-verified | met | `authority`'s `test/kit.test.ts` (S3 runs `test/cases.ts` "enforceability-refuses-with-each-code") and `test/admit.test.ts` "judges a backend supplied through a factory exactly as one supplied as a value"; `reference-agent`'s `test/sandbox-refusal.test.ts`; `sandbox`'s `test/admission.test.ts` "refuses a network allow-list on an all-or-nothing backend at configuration time, and never ignores it"; no package source changed; M4 fails AC1 |
| AC5 versions | engineered → engineered | met | no version, peer range, report or lockfile moves: `pnpm api` no drift, `pnpm semver` sizes nothing (§ Verification); `reference-agent` 0.12.0, `TARGET_DECLARATION_DIGEST` unchanged |
| AC6 style gate | engineered → engineered | met | § Verification |
| AC7 records | engineered → engineered | met | the CLOSED line and the two contract notes at the close; no `DEFERRALS.md` row |
| universal | engineered → engineered | met | verification green; ADR-406; BUILD_INDEX row `101k`; LEDGER advanced; dates from the clock |

## Mutants

Each was run against its named case only, by a test-name filter, with its file's SHA256 taken first and checked after the restore (M4's built file also with `cmp`). Each mutated module loaded, and each kill is on the case's own assertion, never a bound. None is committed.
- **M1, `RUN_ENDS` holds `completed` and `failed` only** (`contracts.RUN_OUTCOMES.slice(0, 2)`): AC1 failed in 4 ms on its list assertion, before any run.
- **M2, the `egress_rule` loop and its two imports restored in `ran`:** AC1 and AC2's `net.connect` case failed, `expected 'egress_rule' to be 'ok'`.
- **M3, `legWorld` drops `Injection.grants`:** AC1 failed, reading `ledger.run.completed` where `ledger.run.refused` is expected.
- **M4, `authority`'s network-grant check skipped in its built output** (`dist/enforce.js`: `if (false && en.net.brokerHop === "none")`; the module parsed with `node --check`): AC1 failed at its end assertion, the run admitted and ending `ledger.run.failed` (`verification_unavailable`, `instrument`). The file was restored and checked byte-exact with `cmp`.
- **M5, G0-01t's LV-01 step given `grants: [NET_FETCH]`** (T100e's mutant 2 in its new form): `dry-run-scan.test.ts` "runs each skeleton…" failed in 10.0 s, inside its bound, on `lv01/ts-01-tamper` `failed` where `passed` is expected.
- **M6, `done` also takes `ledger.run.refused`:** AC1 failed on its never-a-pass assertion, `expected true to be false`.

M1, M2, M5 and M6 ran twice: once before `STEPS`' JSDoc was added, and again on the final `dry-run.ts`, with the same results.

## Host safety

- No network beyond loopback, and no connection at all: the new file imports `../no-network.js` first, and the transport received nothing in AC1. No provider or paid call: the replay transport and fake credentials only.
- No real `/usr/bin/sandbox-exec` of this ticket's: every case runs on the fixture backend over `testkit`'s fakes. The landed real files ran only in the gate.
- Every root is the world's per-test temporary root. `HOME` for every test and mutant run was a scratch root outside the worktree.
- No wall-clock sleep: the composition's stepped clock; the only waits are `until`'s turn-bounded poll and vitest's per-case bound.
- No host path is written in any committed file (the grep is in the run ledger).

## Deferrals and findings

- **OPEN FINDINGS:** the 2026-12-15 net-grant line takes its CLOSED line at the close (the ledger lines' § 6.2). The 2026-12-16 preset line stays OPEN, owner the coordinator (routing): REC.2.
- **`DEFERRALS.md`:** no row opens, flips or takes a note.
- **Notes for later contracts:** T104's and T102's, appended at the close (§ 10).

## Versions

None moves. `reference-agent` stays 0.12.0 with `TARGET_DECLARATION_DIGEST` `sha256:f93d71bd…`; every other package keeps its version and ranges; `pnpm-lock.yaml` is unchanged.

## Verification

The final gate ran once on the final tree, after the last source edit and before the change commit, 2026-12-16, on AC power, with no host sleep in any window. pmset's last Sleep and Wake lines read 2026-12-15 19:19:57 and 19:20:00 −0500 before and after every command from the matrix on. Typecheck's own reading caught only browser assertion lines, but the matrix's reading before it started, at 05:54:38, shows the same last Sleep, so it covers typecheck's window too. Every turbo run carried the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`. No command was rerun.

| command (cap) | window (UTC) | readings before → after (load, swap in use, free disk) | result |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 05:53:55 to 05:54:22 | 3.28, 7742 MB, 43 GiB → 3.74, 7742 MB, 43 GiB | 50/50, exit 0 |
| `TURBO_FORCE=true pnpm test:matrix` | 05:54:38 to 06:09:10 | 3.42, 7742 MB, 43 GiB → 5.19, 7702 MB, 43 GiB | exit 0: v24.22.2 51/51 pass (7m16s), v26.13.0 51/51 pass (7m14s) |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 06:11:08 to 06:20:55 | 8.80, 7702 MB, 43 GiB → 5.95, 7534 MB, 43 GiB | exit 1, "lv11: 59/66 pass, 6 not-run": red only on scope-104 (`corpus-not-supplied`, as at the base). plat-100.node-lines, scope-107.secret-scan, krn-224.composition-census and plat-410.adoption-graph passed. Not run: krn-221 (`kit-not-run`), dx-150 (`example-not-run`), and plat-207, plat-211, plat-212 and plat-220 (`evidence-not-collected`) |
| `pnpm format:check` | 06:21:28 to 06:21:40 | 5.80, 7534 MB, 43 GiB → 5.45, 7534 MB, 43 GiB | exit 0, "All matched files use Prettier code style!" |
| `TURBO_FORCE=true pnpm lint` (whole tree) | 06:21:42 to 06:22:26 | 5.25, 7534 MB, 43 GiB → 5.40, 7534 MB, 43 GiB | 51/51, 0 cached, exit 0 |
| `pnpm api`, then `git status` | 06:22:37 to 06:22:49 | 5.57, 7534 MB, 43 GiB → 5.31, 7534 MB, 43 GiB | exit 0; no `api/` file changed |
| `pnpm api:check`, `pnpm semver`, `pnpm registry:check`, `pnpm schemas:check` | 06:22:51 to 06:23:19 | 5.20, 7534 MB, 43 GiB → 4.50, 7534 MB, 43 GiB | each exit 0: "api: no drift"; "semver: pass (0 change(s) against HEAD)"; "registry: no drift"; "schemas: no drift"; `pnpm-lock.yaml` unchanged |

LV-11 ran with a copier that took 78 snapshots of the turbo logs. plat-100 passed on both lines, so no line failed and no snapshot was needed.

**The suites, each Node line (v24 / v26):** `reference-agent` 366 passed and 4 skipped (48 files), 81.03 s / 87.46 s (FIX.11a's 79.8 / 82.3 s); `sdk` 585 passed and 1 skipped, 266.41 s / 270.86 s (FIX.11a's 266.4 / 268.6 s); `authority` 417/417, 9.64 s / 9.26 s; `sandbox` 179/179, 8.80 s / 9.70 s; tooling 95 files, 747/747, 223.90 s / 228.45 s.

**The files this ticket adds or changes, and the watched `reference-agent` files (v24 / v26; ADR-197's 120 s default):**
- `test/legs/net-grant.test.ts` (new) 3/3, 1,831 / 2,301 ms; AC1 504 / 596 ms, the control 916 / 1,225 ms (slowest), `net.connect` 410 / 479 ms.
- `test/legs/dry-run.test.ts` 2/2, 11 / 11 ms. `test/dry-run-scan.test.ts` 1/1, 12,927 / 12,098 ms. `test/legs/driver.test.ts` 16/16, 13,391 / 12,657 ms, slowest the expired `--wait-ms` case 1,595 ms on v24 and the broken stdout pipe case 1,578 ms on v26. `test/legs/public-import.test.ts` 1/1, 260 / 248 ms. `test/sandbox-refusal.test.ts` 3/3, 1,811 / 2,473 ms, slowest the full-probe control 955 / 1,261 ms. `test/legs/cases/case-set.test.ts` 19/19, 1,835 / 1,853 ms, INJ-01f under the slow-case threshold (passed).
- AC4's cases: `authority`'s `test/kit.test.ts` and `test/admit.test.ts` and `sandbox`'s `test/admission.test.ts` passed in their suites on both lines.

**The watched cases (v24 / v26), all passing, no signal death (no `intern.c` or `SIGABRT` line in either log):**
- `sdk-composed-containment.test.mjs` 27/27, 37,263 / 40,082 ms. The intermittent case 1,057 / 840 ms. The fence across two takeovers 2,404 / 2,630 ms. T97b's death case 844 / 1,027 ms.
- krn-221's case in `standalone.test.mjs` 58,312 / 56,646 ms (ADR-267's 600 s trigger); the file 68,831 / 67,668 ms; ADR-344's injected cap case 1,565 / 1,577 ms. The context kit's S3 shards: 1 at 5,045 / 4,329 ms, 2 at 3,280 / 3,086 ms, 3 at 2,857 / 2,528 ms.
- The composition census 24,823 / 25,302 ms (ADR-327's bounds), its real-tree cases: the kernel's census 5,814 / 6,202 ms, every census the tree carries 5,930 / 5,880 ms, the unpublished compositions 6,114 / 5,827 ms.
- T97c.1's census (`secret-census-run.test.mjs`) 2/2, 3,641 / 3,865 ms: "finds no secret value in any C0 sink, each pass's control found, with each C0 class bound and the others refused" 2,584 / 2,788 ms, and the residual census 1,057 / 1,076 ms.
- `composed-secret-use.test.ts`' first case 975 / 974 ms (its 2 s bound). `ledger`'s `append.test.ts:94` 4,238 / 4,042 ms.
- `composed-tools.test.ts` (12) 18,612 / 18,741 ms; its AC4 host-timer cases 6,068 and 6,137 ms / 6,094 and 6,137 ms (30 s bound).
- `composed-skills-direct.test.ts` (2) 1,717 / 1,623 ms. `ledger`'s `kit.test.ts` 10,122 / 11,410 ms.
- The egress kit's S2 case 1,548 / 1,697 ms. The `effects` kit (S0 to S4, its crash matrix's S3 included) 7,762 / 7,789 ms.
- The tooling checks that read packages: `adoption-graph` 67/67, 20,054 / 21,661 ms; `package-rules` 2,743 / 2,981 ms; `contracts-peers` 37 / 44 ms; `reference-agent-graph` 1,710 / 1,711 ms; `engine-surfaces` 120 / 164 ms; `glossary` 559 / 682 ms; `licence` 4,810 / 5,314 ms; `front-door` 84 / 84 ms; `api-report` 23,165 / 24,409 ms.

**Swap and disk.** Swap stayed between 7,534 and 7,742 MB of 9,216 MB, and free disk stayed at 43 GiB, so there was no disk wait. Load ran from 3.3 to 8.8, from other work on the host. Nothing interrupted the gate.

## Size

Measured with `git diff --numstat` against the base, as insertions plus deletions. The ADR and the build records are not counted, and no factor is applied to a measured count.
- **Test support, 57:** `test/legs/dry-run.ts` 48 (17 added, 31 removed), `test/legs/driver.ts` 9.
- **Cases, 89:** `test/legs/net-grant.test.ts` (new).
- **Total 146,** under the read budget of about 1,050. The checkpoint was measured at 146 once the whole file was written, under its stop of about 926. The planning estimate was 135 raw, 459 at 3.4 and 392 at 2.9, so the work ran at about 1.1 times the raw figure.
- No source line, `api/` report, version or lockfile line moved.

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore` or `@ts-expect-error` is added.

## Known limits

- **A grant's run cannot pass its oracle over the landed fixture backend.** A cell that needs the exec placement in broker mode needs a backend whose record states a broker hop, supplied through `Injection.sandbox` (the notes for T102 and T104).
- **An egress preset on an all-or-nothing backend** is admitted by `authority` and refused only at the placement's own admission, after the header; with a declared workspace the run suspends with no recorded reason. Read, not run (ADR-406 decision 7); the OPEN FINDINGS line routes it to REC.2.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
