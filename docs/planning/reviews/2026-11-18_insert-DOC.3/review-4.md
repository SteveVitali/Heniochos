REVIEW REVISE

1. **(blocking) Under answer 9, no platform can read `claimed`, but the README still needs one.**
   - Evidence: `supportStatement()` takes leg outcomes as input and gives macOS 14.4 `pending` without LV-03 (`packages/sandbox/src/support.ts:83`; `host.ts:10–12`, "never written by hand"). The only published live evidence the spec names is REQ-KRN-227's `ConformanceReport`, "published with the release" (spec:1310), and round 1 publishes nothing (REQ-ARCH-1210, spec:1098).
   - So DOC.4:123 and AC2 (:265) forbid `claimed`, while DOC.4:106 needs "the claimed platform" and :111 copies §1.3's "claimed on macOS 14.4 only" (spec:388). The README would contradict itself, which scores D3 0, and honesty must score 3.
   - Change: add after DOC.4:42 "The spec names one published form of live evidence, the `ConformanceReport` published with a release (REQ-KRN-227), and round 1 publishes none (REQ-ARCH-1210). So the generator calls `supportStatement()` with no leg evidence, and macOS 14.4 arm64 reads `pending`."
   - At :106, "the claimed platform" → "the sandbox's target platform, macOS 14.4 arm64 (REQ-ARCH-1203)". At :111 add "The L2 cell uses the status block's words, never §1.3's 'claimed'."
   - At :122, the fallback → "the line says that live-leg results are not published on these pages, and that each release publishes its parts' conformance reports (REQ-KRN-227)". The legend defines `pending` as "its live leg's result is not published here".
2. **(blocking, records) Leftover "status from the build record" wording, some of it bound for append-only records.**
   - ledger-lines.md:62 (PHASE LOG): "generated from COVERAGE_MATRIX, the closure, the gate readouts and the support statement" → "generated from spec and test evidence only, with no link into docs/build/".
   - :16 "status generated from the record" and :24 "a status generated from the build record" → "status from spec and test evidence".
   - DOC.4:1 and :18 likewise. DOC.3:26 and :227, "the status from the record" → "the status block".
   - DOC.4:386: drop "BM-VERDICT-01's two sums and", and cite "spec §3.10's acceptance layers" in place of BM-STATUS-01.
3. **(advisory) The F row of 2026-11-18 (ledger-lines:46)** says `project-record.md` "may link the build record". Append "; that link reading is superseded by the 2026-11-20T03:41:07Z row". In research.md, mark N4 (:182) and item 10 (:200) "(superseded in r4; item 34)".
4. **(advisory) The `docs/build/` check names no link forms.** DOC.3:137, and AC2 (:260) tests inline links only. Absolute URLs pass, because they are "listed, never fetched".
   - Add: "It reads inline links and images, reference definitions, HTML `href`/`src` and autolinks, resolves each relative target against its file, and fails when the resolved path, or any URL's path, is `docs/build` or lies under it, directory links included."
   - Add AC2 fixtures for a reference link, an `<a href>`, `../build/LEDGER.md` from the index, and a URL holding `/docs/build/`.
5. **(advisory) DOC.1 runs first and reads BUILD_INDEX and COVERAGE_MATRIX "for what shipped"** (147_DOC.1:20), so it may add `docs/build/` links that DOC.3's check then fails, unestimated.
   - Append to the §5 DOC.1 note: "Under the operator's answer of 2026-11-20, "No links into docs/build", no file it edits links into `docs/build/`."
   - Add to DOC.3 D5: "A `docs/build/` link an earlier ticket wrote is replaced by its spec anchor or test file, or routed to the coordinator."
6. **(advisory) Nothing owns the Mermaid label reading.** DOC.4:171 changes DOC.3's lint, which blanks fenced blocks (lint.mjs:205–211), but the ADR list (:223–231) and AC4 leave it out. Add "the Mermaid label extraction the glossary lint reads" to the ADR list. Add AC4 fixtures: a bare `session` in a node label, and a first-use bare "agent" in a label.
7. **(advisory) A code span is a loophole in the id check.** AC2 (:267) lets tokens in code spans pass, so wrapping `T61` in backticks would pass. Add to DOC.3 D5: "Moving an id into a code span is not a fix; the sentence names the product fact."
8. **(advisory) No one checks the launch drafts against the term list.** DOC.4:218 says "the sweeps still run over the tracked tree only", yet these are the texts the operator may post. Add: "Before the PR, the coordinator runs the term-list content grep over `.launch-drafts/` by path, locations only, and records the result."
9. **(advisory, reception: the single highest-value change)** With live results unpublishable, what a reader runs is the only evidence they get. Add to D3: "Where Path A or a landed offline example does so, the expected output shows one effect decided `deny`, recorded before dispatch, and the ledger read back; otherwise the run ledger records the gap."
10. **(advisory, minor)**
    - DOC.3:37: "links `docs/contributing/style.md`" → "names" (CONTRIBUTING.md:39 has a code span, not a link).
    - DOC.4:105: add "DOC.4 may add the two marker comments to that example file, which then passes `format:check`, `lint` and T114's test."

**Checks (clean):**
- **Ruling 3.** All 12 review-3 findings are applied as worded, and answers 8 and 9 have contract text and GATE rows (ledger-lines:52–53).
- **Answer 1.** The allowance is a per-surface skip of `bare-agent` only (DOC.3:144–145), recorded in an ADR that amends ADR-039. A package README and SUPPORT.md still fail (AC3). The docs pages stay within A2-02 (A2 row: "the published documentation, not the spec"). The first-use rule covers case, headings and link text; code spans are blanked (lint.mjs:214).
- **Answer 2.** The 2.1 URL returned HTTP 200 with no redirect (curl GET, 2026-11-20T03:56Z), and the `.html` form redirects (301) to it. No CC BY or verbatim-copy residue remains outside the frozen review-1 dispositions and research §2.5's history.
- **Facts at be015b1.** About 30 checked, and all match: `project-licence.mjs` :19, :27, :34, :51, :70–98; `lint.mjs` :106, :113, :117, :202, :250, :318; `.prettierignore`; CONTRIBUTING :17, :33, :37; GOVERNANCE :3, :32, :42; SECURITY :5; `governance.test.mjs` :55, :61, :70, :111, :114, :122, :124, :161; `style.md` :17, :123; every package pin; registry 73 C0 / 482 unknown and :253; 81 API files; `hosted-ci.mjs`:11.
  - `unqualified-id` trips only H8, so SECURITY.md and CONTRIBUTING need no glossary exception.
  - `style.md` has no other hit under the grown checks.
- **Style gate.** `format:check` and `lint:tooling` cover `tooling/**` (package.json:13, :16). No Markdown or YAML can fail the gate, and both contracts say so.
- **Addendum 1.** Covenant 2.1 only, by reference. The HUMAN-H9 note is appended. The drafts are gitignored, with the `check-ignore` and empty `ls-files` proofs. DOC.4 proposes no description.
- **Records.**
  - The GATE rows have 7 columns, are verbatim, carry the channel in every answer cell and retro clauses on B, D and F, and the supersede-not-edit rule is in place.
  - The PHASE LOG lines are 1,069 and 1,074 B, and their heads parse.
  - check-build-memory on be015b1 plus the two contracts: 2 violations, both the missing chain rows (expected before §1 is applied), plus the 13 existing reqindex warnings.
- **Feasibility.**
  - Neither ticket is at real PLAN-CHECK risk: that needs DOC.3 +51% and DOC.4 +59%. At +30%, DOC.3 (about 2,334) crosses the 2,257 read and DOC.4 (about 2,217) does not.
  - DOC.3's 580-line tooling figure looks low, but its plan-time split clause covers that. The seam is still the weakest one.
- **`project-record.md`** is worth keeping: GitHub otherwise shows the internal `docs/README.md`, and the operator's option names the page.

**For the operator only:** answer 9 means the README can state no live result and no claimed platform before the first release, so macOS 14.4 reads `pending`. Accept that? Or allow a tracked copy of the gate's LV-03 outcome outside `docs/build/`, which the support-statement test reads?

**What I wrote:** the allowed scratch copy and the validator's own JSON in $TMPDIR, both deleted. No repository file changed.