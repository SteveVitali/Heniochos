# Review 1 — dispositions

- **Review:** `reviews/review-1.md`, REVIEW REVISE (SHA256 `8653f952772ed3645567308d1858b8544604ebc3650824092b83f9c53c405795`).
- **Recorded:** 2026-11-18T21:05:51Z, by the drafting context.
- **Every finding was applied.** Each was checked at 8467f7a, or on this machine for finding 1, before it was relied on; research record §2.4 lists the evidence. The wording follows the reviewer's own wherever it fitted.

1. **`pnpm docs` passes through to `npm docs`** (confirmed at pnpm.cjs:201615). Applied: `pnpm docs:write` and `pnpm docs:check` everywhere in both contracts. DOC.3 D1 states why a bare `pnpm docs` is never used.
2. **The backlog.** Confirmed in `check-backlog.sh` (:7–28) and orchestrate-build SKILL.md:301. Applied in the reviewer's words to DOC.3 D6 and DOC.4 D11, with an exit-0 check in DOC.3 AC9 and DOC.4 AC10, and a Facts and Load line in DOC.3.
3. **The checks cover the whole set.** Applied: the published-text scan covers the whole set by its rule, with package READMEs already scanned by `checkProjectLicence` (:47–59). The id check covers every file of the set, with T16's three texts as its one recorded exception. DOC.4's claim rules also cover `project-record.md`.
4. **README tests confirmed** at sandbox :31 (`T61`), egress :27 (`T59`), testkit :36–37 and :61, compose :12, contracts :51–52 and documents-yaml :25. Applied:
   - D5 gains the reviewer's bullet;
   - the header "holds no fenced block and moves no pinned section";
   - the Goal is reworded as asked;
   - AC7 adds the README-reading tests and the converted pins;
   - Facts and Load list the tests.
5. **Applied.** CONTRIBUTING lists the build, typecheck, test, `lint:glossary` and `docs:check` commands. No LV-11 leg, sweep or overlap scan is listed or explained. The lv11 clause is dropped from AC8, rule 3 is added to Operating clauses, and a confidentiality invariant says no public file explains the overlap scan.
6. **Confirmed:** GOVERNANCE.md:42's `HUMAN-H8` trips `\bH[1-8]\b`, and is pinned at governance.test.mjs:94. Applied: the Facts list three hits with their pins. D2's exception is GOVERNANCE.md as a whole file, and CONTRIBUTING.md:33 is fixed, not excepted. AC3 is updated to match.
7. **Applied in the second form,** per the coordinator's default for B. A critical `agent-docs` issue goes to "the row that refreshes the AGENTS.md hierarchy after this one: DOC.2 if it runs later, otherwise a coordinator-inserted `agent-docs` refresh row before DONE" (DOC.3 AC9, DOC.4 AC10). The DOC.2 note in `ledger-lines.md` §5 says the same. The wording does not depend on placement, so `147a` and `147b` need only the file names, the sequence numbers and the dependencies changed. *Revision 2: superseded.* The operator chose `147a` and `147b`, before DOC.2, which is the reviewer's first form. The coordinator-inserted refresh row is dropped, and a critical `agent-docs` issue is recorded for DOC.2, which now runs after both rows and depends on DOC.4.
8. **Applied.** The Plan extensions line carries the reviewer's sentence, and DOC.3 D1's data loader "projects T113's census join and T26's census where they hold a field, and adds only what they lack". DOC.3 Notes add an "Overlap with the round-1b extend" bullet.
9. **Applied:** the DOC.1 note in `ledger-lines.md` §5 now reads as the reviewer wrote it. The DOC.2 note is kept, and under B's default only.
10. **Confirmed:** the registry states `tier` for each kind, with 71 C0 kinds, and `hosting.negotiation.recorded` is at :253. Applied: a ref is "a kind in the contracts registry whose stated tier is C0 (`BUILD_TIER`)", the ADR gives the label regex, and AC4 adds a not-C0 fixture.
11. **Applied.** D2 says "every BM-STATUS-01 word the matrix holds… An unknown word fails" and "the platforms in every state the support statement records, read from the committed file the ADR names". The Facts list ADR-177:16–19's states, and AC2 adds an unknown-word fixture.
12. **Applied.**
    - **Sources:** spec §1.3, §1.4, the spec sections that name an adapted project (§5.5 confirmed for Temporal, DBOS and Restate) and the build's committed release-fact reads; no public page links a file that holds a HUMAN-H11 item.
    - **The landscape** moves from DOC.4's Load sources to a Facts line; the name's meaning is sourced to :21 in the claims table, not linked.
    - **FAQ q2:** "Only incumbents with a comparison row are named"; LangGraph dropped, since it is absent from spec §1.
    - **DOC.3:** Out of scope and D2's link check gain "no link, file-level included, to a file that holds one", with an AC2 fixture.
13. **Applied:** DOC.4's Load gains "Read the matrix, the API reports and the registry only through the generators and targeted greps, never whole" (81 API files confirmed).
    - **DOC.3's headroom:** `project-record.md` moves to DOC.4. DOC.3's budget is 1,290 against about 1,205, and DOC.4's 1,290 against about 1,200, about 7 % each (research record §6).
14. **Applied:** `npm_config_offline=true`, and `HTTP_PROXY`/`HTTPS_PROXY` at a closed local port, with the expected-output block held equal to the normalized output (D3, AC3).
    - **Kept, with evidence:** I added `NODE_USE_ENV_PROXY=1` "where the pinned Node line honours it (re-confirm)", and the ADR must state which paths stay open. Node's built-in fetch ignores the proxy variables unless that opt-in is honoured, so "a network read fails" cannot be claimed unconditionally (research record §5 item 24).
15. **Applied:**
    - D1: the reader writes its sentence first, then opens §1.1 and §1.2 to score.
    - D3: the reader follows three status or comparison links, and a link that does not support its sentence scores 0. AC8 records the links.
    - The ADR gives reasons for the 30- and 90-word limits and the 60-line cap. The research record §5 item 23 gives them as judgement, citing no reading-speed study, because none was read.
16. **Confirmed:** GOVERNANCE.md has no conduct role in its roster (:7–13) and handles charter changes at :22. Applied: the code of conduct states, as CONTRIBUTING's Deferred parts do, that it takes effect at the first public release gate, and ADR (b) records it as `agent-drafted` for the operator's ratification. The AC is written so that either form of point D satisfies it. *Revision 2: changed.* The operator chose the Contributor Covenant 2.1. DOC.3 copies it verbatim, with a project preface that says it takes effect at the first public release gate, CC BY 4.0 attribution, and its placeholders kept. ADR (b) records the adoption, and the approval follows T45's `licence-review@1` form. A grant precondition applies (research record §2.5).
17. **Applied:**
    - the set rule adds "every Markdown file under `examples/`", with an AC2 fixture;
    - the index's Reference reads "`llms.txt` for coding agents", with no AGENTS.md link;
    - DOC.4 now names `docs/README.md` as the coordinator's living file (its :10).
    - **Further, consistent with that ownership:** DOC.3 drafts the one `docs/README.md` row for the coordinator, never edits it, and AC4 checks the draft.
18. **Applied:** HUMAN-H11 gets no P row. AC6 shows that no file states the record is published or publishable, and DOC.3 D6 gives the reasons. Research record §5 item 8 is corrected.

## The operator's points

Each is kept as a marked open question in both contracts' Notes, with the coordinator's default.

- **A, the word `agent`.** Default: the allowed forms. Option: the ADR-039 target-set route. Research record §5 item 4, its §8, and DOC.4's Notes are corrected: no spec amendment is needed.
- **B, placement.** Default: `148a` and `148b`, with finding 7's second form. Placement-dependent text is confined to the headers, one Goal sentence, and `ledger-lines.md`'s placement note.
- **C, scope.** Default: two rows, with the launch drafts kept.
- **D, the conduct text.** Either form satisfies DOC.3 D4 and AC5. The default is (a), project-written.
- **E, changes after acceptance.** Default: accepted. DOC.3 AC10 and DOC.4 AC11 record each row's own `pnpm lv11` run as the control for the changed `arch-109` and `plat-600.project-licence` inputs.
- **F, the publication view.** Routed to HUMAN-H11 and the operator. The prominence and wording of DOC.4's "How it was built" and FAQ `built` are left open, with the drafted text as the default.

## Revision 2

Recorded 2026-11-18T21:38:51Z, on the operator's answers of 2026-11-18, as the coordinator relayed them verbatim.

- **B, "Just before DOC.2 (Recommended)".**
  - **Rows.** The rows are `147a_DOC.3__public-docs-foundation.md` and `147b_DOC.4__landing-readme.md`, with their sequences set to `147a` and `147b of 148`.
  - **Dependencies.** DOC.3 depends on DOC.1 only.
  - **Text.** The Goal sentences of both contracts are replaced, and so are DOC.3's Facts and Load lines on DOC.2.
  - **The AGENTS.md hierarchy.** Each contract's critical `agent-docs` issue now goes to DOC.2, and finding 7's coordinator-inserted row is dropped.
  - **The DOC.2 note.** In `ledger-lines.md` §5, it says DOC.3 and DOC.4 run before DOC.2, that DOC.2 depends on DOC.4, and that its refresh covers their commands, `.github/` files and docs index. The DOC.1 note is unchanged, as finding 9 gave it.
- **D, "Contributor Covenant 2.1 (Recommended)".**
  - **The text.** DOC.3 copies the 2.1 text verbatim from the pinned commit `e0324b3cc9df5f3a62b6027157d8c2da5e0f6d68`, with the body's SHA256, a preface, and CC BY 4.0 attribution. Its placeholders stay.
  - **The record.** The approval is recorded as T45's `licence-review@1` records were, with ADR (b) as the fallback if `artifactScope` cannot name a repository document. The GATE DECISIONS row is drafted in `ledger-lines.md` §3a.
  - **Two consequences.** The published-text provenance rule gains one recorded exception, for the Covenant's own "inspired by" attribution. One new P row records the conduct contact and enforcement roles, which no existing row defers.
  - **New point: the grant.** No file read at the pinned commit states the CC BY 4.0 grant. The repository's only licence file is the Hippocratic License 3.0. So the copy waits for the authors' own statement, supplied by the coordinator (research record §2.5).
  - **Still open:** whether conduct contacts join HUMAN-H9.
- **F, "Not mentioned".** DOC.4's "How it was built" section and FAQ `built` are removed, so the list holds 20 questions. FAQ `cost` is reworded. `project-record.md` may link the build record as a record, without framing the process, and the launch drafts follow the README.
- **A, open.** Both options are recorded. The switch is one line in DOC.3's ADR, plus DOC.4's pitch wording.
- **C and E.** Revision 1's defaults are kept.
- **Sizes.**
  - DOC.3: 1,290 against about 1,215 authored lines. The verbatim 83-line Covenant body is counted apart, as copied text.
  - DOC.4: 1,290 against about 1,185.
