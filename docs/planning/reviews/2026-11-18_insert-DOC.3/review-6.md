REVIEW CLEAN

**Ruling 5 and answer 11: all applied as worded.** Review-5 items:
- 1: DOC.4:143. 2: ledger-lines:32. 3: DOC.4:225. 4: DOC.4:149. 5: DOC.4:127. 6: DOC.4:200.
- 7: DOC.3:147, which matches `proseLines` (lint.mjs:202–218).
- 8: ledger-lines:47, :52 and :38. 9: DOC.4:261. 10: ledger-lines:78. 11: DOC.3:137 and DOC.4:173.
- 12: research:145 and :172, DOC.4:185 and :356.
- Answer 11: DOC.3:326 and :395, DOC.4:340 and :459, and the GATE row at ledger-lines:57. For all 12 GATE rows, the answer and option text appear byte-exact in the decisions file (a64baf31…), each with its channel.

**Checks (clean):**
- **Answer 1.** The allowance only skips `bare-agent`, per surface (DOC.3:144–145). It sits in an ADR that amends ADR-039, and AC3's package-README test still fails. DOC.3:49 matches R01b byte for byte (a2-amendment-record.md:610). The pages definition (:116–121) is narrower than A2-02. No other form or surface is loosened, and lint.mjs has no separate multi-agent rule.
- **Answer 2.** curl GET at 2026-11-20T06:13:49Z: `/version/2/1/code_of_conduct/` returns HTTP 200 with no redirect, and the page reads "Contributor Covenant, version 2.1". No CC BY or verbatim-copy residue remains outside the history lines.
- **Facts at be015b1.** About 30 checked, all match:
  - project-licence :19, :22, :27, :34, :51, :70–98; lint.mjs :106, :113, :202, :250, :318;
  - `.prettierignore`; CONTRIBUTING :17, :33, :37, :39; GOVERNANCE :3, :32, :42; SECURITY :5; style.md :17, :123;
  - governance.test :55–61, :70, :111–124, :157–161; sandbox :52 (T61); egress :56 (T59); budget.test :235–236; hosted-ci :11;
  - support.ts :83; backend.ts :644–671 (refusal codes); registry :253; 81 API files.
- **Scans of the T16 texts and style.md.** The build-id and handle scans find only the excepted `HUMAN-H` tokens and style.md:17. `` `@heniochos/…` `` does not trip the handle pattern.
- **Style gate.** `lint:tooling` and `format:check` cover `tooling/**` (package.json:13, :16).
- **Feasibility** is unchanged: a plan check needs DOC.3 +51% or DOC.4 +59%, and the seam is still the weakest.
- **Records.** I built the scratch copy and added every ledger-lines line, both notes, DOC.2 depending on DOC.4, and the H9 note.
  - check-build-memory: 0 violations, plus 13 warnings that were already there. `--staged`: 0 violations.
  - GATE rows have 7 columns. The PHASE LOG lines are 1,043 and 1,033 B.
  - be015b1 has no DOC.3 GATE row, so nothing needs a supersede.

**Findings (both advisory):**
1. **DOC.3:137 vs AC2 (:261).** The deliverable fails a URL whose path "is `docs/build` or lies under it", but AC2 expects a failure on "a URL whose path holds `/docs/build/`". A GitHub blob URL path (`/o/r/blob/main/docs/build/…`) doesn't "lie under" `docs/build` if read literally. Change it to: "is `docs/build` or lies under it, or any URL's path holds the segments `docs/build`".
2. **DOC.3:159 vs :121.** If T113's docs root is `docs/` itself (its skeleton names no root), "at T113's docs source root" contradicts "never `docs/` itself". Append to :159: "If that root is `docs/` itself, the index goes to `docs/guide/README.md`, and the ADR records why."

**Reception.** The plan meets the operator's goal, and no further change ranks above the earlier ones. The remaining cost to a cold reader (`pending`, no published live results) comes from answer 10, not from a defect.

**For the operator only:** none.

**What I wrote, beyond the allowed scratch copy (all deleted):**
- in the scratchpad: a `git -C … show` wrapper script (`gb.sh`), a README list (`readmes.txt`) and the fetched Covenant page;
- inside the scratch copy: `git init`, a commit, and the applied lines;
- five validator JSON files in `$TMPDIR`.

I also ran one harmless `cd` into the build worktree (no git command; no file opened). Every git read was `git -C … show/ls-tree/grep/archive be015b1`.