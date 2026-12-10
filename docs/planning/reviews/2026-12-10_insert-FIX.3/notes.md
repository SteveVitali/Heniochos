# FIX.3: the drafter's notes

Drafted 2026-12-10 (from 05:22:23Z) under the drafter START `_coordinator/2026-12-10-FIX.3-drafter-start.txt` (SHA256 `ff4d5dd50dc25301a4c305a216e49a480aa93401dc7f5398985cec2441d4fc17`), at T95b's insert f0d85e18, whose code is T95a.1's close 80bf339a. Every file:line is read there with `git show f0d85e18:<path>`. `[T95b]` marks what is read from T95b's committed contract, and `[T95c]` what is read from T95c's draft (`BUILD/inserts/T95-split/final/T95c/`, SHA256 `0b90f27c67f3bac0e752d070c95778ee57ccf9831613b92f7c317a991350a16b`). Paths without a package are `packages/sdk/src/defaults/`. Harness: claude-code/claude-opus-5-5/xhigh.

## 1. The census

### 1.1 The claiming paths

`git grep 'claim('` at f0d85e18 finds the slot's `claim` called at three places, besides its own definition (`composedHost` :219, :231; the engine's `claim` :438, :444).

| path | claim | reached from | ways out today |
|---|---|---|---|
| P1 the launch, `launch` :722–765 | :731 | the kernel's `runs/start` (`kernel/src/methods.ts:234–238`) | `err` from `inputsOf`: release :744; `err` from `startRun`: release :761; `keep` :764 |
| P2 the resume, `taking` :610–635 | :615, `claim(run)` | `resumed` :605–608, from: the `runs/resume` and `runs/unpark` handlers' late handle :868–872; F7's held answer :781; the start-up sweep :698–710 | `err` from `buildOf`: release :621; `err` from `resumeRun`: release :631; `keep` :634 |
| P3 the parked cancel, `cancelled` :637–647 | :638 | the `runs/cancel` handler :892, for a run no engine holds (:886) | release :645 after `cancelRun` answers |

The engine's `claim` (:437–445) can itself throw only before it holds a slot: it reads `ended` (a store read) and awaits held exits only when `host.claim()` refused. A held late handle whose exit rejects makes that `Promise.all` reject (§ 1.3).

### 1.2 The throws between the claim and the release

Kinds: **C**, a client's input (a request's config, `verification`, the definition or the task); **I**, a landed invariant; **F**, infrastructure (the store, the broker, the sidecar, a host binding).

**P1, the launch.**

| call | where | kind | broker connected? | appended before | Session's answer today |
|---|---|---|---|---|---|
| `inputsOf` → the host's `runs.run(launch)` (or the eval path's `i.evals`) | :602–603, :742 | F (a host binding) | no | nothing | `outcome-unknown`, `handler_fault` |
| `requestOf`, `depsOf` | :574–577, :749 | I, none found | no | nothing | as above |
| `startRun`: `checkMcpPresets`, `composition.store()` | `composed-run.ts:523–530` | Results | no | nothing | (typed) |
| `connectRunBroker` | :536 | F (the sidecar channel); its refusals are Results | no, if it throws | nothing | `handler_fault` |
| `buildRun`: the tariff seam | :764 | F (a seam; the cases' injection) | yes | nothing | `handler_fault` |
| `buildRun`: host port and store reads (`facts`, `extensions`, `instructionFiles`, ledger reads, custody) | :673–1160 | F | yes | nothing | `handler_fault` |
| `buildRun`: the early binding, `createTestCommand` | :1165–1174 (`verify/src/test-command.ts:342–365`) | **C** (a config outside its schema; `checkValidator`'s code) and I (`requireSeams`) | yes | nothing | `handler_fault` |
| `buildRun`: `definitionComponents` in the assembly | :1264 (`assembly.ts:207–213`, `task.ts:44–46`) | **C** (no `verification` for a plan with a validator, `["fillers","validator"]`) and I (`fillerOf`'s unknown kind) | yes | nothing | `handler_fault` |
| `buildRun`: `bindCodingTask` | :1288–1290 (`task.ts:97–`) | **C** (a conversation definition given `verification`, `["definition","verify","stopOn"]`; a config not the definition's, `["config"]` and its members; a definition's verify or strategy shape) | yes | nothing | `handler_fault` |
| `kernel.start`, `broker.interrupts`, `closingWith` | :575–600 | I, none found | yes | the kernel's header group, once driven | (after `buildRun`'s return) |

Nothing is appended before `kernel.start`:
- the run's first record is the kernel's header group;
- `runTrust` (:825–) appends only for a request's `trust`, which `LiveRunInputs.request` does not carry;
- the plan binder writes `planStore`, in memory (`run-parts.ts:108`);
- the broker's queued lifecycle group commits after the header, and `abandon` drops it (`run-broker.ts:230–231`).

**P2, the resume** (`taking`, through `resumed`).

| call | where | kind | broker? | appended before | answer today |
|---|---|---|---|---|---|
| `buildOf`: `headerOf`, `definitions.get`, `inputsOf` | :649–688 | F | no | nothing | handler: `handler_fault`; sweep: swallowed (:708); F7: the approval call throws |
| `resumedBuild`: the gate, `recordedRun`, `createAuthority`, `mountRootFor`, `reopenAuthority`, the R21 check | `composed-resume.ts:133–209` | F (store reads); the rest Results | no | nothing | as above |
| `connectRunBroker` | :217 | F | no, if it throws | nothing | as above |
| the run authority's `createAuthority` | :240 | I (a Result; a throw not found) | yes | nothing | as above |
| `takenAccount` | :290 (an argument of `buildRun`) | F (a store read) | yes | nothing | as above |
| `buildRun` | :266 | as P1's rows | yes | nothing | as above |
| `kernel.resume`/`unpark`, `interrupts`, `closingWith` | :88–97 | I, none found | yes | the takeover, in the drive after `keep` | — |

The takeover (`ledger.run.resumed`) is the resumer's, inside `kernel.resume`'s drive, after `keep`. So nothing is appended before a throw on P2.

**P3, the parked cancel.**

| call | where | kind | broker? | lease? | appended before | answer today |
|---|---|---|---|---|---|---|
| `buildOf` | as P2 | F | no | no | nothing | `handler_fault` |
| `cancelRun` → `resumedBuild` | as P2 | as P2 | yes after :217 | no | nothing | `handler_fault` |
| `built.cancel` → `cancelParked` → `answered(resumer.cancel)`: `read`, `acquire` | `composed-run.ts:2007–2017`; `effects/src/resume.ts:917–939` | F | yes | taken at `acquire` | the takeover's `ledger.run.resumed` | a `RefusedError` is typed (:1969–1975) |
| the hook's `RefusedError` for a held authority | :1903 | I | yes | yes | the takeover | typed, lease released |
| `cancelGate`'s close: `input.capture` | :1990 | F (content write) | yes | yes | the takeover | `handler_fault` |
| `operations.request` → `identity.authorize` and the operation's record | :1991–1995; `authority/src/operations.ts:305–321` | F (a host binding; the store) | yes | yes | the takeover, the reason's content | `handler_fault` |
| `g.close`, the closing group | :2001 | F (the store) | yes | yes | as above | `handler_fault` |

### 1.3 The resources held after a throw

| resource | acquired at | released today on | held after a throw? | effect |
|---|---|---|---|---|
| the live-run slot | P1 :731, P2 :615, P3 :638 | `err` (P1, P2), an answer (P3), the handle's exit after `keep` (:596) | **yes, on every path** | every later start and resume refused `run_limit_reached` (:231–235) |
| the run's broker | `startRun` :536; `resumedBuild` :217 | `buildRun`'s `err` (:556–560, :307–311); `runAuthority`'s `err` (:260–263); after `built.cancel` returns (:121–123); `closingWith` at the exit | **yes, after the connect** | the next connect refused `config_invalid`, "a broker serves one run's listener" (`egress/src/broker.ts:835–837`; ADR-305 decision 13) |
| the parked cancel's writer lease | `acquire` in the resumer's `cancel` (`effects/src/resume.ts:925–936`) | `closed` (:1872–1877): on a `RefusedError` (:1969–1975), and on an `ok` answer (:2011–2013) | **yes, on a non-refusal throw after the takeover** | renewed while the process runs (the ledger's lease timer), so the run cannot be taken over again |
| the late handle, held by the host | the resume handlers' `deps.hold` (`kernel/src/runs.ts:258–261`) → `composedHost.hold` :221–228 | the exit's resolution (:227) | **yes: its exit rejects, and `hold`'s `then` has no rejection branch** | `host.held(run)` stays set: `runs/cancel` takes the driven cancel (:886–888) and fails `handler_fault`; `drain` rejects (:973–995); `done` (:349), the host's `then` and `wake`'s exit hint (:535) leave unobserved rejections |
| the disclosure registry's per-run slot | `disclosures.resuming(run)` :606 | `.finally(free)` :607 | no | — |
| the approval route's `channel`, `sessions`, `release` | options only | — | no (references) | — |
| the run's admission, sandbox, skill mounts and MCP servers | built lazily (`runAdmission` :909; `skillMounts` :1770, `run-parts.ts:530–536`) | the drive | no: none is taken before `kernel.start` | — |

### 1.4 What the Session answers

The kernel's engine answers a handler's throw `outcome-unknown`, `handler_fault` (`kernel/src/engine.ts:243–248`), and a handled `{ kind: "refused" }` `refused-before-mutation`.
- **P1:** `runs/start`'s handler (`methods.ts:226–271`) returns `refused` on `launch`'s `err`, and lets a throw reach the engine.
- **P2:** the resume handler holds the late handle and settles on its exit (`runs.ts:198–229`). An exit `resume_refused` with a typed refusal is answered before any takeover (`answerBefore`, :101–111, :150–153). A rejected exit makes `settle` throw, so the answer is `handler_fault`.
- **P3:** the cancel handler (:883–908) turns `cancelled`'s `err` into `refused`; a throw reaches the engine.

## 2. The forms and their reasons

### 2.1 Form (a): typed refusals at the source

**Where.** At `buildRun`'s three constructions, each refusal answered as `err(e.refusal)`, as thrown. The reasons:
- **The `err` paths are landed.** `startRun` and `resumedBuild` already abandon and close the broker on `buildRun`'s `err`, and `launch` and `taking` release the slot, so (a) needs no new cleanup.
- **The build is the one place the start and the resume both pass.** A resume's `err` becomes the late handle's exit `resume_refused`, which ADR-311 decision 12 already answers before any takeover.
- **The early check's alternative,** before `connectRunBroker`, would restate `fillerOf`'s and `bindCodingTask`'s rules in a second place that can drift. It would also still need the build's conversion for the resume and for the definitions it does not foresee. Rejected.
- **The Result-returning constructions' alternative** would change `refuse`, `definitionComponents` and `bindCodingTask` (exported from `sdk`'s modules, `definitionComponents` and `bindCodingTask` with landed tests that assert the throw: `test/digests.test.ts:205–217`, `test/verification.test.ts:105–127`). REQ-DX-126 lets a construction refuse by throwing; it asks that an operation with an outcome type answer expected failures as values. Rejected.

### 2.2 Only `RefusedError` is typed

`RefusedError` carries a typed refusal by the construction convention (`contracts/src/errors.ts`). `sdk` already answers it so at two places: the composition's `sandbox` field (`live.ts:299–315`, which rethrows anything else) and `instructionSet` (`composed-run.ts:2195–2205`). Any other throw is a fault and reaches form (b). No code, reason or path is changed, and no throw is mapped to a code.

### 2.3 Form (b): a release on every path

- **The slot.** It is released in `launch`, `taking` and `cancelled`, from the claim to the `keep` or the answer. `composedHost`'s release is idempotent (`held`, :238–242), so a `finally` that also covers the landed `err` releases is safe. `keep` stays outside it: after `keep`, the handle's exit owns the release (:596), and releasing early would admit a second live run.
- **The broker** is closed where it was connected, so the catch is beside the landed `err` closes:
  - `startRun` around `buildRun`;
  - `resumedBuild` from after the connect through `buildRun` (the run authority's construction and `takenAccount` included);
  - `cancelRun` around `built.cancel`, with `finally`.

  The catch ends at `buildRun`'s return. Past it the kernel's handle exists, and `closingWith` owns the close. No throw was found there.
- **The parked cancel's lease.** It is released in `cancelParked`, as `answered` already does for a `RefusedError`, so `answered`'s other use (the resumed drive's takeover) is unchanged.
- **The held handle.** The kernel's handlers hold the late handle before it settles. So the host drops one whose exit rejects, and `lateHandle`'s `done` is observed. Mapping the rejection to a `resume_refused` exit would invent a refusal: a fallback, which the START forbids.

### 2.4 The answer after a throw

It is kept: `outcome-unknown`, `handler_fault`.
- On P1 and P2, and on P3 before the takeover, nothing is appended. But the kernel cannot know that, and `outcome-unknown` is one of REQ-POS-316's four classes, never retried.
- On P3 after the takeover, `ledger.run.resumed` (and the reason's content) are appended, so `outcome-unknown` is exact.

The census shows nothing wrong with the kernel's answer, only with `sdk`'s throws of a client's request (form (a)). So the kernel is unchanged.

### 2.5 What is left, and why (ADR-374 decision 7; D-FIX.3-1)

1. `outcome-unknown` where nothing was appended (§ 2.4).
2. A throw after `buildRun` returns: none found; the slot is still released.
3. The resumed drive's `answered` after its takeover: past `keep`, the kernel exit's.
4. The sweep's stop at a rejected resume (landed; the engine still serves starts).
5. The parked cancel's typed `append_refused` after its takeover, which releases no lease (`finish`, :1917–1923, releases only when `admitted`; `cancelParked`, only on `ok`). It is not a throw.
6. (Only if the named cut is taken) the lease on a throw after the takeover.

## 3. The tests and mutants

One new file, `packages/sdk/test/engine-claim-release.test.ts`, over `engineWorld` and `composed-support.ts`, with `./no-network.js` first. It builds no host port and reads no host, so it takes no `TESTS` entry, as `engine-resume.test.ts` and `composed-engine.test.ts` have none.

**The injections,** each with no timing:
- a coding start without `verification`: the world's `request = { verification: undefined }` (spread last in its `run` binding, `engine-support.ts:115–131`);
- a conversation definition: the world's `definitions`, with the coding request's `verification`;
- a config outside the schema: one refused field;
- before the broker: a throwing getter on the world's `request`;
- after the broker: the world's `seams = { tariff: () => { throw … } }`, called at `composed-run.ts:764`;
- after the parked cancel's takeover: the world's `identity` option, throwing when armed for `method: "runs.cancel"`, the recovery operation's call (`authority/src/operations.ts:57–63`, :318–321).

**The observations.**
- **The slot:** the same engine's next `runs/start` reaches `ledger.run.completed`. A kept slot answers `run_limit_reached`.
- **The broker:** the same. An open broker answers `config_invalid` (`egress/src/broker.ts:835–837`). Through the public entry, the watched broker answers `egress_unavailable` (`composed-refused-fingerprints.test.ts:39–41`).
- **The lease:** a second `runs/cancel` closes the run through a takeover whose `ledger.run.resumed` reads `reason: "released"`; an unreleased lease reads `lease_expired` once the stepped clock passes its 30 s, so the answer alone does not tell.
- **The held handle:** `runs/cancel` reaches the parked cancel, and the drain resolves.

| AC | leg | mutants that fail it |
|---|---|---|
| AC1 | coding start without `verification`; the public entry | M1b |
| AC2 | conversation given `verification`; config outside the schema; a resume without `verification` | M1c; M1a; M1b |
| AC3 | throw in `inputsOf`; at the tariff; the public entry | M2a; M2a, M3a; M3a |
| AC4 | resume's throw at the tariff; then a start, the parked cancel, the drain | M2b, M3b, M5a, M5b, M5c |
| AC5 | parked cancel's throw before the takeover | M2c, M3b |
| AC6 | parked cancel's throw after the takeover | M2c, M3c, M4 |

Thirteen mutants: M1a to M1c, M2a to M2c, M3a to M3c, M4, and M5a to M5c (M5c: `wake`'s exit hint, :535, which the kernel's `settle` calls while the late handle is held).

## 4. The consumers

| record | statement made outdated | how recorded |
|---|---|---|
| T95b's contract `[T95b]` | :51 (Load: "Nothing on the start path catches it, so the Session answers `outcome-unknown` … and that engine's slot is ne[ver released]"); :85 (deliverable 4: "throws in `sdk` … `outcome-unknown` (`handler_fault`) … that engine's live-run slot stays claimed"); :86 ("or none, which throws as above and costs that engine its slot"); :102 ("Without one the start throws in `sdk` … never released"); :117 (AC4's mutant: "or throws `outcome-unknown`"); :200 ("A request without `verification` throws in `sdk` … leaves that engine's live-run slot claimed") | D-T95a.1-2's close note (ledger lines § 5.3); FIX.3's § Notes, "The consumers"; T96's amendment note (§ 4.1). T95b's contract is landed and is not edited |
| T95b's contract, still true | :87 (`reference-agent`'s own `bindCodingTask` throw, answered as a value by the onboarding); :101 and :198 (the slot is invisible while a run is held) | none needed |
| ADR-372 `[T95b]` | wherever it records how the onboarding routes around the throw (T95b's :86, "ADR-372 records how") | cited by ADR-374; BM-ADR-01 bars a note |
| ADR-371 decision 1 | "so `buildRun` refuses a request without verify's test command" was true only as a throw | becomes literal; cited by ADR-374 |
| ADR-371 decision 9 | "A run's slot is freed only at its handle's exit" | true for a held run; refined by ADR-374, and D-FIX.3-1's reading (1) for REC.2 |
| T96's contract | its note of 2026-12-10: "a coding start whose run has no test command throws in `sdk` … that engine's live-run slot stays claimed" | the amendment note (ledger lines § 4.1) |
| the chain notes (T95a.1's facts) | the throw and the kept slot | the coordinator's (ledger lines § 7) |
| T95c `[T95c]` | none: its draft states nothing about the throw or the slot | — |
| `reference-agent`'s tests | none: `test/composed-world.ts:303` gives every launch `verification`, and no test reads `handler_fault` or `run_limit_reached` | — |

## 5. The versions

- **`sdk` 0.17.3 → 0.17.4, a patch.** The three internal `sdk` fixes before moved one patch each with `index.api.json` unchanged: T94n.9 (0.17.0 → 0.17.1), T94n.9a (0.17.1 → 0.17.2) and T94o (0.17.3; `model` and `evals` took `src` changes with no bump, which `pnpm semver` sized as none) (chain notes). `package.api.json:4` moves its version line. `startComposedRun` and `resumeComposedRun` keep their signatures. A doc comment extended to name the throw moves only that doc hash, a patch.
- **Dependents.** Only `reference-agent` depends on `sdk` (`package.json:33`, peer `^0.17.0`; :37, `workspace:*`). 0.17.4 is inside the peer range, so by ADR-340 decision 11's rule it does not move. The lockfile holds only the `workspace:*` link and does not move.
- **No version literal** in `sdk` or `tooling/` names 0.17.3 but `package.json:3` and `api/package.api.json:4` (`git grep` at f0d85e18). T95c's target manifest `[T95c]` names "the closure's workspace packages"; whether a landed T95c case pins `sdk`'s version is the coordinator's to check at T95c's close (point 1).

## 6. The size

The prices are about 5 to 9 lines a source site and 20 to 30 an engine case, as the T94 family's. The table in the contract's § Notes gives the deliverables. By file:

| file | earlier | 2.2× | 2.8× |
|---|---|---|---|
| `src/defaults/composed-run.ts` (deliverables 1, 3's `startRun`, 4) | 40 | 88 | 112 |
| `src/defaults/composed-resume.ts` (deliverable 3's `resumedBuild`, `cancelRun`) | 18 | 40 | 50 |
| `src/defaults/composed-engine.ts` (deliverables 2, 5) | 30 | 66 | 84 |
| `test/engine-claim-release.test.ts` (deliverable 6) | 198 | 436 | 554 |
| `package.json` | 1 | 2 | 3 |
| **FIX.3** | **287** | **632** | **803** |

- **The read budget:** 1,150 read at 1.75 times, about 2,012.
- **The checkpoint:** after the `src` (deliverables 1 to 5), 88 at the earlier prices, about 194 at 2.2 times and about 246 at 2.8 times.
- **The stop-past figure:** 2,012 × 194 / 632 ≈ 618.
- **The named cut:** the parked cancel's lease (deliverable 4, AC6's second cancel, M4), about 24 at the earlier prices.
- **At the landed ratios** (1.30 to 2.35), the whole is about 373 to 674.

A measured count is never multiplied by a factor.

## 7. The PHASE LOG line

`ledger-lines.md` § 3.2, measured with `wc -c` (UTF-8, newline excluded):
- 1,465 bytes as written, with the placeholders;
- 1,486 bytes filled, with `<date>` as `2026-12-10`, `<base>` as seven characters, `<chainTip>` as `stevenvitali/heniochos-spec1-t95c` and `<rounds>` as `2`.

Both are under 2 KiB (2,048).

## 8. The validator

One tree-mode run of `check-build-memory.sh` (2026-12-10T05:54Z), in the foreground, over a fresh `git archive` of f0d85e18 in the scratch directory, with `TMPDIR` and a `mktemp` shim there and `--json` into scratch. Placed, with the placeholders filled as the coordinator would fill them at an insert:
- the contract, as `docs/tickets/096c_FIX.3__slot-release-and-typed-refusals.md`;
- the chain row, directly after T95b's row (T95c's is not inserted yet);
- the Plan extensions line, at the section's end;
- the PHASE LOG line, at the log's end;
- the D-T95a.1-2 insert note, at the end of its status cell;
- T96's amendment note, at its contract's end.

The CURRENT STATE edit and the close's lines (§ 5.3) were not placed.

**The result:** exit 0, "no violations (119 warning(s))". Against `BUILD/tools/accepted-warnings.txt` (115 lines), all 115 accepted lines were seen, and four lines were not accepted, all FIX.3's `reqindex`:
- REQ-DX-126 (T2), REQ-POS-316 (T77) and REQ-PLAT-323 (T85): the three expected lines (`ledger-lines.md` § 6);
- REQ-DX-127 (T2): the validator reads every id in the `## Requirement IDs` section (`check-build-memory.sh:1308`), and the section then named REQ-DX-127 as read only. That sentence was moved to § Notes ("The ids this ticket binds but does not stamp") after the run, so the section names only the three stamped ids, and the expected result is the three accepted lines. The validator was not run again (the START allows one run).

No other line was reported.
