# DOC.0: drafter notes

First drafted from the repository at c7fb5b9d (T94n.4b's insert, on T94n.4a's close). Revised under ruling 2 from `r1-applied/` (review 1 applied word for word), reading at 848e39a5 (T94n.4b's close). Every read was one file at a time, with `git -C /Users/stevenvitali/Heniochos show <commit>:<path>`, `ls-tree` and `grep`, plus one `archive` per validator run.
- **Work files re-hashed before reading, each matching:**
  - first draft: the START `2026-12-07-DOC.0-drafter-start.txt` (`add6a811…a1f9`), addendum 27 (`3e50adb7…9d3`) and the operator's decisions (`5d44199c…7797`), re-hashed again at 2026-12-07T17:52:33Z;
  - revision, at 2026-12-07T18:36Z: ruling 2 (`f28d6b57…1db279`), review 1 (`c83e322a…5c590c`), ruling 1 (`3dbdb5ed…98bc`), addendum 28's file (`3f2885bd…9e37`), the pattern file (`402b1962…0536`, mode 444, never printed), and the three `r1-applied/` drafts, equal to the working files (`f313c024…43b3`, `a0cdc474…dcc5`, `8f902ae7…416f`).
- **Not opened:** the example repositories addendum 27 names, `.env`, `local-only-docs/` and the term list. `round-1/` and `r1-applied/` were only hashed. No file under the build worktree was opened, and no git command ran there.
- **No network, build, test or install.** Python ran as `python3 -I -B`.

## 1. The choices

1. **The slug is `open-source-front-door`, as the START proposed.** It names the ticket's job (the files a visitor meets first), and no better short name fit.
2. **The README is provisional and plain.** It has what Heniochos is, its design aims as the conjunction, what it is for (each item labelled "core" or "later"), an early honest status, the packages by layer, a repository map, where to start, community, and licence and name. It has no badge, image, diagram, quickstart, comparison or FAQ: each is DOC.4's, and each needs the finished product.
3. **The status block is built from facts that hold until an operator act.** Those facts are nothing released or published, versions below 1.0, live results pending the first release's conformance reports (answer 10), and the §3.7 platform plan. The one fact an ordinary ticket could falsify, the packages' `private` flag and versions, is held by a test. The source being public is the operator's act already made; the block says only that the source is public and pre-release (ruling 2, point 7).
4. **The README says "AI agent" on first use, directly under A2-02.** No lint allowance is brought forward. The new test checks the first-use rule on the README and keeps the ban everywhere else.
5. **The code of conduct is DOC.3's file, landed early, with a new preface.** The HUMAN-H9 note moves with it. The placeholders use GOVERNANCE.md's "not yet named" form, so the file is true as it reads, and item 42 confirms it. The preface says the code takes effect once a reporting contact is named and asks everyone to follow it meanwhile (ruling 2, point 8).
6. **Four issue forms, not three, each with one label.** DOC.3's three (bug, feature request, docs) plus the START's question form. The feature form is labelled "Feature or design proposal" and points at GOVERNANCE.md's seven-day rule for public proposals. Each carries the one existing label that fits (`bug`, `enhancement`, `question`, `documentation`).
7. **`config.yml` disables blank issues and has one contact link, to GitHub's private vulnerability reporting** (item 41; ruling 2, point 2). The first draft had none, because no private route existed. The operator then enabled one, and the link's URL is the one ruling 2 gives.
8. **The pull request template has no DCO sign-off line.** It says sign-off follows CONTRIBUTING's DCO section, deferred to the first public release gate, and claims no enforcement (D-T16-4; `CONTRIBUTING.md:17`). The START's "DCO sign-off" item is reshaped accordingly.
9. **The start page sits at `docs/guide/README.md`,** DOC.3's own fallback index path (`147a_DOC.3…:159`), so DOC.3 replaces it in place. `docs/README.md` is the coordinator's living file and gets a drafted row, never an edit (ledger-lines § 7).
10. **Two of DOC.3's one-line fixes land early:** CONTRIBUTING.md:33's `package manifest` and `style.md:17`. Each depends on nothing later, and `style.md:17` is the build-process sentence a contributor meets first.
11. **The published-text scan is extended by name, not by rule.** Adding the new files to `PUBLISHED_TEXTS` makes `licence.test.mjs`' AC4 case (`:680–694`, which loops over the list) and LV-11's `plat-600.project-licence` scan them. DOC.3 replaces the literal entries with its set's rule. SECURITY.md is in the list already.
12. **One new test, the rest through existing ones.** `front-door.test.mjs` holds only what no existing test can hold: the links and their allowlist, the commands, the build-process words, the interim glossary case, the forms' structure and labels, `config.yml`'s one link, and the status hold. Published text runs through `licence.test.mjs`, "no workflow" through `governance.test.mjs:70`, and SECURITY.md's route through `governance.test.mjs`'s moved pin.
13. **The package READMEs are left to DOC.3** (contract § Notes; § 4 below).
14. **The ADR is counted in the size,** as DOC.3 and DOC.4 count theirs (`147a_DOC.3…:11`, `147b_DOC.4…:11`). It is the conservative choice for a docs row; § 8 also gives the figure without it.
15. **SECURITY.md's Status and Reporting sections are rewritten** to name the route in words (ruling 2, point 1). The drafter added one sentence to the Reporting section: a GitHub report is kept in the repository's Security tab, not in the project's own private-evidence mechanisms. Without it, the unchanged evidence section's "nothing holds private evidence" (`SECURITY.md:36`) would read as false once a report arrives (§ 5). Ruling 3 accepts it and changes `:36`'s words to "the project's own stores hold no private evidence"; the sentence is kept, trimmed to where a GitHub report is kept (§ 5).

## 2. The split with DOC.3 and DOC.4, clause by clause (design point 1)

The rule: DOC.0 takes what depends on no later ticket. DOC.3 and DOC.4 keep what needs the finished product or later tooling, and replace or extend what DOC.0 lands. Line numbers are at 848e39a5, where DOC.3 and DOC.4 are unchanged from c7fb5b9d.

| Clause | Needs a later ticket? | DOC.0 | Then |
|---|---|---|---|
| DOC.4 d1, README (`147b…:98–119`) | its "In code" block and quickstart need T114's Path A; its generated parts and status need DOC.3's loader | provisional README, every section that needs nothing later | DOC.4 rewrites it whole in its fixed order (note 4.2) |
| DOC.4 d2, status block (`:120–129`) | `tooling/docs/status.mjs` beside DOC.3's module | a hand-written status block held by the status hold | DOC.4's generated block replaces it |
| DOC.4 d3–d10 (quickstart, diagrams, record page, comparison, FAQ, claim rules, cold read, launch drafts; `:130–223`) | T114, DOC.3's checks, the finished product | none | DOC.4 |
| DOC.3 d1, the public set (`147a…:106–135`) | T113's docs tooling | none | DOC.3 |
| DOC.3 d2, links and ids (`:137–141`) | the set and `docs:check` | interim cases over DOC.0's files | `docs:check` replaces them; DOC.3 retires them (note 4.1) |
| DOC.3 d2, published text (`:142`) | the set's rule | its files in `PUBLISHED_TEXTS` by name | the rule replaces the entries |
| DOC.3 d2, glossary growth and allowance (`:143–155`) | the set, and an ADR amending ADR-039 | an interim test case only; `targetSet` and `RULES` unchanged | the grown lint replaces the case |
| DOC.3 d2, the fixes: CONTRIBUTING.md:33 (`:154`), `style.md:17` (`:140`) | no | both | done |
| DOC.3 d3, the index (`:159–167`) | T113's references, T114's walks, `llms.txt` | a start page at the fallback path | the index replaces it in place, or moves it (note 4.1) |
| DOC.3 d4, code of conduct and H9 note (`:169–177`) | no | both, with the preface changed (`:170`; item 42) | DOC.3 checks them with its grown checks |
| DOC.3 d4, SUPPORT (`:178`) | no (the index link can come later) | SUPPORT, linking the start page and SECURITY.md | DOC.3 links its index |
| DOC.3 d4, forms and `config.yml` (`:179–183`) | no | four labelled forms, and `config.yml` with the security link, superseding `:183` (item 41) | DOC.3's AC5 reads four, and DOC.0's `config.yml` (note 4.1) |
| DOC.3 d4, PR template (`:184–187`) | `pnpm docs:check` only | the template without `docs:check` | DOC.3 adds it |
| DOC.3 d4, CONTRIBUTING's sections (`:188–191`) | "Documentation" needs the set; `docs:check` needs its tooling | "Development" without `docs:check`, and "Reporting issues" | DOC.3 adds `docs:check` and "Documentation" |
| DOC.3 d5, package READMEs (`:194–206`) | the data loader and generated header | none | DOC.3 |
| DOC.3 d7(b), ADR (`:216`) | no, for its conduct half | DOC.0's ADR records the conduct adoption, the preface, the answers, the H9 fold, `config.yml` and SECURITY.md's route | DOC.3's ADR (b) cites it and records the headers |
| none: SECURITY.md (T16's; DOC.3 `:193`, `:232` leave it unedited) | no | its Status and Reporting sections, and `governance.test.mjs`'s pin | DOC.3's exception list (`:141`) drops SECURITY.md:5 (note 4.1) |

DOC.1 and DOC.2 take notes because the files they audit and refresh now exist earlier (notes 4.3 and 4.4). T94o and T94n.4c have no contract, so ledger-lines § 7 carries their notes.

## 3. The design points, with their evidence

1. **The split:** § 2.
2. **The status block, and how it stays true.**
   - **Every package is private and below 1.0 at the base.** All 23 packages and `tooling/package-template` are `private: true` at 0.x (each `packages/*/package.json` read at c7fb5b9d; `ledger` 0.17.2, `contracts` 0.35.6, `sdk` 0.15.0, the template 0.0.0). `listMembers` reads both fields (`tooling/lib/workspace.mjs:49–66`). Review 1 re-checked this at 848e39a5.
   - **Nothing is released or published, and the source is public.** REQ-ARCH-1210 and project rule 7 (`00_MANIFEST.md:470`) forbid publication before an operator-approved release gate, and rule 7 lists a public repository among the forms of publication. The operator made the repository public on 2026-12-07 (item 40). Ruling 2 (point 7) reads that as not a release: the packages stay unpublished and private, and the README keeps "nothing has been released or published", saying of the repository only that the source is public and pre-release. Rule 7's wording is a finding (§ 7).
   - **Live results come with the release.** REQ-KRN-227: a passing conformance report is published with each part version. Answer 10: the README says live results come with each release's published conformance reports.
   - **The platform plan is §3.7 as REQ-ARCH-1203 words it:** macOS 14.4 arm64 at plan time, Linux unverified until LV-12, and Windows refusing.
   - **No count is stated.** A package count goes stale when a ticket adds a package, and T95 builds the reference agent's composition (`096_T95…:14`).
   - **Where it would go stale.** The status hold fails if a ticket sets a package public or at 1.0, or adds a toolchain archive for another platform. That can only be release tooling, a round-1b Linux or hosted-runner ticket, or an operator act, and ledger-lines § 7 and the Plan extensions line tell the later tickets.
3. **The glossary and the README's vocabulary.**
   - **None of the files is in the lint's target set.** The target set is package descriptions, export names, schema ids and package `.md` files (`tooling/glossary/lint.mjs:250`, `targetSet`). None of this ticket's files is in it, so `pnpm lint:glossary` cannot see the README.
   - **A2-02 permits the word on the README.** REQ-ARCH-109 as revised (`docs/2_canonical_spec.md:1159`) permits "agent" or "AI agent", qualified on first use, on the root README "whether or not the lint checks them". Item 1 of the operator's decisions is the answer behind it.
   - **The interim case** uses the exported `lintItems` and `RULES` with the modes `glossary.test.mjs:22–25` loads. It drops `bare-agent` on the README only, and requires the README's first hit to lie inside "AI agent(s)" (review 1).
   - **The alternative** (the README without the word) is in the contract's Notes, for the coordinator.
4. **The code of conduct's contacts.**
   - **Placeholders.** GOVERNANCE.md's roster uses "not yet named" for every unfilled role (`GOVERNANCE.md:10–13`), and `governance.test.mjs:96` pins that form there. The code of conduct uses the same words, and item 42 keeps them: "Leave it unnamed (Recommended)".
   - **The preface.** DOC.3's (`147a…:170`) ties the code to the first public release gate. With the source public, ruling 2 (point 8) ties it to the contact being named, in item 42's option words ("the code takes effect once a reporting contact is named"), and asks everyone in the project's spaces to follow it meanwhile.
   - **The note.** DOC.3's HUMAN-H9 note text is copied verbatim into the contract (`147a…:177`). The marker has no note yet (`132_HUMAN-H9__obs-l4-003.md`, 32 lines at 848e39a5, ending in its DEFERRALS rule).
   - **Who appends it.** The worker appends it at DOC.0's close, when `CODE_OF_CONDUCT.md` exists, and the route note after it. The coordinator does not append either at the insert, because each names a file DOC.0 lands or changes.
5. **Requirement ids: form A.**
   - **Nothing is stamped.** DOC.3 and DOC.4 each say "None" (`147a…:332–334`, `147b…:346–348`), and the manifest index assigns no id to either. The §13.6 docs rows are T113's and T114's (`118_T113…` lists 11).
   - **The constraints.** The ids DOC.0 honours are each in the spec (checked against its `<a id="req-…">` anchors).
   - **The validator reads no `reqindex` line of DOC.0's** (§ 9).

## 4. The deliverables, each with its form and acceptance criterion

| # | Form | Criterion |
|---|---|---|
| 1 | root `README.md`, about 120–170 lines | AC1 (structure, limits, claims table), AC2 (status hold), AC3 (links), AC4 (commands), AC5 (words) |
| 2 | root `CODE_OF_CONDUCT.md`, the Covenant 2.1 by reference, its new preface, and the HUMAN-H9 conduct note | AC6 (sections, preface and link, by test), AC7 (no Covenant text, no contact) |
| 3 | root `SUPPORT.md` | AC5, AC6, AC7 (no channel or response time) |
| 4 | CONTRIBUTING's "Development" and "Reporting issues" | AC4 (each command defined, run or gated), AC7 (lines 1–51 unchanged but :33) |
| 5 | SECURITY.md's Status and Reporting, the HUMAN-H9 route note, four labelled `.yml` forms and `config.yml` with one security link | AC5 (no id in SECURITY.md's sections), AC6 (the moved pin; parse, keys, labels, required field, warning, route; `config.yml` exact), AC7 (the one route, no contact) |
| 6 | `.github/pull_request_template.md` | AC4, AC6 |
| 7 | `docs/guide/README.md`, and a drafted `docs/README.md` row | AC3, AC5, AC7 |
| 8 | CONTRIBUTING.md:33 and `style.md:17` | AC5 (the `From T66 on` mutation), AC7 |
| 9 | `PUBLISHED_TEXTS` entries, `front-door.test.mjs`, `governance.test.mjs`'s SECURITY.md case, `turbo.json` inputs | AC2 to AC6 with mutations; AC10 (gate) |
| 10 | ADR (items 41 and 42 verbatim), claims table, V row, P rows cited | AC9 |

**The test's new or changed cases in this revision:**
- **forms:** `labels` joins the allowed keys and must equal the form's own one label from the four. A mutation with a wrong or unknown label fails. The route check reads "Report a vulnerability".
- **`config.yml`:** the exact `{ blank_issues_enabled: false }` check becomes `blank_issues_enabled: false` with one contact link (the given `name` and `url`, and an `about` saying "privately"). The mutation "with `contact_links`" becomes two: without the security link, and with any other link.
- **words:** they cover SECURITY.md's two rewritten sections, with a new mutation, `(HUMAN-H9)` restored there.
- **glossary:** it covers the same two sections.
- **`governance.test.mjs`:** the Status pin moves to the new sentences, a Reporting pin is added, the no-URL rule stays, and the case's title changes.

**Why the package READMEs wait.**
- They are inputs to the glossary lint (`targetSet`), the published-text scan (`project-licence.mjs:90`), LV-13, and package tests: `sandbox`'s and `egress`'s surface tests require `T61` and `T59` (DOC.3 research `research.md:108`), and `documents-yaml`'s copy of its example must stay byte-equal (`147a…:205`).
- DOC.3's generated header replaces any hand line wholesale (`147a…:195–202`). T94o rewrites `sdk`'s.
- A relative link to the root would break inside a packed tarball, which carries only the package.

## 5. SECURITY.md and GOVERNANCE.md, checked at 848e39a5

- **SECURITY.md** (36 lines) went stale when the operator enabled the route.
  - `:5` says no private reporting route "has been set up or exercised" and names HUMAN-H9; the route is now set up (item 41).
  - `:9` tells a reporter only what not to do, which left nowhere to go.
  - `governance.test.mjs:119–123` pins `:5`'s sentence, and `:124` forbids any URL in the file. Ruling 2 keeps the no-URL rule, so the route is named in words.
  - Kept as they are: the supported-version table (`:13–17`), the targets (`:19–27`, which "take effect when the private route is set up and staffed"; staffing is still H9's, so the sentence stays true), and the private-evidence section (`:29–36`) except `:36`'s words (ruling 3).
- **The private-evidence section and a GitHub report.** `:31` says reports are encrypted from their first write under a key in separate custody, and `:36` says that until those mechanisms exist nothing holds private evidence. A report made through GitHub arrives privately in the repository's Security tab (addendum 29's question), held by GitHub. Ruling 3 changes `:36`'s words only, to "Until those mechanisms exist, the project's own stores hold no private evidence.", with a pin in `governance.test.mjs`'s private-evidence case. The Reporting sentence (choice 15) is kept, trimmed to where a GitHub report is kept ("kept private in the repository's Security tab on GitHub"); its second clause, that the project's mechanisms do not hold it yet, is dropped because `:36` now says it.
- **GOVERNANCE.md** names roles, never people (`:3`, `:7–13`), and is unchanged. Its HUMAN-H8 and HUMAN-H9 tokens and its name sentence are pinned (`governance.test.mjs:85–117`, `:160–162`). Its `:3` says "nothing is published before an operator-approved release gate", which reads as releases and stays unchanged (ruling 3).
- **D-T16-5** (`DEFERRALS.md:95`) withholds "any exercised private route". The route is set up, not exercised, so the row stays OPEN and unedited, and the H9 marker's route note records item 41.

## 6. Operator follow-ups: none open (ruling 2, point 6)

- **Done by the operator** (ruling 2's GETs; addendum 28's file):
  - the visibility (public, `main` the default branch);
  - the description and the topics;
  - private vulnerability reporting (item 41), which SECURITY.md and `config.yml` now name.

  The labels `bug`, `documentation`, `enhancement` and `question` already exist (ruling 2's GET), and the forms now use them.
- **Decided by the coordinator under item 40** (ruling 2):
  - Discussions stay off (unstaffed), and there is no social preview before HUMAN-H8;
  - `AGENTS.md` and `CLAUDE.md` stay until DOC.2;
  - the spec's appendix rows that name some of addendum 27's example repositories stay (ratified, append-only). They are spec lines 4962, 8333, 8337, 8375, 8393 and 9119, located by a case-insensitive count and never written down. DOC.0's own files never name them (AC8);
  - `style.md` :38–40 and :67, and CONTRIBUTING.md:50, stay (ruling 1, point 4);
  - a citation file waits on H8 and H9.
- **Routed elsewhere, not follow-ups:**
  - workflows, Dependabot and CODEOWNERS stay out by project rule 3 (no hosted CI) and the stacked chain;
  - `docs/README.md:37` stays with HUMAN-H11 and DOC.3's routing (`147a…:397`);
  - a changelog stays with the release tooling (round 1b);
  - the GitHub rendering, forms and chooser checks are the V row (D-DOC.0-1 expected).

## 7. Findings for the coordinator

1. **Until DOC.0's PR reaches `main`, GitHub's public landing page shows `docs/README.md`.** That is the internal mode map. GitHub surfaces a README from `.github/`, the root, then `docs/` (`research.md:92`), and `main` has no root README (ruling 2). DOC.0's root README ends that once it reaches `main`, which is the most visible effect of this insert.
2. **SECURITY.md's private-evidence section** (`:31`, `:36`) read against a GitHub-held report as § 5 says. Settled by ruling 3: `:36`'s words change, and the Reporting sentence is kept, trimmed (§ 5).
3. **Project rule 7** (`00_MANIFEST.md:470`) lists a public repository as publication, and GOVERNANCE.md:3 says nothing is published before a release gate. The operator made the source public (item 40), and ruling 2 (point 7) reads that as not a release. Settled by ruling 3: neither line is edited. The Plan extensions line gains one sentence saying rule 7's "public repository" clause is met by the operator's own act and every other clause stands, and the ADR records that and GOVERNANCE.md:3's reading.
4. **`config.yml`'s URL carries the repository's owner path.** It is the repository's address, not a contact, and the published-text scan's `CONTACT` patterns (`project-licence.mjs:20–22`) need an `@`, which it lacks. AC7 says so in words.
5. **Facts left to the V row** (not in DOC.3's research record):
   - that GitHub reads templates from the default branch;
   - that `labels` is a form key;
   - that a contact link takes `name`, `url` and `about`;
   - that `security/advisories/new` opens the private report form.

   The contract states each as expected, and the V row confirms them.
6. **DOC.4's V-row trigger** (`147b…:237`) names "the private PR #1", which is now merged and public. DOC.4's amendment note re-points it to the public branch view.

## 8. Size by file, re-priced for the revision (ruling 2, point 11)

At the earlier prices (a prose line as written; a test with its mutations; the ADR counted), and at 1.54 times (T94n.4a's landed ratio), 1.7 times and 2.1 times (T94n.4's):

| file | first draft | revision | 1.54× | 1.7× | 2.1× |
|---|---|---|---|---|---|
| `README.md` | 150 | 152 | 234 | 258 | 319 |
| `docs/guide/README.md` | 45 | 46 | 71 | 78 | 97 |
| `CODE_OF_CONDUCT.md` | 35 | 36 | 55 | 61 | 76 |
| `SUPPORT.md` | 22 | 23 | 35 | 39 | 48 |
| `CONTRIBUTING.md` (two sections 40, :33 1) | 41 | 41 | 63 | 70 | 86 |
| HUMAN-H9 notes (conduct, route) | 2 | 4 | 6 | 7 | 8 |
| `SECURITY.md` (Status and Reporting) | 0 | 4 | 6 | 7 | 8 |
| `bug-report.yml` | 55 | 56 | 86 | 95 | 118 |
| `feature-request.yml` | 45 | 46 | 71 | 78 | 97 |
| `question.yml` | 30 | 31 | 48 | 53 | 65 |
| `docs-issue.yml` | 35 | 36 | 55 | 61 | 76 |
| `config.yml` | 1 | 5 | 8 | 9 | 11 |
| `pull_request_template.md` | 28 | 28 | 43 | 48 | 59 |
| `style.md:17` | 1 | 1 | 2 | 2 | 2 |
| `tooling/test/front-door.test.mjs` | 200 | 225 | 347 | 383 | 473 |
| `governance.test.mjs` (SECURITY.md case) | 0 | 7 | 11 | 12 | 15 |
| `project-licence.mjs` (`PUBLISHED_TEXTS`, formatted) | 12 | 12 | 18 | 20 | 25 |
| `turbo.json` | 6 | 7 | 11 | 12 | 15 |
| ADR | 90 | 100 | 154 | 170 | 210 |
| **total** | **798** | **860** | **1,324** | **1,462** | **1,806** |

- **What moved, +62 at the earlier prices:**
  - the test +25: review 1's code-span command reading and element rules about 8; the `config.yml` link check and its two mutations about 9; the labels check and its mutation about 6; the route words about 2;
  - the ADR +10: items 41 and 42 verbatim, SECURITY.md's sections, the link, the labels and the new revisit trigger;
  - `governance.test.mjs` +7;
  - `config.yml` +4, the forms' labels +4 and SECURITY.md +4;
  - the H9 route note +2;
  - the README, the start page, the code of conduct and SUPPORT +1 or +2 each;
  - `turbo.json` +1 (review 1).
- **Per-file figures are rounded,** so the columns' sums differ from the totals by a few lines. Each total is 860 times its ratio.
- **Against the read budget of about 1,750:**
  - at 1.7 times the whole is about 1,462, about 288 under;
  - at 2.1 times it is about 1,806, about 56 over;
  - without the ADR it is 760: about 1,292 at 1.7 times and about 1,596 at 2.1 times.
- **Ruling 2's rule fires.** The middle at 2.1 times passes about 1,750, so the return is DRAFT-BLOCKED DOC.0 on size, with these figures. Nothing was cut.
- **The arithmetic of the coordinator's candidate moves**, which the drafter did not make:
  - moving deliverable 7's start page (46, about 97 at 2.1 times) to DOC.3 gives about 1,709 at 2.1 times;
  - moving deliverable 8's fixes as well (2, about 4) gives about 1,705.

## 9. The PHASE LOG line, and the validator

- **The PHASE LOG line** (`ledger-lines.md` § 3.2) is 1,520 bytes as written (UTF-8, newline excluded). Filled with a 10-character date, `848e39a`, `stevenvitali/heniochos-spec1-t94n-4b` and a one-digit round count, it is 1,544 bytes, under 2 KiB.
- **The other lines.** The Plan extensions line is 3,047 bytes as written; that section has no size rule, and T94n.4b's was 3,836. The chain row is 853 bytes.
- **The first draft's run** (2026-12-07T18:10:31Z to 18:11:09Z, on c7fb5b9d): exit 0, no violations, the 82 accepted warnings and the then-expected `nextTicket` line. Review 1's run on 848e39a5 read exactly the 82.
- **The revision's run** is made once, after the last edit to these three files, in the foreground in tree mode:
  - on a fresh `git -C /Users/stevenvitali/Heniochos archive 848e39a5` copy under the scratch directory;
  - with each line placed once and every placeholder filled: `<date>` with the run's stamp or its date, `<rounds>` 2, `<base>` `848e39a`, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-4b`;
  - placed: the contract in `docs/tickets/`, the chain row directly after T94n.4b's landed `95n` row, the Plan extensions line at the section's end, `nextTicket` T95 → DOC.0 and `updatedAt`, the PHASE LOG line, and the four amendment notes;
  - with TMPDIR in the scratch directory, a scratch-confined `mktemp` shim first on PATH, and `--json` to a scratch path.

  Its result is in the drafter's return, because no file is edited after the run.
