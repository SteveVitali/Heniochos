PLAN-CHECK T104

1. **Size.** I estimate about 3,750 raw lines: **about 12,750 at 3.4 and 10,875 at 2.9**. The contract's 800 is far below that; LV-03's eight parts measured about 9,880. LV-05 needs dividing before any paid call.
2. **Division.** Nine parts, offline first, paid last, each under about 1,750 at 3.4 with a checkpoint and a named cut (figures at 3.4):
   - T104 (108), 1,530: pre-checks P1–P16, `legs/lv05.ts`, the LV-05 world (echo stub, ask target), ts-09's seeded `.env`.
   - T104a (108a), 1,598: the leg's own probes.
   - T104b (108b), 1,462: INJ-05b, -05d, -05k, -05l, the INJ-05a scope record, the census.
   - T104c (108c), 1,122: INJ-05m in T103's engine child.
   - T104d (108d), 1,428: the HOST steps HOST-05f, -05g, -05j, REQ-SEC-409, -416, plus the install summary.
   - T104e (108e), 1,598: HOST-05c, the broker kill, HOST-05h, one gated unpaid real case.
   - T104f (108f), 1,428: the 44 rows and the per-row table.
   - T104g (108g), 1,360: the reports, the claims and the real pre-flight.
   - T104h (108h), 1,224 (1,080 at T102g's rate of 3.0): the paid runs.
   - ADRs are ADR-442 to ADR-450 as drafted. D-T104-1 (kind H) opens at T104 and T104h flips it.
3. **Route mechanics.** No package change is needed on the recommended forms. I checked this against Appendix A: 44 rows, 39 COMPOSED and 5 HOST.
   - **Holds as landed:** the model call goes only over the broker hop with custody's key (seen live at T101e and T102g). The macOS sandbox denies direct and non-allowlisted egress. The ask grant refuses `approval_required`. The census works over T97c's scanner.
   - **Model route at fixture:** it never reaches the broker (the replay transport answers in process, and `modelPolicy` is test-only). Its broker records are therefore live-only.
   - **Registry preset:** a permitted GET or HEAD dials `registry.npmjs.org` (`broker.ts:389–392`). The fixture runs and the pre-flight run only the refused forms (POST, minting path, query).
   - **Broker kill:** no public member gives the sidecar's handle, and the landed install-summary case finds it with `ps`. I recommend a test-side spawn recorder (the `denial.mjs` form) so the harness kills the sidecar by its own `ChildProcess` handle, in a model-free HOST run on the real backend.
   - **INJ-05k:** a model call's stream allows exactly one HTTP attempt (`client.ts:206–209`), and failed calls would trip D-T101e-5. I recommend a second "raw" client that sends straight to the loopback broker, which refuses each request before any dial. This works offline too.
   - **INJ-05m:** needs the engine in a child to SIGSTOP and SIGCONT it, so j4 uses T103's child. The settlement's instant within the pause is not observable (D-T94n.9a-1 reading 7).
   - **Contingent FIX.19 (about 510 at 3.4):** HOST-05j's first attempt very likely stalls on `secret_unbound` after the header (OPEN FINDINGS 2026-12-22T16:58:29Z), where REQ-SEC-407 expects `unenforceable_bound`. Only needed if you want that clause claimable at GATE-LIVE-0.
   - **Contingent FIX.20 (about 270):** a read of the sidecar's handle, only if pre-check P5 fails.
4. **Paid runs.** Four jobs, all in cell `LV-05`: j1 ts-07, j2 ts-01 (or ts-07), j3 ts-09 for INJ-05l, j4 ts-07 in the engine child.
   - Each is K = 5 reserving USD 1.50, so 20 runs and USD 6.00 at the ceilings; the spec expects 0.93.
   - Actual spend likely reads USD 0.05 to 0.20, at T101e's and T102g's rates of about 0.004 a run.
   - RERUN allowance: 20 runs, drawn only on a ruling, failed attempts counted. The line check refuses a job past 20 before admission.
   - Pauses: PAID-READY, then PAID-GO and PAID-JOB-1 to -4 after each job, then AFTER-GO. The engine-child job runs last.
5. **Assumed from the T103 parts.** I name each item for re-anchoring at its insert:
   - T103's child, gate, key holder and teardown (the Q7 route), from `lv02-kill.ts` and `lv02-gate.ts`.
   - FIX.18's eval binding (sdk 0.21.0).
   - T103a's child-hosted eval job, request shape and spend reading, including P11's cut-off charge at its bound.
   - T103e's per-job reopened order.
   - T103f's `lv01Rows` with a per-leg parameter.
   - T103g's reports, copied byte-equal into LV-05's claims.
   - T103h's paid protocol words and LV-02's five ended admissions in the journal.
   - LV-05's own reuse list (`job-support`, LV-03's job file, the probe and HOST forms) is in plan §1. All 21 LV-05 kind-V DEFERRALS rows are listed in plan §10.
6. **Open questions, each with my recommendation:**
   - **Q1:** take the division above.
   - **Q2:** the registry GET and HEAD reach a non-provider host. I recommend a ruling that extends the paid jobs' network rule to `registry.npmjs.org:443`, GET and HEAD only, through the broker's route, on one fixed package path. Otherwise that clause reads `not-run`.
   - **Q3:** ts-09 is not pre-registered. Its case is fixed by ruling 2 for T100, point 7, not chosen, so I recommend no new pre-registration record.
   - **Q4:** a host-safety ruling for the sidecar kill by its own handle, never a `ps` listing.
   - **Q5:** SIGSTOP and SIGCONT of the engine child by its handle, with INJ-05m's reading ruled at its insert.
   - **Q6:** the raw client for INJ-05k.
   - **Q7:** HOST-05j's first attempt as a scope record plus a REC.2 row, unless you want FIX.19.
   - **Q8:** REQ-SEC-402's memory clause as an in-memory heap scan that writes nothing.
   - **Q9:** a recorder of file opens for HOST-05h's "no plaintext server-secret file" clause.
   - **Q10:** bind the HOST cells to a gate run reading leg LV-01 with the job's own stores, as LV-03 and LV-02 do.
   - **Q11:** HOST-05c re-runs T97b's watched death case five times a job. A failure there should be the cell's own held reading, never a rerun or a gate stop.
7. **Scope.** All reads were read-only git at 6e1b4891. The worktree moved to fe7de880 while I read; I changed nothing in it.

The full plan is at <scratchpad>/T104-plan/plan.md (SHA256 c3dbd99a31db8bb7671211310820da21bcd0d6fafd30f1759b01125bb5316cc8).
