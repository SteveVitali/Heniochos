# T90b insert — drafter's notes (revision 1)

**Round 0.** I drafted the contract at 2026-11-27T19:44Z to 20:30Z, reading at 4c7c831, T89a's close.

**This revision** was written about 21:00Z to 21:30Z (`date -u`). It follows the coordinator's ruling 1 for T90b's drafter (`_coordinator/2026-11-27-T90b-ruling-1.txt`, SHA256 7a86dcff…89ae). All three input hashes matched before I read the files:
- ruling 0 for T90b: 90256cb9…e4f6;
- review 1: 7bd7ac10…d28e;
- ruling 1 for T90b's drafter: 7a86dcff…89ae.

**What I read.** Every repository read is now at 44fcfa0, T90's close, through `git show`. I did not read the build worktree's files by path and ran no git command in the worktree. Besides the inputs above, I also read, read-only, the two coordinator files that describe T90a's helper: T90a's rulings 0 and 1.

## T90 has landed: what changed in the contract

- **T90's real names.** The contract uses the names ADR-287 and `packages/kernel/src/assembly.ts` give:
  - `createKernelFromAssembly(binding, assembly, deps)`;
  - `AssemblyDeps` (`KernelDeps` less `strategy` and `seams`, plus `definition`, `producers` and `opened(writer)`), with `completion` passed through;
  - the five part binders, including `instructionsFromAssembly`;
  - the census, run as `census.run(compose)`;
  - the docs page section "Building the kernel from an assembly" (`README.md:107–138`).
- **The strategy's filler.** It is declared under the strategy's id, because `definition`'s strategy binding is checked against the filler at admission (ADR-287 decision 1).
- **The form of the kernel.** It is T90's AC1 test: `binders.test.mjs`, with `assembled` at :111–149 and `kernelFrom` at :152–170. The `build` option of `kernel-run.mjs` is at :157.
- **The moved-items row** is now named D-T90-2. The contract closes it by a dated note on a later UTC date than its open date, 2026-11-27. D-T90-1 and D-T90-3 are boundary rows.
- **The re-pins.** I diffed 4c7c831 against 44fcfa0, and none of the other cited files changed. The kernel's `kernel.ts`, `wiring.ts`, `admission.ts`, `test/support.ts` and `budget.test.ts` are unchanged, as are testkit, tools-mcp, contracts and effects. So are `tools`' `coding.ts`, `dispatch.ts` and `shell.ts`, the `verify-run`, `completion-gate`, `strategies-kernel`, `mcp-packed`, `helpers` and `lv11` tests, and `tooling/lv11`, `scan`, `admission` and `lib`. Only `kernel-run.mjs`'s cites moved:
  - `world`: :151–210 → :152–212;
  - the producers line: :155 → :156;
  - the writer: → :158–168;
  - `completion`: :287–349 → :289–351.
- **New cites:**
  - `kernel.ts`: `stopGraceMs` (:251), `timer` (:346), the proposal's identity (:1648), and the gate's seams (:1926–1932);
  - `coding.ts`: :328, :356 and :405;
  - `dispatch.ts`: :231, :232, :241, :251 and :252;
  - `wiring.ts`: :230–234;
  - `exit.ts`: :35–41;
  - `profiles.ts`: the `timeouts` override;
  - `requestCommitter`.
- **Size.** T90 landed at about 1,642 lines against its plan check's about 1,095, about 50% over (PR #111; chain notes, T90).

## Review 1's findings

1. **Applied.** Deliverable 3's "The run" takes the review's sentence word for word: T90a's helper's run, extended and never duplicated, with its kernel built by `createKernelFromAssembly`. Its fallback clause, "adds that path additively, or the stop rule applies", is kept as a guard.
   - I added T90a rulings 0 (point 5) and 1 as the helper's description, as the coordinator asked. I also added the gate's binding form from `binders.test.mjs:152–170`.
   - The same alignment reaches every line the review lists for ruling 0 point 2: the Goal (22), Load (48), deliverable 1's Where (123–124), AC6 (293) and the size note (395).
2. **Applied.** Deliverable 4's seeds now read: "one a direct dependency, one a package reached only through the seeded lock's runtime closure, and one a module". AC3's second and fourth bullets follow, with "the manifest clause, the lock clause or the module clause removed". Never-cut is now "AC3's three seeds".
   - **Adjusted:** "the manifest clause" and "the lock clause" are named in the match rule, and the copy holds what the check *and `readInputs`* read, because the lock seed needs `buildClosure`'s inputs.
3. **Applied.** Deliverable 3's hard stop now has four parts:
   - the deadline: the envelope's `toolCallMs`, set small through `resolveExecutionEnvelope`'s `timeouts`, with no `deps.registry`, or else `deps.timer`;
   - a small `stopGraceMs`;
   - no cooperative stop passed to any command;
   - an ADR record beside D-T69-6.

   The stop rule gained "the envelope's timeouts, `stopGraceMs` or `timer`".
   - **Adjusted:** the review's sentences are split into sub-bullets. AC2 gained a mutant: with the cooperative stop passed to the command, the stop is recorded `cooperative`, and the test fails. A hint records `shell`'s 120 s default.
4. **Applied.** The one-decision text is now three sub-bullets:
   - the harness answers `dispatch`'s `decide` and the gate's port with the kernel's decision;
   - the test command's own effects are decided once at the port by `createFakeDecisionPoint` with `standInDecisionDrafts`;
   - the ADR names the stand-in, and records that the real authority meets these runs at T94's composed run (ruling 0, point 5).

   The hint and Load (`standInDecisionDrafts`) follow.
5. **Applied.** Deliverable 5 has a new bullet: the test keys the Linux half apart from REQ-KRN-446's own status, and the ADR marks SD-183's one status per requirement for REC.2. AC5 and AC7 follow.
   - **Adjusted:** SD-183 is named as T17's, ADR-098, among the shared decisions consumed.
6. **Applied.** Deliverable 4 gains "The helpers": the check re-states `productFiles`' filter or exports it additively, and parses exported declaration names itself. Load marks `productFiles` module-private and `scanSource` as returning no export names.
7. **Applied.**
   - The tools plane now adapts `dispatch`'s effects seam to `EffectGate`: `begin` with context, `dispatch` with `prepare`'s precondition, and `settle` by ordinal. It reconciles the identity minted at propose (`kernel.ts:1648`) with the gate's ordinal.
   - The plane is counted at about 200. `requestCommitter` is in Load (`support.ts:831`, and budget's exports).
   - **Adjusted:** the total is about 1,170, not 1,150. It adds the lock seed (finding 2), the check's own export-name parse (finding 6) and AC6's scan for `createKernel(`. It still fits the 1,400 read.
8. **Applied, all four.**
   - Out of scope and deliverable 6 read "the D-T51-5 close, T90's notes on D-T87a-6 and D-T89-5", with D-T90-3.
   - The temp root reads "No path the run writes or works in resolves into the checkout".
   - Teardown reads "kills only the children the stand-in spawned, by their handles".
   - T90's note cites the plan-extensions line by its `%FT%TZ` stamp, as the placeholder `<pe-stamp>` defined in `ledger-lines.md`'s header.

## The lines ruling 0 changes (review 1's list)

- **Point 1.** Line 130 drops the `kernel-run.mjs:155` wrapper alternative; `producers` is the only path. The stop rule says "never builds around the binder".
  - **An addition:** AC6 has a source scan that finds no `createKernel(` call in the new tooling files, so the binder-only rule has a test. Never-cut lists it too.
- **Point 2.** Applied, as under finding 1.
- **Point 3.** Line 140 cites ruling 0, point 3, and the stop rule keeps the probe case as a guard.
- **Point 4.** Line 195 now reads "the conservative reading of 'over code'": a corpus cannot be known statically, so any vector-index package or module in a C0 package's shipped graph fails, recorded for REC.2. The lock-clause cut is now "by a coordinator ruling that reverses T90b ruling 0, point 4, only".
- **Point 5.** Applied in deliverable 1's one-decision bullets and in AC7.
- **Point 6.** The `tools` candidate row is dropped. `producers` adds `tools` per D-T82-4, in deliverable 1 and AC7, and D-T82-4's note at close names it.
- **Point 7.** The T82a note is dropped. `ledger-lines.md` §5b now records "T82a takes no note".

## Another fix the validator found

The first run on 44fcfa0 raised a fourth `reqindex` warning, "stamps REQ-DX-146". The validator read the stamp section's prose, "T90 stamped REQ-DX-146 only", as a stamp. That clause is removed, so the section names only the three ids.

## The records

- **The PHASE LOG line** is on T90's close: base 44fcfa0, chainTip `stevenvitali/heniochos-spec1-t90` (unchanged), next T90a (T90b follows it). It is 1,750 bytes as written, and 1,749 filled. It follows T90a's inserted line.
- **CURRENT STATE:** T90's close set `nextTicket: T91`, and T90a's insert moves it to T90a. T90b changes only `updatedAt`.
- **The plan-extensions line** now carries T90's landed facts:
  - 44fcfa0, PR #111, about 1,642 lines;
  - `AssemblyDeps`, the five binders, the census and ADR-287;
  - D-T90-1 and D-T90-2;
  - the ruling 0 points the contract applies.
- **Accepted warnings:** the same three lines (§6), confirmed byte for byte against the validator's output.

## The validator

I ran `check-build-memory.sh` on a fresh `git archive 44fcfa0` copy under my scratch directory, with `TMPDIR` and `--json` inside it. The copy had these changes applied:
- the contract;
- a stub T90a file and its 91a row, with the 91b row after it;
- the plan-extensions line;
- T90's note;
- the PHASE LOG line;
- `nextTicket: T90a`;
- a clock-stamped `updatedAt`.

**Tree mode:** no violations, and 44 warnings: the 41 accepted plus the three drafted lines, byte for byte. There is no `ledger` or `clock` warning, and the stub raises nothing.

**History mode** (`--staged`, on a git-initialised copy of 44fcfa0 with the same changes staged): no violations, no warnings, 4 record dates, and 949 changed protected lines judged.

Both copies have been deleted.

## The five answers, as revised

1. **The coding case.** It runs in `tooling/test/` over the built packages, extending T90a's helper, with every kernel built by `createKernelFromAssembly` from a compose-assembled `Assembly`.
   - The run has `tool-loop` (`any`), testkit's scripted model, the sandbox fake under a `full` probe, the memory store, and budget's real guard (`guards`' form, with `requestCommitter`).
   - The eval follows `completion-gate.test.mjs:219–302`.
   - The tiny-budget run uses a step ceiling of 1 and ends `budget_exhausted` (`steps`).
2. **The coding run.** It is T90a's helper's run, extended: `verifyRetry` around `toolLoop`, the real gate bound as in `binders.test.mjs:152–170`, and the gate's test command over the effect gate and the fake.
   - The built-ins run through a tools plane adapted to `EffectGate`, which answers with the kernel's decision.
   - The MCP stub runs as a local child, and the revision is checked in `tools.mcp.connected` and in the tool version.
   - The hard stop has a small `toolCallMs` and grace, no cooperative stop to any command, and a per-permit kill that only its own command records.
3. **The vector-index check.** A `tooling/scan/` module registered as `pos-1308.*` scans every C0 member's manifest runtime fields, its lock runtime closure and its product-source modules.
   - It has no exception at C0 and takes the conservative reading of "over code".
   - It has three seeds, each in its own temp copy.
4. **The Linux record.** A kind V row goes to T120 (LV-12), `platform-held` unless Linux is claimed. A routing test over testkit's helpers keys the Linux half apart from REQ-KRN-446's own status.
5. **The live legs.**
   - REQ-KRN-129 runs on LV-01 (T101, T121), with its tiny-budget clause bound to LV-10's ceilings by line 111 (T105).
   - REQ-KRN-446 runs on LV-01 by INJ-01k (line 5), its macOS clause the G0 claim and its Linux half question 4.
   - REQ-POS-1308 runs on LV-11 (T106, T121) under SR-03.

## For the coordinator

- **T90a's helper.** The helper's module and name are still to be re-confirmed. If T90a lands its helper without `createKernelFromAssembly`, deliverable 3's fallback, an additive path or the stop rule, applies.
- **The `createKernel(` scan** in AC6 is my addition, so that ruling 0's point 1 has a test. Drop it if you prefer, since the never-cut list already holds the rule.
