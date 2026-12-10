REVIEW REVISE
Every input hash and the START hash matched. `check-build-memory.sh` was run once in tree mode on the f0d85e18 archive, with the contract, the row after `96b`, the Plan extensions line, the PHASE LOG line, T96's note and the D-T95a.1-2 note each placed once. Stamp 2026-12-10T06:06:12Z, `<rounds>` 2, `<base>` f0d85e1. Result: 0 violations and 118 warnings. These are the 115 accepted lines plus REQ-DX-126 (T2), REQ-POS-316 (T77) and REQ-PLAT-323 (T85), exactly § 6's lines. The PHASE LOG line is 1,486 bytes filled.

**Findings**
1. **Blocking. The census misses a third rejection nobody handles, so AC4 cannot pass as written.** The kernel's `settle` calls `deps.wake` in its first hint (`kernel/src/runs.ts:223–225`). That is before the resume's tariff throw, which comes after a sidecar round trip. The engine's `wake` then runs `void host.held(run)?.exit.then(done)` on the held late handle (`composed-engine.ts:535`), with no rejection branch. With deliverable 5 as drafted, AC4 still reports an unhandled rejection, and the worker would wrongly stop under the "kernel's settle" clause. The commit listener also leaks. Fix: `then(done, done)` at :535, plus mutant M5c.
2. **Blocking. Form (a) changes answers on the other claiming paths, unnamed, and they trip the draft's own stop clause.**
   - A parked `runs/cancel` would answer `refused-before-mutation` (:897–901).
   - F7's held answer would answer `unavailable` with reason `config_invalid` (:782–791; `kernel/src/approvals.ts:158–161`).
   - The start-up sweep would record the run `refused` (`composed-resume.ts:337–339`).
   - Today each of these is a throw (`handler_fault`, or for the sweep a rejection swallowed at :708). The stop clause "an answer class other than AC1 and AC2's" would halt the worker on F7.
3. **Advisory. No case covers the resume's typed refusal,** though REQ-POS-316's stamp names `runs/resume`. Add an AC2 resume leg, which M1b also fails. I checked it lands on `resume_refused` → `answerBefore`: the refusal keeps `kind`, so the path is kept (`contracts/src/errors.ts:31,167`).
4. **Advisory. The drain wording is wrong.** `e.k.c.drain` never rejects: the supervisor's `settled` turns an engine drain that rejects into `completed: false` (`deployment/src/supervisor.ts:201–207`, :483–488). M5a still fails AC4, but by `completed: false`, not by a rejection.
5. **Advisory. Two more held resources, both landed behaviour and not fixed here, should be named:**
   - a drain begun while a resume's build runs (:981, :989);
   - the run scope's content port, which `rebindRunSet` (`composed-run.ts:1214`) may open and which only `keep`'s exit retires (:592).

   I added both to reading (4) rather than renumbering the readings.
6. **Advisory. Four anchors are off:** `settled` starts at :327, `fillerOf`'s test-command case is :207–213, `start` runs to `methods.ts:271`, and `composed` ends at :500.

**Checked and clean:**
- **The claims:** `claim` is called only at :615, :638 and :731.
- **The injections are real and deterministic:**
  - the `...self.request` spread runs a getter (`engine-support.ts:125`);
  - `seamsFor` passes `tariff` through;
  - `authorize` for `runs.cancel` throws synchronously and nothing catches it; the Session authorizes `runs/cancel` (slash form).
- **The mutants:** M1a to M4 each fail their named cases. With an open broker the next connect is refused `config_invalid` (`broker.ts:836`); with a leaked slot it is refused `run_limit_reached`.
- **No landed assertion changes:** no test relies on the throw, and both real kits give every run its `verification`.
- **The records:** the versions, the size sums (287, 632, 803; 618 = 2,012 × 194 / 632), the date rule and the consumers' lines all hold.

**My view on the drafter's points 3 and 4:**
- **Point 3:** the lease and the held handle are the same defect on the same claiming paths, so they belong here. The lease as the named cut is right.
- **Point 4:** keeping `handler_fault` is right. Typing a throw would be a fallback, and REQ-POS-316 allows `outcome-unknown`.

**Replacements**
```
C: «`lateHandle`'s derived `done` (:349) and the host's `then` leave rejections no one observes.» ⇒ «`lateHandle`'s derived `done` (:349), the host's `then`, and the engine's commit hint, which the kernel's `settle` calls while the handle is held (`wake` :535; `runs.ts:223–225`), leave rejections no one observes.»
C: «    - `drain` :973–995.» ⇒ «    - `wake` :520–537, its exit hint :535;\n    - `drain` :973–995.»
C: «and `lateHandle`'s derived `done` (:349) carries a handler. The late handle's» ⇒ «`lateHandle`'s derived `done` (:349) carries a handler, and the engine's commit hint `wake` observes the exit's rejection too (`then(done, done)` at :535), which also drops its commit listener. The late handle's»
C: «     - `startComposedRun` and `resumeComposedRun` resolve that refusal as a value.» ⇒ «     - On the other claiming paths, through the same landed `err` paths, where each threw: a parked cancel's `runs/cancel` answers `refused-before-mutation` with the refusal, appending nothing (:897–901); F7's held answer answers `unavailable` with the refusal's code as its reason (:782–791; `kernel/src/approvals.ts:158–161`), as for any refused resume; and the start-up sweep records the run `refused` with that code (`composed-resume.ts:337–339`).\n     - `startComposedRun` and `resumeComposedRun` resolve that refusal as a value.»
C: «- **The sweep's stop at a rejected resume.** The engine swallows the sweep's rejection (:708), as landed, and the sweep's later runs wait for a restart. Deliverable 2 frees the slot, so the engine serves starts. This is D-FIX.3-1's reading (4).» ⇒ «- **The sweep's stop at a rejected resume.** The engine swallows the sweep's rejection (:708), as landed, and the sweep's later runs wait for a restart. Deliverable 2 frees the slot, so the engine serves starts. Beside it, as landed: a drain begun while a resume's build runs holds its late handle and answers `completed: false` if that build throws (:981, :989); and the run scope's content port that a resume's or parked cancel's build may open (`rebindRunSet`, `composed-run.ts:1214`) is retired only at a kept run's exit (:592). These are D-FIX.3-1's reading (4).»
C: «  - drains (`e.k.c.drain(LATER)`) to `completed: true`, never a rejection.» ⇒ «  - drains (`e.k.c.drain(LATER)`) to `completed: true`.»
C: «  - **After each:** the same engine starts a verified coding run to `ledger.run.completed`.» ⇒ «  - **A resume without `verification`.** On AC4's form of run, with the world's `request` `{ verification: undefined }`, `runs/resume` with the run's head answers `refused-before-mutation`, `config_invalid` at `["fillers","validator"]` (the late handle's exit `resume_refused`, answered before any takeover), and the run's records are unchanged.\n  - **After each:** the same engine starts a verified coding run to `ledger.run.completed`.»
C: «AC1, both legs (the engine's `handler_fault`, the public entry's rejection);» ⇒ «AC1, both legs (the engine's `handler_fault`, the public entry's rejection), and AC2's resume leg;»
C: «and its drain, which rejects;» ⇒ «and its drain, which answers `completed: false` (the supervisor's answer to an engine drain that rejects, `deployment/src/supervisor.ts:483–488`);»
C: «AC4's file, whose run then reports an unhandled rejection.» ⇒ «AC4's file, whose run then reports an unhandled rejection;\n    - **M5c, `wake`'s exit hint without its rejection branch:** AC4's file, the same way.»
C: «  5. the host dropping a handle whose exit rejects, with `lateHandle`'s `done` observed and its `exit` still rejecting;» ⇒ «  5. the host dropping a handle whose exit rejects, with `lateHandle`'s `done` and `wake`'s hint observing it and its `exit` still rejecting;»
C: «- REQ-POS-316: such a `runs/start` or `runs/resume` answers `refused-before-mutation`, appending nothing,» ⇒ «- REQ-POS-316: such a `runs/start`, `runs/resume`, `runs/unpark` or parked `runs/cancel` answers `refused-before-mutation` (F7's held answer `unavailable`), appending nothing,»
C: «  - **no failed resume stays held:** AC4, with M5a and M5b.» ⇒ «  - **no failed resume stays held:** AC4, with M5a to M5c.»
C: «  - an answer class other than AC1 and AC2's `refused-before-mutation` would change;» ⇒ «  - an answer would change other than those deliverable 1 names;»
C: «  - the kernel's `settle` reports an unhandled rejection in AC4 (the kernel is unchanged;» ⇒ «  - AC4's file reports an unhandled rejection that none of deliverable 5's three sites explains (the kernel is unchanged;»
C: «`settled` :329–335» ⇒ «`settled` :327–335»
C: «`fillerOf`'s test-command case :205–212» ⇒ «`fillerOf`'s test-command case :207–213»
C: «`methods.ts:226–265` (`start`)» ⇒ «`methods.ts:226–271` (`start`)»
C: «`composed` :411–489» ⇒ «`composed` :411–500»
L: «engine cases and twelve mutants» ⇒ «engine cases and thirteen mutants»
L: «(4) the start-up sweep stops at a rejected resume, which the engine swallows, so the sweep's later runs wait for a restart;» ⇒ «(4) the start-up sweep stops at a rejected resume, which the engine swallows, so the sweep's later runs wait for a restart; beside it, a drain begun while a resume's build runs answers `completed: false` if that build throws, and the run scope's content port a resume's or parked cancel's build may open is retired only at a kept run's exit;»
N: «Twelve mutants: M1a to M1c, M2a to M2c, M3a to M3c, M4, M5a and M5b.» ⇒ «Thirteen mutants: M1a to M1c, M2a to M2c, M3a to M3c, M4, and M5a to M5c (M5c: `wake`'s exit hint, :535, which the kernel's `settle` calls while the late handle is held).»
N: «| AC4 | resume's throw at the tariff; then a start, the parked cancel, the drain | M2b, M3b, M5a, M5b |» ⇒ «| AC4 | resume's throw at the tariff; then a start, the parked cancel, the drain | M2b, M3b, M5a, M5b, M5c |»
```
Each old string was checked to occur exactly once, applied in order, against copies of the drafts in my directory.

**Operator points:** none.

**Writes:** none outside `/private/tmp/claude-501/s/529820194874/scratchpad/FIX.3-review-1/`, which is now deleted. One disclosure: the harness saved one long Read output of the contract draft to this session's `tool-results` file, and I read it there, read-only. I ran only the allowed git forms at f0d85e18.

harness: claude-code/claude-opus-5-5/xhigh