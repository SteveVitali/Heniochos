# ADR-350: The open-source front door: a provisional README, the community files and the private reporting route

- **Status:** Accepted
- **Date:** 2026-12-07
- **Ticket:** DOC.0
- **Requirement ids:** none stamped (form A: no id is indexed to this insert). Honoured as constraints: REQ-ARCH-109 as Amendment 2 revises it (A2-02), REQ-POS-521, REQ-POS-120, REQ-POS-1400, REQ-ARCH-1203, REQ-ARCH-1210, REQ-KRN-227, REQ-DX-611, REQ-DX-623, REQ-PLAT-600 to REQ-PLAT-603, REQ-PLAT-624 and REQ-SCOPE-102.
- **Spec:** §1.1 to §1.3, §2.1 to §2.3, §3.1, §3.7 and §13.6. Builds on ADR-039 (the glossary lint's target set), which it leaves unchanged.

## Context

The operator asked on 2026-12-07 for a ticket at the front of the build that makes the repository friendlier to open-source readers (addendum 27, item 39), and made the repository public the same day (addendum 28, item 40). At the base there was no root README, so GitHub showed `docs/README.md`, the internal map of edit modes. There was no code of conduct, support file, issue form or pull request template. `SECURITY.md` still said no private reporting route had been set up, although the operator had enabled GitHub's private vulnerability reporting (addendum 29, item 41: "Enable GitHub reporting (Recommended)").

DOC.3 (the public docs set and its checks) and DOC.4 (the landing README) were inserted on 2026-11-20 at the tail. Their tested parts need T113's docs tooling, T114's synthetic path and DOC.1, so they cannot move to the front whole. Their binding rules bind this ticket: nothing raises how Heniochos was built, no public link into `docs/build/`, no release-gate HUMAN fact is pre-answered unless the operator answered it, and nothing is published.

## Decision

**The split.** DOC.0 lands now each piece that depends on no later ticket, and the later ticket replaces or extends it:
- DOC.4 rewrites the root `README.md` whole in its fixed order, and its generated status block replaces the Status section and retires or keeps the status hold;
- DOC.3's index replaces `docs/guide/README.md` in place (its fallback path), its `docs:check` and grown lint replace the interim cases of `tooling/test/front-door.test.mjs`, and its public set's rule replaces the literal `PUBLISHED_TEXTS` entries;
- DOC.3 adds `pnpm docs:check` and the "Documentation" section to `CONTRIBUTING.md` and the pull request template;
- DOC.3's ADR (b) cites this record for the code of conduct and the route.

**Files and owners.** The root `README.md`, `CODE_OF_CONDUCT.md` and `SUPPORT.md`, `docs/guide/README.md`, `.github/ISSUE_TEMPLATE/` (four forms and `config.yml`) and `.github/pull_request_template.md` are new. `CONTRIBUTING.md` gains "Development" and "Reporting issues" after "Code style", and its :33 reads "package manifest". `SECURITY.md`'s Status and Reporting sections are rewritten, and its :36 changes by its words only. `docs/contributing/style.md:17` becomes a product fact. `docs/README.md` stays the coordinator's living file: its row for the start page is drafted in the run ledger and the PR body.

**The README.** Sections in this order: the title and a first paragraph (what it is, from §1.1; who it is for, from §1.2); Status, second, so the honest block is early; the design aims; what it is for; what it is made of; the repository map; where to start; community; licence and name.
- The design aims use REQ-POS-120's wording ("one open, enforced data model across run, trace, score, dataset and experiment") and say that no single one is unique, only the combination (REQ-POS-1400).
- Each "What it is for" item is labelled "core" or "later" by `package-graph.csv`'s tier of the part that delivers it, and links that part's spec section. The tier codes never appear in README prose.
- Every spec link also gives the section's number and title in text, without the parenthetical sources, which carry Q-numbers.
- The packages are grouped by `package-graph.csv`'s `layer`, each linking its README, in a list that says it is not exhaustive.

**The status block and its hold.** It states only facts that hold until an operator act: nothing released or published, the source public and pre-release, every package below 1.0, live results pending the first release's conformance reports (the operator's answer of 2026-11-20, "Show \"pending\" (Recommended)"), the platform plan as §3.7 states it, and what runs today. It states no count, date, gate result or test figure. The facts a later change could falsify are held by the test's status hold: every workspace member is `private: true` and below 1.0.0, and every toolchain asset's `platform` is `darwin-arm64`, `aarch64-apple-darwin` or `node`. A failure names `README.md`'s Status section, and for an asset also CONTRIBUTING.md's "Development", as the text to change in the same change.

**Vocabulary.** The README says "AI agent" on first use, under REQ-ARCH-109 as A2-02 revises it (the root README is one of its three public surfaces, "whether or not the lint checks them"; the operator's answer of 2026-11-20, "Allow in public prose (Recommended)"). The glossary lint's target set is unchanged. An interim case runs `lintItems` with the glossary's modes over the new files and the new or rewritten sections of CONTRIBUTING.md and SECURITY.md: Markdown through `proseLines`, YAML line by line. On the README alone, bare-agent findings are dropped and the first-use rule replaces them: the first `\bagents?\b` hit must lie inside "AI agent(s)". Every other file keeps the ban on bare "agent".

**The code of conduct.** It adopts the Contributor Covenant 2.1 by reference, linking its canonical text, with no Covenant text beyond its name and version, and adds the project's own reporting, handling and enforcement sections. The operator's answers: 2026-11-18, "Contributor Covenant 2.1 (Recommended)"; 2026-11-20, "Adopt by reference (Recommended)", "Stay on 2.1 (Recommended)" and, for the contacts and roles, "Fold into HUMAN-H9 (Recommended)"; 2026-12-07, "Leave it unnamed (Recommended)" (addendum 28, item 42). The contact and roles read "not yet named", and the HUMAN-H9 marker gains DOC.3's dated note, moved here with the file. The preface changes from DOC.3's: the code takes effect once a reporting contact is named, not at the first public release gate, and until then everyone in the project's spaces is asked to follow it. No interim route is named for conduct, and GitHub's private vulnerability reporting is not offered for it.

**The private reporting route.** `SECURITY.md`'s Status and Reporting sections name GitHub's private vulnerability reporting in words (the **Security** tab, then "Report a vulnerability"), with no URL, so `governance.test.mjs`' no-URL rule stands. No security contact person is named, the disclosure and response targets take effect when one is, and a report made this way is kept private in the repository's Security tab. Its :36 reads "the project's own stores hold no private evidence" (ruling 3), because a GitHub report is held by GitHub, not by the project's keystore mechanisms. The HUMAN-H9 marker gains a second dated note: the route is answered, and the row keeps the named contact, the staffing, the targets' start and the readout. `config.yml` turns blank issues off and carries exactly one contact link, "Report a security vulnerability", to the repository's own private report form: the one URL in `.github/`, which the published-text scan's contact patterns do not match. Each form carries exactly its one existing label (`bug`, `enhancement`, `question`, `documentation`; ruling 2's GET), no assignees, the credential and sandbox warning, and the route in words.

**Published text.** `PUBLISHED_TEXTS` gains the README, the code of conduct, SUPPORT, the start page, the four forms, `config.yml` and the pull request template, so `licence.test.mjs` and LV-11's `plat-600.project-licence` scan them.

**Why the package READMEs are untouched.** DOC.3's generated header carries the same facts under a test and would replace a hand line. The package READMEs feed the glossary lint, the published-text scan, LV-13 and package tests, so a line in each moves many checks for little gain. T94o rewrites `sdk`'s README, and a relative link back to the root breaks in a packed tarball.

**Project rule 7** (`00_MANIFEST.md:470`). The operator made the source repository public on 2026-12-07 (addendum 28, item 40), so the rule's "public repository" clause is met by the operator's own act. Every other clause stands: no npm publish, release notes, upstream proposal or external post before an operator-approved release gate. `GOVERNANCE.md:3` is unchanged: its "nothing is published" reads as releases.

**Anchors.** The link case resolves `#anchor` to an `<a id>` or `<a name>` in the target, or to a heading slug computed GitHub's way: inline links reduced to their text, lower case, every character but letters, marks, digits, connector punctuation, spaces and `-` dropped, each space a `-`, and a repeated slug suffixed `-1`, `-2` and so on.

**Left to the V row** (D-DOC.0-1): GitHub's rendering of the README and its spec-anchor links; the forms, `config.yml` and the template taking effect from the default branch when this change reaches `main`, each form shown without a syntax error, and the chooser's link opening the private report form; and private vulnerability reporting still enabled.

## Consequences

- A visitor finds a plain README, a start page, community files and a private route that are true now and stay true as the chain advances; the status hold fails any change that would falsify the Status section without changing it.
- The interim cases duplicate a part of DOC.3's future checks until DOC.3 lands.
- The forms and the chooser have no effect until this change reaches the default branch.

## Alternatives considered

- **Waiting for DOC.3 and DOC.4.** Rejected: the repository is public now, and visitors meet `docs/README.md`.
- **A README that avoids the word "agent".** Rejected: a visitor would not learn from the first sentence what Heniochos is for, and A2-02 permits the qualified word on the root README.
- **Editing each package README.** Rejected for the reasons above.
- **A preface tied to the first public release gate** (DOC.3's). Rejected: it reads as unwelcoming to the visitors who already come.

## Revisit trigger

Reopen when DOC.3 or DOC.4 lands (each replaces part of this record), when HUMAN-H9 names the security contact, the staffing or the conduct contact and roles, or if GitHub's private vulnerability reporting is switched off, which would make `SECURITY.md`'s Status false. Consumers: DOC.1, DOC.2, DOC.3 and DOC.4.
