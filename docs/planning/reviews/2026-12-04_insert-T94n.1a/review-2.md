REVIEW REVISE

Findings (evidence at 6dfed3e0 or draft line; draft 4c8a465b…):
1. **Blocking: the host-safety guard is stated wrongly** (deliverable 4 at :292; AC4 at :421).
   - Both lines make every new test file import `./no-network.js`.
   - The deliverable 2 and 3 `sdk` case files drive the refusing program. Its egress is refused by the broker's listener, which it reaches as `composed-dispatch.test.ts`'s `CALLER` does (`postVia`; that file loads `./loopback.js` at :1).
   - `no-network.ts` blocks every connection. `loopback.ts`'s header requires `./loopback.js` "in place of `./no-network.js`" for such a file (ADR-335 decision 14; ADR-336 decision 2). A worker who follows the draft gets cases that cannot connect.
2. **Advisory: wrong line.** The census stand-in's `turn` is at `census-world.ts:294`, not :292 (draft :162 and :323).
3. **Advisory: path 3's timing reads into the window** (:336).
   - The stop has to arrive while the held model still holds the stream, before the `finish` is pulled. Then `fired` is `cancelled` (kernel.ts:1464–1465), the drain's `finish` commits the completion (:1517–1521), and the step closes `error` (:1767–1769).
   - A stop after the `finish` is pulled leaves `fired` unset, so the step closes `finish` at :1738, inside the window. The draft's "after the completion" points the worker there.
4. **Advisory: the binding mutant can survive** (:285–286).
   - `interrupt` returns early until `reenter`'s `held(open)` (kernel.ts:2444) holds the kept turn (:3103–3107).
   - A foreign-placement event delivered before that point interrupts nothing whatever `pushed` holds, so the skip-`pushed` mutant would survive. The event's timing needs stating.
5. **Advisory: C8 cite and wording** (:197).
   - The edit overlay is `transcript.ts:303–316`, the compaction overlay :337–362, and `liveContent` :451–463.
   - A materialisation's settle does remove its place (:233–239), but never a `model` item. So "removes no item" should read "removes no `model` item".

**Checked and sound:**
- **Transcript and C8:** the fold rule and SOURCES/schemaVersion 3; C8's pass (`CHECKS` is internal, and no landed context case reads a step close or a retry).
- **Turn pushes:** the exec push after load/holding and before mint (run-broker.ts:456–467); the resumed push after `await admit(w)` (composed-run.ts:1558), and the guard runs between the fence and the fold (gate.ts:1629); the binding after composed-resume.ts:189.
- **Window and versions:** the window :1738–1740 to :2179–2181. Versions: context 0.7.1→0.8.0; kernel and sdk peers `^0.7.0`→`^0.8.0`; kernel 0.12.0; sdk 0.14.0.
- **Landed cases and files:** the landed cases (:165, :185, :313); the `roles.ts`/`live.ts` seam untouched; the guard files exist per package; `TESTS` at :182–222; kek-file custody; the census unchanged.
- **Records:** the amendment notes already present in four contracts; the Plan extensions line "twenty-fifth", after T94n.1 and before T94n.1b; no contingency left; the spec pins; size about 849/1,443 is credible.

**Validator** (one run, tree mode, on a fresh `git archive 6dfed3e0` copy plus the contract, chain row, Plan extensions line, nextTicket/updatedAt, PHASE LOG line and D-T94-1 note, each placed exactly once):
- 0 violations and 74 warnings: the 73 accepted lines, plus `~ reqindex: ticket 095n_T94n.1a__turn-pushes-and-unanswered-calls.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`.
- No `nextTicket` line, and no other warning.
- The PHASE LOG line is 1,593 bytes filled, base 6dfed3e, chainTip unchanged. CURRENT STATE goes T95→T94n.1a.

Replacements:
```
F1a «comes first in every new test file: `import "./no-network.js"`, in each package's own `test/no-network.ts`.» ⇒ «comes first in every new test file. An `sdk` case file whose cases reach the broker's listener (deliverables 2 and 3: the refusing program posts its egress there, as `composed-dispatch.test.ts`'s `CALLER` does) imports `./loopback.js` first, in place of `./no-network.js` (`test/loopback.ts`'s header; ADR-335 decision 14; ADR-336 decision 2). Every other new file imports its package's own `./no-network.js`.»
F1b «every new test file loads its package's no-network guard.» ⇒ «every new test file loads its package's guard first: `./loopback.js` for an `sdk` case file that reaches the broker's listener (deliverables 2 and 3), `./no-network.js` for every other.»
F2a «and `census-world.ts` (:8–10, :292).» ⇒ «and `census-world.ts` (:8–10, :294).»
F2b «(`census-world.ts:8–10`, :292)» ⇒ «(`census-world.ts:8–10`, :294)»
F3 «path 3's case is host-stopped in its held model's drain, after the completion and before the step's close, so the step closes `error` (:1767–1769);» ⇒ «path 3's case is host-stopped while its held model holds the stream, before the `finish` is pulled, so `fired` is `cancelled` (:1464–1465), the drain's `finish` then commits the completion (:1517–1521) and the step closes `error` (:1767–1769); a stop after the `finish` is pulled leaves `fired` unset, so the step closes `finish` (:1722, :1738) inside the window;»
F4 «interrupts nothing (security check 4).» ⇒ «interrupts nothing (security check 4). It is delivered while the kernel holds the kept turn (after `reenter`'s `held(open)`, `kernel.ts:2444`, e.g. during the resumed first model request); before that `interrupt` is inert whatever `pushed` holds (:3103–3107), and the skip-`pushed` mutant would survive.»
F5 «Without the withdrawal the fold removes no item: an edit and a compaction overlay it (`transcript.ts:337–345`; `liveContent`, :451–456).» ⇒ «Without the withdrawal the fold removes no `model` item: an edit and a compaction overlay it (`transcript.ts:303–316`, :337–362; `liveContent`, :451–463), and a materialisation's settle removes only its own place (:233–239).»
```
I checked that each old string occurs exactly once in the contract, applied in order (F4's old string by the same unique substring).

Operator points: none.

Writes: no repo or work-file writes.
- **Review directory:** `/private/tmp/claude-501/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/scratchpad/T94n.1a-review-2/` held the archive copy, a mktemp shim, TMPDIR and the JSON report, with stdout redirected there. It has been deleted.
- **Outside the one-file-at-a-time rule:** several `git grep` and `ls-tree` runs over directories or globs at 6dfed3e0, and reads of non-input files there (ADRs, sources, tests).
- **Work files:** read from the working tree (drafter returns, `accepted-warnings.txt`), plus one `ls` of the scratchpad root to confirm the deletion.