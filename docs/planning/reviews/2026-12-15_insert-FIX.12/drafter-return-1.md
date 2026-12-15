DRAFT-READY FIX.12

**Outputs** (`/Users/stevenvitali/Heniochos/docs/planning/work/BUILD/inserts/FIX.12/`):
- `101f_FIX.12__holder-start-time-probe.md`: c689fb904d7d5c85e9908323cff5f17843d29be06ba46b75b24e037712dc61b3
- `ledger-lines.md`: ad38322032fd262807032be92dd29af9d9a9941225ad57ecb7c948c8f0550512
- `notes.md`: c4fef1bf43c3f643a24a8d3ac1bb52bc8f82ec3e6b13bc924c99e01f98d9cbcf

All six coordinator files matched when re-hashed. The scratch directory is deleted (`test ! -e` passed). I found no contradiction with the spec: R3 §5.3 item 3 and REQ-RUN-331/330 already call a pid with a different start time dead, and `holderDead` already applies that rule; `localHost()` just could not read the start time.

**Start-time source:**
- **macOS:** `/bin/ps -o lstart= -p <pid>`, read in UTC to the second.
- **Linux:** `btime×1000 + starttime×10`, from `/proc/<pid>/stat` field 22 and `btime` in `/proc/stat` (USER_HZ is 100 in the kernel ABI).
- **Other platforms:** nothing is read, so the answer is today's.

**Tolerance:** 5 s, on the late side only.
- A live holder's observed start can only be at or before its recorded start, because readings are rounded down, taken at the fork, and the record is written after exec.
- A reused pid's process starts at least one full pid wrap after the holder's pid was taken. The fastest wrap seen on this host was about 20 s, and the first reuse in the probe came at 85.4 s.
- How it is reported: a later start is returned as an ISO time (dead). A start within 5 s is returned as the holder's own string (not dead). An unread start returns none (not dead). `holderDead` is unchanged.

**Fail-safe:** anything unreadable (timeout, exit 1, ENOENT, EACCES, a parse failure) reads `running` with no start, as now.
- EPERM means some process holds the pid, so its start is read. ESRCH reads `gone`.
- A self-check reads this process's own start first; a pass is kept, a failure is not.
- Two `localHost()` calls in the same process skip both signal and read.

**Child process:** `execFileSync` on an absolute path, env exactly `{LC_ALL:"C",TZ:"UTC"}`, 2,000 ms timeout then SIGKILL, 4 KiB output cap, stdin ignored, no shell. It is synchronous because `probe` is synchronous.

**Where it lives:** a new internal `packages/ledger/src/host-probe.ts`, reached only from `sqlite.ts` the way `scan.ts` is. The REQ-PLAT-101 scan (`tooling/scan/rules.mjs:53`) admits any `node:` built-in, and the graph isolation rule skips them. The main entry still loads no built-in.

**Cases:**
- **Deterministic:** a 14-row decision table (reused pid, match within tolerance, unreadable, ESRCH, EPERM, self-check, own pid), self-check memory, the parsers, and exact `ps` call options.
- **Real, darwin/linux:** a live child matches its own start; a record 600 s early reads dead; a killed and reaped child reads dead; pid 1 EPERM on macOS. Teardown is SIGKILL.
- **Mutants:** 8, run but not committed.

**Landed assertions:** every one that reads these paths is named in contract AC7 and notes §3. That covers ledger multiprocess and the writer child, the effects crash matrix and kill cases with their child fixtures, the sdk store port (resumes by expiry or release), the conformance suite and fake hosts, krn-221 and `tooling/test/standalone.test.mjs`.

**Why effects S3 passes:** a reaped child's pid can read alive only after a full wrap, so the new process started 15 s or more after the holder's record. That reads dead, and the takeover records `holder_dead`. The storm's live siblings stay `held`.

**Versions:** ledger 0.18.0 → 0.18.1; only `localHost`'s doc digest and the version line move. No peer range moves: sdk's `^0.18.0` already admits 0.18.1. FIX.10 becomes 0.18.1 → 0.19.0, still a minor, with sdk's `^0.19.0` unchanged.

**Size:** about 283 raw, priced at about 962 (3.4×) and 821 (2.9×); the measured rates give 509 to 849, all under 1,050. The checkpoint is source plus AC1 (about 622); stop past about 679. The named cut is the pid-1 leg plus the parser edge rows (about 68).

**Validator:** exit 0, no violations, 142 warnings.
- Present: all accepted lines except FIX.8's own reqindex line, since FIX.8 is not in the copy.
- New, both expected: my reqindex line `REQ-RUN-331 → 'T25'`, and a nextTicket line because T100e has not landed in the copy.
- PHASE LOG line: 1,592 bytes with placeholders, 1,622 filled.

**Points for the coordinator:**
- Tolerance: 5 s, versus 10 s or 30 s.
- Kept start: computed once per process, which refines ADR-118 :30.
- `ps` timeout: 2 s.
- Pid-1 leg: goes beyond the START's list.
- DEFERRALS: no row; an optional note on D-T25-1, or a kind-V row for a Linux run.
- 2026-11-25 line: closed on inference, since that run named no case.
- File order: `101f_FIX.12` sorts before `101f_FIX.8` by name, which the validator does not check.
- ADR-118/116/119: they get no line.
- Notes: for T103, T106 and FIX.10, yours to place.
- Cap: name the cap in force at dispatch.
- ADR-405 is out of turn, as the contract states.

harness: claude-code/claude-opus-5-5/xhigh