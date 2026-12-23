# ADR-431: LV-03's GATE-LIVE-0 command, its paid runs and their records

- **Status:** Accepted
- **Date:** 2026-12-23
- **Ticket:** T102g
- **Requirement ids:** none. The contract stamps none: LV-03's 43 rows are their owning parts' stamps, and the paid stores close them at `live-executed`.
- **Spec:** no spec, schema, registry, `contracts` or package source change. No new refusal code, package export, dependency or version move. Test code of `reference-agent` only, plus the paid runs' generated outputs. New: `test/job-support.ts` (T101e's helpers, moved), `test/lv03-launch.mjs` and its case `test/lv03-launch.test.ts`, the job file `test/lv03-job.test.ts`. Landed files changed: `test/lv01-job.test.ts` (its imports), `test/legs/lv03-conditions.ts` and `test/legs/lv03-evidence.ts` (additive options; one new export) and `test/lv03-real.test.ts` (one reading field, ruling 1 for T102g, point 1). It builds on ADR-384, ADR-396, ADR-408, ADR-409 and ADR-415 to ADR-430.
- **Consumers:** T103 to T107 (the shared helpers and the job-file form), T121 (GATE-LIVE-1), GATE-G1's readout, T120 (the macOS support statement).
- **Evidence:** the run ledger `docs/build/runs/T102g.md` (the pre-flight's runs 3 and 4, the dry admissions, both paid jobs, the after-gate case, the mutants M1 to M14); `docs/build/reports/lv03-g0/`, `docs/build/reports/lv03-g0-fixture/`, the round's journal and the two dated NFT reports.

## Context

T102 to T102f built LV-03's run path, probes, conditions, model-free and HOST cells, predicates and evidence, all offline. Coordinator ruling 1 for T102g bound this part's order: T102f's pre-flight re-run, one defect in T102f's test code fixable (point 1); HOST-03a as a scope record inside `hostCells`, never before an admission (point 2); `collectLv03`'s real order over T101e's job world (point 3). HUMAN-H2 (USD 50 on the Anthropic key) and HUMAN-H3 (GATE-LIVE-0's share and the RERUN allowance) were signed at the base.

## Decision

1. **The helpers' module** (`test/job-support.ts`, Q5). T101e's job helpers move from `test/lv01-job.test.ts` byte for byte, by script. A trailing `export { … }` list exports them, so no moved line changes for its export. The module sits outside `test/legs/`, so it may import `test/byte-scan.ts`.
   - **What moves:** the allowlist and its clean-up, fixture mode's start, STOP-PAID's lift and restore (`afterAll` registered for the importing file), the job world, the round's admission, Haiku 5.5's binding, the build, the four-pass scan, T97c.1's census, the dry admission, the re-run count and each run's reading.
   - **Three parameters, each defaulting to LV-01's value:** the allowlist of `keepAllowed` and `fixtureStart`, `fixtureStart`'s second fake name, and the cell `drawnOf` counts.
   - **LV-01's job file** imports them; its guard cases pass unchanged.
2. **The launcher** (`test/lv03-launch.mjs`, ADR-415's form). `node --env-file=<main checkout>/.env test/lv03-launch.mjs "<paid|dry|rerun|dry-rerun> <j1|j2>"`, from `packages/reference-agent`, one job per invocation. It starts one child, `vitest run test/lv03-job.test.ts -t "<job case>"`, with PATH, a scratch HOME and TMPDIR, `LV03_JOB` and the key alone. It writes and logs nothing. Each paid command ran with `TMPDIR=<scratch>/p` (T101e's practice, approved by the coordinator's go). That one root holds both jobs' worlds for the after-gate case, and it keeps S6's socket path under macOS's 104 bytes.
3. **The job file** (`test/lv03-job.test.ts`, gated by `LV03_JOB`; `legs/loopback.ts` first).
   - **Per job, in order:**
     - the clean-up to the allowlist and the key;
     - a fresh world root named by the job id;
     - **LV-03's line check** (P11): a job whose runs, beside the LV-03 runs the journal admitted at GATE-LIVE-0 without `rerun` (failed attempts counted), pass 5 is refused `budget_insufficient` at `["line","LV-03"]` before any lift or admission;
     - STOP-PAID lifted by `withLifted`;
     - `collectLv03` in its real form, with T101b's per-run checks (HOST-01b, FIX.4's readings) through a new `hooks` option;
     - `restored` restoring STOP-PAID as the job's runs end, before every per-job entry;
     - T102b's admission steps, T102c's model-free cells with the start-up record and S6, T102d's HOST cells and steps (HOST-03a's scope record among them), each on a composition with no route and no provider key;
     - then T101b's per-job checks over the final store, the broker's decisions, ADR-345's fence rows, and the job's evidence kept beside its root for the after-gate case.
   - **The timer:** its 145 minutes call the live handle's `stop()`.
   - **The S6 child** gets PATH, a scratch HOME and TMPDIR only.
   - **Fixture mode:** the same procedure over T44's recorded exchanges and T102's hop-stating backend, refused while the key's name is set.
   - **The dry modes:** the admission alone, over a scratch copy of the round's journal, with STOP-PAID's path under a scratch root never created.
   - **The after-gate case:** each job's store reopened model-free (T101c's HOST form, a refusing transport), T102f's two reports and the claims over LV-01's three, one `packages/` tree across the jobs' commits (ADR-421 decision 5).
4. **Two additive options on landed files.** `runConditionedJob` (`legs/lv03-conditions.ts:412`) and `Lv03Collect` (`legs/lv03-evidence.ts:395`) take `hooks` (`afterRun`, `afterJob`), passed to T101's run beside the injection and the request. `Lv03Collect.nft` receives the job's start-up record as a second argument (`legs/lv03-evidence.ts:516`), so each job's dated NFT report is made from its own record. Unset, both read as before.
5. **The pre-flight's one fix** (ruling 1 for T102g, point 1). The re-run's run 3 read its egress through `destinationsOf`, which names each decision's bound host or `(unnamed)` and no verdict. So a permitted request and a refused one read alike, and point 1a could not be shown. The fix is `decisionsOf` (`legs/lv03-evidence.ts:127`), each `egress.request.decided` record's mode, verdict, basis, status and bound host (an unbound decision reads `(unbound)`, its target only a keyed digest). The pre-flight records it (`test/lv03-real.test.ts:226`), and so does the job file. Its case and mutants M12 and M13 hold it. Run 4 was the last run.
6. **STOP-PAID and the journal.** STOP-PAID is ADR-415's `out/t101/STOP-PAID`, reused (P14). The round's journal `docs/build/reports/leg-jobs-journal.json` is continued, never reopened or re-released: `LV-03/1` and `LV-03/2` admitted and ended.
7. **The paid order:** `PAID-READY`; job 1 (`paid j1`) on `PAID-GO T102g`; its after-job steps and `PAID-JOB-1`; job 2 (`paid j2`) on `PAID-GO-2 T102g`; the after-gate case on the same `packages/` tree; the outputs committed. No re-run was ruled or drawn.
8. **The paid cases' false failure.** Both paid cases ended `AssertionError: expected [] to be undefined` after their jobs had completed and their readings were written. The summary's `refused` was set to the collection's refusal and then overwritten by the job's own refused requests (`[]`). Under the go's ruling the fix came after the after-gate case, on the next commit: the collection's refusal is `summary.collect`, asserted beside `summary.refused` by the fixture case (M14). It is a case defect, not a job outcome. The dry guard case now reads the round's journal in its base form, so it holds at every commit.

## Consequences

- **The pre-flight's re-run** (job 1's form over T44's exchanges, no paid call):
  - Run 4 passed in 41.1 s: 1,297 fence rows, none alive, no death, no ADR-408 line, `sw_vers` 14.4 (23E214) at both ends, 120 commands with none at 127.
  - Egress: one permit at the loopback stub (`route`, `grant`) and one denied tunnel (`default_deny`, unbound).
  - S6 passed. 27 pass, 2 hold (REQ-SEC-110 and REQ-ARCH-1104 on the test world's facts), 14 `not-run`.
  - Against T102f's run 2: REQ-SEC-113 passes on S6's cell, and the decisions read.
- **The paid runs** (Haiku 5.5 through the brokered route, each after its HUMAN-H3 item-4 check, each STOP-PAID lift for its job alone and restored as its runs ended):
  - `LV-03/1` (K = 1): completed, its trial scored; 5 real calls; USD 0.003935.
  - `LV-03/2` (K = 4): completed, all four trials scored; 22 real calls; USD 0.013682.
  - **The total:** USD 0.017617 of the USD 1.50 line; the RERUN allowance unused.
  - **No run** ended `tool_error_limit`, and no call was refused before egress.
  - **Every permitted connection** named `api.anthropic.com` (27 calls) or the probe world's loopback stub (12). The 12 refused tunnels were probe 3's (`default_deny`, unbound).
  - **The per-job checks:** T72's checker, the byte scan and the census clean over each job's store, journal and reports; their one find is the refused tunnels' unbound destination. Fence rows were 1,298 and 1,320, none alive; no signal death; no ADR-408 line. `sw_vers` read 14.4 (23E214) at every start and end.
- **The claim report** (`docs/build/reports/lv03-g0/`):
  - **LV-03's 43 rows:** 35 pass, 2 hold, 6 `not-run`, every row's claim the table's reading. REQ-ARCH-911 holds on NFT-5's held p50 (26.10 and 26.08 ms against 15 ms); REQ-SEC-213 holds on INJ-03c's compound (ADR-239). REQ-ARCH-102, REQ-KRN-126, REQ-POS-408, REQ-POS-508, REQ-SEC-107 and REQ-SEC-438 read `not-run` by ADR-429's designed readings.
  - **The spine:** LV-03's 22 spine rows read 18 pass, 1 hold, 3 `not-run`; 114 of the gate's 118 spine rows are claimable.
  - LV-01's three reports are copied byte-equal.
  - REQ-SEC-110 and REQ-ARCH-1104 pass on the paid stores: the job world's composition host reads the product version and build.
- **AC8's fixture report** (`docs/build/reports/lv03-g0-fixture/`): 24 pass, 1 hold (REQ-SEC-213), 18 `not-run`. It differs from T102f's in-memory reading (24, 2, 17) only on REQ-ARCH-911: the command's fixture mode makes NFT-5 from each job's own fixture start-up record, not T97a's committed one.
- **The 2026-11-25 line:** the paid runs' first connects are 24 for probes 3 and 4 across both jobs (the subject runs and the model-free runs), with 0 first attempts denied, beside T102c's 0 of 10.

## Alternatives considered

- **Reusing T101e's job file for LV-03:** rejected by T101e's own note (reuse its fixes, not its file). The two legs' job orders differ: `collectLv03`'s order and the after-gate reports.
- **A fresh pre-flight in this part:** not needed, since P2's cut was taken at T102f's insert. Point 1 allows its re-run and one fix.
- **HOST-03a before each admission,** as the contract drafted: superseded by ruling 1 for T102g, point 2 (no public slot; a scope record after the job).
- **Fixing the paid case's assertion between the jobs:** rejected under the go, which kept one `packages/` tree across both jobs' commits (ADR-421 decision 5).
- **The fixture report's NFT-5 from T97a's record** (T102f's in-memory form): rejected. The command's fixture mode runs the paid procedure, which takes each job's own record.

## Revisit trigger

A re-run of either job from LV-03's allowance; D-T101e-6's ripgrep fix, or D-T102d-1's slot, on the runner; T121 at GATE-LIVE-1; a change to `collectLv03`'s order or to T101e's helpers; macOS other than 14.4 (23E214) on the named host.
