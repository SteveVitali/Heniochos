REVIEW REVISE

Every finding is advisory. Nothing blocks the worker, and no security check is stated wrongly at 99006e48. Settled points 1 to 5 are stated and carried out. The rest checks out: coverage and the refusals; the `currentRevision` mutant; `derive`; the readers; compile and the broker; the landed assertions; the census; the seams with T94n.3 and T94n.4; and host safety. AC5 can be built: `LOOPBACK`'s `net.fetch 127.0.0.1` supplies the address literal (`compile.ts:221`), so the tunnel to the loopback listener reaches the consult.

1. **Advisory, security (operator point A).** A route-mode ask also meets the coverage.
   - An `ask` route on the `exec` placement with no binding consults with the same single-`net.connect` effect (`broker.ts:542–554`, `run-broker.ts:443–450`, `client.ts:228`).
   - Its `run` answer then mints a grant that compile writes as a tunnel (`compile.ts:232–246`). For an `https` upstream, a later raw tunnel to that host gets around the route's HTTP rules. The route itself still asks, because ask outranks permit (`policy.ts:223–226`).
   - The draft does not state this. Add it as reading 8.
2. **Advisory, T94n.5 seam.** At 99006e48 an `mcp-stdio` placement has network `none` (ADR-321 decision 8).
   - Once T94n.5 routes MCP egress through the broker, a miss consults with the server's start as its origin (`run-broker.ts:501`) and meets this coverage.
   - The grant would then compile onto `exec` only, so the run's own commands would share it. That goes against decision 3's "never shared". The § 7 note covers only the reverse direction.
3. **Advisory.** "neither has an array" is wrong for `issued@2`: `grantAuthorizationRun` has an unbounded `extensions` array (`approval.ts:293`, :305). `maxBodyBytes` applies only to the kind body `grant-issued@2`, which has no array.
4. **Advisory.** Deliverable 4 and AC4 leave out `lookupUse`. Its `priorOf` gate (`continuation.ts:1194`) and approval-contract.md:345 ("receipt/issuance/use") cover it too.
5. **Advisory, reading 2.** Reopen applies revocations to the bound set only. So once a mint has happened, any later revocation makes the reopen refuse with `digest_mismatch` (`grants.ts:363–369`). This already happens for a matched mint, but decision 1 makes mints common. AC6's not-reloaded case must not revoke anything.
6. **Advisory.** `sdk`'s version should be anchored at T94n.4's close, not T94n.3's. T94n.4's stub moves `sdk`'s ranges (stub contract line 144).
7. **Advisory.** T115's note and its § 7 entry leave out reading 5 (`unsupported-revision`, no `issued` item). LV-04's durable-approval legs would meet it.
8. **Advisory.** Under decision 1, D-T94j-2 reading (17) stays a matched ask's: no `ask` rule stands beside the grant, so a retry after the push passes with no consult.
9. **Advisory, anchors.** `AUTHORITY_EVENT_SCHEMAS` is at `kinds.ts:34–88` and `AUTHORITY_KINDS` at :133–164.

**Size.** About 1,010 is credible. The two resumed cases are priced at 55 and 40 lines, but T94n.2b's landed egress resume case is about 165 (`engine-held-answer.test.ts:402–566`). Even at 165 each, the total is about 1,409, under 1,750. The checkpoint (305/519, stop past 899) is right, but it measures only the part layer. If the size passed 1,750, the smallest move is the named not-reloaded case, to T94n.7.

```
C: «Every string is bounded by the helpers revision 1 uses and neither has an array, so `maxBodyBytes` derives.» ⇒ «Every string is bounded by the helpers revision 1 uses. `grant-issued@2`, the kind body, has no array, so its `maxBodyBytes` derives; `issued@2`, a result form and not a kind body, keeps the v4 `Issued`'s `extensions` array (`grantAuthorizationRun`, `approval.ts:305`).»
C: «    - `consume`'s pre-use check answers `unsupported-revision`.» ⇒ «    - `consume`'s pre-use check answers `unsupported-revision`;\n    - `lookupUse` naming its issuance answers `unsupported-revision` (beside `priorOf`, `continuation.ts:1194`; approval-contract.md:345, "receipt/issuance/use").»
C: «  - `lookup`, `continue` (first and repeated) and `consume` answer `unsupported-revision`, with `required`» ⇒ «  - `lookup`, `lookupUse`, `continue` (first and repeated) and `consume` answer `unsupported-revision`, with `required`»
C: «Its version is as the gate sizes it: unchanged at T94n.3's if its API report does not move.» ⇒ «Its version is as the gate sizes it: unchanged at T94n.4's close if its API report does not move.»
C: «(`admit.ts:185–199`), so the resumed run asks again, as for a matched mint.» ⇒ «(`admit.ts:185–199`), so the resumed run asks again, as for a matched mint. A revocation recorded after any mint makes the reopen refuse `digest_mismatch` (`grants.ts:363–369`; already so for a matched mint), so AC6's not-reloaded case revokes nothing.»
C: «as not "exactly the approved request" (ruling 1 for this insert, point 3).» ⇒ «as not "exactly the approved request" (ruling 1 for this insert, point 3).\n  8. **A route-mode ask is covered too.** An `ask` route on the `exec` placement with no binding consults with the same one-`net.connect` effect (`broker.ts:542–554`); its `run` answer mints the same grant, which compile writes as a tunnel (`compile.ts:232–246`), so for an `https` upstream a later tunnel there passes by the route's HTTP rules. The route itself still asks (`policy.ts:223–226`).»
C: «(:34–86)» ⇒ «(:34–88)»
C: «(:132–163)» ⇒ «(:133–164)»
L: «2. a grant issued before a stop is not reloaded by the reopen, so the resumed run asks again;» ⇒ «2. a grant issued before a stop is not reloaded by the reopen, so the resumed run asks again, and a revocation recorded after any mint makes the reopen refuse `digest_mismatch`;»
L: «as not "exactly the approved request" (ruling 1 for T94n.4a, point 3).» ⇒ «as not "exactly the approved request" (ruling 1 for T94n.4a, point 3);\n8. a route-mode ask on the `exec` placement (an `ask` route with no binding) is covered too, and its grant compiles as a tunnel, so a later tunnel to an `https` upstream passes by the route's HTTP rules.»
L: «LV-04's egress approval legs read that path live.» ⇒ «The v4 `lookup`, `continue` and `consume` answer `unsupported-revision` for its issuance, so the mediator's history shows its answer with no `issued` item (T94n.4a's REC.2 row, reading 5). LV-04's egress approval legs read that path live.»
L: «The resume legs read T94n.4a's REC.2 row (readings 1 to 3).» ⇒ «The resume legs read T94n.4a's REC.2 row (readings 1 to 3), and a leg reading the issuance through the v4 calls or the history meets its reading 5.»
L: «Every other unmatched ask is still refused `mint_without_ask`. T94n.4a's close notes the reading met.» ⇒ «Every other unmatched ask is still refused `mint_without_ask`. Reading (17) stays a matched ask's: no `ask` rule stands beside a decision-1 grant, so a retry after the push passes the broker with no consult. T94n.4a's close notes the reading met.»
L: «Keep it off, or mark it for the coordinator.» ⇒ «Keep it off, or mark it for the coordinator. The reverse holds too: once an `mcp-stdio` placement's egress reaches the broker, its miss consults with the server's start as origin (`run-broker.ts:501`) and meets decision 1's coverage, and the grant compiles onto `exec` only, shared with the run's own commands against decision 3. Narrow the coverage to an `exec` origin, or mark it for the coordinator.»
N: «so every string is bounded, and neither body has an array: `maxBodyBytes` derives as for revision 1.» ⇒ «so every string is bounded. `grant-issued@2` has no array, so its `maxBodyBytes` derives as for revision 1; `issued@2`, a result form and not a kind body, keeps `grantAuthorizationRun`'s `extensions` array (`approval.ts:305`).»
N: «so its version stays T94n.3's [T94n.3: 0.15.0 expected].» ⇒ «so its version stays at T94n.4's close [T94n.3: 0.15.0 expected; T94n.4: as its gate sizes it].»
N: «the seven readings (ledger lines § 5.2)» ⇒ «the eight readings (ledger lines § 5.2)»
```

**Operator points**
- A: Should a route-mode `ask` be inside decision 1's coverage? As drafted it is, and it yields a raw tunnel that gets around the route's HTTP rules. Excluding it needs the request's mode on the decision record, a `contracts` change beyond addendum 24, or a compile rule.
- B: For T94n.5, may a decision-1 grant minted from an MCP placement's ask reach `exec`? Decision 3 says MCP grants are "never shared".

**Validator.** I ran it once, in the foreground, in tree mode, on a fresh `git archive 99006e48` copy. In the copy, each block was placed exactly once: T94n.4's stub row and contract, then T94n.4a's row, contract, Plan extensions line, CURRENT STATE, PHASE LOG line, T115 note and the three DEFERRALS notes. Fills were from the clock (2026-12-07T08:02:01Z), with a 7-character base, `<rounds>` 2 and chainTip `stevenvitali/heniochos-spec1-t94n-4`.
- Result: exit 0, no violations, 82 warnings.
- That is all 79 accepted lines plus the three expected ones: the stub's `reqindex` line for 095n_T94n.4, T94n.4a's `reqindex` line, and the `nextTicket` line against the unlanded T94n.3. There are no others.
- The PHASE LOG line, filled, is 1,544 bytes, under 2,048.
- "Thirty-second" is correct: T94n.3 is the thirtieth and the stub's T94n.4 the thirty-first.

**Writes.** Nothing outside `/private/tmp/claude-501/s/415467495153/scratchpad/T94n.4a-review-1/`, and that directory has been deleted.