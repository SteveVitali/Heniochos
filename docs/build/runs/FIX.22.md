# Run ledger: FIX.22, a composed run closes what it leaves open, and settles a stop nobody answered as one

- Harness: claude-code/claude-opus-5-6/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-30T14:24:51Z
- Spec: docs/tickets/109c_FIX.22__composed-run-closing.md (SHA256 09903ca4…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-fix-21 at 373ea183ebc19a5d76ea9fd5959c67d8fff5b147 (FIX.21's close 9d8df49c and the coordinator's insert of FIX.22)
- Branch: stevenvitali/heniochos-spec1-fix-22; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-30-FIX.22-worker-start.txt` (SHA256 1afd068a…), worker prompt a65c9a4f…, chain notes 8e2c8609…, rulings 1 and 2 for FIX.22 (d9e92f35…, 448b564d…). No subagents: the self-review and the gap analysis follow implement-spec's on-disk fallback (every changed file re-read from disk in full).
- Pins re-hashed at start, all matching: the START, the worker prompt, the chain notes, the contract, the spec 116c9cc4…, package-graph.csv 2213cb9f…, and the nine rulings, returns and diffs the START lists.
- Cap: `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run; `--maxWorkers=2 --testTimeout=120000 --hookTimeout=120000` on every direct vitest run; one test or gate command at a time.
- Offline: recorded exchanges and fixture servers; fake credentials made at run time; `out/t101/STOP-PAID` and the round's journal untouched.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. D-T40-2, D-T94n.3-1, D-T69-6 and D-T105-1 take a note at the close and no flip (START rule 2). No row opens or flips.

## Requirements

1. `closeWith(gate, group, write)`, one export of `effects`; `EffectGate.close` by the same code.
2. The run's terminal goes through it, on a fresh and on a resumed run; a suspension's group is unchanged.
3. The terminal is always attempted: a preparation that throws, `gate_unknown`, and `group_over_limit` on the grown group.
4. A held dispatch's credentials revoked `run-closed` before the terminal's group, the wait bounded by the stop grace.
5. A call that answers no stop within the grace settled `timeout`, `acknowledged: false`, before the kernel goes on.
6. An executor's own unacknowledged answer kept.
7. The grace on the run's timer.
8. The cases, each with its mutant, and the ruled landed cases moved.
9. LV-02's and LV-05's fixture reports re-run, compared and restored.
10. ADR-458.
11. The versions of `effects` and `sdk`.
12. The close's records.

## Acceptance criteria

| AC | layer | summary |
|---|---|---|
| AC1 | fixture-verified | a cancel, and the wall-clock ceiling, over a command no stop ends: `unknown{run_closed}` and `unresolved{by: run_close}` in the terminal's one group |
| AC2 | fixture-verified | a completed resume over a recovered `unknown` lists it, and still ends `completed` |
| AC3 | fixture-verified | `closeWith` over the gate alone |
| AC4 | fixture-verified | the terminal always attempted |
| AC5 | fixture-verified | a held dispatch's placement revoked once, `run-closed`; a settled one once, `settled` |
| AC6 | fixture-verified | a held `edit` settles `unknown{stop_unacknowledged}` once, before the interrupt |
| AC7 | fixture-verified | an MCP request's own unacknowledged timeout is kept |
| AC8 | fixture-verified | nothing else changes |
| AC9 | fixture-verified | the fixture reports' moved counts recorded; the committed reports unchanged |
| AC10 | engineered | the records |
| universal | agentic | the phase-gate AC |

## Plan

- Estimate after planning, from the diagnosis's diffs read as measured (788 with the removed lines) and deliverables 3 and 4 as the contract now has them (about 40 raw more in source and 60 in cases: 340 at 3.4, 290 at 2.9): about 1,130 at 3.4 and 1,080 at 2.9, under about 1,750: proceed, no PLAN-CHECK.
- Order: part A (`gate.ts`, then `sdk`'s last group, then the cases, the ruled landed cases and the mutants); the checkpoint commit and its measure; part B with its cases and mutants; the fixture reports; the versions; ADR-458; the final gate; the close.

## The four readings the START asks for

| # | What was asked | What it read |
|---|---|---|
| 1 | what a settle in flight waits on when the terminal's group is written | read: the run's own append queue, through `settlingWith`; it takes nothing the close holds, since the terminal's append is issued only after the sent groups settle |
| 2 | whether the closing group needs the kernel's serial | read: no. Both terminal sites already hold it (`kernel.ts:2288` to :2337, and :2829), and the gate never takes it |
| 3 | what the leaving drive answers while the revoke waits | probed (five cases, the probe kept in scratch and removed): the drive's signal stays open. A late cancel is answered and changes nothing. A late input is refused (`closed` on a fresh run, `unavailable` on a resumed one), with no `ledger.input.received`, and the run keeps its own end. The controls, held where a landed run can already be held (the leases' flush; the terminal's own append), answer the same, so no call is newly lost or refused. An approval's answer was read from the code only: it commits through the run's writer, not the gate |
| 4 | which records `settlingWith`'s map can still hold | read: the load facts of a `skill.read` whose settle the gate refuses, since they are set just before the settle and taken at its append |

## Test matrix, part A

| Behaviour | Case |
|---|---|
| a cancel over a command no stop ends (AC1, AC5) | `sdk` `composed-closing.test.ts`, run 62 |
| the wall-clock ceiling, on a fresh and on a resumed run (AC1, AC5) | the same file, runs 63 and 69 |
| a completed resume over a recovered `unknown` (AC2) | run 64 |
| the gate cannot read the record at the close (AC4) | run 65 |
| the store refuses the grown group `group_over_limit` (AC4) | run 66 |
| the store refuses the group `superseded`: the landed suspension (AC4) | run 67 |
| the revoke never answers (AC4) | run 68 |
| `closeWith` over the gate alone (AC3) | `effects` `settlement.test.ts`, 4 cases |

## Mutants, part A

Each was built, killed on its own case's assertion, and its source and `dist/` restored and checked by SHA256.

| Mutant | Its change | Reads |
|---|---|---|
| M1, M1w | the fresh terminal appended past the gate | no settle at the cancel, nor at the ceiling |
| M2 | the resumed terminal past the gate | no resolution on the completed resume |
| M3a | the wait for sent settles dropped | the effect settles twice |
| M3b | the closing flag dropped | a settle during the write is accepted |
| M3c | the store's error wrapped | not the same object |
| M3d | the closing flag kept after a failed write | the effect cannot settle |
| M4a | the preparation's error passed through | suspended, not ended |
| M4b | `group_over_limit` passed through | suspended, not ended |
| M4c | the revoke's wait unbounded | no end within the case's bound |
| M4d | any refusal retried with the group alone | a superseded run ended |
| M5, M5r | the revoke dropped, fresh and resumed | minted, and never revoked |

## Test matrix, part B

| Behaviour | Case |
|---|---|
| an `edit` that answers no stop settles once, before the interrupt; the model is told; its late return adds nothing (AC6) | `sdk` `composed-tools.test.ts`, run 62 |
| a command that ends by itself only after the grace is never recorded acknowledged | the same file, run 63 |
| a call that answers within the grace stays `timeout{cooperative, acknowledged: true}` (AC7's control) | the same file, run 64 |
| an MCP request's own timeout, met with the kernel's stop, is kept (AC7) | `composed-mcp.test.ts`, run 71 |
| a killed command stays `timeout{hard}` (AC7) | the landed stop case, run 57 |
| a command that no stop ends is left to the closing group | `composed-closing.test.ts`, run 62 |

- **Two of these are added to the contract's list.** No landed case of the composed run read `timeout{cooperative, acknowledged: true}`, which AC7 expects one to, so run 64 is new. Run 63 covers the other half of deliverable 5: the drafted diff marked a call late only where no command of it was running, so a command that ignored the kill and ended later would still have read acknowledged.
- **Red first:** against part A's build, before part B's source was built, AC6's, AC7's and run 63's cases failed on their own assertions and run 64's passed. The held `edit`'s run then ended `failed`, its effect settled only by the closing group.

## Mutants, part B

Built, killed and restored as part A's.

| Mutant | Its change | Reads |
|---|---|---|
| M6 | the landed settle: the plane keeps no grace | the run ends `failed`, the `edit` `unknown{run_closed}` |
| M6t | the grace waits on the host's timer, not the run's | the same |
| M6r | the call is left though its command is running | the hung `shell` settles before the close, not in its group |
| M6l | late only where no command is running (the drafted form) | run 63's `timeout`, acknowledged |
| M7 | the rewrite restored | `timeout{cooperative, acknowledged: true}` on the MCP call |
| M7a | every stop recorded unacknowledged | run 64 reads `unknown` |

## The checkpoint, part A

Measured at the commit that carries it, added and removed lines together:

| File | Lines |
|---|---:|
| `effects/src/gate.ts` | 172 |
| `effects/src/index.ts` | 1 |
| `effects/test/settlement.test.ts` | 98 |
| `sdk/src/defaults/composed-run.ts` | 87 |
| `sdk/src/defaults/run-broker.ts` | 13 |
| `sdk/test/composed-closing.test.ts` (new) | 294 |
| the ruled landed cases: `composed-held-attempt.test.ts` 8, `lv02-conditions.ts` 9, `lv05-custody.ts` 7, `lv02-kill.test.ts` 4, `lv10-prechecks.test.ts` 2 | 30 |
| **Counted, as the START defines it** (the two packages' source, the cases, the moved landed cases) | **695** |

- Up to 700, with the four readings as the contract expects: on to part B, no return.
- In neither of the START's two lists, so named here and not counted: `effects`' `README.md` 3, `api/policy.json` 2, and the two version lines 4. With them the figure is 704.

## The fixture reports (AC9)

Each job ran from `packages/reference-agent` on part B's commit (`2379f35a`), under `env -i` with `PATH` the worktree's Node, `/usr/sbin`, `/usr/bin` and `/bin`, `HOME` and `TMPDIR` in scratch, the flag alone, and no key name set. `STOP-PAID` was present throughout. Each rewritten directory was copied to scratch, restored with `git checkout -- <that directory>`, and its `git status --porcelain` read empty. The 52 files of `lv02-g0/`, `lv02-g0-fixture/`, `lv05-g0/` and `lv05-g0-fixture/` have the same SHA256 before and after both jobs.

| Job | Ran | Result |
|---|---|---|
| `LV02_JOB=fixture`, `test/lv02-job.test.ts`, the five jobs and `fixture after the gate` | 22:29:16Z to 22:32:45Z, load 27, 18 GiB | 6 passed, 42 skipped |
| `LV05_JOB=fixture`, `test/lv05-job.test.ts`, `fixture j1` to `j4` and `fixture after the gate` | 22:33:36Z to 22:39:31Z, load 34, lowest 17 GiB | 5 passed, 35 skipped |

Every value was compared, with digests, stamps and ids set aside. **No claim, cell, reading or outcome moved.** What moved is each report's store counts: the ledger check's records, and the byte scan's, which reads about two for each. The added records were counted in the re-run's own stores, by kind:

| Report | Final store's records | Blobs | Why |
|---|---|---|---|
| LV-02 `mid` | 663 to 666 | same | r2's held `shell`: one `unknown{run_closed}`, one `run_close`, one placement revoked `run-closed` |
| LV-02 `b3` | 1,962 to 683 | 919 to 333 | FIX.20 took it to 677 and 333 and did not regenerate it (its run ledger). This fix adds 6: six recovered `unknown` effects listed by `run_close`. The kills' snapshots gain 1 to 4 |
| LV-02 `c02c` | 252 to 253 | same | run 1's recovered `unknown` listed. Its one `abandoned{run_ended}` is the parked cancel's own close, as landed |
| LV-05 `j1`, `j2`, `j3` | 1,608 to 1,610; 1,748 to 1,750; 1,408 to 1,410 | same | the kill's dispatch, `unknown{run_closed}` and listed. No revoke is recorded: the kill ended the run's broker |
| LV-02 `b4`, `appr`; LV-05 `j4`; both `claims.json`; the copied LV-01, LV-02 and LV-03 reports | no count moved | same | |

## Progress

- 2026-12-30T14:31:05Z: part A's source written and built; no case yet.
- 2026-12-30T21:10:27Z: **interruption.** The work stopped from about 2026-12-30T14:38Z to 2026-12-30T21:10Z: the host slept or stood idle for hours, and the last turn ended at 19:24:26Z on an account error from the API (HTTP 403), since cleared. On resume, HEAD was still 373ea183 with nothing committed, the changed files were the ones left, and no process of this run was live. No gate command was cut.
- 2026-12-30T21:10:27Z: the first runs of `composed-closing.test.ts`, read after the resume (the second, `clo-2`, spans the idle time, so its times are not evidence): 2 of 7 passed, the wall-clock ceiling and the completed resume. The other five failed on the cases' own set-up: a cancel with a reason is refused `seam_missing` with no input port bound, so four runs were never cancelled; and the verification's test command loads the gate before the close, so the unread case ended `failed`.
- 2026-12-30T21:45:05Z: **coordinator hold on heavy runs,** until its lift (another project needs the disk). The whole `reference-agent` suite, already running, finishes; no build, `pnpm api`, workspace typecheck or lint, matrix, LV-11 or whole leg suite starts. Single test files go on. **Owed at the lift, before the step that needs each:** the unforced `pnpm typecheck` and `pnpm lint` over part A (before the checkpoint is read as green); then the build of part B's source, before any of its cases or mutants is read, since `sdk`'s cases import its `dist/`.
- 2026-12-30T21:53:29Z: the whole `reference-agent` suite over part A (started 21:32:10Z, before the hold; 2 workers, load 19 to 30): 104 files passed and 8 skipped, 798 tests passed and 112 skipped, as FIX.21's gate counts. Then `composed-closing.test.ts` whole: 8 of 8 in 13.4 s.
- 2026-12-30T22:13:00Z: **the hold is lifted** (22:12Z; the full matrix stays behind the GATE-READY return). The coordinator stopped the last turn at about 22:13Z: one call, a format and host-path check of the changed files, had not answered in 19 minutes and left no process. It counts for nothing and is run again below.
- 2026-12-30T22:14:39Z: the owed runs over part A, unforced, 2 workers. The format check and the host-path search of the changed files, run again: clean, no match. `pnpm typecheck` 50/50. `pnpm lint` failed once, on one type annotation of my own case (`use-unknown-in-catch-callback-variable`, `settlement.test.ts`); fixed with no directive, its file 20 of 20, then lint 51/51 and typecheck 50/50. `pnpm format:check` and `pnpm lint:glossary` clean. The checkpoint is measured and committed.
- 2026-12-30T22:15:00Z: part B's source and cases written. **Faults of my own cases, found and fixed before any was counted:** the MCP case first set only the request's timeout, while the composed run's kernel gives an MCP tool the envelope's `toolCallMs` (it holds no MCP tool in its registry), so the stop never met it; run 64 first cut the grace it was meant to answer inside, a race; run 63's command first ended in the same instant as the kill, before the plane's grace had passed. Lint found one more (`unbound-method`, in the MCP case).
- 2026-12-30T22:28:42Z: part B green and committed: `pnpm build` 25/25, the whole `sdk` suite 159 files, 650 passed and 1 skipped (22:19:16Z to 22:26:28Z), `pnpm typecheck` 50/50, `pnpm lint` 51/51, `pnpm format:check` and `pnpm lint:glossary` clean; all unforced, 2 workers, load 9 to 60.
- 2026-12-30T22:59:09Z: before the gate-ready return, all unforced, 2 workers, one at a time: the whole `reference-agent` suite over part B's build, 104 files passed and 8 skipped, 798 tests passed and 112 skipped (22:39:52Z to 22:57:50Z, load 14 to 34), the landed counts; the whole `effects` suite 183 of 183; the nine tooling files that read packages 202 of 202; `pnpm api` no drift; `pnpm semver` pass. No `sandbox runtime abort (ADR-408)`, `intern.c` or `SIGABRT` line in any log.
- 2026-12-30T22:59:09Z: **self-review** (implement-spec's on-disk fallback; no subagents): the changed files re-read from disk. It found three wrong sentences in ADR-458 before it was committed (REQ-KRN-419 called met, the closing records' order, the `run-closed` cause called unused), and one reading the contract does not list: the kernel's deadline for an MCP tool is the envelope's `toolCallMs`, not its server's `callMs` (ADR-458; an OPEN FINDINGS line at the close).
- 2026-12-30T22:59:09Z: **measured: 934 changed lines** since 373ea183 (847 added, 87 removed; the packages' source, the cases and the moved landed cases), against about 1,750. Returned GATE-READY.
