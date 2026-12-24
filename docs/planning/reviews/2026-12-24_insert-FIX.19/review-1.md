REVIEW REVISE FIX.19

The SHA256 of the START and of all ten inputs matched. The worktree HEAD is 6f88ef6c. One step went outside the START: at the start I ran `git status --porcelain` once on the worktree. Its output was empty, but the command is not on the allowed list and can refresh the index's stat cache. No tests were run and no process loaded the packages.

**1. Cause checks (at 6f88ef6c)**
- **Half A is confirmed.** The core calls `provider.setup(made, request, options)` (`sandbox.ts:407`, with `.catch(unreachable)` at :385–386). The wrapper passes only `x` (`lv02-engine.child.ts:450–451`). The real `setup` reads `request.profile` at `backend.ts:1033`, so it throws a TypeError and is answered `backend_unreachable`.
  - Every job's child takes `reattach: true` (`legs/lv02-conditions.ts:141–149`). So on real, `reattach` also replaces the real `resume` (`backend.ts:1044–1078`) with `setup(ref)`, which would be refused the same way.
- **The order defect is confirmed** in `real1-reading.json`, b3 r1: materialisation at 16 and its settle at 17; `ledger.run.resumed` at 43 (the only one); `sandbox.fence.applied` at 44 (stopped 1, confirmed); the first settle after the resume at 50. The landed reading gives [43,44,17]. mid, b4, appr and c02c r1 have the same shape.
- **The run** (15:16:18Z–15:16:47Z) exited 1 only at :288. Every kill was a drained SIGKILL; checkers 0, holds [], cells observed, teardown clean, sent and unanswered 0, egress [], 14.4 (23E214) at both ends.
  - Not a contradiction, but worth knowing: mid r1, b3 r1 and c02c r1 end `failed`/`verification_failed`, while the fixture reads `completed` (ADR-435 decision 4). Their trials are still scored, and the pre-flight asserts trials, not run ends.
- **The klog has 36 lines.**
  - 34 `node` `file-read-data` denials of the real-home `.CFUserTextEncoding`: 13 direct lines plus 21 "1 duplicate report" lines.
  - One `findmybeaconingd` mach-lookup and one `logd_helper` read of a rolldown binding in the worktree's `node_modules`. Both are host daemons outside the pre-flight's process tree.
  - No `sandbox-exec` line, no network denial, no abort.
- **`a1.json`** reproduces half B at fixture: the records stop at `session.created`, then the broker stops, and the eval is still pending at 120,007 ms.
- **The D-T94e-1 note's citations all hold.**

**2. The fix**
- **`half-A.diff` is right and smallest.** Both diffs dry-run clean at 6f88ef6c.
  - The real handle has `exec` and no `files` map (`backend.ts:813–817`), so the starting files are a no-op on real; the workspace is on disk.
  - Real providers are made per run (`sdk` `run-sandbox.ts:79`), so wrappers never stack.
- **Landed fixture behaviour is kept.** The fixture providers (`lv01-fixture-support.ts:83–117`) have no `resume`, read one argument and never refuse. `input.real` is unset at fixture. The only real caller is `lv02-real.test.ts:195`, which is gated.
- **INJ-02i sees the re-attached handle on real, by reading only.**
  - `:730` keys on the raw `j.reattach`, so `withSources` still applies.
  - The kept `resume` wrapper hands each re-attached handle to `cancelHold`.
  - No FIX.19 case holds this, and K = 1 never reaches mid r2 (`lv02-processes.ts:74`). This is finding B1.
- **The order fix is right.** It is `lv02-kill-real.test.ts:73–76`'s form, not exactly `fenceHolds`' (which takes the settle of effect n). It is no weaker, because the first settle after the resume comes at or before the recovery's.

**3. Half B's routing and the no-ADR call**
- **Routing half B to REC.2 is sound.**
  - A refused run is answered before the kernel's loop, so it never makes a model call and spends nothing.
  - Every wait is bounded. The 300 s bound is the pre-flight's only (`:195`). A paid job waits `deps.ms ?? WAIT_MS`, 30 minutes per wait (`lv02.ts:267,281`; `lv02-cells.ts:88,99`), inside the 145-minute timer. The ruling's "300 s" for the paid job is wrong (A3).
- **Remaining exposure for T103h's paid runs:**
  - A hit at replicate n > 1 fails a job whose earlier replicates have already spent. Its replacement is drawn from the RERUN allowance, on a ruling.
  - Two triggers remain after half A: `render`'s own refusal (`backend.ts:1034–1036`) and an fs throw (`:1032`, `:1038–1041`), for example on a full disk (the host is 94% used).
- **The no-ADR call is sound.**
  - BM-ADR-03 is not triggered: no MET-DIFFERENTLY verdict, no SHOULD-level deviation, and the Notes own no decision.
  - Precedents: BUILD_INDEX `35a` (T34a) and `95n.0a` (FIX.0) both read `none`.
  - ADR-435's Consequences already say `reattach` is fixture-only, and ADR-437 states the session hook.
  - One gap: ADR-440's Consequences name half B as the FIX's second half, and its revisit trigger fires when this fix lands. Point 5's "restores what … ADR-440 already state" is only half true, so the CLOSED line should answer the trigger (A4).

**4. Findings**

B1 (blocking: a mutant no case kills). Leave the kept `resume` unwrapped and every AC1 assertion still passes. T103h's INJ-02i needs that wrapper, and no FIX.19 run reaches it. Adding the case costs about +5 raw, inside the margin.
- C: old `wrapped only so the starting files and the session callback apply to the re-attached handle;` → new `wrapped only so the session callback gets the re-attached handle (INJ-02i's cancel point at `mid` r2); the starting files are a no-op there, since the real handle holds no `files` map (`sandbox`'s `src/macos/backend.ts:813–817`) and its workspace is on disk;`
- C: old `and a provider with its own `resume` keeps it when `reattach` is off. Mutants: the request dropped; the real `resume` replaced by `setup`.` → new `and a provider with its own `resume` keeps it when `reattach` is off and gives its re-attached handle to the session callback. Mutants: the request dropped; the real `resume` replaced by `setup`; the kept `resume` left unwrapped.`
- C: old `on the real path the provider's own `resume` runs. The session callback is never called with a refusal. Mutants, each failing its own assertion: the request dropped; the real `resume` replaced; the callback on a refusal.` → new `on the real path the provider's own `resume` runs and the handle it returns is given to the session callback. The session callback is never called with a refusal. Mutants, each failing its own assertion: the request dropped; the real `resume` replaced; the kept `resume` left unwrapped (its handle never given to the callback); the callback on a refusal.`
- C: old `  | the real `resume` kept on the real path | AC1 | `resume` replaced by `setup` |` → new: that row, then `  | the kept `resume`'s handle given to the session callback | AC1 | the kept `resume` left unwrapped |` and `  | `evaluate` passing `reattach` off the real path only | AC4 | the landed `j.reattach === true` (each real re-attach refused `backend_unreachable`) |`

A1 (advisory). `real-local` is not a layer under BM-STATUS-01 (`00_MANIFEST.md:507`); T103g's AC6 uses the live-executed form.
- C: AC4 old `*(deterministic · layer: real-local)*` → new `*(deterministic · layer: live-executed: the real backend, the fixture model)*`
- C: AC5 old `*(agentic · layer: real-local)*` → new `*(agentic · layer: live-executed: the real backend's kernel log)*`

A2 (advisory, strongly recommended). As written, the two host-daemon lines above would be a false stop. The kernel-log line also needs a fixed form.
- C: old `   One OPEN FINDINGS line, owner REC.2, records them. Any other denial is a stop.` → new `   One OPEN FINDINGS line, owner REC.2, records them. Any other `node` or `sandbox-exec` denial, any network denial or an abort is a stop; a host daemon's own line outside the pre-flight's tree (the diagnosis's window held one `findmybeaconingd` and one `logd_helper`) is recorded by process, operation and count, with no host path, and is not a stop.`
- C: old `  - **a kernel denial** other than the classified home-file reads, a network reach,` → new `  - **a `node` or `sandbox-exec` kernel denial** other than the classified home-file reads, any network denial or reach,` and old `the pre-flight did not send.` (in that bullet) → new `the pre-flight did not send (a host daemon's own line is recorded, not a stop).`
- C: AC5 old `Each `node` denial is classified,` → new `Each `node` denial is classified, any other process's line is recorded by name and count,`
- R: point 6 old `an abort, or a denial of another path or kind is a stop (`TICKET-BLOCKED FIX.19`) with the reading.` → new `an abort, or a `node` denial of another path or kind is a stop (`TICKET-BLOCKED FIX.19`) with the reading; a host daemon's own line (the diagnosis's window held one `findmybeaconingd` and one `logd_helper`) is recorded by name and count, not a stop.`
- C: old `    and the kernel-log line of deliverable 5;` → new `    and the kernel-log line of deliverable 5, in this form: `- <date> · The real macOS backend's profile refuses CoreFoundation's read of the host user's real-home .CFUserTextEncoding: in FIX.19's real pre-flight (<run time>), <n> node denials (file-read-data) of that file alone, from the sandboxed commands, under <the profile's rule or default deny, by sandbox's file:line>, a read outside its roots; no other node or sandbox-exec denial, no network denial and no abort in the window (other processes' lines: <process and count each>). Whether the job world sets the child's CoreFoundation home or the profile allows the read is REC.2's · owner: REC.2 · OPEN`;`

A3 (advisory). The ruling's bound for a paid job is wrong.
- R: old `   - T103h's paid runs are not exposed: such a run is refused before any model call, so it spends nothing, and the pre-flight's and the paid job's step stop the child at 300 s.` → new `   - T103h's paid runs are not exposed to a spend on such a run or an unbounded wait: it is refused before any model call, so it spends nothing, and the step's bound stops its child: 300 s in the pre-flight (`lv02-real.test.ts:195`), and in a paid job `deps.ms ?? WAIT_MS`, 30 minutes (`legs/lv02.ts:267`, `:281`; `legs/lv02-cells.ts:88`, `:99`), inside the job's 145-minute timer. A hit after earlier replicates have spent fails that job; its replacement draws only its cell's RERUN allowance, on a ruling.`

A4 (advisory). ADR-440's second half and its revisit trigger need an answer in the records.
- R: old `5. **No ADR.** FIX.19 restores what ADR-434, ADR-435, ADR-437 and ADR-440 already state; it owns no decision and names no deviation.` → new `5. **No ADR.** FIX.19 restores what ADR-434, ADR-435 (its Consequences: `reattach` is fixture only), ADR-437 and ADR-440 (decision 8, and its Consequences' first half) already state; it owns no decision and names no deviation (BM-ADR-03), as T34a's and FIX.0's rows read `none`. ADR-440's Consequences also name half B as the FIX's second half, and its revisit trigger fires at this fix's landing; point 4 answers both, in the committed CLOSED line and D-T94e-1's note, since a landed ADR takes no note (BM-ADR-01).`
- C: CLOSED line old `and the pre-flight passes on the real backend (<run time>); its half B,` → new `and the pre-flight passes on the real backend (<run time>); ADR-440's revisit trigger is answered: its Consequences' first half is this fix, and its second, half B,`
- C: old `  - ADR-440, decisions 6 to 8 and its Consequences;` → new `  - ADR-440, decisions 6 to 8 and its Consequences (their second half, half B, is out of scope by ruling 1 for FIX.19, point 4, not a MET-DIFFERENTLY);`

A5 (advisory). The D-T94e-1 note should give package paths and the ruling's path, as the row's earlier notes do.
- C: old `(kernel.ts:1088–1096` → new `(kernel's src/kernel.ts:1088–1096`
- C: old `(evals runner.ts:310–333; sdk eval-path.ts:751 passes no signal). Routed to REC.2 by ruling 1 for FIX.19, point 4;` → new `(evals' src/runner.ts:310–333; sdk's src/defaults/eval-path.ts:751 passes no signal). Routed to REC.2 by ruling 1 for FIX.19 (docs/planning/work/_coordinator/2026-12-24-FIX.19-ruling-1.txt, SHA256 3b1ff0cabfb0756774ef11dd28d65245da37ad0886a64bb09de5ffa17289fa35; a gitignored work file), point 4;`
- C: old `flipping composed-materialize.test.ts:44–61 and composed-instructions.test.ts:172–199` → new `flipping sdk's test/composed-materialize.test.ts:44–61 and test/composed-instructions.test.ts:172–199`

A6 (advisory). The pre-flight's reading holds only load and swap; the other host readings come from the worker.
- C: AC4 old `; and the host readings (AC power, load, swap, disk, no sleep in its window).` → new `, and load and swap at each end; the worker's own host readings before and after add AC power and disk, and the power log over the window shows no sleep.`

A7 (advisory). "New code" reads as test code too.
- C: old `ADR, new code or `contracts` change.**` → new `ADR, new refusal code or `contracts` change.**`
- C: old `version move, new code, `contracts` change or ADR` → new `version move, new refusal code, `contracts` change or ADR`

A8 (advisory). Name the form the order fix actually uses.
- C: old `the first of its kind at or after `ledger.run.resumed`, in `fenceHolds`' form.` → new `the first of its kind at or after `ledger.run.resumed`, in `lv02-kill-real.test.ts:73–76`'s form (`fenceHolds` reads the fence so, and the recovery's own settle, which is at or after the first, so this is no weaker).`

A9 (advisory). Two citations are off by one.
- C: old `(`:460–462`)` → new `(`:461–463`)`
- C: old `` `reattach` :460–462) `` → new `` `reattach` :461–463) ``

A10 (advisory). INJ-02i is on the `mid` job, not CELL-02c's.
- C: old `  - the CELL-02c job's real re-attachment is the backend's own `resume`, through the wrapper that keeps the session callback (INJ-02i's cancel point at `mid` r2);` → new `  - every job's real re-attachment (each child takes `reattach`, `legs/lv02-conditions.ts:141–149`) is the backend's own `resume`, through the wrapper that gives the session callback the re-attached handle (INJ-02i's cancel point at `mid` r2, first run on the real backend in the paid `mid` job, since the pre-flight's K = 1 never reaches it);`

L1 (advisory). Every NOTE line in OPEN FINDINGS ends with its owner and status.
- L: §6 old `REC.2's (the ruling's point 4)\`` → new `REC.2's (the ruling's point 4) · owner: FIX.19 · OPEN\``

L2 (advisory). T103g's Plan extensions line has a stale "Next:".
- L: §2 old `in <rounds> round(s).` → new `in <rounds> round(s). Next: FIX.19, then T103h (row 107h) at its close, then T104, the next row in this manifest.`

L3 (advisory). Notes for T103h's insert.
- L: §8 old `  - the CELL-02c job's real re-attachment through the backend's own \`resume\`;` → new `  - every job's real re-attachment through the backend's own \`resume\`, wrapped so INJ-02i's cancel point at \`mid\` r2 gets the re-attached handle; on the real backend the cancel point's \`sleep 60\` runs to its exit before \`next\` (\`lv02-engine.child.ts:627\`), beside \`crashLoop\`'s 60 s wait (\`legs/lv02-evidence.ts:249\`), and \`read.next\` is not asserted;` then the new bullet `  - half B's signature (a subject or scoring run whose records stop after \`sandbox.session.created\`, with no aim; D-T94e-1's reading 5) is an instrument failure that holds its job, stopped by the step's bound (\`legs/lv02.ts:281\`: 30 minutes unless the job passes \`ms\`);`

The rest checks out: every other file:line, the size arithmetic (105 raw, 357 at 3.4, 304 at 2.9), the refusal codes, the out-of-scope list, the CURRENT STATE edit, and the D-T103-1 and CLOSED line forms. No host path appears; the PHASE LOG line has branch names only.

**5. Validator:** one tree-mode run, on a fresh `git archive 6f88ef6c` copy with every placement made. The fill used `<date>` 2026-12-24T17:19:04Z, rounds 1, base 6f88ef6c, the T103g chainTip and the ruling's SHA256. TMPDIR and a `mktemp` shim were inside my directory.
- **Result:** exit 0, "no violations (147 warning(s))".
- **The warnings:** all 147 are `reqindex` mismatches on other tickets. None names FIX.19 or 107g, and there is no `nextTicket` V2 warning. I could not run a baseline count, since the START allows one run.
- **Sizes:** the PHASE LOG entry is 1,206 B, under 2,048. The Plan extensions line is 2,088 B (the validator does not size-check manifest lines). The NOTE line is 517 B.

The directory `<scratchpad>/FIX.19-review/` is deleted, and `test ! -e` confirms it.
