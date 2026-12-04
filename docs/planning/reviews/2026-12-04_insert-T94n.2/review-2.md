REVIEW REVISE T94n.2 (round 4: contract 1881b533…, ledger-lines 3fcb483c…, notes f4118fbc…; every cite read at a0f2dfa6)

1. **BLOCKING** (hunt 3; a safety check stated in the wrong place). Draft :196, :208, :323, :370, :410 and ledger-lines :178 refuse F7's held approve of a step T94n's table cannot rebuild (`shell`) inside the binding, after the takeover. That refused answer still appends `ledger.run.resumed` and counts a resume with no progress (`effects/src/resume.ts:332–333`), so repeated approves park the run at the fifth (:653–682). This contradicts START ("F7's pre-check refuses it before commit") and hunt 3 ("before any write"). The pre-check can see the case, because the effect's recorded `intent.tool.id` decides `rebuild` (`composed-run.ts:1489–1523`; `run-tools.ts:879`). **Fix:** the pre-check refuses the approve before any takeover. The binding's refusal stays as the backstop for a test command whose arguments no longer match (`composed-run.ts:1503`). Replacements 1–5 and L:16.
2. **ADVISORY** (hunt 3, the REC.2 reading). At `suspended` `crashed` after an answered approve of a `shell` step:
   - only the takeover is committed;
   - `leave` releases the lease (`kernel.ts:2997–3003, :3027–3029`);
   - nothing is minted, since `propose` throws before any dispatch;
   - `closingWith` closes the broker and leaves its leases as on any suspended exit (`run-broker.ts:533–537`).

   The approve stays committed and the effect stays `pending_approval`, so every later resume crashes the same way until the guard parks the run. The parked cancel is the way out. The run fails closed, so marking this for REC.2 is sound, but the reading should say all this. Replacements 3, 6 and L:15.
3. **ADVISORY** (hunt 8). The pin at `engine-resume.test.ts:85–87` is a cancel made before the same case's resume (:88–96). Once the cancel is served, it closes the run and :88–96 fails, so those lines must leave the case. "Turns to this" does not say so. Replacement 7.
4. **ADVISORY** (hunts 2–3, the pre-check's mutants). The one skip mutant is killed by the stale-binding and resolved cases only.
   - **Terminal case:** without the check, the kernel still refuses `closed` before any takeover (`kernel.ts:2959–2967`), with nothing appended, so this case does not kill the mutant.
   - **Other-run case:** through the handler, another run's approval never reaches the pre-check. `approvals/answer` uses the mediator of the listed approval's own run (`kernel/src/approvals.ts:134–138`; `composed-engine.ts:590–608`).

   Replacements 8 and 9.
5. **ADVISORY** (hunt 9, cites).
   - **Wrong at both cadf25dc and a0f2dfa6:** the attest is `operations.ts:257–288`, not :240–264; `request` starts at :305, not :282; the compensation is :166–197, not :163–197. Replacements 10 and 11.
   - **Line drift:** `lateHandle` is :228–268 and `resumed` is :467–518. Replacements 12 and 13.
   - **Left as harmless:** `closed` is cited :1580–1586 but is :1580–1585, and the approvals binding is cited :590–607 but is :590–609.
6. **ADVISORY** (hunts 4 and 6). The egress case should state T94n's worker ruling 2 (ADR-335 decision 10): stage B's issue and push run after `finish` and before the kernel makes the guard (`kernel.ts:3020–3021`), so no lease or renewal exists there. It should also state that no resumed case forwards the test-only `modelPolicy` (D-T94n-1 reading 10). Replacement 14.

**Checked clean:**
- **F3:** the binding comes only from the decision record directly before the request on its effect, by approval id; `load` reads one more kind; exports are unchanged; `waits-kill` :198 turns "c" to "e"; the census is unchanged.
- **The settled points:** the write form, review 1's three blocking findings, T94n.2a's window and ruling 3's re-cites are all carried out. Every kill or stop point and its probe are outside the window.
- **The deny:** it goes through `run-waits.ts`' answer, with no recursion and no double settle, and the through-the-table mutant crashes.
- **The cancel:** it runs no `recover`, admission or mint. Its reason is captured after the takeover. An evicted run is not held, so its cancel reaches this path.
- **Compensation and attest:** checked clean.
- **The ordinal and egress cases:** checked clean.
- **The seam and the stop rule:** `TESTS` follows :227.
- **The size:** about 1,000 old and 1,700 at 1.7 times, checkpoint about 695/1,182, stop past about 1,216. Finding 1 adds at most about 5 lines.
- **The records:**
  - the chain row goes after :212, and the Plan extensions line after :3217;
  - CURRENT STATE moves `nextTicket` from T95 to T94n.2, plus `updatedAt`;
  - the PHASE LOG line is 2,038 bytes with placeholders and 2,035 filled, and the replacements do not touch it;
  - every line cited in notes 4.1–4.7 holds, and each note is needed;
  - the DEFERRALS notes repeat no earlier note;
  - every cited ruling's SHA256 matches.

**Validator:** I ran it once, in tree mode, on a fresh `git archive a0f2dfa6`. The copy held the contract, the chain row, the Plan extensions line, the CURRENT STATE edit, the PHASE LOG line, the 7 amendment notes and the 5 DEFERRALS notes, each placed once (stamp 2026-12-04T06:38:56Z, rounds 2). Result: exit 0, 0 violations and 76 warnings. Those are all 75 accepted lines plus the one new `reqindex` line for 095n_T94n.2 (ledger-lines §6). There is no `nextTicket` line and nothing else.

```
1 «is refused `recovery_unsupported` before the mediator commits it, so nothing of the answer is recorded. The binding returns its pending count, so the run exits `awaiting_decision` again with its lease released.» ⇒ «is refused `recovery_unsupported` by the pre-check, from the effect's recorded tool (`composed-run.ts:1489–1523`; `run-tools.ts:879`), before any takeover, so nothing is appended and no resume is counted toward the park (`effects/src/resume.ts:332–333, :653–682`). One the pre-check passes that `rebuild` still refuses (a test command whose recorded arguments no longer match the run's own, `composed-run.ts:1503`) is refused in the binding before the mediator commits it, so nothing of the answer is recorded; the binding returns its pending count, so the run exits `awaiting_decision` again with its lease released.»
2 «is refused `recovery_unsupported` after the takeover with no `authority.approval.resolved` appended, and the run exits `awaiting_decision` again.» ⇒ «is refused `recovery_unsupported` by the pre-check, with no `ledger.run.resumed` appended and the head unchanged. A mutant that leaves the check to the binding takes the run over, and fails.»
3 «and F7's held approve for such a step refused after the takeover;» ⇒ «the approve left committed and the effect `pending_approval`, so each later resume ends the same way until the crash-loop guard parks the run (`effects/src/resume.ts:653–682`) and the parked cancel closes it; and F7's held approve for such a step refused by the pre-check before any takeover;»
4 «An approve of that ask is refused `recovery_unsupported` after the takeover with nothing of the answer recorded.» ⇒ «An approve of that ask is refused `recovery_unsupported` by the pre-check, with no takeover and the head unchanged, and its mutant that leaves the check to the binding fails.»
5 «and refused before commit for F7's held answer;» ⇒ «and refused by the pre-check before any takeover for F7's held answer;»
6 «The ADR marks this reading for REC.2.» ⇒ «The approve stays committed and the effect `pending_approval`, so each later resume ends the same way until the crash-loop guard parks the run (`effects/src/resume.ts:653–682`); the parked cancel (deliverable 5) closes it. The ADR marks this reading for REC.2.»
7 «`engine-resume.test.ts:85–87`'s `run_not_driven` pin turns to this.» ⇒ «`engine-resume.test.ts:85–87`'s `run_not_driven` pin leaves that case (before: it cancels, expects `run_not_driven`, then resumes; after: it resumes as before, :88–96, since a served cancel would close the run first), and this case replaces the pin.»
8 «A mutant that skips the pre-check takes the run over, and fails.» ⇒ «Each case asserts the pre-check's own refusal, and each check has its own mutant, dropping it alone, that fails its case: the terminal case asserts the pre-check's code, since without the check the kernel still refuses that run `closed` before any takeover (`kernel.ts:2959–2967`); another run's approval is put to the binding's mediator directly, since `approvals/answer` takes the mediator of the listed approval's own run (`kernel/src/approvals.ts:134–138`); the egress case kills the origin check's mutant, and the resolved case the unresolved check's.»
9 «and the pre-check mutant fails.» ⇒ «and each check's own mutant fails.»
10 «(:163–197), the cancel's captured reason (:205–210), the attest (:240–264) and `request` (:282–)» ⇒ «(:166–197), the cancel's captured reason (:205–210), the attest (:257–288) and `request` (:305–)»
11 «(`operations.ts:163–197`)» ⇒ «(`operations.ts:166–197`)»
12 «`lateHandle` (:228–265), `keep` (:444–461), `resumed` (:467–521)» ⇒ «`lateHandle` (:228–268), `keep` (:444–461), `resumed` (:467–518)»
13 «(`composed-engine.ts:467–521`)» ⇒ «(`composed-engine.ts:467–518`)»
14 «A recorded host stop would close that turn `suspended`, so this case is the crash variant.» ⇒ «A recorded host stop would close that turn `suspended`, so this case is the crash variant. The binding's stage-B issue and push run after `finish` and before the kernel makes the run's guard (`kernel.ts:3020–3021`), so no model-placement lease or renewal exists there (ADR-335 decision 10), and the case asserts none. Like every resumed case here, it forwards no test-only `modelPolicy` (D-T94n-1 reading (10), T94n.9's).»
L:15 «(`suspended` `crashed` after an answer committed before the stop, refused before commit for F7's held answer)» ⇒ «(`suspended` `crashed` after an answer committed before the stop, on each later resume until the crash-loop guard parks the run and the parked cancel closes it; refused by the pre-check before any takeover for F7's held answer)»
L:16 «a held approve for a step the table does not hold refused before it commits,» ⇒ «a held approve for a step the table does not hold refused by the pre-check before any takeover,»
```
I applied all 16 in order in memory: each old string occurs exactly once, and reversing them gives the round-4 drafts byte for byte.

**Operator points:** none. **For the coordinator:** under T94n's table, F7 can approve only materialise, the test command, `write` and `edit` after a takeover. At C0 a parked `shell` ask can be denied or cancelled but not approved. The REC.2 row already holds this.

**Writes:** only `/private/tmp/claude-501/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/scratchpad/T94n.2-review-2/` (the archive copy, the `mktemp` shim and the report), created for the one validator run and deleted afterwards. Nothing else was written.