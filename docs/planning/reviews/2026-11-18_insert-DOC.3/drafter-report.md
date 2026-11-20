DRAFT-READY DOC.3. I propose a split: DOC.3 at 148a and DOC.4 at 148b. As one ticket it comes to about 2,300 counted lines, which won't fit one subagent run, so both halves are drafted.

Files, in `/Users/stevenvitali/Heniochos/docs/planning/work/BUILD/inserts/DOC.3/`:
- `148a_DOC.3__public-docs-foundation.md` — `b0c68d64ef6ec4f200a39b772990b7ebc5f5acb45139b011fd29988abfda4695`
- `148b_DOC.4__landing-readme.md` — `7f7380f6f95e6b945a27450bf7412bf4dac9b01da91faef51a786093e10ee354`
- `research.md` — `de8782625c943959adef1fa318255f17948645ba285c17ddcc929c80427e576d`
- `ledger-lines.md` — `9e0a462bd2b310a15f2bc3c0408056be988d27c3da78724d2f57781c7842db0d`

**Slugs and budgets:** `public-docs-foundation` 1,250 lines and `landing-readme` 1,200 (estimated 1,220 and 1,090; generated blocks excluded). The validator's grammar accepts `148a`/`148b` and `DOC.3`/`DOC.4`, and dependencies point backward. A scratch copy of 8467f7a's build memory with both rows added passes `check-build-memory.sh` with 0 violations.

**DOC.3 ACs:** AC1 public docs set defined by rule, data loader, generated blocks · AC2 offline link/anchor/build-process-id checks with fixtures · AC3 glossary lint (ADR amending ADR-039, one exception) and published-text scan reach the set · AC4 Diátaxis index mapped onto U6 §3.2, every C0 README within 2 links · AC5 CODE_OF_CONDUCT, SUPPORT, 3 issue forms, `config.yml` with no contact links, PR template · AC6 HUMAN rows honoured (agentic) · AC7 generated package headers, no ticket ids in prose · AC8 CONTRIBUTING commands verified · AC9 claims table and detectors, no AGENTS.md edits (agentic) · AC10 gate · live-read · universal.

**DOC.4 ACs:** AC1 README section order, pitch ≤30 and first paragraph ≤90 words, no badges or logo · AC2 status block generated from COVERAGE_MATRIX, the closure, gate readouts and support statement · AC3 quickstart: static checks, run lines executed offline · AC4 three or more Mermaid diagrams whose refs resolve to packages, kinds, exports and spec anchors, plus a structural check and an "In words:" text · AC5 comparison structure (non-empty "behind", source, as-of date) · AC6 comparison and FAQ agree with sources (agentic) · AC7 FAQ covers 21 reader questions · AC8 cold read: every dimension ≥2, honesty 3, total ≥15/18, at most 3 rounds (agentic) · AC9 unposted launch drafts in a gitignored path · AC10 records and boundaries · AC11 gate · live-read · universal.

**Read:** 25 GET requests on 2026-11-18, one of which returned 404.
- Comparables: mastra, vercel/ai, openai-agents-js, cloudflare/agents, pi, temporalio/sdk-typescript, restate, dbos-transact-ts, sandbox-runtime, E2B, codex, OpenHands, uv, fastapi, vite.
- Norms: GitHub's guidance on community-health files, READMEs, diagrams and issue/PR templates; opensource.guide; Diátaxis (home page and compass); Show HN guidelines.

**HUMAN dependencies:**
- **H8:** no name or trademark claim, no logo; cites D-T16-6.
- **H9:** no contact, reporting route, maintainer or conduct contact; SECURITY.md unchanged; cites D-T16-5.
- **H11:** the purge items are never quoted or line-linked; DOC.3 opens a new P row.
- **H16:** the DCO section is unchanged and the PR template claims no enforcement; cites D-T16-4.
- **H10** (deployment claims) and **H12** (signed releases) are also honoured, in DOC.4.

**Spec rows cited:** REQ-DX-600, -605 to -611, -614, -615, -618, -621 to -625; REQ-PLAT-600 to -603, -623, -624; REQ-ARCH-109, -114, -1203, -1210, -1502; REQ-POS-120, -521, -1400, -1402, -1403; REQ-SCOPE-102, -104, -208; OBS-U6-001.

**To decide:**
1. Insert both rows, or re-scope to one ticket.
2. No spec row covers a landing README, code of conduct, SUPPORT, templates or a comparison page. The insert rests on the operator's request; a spec amendment is optional.
3. The glossary bans bare "agent", and the pitch keeps to the allowed forms. Allowing the bare word on the landing page is an operator or spec decision.
4. D-T16-4, -5 and -6 already exist, so the new tickets must not open new P rows for H8, H9 or H16: a second deferral of the same obligation stops the chain.
5. Conduct contacts are not on H9's checklist. Copying the Contributor Covenant needs a licence review (GitHub reports its licence as `NOASSERTION`).
6. DOC.1 and DOC.2 each need a dated amendment note: the root README gap goes to DOC.4, and DOC.2 is no longer the last row. Both are drafted in `ledger-lines.md` §5.
7. The root `AGENTS.md` and the last line of `docs/README.md` carry internal and confidentiality wording that a public reader will see. I've flagged them for H11/Q-61.
8. Commit `research.md` at `docs/planning/reviews/2026-11-18_insert-DOC.3/`, the path both contracts cite. The scratch directory is deleted.

harness: claude-code/claude-opus-5-5/xhigh
## r2 — 2026-11-20T02:21:34Z

DRAFT-READY DOC.3 (r2). This revision re-reads the repository at be015b1 (T67's close) and applies the operator's answers received 2026-11-20T00:36:10Z. The validator, run on a scratch copy of be015b1 with both rows added and DOC.2 depending on DOC.4, exits 0 with no violations. None of its warnings involves DOC.3 or DOC.4.

Every file in this directory, by SHA256:
- `147a_DOC.3__public-docs-foundation.md` `1f5a109aeac5fab15291e882531464812ead57d1c2df4448596275bd5d9e0ba6` (changed)
- `147b_DOC.4__landing-readme.md` `8e210597b025d67ec2dff553139b708d19136c84cd6a2e31b5eb9b8fd070b19d` (changed)
- `research.md` `6e5891a5219d05ea0982991fca1780a01c92a54f312151be4f7f7ce6b481d5b2` (changed)
- `ledger-lines.md` `840a5cb9f9860762078769298a81943f431b7758b425ac8b3127f4e69ecaca90` (changed)
- `repo-description-report.md` `6a7f50c9143ea6e03664e14ce63a7b72c694665c34e9a0acc1137b56bb019774` (not the drafter's; unchanged)
- `repo-descriptions.json` `9a718a1dd41f64c608620515cd101115d0bc8f7fa7f6b3d2b9f95e5e9d84c5b1` (not the drafter's; unchanged)
- `reviews/review-1.md` `8653f952772ed3645567308d1858b8544604ebc3650824092b83f9c53c405795` (unchanged)
- `reviews/review-1-dispositions.md` `d5b9977b4dd10ef247e8a885682eb68d58732bca46b69bf5064c36a4fe8f30ee` (unchanged; not edited, as instructed)
- `drafter-report.md`: this file. It cannot list its own hash.

How each answer was applied:
- **Answer 1, "Allow in public prose (Recommended)"** (A2-02, REQ-ARCH-109).
  - **DOC.3.** Deliverable 2 adds a per-surface `bare-agent` allowance on the root README and the public documentation pages only: the docs index tree, `docs/contributing/`, and T113's and T114's pages. It adds a first-use rule (`glossary.agent-first-use-unqualified`), both in the ADR amending ADR-039. Package READMEs, API identifiers, community files, `.github/` and `examples/` keep the ban, and AC3 tests that a package README still fails. Every other form is unchanged.
  - **DOC.4.** The pitch and pages may say "agent" or "AI agent", qualified on first use. The "open question A" wording is removed.
- **Answer 2, "Adopt by reference (Recommended)".**
  - **The file.** CODE_OF_CONDUCT.md becomes a short project-written file: the takes-effect preface, the adoption of the Contributor Covenant 2.1, the link to its canonical text, and the project's own reporting and enforcement sections with placeholders.
  - **Removed:** the verbatim copy, the pinned bytes, the grant precondition, the provenance exception, the licence-review record and the vendored-body exclusion. The P row for the conduct contact and enforcement roles stays.

Sizes, re-estimated in research §6: DOC.3 1,290 against about 1,225, and DOC.4 1,290 against about 1,190.

## r3 — 2026-11-20T03:17:08Z

DRAFT-READY DOC.3 (r3). This round applies review 2 (REVISE; all twelve findings accepted by DOC.3 ruling 2) and the operator's addendum-1 answers, received 2026-11-20T03:04:40Z. Facts were re-read at be015b1. The validator, run on a scratch copy of be015b1 with both rows, DOC.2 depending on DOC.4 and an appended HUMAN-H9 note, exits 0 with no violations. Its 13 warnings are the existing ones, none on these rows.

Every file in this directory, by SHA256:
- `147a_DOC.3__public-docs-foundation.md` `f94dabd65f5bc09d8b6f5bb2bc83d573d4a01dfc80212540b3862523ccd60583` (changed)
- `147b_DOC.4__landing-readme.md` `b8b283df470a81b11eeedded5ae7dd7ac551b3c5d764113867e183d0f97096e6` (changed)
- `research.md` `0edd7fe9fcce59929e90c8ce86384aed4e6935d9597ad90e176b1779897eb719` (changed)
- `ledger-lines.md` `120436fbebf02603fa0ea0a2f6aa436ab0822ca3b9ea261152a987cfc86487f7` (changed)
- `repo-description-report.md` `6a7f50c9143ea6e03664e14ce63a7b72c694665c34e9a0acc1137b56bb019774`, unchanged
- `repo-descriptions.json` `9a718a1dd41f64c608620515cd101115d0bc8f7fa7f6b3d2b9f95e5e9d84c5b1`, unchanged
- `reviews/drafter-return-2.md` `20ae268dfd4737c6ee2ce878199be651da76f657769756177a01c817aa9a03c2`, unchanged and not mine
- `reviews/review-1-dispositions.md` `d5b9977b4dd10ef247e8a885682eb68d58732bca46b69bf5064c36a4fe8f30ee`, unchanged
- `reviews/review-1.md` `8653f952772ed3645567308d1858b8544604ebc3650824092b83f9c53c405795`, unchanged
- `reviews/review-2.md` `5d4d088a995ff763bcdfea6ea7fa1980cf2a06834e80fa3e0d8a0ec6da63333b`, unchanged
- `drafter-report.md`: this file, which cannot list its own hash.

Review 2 dispositions, one line each. All are applied; `reviews/` is not edited, so they are recorded here.
1. `ledger-lines.md` §3a no longer drafts answer 1's row. It opens with the review's sentence, that the row is Amendment 2's and is written at T77's close.
2. §3a now holds rows for the 2026-11-18 answers B, D and F, each verbatim with the "retro:" clause, before the 2026-11-20 rows. D's consequence is the review's text, and revision 2's verbatim-copy row is not written. Answer A is listed in research §8 as resolved by answer 1.
3. Every answer cell ends "(Claude Code AskUserQuestion, received <receipt time>)".
4. DOC.3 deliverable 2 now carries the review's first-use rule text, and AC3 gains its three fixtures ("## Agents" first, "multi-agent" first, and "AI" wrapped onto the next line). DOC.4's facts follow.
5. DOC.3 deliverable 1 gains the definition of the docs index tree. No `packages/` or `examples/` file is a documentation page.
6. AC9 and the internal-record clause in Out of scope now allow the build records this ticket writes or appends, and the HUMAN-H9 note.
7. The id exception is narrowed to the `HUMAN-H<k>` tokens at CONTRIBUTING.md:17, GOVERNANCE.md:3 and :42, and SECURITY.md:5. The glossary exception is narrowed to GOVERNANCE.md :32 (`bare-runtime`) and :42 (`unqualified-id`). Both were re-confirmed at be015b1.
8. DOC.4 deliverables 1 and 2 name gates by their spec names, and a HUMAN wait is stated in words. AC1 mutates a `GATE-G1` into prose.
9. Both size lines say "read at up to 1.75× from T66 on; estimated in formatted lines". DOC.3 is about 1,625 and DOC.4 about 1,655, against about 2,257 (research §6).
10. The PHASE LOG lines say "PR stacked (opened by the coordinator at landing)". They are 1,069 and 1,074 bytes.
11. `ledger-lines.md` §5 says DOC.2's `Depends on:` becomes DOC.4, with the note recording why.
12. DOC.4 deliverable 1 now opens with the pitch, then the "In code" block (at most 25 lines, byte-equal to the quickstart's example file, compiled by T113's snippet runner), then a one-line status. The full status block moves after "How it works". The rubric's D4 "3" now needs the code shown first, and AC1 checks the block.

Addendum-1 answers:
- **4, "Stay on 2.1".** CODE_OF_CONDUCT.md adopts the Contributor Covenant 2.1 by reference and never 3.0.
- **5, "Fold into HUMAN-H9".** DOC.3 appends a dated note to the H9 marker. The separate P row is dropped: it was never written, so DEFERRALS stays append-only, and the claim is cited under D-T16-5.
- **6, the description.** DOC.4 proposes none. Its final check states the live description, which the coordinator supplies by a `gh api` GET so that the worker stays offline, and checks that its first "agent" is qualified.
- **7, "make sure they're gitignored".** DOC.4's drafts live only under `.launch-drafts/`, which it adds to `.gitignore`. A check uses `git check-ignore` and `git ls-files`. The PR body gives the path and SHA256s, never the text.

## r4 — 2026-11-20T03:47:53Z

DRAFT-READY DOC.3 (r4). This round applies review 3 (REVISE; all twelve findings accepted by DOC.3 ruling 3) and the operator's addendum-2 answers, received 2026-11-20T03:41:07Z: "Accept, with reruns (Recommended)" and "No links into docs/build". Facts were re-read at be015b1. The validator, run on a scratch copy of be015b1 with both rows, DOC.2 depending on DOC.4 and the HUMAN-H9 note, exits 0 with no violations. Its 13 warnings are the existing ones, none on these rows.

Every file in this directory, by SHA256:
- `147a_DOC.3__public-docs-foundation.md` `858e62bd8bc1248ab2311be907097b1bcb57ac5a2f1fa38befdd9abbab5f26f7` (changed)
- `147b_DOC.4__landing-readme.md` `8c0c223154ebd4c7f8ae335a2a5242ba0dd47aad2cba6b9783c916322947178e` (changed)
- `research.md` `ef95fdc1eea35c5a9d58d66535566c5bed1d69fb5d79c55e93aafb0530e0c898` (changed)
- `ledger-lines.md` `b56fc611306c3594ddd06a1b0e0b1f4ca71ebf56822ec17758f14c233d590b49` (changed)
- `repo-description-report.md` `6a7f50c9143ea6e03664e14ce63a7b72c694665c34e9a0acc1137b56bb019774`, unchanged
- `repo-descriptions.json` `9a718a1dd41f64c608620515cd101115d0bc8f7fa7f6b3d2b9f95e5e9d84c5b1`, unchanged
- `reviews/drafter-return-2.md` `20ae268dfd4737c6ee2ce878199be651da76f657769756177a01c817aa9a03c2`, unchanged
- `reviews/drafter-return-3.md` `8beeae24374155993fc747ce7504642b82b3d99192ad4a68e9807d4674fd002c`, unchanged
- `reviews/review-1-dispositions.md` `d5b9977b4dd10ef247e8a885682eb68d58732bca46b69bf5064c36a4fe8f30ee`, unchanged
- `reviews/review-1.md` `8653f952772ed3645567308d1858b8544604ebc3650824092b83f9c53c405795`, unchanged
- `reviews/review-2.md` `5d4d088a995ff763bcdfea6ea7fa1980cf2a06834e80fa3e0d8a0ec6da63333b`, unchanged
- `reviews/review-3.md` `158919b031e2cc0d76ed2dd965de78636d921544cc0b847a99fb4ca9278150fe`, unchanged
- `drafter-report.md`: this file, which cannot list its own hash.

Review 3 dispositions, one line each. All are applied.
1. DOC.3 quotes R01b's current parenthesis, "(the build's glossary-lint target-set ADR and any ADR that amends it)", and adds "; at be015b1 that ADR is ADR-039".
2. The id exception now says `governance.test.mjs` pins three of the tokens (:61, :122, :161), and GOVERNANCE.md:3 is excepted because GOVERNANCE.md is not edited. The research record's item 31 says the same.
3. Package README titles are code spans (# `@heniochos/<name>`), and so are the header's link texts.
4. The qualifier match is case-insensitive. DOC.4 deliverable 4 adds "**Words.**": Mermaid labels are read as prose by the glossary lint and counted by the first-use rule.
5. CONTRIBUTING's "Documentation" section writes the word in a code span.
6. DOC.3 deliverable 2 adds the plan-time run over T113's and T114's pages and references. A finding in generated output is fixed in its generator or routed to the coordinator, and research §6 carries a 100-line allowance.
7. CODE_OF_CONDUCT's own sections never restate the Covenant's guidelines or impact ladder.
8. DOC.4's "In code" block uses a marked region if Path A's file is over 25 lines, and the whole file still compiles.
9. The drafts' claim and `docs/build/` run is a separate command recorded in the run ledger, and `pnpm docs:check` reads tracked files only.
10. `ledger-lines.md` §3a adds the supersede-not-edit sentence, DOC.3's internal-record list adds "any DEFERRALS row it appends", and the 2026-11-18 channel is confirmed (received 2026-11-18T21:29:50.824Z).
11. Residue fixed: item 26 ends "(r3: no P row; item 32)"; §9 no longer lists the Covenant's text as unexamined; the size lines match §6; §1 marks its cut with […].
12. DOC.4 deliverable 2 adds a plain-words legend under the status block, the one-line summary uses only legend words, and the rubric's D3 "3" needs each status word understood from the legend alone.

Addendum-2 answers:
- **8, E: "Accept, with reruns".** Each row's own `pnpm lv11` run is the recorded control, and nothing else is reopened. It has its own GATE row.
- **9, F's links: "No links into docs/build".**
  - **The rule.** No public file links into `docs/build/`, and DOC.3's link check enforces it (`docs.public.build-record-link`, with AC2 fixtures).
  - **The status block.** Its generator reads no `docs/build/` file and cites only spec anchors, test and kit files and the published live-leg evidence the spec names. The verdict counts leave the README.
  - **`project-record.md`** now holds one plain paragraph, the spec's reading route and the ADR index.
  - It has its own GATE row.

Sizes in formatted lines (research §6), against about 2,257 (1.75 × 1,290): DOC.3 about 1,795 and DOC.4 about 1,705.

## r5 — 2026-11-20T04:36:12Z

DRAFT-READY DOC.3 (r5). This round applies review 4 (REVISE; all ten findings accepted by DOC.3 ruling 4) and the operator's addendum-3 answer, received 2026-11-20T04:30:23Z: "Show \"pending\" (Recommended)". Facts were re-read at be015b1. The validator, run on a scratch copy of be015b1 with both rows, DOC.2 depending on DOC.4 and the HUMAN-H9 note, exits 0 with no violations. Its 13 warnings are the existing ones, none on these rows.

Every file in this directory, by SHA256:
- `147a_DOC.3__public-docs-foundation.md` `40deb151f4c1d7109875d9d464fa69fa68df56789d6ba28f1090ae084f94dfa9` (changed)
- `147b_DOC.4__landing-readme.md` `6eee6702dd056ef240a3f6189a579c0548af8910ee531d5cd72a14ea3aacb61b` (changed)
- `research.md` `769f5c548c683a80f3640900eba42221fc2b8edd92fca97db47da0d7bcc8ca6c` (changed)
- `ledger-lines.md` `440251c5c393f9b9cd22ce0b83af653c8cea316ccfb63a8df5ef38d610a0081a` (changed)
- `repo-description-report.md` `6a7f50c9143ea6e03664e14ce63a7b72c694665c34e9a0acc1137b56bb019774`, unchanged
- `repo-descriptions.json` `9a718a1dd41f64c608620515cd101115d0bc8f7fa7f6b3d2b9f95e5e9d84c5b1`, unchanged
- `reviews/drafter-return-2.md` `20ae268dfd4737c6ee2ce878199be651da76f657769756177a01c817aa9a03c2`, unchanged
- `reviews/drafter-return-3.md` `8beeae24374155993fc747ce7504642b82b3d99192ad4a68e9807d4674fd002c`, unchanged
- `reviews/review-1-dispositions.md` `d5b9977b4dd10ef247e8a885682eb68d58732bca46b69bf5064c36a4fe8f30ee`, unchanged
- `reviews/review-1.md` `8653f952772ed3645567308d1858b8544604ebc3650824092b83f9c53c405795`, unchanged
- `reviews/review-2.md` `5d4d088a995ff763bcdfea6ea7fa1980cf2a06834e80fa3e0d8a0ec6da63333b`, unchanged
- `reviews/review-3.md` `158919b031e2cc0d76ed2dd965de78636d921544cc0b847a99fb4ca9278150fe`, unchanged
- `reviews/review-4.md` `76549e00ed6f96ade89d09013d5ec96d34322a73287dbb3c00b90b8c1542cfd1`, unchanged
- `drafter-report.md`: this file, which cannot list its own hash.

Review 4 dispositions, one line each. All are applied.
1. DOC.4's Facts gain the `ConformanceReport` sentence. The generator passes no leg evidence, so macOS 14.4 arm64 reads `pending`.
   - The one-line summary names "the sandbox's target platform, macOS 14.4 arm64 (REQ-ARCH-1203)".
   - The L2 cell never says "claimed".
   - The live line says results are not published on these pages, and that each release publishes its conformance reports (REQ-KRN-227).
   - The legend defines `pending`.
2. No "status from the build record" wording remains:
   - DOC.4's title, Goal and consumed list (spec §3.10 replaces BM-VERDICT-01 and BM-STATUS-01);
   - DOC.3 :26 and :227;
   - `ledger-lines.md`'s chain row, Plan extensions line and PHASE LOG line.
3. The F row of 2026-11-18 gains "that link reading is superseded by the 2026-11-20T03:41:07Z row". Research N4 and item 10 are marked superseded.
4. The `docs/build/` check reads inline links and images, reference definitions, HTML `href`/`src` and autolinks. It resolves relative targets, and checks URL paths and directory links. AC2 gains the four fixtures.
5. The DOC.1 note gains the "No links into docs/build" sentence. DOC.3 D5 replaces an earlier `docs/build/` link with its spec anchor or test file, or routes it.
6. DOC.4's ADR list gains "the Mermaid label extraction the glossary lint reads", and AC4 gains the two label fixtures.
7. DOC.3 D5: moving an id into a code span is not a fix.
8. DOC.4 deliverable 10 and § Notes name the coordinator's step: the term-list content grep over `.launch-drafts/` by path, locations only, recorded at landing.
9. DOC.4 deliverable 3's expected output shows one effect decided `deny`, recorded before dispatch, and the ledger read back, where Path A or a landed example does so. Otherwise the run ledger records the gap.
10. DOC.3 now says CONTRIBUTING.md "names" `style.md` (:39, a code span). DOC.4 may add the two marker comments to the example file.

Addendum 3 (answer 10): its GATE row is in §3a, verbatim, with its channel and receipt time, and the decisions file's `\"` escapes are kept. The operator declined "Track a status copy".

Sizes are unchanged in substance. DOC.3 is about 1,795 and DOC.4 about 1,705 formatted lines, against about 2,257. The r5 changes are a few lines in each.

## r6 — 2026-11-20T06:09:56Z

DRAFT-READY DOC.3 (r6). This round applies review 5 (REVISE; all twelve findings accepted by DOC.3 ruling 5, each as worded) and the operator's addendum-4 answer, received 2026-11-20T06:06:04Z: "Yes, with a record (Recommended)". The validator, run on a scratch copy of be015b1 with both rows, DOC.2 depending on DOC.4 and the HUMAN-H9 note, exits 0 with no violations. Its 13 warnings are the existing ones, none on these rows.

Every file in this directory, by SHA256:
- `147a_DOC.3__public-docs-foundation.md` `c5aba1e4011a9ace87c856a3899e692e50cecbcdb05496527c2cb59402935bcb` (changed)
- `147b_DOC.4__landing-readme.md` `124e731fd5ca6f632522fd137dfa3ef79caef6f028828b6e23b3d174f5cae6be` (changed)
- `research.md` `b3addd7cbd011ef9ea62d63931f0000d84011ffd34cc931b6ea543318e23de56` (changed)
- `ledger-lines.md` `153ac5eabc83161bc5c0a1c8c72f261c03f7d0d3c85c1fc25a49f15a5b1a8bff` (changed)
- `repo-description-report.md` `6a7f50c9143ea6e03664e14ce63a7b72c694665c34e9a0acc1137b56bb019774`, unchanged
- `repo-descriptions.json` `9a718a1dd41f64c608620515cd101115d0bc8f7fa7f6b3d2b9f95e5e9d84c5b1`, unchanged
- `reviews/drafter-return-2.md` `20ae268dfd4737c6ee2ce878199be651da76f657769756177a01c817aa9a03c2`, unchanged
- `reviews/drafter-return-3.md` `8beeae24374155993fc747ce7504642b82b3d99192ad4a68e9807d4674fd002c`, unchanged
- `reviews/drafter-return-5.md` `3b6526874b1d578856ac61cd4d6d240bf99b049a9064c7c2fd53b618601a4350`, unchanged
- `reviews/review-1-dispositions.md` `d5b9977b4dd10ef247e8a885682eb68d58732bca46b69bf5064c36a4fe8f30ee`, unchanged
- `reviews/review-1.md` `8653f952772ed3645567308d1858b8544604ebc3650824092b83f9c53c405795`, unchanged
- `reviews/review-2.md` `5d4d088a995ff763bcdfea6ea7fa1980cf2a06834e80fa3e0d8a0ec6da63333b`, unchanged
- `reviews/review-3.md` `158919b031e2cc0d76ed2dd965de78636d921544cc0b847a99fb4ca9278150fe`, unchanged
- `reviews/review-4.md` `76549e00ed6f96ade89d09013d5ec96d34322a73287dbb3c00b90b8c1542cfd1`, unchanged
- `reviews/review-5.md` `30abf19da988d608cc78687baf81a2414be883063d8d2125e201fa0562021758`, unchanged
- `drafter-report.md`: this file, which cannot list its own hash.

Review 5 dispositions, one line each. All are applied as worded.
1. DOC.4 deliverable 3: where the sandbox refuses the platform (`os_unsupported`, `helper_missing`), the test records `not-run`. On macOS 14.4 arm64 it runs whether the entry reads `claimed` or `pending`, and its pass is fixture evidence that changes no status word.
2. `ledger-lines.md` OPEN FINDINGS: "its status from spec and test evidence".
3. DOC.4 deliverable 11's ADR: its revisit trigger is the first release that publishes `ConformanceReport`s (REQ-KRN-227), and its BACKLOG row names that release as the landing.
4. DOC.4's parts map: the ADR may fold `contracts`'s and `sdk`'s edges into one legend line each.
5. The legend's `pending` entry: "`pending`: no published conformance report records this platform's live leg (LV-03) yet". Research item 37 follows.
6. The drafts' separate command adds `scanPublishedText`.
7. DOC.3's first-use rule: code spans, fenced blocks, comments, URLs and link targets are blanked, and a whitespace run counts as one space.
8. The D and description GATE rows open "recorder's reading: ". §3a gains the 48-hour `retro:` sentence (layout R2).
9. DOC.4 AC1: "or to its marked region".
10. The DOC.1 note: "no public file it edits".
11. DOC.3's link check: "autolinks, bare URLs included". DOC.4's Mermaid labels are read by DOC.3's build-process-id check too.
12. research.md: "names `style.md`", and the status-placement sentence is corrected. DOC.4: Cloudflare Agents is plain text, and "the layer its evidence holds".

Addendum 4 (answer 11): both contracts' gate sections and § Notes now say each run ledger lists every changed LV-13 input with its SHA256 before and after, that T113's offline snippet run is the recorded control, and that GATE-LIVE-1 is not reopened. Its GATE row is in §3a, verbatim, with its channel and receipt time (06:06:04.295Z).

DOC.4's § Notes also put the coordinator's term-list step back after the operator's points, where r5 had split that list. Sizes are unchanged: DOC.3 about 1,795 and DOC.4 about 1,705 formatted lines, against about 2,257.

## r7 — 2026-11-20T06:25:40Z

DRAFT-READY DOC.3 (r7). Review 6 returned REVIEW CLEAN with two advisory findings. Ruling 6 accepts both, and each is applied in its own words to DOC.3, with nothing else changed:
1. The `docs/build/` link check fails when the resolved path, or any URL's path, "is `docs/build` or lies under it, or any URL's path holds the segments `docs/build`".
2. The index deliverable gains "If that root is `docs/` itself, the index goes to `docs/guide/README.md`, and the ADR records why." It sits after the sentence that names T113's docs root.

Every file in this directory, by SHA256. Only `147a_DOC.3__public-docs-foundation.md` changed in r7; this file cannot list its own hash.
- `147a_DOC.3__public-docs-foundation.md` `bec9f7869c736e3538f126ba75fd336f86674c14a9a3f0a8aaf65c12ca07d32b`
- `147b_DOC.4__landing-readme.md` `124e731fd5ca6f632522fd137dfa3ef79caef6f028828b6e23b3d174f5cae6be`
- `research.md` `b3addd7cbd011ef9ea62d63931f0000d84011ffd34cc931b6ea543318e23de56`
- `ledger-lines.md` `153ac5eabc83161bc5c0a1c8c72f261c03f7d0d3c85c1fc25a49f15a5b1a8bff`
- `repo-description-report.md` `6a7f50c9143ea6e03664e14ce63a7b72c694665c34e9a0acc1137b56bb019774`
- `repo-descriptions.json` `9a718a1dd41f64c608620515cd101115d0bc8f7fa7f6b3d2b9f95e5e9d84c5b1`
- `reviews/drafter-return-2.md` `20ae268dfd4737c6ee2ce878199be651da76f657769756177a01c817aa9a03c2`
- `reviews/drafter-return-3.md` `8beeae24374155993fc747ce7504642b82b3d99192ad4a68e9807d4674fd002c`
- `reviews/drafter-return-5.md` `3b6526874b1d578856ac61cd4d6d240bf99b049a9064c7c2fd53b618601a4350`
- `reviews/drafter-return-6.md` `ee4324c1c78ecf0fbb16152c0f1f0a2b3c5cd1be90521616d1516b244d7abc75`
- `reviews/review-1-dispositions.md` `d5b9977b4dd10ef247e8a885682eb68d58732bca46b69bf5064c36a4fe8f30ee`
- `reviews/review-1.md` `8653f952772ed3645567308d1858b8544604ebc3650824092b83f9c53c405795`
- `reviews/review-2.md` `5d4d088a995ff763bcdfea6ea7fa1980cf2a06834e80fa3e0d8a0ec6da63333b`
- `reviews/review-3.md` `158919b031e2cc0d76ed2dd965de78636d921544cc0b847a99fb4ca9278150fe`
- `reviews/review-4.md` `76549e00ed6f96ade89d09013d5ec96d34322a73287dbb3c00b90b8c1542cfd1`
- `reviews/review-5.md` `30abf19da988d608cc78687baf81a2414be883063d8d2125e201fa0562021758`
- `reviews/review-6.md` `53f29cf1cb1f13fdd776bff03a45511e04fdbd8e4e9d13d6f497ff01b953a5fd`
