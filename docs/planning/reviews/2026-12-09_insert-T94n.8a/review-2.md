REVIEW REVISE

1. **Blocking (record stated wrongly; ruling 6 missed it).** Ledger lines § 4.1–4.3 (L:57, L:63, L:69) still say "at chain row 95n of `00_MANIFEST.md` after FIX.1". The chain row, the Plan extensions line, the PHASE LOG line and the D-T94-1 note all say after FIX.2, and `coord-edits-6.py` has no pair for these three notes. Fix: replacements L1–L3.
2. **Advisory (ruling 5's re-anchor item).** The drafts say `resumedBy` throws a refused resume (C:114, C:516, C:520, N:259). It doesn't when the refusal comes from the broker's admission. That refusal comes back as `resumedBy`'s `exit`, `{kind:"resume_refused",refusal:{code}}`:
   - `composed-takeover-cases.test.ts:71–72` reads a refused mint this way, and `composed-strong-recovery.test.ts:158–162` reads one the same way.
   - `recovery-support.ts:143–145` throws only when `resumeComposedRun` itself returns an error.
   - Fix: C2, C7, C8, N1.
3. **Advisory (file:line).** C:108 cites `verify/src/gate.ts` `history`/`clock` at :15–28, which is the module comment. They are at :97–104 (members :102 and :104), read at :195 and :203. Fix: C1.
4. **Advisory (deliverable 6 / AC6 wording).** The repeated id is caught at a `block` part, before the stop. So `end()` calls `accounting(!st.stop)` as an interrupted stream (`client.ts:471–477`, :446–463; ADR-167:24) and yields a `usage_incomplete` warning between the code's warning and the `error`. C:162 says "one `warning` with that code, then an `error` terminal". A strict `warningCodes` assertion, like the one `client.test.ts:98–102` makes for `part_after_stop` (whose stop was seen), would fail. Fix: C4, C5.
5. **Advisory (records).** ADR-167:22–23 lists the backend protocol violations and says every open block closes at the stop. Deliverable 6 adds a violation code and emits no `tool_call`. AC9's amends list should name ADR-167 (BM-ADR-01 leaves it unamended). `model` has no CHANGELOG, and neither its README nor `createModelClient`'s doc lists codes, so no doc line is needed and it stays 0.8.0. Fix: C6.
6. **Advisory (hardening; severity is your call).** `admit` checks the member's `name`/`baseUrl`/`kind` before its awaits (:434–455), but the route is built later from the caller's live object. The client then re-reads `kind` on every call and dials a brokered handle's own `baseUrl` (`client.ts:510–512`).
   - A member written to after the start call, or answering through a getter, could dial an origin that (c) never checked, or record `brokered`.
   - Only in-process caller code can do this, and that code already holds the secret, so I count it advisory rather than a widened destination.
   - Fix: C3, a one-read copy.
7. **Advisory (size history).** The "last twelve" list at C:573 stops at T94n.5a. Fix: C9.
8. **Advisory (stale text).**
   - L:97 still reads "at 104ff4a4".
   - The D-T94n.8a-1 row says "ADR-362 expected", but the landed D-T94n.8-1 reads "(T94n.8's ADR, ADR-359)".
   - notes.md § 10's byte counts predate ruling 6: as written they are now PHASE LOG 1,671, Plan extensions 4,816 and chain row 1,072.
   - Fix: L4, L5, N2, N3.

**Validator.** One foreground tree-mode run on a fresh bce0d5be archive (23:12:22Z–23:13:01Z), with the `mktemp` shim, TMPDIR in my directory and `--json` into it.
- Fill: `<date>` 2026-12-08T23:12:16Z (the date alone where the rule says so), `<rounds>` 2, `<base>` bce0d5b, `<chainTip>` stevenvitali/heniochos-spec1-fix-1.
- Placement: each block was placed exactly once. The chain row went after FIX.2's row (:232), before T95. No CURRENT STATE edit and no § 5.3 line were placed.
- Result: exit 0, no violations, 105 warnings: all 104 accepted lines plus the one expected `reqindex` line for 095n_T94n.8a (REQ-DX-110 at T94). No `ledger` line, and nothing else.
- PHASE LOG line: 1,671 bytes as written, 1,693 filled (limit 2,048).

**Checked and holding:**
- Hunts 2–4:
  - the name is read only from the bound record, and the brokered-kind refusal is there;
  - (f) holds, and `modelPolicy` cannot be set publicly;
  - the base gate confines the dial (`client.ts:216–225`);
  - the relaxations apply only on a `direct` run.
- Hunt 6: `brokerHop` :217, `secret: null` :580–581 and the ADR-347 to ADR-360 consumer lines all check out.
- Hunt 7: FIX.1 changed no cited line. The FIX.2 claims match its contract (:273, :287, :834).
- Hunt 8: versions hold.
- Hunt 9: the census still holds. `census-world.ts:127` ids are distinct within each response, `modelField` :430–445 passes no member, and `census.mjs:200–205` needs no entry.
- Hunt 11: the record forms (date rule; the D-T94-1 note repeats nothing), the Plan extensions line naming T94n.9, and the CURRENT STATE edit at FIX.2's close are all right.
- Hunt 12: the size is credible. T94n.4 to T94n.8 measured 1.49 to 2.85 times (FIX.1 about 1.88), so 1,607 is a ceiling, with about 940 to 1,090 likely. The stop of 195 is 1,750 × 64/574, the rule T94n.8 and FIX.1 used. The id check is the right first move: it is the smallest piece (37/104) and sits in its own package, independent of the `sdk` work.
```
L: «read T94n.8a, the run-time insert at chain row 95n of `00_MANIFEST.md` after FIX.1 (» ⇒ «read T94n.8a, the run-time insert at chain row 95n of `00_MANIFEST.md` after FIX.2 (»
L: «after FIX.1 (`095n_T94n.8a__placements-and-credentials-checked.md`; see that manifest's `## Plan extensions` line of <date>). Where the note of 2026-12-03 above (:128)» ⇒ «after FIX.2 (`095n_T94n.8a__placements-and-credentials-checked.md`; see that manifest's `## Plan extensions` line of <date>). Where the note of 2026-12-03 above (:128)»
L: «after FIX.1 (`095n_T94n.8a__placements-and-credentials-checked.md`; see that manifest's `## Plan extensions` line of <date>). Where the note of 2026-12-03 above (:86)» ⇒ «after FIX.2 (`095n_T94n.8a__placements-and-credentials-checked.md`; see that manifest's `## Plan extensions` line of <date>). Where the note of 2026-12-03 above (:86)»
L: «Each note repeats no note the row carries at 104ff4a4.» ⇒ «Each note repeats no note the row carries at bce0d5be; neither FIX.1 nor FIX.2 notes D-T94-1.»
L: «(T94n.8a's ADR, ADR-362 expected)» ⇒ «(T94n.8a's ADR, ADR-362)»
C: «`verify/src/gate.ts`: `history` and `clock` :15–28,» ⇒ «`verify/src/gate.ts`: `history` and `clock` :97–104 (read at :195 and :203),»
C: «`resumedBy` :117–151 (a refused resume thrown :143–145)» ⇒ «`resumedBy` :117–151 (a resume refused in the broker's admission answered as its `exit`, `{ kind: "resume_refused", refusal }`; only a failed `resumeComposedRun` thrown :143–145)»
C: «before `leases.admit()` (:434).» ⇒ «before `leases.admit()` (:434).\n   - **One read of the member.** `admit` copies the member and its handle once, before its checks (`{ ...direct }`, `{ ...direct.handle }`, each frozen), checks only that copy, and builds the route from it. The route is built after `admit`'s awaits (:434–455), and the client re-reads the handle's `kind` on every call, dialling a brokered handle's own `baseUrl` (`client.ts:510–512`). So a member written to, or answering through a getter, after the checks dials only the origin (c) checked and records `direct`.»
C: «one `warning` with that code, then an `error` terminal, class `unknown`, not retryable, with its usage and cost.» ⇒ «one `warning` with that code, then `usage_incomplete`, since the stream is cut before its stop (:474–477; ADR-167's accounting), then an `error` terminal, class `unknown`, not retryable, with its usage and cost.»
C: «after the warning `tool_call_id_repeated`. It emits no `tool_call`» ⇒ «after the warnings `tool_call_id_repeated` and `usage_incomplete`, in that order. It emits no `tool_call`»
C: «  - ADR-305 decision 14: `operatorDirect` is read from the run's bound record, not `AuthorityConfig.operator.direct`.» ⇒ «  - ADR-305 decision 14: `operatorDirect` is read from the run's bound record, not `AuthorityConfig.operator.direct`;\n  - ADR-167's normalization and terminal (:22–23): a response whose tool blocks repeat a call id is a backend protocol violation, `tool_call_id_repeated`, `error/unknown`, and emits none of its `tool_call` events.»
C: «A refused resume is thrown by `resumedBy` (:143–145).» ⇒ «A resume refused in the broker's admission is `resumedBy`'s `exit`, `{ kind: "resume_refused", refusal: { code } }`, as `composed-takeover-cases.test.ts:71–72` and `composed-strong-recovery.test.ts:158–162` read it; `resumedBy` throws only when `resumeComposedRun` itself fails (:143–145).»
C: «  - how AC1's resume leg reads its refusal (the error `resumedBy` throws, or `resumeComposedRun` called directly);» ⇒ «  - how AC1's resume leg reads its refusal (`resumedBy`'s `exit`, or `resumeComposedRun` called directly);»
C: «The last twelve inserts landed at about 1.13, 1.75, 1.41, 1.38, 1.13, 2.1, 1.54, 2.85, 1.30, 1.93, 2.17 and 1.84 times their earlier prices.» ⇒ «The last twelve inserts, T94n.4 to T94n.8, landed at about 2.1, 1.54, 2.85, 1.93, 2.17, 1.84, 1.91, 1.49, 2.35, 1.64, 1.56 and 1.64 times their earlier prices, and FIX.1 at about 1.88.»
N: «`resumedBy` throws a refused resume (`recovery-support.ts:143–145`). The draft did not name how the case reads the refusal; it is now a point left to the worker.» ⇒ «a resume refused in the broker's admission is `resumedBy`'s `exit`, `{ kind: "resume_refused", refusal }` (`composed-takeover-cases.test.ts:71–72`); `resumedBy` throws only when `resumeComposedRun` itself fails (`recovery-support.ts:143–145`). How the case reads it is a point left to the worker.»
N: «is 1,668 bytes (UTF-8, newline excluded) with the placeholders as written. It is 1,691 with them filled: `<date>` 2026-12-08, an 8-character `<base>`, `<chainTip>` FIX.1's expected branch, and `<rounds>` 2.» ⇒ «is 1,671 bytes (UTF-8, newline excluded) with the placeholders as written, after ruling 6. It is 1,693 with them filled: `<date>` 2026-12-08, a 7-character `<base>`, `<chainTip>` a fix branch, and `<rounds>` 2.»
N: «the Plan extensions line is 4,385 bytes as written; the chain row is 1,066.» ⇒ «the Plan extensions line is 4,816 bytes as written; the chain row is 1,072.»
```
**Operator points:** none. Finding 6's severity is your call.

**Writes:** only inside `/private/tmp/claude-501/s/868447919166/scratchpad/T94n.8a-review-2/`, now deleted. Nothing was written anywhere else.