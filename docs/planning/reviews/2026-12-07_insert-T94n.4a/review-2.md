REVIEW REVISE

Finding 1 blocks, but the fix is mechanical: it replaces one hash. Findings 2 and 3 are advisory. All findings below were checked at dd1f59e1. The settled points are stated and carried out.

1. **Blocking (mechanical): the operator-decisions pin is stale.** `2026-11-20-operator-decisions.txt` now hashes `5d44199c…`, because addendum 26 (T94n.5's skill mount, recorded 2026-12-07T14:26:14Z) was appended at lines 123–124. The old hash `a95720add…` matches only the file's first 121 lines.
   - The contract's Load (line 31) and ledger-lines (lines 10, 27, 54, 70 and 76) pin the old hash. The worker's hash check would fail, and the committed notes would cite a hash the file no longer has. The START pins `5d44199c…`.
   - Fix: replacements 1 and 4 to 8.
2. **Advisory: a retry from the same command is not asked "under a new approval".**
   - `askId` (`authority/src/point.ts:417–418`) is built from the run, the origin's ordinal, the requirements and the args. The egress effect takes its identity from the origin command (`egress/src/client.ts:135–146`), so the same command's retry gets the same approval id.
   - The mediator keeps the first request and the first resolution per id, and drops resolved ids from pending (`mediator.ts:207–219`). So the retry is refused 403 again under an id that is already resolved, and nobody can answer it. Only a later command asks under a new id.
   - This still fails closed. But AC5's route-mode assertion "under a new approval" would fail as written, and reading 10 reads as if the retry could still be answered.
   - Fix: replacements 2, 3, 10 and 11.
3. **Advisory: ledger-lines line 4 gives the wrong date form for one placeholder.** The Plan extensions line has two `<date>`s. The second sits in the reviews path, which takes the date alone (T94n.4's line has `reviews/2026-12-07_insert-T94n.4/`). As written, line 4 would put a full stamp, colons included, into a path. Fix: replacement 9.

**Checked and clean:**
- Coverage:
  - the tunnel binding is never set;
  - an `mcp-stdio` placement gets no egress at compile;
  - SNI is pinned, and `canonicalHost` refuses wildcards;
  - a permit destination joins a tunnel's rules only as an https tunnel rule (`policy.ts:195–205`), and in route mode the HTTP refusal and the ask still outrank it (:216–226).
- Records and readers: B's read of the broker's record (schema id and digest checked, first record per id); the grant's reach and life (no origin, `exec` placement only, run-scoped, not reloaded); the readers and the v4 calls.
- Resume and kill cases: as drafted.
- Versions at dd1f59e1: contracts 0.35.4, authority 0.9.0 (inside sdk's `^0.9.0`), egress 0.5.0, sdk 0.15.0.
- Landed assertions: T94n.4's three test files and the matched-grant cases are unchanged. `composed-egress.test.ts:250–262` is a system denial, not an answer.
- Census: `census-world.ts:6–11` holds as quoted.
- ADRs: ADR-347 exists and ADR-348 is free.
- Pins: every other pinned file hash matches.
- Review 1: its replacements are either carried into round 2 or superseded by rulings 3 to 5.

**Records:** I placed each block exactly once: the chain row after `00_MANIFEST.md:217`, the Plan extensions line, the CURRENT STATE edit, the PHASE LOG line, the T115 note, and the notes on D-T94j-2, D-T94-1 and D-T94n.2b-1. None of those three rows already carries the note, and D-T94n.4-1 correctly takes none. The PHASE LOG line is 1,707 bytes with placeholders and 1,730 filled (base `dd1f59e`). My replacements leave it unchanged (line 44 is untouched, and the new hash is the same length), so it stays under 2,048.

**Validator:** I ran it once, in the foreground, in tree mode, on a fresh `git archive dd1f59e1` copy. TMPDIR and a mktemp shim were inside my directory, and `--json` wrote there. Fills came from the clock: stamp 2026-12-07T15:04:25Z, date 2026-12-07, rounds 2, base dd1f59e, chainTip `stevenvitali/heniochos-spec1-t94n-4`.
- Result: exit 0, no violations, 81 warnings.
- Those are exactly the 80 accepted lines plus `~ reqindex: ticket 095n_T94n.4a__egress-approval-mint.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`. There is no `nextTicket` line and nothing else.

```
C: «SHA256 `a95720add67abaf9c2e7c2f9e5e85bfcab2ac9adb1fe551c38cd7d1fc88c0101`» ⇒ «SHA256 `5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797`»
C: «The route's retry is asked again under a new approval, and nothing reaches the stub.» ⇒ «The route's retry, from the same command, is refused 403 `approval_required` again under the same approval id (`askId`, `point.ts:417–418`, is a function of the run, the origin's ordinal, the requirements and the args; the mediator keeps the first request and resolution per id, `mediator.ts:207–219`), and nothing reaches the stub.»
C: «Otherwise B refuses `mint_without_ask`, and the retry is asked again: it fails closed.» ⇒ «Otherwise B refuses `mint_without_ask`: it fails closed. The same command's retry is asked under the same approval id (`point.ts:417–418`), which the mediator already lists resolved (`mediator.ts:207–219`), so only a later command's ask can be answered.»
L: «`2026-11-20-operator-decisions.txt`, `a95720add67abaf9c2e7c2f9e5e85bfcab2ac9adb1fe551c38cd7d1fc88c0101`» ⇒ «`2026-11-20-operator-decisions.txt`, `5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797`»
L: «SHA256 a95720add67abaf9c2e7c2f9e5e85bfcab2ac9adb1fe551c38cd7d1fc88c0101, addendum 21, item» ⇒ «SHA256 5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797, addendum 21, item»
L: «SHA256 `a95720add67abaf9c2e7c2f9e5e85bfcab2ac9adb1fe551c38cd7d1fc88c0101`» ⇒ «SHA256 `5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797`»
L: «SHA256 a95720add67abaf9c2e7c2f9e5e85bfcab2ac9adb1fe551c38cd7d1fc88c0101, addendum 21, decision 1)» ⇒ «SHA256 5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797, addendum 21, decision 1)»
L: «SHA256 a95720add67abaf9c2e7c2f9e5e85bfcab2ac9adb1fe551c38cd7d1fc88c0101, addenda 21 and 24)» ⇒ «SHA256 5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797, addenda 21 and 24)»
L: «the full stamp in the Plan extensions line and `updatedAt`, and its UTC date in the PHASE LOG line,» ⇒ «the full stamp leading the Plan extensions line and in `updatedAt`, and its UTC date in that line's reviews path (as T94n.4's line has `2026-12-07_insert-T94n.4`), the PHASE LOG line,»
L: «is refused `mint_without_ask`, failing closed;» ⇒ «is refused `mint_without_ask`, failing closed, and the same command's retry asks under the same approval id, which the mediator already lists resolved, so only a later command's ask can be answered;»
N: «it fails closed, and the retry is asked again.» ⇒ «it fails closed. The same command's retry is asked under the same approval id (`point.ts:417–418`), which the mediator already lists resolved (`mediator.ts:207–219`), so only a later command's ask can be answered.»
```
I applied all 11 in order to in-memory copies: each old string occurred exactly once, and no `a95720add` remains in any of the three files.

**Operator points:** none new. Rulings 3 and 4 settle decision 1's coverage.

**Coordinator points (not findings):**
- Size: T94n.4, the latest insert, landed at about 2.1 times. At that rate the checkpoint's first part reads about 798, past the 696 stop, and even after the named cut the whole is about 1,777, past 1,750. Naming the second cut now would save a PLAN-CHECK round.
- The same-id behaviour in finding 2 is landed (T94j.1), not this ticket's. LV-04's automated answerers must wait for the broker's record, as T115's note already says.

**Writes:** nothing outside `/private/tmp/claude-501/s/415467495153/scratchpad/T94n.4a-review-2/`, and that directory has been deleted.