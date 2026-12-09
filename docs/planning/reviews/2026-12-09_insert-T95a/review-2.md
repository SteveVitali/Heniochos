REVIEW REVISE

Every input matched the START's SHA256. The START hash was d4dcc480…e4e5.

**Findings**

1. **BLOCKING, all three contracts: the measured-count rule is missing.** No contract says that a measured line count is never multiplied by the factor; grep finds no "multipl" in any of them. The rule comes from ruling 2 for T95, point 1 ("Measured lines are never multiplied"), and from the chain notes' T95 lesson. Replacements A1, B1 and C1 add it to each stop-past bullet.
2. **BLOCKING (host safety), all three contracts: no `HOME` rule.** None of them says that `HOME` stays outside the worktree. That is T95's lesson in the chain notes: mutant runs leave vitest's `Library/` under a worktree `HOME`. T95a's deliverable 3 (draft :75), T95b's deliverable 5 (:76) and T95c's deliverable 5 (:81) omit it. Replacements A2, B2 and C2.
3. **BLOCKING (security check), T95c deliverable 2 and AC2: the network denial.** There are two problems.
   - **The first run cannot be built as written.** The denial "blocks and records each attempt" for `child_process`. The start forks `sdk`'s sidecar (`sdk/src/defaults/sidecar.ts:87–91`). A blocked fork makes custody refuse (`roles.ts:313–337`), so the first run is refused `custody_unavailable` and can never "complete with no attempt recorded".
   - **Named imports bypass the patch.** `sidecar.ts:14` uses `import { fork } from "node:child_process"`. An ESM named import of a builtin does not see a patch to the CommonJS object unless `module.syncBuiltinESMExports()` is called. The same holds for `net`, `http` and the rest.
   - **The self-check can pass vacuously.** A self-check made through a default import or `fetch` passes even while named imports bypass the denial.
   - Replacements C4, C5 and C6.
4. **ADVISORY, T95c deliverable 1: where the preflight goes.** "after its configuration and binding checks and before construction (`:225–270`)" admits a place after `hostAuthority`. `hostAuthority` (:243) calls `deployment.defaultLayout` (:159), which refuses win32 `target_unsupported` (ADR-367 decision 3) before the preflight's `os_unsupported`. It also reads the policy files first. Replacements C7 and C8.
5. **ADVISORY, T95b deliverable 2: "stale" is undefined.** U2:202 only names the flag. Defining it from the workspace would break "never reads the workspace", and the host binding's `workspaceFile` and `freshWorkspace` (`sdk/src/defaults/host.ts:97–100`) read it with no `node:` import, so the import scan alone would not catch that. Replacement B4.
6. **ADVISORY, all three contracts: the scan does not recurse.** `test/scan.test.ts:58–61` reads `src` with a plain `readdirSync`, so a module in a subdirectory escapes both the pins and the rules. Replacements A3, B3 and C3.
7. **ADVISORY, T95a's ledger lines: the short form of `<base>`.** 75 of 76 `inserted` lines use a 7-character base, and T95b's and T95c's ledger lines already ask for that form. The coordinator may skip this one. Replacement AL1.

**Checked and holding**
- **Review 1's replacements** hold, including C:1, C:2, A:2 and the second measure point. No pre-landing state remains, and the anchors are correct at 71e86025.
- **The moved items:** D2–D6, AC2–AC6, the AC8 legs, the AC9 parts and the seven REQ ids each sit in exactly one part. The onboarding is complete in T95b: its cases, its price of 125 and its checkpoint.
- **T95's surface** is as landed. Every addition stays inside `reference-agent`.
- **The sidecar:** 3(a) holds at 71e86025. A missing entry ends in MODULE_NOT_FOUND, then `exit` or `disconnect`, then `UNAVAILABLE`, then `refuseStart`, all before the store starts.
- **The sizes:**

  | part | earlier prices | at 2.2 times | stop past |
  |---|---|---|---|
  | T95a | 815 | 1,793 | 1,074, then 1,568 |
  | T95b | 795 | 1,749 | 962 (the named move gives 1,298 and 1,452) |
  | T95c | 455 | 1,001 | 862 |

  All three are under about 2,012.
- **The PHASE LOG lines, filled:** T95a 1,587 bytes, T95b 1,782 and T95c 1,522, each under 2,048. They match notes.md § 9.
- **The amendment notes:**
  - T95 takes one note, at T95a's insert, naming all three parts. That follows ruling 1, point 5, and T94's split precedent.
  - T96 takes a note at each insert, and T99 one at T95c's.
- **The rows:** no opened row duplicates any existing one. D-T95-1's flip follows the Records rule.
- **The validator:** run once on a 71e86025 archive with the three rows, the three contracts and T95a's insert lines, each placed exactly once (date 2026-12-09T17:39:49Z, rounds 2). It gave 0 violations and 116 warnings, all `reqindex`. That is the 109 accepted lines plus the 7 expected (096a: 301 and 302; 096b: 311, 312 and 332; 096c: 309 and 328). There were no other lines and no `ledger` line.

**Replacements** (each old string checked as occurring once, applied in this order)
```
A: «Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown.» ⇒ «Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown. The count is the measured changed lines, compared with these figures as measured: a measured line count is never multiplied by the factor (2.2 or any other), which prices only lines not yet written (the coordinator's ruling 2 for T95, point 1, `2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`; chain notes, T95).»
A: «a per-test temporary root, `kek-file` custody, fake credentials only;» ⇒ «a per-test temporary root, with `HOME` for every test and mutant run a scratch root outside the worktree, never inside it (chain notes, T95: a mutant run with `HOME` inside the worktree leaves vitest's `Library/` there), `kek-file` custody, fake credentials only;»
A: «extended by exactly this ticket's modules and its rules unchanged» ⇒ «extended by exactly this ticket's modules, each directly in `src/` since the scan lists `src` without recursion (`test/scan.test.ts:58–61`), and its rules unchanged»
AL: «`<base>` is the commit the insert is made on, T95's close, `71e86025`, and» ⇒ «`<base>` is the commit the insert is made on, T95's close, in the 7-character form the earlier `inserted` lines take, `71e8602`, and»
B: «Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown.» ⇒ «Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown. The count is the measured changed lines, compared with these figures as measured: a measured line count is never multiplied by the factor (2.2 or any other), which prices only lines not yet written (the coordinator's ruling 2 for T95, point 1, `2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`; chain notes, T95).»
B: «a per-test temporary root, `kek-file` custody and fake credentials;» ⇒ «a per-test temporary root, with `HOME` for every test and mutant run a scratch root outside the worktree, never inside it (chain notes, T95: a mutant run with `HOME` inside the worktree leaves vitest's `Library/` there), `kek-file` custody and fake credentials;»
B: «extended by exactly this ticket's modules and its rules unchanged» ⇒ «extended by exactly this ticket's modules, each directly in `src/` since the scan lists `src` without recursion (`test/scan.test.ts:58–61`), and its rules unchanged»
B: «and the stale and unknown flags (an effect whose outcome is unknown is flagged, never counted as applied).» ⇒ «and the stale and unknown flags (stale: the view's cursor is behind the run's last committed event, read from `runs/events`, never from the workspace; unknown: an effect whose outcome is unknown is flagged, never counted as applied). The view's module takes the Session client only, never `ReferenceBindings.host`, whose `workspaceFile` and `freshWorkspace` read the workspace (`sdk/src/defaults/host.ts:97–100`).»
C: «Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown.» ⇒ «Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown. The count is the measured changed lines, compared with these figures as measured: a measured line count is never multiplied by the factor (2.2 or any other), which prices only lines not yet written (the coordinator's ruling 2 for T95, point 1, `2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`; chain notes, T95).»
C: «a per-test temporary box; fake credentials only;» ⇒ «a per-test temporary box outside the worktree, with every `HOME` (the test's, each child's and a mutant run's) inside that box or another scratch root, never inside the worktree (chain notes, T95: a mutant run with `HOME` inside the worktree leaves vitest's `Library/` there); fake credentials only;»
C: «extended by exactly this ticket's modules and its rules unchanged» ⇒ «extended by exactly this ticket's modules, each directly in `src/` since the scan lists `src` without recursion (`test/scan.test.ts:58–61`), and its rules unchanged»
C: «The denial patches `http`, `https`, `net`, `tls`, `dns`, `fetch` and `child_process`, and blocks and records each attempt;» ⇒ «The denial patches `http`, `https`, `net`, `tls`, `dns` and `fetch`, blocking and recording each attempt, and `child_process`, recording each process started and passing only a helper the target manifest names (the composition's start forks `sdk`'s sidecar, `sdk/src/defaults/sidecar.ts:87–91`, so blocking it would refuse the first run `custody_unavailable`); having patched them, it calls `module.syncBuiltinESMExports()`, since `sdk` imports builtins by name (`import { fork } from "node:child_process"`, `sidecar.ts:14`) and a named import does not see a patched builtin without it;»
C: «It proves itself first: one deliberate attempt in that process is blocked and recorded, or the test fails, so a denial that never loaded cannot pass.» ⇒ «It proves itself first: one deliberate attempt in that process, made through a named import (`import { connect } from "node:net"`), is blocked and recorded, or the test fails, so a denial that never loaded, or that a named import bypasses, cannot pass.»
C: «The mutants each fail: a first-run fetch added, the denial not loaded, and a start that substitutes the missing sidecar.» ⇒ «The mutants each fail: a first-run fetch added, the denial not loaded, the denial without `syncBuiltinESMExports()`, and a start that substitutes the missing sidecar.»
C: «The preflight joins `createReferenceEngine` after its configuration and binding checks and before construction (`:225–270`), so a refusal constructs nothing,» ⇒ «The preflight joins `createReferenceEngine` directly after its configuration and binding checks (`:225–234`), before `compileAll` (`:239`), `hostAuthority` (`:243`) and construction (`:254–270`), so a refusal compiles, reads and constructs nothing, and a Windows host answers the preflight's `os_unsupported`, never the layout's `target_unsupported`, which `hostAuthority` would give first (`deployment.defaultLayout`, `:159`; ADR-367 decision 3),»
C: «where the preflight joins after the checks and before construction;» ⇒ «where the preflight joins directly after the configuration and binding checks, before the definitions are compiled and the policy files read;»
```

**Operator points:** none.

**Writes:**
- Everything I made in `/private/tmp/claude-501/s/868447919166/scratchpad/T95-split-review-2/` is deleted, and the directory is gone.
- One slip outside it: while testing the `mktemp` shim, a bare `mktemp` created one empty file and one empty directory in the system temp directory (`/var/folders/…/T/tmp.Fe9DN6go6S` and `tmp.znGvqqtCm4`). I removed both at once and confirmed they are gone.
- No other writes. No git command other than `show`, `ls-tree`, `grep` and the one `archive`, and no network.