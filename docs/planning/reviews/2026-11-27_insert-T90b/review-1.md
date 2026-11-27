REVIEW REVISE
1. **Blocking. Ruling 0 points 1 and 2 can collide.** Point 2 has deliverable 3 extend T90a's importable helper (draft 123–124, 169). Point 1 requires every fixture kernel to come from `createKernelFromAssembly`. If T90a's helper builds the way `kernel-run.mjs:183` does (`createKernel`), both cannot hold. Replace 169's first sentence with: "The run is T90a's importable helper's run (`verifyRetry` around `toolLoop`, the real gate, the sandbox fake under a `full` probe; T90b ruling 0, point 2; its name re-confirmed against T90a's landed code), extended with the MCP call and the shell timeout, never duplicated. Its kernel is built by `createKernelFromAssembly`; if the helper builds it otherwise, this ticket adds that path to it additively, or the stop rule applies."
2. **Blocking. AC3 never tests the lock clause that ruling 0 point 4 keeps** (192, 197, 278). A seed in the manifest never reaches the transitive closure, so removing that clause fails no test. Change 197 to: "One seed is a direct dependency, one a package reached only through the seeded lock's runtime closure, and one a module." Change AC3's fourth bullet to: "With the manifest clause, the lock clause or the module clause removed, its seed's test fails."
3. **Blocking. The hard stop has no means of staying small or unacknowledged.**
   - If `deps.registry` holds the coding tools, `shell`'s declared 120,000 ms (`shell.ts:25`, `coding.ts:328`) becomes the call's deadline (`kernel.ts:1625–1628`). That equals the 120 s tooling bound (draft 383).
   - `dispatch` passes its signal to the command (`dispatch.ts:231,252`; `coding.ts:356,405`), and `permitExec` merges it with the kill (`wiring.ts:230–234`). The cooperative stop then ends the program, and the stop is recorded `cooperative`.
   - Add to deliverable 3's hard stop: "The deadline is the envelope's `toolCallMs`, set small through `resolveExecutionEnvelope`'s `timeouts`, with no `deps.registry` (or the run's timer through `deps.timer`), and `stopGraceMs` is small. The tools plane passes the kernel's cooperative stop to no command, so only the permit's kill reaches it. The ADR records this beside D-T69-6."
   - Add to the stop rule (224): "or it cannot carry the envelope's timeouts, `stopGraceMs` or `timer`".
4. **Advisory. One decision (145).** Two decision paths are missing: `dispatch`'s own `decide` (`dispatch.ts:232`), and the test command's effects, which the kernel never decides. Replace 145's last two sentences with: "The harness answers `dispatch`'s `decide` and the gate's port with the kernel's decision for that call. The test command's own effects are decided once at the port by `createFakeDecisionPoint` with `standInDecisionDrafts`. The ADR names the stand-in, and that the real authority meets these runs at T94's composed run (ruling 0, point 5)."
5. **Advisory. The routing test (204–206).** `roundOneExit` holds one status per requirement (`exit.ts:35–41`), so `platform-held` on REQ-KRN-446 would contradict its macOS claim. Add: "The test keys the Linux half apart from REQ-KRN-446's own status, and the ADR marks for REC.2 that SD-183's record has one status per requirement."
6. **Advisory. The check's helpers (193).** `productFiles` is module-private (`rules.mjs:40`), and `scanSource` returns no export names (`imports.mjs:7–63`). Add: "The check re-states `productFiles`' filter or exports it additively, and parses exported declaration names itself."
7. **Advisory. Size is credible but the tools plane is low (388, about 110).** It must adapt `dispatch`'s effects seam to `EffectGate` (begin with context, dispatch with `prepare`'s precondition, settle by ordinal). It must also reconcile the identity minted at propose (`kernel.ts:1648`) with the gate's ordinal. Count it at about 200; the total, about 1,150, still fits the 1,400 read. Add `requestCommitter` to Load line 98, since `guards` needs it (`support.ts:831`).
8. **Advisory. Wording.**
   - 243: "the D-T51-5 close and T90's notes on D-T87a-6 and D-T89-5" (deliverable 7 also notes those rows).
   - 151: "No path the run writes or works in resolves into the checkout."
   - 150: "Teardown kills only the children the stand-in spawned, by their handles."
   - ledger-lines §5a "line of <date>": use the plan-extensions line's `%FT%TZ` stamp, as T89's note does.

**Lines ruling 0 changes:**
- Point 1: 130 drops "(or the ledger wrapper of `kernel-run.mjs:155`)"; 224 adds "never build around the binder".
- Point 2: 22, 48, 123–124, 169, 293 and 395 name and extend T90a's helper.
- Point 3: 140 cites the point; 225 stays as a guard.
- Point 4: 195 names "the conservative reading of 'over code'"; 401's lock-clause cut now needs a ruling that reverses point 4.
- Point 5: 145 and 300.
- Point 6: 238 drops the `tools` candidate; 302 adds "`tools` per D-T82-4".
- Point 7: ledger-lines §5b (43–49) is dropped.

**Validator.** I applied to 4c7c831: the contract, a stub 91a row and file, the 91b row, the plan-extensions line, the PHASE LOG line (1,739 B filled), `updatedAt` and T90's note.
- Tree mode: 0 violations, 44 warnings. These are the 41 accepted plus T90b's three, byte-identical to ledger-lines §6.
- Neither the stub nor T90's absence raised a warning; I kept `nextTicket` at T90.
- `--staged`: 0 violations, 0 warnings, 3 record dates, 436 protected lines judged.

**Checked clean:** the spec rows and their Appendix A rows; INJ-01k (line 5) and line 111; AC4's legs and AC5's Linux row; the chain row; AC layers; the universal AC and the style clause; the plan-extensions line; T90's note. The MOVES TO T90b list is held, and nothing is orphaned between T90, T90a and T90b. Only T82a:360 names "T90 (AC4)"; ruling 0 point 7 says it takes no note.

**Operator-only points:** none. For the coordinator: align T90a's helper with finding 1 at T90a's review.

**Writes:** only the `mktemp -d` scratch copy under the scratchpad, now deleted. Nothing else was written.