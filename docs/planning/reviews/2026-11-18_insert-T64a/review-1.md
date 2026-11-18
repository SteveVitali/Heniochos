REVIEW REVISE

Holds: T64's kept half stands alone and is CI-green. Every item on the ruling's MOVES list (ruling:14–18) is in T64a with its ids. Each moved AC is cited as `T64 ACn (moved)`, and the 10/11 id split, hashes, filename, chain row, AC tags and universal AC are right. Each of the drafter's three departures holds:
- The `GRANTS_BOUND_LIMITS` orphan is real: T56a:104 hands the check to T64, ADR-204:29 says admission does not check the bounds, and no deferral row carries it.
- The testkit probe fake is needed: testkit has no probe, and HOST-03a's seam names one (leg-amendments-r1.csv:31).
- D-T57-5 in T65 is sound: T65's deliverable 5 and AC7 (066_T65:37, :56) contract the same wait, and REQ-KRN-122 and REQ-POS-118 are T65's (manifest:1298, :2023). The kernel cannot import authority or ledger to build stage A.

Option B under the live-first invariant is also sound.

1. **BLOCKING. AC5, AC7 and table rows :78, :83, :84 claim kernel halves the kernel cannot build.**
   - `ExecRequest` has no profile (contracts sources/compute.ts:85–96), and `RunEnv.exec` is one injected handle (harness/seams.ts:42–51).
   - The variant is `MacosBackendConfig`, set when the composition builds the backend (sandbox/src/macos/backend.ts:44–49, :109). The plan check's own kernel half is only "the run mode recorded" (plan check:28).
   - **AC5:** "a profile carrying … drops a denial" → "the kernel holds and builds no sandbox profile: `heniochos/exec-request@1` carries none, the admission seam's compiled profiles pass to the composition untouched, and a static check fails if kernel code reads or writes a profile's write, deny, network or environment fields".
   - **AC7:** "Its shell placement gets the `read-only-workspace` variant." → "The run's mode is recorded and handed to the composition's sandbox binding, which picks `MacosBackendConfig.variant` from it (D-T61-4); the variant's effect is T61's `ac2.read-only-workspace-variant`, its composed pick D-T64a-1's."
   - **Row :78:** "no kernel path sets or widens a profile or an environment" → "the kernel builds no profile, and no `ExecRequest.environment.allowlist` it builds copies the host environment" (compute.ts:55–56). Reword rows :83 and :84 to match AC5 and AC7.
2. **ADVISORY. The run's mode has nowhere to live in `contracts`.** RunSpec (harness.ts:25–34), RunSettings (compose.ts:168–175) and RunHeader (run.ts:280–295) have no mode member, and T64 is editing RunHeader now (plan check:5). Add to deliverable 4: "The mode's input and record need a contracts member; take the additive form on top of T64's `effectiveEnvelope` change and record it in the A-11 ADR."
3. **BLOCKING (records). The in-place index edit in ledger-lines §7 is lost at the next regeneration.**
   - `gen.sh` rebuilds the manifest, and `apply-extensions.mjs:3–5` applies only `chainRows` and `planExtensions`. The index is generated (manifest:471), and AGENTS.md rule 6 forbids hand edits.
   - Recommended: add `indexOwners: [{id, from: "T64", to: "T64a"}]`, refusing unless the seed owner is T64, then regenerate.
   - Otherwise, replace that sentence in §2 with: "The index keeps the ten ids at T64; T64a stamps them, and the ten reqindex warnings fall on T64a's file."
4. **ADVISORY. D-T57-5's placement departs from ruling:18, so the coordinator records the change.**
   - In ledger-lines:72, replace "and the run-time insert T64a (…) placed this row. Its kernel half moves to T65" with "and the coordinator's ruling of 2026-11-18 on the T64a insert places this row's kernel half with T65".
   - Append to AC3: "An `ask` dispatches nothing: no command reaches the exec stand-in, and the call's outcome is typed not-executed until T65's wait."
5. **ADVISORY. D-T64a-1 (AC8:142–149).**
   - Use kind V, since it owes a verification, not a binding.
   - Add to its why: "REQ-POS-209 and REQ-POS-1306 are fixture-verified at their own layer (spec:3039, :3078), so neither is met before this run."
   - In AC8, change "no row is reported met" to "neither REQ-POS-209 nor REQ-POS-1306, nor any composed cell, is reported met". The cells marked D-T46-7 close with that row.
6. **ADVISORY. The Goal at :22 is ambiguous.** "(deliverable 3, AC8)" reads as T94's own items, which are its sidecar and ADRs (095_T94:36, :57). Change it to "(this ticket's deliverable 3 and AC8; D-T64a-1)".
7. **ADVISORY. Pin where the bounds check goes.** `admit` already bounds `presets` (admit.ts:180) and refuses standing imports (ADR-209), so the gap is `policyDigests` and `admissionOutcomes`. Placing the check in `admit` contradicts the out-of-scope line at :114. In deliverable 7 (:92), replace "in `admit` or at the kernel's seam" with "at the kernel's header seam, before the header group commits".
8. **ADVISORY. Name the probe fake's type.** `contracts/compute` has no seam that carries a probe; the probe lives on `EnforcementBackend.probe` (authority enforce.ts:49–51), and `admit` already probes. Add to deliverable 1: "The fake is structurally an `EnforcementBackend`, so T102 can bind it in the sandbox slot; the probe-none refusal and D-T49-4's seam are one admission step, never a second probe."
9. **ADVISORY. Tool-time charging moves paths.** T64 charges tool time and sandbox ms (plan check:10, :20) on the `ToolDispatch` path (kernel.ts:76–77, :334–341), and T64a replaces that path. Add to deliverable 2: "T64's tool-time and sandbox-ms charges move with the dispatch path unchanged."
10. **ADVISORY. The new kernel seams need an ADR.** T90's binder and T94 consume them (probe, header/admission, materialise hook, context provider, fence sink, mode). In Notes (:201), add: "**ADR owned:** the kernel's authority and sandbox seams (consumers T90, T94)."
11. **ADVISORY. Records.**
    - **T64's note (ledger-lines:41):** change "carry dated notes" to "carry, from T64's close, dated notes"; T64's worker writes them (ruling:20). Commit the insert at T64's boundary, on T64's tip. T64's worker is still appending to DEFERRALS.md, and ruling rule 3 brings the amendment note with the insert.
    - **The Plan extensions line (ledger-lines:19):** also name A-08's note and REQ-POS-209's OQ-03 extra AC, which the manifest places in T64 (:2829, :2945).
    - **Load (:29–30, :54):** the work files are gitignored, so they are not in the build worktree. Add "(in the main checkout, /Users/stevenvitali/Heniochos)".
12. **No other findings.** T64's amendment note and the other five DEFERRALS notes are accurate. The budget of about 1,000 against 1,200 fits one run. Every kernel half is buildable on kernel's own graph edges once item 1 is reworded.