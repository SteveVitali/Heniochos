REVIEW REVISE

1. **(blocking)** DOC.3:49 misquotes the revised row. It quotes "(build ADR-039 and any ADR that amends it)", but A2 ruling 2 changed R01b to "(the build's glossary-lint target-set ADR and any ADR that amends it)" (a2-amendment-record.md:148, :610; research.md:222 has it right). Change DOC.3:49's parenthesis to exactly that text, and before ", and this ticket's ADR is such an ADR" add "; at be015b1 that ADR is ADR-039".
2. **(advisory)** DOC.3:141 says governance.test.mjs pins all four `HUMAN-H<k>` tokens. At be015b1 it pins three: CONTRIBUTING:17 (test :61), SECURITY:5 (:122) and GOVERNANCE:42 (:161). GOVERNANCE.md:3's "(HUMAN-H9)" is not pinned. Replace ", which `governance.test.mjs` pins." with ". `governance.test.mjs` pins three of them (:61, :122, :161); GOVERNANCE.md:3 is excepted because this ticket does not edit GOVERNANCE.md." Make the same change at research.md:236.
3. **(advisory)** The title at DOC.3:194, `# @heniochos/<name>`, fails `bare-agent` for the C0 package `reference-agent` (package-graph.csv). lint.mjs:117 allows only "reference agent" with a space, and package READMEs keep the ban. Change it to: "starts with its title, the package name in a code span (# `@heniochos/<name>`). The header's dependency and example link texts are code spans too, so a name such as `reference-agent` reads as an identifier".
4. **(advisory)** The first-use rule has three gaps:
   - `proseLines` blanks fenced blocks (lint.mjs:205–211), so Mermaid labels escape every glossary rule and the first-use count.
   - It blanks HTML comments only within one line (:216).
   - It never says whether the qualifier match is case-insensitive, for example in a "## AI Agents" heading.

   Add to DOC.3:148: "(the qualifier match is case-insensitive too)". Add to DOC.4 D4's rules: "**Words.** The glossary lint reads each Mermaid block's labels (node, edge, participant, note and subgraph titles) as prose, under every rule, and the first-use rule counts them in reading order."
5. **(advisory)** DOC.3:190 has CONTRIBUTING's "Documentation" section explain the "agent" allowance, but CONTRIBUTING.md keeps the ban (:144). Append to :190: "(the word written in a code span, since CONTRIBUTING.md keeps the ban)".
6. **(advisory, size)** research §6 has no line for T113's and T114's pages and references. They were written outside the target set, and they now join the whole lint, the id check and the first-use rule. Add to DOC.3 D2: "At plan time, run the grown checks over T113's and T114's landed pages and references, and put their fixes in the estimate. A finding in generated output is fixed in its generator or routed to the coordinator, never hand-edited."
7. **(advisory)** The worker writes CODE_OF_CONDUCT's own sections offline. It could reproduce the Covenant's enforcement ladder from memory, and AC6's diff review cannot detect that. Add to DOC.3:171: "They state the project's own process and never restate the Covenant's enforcement guidelines or impact ladder; the link carries them."
8. **(advisory)** DOC.4:109 makes the "In code" block byte-equal to the quickstart's file, and :131 makes the quickstart T114's Path A. The two conflict if that file is over 25 lines. Add: "If Path A's example file is over 25 lines, the block is one contiguous region of it between marker comments the ADR fixes, held equal by the test, and the whole file compiles."
9. **(advisory)** DOC.4:204 runs the claim rules "by path" over the untracked `.launch-drafts/`. If that run is part of `pnpm docs:check`, the gate depends on local, untracked state. Add: "That run is a separate command recorded in the run ledger; `pnpm docs:check` reads tracked files only."
10. **(advisory, records)**
    - ledger-lines.md:35 says "This does not apply if the coordinator wrote these rows after be015b1" but not what to do then. Add: "If such a row, or a verbatim-copy row, was already written, it stays as written and a later row supersedes it; no row is edited."
    - DOC.3:230's internal-record list lacks "any DEFERRALS row it appends", which AC9 (:311) allows. Add it.
    - Rows :42–44 name the channel "Claude Code AskUserQuestion", but the decisions file (:23) gives only the receipt time for the 2026-11-18 answers. Confirm the channel from the transcript.
11. **(advisory, residue)**
    - research.md:221 (item 26) still ends "The P row for the conduct contact and enforcement roles stays", which contradicts item 32 and DOC.3:220. Replace it with "(r3: no P row; item 32)".
    - research §9 (:309) lists "The Contributor Covenant's text" as unexamined, but §2.5 (:128–131) read it.
    - The size lines say 1,620 and 1,650 (DOC.3:11, DOC.4:11), but §6 says 1,625 and 1,655.
    - §1's "verbatim" quote drops the request's first sentence ("minor note, but please update the github repo description and tags.") without marking the cut.
12. **(advisory, reception: the single highest-value change)** The status block (D2) and its one-line summary (D1) use the record's words: round, C0, MET-ENGINEERED, fixture-verified, live legs. A cold reader cannot parse them.
    - Add to D2: "a legend under the block that defines, in one plain clause each, every tier, verdict and layer word the block shows (for example, 'fixture-verified: tested offline against recorded inputs'); the one-line summary uses only words the legend defines."
    - Add to the rubric's D3: "3 also needs each status word understood from the legend alone."

**Checks (all clean):**
- **Ruling 2.** All 12 review-2 findings and answers 4–7 are applied as ruled. For answers 1 and 2:
  - Only `bare-agent` changes. It is skipped per surface, never through a widened `allow` pattern (DOC.3:144–145).
  - The allowance is recorded in an ADR that amends ADR-039.
  - The package-README and SUPPORT.md mutations still fail (AC3).
  - The definition of the public documentation pages is stricter than A2-02.
- **Facts at be015b1.** About 30 checked, and all match:
  - governance.test.mjs :55, :70, :111, :114, :119, :124 and :160;
  - CONTRIBUTING :17, :33 and :37 (its Code style section lists the four commands);
  - project-licence.mjs :19, :27, :34, :51 and :70–98;
  - lint.mjs :106, :113, :117, :202, :250 and :318;
  - `.prettierignore`, and `style.md` :17 ("From T66 on") and :123;
  - the package test pins: sandbox :52, egress :56, testkit :12, :52, :67 and :71–72, compose :12 and :44, contracts :101, documents-yaml :43, kernel :235–236 (only `T61` and `T59` pin ids);
  - 17 READMEs; registry tiers 73 C0 and 482 unknown, :253; 81 API reports; ADR-039:37.
- **Style gate.** `format:check` reads code extensions only, and `lint:tooling` covers `tooling/` and `examples/`. style-gate.test.mjs checks the root scripts one key at a time, so adding `docs:write` and `docs:check` is safe. No Markdown or YAML can fail the gate, and both contracts state this.
- **Link.** Checked by curl GET at 2026-11-20T03:25Z. The 2.1 URL returns 200 with no redirect. The `.html` form, which the Covenant's own attribution cites, 301-redirects to it. Apart from item 11, no "CC BY" or verbatim-copy residue remains.
- **Records.**
  - The chain rows have 6 columns. The GATE rows have 7, kind `decision`, option texts byte-equal to the decisions file, a channel in every answer cell, and retro clauses on B, D and F.
  - The verbatim-copy path is withdrawn by a new superseding row, not an edit.
  - The PHASE LOG lines are 1,069 and 1,074 bytes, and their heads parse as "DOC.3 inserted" and "DOC.4 inserted". The Plan extensions line is 2,171 bytes (an earlier one is 3,182).
  - The addendum-1 points all hold: 2.1 only, the H9 note appended, the drafts gitignored with both git checks, no description proposed.
- **check-build-memory.** On be015b1 plus the two contracts it reports 2 violations, both missing chain rows. With §1, DOC.2 depending on DOC.4, §3a and §4 applied to the copy, it reports 0 violations and the 13 existing reqindex warnings. The copy, its JSON outputs and my LEDGER extract are deleted.
- **Feasibility.** At +30%, DOC.3 is about 2,110 and DOC.4 about 2,150 lines, under 2,257 and far below 2,710. Only item 6's unestimated fixes could change that. The split is still at the weakest seam.

**For the operator only:**
- Point E, changing two LV-11 inputs after GATE-ACCEPT, has never been answered and stands only as the default "accepted".
- The status block and `project-record.md` link into `docs/build/`, which records how the project was built. Is that consistent with answer F, "Not mentioned"?