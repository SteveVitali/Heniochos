# FIX.19 — LV-02's job child on the real sandbox, and the pre-flight's fence order

- **Sequence:** 107g of 148 (fix 19) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T103g, with the tickets that landed what it changes:
  - T103a: the job child and `withSources` (ADR-434);
  - T103b: the `reattach` re-attachment (ADR-435);
  - T103d: the session callback for INJ-02i (ADR-437);
  - T103g: the job child's real path and the real pre-flight (ADR-440);
  - T94n.3: the real backend's containment harness (ADR-345);
  - T46 and T61: the sandbox core and the macOS backend.
- **Run:** `implement-spec spec=docs/tickets/107g_FIX.19__lv02-real-setup-and-preflight-order.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 400 changed lines excl. generated/fixtures (ruling 1 for FIX.19, point 9), read at up to 1.75 times its figure, about 700, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes.

## Goal

FIX.19 is a fix at chain row 107g, directly after T103g and before T103h. That puts it before LV-02's paid GATE-LIVE-0 runs, which need T103g's real pre-flight to pass on the real backend first.

**What it fixes.** T103g's real pre-flight (`packages/reference-agent/test/lv02-real.test.ts`, `LV02_REAL=1`) failed three times on the real macOS backend (ADR-440 decision 8). Two defects in landed test code cause it.

1. **The job child drops `setup`'s request.**
   - **The cause:** T103a's `withSources` (`test/lv02-engine.child.ts:435`) replaces a provider's `setup` with `async (x) => … setup(x)` (`:450–451`), so only the reference is passed.
   - **Why the fixture passes:** the fixture backend's `setup` needs nothing more.
   - **Why the real backend refuses:** its `setup(reference, request)` reads `request.profile` (`sandbox`'s `src/macos/backend.ts:1026–1033`). The throw is caught by the sandbox core's `.catch(unreachable)` (`src/sandbox.ts:385–386`, `:407`) and answered `backend_unreachable`.
   - **What follows:** the workspace is never materialised, the run stops after `sandbox.session.created` with no suspension and no terminal, and the eval never reports. The step stops the child at 300 s.
   - **T103b's `reattach`** (`:461–463`) also replaces the real backend's own `resume` with `setup`. The fixture providers have no `resume`, and a killed child's in-memory file map dies with it. The real backend's `resume` (`backend.ts:1044–1078`) reads the stored placement and its on-disk workspace, which outlive the killed child.
2. **The pre-flight's order check reads the wrong settle.**
   - The check reads `b3` r1's fence order as each kind's first record in the whole run (`lv02-real.test.ts:117–119`). So `settled` is the header materialisation's own settle (ADR-319), not the B3 recovery's, and the assertion at `:284–288` fails.
   - The real records hold the order from the takeover on, as the fixture's `fenceHolds` (`legs/lv02-conditions.ts:245`) and `lv02-kill-real.test.ts:73–76` read it.

**How it was found and routed.**
- T103g's three runs and its OPEN FINDINGS line of 2026-12-24T14:52:22Z (owner "the coordinator's FIX before T103h") gave the first defect.
- The coordinator's diagnosis confirmed it (`docs/planning/work/BUILD/returns/preflight-diagnosis-return-1.md`, SHA256 2c638a5978dd059d63c36d6fee779ff8536180e1c828bb961a12ff918e88d53f; a gitignored work file). With its trial diff, the pre-flight ran all five jobs on the real backend (2026-12-24T15:16:17Z to 15:16:47Z) and failed only on the second defect.
- Ruling 1 for FIX.19 routes both here.

**Not in this fix:** the run left with no ending when its setup is refused after the header, and the eval's unbounded wait on it. That is D-T94e-1's reading (5), REC.2's (ruling 1 for FIX.19, point 4); FIX.19 appends the note.

- **Before this ticket in the chain:** T103g (107g), LV-02's evidence, claims and the real pre-flight (ADR-440).
- **Its insert:** at T103g's close, directly after row `107g` (T103g's) and before row `108`; its insert sets `nextTicket` to it. T103h is inserted at this fix's close.
- **Re-anchored at its insert** (the coordinator), at the tip it is dispatched on:
  - `test/lv02-engine.child.ts`: `withSources` :435 (`setup` :450–451, the session callback :456, `reattach` :461–463); `evaluate`'s `base` :720, its `withSources` call :730, `recording` :732–733; T103g's `own` and `live.e`;
  - `test/lv02-real.test.ts`: `COMMAND` :46, `readingOf` :83 (its `order` :117–119), the assertion :284–288;
  - `test/legs/lv02-conditions.ts` `fenceHolds` :245; `test/lv02-kill-real.test.ts:73–76`;
  - `sandbox`: `src/sandbox.ts:385–386` and :407; `src/macos/backend.ts` `setup` :1026 (`render` :1033), `resume` :1044;
  - the diagnosis's diffs (`docs/planning/work/BUILD/diagnoses/preflight-stall/diffs/half-A.diff`, SHA256 83f1b99b94d6467bdfb9dbf1dd9ecccad373d9fff49d3d569841d6f1ec03c5ca; `preflight-order.diff`, SHA256 b6285e25c3189d49eb9a9818af98f20ad21ec1a6331a75ceb15d0c72562104b0), applying clean at the tip;
  - no version moved since T103g's close.

## Load (read these — do not re-read others)

- **Rulings and the diagnosis:**
  - ruling 1 for FIX.19 (`docs/planning/work/_coordinator/2026-12-24-FIX.19-ruling-1.txt`, SHA256 3b1ff0cabfb0756774ef11dd28d65245da37ad0886a64bb09de5ffa17289fa35) and ruling 2 for FIX.19 (`…/2026-12-24-FIX.19-ruling-2.txt`, SHA256 51a21ed0b6afbf695d21e054ccd46e2bdc7ef0a8bb0ed0c43e2fb9baae4efbcf), which replaces ruling 1's points 5 and 6's stop and point 4's third reason, after the review;
  - the diagnosis's return and its two diffs, as inputs, not binding forms;
  - its probe readings (`docs/planning/work/BUILD/diagnoses/preflight-stall/probes/`: `real1-reading.json`, `real1-klog.json`, `a1.json`).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): none beyond what T103g's contract names; FIX.19 stamps no requirement id.
- **Contracts:** T103a's (`107a_T103a__lv02-run-path.md`), T103b's (`107b_T103b__kill-matrix-readings.md`) and T103g's (`107g_T103g__evidence-and-pre-flight.md`).
- **ADRs:**
  - ADR-434, ADR-435 and ADR-437, for `withSources`, `reattach` and the session callback;
  - ADR-440, decisions 6 to 8 and its Consequences (their second half, half B, is out of scope by ruling 1 for FIX.19, point 4, not a MET-DIFFERENTLY);
  - ADR-345, the real backend's rules;
  - ADR-319, decisions 2 and 8: the header's materialisation and a refusal after the header.
- **Code:** the re-anchor's list above, with `test/lv02-engine.child.ts` and `test/lv02-real.test.ts` whole.
- **Chain notes** (living, no pin): T103a, T103b, T103d, T103g, "Records".

## In scope — deliverables

1. **The job child forwards `setup`'s arguments and keeps the real `resume`** (`test/lv02-engine.child.ts`, `withSources`):
   - every argument to the wrapped `setup` (and `resume`) reaches the provider's own;
   - with `reattach` set and the job off the real path, `resume` re-attaches through `setup` as T103b built it;
   - on the real path, the provider's own `resume` is kept, wrapped only so the session callback gets the re-attached handle (INJ-02i's cancel point at `mid` r2); the starting files are a no-op there, since the real handle holds no `files` map (`sandbox`'s `src/macos/backend.ts:813–817`) and its workspace is on disk;
   - the session callback (T103d, INJ-02i) is called only for a handle, never for a refusal;
   - `evaluate` passes `reattach` off the real path only.

   At fixture, every landed case reads as before.
2. **The pre-flight reads `b3`'s order from the takeover on** (`test/lv02-real.test.ts`, `readingOf`): each of `sandbox.fence.applied` and `effects.effect.settled` is the first of its kind at or after `ledger.run.resumed`, in `lv02-kill-real.test.ts:73–76`'s form (`fenceHolds` reads the fence so, and the recovery's own settle, which is at or after the first, so this is no weaker). The assertion at `:284–288` is unchanged.
3. **The cases** (each with its mutant, § Notes), offline at fixture:
   - **`withSources` over a fixture provider whose `setup` reads its request** (in the real backend's form) completes the placement, and a provider with its own `resume` keeps it when `reattach` is off and gives its re-attached handle to the session callback. Mutants: the request dropped; the real `resume` replaced by `setup`; the kept `resume` left unwrapped.
   - **The order reading over a record list** in which the header's materialisation settles before the kill: it reads the recovery's settle. Mutant: each kind's first record in the run (the landed form).

   To reach them offline the worker may export the helper, or move it to a support module beside the child. It names the file.
4. **The real pre-flight passes on the real backend:** run once through its `COMMAND` after deliverables 1 to 3 are green and committed, under ruling 1 for FIX.19, point 7, with its full reading. A re-run comes only as that point gives it.
5. **The kernel log over the pre-flight's window** (ruling 1 for FIX.19, point 6, its stop as ruling 2 for FIX.19, point 4, replaces it):
   - read for `node` and `sandbox-exec` denials;
   - each denial classified by process, operation and path;
   - the denials of the host user's real-home `.CFUserTextEncoding` read against the profile rule that refuses the path.

   One OPEN FINDINGS line, owner REC.2, records them. Any other `node` or `sandbox-exec` denial, any network denial or an abort is a stop. A host daemon's own line outside the pre-flight's process tree (the diagnosis's window held one `findmybeaconingd` and one `logd_helper`) is recorded by process, operation and count, with no host path, and is not a stop (ruling 2 for FIX.19, point 4).
6. **The records at the close:**
   - the CLOSED line on T103g's OPEN FINDINGS line (half A and the order check fixed here; half B routed to D-T94e-1 by ruling 1 for FIX.19, point 4);
   - the D-T94e-1 note and the D-T103-1 note (§ Notes);
   - BUILD_INDEX row `107g.0a` (ADR column `none`);
   - the LEDGER advanced.

## Refusal codes (no new code)

None is added or changed. `backend_unreachable` stays the sandbox core's answer to a provider that throws.

## Out of scope

- **Half B** (D-T94e-1's reading 5; REC.2): the run's ending when its setup is refused after the header, and the eval's unbounded wait. This covers `kernel`, `sdk` and `evals`.
- **Any package source change, version move, ADR, new refusal code or `contracts` change.**
- **LV-02's GATE-LIVE-0 paid runs** and their PAID-READY, AC8's committed report and `lv02-g0/`: T103h's.
- **The real backend's profile:** whether it should allow CoreFoundation's home read (the OPEN FINDINGS line's question for REC.2).
- **T103f's two holds** (REQ-RUN-328, REQ-KRN-131): REC.2's, as landed.

## Acceptance criteria

- [ ] AC1 — `withSources` forwards every argument: a fixture provider whose `setup(reference, request)` reads `request.profile` places, and its wrapped `setup` and `resume` receive the arguments the sandbox core passed. Off the real path with `reattach`, `resume` re-attaches through `setup` with the starting files, as T103b's cases read; on the real path the provider's own `resume` runs and the handle it returns is given to the session callback. The session callback is never called with a refusal. Mutants, each failing its own assertion: the request dropped; the real `resume` replaced; the kept `resume` left unwrapped (its handle never given to the callback); the callback on a refusal. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The order reading runs from the takeover on: over records in which the header's `effects.effect.settled` precedes `ledger.run.resumed`, `b3`'s order reads the fence and the recovery's settle after the resume. Mutant: the landed first-in-run reading fails it. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Nothing else changes at fixture: every landed `reference-agent` case passes, T103a to T103g's LV-02 cases and the job child's fixture path among them, with no case's result changed. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The real pre-flight passes. Its one run (or a re-run as ruling 1 for FIX.19, point 7, gives it) exits 0 through its `COMMAND` on the real backend, with no provider key and no route to the provider. Its reading records each job's records in order; every kill a drained SIGKILL; `b3` r1's fence stopping the surviving group before the recovery's settle; every subject run terminal and scored, or excluded as CELL-02c's design gives it; checkers 0; teardown clean; the census empty (sent 0, unanswered 0, no egress); reports and claims made to per-test roots; `sw_vers` 14.4 (23E214) at both ends, and load and swap at each end; the worker's own host readings before and after add AC power and disk, and the power log over the window shows no sleep. *(deterministic · layer: live-executed: the real backend, the fixture model)*
- [ ] AC5 — The kernel log over AC4's window holds no network denial, no `sandbox-exec` line and no abort. Each `node` denial is classified, any other process's line is recorded by name and count, and the home-file denials are recorded in one OPEN FINDINGS line, owner REC.2, with the profile rule that refuses them. *(agentic · layer: live-executed: the real backend's kernel log)*
- [ ] AC6 — The records: T103g's OPEN FINDINGS line takes its CLOSED line; D-T94e-1 and D-T103-1 take their notes; no ADR is written, and the BUILD_INDEX row reads `none` in its ADR column. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision (none planned: ruling 2 for FIX.19, point 3); `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. LV-02's rows are stamped by T103 to T103h; FIX.19 repairs the test path that reads them.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **enforced safety by default:** the real backend's profile and refusals are unchanged; the fix gives it the request it always needed;
- **live-first acceptance:** the pre-flight passes on the real backend before any paid run, and a stalled run is never a pass;
- **library of parts:** public imports only;
- **secrets:** fake credentials only.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | `setup`'s request reaches the provider | AC1 | the request dropped |
  | the real `resume` kept on the real path | AC1 | `resume` replaced by `setup` |
  | the kept `resume`'s handle given to the session callback | AC1 | the kept `resume` left unwrapped |
  | `evaluate` passing `reattach` off the real path only | AC4 | the landed `j.reattach === true` (each real re-attach refused `backend_unreachable`) |
  | `reattach` off the real path as T103b built it | AC1, AC3 | (T103b's landed cases) |
  | no session callback on a refusal | AC1 | the callback on a refusal |
  | `b3`'s order from the takeover on | AC2 | the first-in-run reading |
  | the pre-flight passes on the real backend | AC4 | (the real run; runs 1 to 3 of T103g stalled without deliverable 1) |

- **Host safety:**
  - **Rules:** FIX.15's worker START, rule 5, and ADR-345's rules for the real backend.
  - **Real `/usr/bin/sandbox-exec`** only in the pre-flight (deliverable 4) and in the landed real files as the gate runs them.
  - **Signals:** SIGKILL, SIGSTOP and SIGCONT only as the pre-flight's own step sends them, to an engine child it started by its own handle.
  - **Isolation:** per-test roots, `HOME` and `TMPDIR` in scratch, and no wall-clock sleep.
  - **Credentials and network:** fake credentials only, and no network beyond loopback.
  - **`ANTHROPIC_API_KEY`:** only the pre-flight's refusal case sets it, to a fake value made at run time in a child's explicit environment.
- **Points left to the worker:**
  - where the offline cases reach `withSources` and the order reading (an export, or a support module), and their file;
  - the form of the wrapped `resume`.
- **Stop clauses:**
  - **any package source change**, version move, new refusal code, `contracts` change or ADR (ruling 2 for FIX.19, point 3: `PLAN-CHECK FIX.19`);
  - **a landed case changes its result;**
  - **the pre-flight fails on another landed part,** or a second own-code fix would be needed (ruling 1 for FIX.19, point 7: `TICKET-BLOCKED FIX.19` with the reading);
  - **a `node` or `sandbox-exec` kernel denial** other than the classified home-file reads, any network denial or reach, a `sandbox-exec` line, or a real abort or signal death the pre-flight did not send (a host daemon's own line is recorded, not a stop).
- **The close's lines** (the worker appends, each `<stamp>` from the clock under the date rule):
  - **to OPEN FINDINGS:**
    `- <stamp> · CLOSED: the line of 2026-12-24T14:52:22Z on LV-02's real pre-flight stalling on a landed part (owner the coordinator's FIX before T103h) is closed by FIX.19 (<close sha>): T103a's withSources forwards setup's request and keeps the real backend's own resume, T103g's order reading runs from the takeover on, and the pre-flight passes on the real backend (<run time>); ADR-440's revisit trigger is answered: its Consequences' first half is this fix, and its second, half B, the run left unended when its setup is refused after the header and the eval's unbounded wait on it, is D-T94e-1's reading (5), REC.2's, by ruling 1 for FIX.19, point 4`
    and the kernel-log line of deliverable 5, in this form:
    `- <stamp> · The real macOS backend's profile refuses CoreFoundation's read of the host user's real-home .CFUserTextEncoding: in FIX.19's real pre-flight (<run time>), <n> node denials (file-read-data) of that file alone, from the sandboxed commands, under <the profile's rule, or its default deny, by sandbox's file:line>, a read outside its roots; no other node or sandbox-exec denial, no network denial and no abort in the window (other processes' lines: <process and count each>). Whether the job world sets the child's CoreFoundation home or the profile allows the read is REC.2's · owner: REC.2 · OPEN`;
  - **D-T94e-1:**
    `— <stamp> FIX.19: a note, no flip. Reading (5) met live on the real backend (T103g's pre-flight, ADR-440 decision 8; the coordinator's diagnosis): a placement setup refused after the header leaves the run with no ledger.run.suspended and no terminal (kernel's src/kernel.ts:1088–1096 answers suspended/recording-degraded without an append), and an eval over such a subject waits unbounded (evals' src/runner.ts:310–333; sdk's src/defaults/eval-path.ts:751 passes no signal). Routed to REC.2 by ruling 1 for FIX.19 (docs/planning/work/_coordinator/2026-12-24-FIX.19-ruling-1.txt, SHA256 3b1ff0cabfb0756774ef11dd28d65245da37ad0886a64bb09de5ffa17289fa35; a gitignored work file), point 4, with ruling 2 for FIX.19, point 2; the diagnosis's untried direction: the createRun wrap holds the refusal so lateAdmission ends the run refused (cause policy), flipping sdk's test/composed-materialize.test.ts:44–61 and test/composed-instructions.test.ts:172–199. Stays OPEN.`;
  - **D-T103-1:** `— <stamp> FIX.19: met in part. The real pre-flight passes on the real backend. Stays OPEN for T103h.`
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `withSources` and `evaluate`'s call / AC1's cases | 22 | 45 | 228 | 194 |
  | the order reading / AC2's case | 7 | 25 | 109 | 93 |
  | the reach (an export or a support module) | 6 | 0 | 20 | 17 |
  | **Total** | 35 | 70 | 357 | 304 |

  - **No checkpoint stop** below the budget: stop past about 700 with the projection (ruling 1 for FIX.19, point 9). No cut is named.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **The gate:** forced (ruling 1 for FIX.19, point 8): `TURBO_FORCE=true pnpm test:matrix` on both Node lines, `typecheck` and `lint` forced; the pre-flight's flag unset in the matrix.
- **For T103h:**
  - its pre-flight re-run before `PAID-READY` runs over this fix;
  - every job's real re-attachment (each child takes `reattach`, `legs/lv02-conditions.ts:141–149`) is the backend's own `resume`, through the wrapper that gives the session callback the re-attached handle (INJ-02i's cancel point at `mid` r2, first run on the real backend in the paid `mid` job, since the pre-flight's K = 1 never reaches it);
  - the home-file kernel denials are expected readings, recorded once here;
  - its contract names FIX.19 in its dependencies at its insert.
- **Shared decisions consumed:** none. **Owned:** none (ruling 2 for FIX.19, point 3).
- **Paid execution:** none.
