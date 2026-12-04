# T94n.1a: drafter's notes (DRAFT-BLOCKED)

Written 2026-12-03T15:06:19Z by T94n.1a's drafter (harness: claude-code/claude-opus-5-5/xhigh). Read at cadf25dc. Every work file named in the START was re-hashed equal before it was read.

## 1. Status

**Blocked on the START's version stop.**
- D-T94m.2-1's `error`-close half (paths 1, 3 and 4) has no sound form in `context/src/transcript.ts` that keeps every exported type.
- The rule T94n.1's notes § 6 give withdraws an earlier, answered response on two reachable paths (§ 2.2).
- A sound fold needs one member the view does not have, so `context` would move past a patch (§ 3, form A).
- The patch-only forms are either much larger (B) or leave a residual (C).

So the contract and `ledger-lines.md` are not written. The retry half (paths 2 and 5), the `exec` push and the resumed turn are designed in full below (§§ 2.4, 4 and 5), so a resumed draft can go straight to writing once the form is ruled.

## 2. The finding

### 2.1 The rule as T94n.1 drafted it

T94n.1's `notes.md` § 6 (round-2, SHA256 820028b5…) gives this rule. On `ledger.step.closed` with `stop: "error"`:
- take the latest call in `view.calls` whose purpose is in `TRANSCRIPT_PURPOSES`;
- withdraw that call's `model` item, if the view holds one.

It rests on "each step has one transcript call", and holds that a later step's failed call, which has no item, withdraws nothing.

### 2.2 Two reachable counterexamples

The rule reads the latest transcript call, which is not always the closing step's own.

**(a) An `error` close before the step's request is recorded.** The kernel commits the close, but no `model.call.requested` of the step exists:
- `uncut()` (`kernel/src/kernel.ts:1657–1669`) at :1675 or :1709. This is a turn interrupted after `ledger.step.opened` (:1623) and before the attempt.
- A step deadline before any attempt's `start` event. `model.call.requested` is committed only at `start` (:1413–1419, :1475–1478), then `fired === "step"` (:1774).
- A host stop before `start`, through the drive's group (:2659–2668).

In each case, the latest transcript call is the previous step's. If that step's response proposed calls and they were answered, the rule withdraws it. Its answers then answer no call and render as the user's text (`context/src/assemble.ts:825–827`).

**(b) A judge step's `error` close.**
- A judge step is a model step: `d.purpose === "judge"` (:1608), with its own `ledger.step.opened` (:1623).
- Its call's purpose `judge` is not a transcript purpose (`transcript.ts:101`), so the latest *transcript* call is the main step's before it.
- A judge step closed `error` with a completed call (paths 1, 3 or 4) therefore withdraws the earlier main response, answered or not.

Both break security check 2 ("no withdrawal of a response whose calls were answered … a judge's call never counts").

### 2.3 Why the fold cannot tell the closing step's call, under a patch

The fold needs one fact: which call, if any, the closing step requested. No record it can read carries that fact.
- **The close.** `ledger.step.closed` carries `{turn, step, stop, proposed, truncated}` with scope `{turn, step}` (`kernel.ts:1762–1766`; the draft helper, :537–542). It names no call.
- **The call records.** The composed run's call records carry no step. `run-model.ts:291–344` passes no `step` to `requestedDraft` or `completedDraft`, so `model/src/records.ts:92–98` adds no scope. `EventScope` has no call member (`contracts/src/generated/types.ts:418`).
- **The view.** `TranscriptView` and `TranscriptItem` (`transcript.ts:42–91`) hold no member for the open step. Both are printed in `context/api/index.api.json` (`TranscriptView` at :1192–1209).
- **Adjacency.** The `previous` hash does not work either. The guard's `afterResponse` can append between the completion and the close (:1517–1535), and path 4's resume appends between them.
- **Content.** The fold is synchronous over envelopes, and `model.call.completed`'s `toolCalls` count (`records.ts:225`, :262) is gone by close time.

### 2.4 What is sound under a patch: the retry rule (paths 2 and 5)

- **The rule.** `SOURCES` gains `kernel.retry.scheduled`. On it, under any `errorClass`, the `model` item whose `call` is the payload's `call` is withdrawn: removed, as the materialisation's settle removes its place (`transcript.ts:235–239`).
- **Why it is sound:**
  - A retried call was never closed normally: tools are proposed and dispatched only after a `finish` close (`kernel.ts:1722–1759`). So its completed attempt was never answered.
  - Judge and summariser calls never have items.
  - A retry of a failed call, or the resume's `aborted` retry (:1624–1638, for a call neither completed nor possibly run), finds no item.
- **The paths it covers:**
  - path 2, a timeout's retry (:1822–1835, `errorClass` `timeout`);
  - the fifth path, the overflow `finish` retried through `overflowed` (:1642–1652, :1731–1733, `errorClass` `context_overflow`). This is the widening ruling 1 for T94n.1, point 4, asks for.
- **The schema version** goes to 3, by ADR-310's convention: a lineage holding these paths folds differently. `context/test/cases.ts:623` checks `includes`.
- **`composed-context.test.ts:313` (the case at :305–334).** No landed assertion changes. Before and after: the exit is `completed`, the records read `[["overflow","applied"]]`, the retries read `["context_overflow"]`, and the last completion is a stored turn.
  - What changes is the retried attempt's request. Before, it carried "Too long." as the last assistant turn, unless the overflow compaction covered it. After, it does not.
  - The case gains that assertion. The overflow compaction moves the epoch, so `prefix_unstable` (`assemble.ts:977–987`) is not reached.
- **ADR-310 does not intend the kept response, so there is no stop on that ground.**
  - Decision 10 (its line 58) stores a retried attempt's response as the stored turn. That is about the response's form, not a reason to keep the first attempt's.
  - Decision 13's reading for REC.2 (its line 72), "a turn with fewer answers than calls … renders its unanswered calls", describes landed behaviour, which D-T94m.2-1 was opened to close.

## 3. Forms for the `error`-close half (paths 1, 3 and 4), for the coordinator's ruling

### A (recommended): the fold remembers the open step's call. `context` 0.8.0, a minor

**The form:**
- `TranscriptView` gains one optional member, the open step's transcript call (for instance `readonly stepCall?: number`).
- `SOURCES` gains `ledger.step.closed`.
- A first-attempt `model.call.requested` with a transcript purpose sets the member (not `retry`, which keeps the number).
- Any `ledger.step.closed` clears it. On `stop: "error"`, the `model` item of that call is withdrawn first.

**Why it is sound on every path:**
- Paths 1, 3 (both the stop's group and the drive's) and 4 each withdraw their own call's response.
- A pre-request close has no member set.
- A judge step's call does not set it.
- A step whose request failed has no item.
- Resume refolds it from the lineage alone, so nothing is held across a crash.
- With the retry rule, all five paths close.

**What it costs:**
- `TranscriptView`'s printed signature changes, so the gate would read `context` as more than a patch.
- `kernel`'s and `sdk`'s `@heniochos/context` `^0.7.0` ranges move to `^0.8.0`.
- That is `kernel`'s one change outside its tests: its manifest, plus whatever version the gate gives it. This is the START's stop.

**The cases:**
- T94n.1's design: five `kernel` cases over `foldLineage`, one per path, each red first, on `compactionRig` (path 5) and `rig`.
- One `context` case for the negatives: (a), (b), a text-only response kept, and a summariser's call never counting.

### B (patch): `assemble.ts` stops rendering a response whose calls are not all answered

**The form.**
- `renderHistory`'s drafts are checked against `requestParts`' own pairing (`assemble.ts:829–889`). A `model` draft whose stored turn (`turnOf`, :796) has a `tool_call` left unanswered when its turn closes is not rendered.
- The check runs over the whole history. It applies to the `full` view and to the `summarize` span, with the span's bounds found before the omission (:548–552).
- The retry rule (§ 2.4) still goes in the fold.

**Why it is sound.** It reads content, so the step boundary does not matter. Check 1 holds on every path, and check 2 holds: answered and text-only responses are kept.
- `requestParts` is unchanged, so `readRequest` rebuilds every stored chunk list byte for byte.

**What it costs:**
- There are two mechanisms. The P-transcript keeps the response, and only requests omit it.
- The `kernel` rig stores plain text, not the stored turn (`kernel/test/compaction-support.ts:188–209`). So each path's red-first case must assemble a request. That means `context` fixture lineages per path, and `kernel` cases that capture each path's lineage and assemble it through a new kit.

### C (patch): positional, in the fold

**The form.** On an `error` close, the last item is withdrawn if it is a `model` item whose call is the latest call of any purpose in `view.calls`.

**Why it is sound for calls:**
- Check 1 holds.
- An answered response is never last.
- A judge call, if requested, is the latest call.

**The residual:**
- A text-only response of an earlier, normally closed step is withdrawn when a later step closes `error` before its request, with no transcript item between.
- This is reachable: a same-turn step, or a `continue` turn (:2619–2645), after a text-only finish, then a case of § 2.2 (a).
- It needs a new DEFERRALS row for the residual.

## 4. Deliverable 2: the `exec` placement's turn push (designed; unchanged by the ruling)

**The form, confirmed against T94m.2's committed deliverable 3 (:108–112) and ADR-331 decision 3.**
- In `sdk/src/defaults/run-broker.ts`, `turn(n)` (:430–433) also keeps `current = n`.
- `dispatch` runs `load` (:456), and `holding` names the dispatch (:460). Then, if `current` is set, it adds `${id}\u0000${current}` to `pushed` and awaits `broker.turn(id, String(current))`, its refusal ignored as the model push's is. Only then does it `mint` (:462–467).
- `answered` is untouched, so `named` still waits only on the model placement's push.

**What follows from it:**
- The binding (:234–238) already accepts any pushed pair.
- `revoke` deletes the placement at `settled` (:469–478), so the count still spans one dispatch, now under the turn pushed at it.
- On a resumed run, `current` is the kept turn, pushed at the admission (§ 5), so recovery's re-executions count under it. Their interrupts are inert until `reenter` holds the turn (`kernel.ts:2434–2444`, :3103–3109).

**The cases.** Two `sdk` cases, over the composed run's dispatch (`validatorGate`, `composed-run.ts:840–871`):
- **The interrupt.** A dispatch's third same-reason refusal interrupts the pushed turn. The no-push mutant fails.
- **The records and the order.**
  - The dispatch's decided records name the open turn, and the next turn's dispatch counts afresh. The stale-turn mutant fails.
  - With `composition.egress`'s `turn` held, no `mint` precedes its answer. The not-awaited mutant fails (security check 3).
- **The refusing command** is a fixture-backend program, added to the support's programs list (`composed-support.ts:519–526`).

**The landed cases that change:**
- `composed-interrupt.test.ts`'s interim assertions on the `exec` count. T94n.1's § 2, deliverable 5, priced them at 5.
- `composed-mcp.test.ts:165`'s `pushed` gains `exec-t94c:1` if that run dispatches the validator's `CHECK` (`composed-support.ts:476`). The worker confirms this; the no-server-push assertion stands.
- `composed-interrupt.test.ts:185` (`pushes` `["1","2"]`) records the model placement only and does not change.

**The census.** The world's stand-in `turn` answers `ok` and records nothing (`census-world.ts`; ADR-331 decision 14), so the census passes unchanged.

## 5. Deliverable 3: the resumed turn and its binding (designed; unchanged by the ruling)

The design base is T94n's ledger lines § 7 (round-3, SHA256 56631a38…) and ADR-331 decision 12. It is confirmed at cadf25dc.

**The wrap.**
- `RunCalls` (`run-model.ts:56–66`, internal) gains the observe-only wrap as a member.
- `finish` (`composed-run.ts:1456–1489`) applies it to the resumed writer it answers, innermost, as `createRun` does (`run-model.ts:167–174`). Any T94n.1 wrap of that writer stays outside it [T94n.1].
- So each `ledger.turn.opened` a resumed run commits calls `broker.turn`.
- `identify` then reads a resumed run's own `requested` records, not the writer's head (`run-model.ts:223–234`). That is a change to the resumed run's `CallIdentity.observation`, for review. No landed resumed case asserts it.

**The kept turn, and where its push goes.**
- The kept turn is the record's last `ledger.turn.opened` with no later `ledger.turn.closed`, as `kernel/src/state.ts:169–172` folds `openTurn`.
- It is pushed once, with `broker.turn(kept)`, **directly after T94n's admission (`broker.admit`, `budget.open`) inside `recover`, in the gate the takeover hook returns** [T94n; ruling 5 for T94n, point 1].
- So it lands after the model placement is loaded and before the fold, any recovery dispatch and the first model request, which `named` holds until `turned()` answers (`composed-run.ts:599–602`).
- A push before the admission would be refused "no such placement" and ignored. The no-push mutant's case guards that.

**The binding.**
- After `kernel.resume` or `kernel.unpark` (`composed-resume.ts:162`), the resume binds `broker.value.interrupts((t) => handle.interrupt(t))`, as `startRun` does (`composed-run.ts:453–454`).
- It goes before `closingWith` (:164).

**The cases.** Two `sdk` cases, over `lease-support.ts`'s `modelStub`, `leaseWorld` and `startLeased` with `BuildOptions.modelPolicy`. Each is a run host-stopped inside an open turn and resumed by a fresh composition.
- **The push.** The kept turn is pushed before the first model request, and its refusals count under it. The no-push mutant fails.
- **The binding.**
  - A third same-reason refusal in the pushed turn interrupts it through the resumed handle.
  - An event naming a turn the composition did not push for this run interrupts nothing (security check 4). The event is delivered through the `egress` wrap's client deps.
  - The unbound mutant fails, and so does a mutant that skips the `pushed` check.
  - Neither case asserts anything about the live lease, which is T94n.9's.

## 6. The size, at the band's middle

The prices are T94n.1's (its notes § 2): an `sdk` case about 46, a part's case about 40, a mutant inside its case about 15, and source about 1.975 times its plan.

**By deliverable** (earlier prices / at 1.7 times):

| deliverable | A | B | C |
|---|---|---|---|
| 1, D-T94m.2-1 (five paths) | 400 / 680 | 642 / 1,091 | 372 / 632 |
| 2, the `exec` push | 176 / 299 | 176 / 299 | 176 / 299 |
| 3, the resumed turn and binding | 167 / 284 | 167 / 284 | 167 / 284 |
| shared (`sdk` manifest, the scan's `TESTS`, the census re-run) | 20 / 34 | 20 / 34 | 20 / 34 |
| **total** | **763 / 1,297** | **1,005 / 1,709** | **735 / 1,250** |

**Deliverable 1, by part:**
- **A:** `context` source 59 (a plan of 30); the API report 10; manifests 3; `context` test 120 (three cases); `kernel` test 200 (five cases); `sdk`'s overflow assertion 8.
- **B:** `assemble.ts` 49 and `transcript.ts` 24; manifest 1; `context` test 320 (five path lineages and three negatives); `kernel` kit 40 and test 200; `sdk` 8.
- **C:** source 43; manifest 1; `context` 120; `kernel` 200; `sdk` 8.

**Deliverable 2:** source 16, two `sdk` cases 92, three mutants 45, the refusing command 15, and changed landed assertions 8.

**Deliverable 3:** source 30 (a plan of 15: the wrap member, its use in `finish`, the kept turn's read and push, and the binding), two `sdk` cases 92, and three mutants 45.

**By file, under A** (earlier prices / at 1.7 times):

| file | A |
|---|---|
| `context` `src/transcript.ts`, `api/index.api.json`, `package.json` | 70 / 119 |
| `kernel` `package.json` (the range) | 2 / 3 |
| `context` test (three cases) | 120 / 204 |
| `kernel` test (five cases, one new file) | 200 / 340 |
| `sdk` `src/defaults/` (`run-broker.ts`, `run-model.ts`, `composed-run.ts`, `composed-resume.ts`) | 46 / 78 |
| `sdk` cases, with their mutants and the changed landed assertions | 290 / 493 |
| `sdk` test support (the refusing command) | 15 / 26 |
| shared | 20 / 34 |
| **total** | **763 / 1,297** |

**Against the cap.** Each form's middle at 1.7 times stays under about 1,750; B comes closest, at about 1,709. No cut is needed under any form.

**The checkpoint** comes after deliverable 1, the form the composed cases' folds rest on. It stops past 1,750 × deliverable 1 / total:
- A: about 917;
- B: about 1,118;
- C: about 886.

## 7. The census (T94k.3, ADR-323, ADR-327, ADR-331 decision 14)

- **The `exec` push** meets the stand-in `turn`, which answers `ok` and records nothing.
- **No census cell's fold changes.** The new sources (`ledger.step.closed`, `kernel.retry.scheduled`) change the view only where a completed call is retried or its step closes `error`, and the census's runs do neither.
  - Under A, the open-step member is set and cleared within each step and is absent at each close.
  - `census.ts:104` checks `@heniochos/context#assemble` for requested and completed only, so the census passes unchanged.
- **The `kernel` kits** a test-only change runs:
  - `support.ts`'s `rig` and `manualTimer`;
  - `compaction-support.ts`'s `compactionRig`, with `foldLineage` (:140–151);
  - `interrupt.test.ts`'s held model that finishes in the drain;
  - `resume-support.ts`'s `standInResumer`;
  - the `interrupt`, `resume` and `compaction` suites re-run.

## 8. The security checks, each with the case that fails without it (form A)

1. **No next request carries a proposed call without its result, on each of the five paths.** Each path's `kernel` case is red on the landed fold. The fold holds the completed response with no answer.
2. **No answered response is withdrawn.**
   - A normal close keeps its response.
   - So do (a) a later pre-request `error` close and (b) a judge step's `error` close.
   - A summariser's call never counts.
   - The `context` case's negatives are red under T94n.1's rule and under a positional rule (C's residual).
3. **No `exec` dispatch is minted before its turn is pushed.** The held-`turn` case's not-awaited mutant fails.
4. **No resumed event interrupts a turn the composition did not push for that run.** The resumed binding case fails under its skip-the-`pushed`-check mutant.

Host safety is as the START states: no provider call, no network, per-test temp roots, `kek-file` custody, a child killed only by its own test, and no real `sandbox-exec`.

## 9. The rows, preliminary (confirmed at cadf25dc and against the two frozen drafts)

| row | at cadf25dc | T94n's / T94n.1's drafted notes | this insert's note |
|---|---|---|---|
| D-T94m.2-1 | OPEN; four paths, owner T94n.1 | T94n.1's note gives it here, with the fifth path and its notes § 6 as the design base | flips DONE if all five close (A); records that the `error`-close form is the ruled one, not § 6's rule as drafted |
| D-T59-5 | OPEN | T94n's note: "Stays OPEN for T94n.1a, T94n.8, T94n.9 and T97"; T94n.1's gives the `exec` push here | the `exec` push and the resumed turn met; stays OPEN for T94n.8, T94n.9 and T97 |
| D-T94m.2-2 | OPEN; reading (7): "the `exec` count spanning one dispatch under no pushed turn until T94n.1" | T94n.1's: reading (7) reads T94n.1a | reading (7) now reads under the turn pushed at that dispatch, still one dispatch; adds a resumed run's kept-turn count starting fresh on the new broker, with recovery's re-executions under it, if the ADR marks it |
| D-T94g.1-1 | OPEN for cuts 2 and 3 (T94n's); point 3 met at T94j | none at insert | nothing of it closes here; no note unless the coordinator wants the cross-link to D-T94m.2-1 |

## 10. Points for the coordinator

1. **The form of D-T94m.2-1's `error`-close half.**
   - A is sound and small, and it is the START's stop: `context` 0.8.0, with `kernel`'s and `sdk`'s ranges at `^0.8.0`.
   - B is a patch at about 1,709 at 1.7 times, with two mechanisms.
   - C is a patch at about 1,250, with a residual that needs a new row.
   - The retry half is a patch in any form.
2. **T94n.1's drafted note.** T94n.1's round-2 note on D-T94m.2-1, and its T94m.2 amendment, name its notes § 6 as the design base. That rule is unsound as drafted (§ 2.2). You may want T94n.1's notes corrected before it lands; otherwise this insert's note records the ruled form.
3. **The resumed writer's wrap** also changes `identify` for resumed runs (§ 5), for review.
4. **Not run:** `check-build-memory.sh`. No contract or ledger lines were written, so there is no tree to check.

## 11. The resumed draft, under ruling 1 for T94n.1a (DRAFT-READY)

Written 2026-12-03T15:41:35Z by the same drafter, resumed (harness: claude-code/claude-opus-5-5/xhigh). Sections 1 to 10 above are the blocked draft's, kept as written. Where this section differs, it governs.

### 11.1 Inputs, each re-hashed equal before it was read

- Ruling 1 for T94n.1a, `_coordinator/2026-12-03-T94n.1a-ruling-1.txt`, b1b33e37a2e879538d8e8c01434f83184a16ef415599837b4e645e78c1ca3fcc. The START, 91118019e5d08012af2c3fc24d3b83407bf23752ac3dfc3b22c1c53b4e5de343, was re-hashed and re-read.
- T94n.1's round-3 drafts:
  - contract 0914174564e98ba17c3ce51da07a47800a364a9f36fb2e7550611538bd7f2739;
  - `ledger-lines.md` 18a3548c8f0f0feb7caa39a36bd1fa3f33c92c501e5b83b3ffa1a97763a337b2;
  - `notes.md` 3a96915186c80add5fee3a3941c1f69b1643254e2728e8bb03c69f0039451025.

  They replace the round-2 drafts the START named.
- T94n's committed contract at 1c6da9af, f4d2ac4ca2fba122506f6743bee3895c7c916ff76c8e16fb04d23fef57e79b99. The [T94n] marks were read against it.
- At 1c6da9af: the manifest (chain rows 95m to 96, the index rows, `## Cross-cutting invariants`, `## Operating rules`), the LEDGER (CURRENT STATE, and the PHASE LOG `inserted` lines of T94m.3 and T94n), DEFERRALS (D-T59-5, D-T94-1, D-T94m.2-1 and D-T94m.2-2), and T94m.2's, T94m's, T94f's and T95's amendment notes naming T94n.1a.
- The chain notes, 3d780dec7dd1164fab02569cc939c19044feb4e33ed26a9a8c3ced5c271c6259: the T94g, T94g.1 and T94m.2 sections.
- `BUILD/tools/accepted-warnings.txt`, 12b92be795880fb637305eaa09a6740b8134dbb7ee32bb21bd32263ddb3ca982 (72 lines).

### 11.2 Choices

1. **`kernel`'s version.** The contract says which change it is: the manifest's peer range only. The version moves only as the gate sizes it, and the expected reading is none (0.12.0 kept). The precedent is T94g.1, whose versions moved `kernel`'s range to `^0.7.0` and named no `kernel` version (chain notes, T94g.1). No ADR found states how the gate sizes a dependent's range move. ADR-040's bump rule reads the API reports, and ADR-052 covers `contracts`' peers only. So the contract has the worker take what the gate reads and record it.
2. **`context`'s version** is 0.8.0 from 0.7.1. The reading point's `context` is 0.7.1, not the 0.7.2 patch the START's stop named.
3. **The `exec` push is awaited before `mint`.** T94n.1's ledger lines left this to this drafter. Awaiting is what makes security check 3 hold, and its not-awaited mutant is AC2's.
4. **The `context` case's mutants.** The ruling gives four negatives in one case. A mutant that a negative kills is named for each:
   - T94n.1's superseded rule fails (a) and (b);
   - the positional rule (form C) fails (c);
   - a member taken from the first request of any purpose since the last close fails (d).

   A plain "any purpose sets the member" mutant kills none of them: a judge's or summariser's call has no item to withdraw, and a later transcript request resets the member. So it is not named.
5. **The `kernel` cases' mutants:** the `error`-close withdrawal removed (paths 1, 3 and 4), the retry withdrawal removed (paths 2 and 5), and the retry withdrawal limited to `timeout` (path 5). I considered a mutant keeping the member outside the view, lost at the refold, for path 4. It is not named, because a module-level variable would survive within one test process.
6. **`identify`.**
   - Before: a resumed run's observation is always the handed writer's head. That is the request record only when no record follows it before the request.
   - After: it is the call's own request record.
   - The observation assertions are in `composed-model.test.ts` (:59, :121) and `composed-wraps.test.ts` (:159–182), and each runs a fresh run. No resumed case reads `observationId`.
   - The worker confirms this by search.
7. **The chain order.** The binding is one statement on the kernel's handle, between :162 and :164. The observe wrap is innermost in `finish`, as `createRun`'s observed writer sits inside `closingBefore` on a fresh run. Both stand unchanged under either order. Only what wraps them outside differs: T94n.1's close, or the cut's receiver.
8. **`composed-mcp.test.ts:165`.**
   - Before: `[model-<run>:1]`.
   - After: `exec-t94c:1` is added if that run dispatches `CHECK`. `requestOf`'s `verified` depends on the definition's `stopOn`, which is not read here.
   - The worker confirms.
9. **`composed-interrupt.test.ts:185`.** It records every push's turn (`pushes.push(turn)`), whatever its placement. So it is unchanged only if its runs dispatch no `exec` command. The worker confirms it; it was not asserted unchanged outright.
10. **Bound ids.** The ids bound are REQ-KRN-513 and REQ-KRN-550 (T52), REQ-KRN-519 (T75), REQ-KRN-415 (T68), REQ-SEC-413 (T59) and REQ-KRN-122 (T65). T94m.2's REQ-KRN-121 and REQ-KRN-114 are not bound, because nothing here touches input or the precedence.
11. **No new row.** The ADR's REC.2 readings join D-T94m.2-2, as the START's rows section asks ("D-T94m.2-2 gets any readings").
12. **No amendment notes.** Every contract that routes these items already names T94n.1a (ledger lines § 4).
13. **The prefix check.** A withdrawn response was never in any request, so withdrawal cannot shorten a later request's prefix (`assemble.ts:977–987`). This also covers paths 1 to 4, beyond the overflow case's epoch move noted in § 2.4.

### 11.3 The seams

| file | change | owner of the rest |
|---|---|---|
| `context/src/transcript.ts` | the member, two sources, the two withdrawals, schema version 3 | `context` (T52, T94g.1) |
| `context/api/index.api.json`, `package.json` | regenerated; 0.8.0 | — |
| `kernel/package.json` | `@heniochos/context` `^0.8.0`; version as sized | `kernel` |
| `kernel/test/<new>.test.ts` | five path cases | — |
| `context/test/<new>.test.ts` | the negatives case | — |
| `sdk/src/defaults/run-broker.ts` | the current turn; the `exec` push in `dispatch` | lease members: T94n.9 |
| `sdk/src/defaults/run-model.ts` | the wrap as a `RunCalls` member | — |
| `sdk/src/defaults/composed-run.ts` | the wrap in `finish`; the kept turn's push beside the admission | admission and catch: T94n [T94n]; reconnection and rebind in `finish`: T94n.1 [T94n.1] |
| `sdk/src/defaults/composed-resume.ts` | the binding | reopen and close: T94n.1 [T94n.1] |
| `sdk/test/…` | four cases, the refusing program, the overflow assertion, the scan's `TESTS` | — |

### 11.4 The rows

| row | at 1c6da9af, and in T94n.1's round-3 notes | at this insert | at T94n.1a's close |
|---|---|---|---|
| D-T94m.2-1 | OPEN. T94n.1's drafted note gives it here, with the fifth path, form A and the versions | none | flipped DONE under the date rule, or met-not-flipped |
| D-T59-5 | OPEN. T94n's note gives the resumed turn here, and T94n.1's drafted note the `exec` push. Stays OPEN for T94n.1a, T94n.8, T94n.9 and T97 | none | note: both met; stays OPEN for T94n.8, T94n.9 and T97 |
| D-T94m.2-2 | OPEN. T94n.1's drafted note re-points reading (7) here | none | note: reading (7)'s interim ended, plus the ADR's readings (contract, deliverable 6) |
| D-T94-1 | OPEN, with a note per insert | the insert's note | note: items and evidence, no flip |
| D-T94g.1-1 | OPEN | none (ruling, point 5) | none |

### 11.5 The size

The size is as in § 6, form A, with no change: 763 on the earlier prices, and 1,297 at 1.7 times.
- By deliverable: 400 / 680, 176 / 299, 167 / 284 and 20 / 34.
- The checkpoint comes after deliverable 1 and stops past about 917.
- At the last five landed ratios (0.92 to 1.78), it lands near 702 to 1,358.

### 11.6 The PHASE LOG line

`ledger-lines.md` § 3.2 is 1,372 bytes (UTF-8, newline excluded), with the placeholders.

### 11.7 The validator dry run

- **The copy:**
  - built from a fresh `git archive 1c6da9af` under scratch, which holds T94n's insert, so T94n needs no stub;
  - T94n.1's stub after T94n's `95n` row: its round-3 chain row and contract;
  - then this ticket's chain row and contract, the Plan extensions line, the CURRENT STATE edit, the PHASE LOG line and the D-T94-1 note;
  - stamps from the clock (2026-12-03T15:46:29Z).
- **The run:** in tree mode, with `--json` into scratch, TMPDIR in scratch and a `mktemp` shim first on PATH.
  - A first run (copy stamped 2026-12-03T15:43:07Z) gave the same result.
  - Four wording fixes to the contract followed it: the nested backticks at deliverable 2's `composed-mcp.test.ts:165`, the file of the skip-the-`pushed`-check mutant's line, the held model's wording, and AC1's negatives line.
  - The copy was then rebuilt fresh and the validator run again, after the last edit to every file it checks.
- **The result:** no violations and 75 warnings. 72 are on the accepted list (`BUILD/tools/accepted-warnings.txt`, 72 lines, all seen). The other three are the expected ones:
  - this ticket's `reqindex` line;
  - the T94n.1 stub's `reqindex` line;
  - the `nextTicket` line, which reads T94n.1a while T94n has not landed in the copy.

  There are no others.
- **The PHASE LOG line** is 1,372 bytes with its placeholders, under 2 KiB.
- **Order:** only this subsection was written after the final run, and `notes.md` is not in the copy. The copy and the scratch directory were deleted.

## 12. The revision, under ruling 2 for T94n.1a (DRAFT-READY)

Written 2026-12-03T16:26:56Z by T94n.1a's drafter (harness: claude-code/claude-opus-5-5/xhigh). Read at cadf25dc and 1c6da9af, one file at a time.

### 12.1 Inputs, each re-hashed equal before it was read

- The coordinator's ruling 2 for T94n.1a, `2026-12-03-T94n.1a-ruling-2.txt`, SHA256 6913bafcdfa43a61d959f4bc233f1e079ad9f6d8b61faa5c9ded983bdd135d07.
- Review 1, `inserts/T94n.1a/review-1.md`, SHA256 25364f5071900787fa9f5d8b2ccfe074656fe49ac6de9a1d929efe41fd0775c2.
- `apply-review-1.py`, SHA256 e233c4deaab3a35114b4db85ceedc0234083bb7f5393748d36cdacf267297881, read and not run.
- The applied drafts, equal to `round-2/` before this revision: contract 54871468624e6d72a9101bfc56c236b2ac580082db06accb80880db829dcc4c1, `ledger-lines.md` fca3e0a981120c6e5862638bb3b611953bf64866a486fa65b664daaa80e16aed, `notes.md` dbf020b5add04bde6a5db04bb786334f01e60d03a0bf8440da70fa6516c438bb.
- Still in force: the START (91118019…) and ruling 1 (b1b33e37…). T94n.1's round-3 contract (0914174564e98ba17c3ce51da07a47800a364a9f36fb2e7550611538bd7f2739), re-read for its kill support (:120) and its conditional cut (:401).
- Nothing was written to `round-1/` or `round-2/`.

### 12.2 What changed

**The contract:**
- **Deliverable 1:**
  - C8's pass, with its printed-API statement, the statement that no landed `context` case's assertion changes, and the stop;
  - C8's two cases and the skip-every-item mutant;
  - REQ-KRN-539 bound, and a line in the Goal.
- **Deliverable 3:** the cases restated as three (§ 12.4), and "Neither case" became "No case".
- **Deliverables 5 and 6:** the seam admits `oracle.ts`'s C8. The readings add C8's pass, and a resumed run's count under the kept turn or the turn a host stop's resume opens.
- **The ACs and invariants:**
  - AC1 states the printed API and the landed `context` assertions;
  - AC3 names the crashed holder;
  - AC7's ADR notes that it amends ADR-252's C8 (ADR-252:76);
  - one invariant: no withdrawn response hides another item from C8.
- **Notes:**
  - § Load: ruling 2, review 1, REQ-KRN-539 (spec:2652), `oracle.ts` and the battery;
  - bound: REQ-KRN-539 (T76's);
  - ruled: ruling 2's points;
  - settled from the code: items 8 (a host stop closes the turn) and 9 (the overflow's record before its retry);
  - two points left to the worker, and the anchors;
  - the size, the checkpoint and "why an insert".

**`ledger-lines.md`:** the drafted-under line, the chain row, the Plan extensions line, the PHASE LOG line and the D-T94-1 note each name C8's pass and the new size. The PHASE LOG line is now 1,442 bytes with its placeholders.

### 12.3 C8's pass (ruling 2, point 2)

**The finding (review 1, B4), re-read at cadf25dc.**
- C8 (`oracle.ts:228–251`) walks `liveContent` of the fold before the compaction record. It fails any item that the next full request neither shows nor names by a handle (ADR-252:76).
- On path 5 the overflow's record commits (`kernel.ts:1647`) before the retry (:1649–1651), and `compaction.test.ts:90–91` asserts that order.
- So after the withdrawal, the response is live before the record and absent from the retry's request, and C8 fails.

**The pass.**
- C8 passes an item only when all three hold:
  - it is a `model` item;
  - the fold before the request no longer holds it;
  - between the record and the request, the lineage holds a `kernel.retry.scheduled` for its call, or a `ledger.step.closed` with `stop: "error"` at which its call was the open step's call (the member, read from the fold before that close).
- Every other item is checked as before.

**Why no verdict moves for a lineage with no withdrawal.**
- Without the withdrawal the fold removes no item. Compaction and edit overlay their items (`transcript.ts:337–345`; `liveContent`, :451–456).
- So the pass's second condition never holds without a withdrawal, and the pass can be written without the stop.

**The printed API does not move from it.**
- `CHECKS` (:136) is internal.
- `checkStatePreservation`'s signature (:279–283) and `STATE_CHECKS` (:34–47) are unchanged.
- `context` still moves to 0.8.0, for `TranscriptView`'s member alone.

**No landed `context` case's assertion changes.**
- `checkStatePreservation` is called only from `test/state-pres.ts` (:645, :1031, :1036). Elsewhere it is only named: the README, the API reports, `src/index.ts` and `test/docs.test.ts:28`.
- No file under `packages/context` or `packages/testkit` names `ledger.step.closed` or `kernel.retry.scheduled`. The only step kind they record is `ledger.step.opened`.
- The battery's overflow trigger is `model.call.failed` (`state-pres.ts:462–468`). So its two C8 assertions (:771–772, :1048–1049) read the same lineages as before.

**The cases:**
- C8 passes a path-5 lineage, and the case is red on the landed C8 over the new fold.
- With an earlier answered item also dropped from the retry's request, C8 still fails.
- The skip-every-item mutant fails the second case.

### 12.4 The resumed cases' final form (review 1, B2)

- **Why the form changed.** A host stop of `evicted` or `host_shutdown` records `closeTurn("suspended")` (`kernel.ts:2658–2671`), so its resume opens a new turn (:2547–2548) and keeps none. § 5's two host-stopped cases, which § 11 kept, therefore had no turn to keep.
- **The push and binding cases** run over a crashed holder: gone inside an open turn with no stop recorded (`kernel.ts:3039–3044`), its turn held at `reenter` (:2444).
- **A third case** host-stops a run with `stop("evicted")`. The turn its resume opens is pushed through the observed writer before its first model request, and the unobserved-writer mutant fails.
- **The crash comes from T94n.1's kill support** (round-3 :120): its own hook drops the holder at a named point, and the lease lapses under the injected clock.
  - It is T94n.1's deliverable 2, not deliverable 3, which is the only part its conditional cut moves (:401).
  - So the kill support lands before this ticket under either order.
  - The kill point is left to the worker.

### 12.5 The size, re-priced (ruling 2, point 4)

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1 (C8's pass about 10, and its two cases with their mutant about 30, added) | about 440 | about 748 |
| 2 | about 176 | about 299 |
| 3 (the host-stopped case about 46, added) | about 213 | about 362 |
| 4 to 6 | about 20 | about 34 |
| **total** | **about 849** | **about 1,443** |

- **By file** (earlier prices / at 1.7 times):

  | file group | earlier | at 1.7 |
  |---|---|---|
  | `context` `src` (transcript and oracle), API report and manifest | 80 | 136 |
  | `kernel`'s manifest | 2 | 3 |
  | `context`'s cases | 150 | 255 |
  | `kernel`'s cases | 200 | 340 |
  | `sdk`'s `src/defaults/` | 46 | 78 |
  | `sdk`'s cases | 336 | 571 |
  | `sdk`'s test support | 15 | 26 |
  | shared | 20 | 34 |

- **The middle at 1.7 times** is about 1,443, under about 1,750. No stop.
- **The checkpoint** comes after deliverable 1 (440 / 748). The rest is about 409. The stop-past figure is 1,750 × 440 / 849, about 907.
- **At the last five landed ratios** (0.92 to 1.78), it lands near 781 to 1,511.

### 12.6 The possible sixth path (ruling 2, point 3; read only, no case and no contract text)

**The claim.** A resume after a `finish` close whose calls were never intended may end `call_not_proposed`, because `proposed` is not restored on resume (`kernel.ts:2150–2155`).

**Reading: not reachable as stated through any landed strategy. It is reachable through a custom kernel strategy. And the same window, through the landed strategies, leaves the calls unanswered.**

**Evidence.**
1. **Nothing restores the drive's last step on a resume.** `last`, `outcomes`, `proposed` and `history` start empty (:1166–1171), and are set only at a step close within the same drive (:1739–1740, :1666, :1777).
   - Neither `reenter` (:2434–2478) nor `catchUp` (:1206–1230) sets them.
   - The state fold keeps `last` (`kernel/src/state.ts:183–189`), but `kernel.ts` never reads `ks.last`.
   - So a resumed run's first observation has no `last` (:2562–2569).
2. **The landed strategies dispatch only from `observation.last`.**
   - `tool-loop` steps when `last` is absent (`strategies/src/tool-loop.ts:51–58`). `verify-retry` delegates its dispatch to it (`verify-retry.ts:96–104`).
   - The composed run fills the control strategy with those two alone; any other kind is refused (`sdk/src/defaults/assembly.ts:176–180`, :204–208).
   - The kernel's own test strategies also read `o.last` (`kernel/test/support.ts:770–778`; `resume.test.ts:118–134`).
   - So through them, a resume steps the model again and never reaches `dispatch` with an empty `proposed`.
3. **A custom strategy reaches the claim.** `KernelDeps.strategy` takes any `ControlStrategy` (`kernel.ts:342–345`). One that folds `ledger.step.closed`'s `proposed` into its own state, and dispatches from that state after a resume, maps over the empty `proposed`. It ends the run `strategy.invalid_directive` with `call_not_proposed` (:2150–2155): a terminal, where REQ-KRN-131 (spec:3019) wants a driver stop resumed.
4. **What the landed strategies do in the same window.** The window runs from a `finish` close that proposed N > 0 calls (`proposed = calls`, :1739–1740) to the batch's first plane call. A holder crash in it, or a host stop drained at the next boundary (`boundary`'s cancel check, :1350–1353, then :2656–2675), leaves the step closed normally, with N proposed and no intent.
   - **After a crash**, the turn is kept (:2444), and `tool-loop` steps again, since `last` is absent.
   - **After a host stop**, the turn was closed `suspended`, and the resume's new turn steps again.
   - **Either way the N calls never get an outcome.** That breaks REQ-KRN-415 on the record (spec:2819, T68's). The next request also carries a response whose calls are unanswered: D-T94m.2-1's defect, through a sixth window.
   - **Form A does not reach it,** because the close is a normal one, which keeps its response.
   - **An interrupt on a kept resumed turn** finds `proposed` empty too. So `cutClose` (:2507–2520) closes the turn `awaiting_input` without the batch that ADR-330 gives the last step's unanswered calls.
   - Read only, not run.

**The smallest fix.**
- On a resume whose lineage's last step close proposed calls, with no plane call after that close, `reenter` restores:
  - the drive's `last`, from the folded `ks.last`;
  - its `proposed`, from the recorded completion's tool calls.
- The strategy then dispatches them, and `cutClose` answers them, as the first drive would have.
- The kernel holds only the count. The calls are content it does not hold (:2470). So they are read back through the resume binding, as `usage` reads a completion's usage (`ResumeBinding`, `kernel/src/resume.ts:72–86`; the composed binding, `sdk/src/defaults/composed-run.ts:1503`).

**The parts it would change:**
- `kernel`: `reenter`, and one optional `ResumeBinding` member, which moves `kernel`'s printed API;
- `sdk`: the composed binding fills that member.
- Not `context`, and nothing in this ticket.

**Bearing on this ticket.** The crashed-holder cases (§ 12.4) should not drop the holder between a `finish` close that proposed calls and its batch. Otherwise the resumed turn's first request carries unanswered calls. The contract does not say this, by ruling 2, point 3; it is a point for the coordinator.

### 12.7 Dated corrections to the earlier sections (2026-12-03T16:26:56Z)

- **§ 5, "The cases"** (two host-stopped cases), and **§ 11**, which kept them: superseded by § 12.4.
- **§ 6, § 11.5 and § 11.2's figures** (763 / 1,297; deliverables 400 / 680 and 167 / 284; the stop past about 917; 702 to 1,358): superseded by § 12.5.
- **§ 7, the `kernel` kits:**
  - The five `kernel` cases run over `compactionRig` on every path (review 1, B1). `rig`'s `recorder()` stores no response (`kernel/test/support.ts:614–624`).
  - "No census cell's fold changes" still holds. The census runs no `checkStatePreservation`.
- **§ 4, "The cases":**
  - The stale-turn mutant is killed by the next turn's third refusal interrupting that next turn, not by "counts afresh" (review 1, B3).
  - The refusing program lives in the backend's programs (review 1, advisory 6).
- **§ 4 and § 11.2, item 8.** `composed-mcp.test.ts:165` reads [`model-<run>:1`, `exec-t94c:1`] after this ticket, definitely: the run is verified (`composed-support.ts:435`, :475–477; review 1, advisory 5).
- **§ 8, check 3** holds for a dispatch inside a turn. A dispatch with no current turn pushes nothing (review 1, advisory 7).
- **§ 11.2, item 10.** Add REQ-KRN-539 (T76's), bound for C8's pass.
- **§ 11.3, the seams.**
  - The table gains a row: `context/src/oracle.ts`, C8's pass for a withdrawn response, the rest `context`'s (T75a; ADR-252).
  - The `context` test file also holds C8's two cases.
  - `sdk/test/…` holds five cases, not four: two for the `exec` push and three for the resumed turn.
  - `sdk`'s `@heniochos/kernel` range moves only if the gate moves `kernel`'s version (review 1, advisory 8).
- **§ 11.6.** The PHASE LOG line is 1,442 bytes.
- **§ 11.7.** Its result is for the round-1 drafts. The run after this revision is § 12.8.

### 12.8 The validator dry run

- **The copy.** A fresh `git archive 1c6da9af` under scratch, holding T94n's insert, then:
  - T94n.1's stub after T94n's `95n` row: its round-3 chain row and contract;
  - this ticket's chain row and contract, the Plan extensions line, the CURRENT STATE edit, the PHASE LOG line and the D-T94-1 note;
  - stamps from the clock (2026-12-03T16:28:42Z).
- **The run.** Once, after the last edit to the contract and `ledger-lines.md`, in tree mode, with `--json` into scratch, TMPDIR in scratch and a `mktemp` shim first on PATH.
- **The result:** no violations and 75 warnings.
  - 72 are on the accepted list (`BUILD/tools/accepted-warnings.txt`, 72 lines, all seen).
  - The other three are the expected ones: this ticket's `reqindex` line, the T94n.1 stub's `reqindex` line, and the `nextTicket` line (T94n.1a, while T94n has not landed in the copy).
  - There are no others. REQ-KRN-539, bound in the contract's body, raised no warning.
- **Order:** only this subsection was written after the run, and `notes.md` is not in the copy. The copy and the scratch directory were deleted.

## 13. The revision at T94n.1's close, under ruling 3 for T94n.1a (DRAFT-READY)

Written 2026-12-04T01:44:22Z by T94n.1a's drafter (harness: claude-code/claude-opus-5-5/xhigh). Read at 6dfed3e0, one file at a time. Files T94n and T94n.1 did not change (`context`, `kernel`, `strategies`, and `sdk`'s `run-broker.ts`, `run-model.ts` and `package.json`) were confirmed unchanged from cadf25dc by `diff --stat`.

### 13.1 Inputs, each re-hashed equal before it was read

- The coordinator's ruling 3 for T94n.1a, `2026-12-04-T94n.1a-ruling-3.txt`, SHA256 fa68870ea44d0185dc0bc4fb67d4f6d46264f56a42f43b92ca3fefea202d25b3.
- The working drafts, equal to `round-3/` before this revision: contract 4940f7c980e401c08303a7bd44b3f361346fff3375a0c776d8230585bdbfa116, `ledger-lines.md` 0e58da439ba2bdffe86c570631e9a28bea0cad744088b25eb1c2fcfdc5e8983a, `notes.md` e0b8e2878ab7cc9fc20aa4217e8ba4634726669f71a72de94b8ea1855cf8a21c.
- Ruling 1 for T94n.2 (0f08967b08d9a97114dbc4bacd106d6e58a6e476a5fa0ff9b295bfb566dc4e6c), point 3, and ruling 1 for T94n.1b (f3fc34bafc9bce10479975cf95e9768c22ec8b8f76602fdb9a30c27c77d4e29b), point 6.
- T94n's and T94n.1's returns (`BUILD/returns/T94n-done.md`, 0baa88d5561b36f8b58964c6cd8b8cd5efe5f6cc7720a4ab58511e5f3ef584b5; `T94n.1-done.md`, 54dba2d35763437ce9c39b0ed66fed9a1044994003995b38f98f9a8bfeb20792).
- At 6dfed3e0:
  - T94n.1's contract (deliverable 6's window, :201–213) and its committed notes (`docs/planning/reviews/2026-12-03_insert-T94n.1/notes.md`, § 13 at :339);
  - ADR-335's and ADR-336's decision lists;
  - the manifest (rows 95n to 96, the Plan extensions' last lines), the LEDGER (CURRENT STATE, the PHASE LOG to :341) and DEFERRALS (8de57e9c29419da941c4677791cebec561bbf58c0fb46c081b388ca3404548e0);
  - T94m.2's and T94k.1's committed notes naming T94n.1a;
  - the code: `composed-run.ts`, `composed-resume.ts`, `composed-support.ts`, `recovery-support.ts`, `composed-takeover-cases.test.ts`, `composed-mcp.test.ts`, `live-safety.test.ts` and `kernel.ts`.
- Nothing was written to `round-1/`, `round-2/` or `round-3/`.

### 13.2 The re-cites that changed a claim

Every [T94n] and [T94n.1] mark in the contract (14 and 19) is now a landed file and line at 6dfed3e0, or an ADR decision. Five claims changed:
1. **Deliverable 3's cases do not hold as drafted.** They ran over `lease-support.ts` with `BuildOptions.modelPolicy`, but a resume does not forward `modelPolicy` to its broker (`composed-resume.ts:138–153`; D-T94n-1, reading (10), T94n.9's).
   - They now run over T94n.1's kill support in `recovery-support.ts`, in `composed-support.ts`'s world.
   - The refusing program goes through `StopOptions`' `backend` and `host` (:49–50) and `ResumeOptions`' `host` (:96).
   - The crashed holder takes T94n.1's crash case's form (`composed-takeover-cases.test.ts:21–33`): `crashedAt(…, [], holding("model.call.completed"), { lapse: true })`, then `resumedBy` with a store clock past the lease's expiry (ADR-336 decision 1).
2. **The binding's foreign-placement event** is delivered through the client deps of the composition's egress, which `ResumeOptions.deps` (:97) wraps (`composed-support.ts:589–604`). The round-3 text named "the `egress` wrap's client deps" with no route on a resume.
3. **A refused admission** throws a `RefusedError` before the push, and the port's catch (`composed-run.ts:1661–1674`; ADR-335 decision 8) closes, releases the lease and answers `resume_refused`. `RunBroker.turn` is synchronous and catches its push's refusal (`run-broker.ts:430–433`), so the kept push cannot throw into that catch. Round 3 said only "pushes nothing".
4. **The observe wrap in `finish`** goes inside T94n.1's `closingBefore` (`composed-run.ts:1645–1655`) and, on a run with no servers, alone on the answer (:1655). Round 3 assumed one wrapped branch.
5. **The chain order** is the landed one. The binding goes after the handle (`composed-resume.ts:189`) and before T94n.1's close wrap, the servers then the broker (:190–195; ADR-336 decision 5). The contingency for T94n.1's cut is gone.

The rest moved by line only. The admission is in the guard of `admittedAt`'s `recover` (`composed-run.ts:1552–1572`, at :1558; ADR-335 decision 7), as round 3 said.

### 13.3 The kernel finding's window (ruling 3, point 6)

The contract's deliverable 5 now states:
- **The window.** A step closed `finish` with proposed calls commits, then sets `last` and `proposed` (`kernel.ts:1722–1760`, at :1738–1740). Its dispatch resets them before any plane call (:2149–2181, at :2179–2181). No case here stops or kills its run in that window.
- **Deliverable 1:**
  - paths 1, 2 and 5 and the `sdk` overflow case stop nothing, and the `context` cases drive no run;
  - path 3 is host-stopped in its drain, so its step closes `error` (:1767–1769);
  - path 4's first drive ends inside its step, and `reenter` closes it (:2471–2477).
- **Deliverable 2:** nothing is stopped. The interrupt comes after the dispatch's reset.
- **Deliverable 3:**
  - the crashed cases die before the first completion's group is appended;
  - the host-stop case is stopped as its first request is sent;
  - no resume is crashed.

A host stop during a model call closes the step `error` with nothing proposed (:1721–1722, :1762–1769; settled item 10). A case shown only inside the window is a stop (the stop rule; AC5). The sixth path (§ 12.6) is this finding, T94n.2a's by ruling 1 for T94n.2, point 3. The contract adds no case for it (Out of scope).

### 13.4 The seam beside T94n.1b (ruling 3, point 3)

- This ticket changes neither `sdk/src/defaults/roles.ts` nor `live.ts`. Both are in the contract's "changes none of these" list.
- Of the two tickets, only this one changes `test/composed-support.ts` (the refusing program). `recovery-support.ts` is used unchanged.
- This ticket's new files join `TESTS` (`live-safety.test.ts:182–222`) first, and T94n.1b's follow.

### 13.5 The rows (ruling 3, point 5)

DEFERRALS was read at 6dfed3e0. The D-T94-1 insert note was rewritten so that it refers to T94n.1's insert note and T94n's close note rather than repeating them.

No note on these rows, since the contract changes nothing they say:
- D-T94m.2-1, D-T59-5 and D-T94m.2-2;
- D-T94n-1: its reading (10) is T94n.9's, and no case here uses `modelPolicy`;
- D-T94n-2 and D-T94n.1-1: not met.

### 13.6 The size, re-priced at 6dfed3e0 (ruling 3, point 8)

The prices hold, by deliverable and by file, as § 12.5 gives them: about 849 at the earlier prices and about 1,443 at 1.7 times.
- **Deliverable 3** is unchanged at 213 / 362. T94n.1's kill support exists, so the crashed cases need no support of their own.
- **The window statement** is contract text, and its points are run-ledger lines, so it adds no priced line.
- **The middle at 1.7 times** is about 1,443, under about 1,750. No stop.
- **At the last six landed ratios** (1.03 to 1.85), it lands near 874 to 1,571.
- **The checkpoint** comes after deliverable 1 (440 / 748). The stop-past figure is still 1,750 × 440 / 849, about 907.

### 13.7 The records (ruling 3, points 2 and 7)

- **The chain row:**
  - it goes after T94n.1's row and before T94n.1b's and row 96;
  - the receiver clause is gone;
  - the row names the window as T94n.2a's.
- **The Plan extensions line:**
  - it reads "after T94n.1 and before T94n.1b", the twenty-fifth insert;
  - it records ruling 3 and the landed ratios;
  - the reversed-order clause is gone.
- **The PHASE LOG `inserted` line** has base 6dfed3e and chainTip `stevenvitali/heniochos-spec1-t94n-1`. It is 1,593 bytes with a date-only stamp and one-digit rounds, and 1,596 with its placeholders.
- **CURRENT STATE:** `nextTicket` goes from T95 to T94n.1a, with `updatedAt`.
- **`ledger-lines.md` § 7:**
  - the receiver's section is removed;
  - a section for T94n.1b's drafter is added;
  - T94n.9's notes the `modelPolicy` reading.

### 13.8 Dated corrections to the earlier sections (2026-12-04T01:44:22Z)

**The cut's contingency is removed** (ruling 3, point 2), since T94n.1 took no cut:
- **§ 11.2, item 7:** the chain order holds in the one landed form, given in § 13.2, item 5;
- **§ 12.1:** the conditional cut at :401 of T94n.1's round-3 contract;
- **§ 12.4:** "under either order";
- **`ledger-lines.md`:** § 1's and § 2's receiver clauses, and its § 7 "For the receiver of T94n.1's conditional cut".

**Other sections:**
- **§ 5, "The wrap"** (its [T94n.1] mark). It holds at 6dfed3e0. T94n.1's wrap of the resumed writer is `closingBefore` (`composed-run.ts:1645–1655`), outside the observe wrap, and there is none on a run with no servers.
- **§ 11.1** (its [T94n] mark). The claims are now read against T94n's landed code at 6dfed3e0, not its contract at 1c6da9af.
- **§ 11.3, the seam table:**
  - T94n's rows (admission and catch) read `composed-run.ts:1539–1572` and :1657–1674.
  - T94n.1's rows read: reconnection and rebind in `finish`, `composed-run.ts:1617–1656`; reopen and close, `composed-resume.ts:96–128` and :188–196.
  - `sdk/test/…` adds that `recovery-support.ts` is used unchanged, and that `roles.ts` and `live.ts` are T94n.1b's side of the seam (§ 13.4).
- **§ 5 and § 12.4, the resumed cases.** They run over `recovery-support.ts` as § 13.2, item 1 gives it, not over `lease-support.ts` with `modelPolicy`. The kill point is `holding("model.call.completed")`, or another outside the window.
- **§ 12.5.** The landed ratios are the last six (1.03 to 1.85, about 874 to 1,571), not the last five.
- **§ 12.6, "Bearing on this ticket."** The contract now states this (§ 13.3), by ruling 3, point 6. The composed binding's `usage` is at `composed-run.ts:1689` at 6dfed3e0 (it was :1503 at cadf25dc).
- **§ 12.2 and § 12.7, the PHASE LOG's byte count:** now 1,593 (§ 13.7).
- **§ 12.8.** Its result is for the round-3 drafts. This revision's run is § 13.9.
- **The lines §§ 4, 5, 11 and 12 cite at cadf25dc in files T94n and T94n.1 changed.** They read at 6dfed3e0 as follows; `composed-mcp.test.ts:142–166` and :165 are unchanged:

  | cadf25dc | 6dfed3e0 |
  |---|---|
  | `composed-run.ts:453–454` (`startRun`'s binding) | :474–475 |
  | `composed-run.ts:599–602`, :603 (`named`, `opened`) | :620–623, :624 |
  | `composed-run.ts:840–871` (`validatorGate`) | :885–906 |
  | `composed-run.ts:1426–1447` (the takeover hook) | :1586–1608 |
  | `composed-run.ts:1456–1489` (`finish`) | :1617–1656 |
  | `composed-run.ts:1503` (`usage`) | :1689 |
  | `composed-resume.ts:125` (`brokerRestartOf`) | :152 |
  | `composed-resume.ts:162`, :164 (the handle, its close wrap) | :189, :190–195 |
  | `composed-support.ts:435`, :475–477 (`verified`; :476 among them) | :445, :485–487 (:486) |
  | `composed-support.ts:519–526` (`authorityOf`'s programs) | :529–536 |
  | `live-safety.test.ts:182–` (`TESTS`) | :182–222 |

### 13.9 The validator dry run

- **The copy.** A fresh `git archive 6dfed3e0` under scratch, then every block placed once, with no stubs:
  - this ticket's chain row, after T94n.1's `95n` row and before row 96;
  - its contract and its Plan extensions line;
  - the CURRENT STATE edit (`nextTicket` T94n.1a, `updatedAt`);
  - the PHASE LOG line, after T94n.1's `done` line;
  - the D-T94-1 note;
  - stamps from the clock (2026-12-04T01:45:38Z).
- **The run.** Once, after the last edit to the contract and `ledger-lines.md`, in tree mode, with `--json` into scratch, TMPDIR in scratch and a `mktemp` shim first on PATH. It exited 0.
- **The result:** no violations and 74 warnings.
  - 73 are on the accepted list (`BUILD/tools/accepted-warnings.txt`, 73 lines, all seen).
  - The other one is this ticket's `reqindex` line.
  - There is no `nextTicket` line and no other warning.
- **Order.** Only this subsection was written after the run, and `notes.md` is not in the copy. The copy and the scratch directory were deleted.
