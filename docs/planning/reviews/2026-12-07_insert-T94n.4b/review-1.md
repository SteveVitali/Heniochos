REVIEW REVISE: 1 blocking finding (host safety) and 9 advisory, with 22 replacements. All inputs matched their hashes. Every replacement below was checked to occur exactly once, applied in order.
The settled points are carried as ruled: (a2) verbatim, design point 2, ruling 4's fixes, the scope (the five dropped readings included), and ruling 1 for T94n.4b on `egress`, revision 2, `modelRoute()`, the versions, the size and the checkpoint.
Sound, checked at 703807b0:
- The judgment entry runs floor, then forbids, then the match (`decide.ts:195–232`), so it bypasses neither the floor nor a forbid. Never asking is stricter, and it relaxes nothing landed.
- `verify` and `consume` give single use; the table removes a decision before any wait; a pre-stop authorization fails on a fresh point and fence; the `egress` second user meets `census.mjs:128–131`.
- The lockfile stays unchanged. The census stays passing: no oracle reads decisions (`census.ts:101–123`). The checkpoint figure holds (1,750×327/845 ≈ 677).
- The landed assertions in `sdk/test` were each read by kind, producer, origin and filter. Only the three named ones change, and `flow.checked()` is unchanged because the scripted worlds make no model-route consult.

**Findings**
1. **BLOCKING, host safety (AC4, C:209).** The sidecar child is forked with `execArgv: []` (`sdk/test/sidecar.test.ts:94`), so `./loopback.js` does not guard it. The resumed route is the real preset. If AC4 posts the body that was in flight at the stop, the resumed run re-decides that same body and the table keeps the decision unconsulted (scripted transport). The post would then be permitted and dial `api.anthropic.com`. Fix: require a completed body and a ledger check before the post.
2. **Advisory (C:166, C:236).** "If the gate sizes `sdk`, the worker stops" is stricter than ruling 1 point 5 ("as the gate sizes it from 0.15.0"). The namespace re-exports (`sdk/api/index.api.json:799`, :999) did not size `sdk` at T94n.4.
3. **Advisory (C:42, :290, :339; L:141).** The text still reads points 1 to 4 as open for the coordinator, though ruling 1 for T94n.4b (a691a3a5…34fd) settled them.
4. **Advisory, readers.** `run-egress.ts:263–267` is T94n.4's egress-ask pass-by; a decision with no effect scope is skipped at :251–255 (C:68, :117, :349; N §5). ADR-346:70 names `testkit`'s stand-in schema, which the list misses (unaffected, revision 1 stays). `inspect` reads through the effects fold.
5. **Advisory (C:158).**
   - The draft drops T94n.4's :145–146, which its own amendment note sends here: the containment test's stale writers and the crash pickers.
   - The materialize cite should be :50 (with :53), not :15, which is the helper.
6. **Advisory (C:109, :135).**
   - `check`'s route also sets `recipient`, and its secret comes from the effect's requirement (:513, :526).
   - State that the subject `checkSecretUse` builds `exact` from carries the consult's binding and digest (ruling 4).
7. **Advisory, records.** The D-T94l.1-1 note repeats word for word the 2026-12-07 coordinator note's sentence "The model route's request fact is…".
8. **Advisory (L:56).** The T94n.4 note maps deliverable 6 (:133–147) whole, but :139–141 (the fixture deciders) stayed with T94n.4. Deliverable 7's moves are :150–151; :153 is deliverable 8.
9. **Advisory, anchor.** The credential consult is `client.ts:234–286`, not :234–288 (C:62; N §2).
10. **Advisory (C:101).** `evaluate`'s no-approver deny (`decide.ts:387`) carries no code, so "and its code" invites an invented code.
```
C: «A pre-stop request's exact body that no resumed decision binds, posted on the restarted broker's model route under the resumed run's token, is refused `default_deny` with nothing injected or dialled: no authorization minted before the stop verifies there.» ⇒ «A pre-stop request's exact body, posted on the restarted broker's model route under the resumed run's token, is refused `default_deny` with nothing injected or dialled: no authorization minted before the stop verifies there. The body is one whose `model.call.completed` committed before the stop, never the request in flight at the stop, which the resumed run may re-decide with the same body. Before posting, the case asserts that no `model-request` record after `ledger.run.resumed` names that body's keyed digest, and fails without posting otherwise: a permit there would dial the real preset's upstream from the sidecar child, which `./loopback.js` does not guard (deliverable 8).»
C: «No permitted request is posted on a resumed run's model route, whose upstream is the real preset's.» ⇒ «No permitted request is posted on a resumed run's model route, whose upstream is the real preset's; AC4's one post there is a completed pre-stop body, guarded by its record check before posting.»
C: «If the gate sizes `sdk`, the worker stops and returns.» ⇒ «It moves only as the gate sizes it from 0.15.0 (ruling 1 for T94n.4b, point 5), expected unmoved as at T94n.4 over the same namespace re-exports (`sdk/api/index.api.json:799`, :999); any move is named in the run ledger and the PR body, since T94n.5 sizes `sdk` → 0.16.0 from it (ruling 2 for T94n.5, point 6).»
C: «`sdk` 0.15.0, its API report unchanged. If the gate sizes anything else, the worker stops and returns;» ⇒ «`sdk` as the gate sizes it from 0.15.0, expected unchanged with its API report. If the gate sizes any other package, the worker stops and returns;»
C: «The ruling that approves this ticket's `egress` move (§ Notes, "Points for the coordinator", point 1), cited at the insert.» ⇒ «**Ruling 1 for T94n.4b,** `2026-12-07-T94n.4b-ruling-1.txt`, SHA256 `a691a3a5ac84874936738c83ee18aa7c7966d4257617c5f9602b7dfb996634fd`: § Notes' points 1 to 4 accepted (`egress` 0.6.0 approved), the request judgment for review, the versions and the size.»
C: «**Open for the coordinator:** points 1 to 4 above.» ⇒ «**By ruling 1 for T94n.4b:** points 1 to 4 above, with `egress` 0.6.0 approved.»
C: «**The alternative,** if the coordinator does not approve `egress` 0.6.0:» ⇒ «**The alternative,** not taken by ruling 1 for T94n.4b (point 1):»
L: «`egress` 0.6.0 here, if the coordinator approves it (this draft's point 1); otherwise 0.5.0.» ⇒ «`egress` 0.6.0 here, approved by ruling 1 for T94n.4b (point 1).»
C: «passes a decision with no effect scope by (`run-egress.ts:263–267`)» ⇒ «passes a decision with no effect scope by (`run-egress.ts:251–255`; :263–267 is T94n.4's egress-ask pass-by)»
C: «`foldPresented` :233–300 with its pass-by :263–267)» ⇒ «`foldPresented` :233–300, skipping a decision with no effect scope at :251–255)»
C: «`foldPresented`'s pass-by landed at :263–267.» ⇒ «`foldPresented`'s egress-ask pass-by landed at :263–267; a decision with no effect scope is skipped at :251–255.»
N: «| `sdk` `foldPresented` | :263–267 | no effect scope |» ⇒ «| `sdk` `foldPresented` | :251–255 | no effect scope |»
C: «matches a decision by its approval id, which a `model-request` record has none of.» ⇒ «matches a decision by its approval id, which a `model-request` record has none of;\n     - `testkit`'s `STAND_IN_DECISION_SCHEMAS` (`testkit/src/authorization.ts:166–175`, held equal to `AUTHORITY_EVENT_SCHEMAS` by `authority/test/point.test.ts:263`) names revision 1 only, which stays, and `effects`' `inspect` (`replay.ts:259`) reads through the effects fold.»
C: «`composed-materialize.test.ts:15` (refused at the header before any request)» ⇒ «`composed-materialize.test.ts:50` (refused at the header before any request, :53)»
C: «as T94n.4 confirmed them.» ⇒ «as T94n.4 confirmed them;\n     - `tooling/test/sdk-composed-containment.test.mjs:660–666` (a `model-request` record follows its request's flow fact in the same hook, so it adds no stale writer's `ok` the fact would not) and `recovery-support.ts`' crash pickers (other kinds; `evictedAfter` stops at the transport's `k.before`, after the hook's record), as T94n.4's deliverable 6 (:145–146) read them.»
C: «`secret` from `RunBroker.secretUse(binding, facts)`, and `destination` the facts' host and port, as `check` builds the effect form's (:513–526).» ⇒ «`secret` the `name` that `RunBroker.secretUse(binding, facts)` gives for the consult's binding, and `destination` and `recipient` the facts' host and port, as `check` builds the effect form's (:519, :526), whose secret comes from its effect's requirement (:513) instead.»
C: «`SecretUseDeps` gains an optional `verifyRequest`.» ⇒ «`SecretUseDeps` gains an optional `verifyRequest`, which `checkSecretUse` calls with the member's authorization and an exact built from the member's subject, generation and instant; `sdk` passes a subject whose binding and digest are the consult's (deliverable 4).»
C: «with basis `no-approver` and its code, as» ⇒ «with basis `no-approver` and no code, as»
L: « The model route's request fact is the call's own context fact, not reading (7)'s derivation, which stays the decider path's. Stays OPEN for REC.2.» ⇒ « Stays OPEN for REC.2.»
L: «deliverable 6 (:133–147); deliverable 7's `contracts` and `authority` moves (:148–153)» ⇒ «deliverable 6's landed-assertion changes and T94n.3's cases (:133–138, :142–147; its landed fixtures' deciders, :139–141, stay here); deliverable 7's `contracts` and `authority` moves (:150–151)»
C: «the credential consult :234–288» ⇒ «the credential consult :234–286»
N: «the credential consult :234–288» ⇒ «the credential consult :234–286»
```
**Records.**
- The PHASE LOG line is 1,709 bytes filled, unchanged by the replacements and under 2,048.
- The chain row, the Plan extensions line (thirty-third, next T94n.5) and the CURRENT STATE edit are exact.
**check-build-memory** (run once, 15:46:27Z to 15:47:03Z, tree mode, on the dd1f59e1 copy with T94n.4a's row and contract, then every T94n.4b block, each placed once): exit 0, 0 violations, 83 warnings. That is the 81 accepted lines plus the expected `nextTicket 'T94n.4b'…('T94n.4a')` line and the `095n_T94n.4b` reqindex line, and nothing else. The replacements change no structure the validator reads.
**Operator points:** none.
**Writes:** nothing outside `/private/tmp/claude-501/s/415467495153/scratchpad/T94n.4b-review-1/`, which is deleted.