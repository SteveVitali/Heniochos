REVIEW REVISE

1. **(blocking, records) Answer 1 gets two GATE rows.** A2's `ledger-lines.md` §2a (line 26) already drafts the answer-1 row: ticket "DOC.3, DOC.4", with its channel and `\"` kept, written at T77's close. DOC.3's `ledger-lines.md:37` drafts a second row for the same answer, and its consequence ("no amendment note is needed") contradicts A2's ("the DOC.3 and DOC.4 amendment notes (revised separately)"). Change: delete :37 and open §3a with "Answer 1's row is Amendment 2's (A2 `ledger-lines.md` §2a), written at T77's close. This section adds answer 2's row only."
2. **(blocking, records) The 2026-11-18 answers have no rows.** At be015b1, GATE DECISIONS (`LEDGER.md:73–98`) has no row for B "Just before DOC.2 (Recommended)", D "Contributor Covenant 2.1 (Recommended)" or F "Not mentioned". r2 drafts none, yet DOC.3:100 and :370 say GATE DECISIONS holds them. Withdrawing a draft that was never written edits nothing, so append-only holds. But D is now recorded nowhere as its own row. Change `ledger-lines.md:41` to: "Rows for the 2026-11-18 answers B, D and F are appended before the 2026-11-20 rows, each verbatim with its receipt time. D's consequence reads 'adopted standard: the Covenant 2.1; its verbatim-copy path is superseded by the 2026-11-20T00:36:10Z row'. Revision 2's verbatim-copy row is not written." This does not apply if the coordinator wrote these rows after be015b1.
3. **(advisory) Answer 2's row has no channel.** Every existing answer cell ends with one (for example `LEDGER.md:98` "(Claude Code AskUserQuestion, received 2026-11-19T15:09:38.989Z)"), and the table's own comment requires "exact words in quotes + channel". Append " (Claude Code AskUserQuestion, received 2026-11-20T00:36:10Z)" to the answer cell on :38. Otherwise both rows are fine: seven cells, kind `decision`, and the option texts match the decisions file byte for byte.
4. **(blocking) The first-use rule is loose (DOC.3:144).**
   - "First lowercase" lets a capitalized generic word through unqualified ("Agents run…", or a heading "## Agents").
   - "multi-agent" (spec :341) matches `\bagents?\b` (`lint.mjs:116`) but is not on the qualified list, so it is undefined.
   - Headings, link text and an "AI agent" split across a line break are not covered.

   Replace its first two sentences with: "The check reads each allowed file through `proseLines` (headings, table cells and link text kept) and joins each paragraph's lines. Its first case-insensitive `\bagents?\b` hit, in reading order, headings and compounds such as "multi-agent" included, must lie inside "AI agent(s)", "coding agent(s)", "reference agent(s)" or "agent definition(s)". Hits in `AGENTS.md` or in a proper name on the ADR's closed list ("OpenAI Agents SDK", "Agent Development Kit", "Cloudflare Agents") are skipped. Later hits may be bare." Drop the capitalization sentence. Add AC3 fixtures: a "## Agents" heading first fails, "multi-agent" first fails, and "AI" wrapped onto the next line before "agents" passes.
5. **(advisory) The edge of "documentation pages".** Answer 1 is otherwise applied correctly:
   - a per-surface `bare-agent` skip only (:142–143);
   - recorded in ADR (a), which amends ADR-039 (:204);
   - package README and SUPPORT.md mutations still fail (AC3 :261–262), and so does a bare `session` (:264).

   But "the docs index tree" is undefined, and a T113 or T114 page under `packages/` or `examples/` would be both banned and allowed. Add after :119: "The docs index tree is the index page's directory and its descendants. It is never `docs/` itself and holds no internal-record file. No file under `packages/` or `examples/` is a documentation page." That is stricter than A2-02, never looser.
6. **(blocking) AC9 cannot pass.** :301 requires that `git diff` show "no change to … any file of the internal record other than `style.md`'s one id fix". But :114 counts docs/build, docs/tickets and the ADRs as internal record, while D7 and the universal AC write ADRs, the DEFERRALS P row, BACKLOG, BUILD_INDEX and LEDGER. Change :301, and the same clause at :222, to add "and the build records this ticket writes or appends (its ADRs, run ledger, PR body, the DEFERRALS P row, BACKLOG rows, BUILD_INDEX and LEDGER)".
7. **(advisory) Two exceptions cover whole files.**
   - :139 exempts T16's three texts from the build-process-id check whole, so the three sections D4 adds to CONTRIBUTING.md escape it. Change to "the `HUMAN-H<k>` tokens on T16's existing lines (CONTRIBUTING.md:17, GOVERNANCE.md:3, :42, SECURITY.md:5)".
   - :145 exempts GOVERNANCE.md whole. Change to "its two pinned hits, :32 `runtime` (`bare-runtime`) and :42 `H8` (`unqualified-id`), by locator and rule".
8. **(advisory) DOC.4's README could trip DOC.3's id check.** DOC.4 puts "(HUMAN-H9)" and "(HUMAN-H8)" next to README sections (:115–116). Its status block names the gates from readouts that are GATE-G1 and GATE-G2 (:40, :122). DOC.3:136 bans those ids in public prose. Add to DOC.4 D1 and D2: "Gates are named by their spec names (GATE-LIVE-0, GATE-LIVE-1), never by marker ids. A wait on a HUMAN row is stated in words."
9. **(advisory) Size.** Under the 1.75× reading (GATE DECISIONS 2026-11-19T03:58:28Z), a PLAN-CHECK fires only above about 2,257 lines.
   - The estimates of 310 tooling and 300 test lines look low for formatted code. I expect DOC.3 at about 1,500–1,700 and DOC.4 at about 1,400–1,600, still under.
   - The real risk is context, mostly in DOC.4: three cold-read reports, 20 FAQ answers and the claims table.
   - The seam is still the weakest one, since DOC.4 only consumes DOC.3's outputs.

   Add to both Size budget lines: "read at up to 1.75× from T66 on; estimated in formatted lines".
10. **(advisory) PHASE LOG.** Filled in, the lines are 1,036 and 1,016 bytes, and their heads parse as "DOC.3 inserted" and "DOC.4 inserted", so no id is misread. But both say "PR local (rolls into #1)", while inserts since T64a say "PR stacked (opened by the coordinator at landing)" (`LEDGER.md:198`, :201). Change both.
11. **(advisory) DOC.2's dependency.** DOC.3:28 and DOC.4:28 state "DOC.2 depends on DOC.4", but `ledger-lines.md:68` leaves it to the coordinator. DOC.2 has not run, so `check-history.sh` (:228–230, :303–305) does not protect its header. Replace :68 with "DOC.2's `Depends on:` header becomes `DOC.4`; the note records why."
12. **(advisory, reception) The single highest-value change is to show code.**
    - **The gap.** No README section shows what using Heniochos looks like. The quickstart is run lines and output (:127–142). The first thing after the pitch is internal-ledger vocabulary (:118–124).
    - **Add to D1, after the pitch:** "**In code.** One TypeScript block of at most 25 lines, byte-equal to the quickstart's example file, held equal by a test and compiled by T113's snippet runner. Then a one-line generated status summary (round, tier, not on npm, the claimed platform) that links the full block, which moves after 'How it works'."
    - **Add to the rubric's D4:** "3 needs the code shown before the run lines."

**Checks:**
- **Facts.** I spot-checked about 30 of the facts at be015b1 and all match:
  - project-licence.mjs :19, :27, :34, :51, :70–98;
  - lint.mjs :106, :113, :202, :250, :318;
  - governance.test.mjs :55, :70, :111, :114, :119, :124, :160;
  - the package test pins: sandbox :52, egress :56, testkit :12, :52, :67, :71–72, compose :12, :44, contracts :101, documents-yaml :43, kernel :235–236;
  - .prettierignore, CONTRIBUTING:37, style.md:17 and :123;
  - 58 ticket ids, 17 READMEs, 73/482 registry tiers, 81 API reports;
  - the only glossary hits in the T16 texts and style.md are the three listed plus style.md :123's proper names.
- **Style gate.** No Markdown, YAML or Mermaid can fail it. New `tooling/` modules and tests fall under `lint:tooling` and `format:check`, and both contracts say so.
- **Link.** The Covenant URL returns 200. The `.html` and no-slash forms redirect (301) to it.
- **Residue.** No "CC BY" or verbatim-copy residue remains outside the dispositions. research.md's §2.5 and item 26 are marked superseded.
- **check-build-memory.** On the archive plus the two contracts it gives 2 violations, both for missing chain rows. With ledger-lines §1, §2, §4 and §5 applied it gives 0 violations and 13 warnings, all pre-existing (T64a and T65a reqindex). The scratch copy, the checker's two JSON reports in $TMPDIR and a one-line git wrapper I made in my scratchpad are all deleted.

**For the operator only:**
- Whether the conduct contacts join HUMAN-H9.
- The Covenant's 3.0 page is live (200, "licensed under CC BY-SA 4.0"). Staying on 2.1 is the operator's choice.
- The recommended repository description opens with "TypeScript-first agent platform" (`repo-description-report.md:13`). DOC.3's reading of "qualified on first use" would make that "AI agent platform", and no lint reads the description.
- Whether to keep DOC.4's launch drafts in the riskier row.