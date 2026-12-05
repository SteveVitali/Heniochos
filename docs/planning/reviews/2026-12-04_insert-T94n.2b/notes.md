# T94n.2b: the drafter's notes

Drafted under the coordinator's START (`docs/planning/work/_coordinator/2026-12-04-T94n.2b-drafter-start.txt`, SHA256 `5386e9241f44dda284b2dc18d7d9fed7d9e524c54588e26c9ed4571048ef26ea`, checked before reading). Everything is read at 0f09dfdd (T94n.2's close) through `git show`, `git grep` and `git ls-tree` in the main checkout. T94n.2a's drafts are read from their frozen round-4 snapshot only (`inserts/T94n.2a/round-4/`: contract `19bac777…f07e`, ledger lines `bcd8d498…99d6`, notes `ecb21790…eaca`, each hashed before reading); claims on them are marked [T94n.2a]. No other insert's working files were read. The build worktree was not read.

## 1. Read

- **Records:** START; worker rulings 1 and 2 for T94n.2 (`1054718c…d6ef`, `e18706d8…ba63`); `BUILD/returns/T94n.2-done.md`; `docs/build/runs/T94n.2.md`; ADR-339; ADR-160; ADR-335 decision 10; `chain-notes.md`; `DEFERRALS.md` (the rows in § 6); the manifest's chain rows 95n to 96, `## Cross-cutting invariants`, `## Plan extensions` and the index rows of the bound ids; `accepted-warnings.txt` (76 lines).
- **Contracts:** T94n.2's (whole); T94n.2a's round 4 (header, seams, ledger lines); the `> Amended` tails of T94j's, T94j.1's, T94f's, T78's, T94n's and T94n.1's.
- **Code:** `effects/src/gate.ts` (`EffectGateDeps`, `prepare`, `reattempt`, `answer`, `resume`, `settle`); `contracts/src/run/effects.ts` (`RecoveringEffect` and the recovery types); `tools/src/coding.ts` (`prepare`); `authority/src/admit.ts` (`RecordedAuthority`, `reopenAuthority`, the backend read, `check`, the ceiling), `compile.ts` (the profile's `net`, `unenforceable_bound`), `enforce.ts` (`checkEnforceability`); `egress/src/enforce.ts` and `broker.ts`' `BROKER_ENFORCEMENT`; `sdk/src/defaults/` `composed-resume.ts`, `composed-run.ts`, `composed-engine.ts`, `run-admission.ts`, `run-broker.ts`, `run-sandbox.ts`, `run-tools.ts`, `live.ts` (the composition's fields); `sdk/api/index.api.json` (`RunAdmissionSeam`, `LiveRunInputs`); the tests `composed-answered-resume.test.ts`, `engine-held-answer.test.ts`, `broker-support.ts`, `composed-support.ts` (the backend and the watched egress), `engine-support.ts`.
- **Not read** (so not cited beyond what T94n.2's contract and its run ledger give): `fold.ts`, `resume.ts`, `waits-kill.test.ts`, `run-takeover.ts`, `run-egress.ts`, `census-world.ts`, `recovery-support.ts`, ADR-288's body, ADR-309, ADR-316 to ADR-318, ADR-328, ADR-330, ADR-336 to ADR-338. The contract cites them only by the decisions T94n.2's committed contract names, and asks the worker to re-confirm each by name.

## 2. Design point 1: the first attempt's precondition

**The form.** One optional member on `effects`' own `EffectGateDeps` (`gate.ts:169–190`): a reader `(effect: RecoveringEffect, options?: CallOptions) => Promise<EffectPreparation["precondition"] | undefined>`. `reattempt` calls it at ADR-160's precondition step, only for an `idempotent` `precondition` effect with no marker, after asserting the lease as the at-most-once step does, and before the marker. Its answer goes on the marker and the permit, which already carry a precondition (`gate.ts:1210–1222`). A marked effect keeps `r.markers[0].precondition`, and the reader is never called. No reader, or a reader answering nothing or throwing: `precondition_required` with nothing written, as now.

**Evidence.**
- REQ-RUN-308 (spec:1592) governs a re-execution; REQ-RUN-307 (spec:1591) counts a permitted effect with no marker as never started, to be dispatched as attempt 1. A fresh dispatch reads its precondition at dispatch, after any approval (`run-tools.ts:486–528`, `gate.ts:646–655`).
- No `contracts` channel exists: `RecoveryActions` (`propose`, `execute`, `probe?`, `compensation?`), `RecoveryRequest`, `EffectGate.answer`'s `Pick<RecoveryRequest, "context" | "actions">` and `CallOptions` are all `contracts` types (`contracts/src/run/effects.ts:70–260`). An optional member there sizes `signature-changed` on `contracts`, breaking, the operator's. `EffectGateDeps` is `effects`' own, in its API report.
- `handOver` (`composed-run.ts:1225–1320`) builds the gate for both a start (`opened`, :1326–1332) and a resume (`effects`, :1680–1700). The resume's binding and `recover` run after the takeover with the lease held (`kernel.ts:2992`, :3020, by T94n.2's contract, "Settled from the code" 3). So binding the reader in `handOver` reads after the takeover, through the taken-over writer's gate.
- `write` and `edit` are `idempotent` `precondition` (`tools/src/coding.ts:332`, :338); `REEXECUTED` holds exactly those (`run-tools.ts:878`), and `builtinRecovery` already rebuilds their calls from the intent.

**Why the lease assertion.** An idempotent class takes no lease check in `reattempt` today (:1203–1208 asserts only for at-most-once). START's security check needs a case that fails if the read is not under the lease; the marker's fencing alone would refuse a stale writer's marker but not its read. So the gate asserts the lease before the read, with the at-most-once step's form and answer (`stopped ?? "lease_low"`), and a mutant reading before the assertion fails a case where the reader must not be called.

**Sub-points for the coordinator.** (a) gate-wide against answer-only; (b) the own check failing at the resume, refused against settled `abandoned`; (c) the pre-check's check removed. The contract's Notes give each with its reason. The drafted choice is gate-wide, refused, removed.

**Versions.** `effects` 0.5.4 → 0.6.0 (`signature-changed` on an exported interface, a pre-1.0 major, chain notes T94d). `sdk`'s `peerDependencies` `@heniochos/effects` `^0.5.0` → `^0.6.0`; its `devDependencies` entry is `workspace:*`, so the lockfile is expected unchanged (as at T94n.1a's peer move); the worker confirms. `effects`' only dependant is `sdk`.

> Corrected 2026-12-04T17:14:00Z (ruling 1 for T94n.2b, SHA256 a6ad2b9a6bad6946b898fa47edcd47d8bd4082495170cc748728fa9f672d9657): sub-point (b) is ruled against the draft: a failed own check at the resume settles `abandoned` `cancelled`, as the fresh path does, and the reader's answer is a union of three (a precondition, the own check failed, no read possible), not `precondition | undefined`. The form above stands otherwise; § 11.1 gives the revised one.

## 3. Design point 2: the reopen

**The form.** In `resumedBuild`: the secrets' reopen and R21's check as now; the broker connects; then the run's authority is reopened by an authority made over `{ ...deps.authority, broker: [...(deps.authority.broker ?? []), broker.endpoint] }` with the broker's egress enforcer in its deps, and with `RecordedAuthority.backend` the run's sandbox provider's `capabilities` and `probe`. The run's sandbox is made once at the resume's build over a part sink the takeover binds, and `admission.resumed` is answered with it.

**Evidence.**
- The start: `buildRun` adds the run's broker endpoint (`composed-run.ts:808`); `runAdmission`'s `createAuthority` passes `egress: (policy) => checkEnforceability(policy, BROKER_ENFORCEMENT)` (`run-admission.ts:175–186`) and a backend factory over the run's sandbox provider (:193–216).
- The resume: one `createAuthority` with no egress and the config with no endpoint (`composed-resume.ts:143–155`); `reopenAuthority` with no backend (:163–171); the broker connects after (:201–216); the resumed sandbox is made only at the takeover (`run-admission.ts:136–154`).
- The judgment: the reopen reads its backend once (`admit.ts:598–609`); each later change compiles with `broker` from the config (:617–629) and is checked with the backend's live probe of each placement's pending profile and the egress enforcer (:630–686). With no endpoint, a networked placement compiles an `unenforceable_bound` issue (`compile.ts:326–332`); with no backend, every dimension is `backend_dimension_missing` (`enforce.ts:117`); with no enforcer, rule `egress` is `backend_dimension_missing` (:161).
- T94n.2's run ledger: the pin with the endpoint added reads `backend_dimension_missing`.
- The order is forced: the broker imports the secrets the reopened view grants (`composed-resume.ts:193–196`), and its endpoint exists only after it connects. So the secrets keep a reopen of their own, which records nothing (the header rejects and nothing appends before the takeover), and the run's reopen follows the connect.
- The backend before the takeover: the reopen awaits `RecordedAuthority.backend` once, so it must exist at the reopen; the resumed sandbox today exists only after. Making it at the build over a late-bound sink keeps one sandbox and one recorder per run. `RunAdmissionSeam` and `LiveRunInputs` are in `sdk`'s API report (`index.api.json:1244–1251`), so neither gains a member; `Resumption` is internal (`composed-run.ts:309–325`).
- R21 unchanged: its check compiles with no endpoint, and T94n.2's egress pin passed R21 on a networked run whose start had bound an endpoint, so `egressDigest` does not carry the endpoint. The profile does (`compile.ts:183–190`), which is how the retry finds the listener.

**Rejected.** A second sandbox made only to probe (two backends per run); a mutable endpoint array handed to `createAuthority` before the connect (fragile, and the config is validated at creation); a backend answering from the recorded probe reports (they are for the start's profiles, so every later change reads "not for this profile" and is refused, which hides the member's case); any `authority` change (none is needed: `RecordedAuthority.backend`, `AuthorityConfig.broker` and `AuthorityDeps.egress` exist).

> Corrected 2026-12-04T17:14:00Z (ruling 1 for T94n.2b, SHA256 a6ad2b9a6bad6946b898fa47edcd47d8bd4082495170cc748728fa9f672d9657): ruled as drafted, with constraints: nothing before the takeover, one sandbox and one recorder, the two reopens over one recorded read, and the start's refusal on resume. § 11.2 gives each with its case.

## 4. The pins and the retry

- **`composed-answered-resume.test.ts`** keeps its set-up and kill point; its tail turns from "nothing dispatched, `suspended` `crashed`" to "dispatched once, `b\n`, completed", with the window's and F3's mutants. Its header comment is rewritten with it.
- **The egress case** keeps its set-up, kill and answer; its tail turns from `issuance.refused unenforceable_bound` to `issuance.issued`, the push, the retry's 200 under the kept turn, no lease or renewal between the push and the guard (ADR-335 decision 10), nothing released or under-charged (ADR-328 decision 9).
- **The retry's reach.** `listenerOf(k)` reads `k.brokers` (`broker-support.ts:210–211`), which only `depsOf`'s watched egress fills (`composed-support.ts:641–657`). An engine run reaches `egress` through the composition's own fields (`composed-engine.ts:512–528`; `live.ts:187–191`), so the list is empty and the port is 0, as T94n.2's run ledger found. After deliverable 2, stage B's check probes the reopened run's compiled profile, whose `net.endpoints` ends with the restarted listener, through the run's backend, which in the case is the fixture's. So the fixture records the profile it last probed, and `CALLER` connects to that endpoint. If the profile does not carry it, the worker stops (a member on `LiveRunInputs` sizes `sdk` past a patch).
- **The parked cancel's assertion** (`engine-held-answer.test.ts:200–205`) is also a landed `precondition_required` assertion; it moves to a `shell` ask in the same conversion commit, since its edit approve now dispatches.

## 5. The seams

- **Beside T94n.2 (landed, 0f09dfdd).** This ticket changes only the parts deliverable 8 names: `handOver`'s gate deps, `heldAnswer` and `answerResolved`'s window, the resume's build of the sandbox and authority, `resumedBuild`'s reopen order, `precheck`'s precondition check, and a reader beside `builtinRecovery`. The binding's `approvals` order, its stage-B issue and push (T94n.2's), the cancel's wrap and the operations are unchanged.
- **Beside T94n.2a (drafted, round 4) [T94n.2a].** T94n.2a changes `kernel` (`resume.ts`, `kernel.ts`; 0.13.0), `sdk`'s range on it, `run-takeover.ts` (a helper beside `completedUsage`) and one `ResumeBinding` member beside `usage` in `composed-run.ts`'s `resumed` binding. This ticket touches neither `kernel` nor `run-takeover.ts`, and edits different members of the same binding (`heldAnswer`, `answerResolved`). Both move `sdk`'s version; this ticket's is sized from T94n.2a's close. T94n.2a closes the kernel's window (`kernel.ts:1738–1740` to :2179–2181); no case here stops or kills in it, so none relies on T94n.2a. T94n.2a's ADR is expected ADR-340, so this ticket's is expected ADR-341. T94n.2a opens D-T94n.2a-1 at its insert and a REC.2 row at its close; this ticket notes neither.
- **Kill points.** As T94n.2's run ledger records them: `markerOf(edit)` with the CHECK probe (the converted pin); the second `model.call.completed` with the `CALLER` probe (the egress case, and the parity case's resumed run); `evicted` at the ask's wait with the CHECK probe (F7's cases); a later model call after the second step's dispatch (the ordinal case). None is in the window.

> Corrected 2026-12-04T17:14:00Z (ruling 1 for T94n.2b, SHA256 a6ad2b9a6bad6946b898fa47edcd47d8bd4082495170cc748728fa9f672d9657): T94n.2a's stub is now its frozen `round-5/` drafts; § 11.4 re-checks the seam.

## 6. The rows, one by one

| row | at 0f09dfdd | at the insert | at the close |
|---|---|---|---|
| D-T94j-1 | OPEN; last note names T94n.2b to flip it; dates 2026-12-02, 2026-12-04 | none (the date rule) | flip DONE, or met for the coordinator's later flip if the close's date is in the row |
| D-T78-4 | OPEN; last note names T94n.2b; dates include 2026-11-28, 2026-12-01 to 2026-12-04 | none (the date rule) | flip DONE, as D-T94j-1 |
| D-T94-1 | OPEN; last note moves items to T94n.2b | the insert note (§ 5.1) | a dated note naming the items and evidence; no flip (T94o's) |
| D-T94n-1 | OPEN; reading (7); last note gives the window to T94n.2b | none | a dated note: the window now covers the binding's answers |
| D-T94n.2-1 | OPEN; reading (9) lists the precondition check; last sentence moves stages B and C here | none | a dated note: reading (9)'s last check removed; stages B and C held in D-T94n.2b-1 |
| D-T73-5 | OPEN; the B1b `Ip` deviation | none | a dated note: the composed gate lands the CSV's outcome for `write`/`edit`; the matrix cell stays |
| D-T94f-1 | OPEN; reading (1), the recorded probe reports | none | a dated note: a grant change is probed live through the run's backend |
| D-T94j-2 | OPEN; `mint_without_ask` | none | none (unchanged) |
| D-T94n.1-1 | OPEN; reading (4), R21 | none | none (R21 unchanged) |
| D-T59-5, D-T94m-1 | OPEN; the resumed lease gate, T94n.9's | none | none (ADR-328 decision 9 stands) |
| D-T63-3, D-T94h-1 | OPEN for T94n.3 and T94n.7 | none | none |
| D-T94n.2a-1 [T94n.2a] | opened at T94n.2a's insert | none | none |
| D-T94n.2b-1 | — | not opened | opened, kind D, REC.2 (the readings in deliverable 9) |

> Corrected 2026-12-04T17:14:00Z (ruling 1 for T94n.2b, SHA256 a6ad2b9a6bad6946b898fa47edcd47d8bd4082495170cc748728fa9f672d9657): D-T73-5's and D-T94n.2-1's close notes, and D-T94n.2b-1's readings, follow point 1(b): the own check settles `abandoned`, and the matrix harness binds no reader. The table otherwise stands.

## 7. Size by file and deliverable

START's prices: an `sdk` case about 46, a part's case about 40, a mutant about 15 to 20; and 1.7 times those.

| deliverable | earlier | ×1.7 |
|---|---|---|
| 1 the first attempt (effects src 20; cases 110; mutants 45; sdk reader 23; versions 2) | 200 | 340 |
| 2 the reopen (src 55; parity case 55 and mutant 15; member mutants 45) | 170 | 289 |
| 3 the window (src 5; mutant 15) | 20 | 34 |
| 4 the pins (answered-resume 35 and F3's mutant 10; egress 40, listener support 15, watcher mutant 15) | 115 | 196 |
| 5 F7's held approve (pre-check 12; parked cancel set-up 6; dispatch case 46 and mutants 45; own-check case 30) | 139 | 236 |
| 6 the ordinal case | 60 | 102 |
| 7 and 8 shared support and `TESTS` | 20 | 34 |
| **total** | **724** | **1,231** |

| file group | earlier | ×1.7 |
|---|---|---|
| `effects/src/` | 20 | 34 |
| `effects/test/` | 155 | 264 |
| `sdk/src/defaults/` | 95 | 162 |
| `sdk/test/` cases | 417 | 709 |
| `sdk/test/` support | 25 | 43 |
| the scan | 10 | 17 |
| `package.json`s | 2 | 3 |
| **total** | **724** | **1,231** |

- **The band:** at the last six landed ratios (1.78, 1.85, 1.03, 1.03, 1.13, 1.75), 746 to 1,339; the middle at 1.7 is about 1,231, about 519 under 1,750. So DRAFT-READY, not BLOCKED.
- **The checkpoint:** the dispatch path first (deliverables 1, 3, 4's first pin, 5), about 404, about 687 at 1.7; stop past about 977 (1,750 × 404 / 724). The rest, about 320: deliverable 2, the egress conversion, the ordinal case and the shared lines.
- **Candidate cuts, for the coordinator only on overflow:** the ordinal case (60, 102); the parity case (70, 119).

> Corrected 2026-12-04T17:14:00Z (ruling 1 for T94n.2b, SHA256 a6ad2b9a6bad6946b898fa47edcd47d8bd4082495170cc748728fa9f672d9657): the tables above are superseded by § 11.5's re-pricing (about 912 and about 1,550; checkpoint about 512 and about 870, stop past about 982). Deliverable 1's mutants were priced at 45 for two named mutants; § 11.5 prices four at 60.

## 8. The census

The census drives fresh starts only (`test/census.ts:1–10`, by T94n.2's contract). A fresh run's gate holds the reader (`handOver` serves a start), but only `reattempt` calls it, and no fresh start reaches `answer` or `recover`. The reopen, the window and the pre-check run only on a resume or an engine method. The reader is a gate dependency, not a filler or a `RunEnv` seam (ADR-323 decision 4), so compose's count is unchanged. `census.ts` and `census-world.ts` are unchanged, and the gate records the times against ADR-327's bounds.

## 9. The ledger lines

- **The PHASE LOG line** is 1,656 bytes (UTF-8, newline excluded) with its placeholders. Filled in the validator's copy (the UTC date, base 0f09dfdd, a chain-tip branch name, two rounds) it was 1,680; with a 40-character base it stays under about 1,715, under 2 KiB.
- **The chain row** is 941 bytes; **the Plan extensions line** 3,583 bytes (T94n.2a's round-4 line is of the same order).

> Corrected 2026-12-04T17:14:00Z (ruling 1 for T94n.2b, SHA256 a6ad2b9a6bad6946b898fa47edcd47d8bd4082495170cc748728fa9f672d9657): the byte counts above are superseded by § 11.6.

## 10. The validator

Run once, after the last edit, in tree mode, on a fresh `git archive 0f09dfdd` copy in scratch, with T94n.2a's round-4 stub row and contract placed after T94n.2's `95n` row, then this insert's row, contract, Plan extensions line, CURRENT STATE and PHASE LOG lines, amendment notes, D-T94-1's note and both accepted-warning lines. Its result is in the drafter's return.

> Corrected 2026-12-04T17:14:00Z (ruling 1 for T94n.2b, SHA256 a6ad2b9a6bad6946b898fa47edcd47d8bd4082495170cc748728fa9f672d9657): the dry run above is superseded by § 11.7's, run with T94n.2a's `round-5/` stub.

## 11. Revision 2026-12-04, after ruling 1 for T94n.2b

Ruling 1 for T94n.2b (`docs/planning/work/_coordinator/2026-12-04-T94n.2b-ruling-1.txt`, SHA256 `a6ad2b9a6bad6946b898fa47edcd47d8bd4082495170cc748728fa9f672d9657`, re-hashed before acting) answers the first DRAFT-READY. This revision starts from the frozen `round-1/` drafts (contract `1b1f1e73…94d7`, ledger lines `b0549d9b…d3b6`, notes `86c04db9…dbb6`) and writes only in `inserts/T94n.2b/` and the drafter's scratch.

### 11.1 Point 1(b): the three-way answer

- **The form.** The reader's answer is a union of three tagged members, none of them `undefined`, so a missing answer can never pass for a precondition or a failed check:
  1. a precondition read (`EffectPreparation["precondition"]`): the marker and the permit carry it;
  2. the call's own check failed: `reattempt` settles the effect `abandoned`, reason `cancelled`, through the taken-over writer under the lease asserted before the read, and answers as a settled attempt, so neither `answer` nor `resume` settles again;
  3. no read possible: `precondition_required`, nothing written. A throw is read as this; no reader bound gives the same.
- **The sdk binding's test** is the fresh path's own (`run-tools.ts:498–499`, at 0f09dfdd): `prepare` gives nothing for a `precondition` tool with the signal not aborted. The reason `cancelled` is the fresh path's (`run-tools.ts:503–507`). An aborted signal, a tool outside `REEXECUTED` or a throw is "no read possible".
- **`settle` admits it.** `abandoned` is allowed only with no marker (`gate.ts:818–886`, its check :849–852); the own-check answer comes before the marker, so the settle is legal.
- **Cases and mutants.**
  - `effects`: the own-check case (settled `abandoned` `cancelled` in one group, no marker, no executor call) with the refuse-on-failed-check mutant; the no-read case (an answer of that tag, and a throw: `precondition_required`, head unchanged) with the settle-on-throw mutant; recovery's B1b settling once, not twice.
  - `sdk`, deliverable 5's own-check case: the held `edit` approve whose `old_text` is gone. Reply: the result class `success`, as a held deny's (`engine-held-answer.test.ts:180`). Binding outcome: the effect settles `abandoned` `cancelled` after the new `ledger.run.resumed`, nothing is dispatched, and the binding returns with no throw, so the run goes on through its own hand-over (no `suspended` `crashed`, no park). The next request carries a result for the call, the not-started form (REQ-RUN-309); if none, the worker stops. The refuse-on-failed-check mutant ends the resume `suspended` `crashed` and fails it.
- **REC.2.** D-T94n.2b-1's reading: on a resume the model sees an `abandoned` call as not started (REQ-RUN-309), not the tool's typed error the fresh path gives. It replaces the drafted "refused, left pending" reading.

### 11.2 Point 2: the constraints and their cases

- **Nothing before the takeover appends, mints or starts a child:** deliverable 4's answered-resume case, through its resume's `deps` (`recovery-support.ts:97`). `writersWith` (`recovery-support.ts:207–268`) wraps every writer the resume opens; its `before` sees the first group after the stop, which holds `ledger.run.resumed` first (as `composed-mcp-reconnect.test.ts:191` asserts its first record). At that group, the fixture backend's `calls` holds no new `create` (`composed-support.ts:296`), its `seen` no new command (:255), and the watched broker has minted nothing (:640–657). Mutant: the sandbox placed at the build before the takeover.
- **One sandbox and one recorder:** the same case counts the resume's calls to the composition's `sandbox` field (`composed-support.ts:659–674`): one. The recorder is that call's `record` (:664). Mutant: `admission.resumed` making its own sandbox.
- **The two reopens over one recorded read** (`recordedRun`, `composed-resume.ts:138`): the parity case's runs carry a second `secret.use` grant (`HostOptions.grants`, `composed-support.ts:568`; `SECRET_USE`, :544), revoked before the stop as `composed-mcp-reconnect.test.ts:167–176` revokes. On the resume the restarted broker's fingerprinted names (`run-broker.ts:278`, through a watched egress) equal the run's authority's `secret.use` grants (read as `composed-mcp-reconnect.test.ts:168–172` reads its grants). Mutant: the secrets' reopen without the revocations. If the fixture keystore cannot hold a second secret, the worker asserts the equality over the model's key alone and records it.
- **Each member's mutant fails the egress case:** as drafted (no endpoint, no enforcer, no backend).
- **R21 unchanged,** with its evidence kept: the endpoint enters the profile's `net` (`compile.ts:183–190`), not the egress rules, and T94n.2's pin passed R21 on a networked run.
- **The start's refusal on resume:** the parity case, with its unprobed-backend mutant.
- **The reopen reads its backend once and probes only at a change** (`admit.ts:598–609`; the probe at :644, inside the change's check), so the reopen at the build starts no child before the takeover.

> Corrected 2026-12-04T17:42:51Z (review 1): the first-group check is made at the store's `acquire` call, and the revocation check rides on deliverable 4's composed resume, with a stop in place of the model-key fallback (contract, deliverable 2).

### 11.3 Point 1(a): the landed cases it changes

- **`effects`: none.** No landed case binds a reader. The crash matrix's B1b `Ip` (`test/crash/matrix.ts:88`, :143) stays `precondition_required`; `gate.test.ts:226` is a fresh `dispatch`'s; the `Ip` variants of `recovery.test.ts:78`, `settlement.test.ts:77`, :240, :314, `resume.fixture.ts:436`, `crash/child.ts:105` and `crash/harness.ts:267` each dispatch with a precondition or re-execute under a marker.
- **`sdk`:** `composed-answered-resume.test.ts` (the pin: `suspended` `crashed` → dispatched, completed); `engine-held-answer.test.ts:199–252`, the parked cancel (its held edit approve refused `precondition_required` by the pre-check → a `shell` ask refused `recovery_unsupported`); `engine-held-answer.test.ts:278–359`, the egress pin (refused → issued and retried). Unchanged: `composed-reedit.test.ts` (marked), `composed-prepare-mutant.test.ts` (fresh path), `composed-reattach.test.ts` (no open effect at the stop).
- **The search:** the `sdk` test files at 0f09dfdd that both name a `write` or `edit` tool and use a stop or kill helper are those four (`composed-answered-resume`, `composed-reattach`, `composed-reedit`, `engine-held-answer`). The worker repeats it at T94n.2a's close.

### 11.4 The seam beside T94n.2a's `round-5/`

Read, hash-verified (contract `dc7e780c…2f6b`, ledger lines `0fcd72ca…a7fa`, notes `add37585…ba0b`):
- **Depends** ends `T94n.1b, T94n.2`; this contract depends on T94n.2a.
- **Its changes:** `kernel` 0.13.0 (`ResumeBinding`), `sdk`'s range `^0.13.0`, a helper beside `completedUsage` in `run-takeover.ts`, and one binding member beside `usage` (`composed-run.ts:1883`, in the binding at :1875–1920). No `effects` change. This ticket changes none of those; its `composed-run.ts` changes are `handOver`'s gate deps, `heldAnswer` and `answerResolved`, and the resumption's sandbox.
- **ADR:** T94n.2a expects ADR-340, so this ticket expects ADR-341.
- **Its §"T94n.2b's items"** (contract :261–266): no T94n.2a case needs this ticket's items (granted `shell` `CHECK`s only).
- **Its notes for this drafter** (ledger lines :97–101): its restore runs in `reenter` after the binding's `approvals`, so it reads the lineage after this ticket's answers commit; keep each asking step to one call (D-T94n.2a-1); the probe binds these cases. The contract gains deliverable 8's "One call per asking step".
- **The stub's version lines** name no `effects` move, so the two inserts' version moves do not meet.

### 11.5 Size, re-priced

| deliverable | earlier | ×1.7 |
|---|---|---|
| 1 the first attempt (effects src 33; cases 160; four mutants 60; sdk reader 28; versions 2) | 283 | 481 |
| 2 the reopen (src 55; parity 55 + 15; revoked secret 20 + 15; member mutants 45; first-group and count assertions 15 + two mutants 30) | 250 | 425 |
| 3 the window | 20 | 34 |
| 4 the pins | 115 | 196 |
| 5 F7's held approve (pre-check 12; set-up 6; dispatch 46 + 45; own-check 40 + 15) | 164 | 279 |
| 6 the ordinal case | 60 | 102 |
| 7 and 8 | 20 | 34 |
| **total** | **912** | **1,550** |

By file: `effects/src/` 33 and 56; `effects/test/` 220 and 374; `sdk/src/defaults/` 100 and 170; `sdk/test/` cases 522 and 887; support 25 and 43; the scan 10 and 17; `package.json`s 2 and 3. At the landed ratios, 939 to 1,687; the middle at 1.7 times, about 1,550, is about 200 under 1,750, so ruling 1's stop point is not reached. Checkpoint: deliverables 1, 3, 4's first pin and 5, about 512, about 870 at 1.7 times; stop past about 982 (1,750 × 512 / 912). The rest, about 400. The candidate cut is the ordinal case; the parity case now carries two ruled constraints.

> Corrected 2026-12-04T20:11:51Z (ruling 2 for T94n.2b, SHA256 ea57417297645566dd70252db539b9f0779b1fd3bd17e20ef80288d7ddfa1a2e, point 5): deliverable 2's "revoked secret 20 + 15" is deliverable 4's answered-resume case's second secret, with its `fingerprints` wrap and its mutant, priced under deliverable 2 as that case's other deliverable-2 assertions are. The figures stand. The landed ratios are now 1.85, 1.03, 1.03, 1.13, 1.75 and 1.41 (T94n.2a's); the band, 939 to 1,687, is unchanged.

### 11.6 The ledger lines

- **The PHASE LOG line** is 1,801 bytes (UTF-8, newline excluded) with its placeholders, and 1,825 as filled in the dry run (date 2026-12-04, base 0f09dfdd, the chain-tip branch name, two rounds). With a 40-character base it is about 1,857, under 2 KiB.
- **The chain row** is 1,128 bytes; **the Plan extensions line** 4,237; **D-T94-1's note** 1,073. The amendment notes changed only T94n.2's, by one clause on point 1(b).

> Corrected 2026-12-04T20:11:51Z (ruling 2 for T94n.2b, point 6): the base is now T94n.2a's close, a0dca9e; § 12.5 gives the filled byte count.

### 11.7 The validator

Run once, after the last edit to the contract and the ledger lines (only this section was written after it), in tree mode on a fresh `git archive 0f09dfdd` copy in scratch, with TMPDIR, a `mktemp` shim first on PATH, `--json` into scratch and `--now` from the clock. The copy held T94n.2a's `round-5/` row and contract after T94n.2's `95n` row, then this insert's row, contract, Plan extensions line, CURRENT STATE, PHASE LOG line, four amendment notes and D-T94-1's note.

- **Result:** exit 0, no violations, 79 warnings.
- **Against `BUILD/tools/accepted-warnings.txt`:** it now holds 77 lines, the 76 of the START and the stub's `reqindex` line appended since. All 77 were seen. The two others are this insert's `reqindex` line (§ 6 of the ledger lines) and the `nextTicket` line (`T94n.2b` is not the lowest unlanded row, `T94n.2a`, since the stub is not landed in the copy). No other.
- The copy was deleted after the run.

## 12. Revision 2026-12-04, at T94n.2a's close, after ruling 2 for T94n.2b

Ruling 2 for T94n.2b (`docs/planning/work/_coordinator/2026-12-04-T94n.2b-ruling-2.txt`, SHA256 `ea57417297645566dd70252db539b9f0779b1fd3bd17e20ef80288d7ddfa1a2e`) and review 1 (`review-1.md`, SHA256 `2d5cba55…a5ca225`) were re-hashed before acting, and the three drafts matched `round-3/` (contract `37181eff…afde`, ledger lines `169cb948…ad9f`, notes `26f50597…18ee`). The edits are in place; earlier text changed only by the dated corrections above.

### 12.1 The two residues (point 5)

- **AC2's first-group line** now states deliverable 2's form: at the store's `acquire` call nothing follows the stop, and the backend's `calls` and `seen` and the broker's `minted` have gained nothing; after the resume the first record after the stop is `ledger.run.resumed`; the early-placement mutant fails. The invariant's label reads "`acquire`-call" for "first-group".
- **The size row** names deliverable 4's answered-resume case's second secret, with its `fingerprints` wrap and its mutant, still priced under deliverable 2 (§ 11.5's correction).

### 12.2 At T94n.2a's close (point 6)

- **Read** at a0dca9ed through `git show`, `ls-tree` and `grep`: T94n.2a's return (`BUILD/returns/T94n.2a-done.md`, SHA256 `d947ac36…82e0`) and the chain notes' T94n.2a section (`chain-notes.md`, SHA256 `e18b2112…de4`), both matched.
- **The files that moved** since 0f09dfdd, by `ls-tree` blob ids: in code, `kernel`'s `src/kernel.ts`, `src/resume.ts`, `package.json`, API reports, README and tests, and `sdk`'s `composed-run.ts`, `run-takeover.ts`, `package.json`, `composed-tools.test.ts`, `live-safety.test.ts` and the new `composed-restored-calls.test.ts`. Every other file the contract cites has the same blob as at 0f09dfdd, so its lines stand.
- **Re-anchored** (old → new):
  - `composed-run.ts` (+1 through `usage`, :1884; +3 after T94n.2a's `proposed`, :1886): :808 → :809; :819 → :820; `Resumption` :310–326; admission :804–825; `records` :783–786; `issue` and `push` :1185–1186; `recovering` :1212, its `recover` window :1652–1656; `handOver` :1226–1321, deps :1293–1306; `opened` :1327–1333; `resumed` :1619–1924; `admittedAt` :1637–1662; `effects` :1681–1701; `heldAnswer` :1818–1843 (its mediator commit :1837); `answerResolved` :1851–1869 (its `gate.answer` :1864); the returned binding :1876–1923; `approvals` :1891–1922. The Load's old ranges for `heldAnswer`, `answerResolved` and the binding were loose; they are now each function's own.
  - `kernel.ts`: :824 → :825; :1931–1933 → :1938–1940; the window :1738–1740 → :1744–1746 and :2179–2181 → :2193–2195; the ask's wait :2098 → :2107; :2971–2974 → :3015–3018; :2992 → :3036; :3020–3029 → :3064–3073.
  - `gate.ts`'s `settle` in the Load: :818–886 (its end; the round-2 Load still read :880).
- **Versions there:** `kernel` 0.13.0; `sdk` 0.14.0, with `effects` `^0.5.0` (`sdk/package.json:40`), `kernel` `^0.13.0` (:44) and both dev links `workspace:*` (:63, :67); `effects` 0.5.4. The contract restates `effects` 0.6.0, `sdk`'s `effects` range `^0.6.0`, its `kernel` range unchanged, `kernel` unmoved, and `sdk` sized from 0.14.0.
- **ADR-342 expected:** ADR-340 and ADR-341 are both T94n.2a's (`docs/adr/` at a0dca9ed ends at ADR-341).
- **`TESTS`:** T94n.2a's `test/composed-restored-calls.test.ts` is last (`live-safety.test.ts:233`); this ticket's files follow it.
- **The records there:**
  - LEDGER: `nextTicket` T95, `lastCompleted` T94n.2a, `chainTip` `stevenvitali/heniochos-spec1-t94n-2a`, `updatedAt` 2026-12-04T20:00:32Z; the PHASE LOG ends with T94n.2a's done line. § 3.1 of the ledger lines stands.
  - DEFERRALS: D-T94-1 gained T94n.2a's insert and close notes; D-T94n.2a-1 and D-T94n.2a-2 exist; no other row changed. No note of this insert repeats one. D-T94n.2b-1 is the next free id.
  - The manifest's T94n.2a row is in place, and this insert's row follows it.
  - `<base>` is filled as a0dca9e and `<chainTip>` as `stevenvitali/heniochos-spec1-t94n-2a`.
- **Landing facts against the seam:**
  - `proposed` (`composed-run.ts:1886`) and `proposedCalls` (`run-takeover.ts:140`) sit beside `usage` and `completedUsage`. This ticket changes neither and names both as T94n.2a's.
  - `proposedCalls` answers nothing once any intent or rejection follows the completion, and `reenter` reads it after `approvals`. Every call this ticket's binding answers or its reader reads has an intent, so the restore leaves them; the answered set is untouched.
  - The window is closed for the restore (ADR-340 decision 10); no case here stops in it.
  - T94n.2a's new `sdk` test runs `shell` only, so the landed-case search stands; no case this contract converts changed.
  - D-T94n.2a-2 reading (2) reads a closed turn's `cancelled` calls as not started, as this ticket's REC.2 reading reads an `abandoned` one; the contract cross-cites it.
  - None changes a design point ruling 1 settled.

### 12.3 Advisory 4 and the S3 scenario (points 3 and 7)

- Advisory 4's reading is in deliverable 5 (by review 1's replacement), deliverable 9's row, AC9 and the ledger lines' REC.2 note.
- The S3 scenario's stop is stated once, in deliverable 7 (host safety), with no size.

### 12.4 Size (point 4)

Unchanged: about 912 at the earlier prices and about 1,550 at 1.7 times; checkpoint about 512 (870), stop past about 982. Nothing in the re-anchoring moves a figure.

### 12.5 The ledger lines and the validator

- **The PHASE LOG line** is 1,828 bytes with `<date>` and `<rounds>` unfilled (base and chain tip filled), and 1,825 filled (2026-12-04, two rounds), under 2 KiB.
- **The validator,** run once after the last edit to the contract and the ledger lines (only this subsection was written after it), in tree mode on a fresh `git archive a0dca9ed` copy in scratch, with TMPDIR, a `mktemp` shim first on PATH, `--json` into scratch and `--now` from the clock. The copy held this insert's row after T94n.2a's landed `95n` row, its contract, Plan extensions line, CURRENT STATE (`nextTicket` T94n.2b), PHASE LOG line, four amendment notes and D-T94-1's note. No stub: T94n.2a is landed there.
  - **Result:** exit 0, no violations, 78 warnings: the 77 accepted lines, all seen, and this insert's `reqindex` line (§ 6 of the ledger lines). No `nextTicket` warning, since T94n.2b is now the lowest unlanded row. No other.
  - The copy and the scratch directory were deleted after the run.
