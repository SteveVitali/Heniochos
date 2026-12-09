REVIEW REVISE

1 blocking, 6 advisory. The validator passed: exit 0, no violations and 109 warnings, which are the 107 accepted lines plus one `reqindex` line each for 095o_T94o and 095o_T94o.1, with no `ledger` line.

**Findings**
1. **Blocking: a security and liveness check stated wrongly** (C:147, and decision 5 at C:294; N § 2 item 8). The contract says "A release before the abort would send the request", but that is false when both calls are synchronous. `go` is a promise (`client.ts:195`), so the gated fetch resumes from `await go` only in a later microtask, and then it reads `signal.aborted` (:239–241). `release(); abort();` therefore still throws before any credential or transport. What sends the request is a release with no abort. The no-transport assertion cannot tell the two synchronous orders apart, so an order mutant would survive, and ADR-365 would record a false claim. The fix itself, and every ledger line ("aborts … then releases"), is correct.
2. **Advisory: a wrong file:line** (C:90, C:135). In `tooling/test/sdk-composed-containment.test.mjs`, `dist` is defined at :76, not :47; :47 is a named import (`exchange`).
3. **Advisory: public-text precision** (D:80).
   - T93a's spec-program ids are at README:13, :31, :35–92, :96–123, :138, :146 and :192, and the landed claim at :236 says "U2's".
   - Among them are `U2:152`, `U2:154`, `K2 §4.4` and `E2`.
   - "README:69–124" with the short list would let an exemption scoped to it match T93a's byte-unchanged text.
4. **Advisory: the notice id** (C:115). The id is recorded as `AssemblyRecord.notices[].provider`, which takes a component instance id (`context/src/assemble.ts:607–610`). Its schema pattern is at `contracts/schemas/assembly-record.1.json:381–384`. The contract should say so.
5. **Advisory: AC5b's bound** (C:152). Say that it is under the test's own timeout, cleared on the good path, and the case's own, not a client deadline.
6. **Advisory: records.** 51 of the 53 D-T94* rows at 2e20d254 carry an "opened" note; only D-T94-2 and D-T94b-1 are bare `OPEN`. D-T94o-1 and D-T94o.1-1 should carry one too.
7. **Advisory: the provisional accounting** (N § 9).
   - Every row D-T94-1 names is in the table, and each state and owner matches DEFERRALS at 2e20d254.
   - The items the dated notes route to T94o by name rather than by row id are not listed. Add a line for them.

**Verified, with no finding**
- The listing form binds the bytes, and the seeding changes no landed eval assertion.
- The canonical-digest mutant and the egress chain to `unenforceable_bound` at `preset:<id>` hold.
- The hang's mechanics hold.
- **Versions:** `model` stays 0.8.0, `evals` 0.3.0, and `sdk` moves 0.17.2 → 0.17.3. `pnpm semver` sizes the API reports only, and `WIRE_VERSION` is tied to the package version. T94o.1 moves no version.
- `ABSENT`'s new comment is true on both backends, and the census grows from 42 to 44 entries.
- The date rule holds on every note, with one heading and one fence per row.
- D-T49-4 agrees with the coordinator's note. The insert ordinals are 46th and 47th.
- T94n.8's contract names T94o at :207, :211 and :246.
- **PHASE LOG line sizes:** T94o's line is 1,979 bytes as written and 2,003 filled (45 under 2 KiB). T94o.1's is 1,763 and 1,784.
- I found no pre-revision state left.
- **Size:** T94o is about 1,332 (checkpoint 652, stop past about 857), and T94o.1 is about 1,606 (checkpoint 523, stop past about 570). Both are credible.

```
C: «(ADR-345's harness: its host-safety header :14–20; `dist` :47 and its imports :77–79;» ⇒ «(ADR-345's harness: its host-safety header :14–20; `dist` :76 and its imports :77–79;»
C: «(`dist`, :47, :77–79)» ⇒ «(`dist`, :76, :77–79)»
C: «   - **The order is the fix.** A release before the abort would send the request; the case's no-transport assertion holds that.» ⇒ «   - **The abort is the fix.** The gated fetch resumes from `await go` only in a later microtask and then reads the signal (:239–241), so both calls are made synchronously, abort first and then release, with no `await` between. A release with no abort would resolve the credential and send the request; the case's no-transport assertion holds that. A release made synchronously just before the abort would also send nothing, so no case tells those two orders apart, and none is asked to.»
C: «  5. **A refused body aborts before it releases.** The gate's own abort check (`client.ts:240–241`) is the only path that releases without sending, so the fix reuses it and adds no code.» ⇒ «  5. **A refused body aborts, then releases.** The gate's own abort check (`client.ts:240–241`) is the only path that releases without sending, so the fix reuses it and adds no refusal code. The abort is what stops the request; both calls are synchronous, with no `await` between them.»
C: «under one fixed id, joins» ⇒ «under one fixed id, recorded as the assembly record's notice `provider` (a component instance id by the record's form, `context/src/assemble.ts:607–610`, within the id pattern of `contracts/schemas/assembly-record.1.json:381–384`), joins»
C: «a timer the case races, so the hang fails by name and not by vitest's timeout.» ⇒ «a timer the case races, set under the test's own timeout and cleared on the good path, so the hang fails by name and not by vitest's timeout; the bound is the case's own, not a client deadline.»
L: «| engineered: ADR-365; fixture-verified: <the new `sdk` test files> | OPEN |» ⇒ «| engineered: ADR-365; fixture-verified: <the new `sdk` test files> | OPEN — <close date> T94o: opened. |»
D: «the `AD-U2-0n` record ids; README:69–124)» ⇒ «the `AD-U2-0n` record ids, with the `U2:`, `K2 §` and `E2` source references beside them; README:13–192, and "U2's" in the landed claim at README:236)»
M: «engineered: ADR-366 | OPEN |» ⇒ «engineered: ADR-366 | OPEN — <close date> T94o.1: opened. |»
N: «A release before the abort would send the request.» ⇒ «A release with no abort would send the request; a release made synchronously just before the abort would not, since the gated fetch resumes only in a later microtask, so the abort, not the order, is the fix.»
N: «**REQ-DX-110's parts by insert** (the PR's list» ⇒ «**Items the dated notes route by name, not row id** (the table names each with its row): strong verification (T94j.1's ruling 2 → T94o; landed T94n.8, ADR-359; its mapping T94o); `binding.trust` (T94k.1's ruling 5 → T94o; D-T80-5); the budget notice (T94k.2 → T94o; D-T67-3); the disclosure gate with the plaintext export (T94l.1 → T94o, read T94n.9; landed T94n.9, ADR-363); the held-orchestrator case (T94m → T94o, read T94n.9; landed T94n.9a, ADR-364); the rebind (T94l.1 → T94n.1, ADR-336).\n\n**REQ-DX-110's parts by insert** (the PR's list»
```

**Operator points**
1. T101's contract lists REQ-DX-110 among LV-01's requirements (`105_T101__…md:28`) but names no whole-leg row. So the condition in T94o.1's § 4.2 is not met, and its T101 note should be placed.
2. Finding 1 is marked blocking because it states what a security assertion proves. If you read it as wording only, it can be taken as advisory, but its replacements should still be applied.
3. **Validator run** (placed at 2026-12-09T08:13:07Z):
   - **Placed for T94o:** its row, contract and Plan extensions line, its PHASE LOG line and CURRENT STATE edit, six DEFERRALS notes, and its T95 and T100 notes.
   - **Placed for T94o.1:** its row, contract and Plan extensions line, six DEFERRALS notes, and its T95 and T101 notes. The START did not name T94o.1's Plan extensions line; I placed it because the START did not exclude it.
   - Each block was placed exactly once.

**Writes:** I wrote nothing outside my directory, `/private/tmp/claude-501/s/868447919166/scratchpad/T94o-review-2/`. It held the DEFERRALS, MANIFEST and LEDGER copies, the archive copy, the `mktemp` shim, TMPDIR, the placement script and the report. I deleted the whole directory afterwards.