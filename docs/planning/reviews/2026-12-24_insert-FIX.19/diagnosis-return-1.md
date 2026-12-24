DIAGNOSIS-BLOCKED PREFLIGHT

**Blocker: a second landed defect, in T103g's own pre-flight check.** With the half-A trial diff, the real run got through all five jobs. It then failed only at `packages/reference-agent/test/lv02-real.test.ts:288` (`[true,false]`).
- The cause, read from code: `:117–119` takes each record kind's first record in the whole run. So `settled` is the header materialisation's own settle (seq 17, ADR-319), not the B3 recovery's.
- The real records show the order does hold. b3 r1 has `ledger.run.resumed` 43, then `sandbox.fence.applied` 44 (stopped 1, confirmed), then the recovery's settle 50.
- The fixture's `fenceHolds` (`legs/lv02-conditions.ts:245–255`) and `lv02-kill-real.test.ts:73–76` both read from `resumed` on.
- Fix: `preflight-order.diff` (+6/−1). Checked offline against run 1's records only: [43,44,50] true. It was not re-run, since this START allows no second real run for it.
- Inferred from the reading: the census check after it would pass. Reports ok, claims "regenerated", and every job has sent 0, unanswered 0, egress [].
- Not in this START either: the kernel log has 34 `node` denials (file-read-data) of the host user's real-home `.CFUserTextEncoding`, from sandboxed commands. They are not aborts. Earlier runs had no such lines because no command ever ran.

**1. Half A: confirmed (read and measured).**
- The sandbox core calls `setup(made, request, options)` (`sandbox/src/sandbox.ts:407`). The wrapper (`lv02-engine.child.ts:450–451`) passes the reference alone.
- `render(request.profile…)` (`macos/backend.ts:1033`) then throws, and `.catch(unreachable)` (`:385–386`) answers `backend_unreachable`.
- Why T103b needed `reattach` at fixture (`:458–463`): the fixture providers have no `resume`, and a killed child's in-memory file map dies with it.
- The real `resume` (`backend.ts:1045–1078`) reads the stored placement under the job world's state root and re-renders the stored profile. The workspace is on disk, so a killed child's files survive. Measured: all five jobs' resumes completed on real.
- The `half-A.diff` (+15/−7, test harness only):
  - forwards every `setup` argument;
  - keeps the provider's own `resume` on real, wrapped so the cancel point sees re-attached sessions (T103h's INJ-02i at mid r2; not reached at K=1);
  - calls `session` only for a handle that has `exec`;
  - the caller passes `reattach && !input.real`.
- No other wrapper in `test/` or `test/legs/` drops a provider argument that matters:
  - `legs/lv01-fixture.test.ts:347` drops `probe`'s `options`, but it sits on a fixture provider and on a copy the core never calls. Harmless.
  - The probe wrappers forward `(p, ...more)`: `lv03-job.test.ts:193`, `lv03-real.test.ts:66`, `legs/lv03-host.ts:343`.
  - The exec and writeFile wrappers and `cancelHold` spread their arguments.
  - `recording` replaces the fence at fixture only (`:741`).

**2. Half B, the path (read from code unless marked):**
- Sandbox core (`:407`, `:385`) → `backend_unreachable`.
- `materialization` returns the open's refusal (`run-parts.ts:328–335`); so does `materializeHook` (`:373–380`).
- `ready()` (`composed-run.ts:1009–1012`); `instructionSet` returns `err(held)` (`:2275–2285`).
- The `createRun` wrap returns `err` after the header has committed (`:2246–2248`).
- The kernel's `!opened.ok` branch (`kernel.ts:1088–1096`) tells authority's seam "the header group was not committed", which is false here. It returns `suspended/recording-degraded` without appending and without an `unrecorded` entry (compare `close` at `:2770–2795`). So no `ledger.run.suspended` is ever written.
- `closingWith` (`composed-run.ts:660–686`): `releaseRecordedStop` (`:642–657`) keeps the lease, and the broker's `stopped` becomes the last record.
- The eval: `trial` (`evals/src/runner.ts:383–391`) → `ended` (`:310–333`) reads terminal kinds only (`:190`, `:319`) and waits on `wake` (`:330`). `eval-path.ts:751` calls `runner.run(version)` with no signal (`:313`), so the wait is unbounded. A written suspension would not end it either, since `ended` reads terminals only.
- The build already records this as its reading: D-T94e-1 (5), ADR-319 decisions 2 and 8, D-T94n-2 (OPEN, owned by REC.2).
- Spec rows read: REQ-KRN-131 (only driver stops leave a run suspended), REQ-POS-706 (`recording-degraded` is for a failed append; recording never stops silently), REQ-POS-1300 (every run records a typed terminal), REQ-ARCH-1501 (the C0 runner seals the subject), REQ-EVAL-118 and -103.
- Inferred: a refused setup is not a driver stop, so the spec wants a recorded terminal. No C0 row bounds the eval's wait on a subject.

**3. Probes.**
- **(a) fixture.** `packages/sdk/test/zz-diag-a.test.ts`, run through `evalWorld`'s `subjects` field over a fixture setup that reads `request.profile`, behind a wrapper that passes the reference alone. Run by START's vitest line from `packages/sdk`, under `env -i` with scratch HOME and TMPDIR.
  - Window 15:12:00Z–15:14:01Z; AC 100%; load 1.50→1.96; swap 4,648/6,144 MB; 26 GiB free; no sleep.
  - One subject run: created, plan, grants, strategy, started, broker started and ready, `egress.policy.loaded`, bindings, mint, probe, `sandbox.session.created`, broker stopped. That is T103g's run 3 exactly.
  - The eval was still pending at 120,007 ms.
- **(b) real.** The pre-flight's `COMMAND` as written, with half A applied (pid 75041).
  - Window 15:16:17Z–15:16:47Z (30 s); exit 1, only at `:288`; AC 100%; load 2.19→2.60; swap 4,648 MB; 26 GiB free; no Sleep or Wake line.
  - Every job completed and scored. c02c's third trial was operator-excluded, its run waiting. Every kill was a drained SIGKILL; checkers 0, holds [], teardown stopped [] and unconfirmed [].
  - REQ-RUN-328 and REQ-KRN-131 hold, as landed.
  - Kernel log, 36 lines: the 34 `node` denials above, one findmybeaconingd, one logd_helper. No `sandbox-exec` line, no network denial, no abort.

**4. Diffs** (unapplied, in `<scratchpad>/preflight-diag/diffs/`):
- `half-A.diff`, SHA256 83f1b99b94d6467bdfb9dbf1dd9ecccad373d9fff49d3d569841d6f1ec03c5ca. Without it, mid stalls (runs 1–3, probe a). With it, the fixture `reattach` path is unchanged. Each diff passed tsc, prettier and eslint, but no landed fixture suite was re-run with it.
- `preflight-order.diff`, SHA256 b6285e25c3189d49eb9a9818af98f20ad21ec1a6331a75ceb15d0c72562104b0. The case that fails without it is `:288`.
- **No half-B diff:** the stop rule cut it. Untried direction, inferred:
  - In the wrap, hold a refusal that comes after the hand-over and return `ok(w)`. `lateAdmission` (`:1626`) answers it first as refused `unsupported_requirement`, so the run ends `refused` with cause `policy` (ADR-320 decision 3) before any model call.
  - It touches `sdk` only, with no new code and no exported type change, so no api drift.
  - It flips two landed cases from suspended to refused: `sdk/test/composed-materialize.test.ts:44–61` and `composed-instructions.test.ts:172–199`. It also amends ADR-319 decisions 2 and 8 and D-T94e-1 (5).
  - Cause `infrastructure` (re-run twice) instead would need a `kernel` change to `LateAdmissionAnswer` (signature-changed).
  - Half A alone takes the pre-flight off this path.

**5. Size:** half A is 22 changed lines in the harness, no product change and no new case; the order fix is 7 lines. Half B estimate: about 15 source lines, about 20 lines across the two flipped cases, and one new eval-path case of about 60.

**6. Landed runs (inferred from their landed records):** on the eval path, half B shows as a hang. LV-01's and LV-03's paid jobs, and `lv01-real`/`lv03-real`, all assert completed reports, so none could have met it silently. `lv02-kill-real.test.ts` uses the plain child (`own` with no `withSources`). I did not audit the plain and HOST-form real cases for a `suspended` exit accepted as an end.

**State:** both files reverted to HEAD (`lv02-engine.child.ts` 2f7c702f…, `lv02-real.test.ts` fbe33d5c…), probe file deleted (`test ! -e` checked), sdk src untouched (07f2aabf…). `git status --porcelain` is empty; HEAD is 6f88ef6c8ba1d1d7a83b382dba5823632df04602. Readings are in `<scratchpad>/preflight-diag/probes/`:
- `a1.json`, SHA256 39d1571c…
- `real1-reading.json`, SHA256 2d1a89c5…
- `real1.log`
- `real1-klog.json`
- the before and after host files

The scratch directory stays until you say I'm done.
