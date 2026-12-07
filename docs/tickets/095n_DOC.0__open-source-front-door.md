# DOC.0 — The open-source front door: a provisional README, the community files and a contributor's first steps

- **Sequence:** 95n of 148 (docs 0) · **Phase:** docs · **Kind:** docs
- **Tag:** docs
- **base_branch:** current checkout
- **Depends on:** T94n.4b
- **Run:** `implement-spec spec=docs/tickets/095n_DOC.0__open-source-front-door.md live_verification=false`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (the ADR counted, as DOC.3 and DOC.4 count theirs; the run ledger, PR body and other records not counted; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

The operator asked on 2026-12-07 for a ticket at the front of the build that makes the repository's docs friendlier to open-source readers (addendum 27, item 39). This is that ticket, at chain row 95n, directly after T94n.4b and before T95. It is an operator-requested insert, not one of T94's run-time inserts.

It makes the repository legible and welcoming to a visitor now, while the build goes on. The operator made the repository public on 2026-12-07 (addendum 28, item 40), so every visitor already sees what this ticket changes. Every statement it writes is true at its close and stays true as the chain advances. None claims what is not built, released or published.

**What a visitor finds at the base.**
- The repository is public, with `main` its default branch, and `main` carries the chain as each stacked PR is merged into it (ruling 2's checks).
- There is no root `README.md`. GitHub surfaces a README from `.github/`, then the root, then `docs/` (DOC.3's research record §2), so it shows `docs/README.md`, the internal map of edit modes.
- There is no code of conduct, support file, issue form or pull request template.
- GitHub's private vulnerability reporting is enabled (addendum 29, item 41), but `SECURITY.md` still says that no private reporting route has been set up.
- `CONTRIBUTING.md` (51 lines) holds the contribution terms and the code style, but no development setup.
- `docs/` is almost all the project's record: the spec, research, planning, tickets, ADRs and the build memory.

**The work already planned at the tail.** DOC.3 (`147a_DOC.3__public-docs-foundation.md`) and DOC.4 (`147b_DOC.4__landing-readme.md`) were inserted on 2026-11-20 at the operator's request of 2026-11-18. Their binding rules bind this ticket too:
- neither the README nor any page this ticket writes raises how Heniochos was built;
- no public link into `docs/build/`;
- every fact a release-gate HUMAN row owns (H8, H9, H10, H11, H16) waits on that row, unless the operator has answered it (the private route, item 41);
- nothing is published. The source being public, by the operator's act, is not a release, and every package stays private and unpublished.

They depend on T113's docs tooling and T114's synthetic path (round 1b), so they cannot move here whole.

**What this ticket does.** It lands now each piece of their work that depends on no later ticket. It leaves them what needs the finished product or later tooling (§ Notes, "The split"):
- a provisional root README (deliverable 1);
- `CODE_OF_CONDUCT.md`, `SUPPORT.md`, and CONTRIBUTING's development setup and issue reporting (deliverables 2 to 4);
- the private reporting route the operator enabled, named in `SECURITY.md`'s Status and Reporting sections, and `.github/` templates only: four issue forms, a `config.yml` with one security link, and a pull request template (deliverables 5 and 6);
- a start page in `docs/` (deliverable 7);
- two of DOC.3's one-line fixes (deliverable 8);
- one small offline test, with these files added to the published-text scan (deliverable 9).

When DOC.3 and DOC.4 come, they replace or extend what this ticket lands, as the dated notes on their contracts say.

## Load (read these — do not re-read others)

- **The operator's words** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/_coordinator/`, cited by path and SHA256):
  - **Addendum 27,** `2026-12-07-operator-addendum-27.txt`, SHA256 `3e50adb74af258d0673ce42bf0f64b2b365ce26f5e5a221f37382d4f653889d3`: item 39, this ticket's request. It names example repositories for the coordinator's reading only. This ticket never opens them, and no file it writes names, paths or quotes them (AC8).
  - **The operator's decisions,** `2026-11-20-operator-decisions.txt`, SHA256 `5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797`, with LEDGER GATE DECISIONS' rows for DOC.3 and DOC.4. The answers this ticket carries, verbatim:
    - item 1, the bare word "agent": "Allow in public prose (Recommended)";
    - item 2, the code of conduct: "Adopt by reference (Recommended)";
    - item 4, the Covenant version: "Stay on 2.1 (Recommended)";
    - item 5, conduct contacts and roles: "Fold into HUMAN-H9 (Recommended)";
    - item 9, the build-record links: "No links into docs/build";
    - item 10, the README's live status: "Show \"pending\" (Recommended)";
    - the 2026-11-18 answer F, how Heniochos was built: "Not mentioned".
  - **Addenda 28 and 29,** `2026-12-07-operator-addendum-28.txt`, SHA256 `3f2885bd82f1e8b92c80b4c72539d65e6dcea66bbd12f74cfed5f98e13499e37`:
    - item 40: the repository is public, and the operator's follow-ups for this ticket are the coordinator's to decide. It answers no HUMAN row by itself;
    - item 41, the private security route: "Enable GitHub reporting (Recommended)". The file records the GET that read private vulnerability reporting enabled. This answers the route, one of HUMAN-H9's facts. The named security contact, the staffing and the start of the response targets stay with H9;
    - item 42, the conduct reporting contact: "Leave it unnamed (Recommended)".
  - **The coordinator's ruling 2 for this insert,** `2026-12-07-DOC.0-ruling-2.txt`, SHA256 `f28d6b577202d214a85a80adba2c3db4e75ce076167062e8748200be1f1db279`. It holds the repository facts the coordinator checked by GET: public, `main` the default branch, and the labels `bug`, `documentation`, `enhancement` and `question`. It also holds the coordinator's decisions under item 40 (§ Notes, "Operator follow-ups").
  - **This insert's drafter START,** `2026-12-07-DOC.0-drafter-start.txt`, SHA256 `add6a811358377897f828613dd44929fd42f6fefde85f0da42be1d9977bda1f9`.
  - **The reference-name pattern file,** `docs/planning/work/_coordinator/2026-12-07-DOC.0-reference-names.txt` (gitignored, mode 444), SHA256 `402b1962b67c06edeb79ea75b05da4bf039d60245a216479ab565b0035030536` (AC8). The worker uses it only through `grep -i -c -f` and never prints it.
- **The tail contracts** (committed): DOC.3's and DOC.4's, each with the note this insert appends; DOC.3's review record, `docs/planning/reviews/2026-11-18_insert-DOC.3/` (its research record §2: GitHub's documented paths, README surfacing, issue forms, `config.yml`, the pull request template); DOC.1's and DOC.2's, with their notes.
- **Spec** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin):
  - §1.1 to §1.5, §2.1 to §2.3, §3.1, §3.7 and §13.6;
  - the rows this ticket honours as constraints (§ Requirement IDs): REQ-ARCH-109 as Amendment 2 revises it (A2-02), REQ-POS-120, REQ-POS-1400, REQ-POS-521, REQ-ARCH-1203, REQ-ARCH-1210, REQ-KRN-227, REQ-DX-611, REQ-DX-623, REQ-PLAT-600, REQ-PLAT-601, REQ-PLAT-602, REQ-PLAT-603, REQ-PLAT-624 and REQ-SCOPE-102;
  - `docs/2_canonical_spec_artifacts/package-graph.csv` (its `layer` column).
- **Root files:** `CONTRIBUTING.md`, `GOVERNANCE.md`, `SECURITY.md` (its Status and Reporting sections, which deliverable 5 rewrites), `NOTICE`, `LICENSE` (the head), `package.json` (`scripts`, `engines`, `packageManager`), `pnpm-workspace.yaml`, `turbo.json` (`//#test:tooling`).
- **Docs:** `docs/README.md` (its mode table; never edited here), `docs/contributing/style.md`, every package README, `examples/`.
- **Tooling:**
  - `tooling/glossary/lint.mjs` (`RULES`, `proseLines`, `lintItems`, `targetSet`) and `tooling/test/glossary.test.mjs` (how it loads the glossary's modes from `contracts`' build);
  - `tooling/admission/project-licence.mjs` (`PUBLISHED_TEXTS`, `scanPublishedText`, `checkProjectLicence`) and `tooling/test/licence.test.mjs` (its AC4 case over `PUBLISHED_TEXTS`);
  - `tooling/test/governance.test.mjs` (T16's pins, its SECURITY.md case at :119–133 with the no-URL rule at :124, and its check that no `.github/workflows/` file exists);
  - `tooling/lib/git.mjs` (`candidatePaths`), `tooling/lib/workspace.mjs` (`listMembers`);
  - `tooling/toolchain/manifest.json` and `install.mjs`, `tooling/matrix/node-lines.mjs`, `tooling/sweeps/hosted-ci.mjs`.
- **Markers and rows:** `docs/tickets/132_HUMAN-H9__obs-l4-003.md`; DEFERRALS D-T16-4 (H16, the DCO), D-T16-5 (H9, staffing and the private route) and D-T16-6 (H8, the name).
- **Manifest:** `00_MANIFEST.md`: § Cross-cutting invariants, § Operating rules, and § Plan extensions (this insert's line, and DOC.3's and DOC.4's of 2026-11-20).

## In scope — deliverables

1. **A provisional root `README.md`,** about 120 to 170 lines, plain and concrete. DOC.4 rewrites it later (§ Notes, "The split"). It uses each of these sections, in an order the ADR records:
   - **What it is.** The title, then a first sentence of at most 30 words that says what Heniochos is, from §1.1: an open-source, TypeScript-first platform for AI agents, built as a library of independently adoptable parts. A first paragraph of at most 90 words says who it is for, from §1.2: TypeScript teams building AI agent products or internal platforms, with or without its kernel, and researchers and evaluators.
   - **What its design aims at.** Two or three sentences, stated as design intent and linked to spec §1.1 and §1.3:
     - the conjunction, in the spec's own terms: one open, enforced data model across run, trace, score, dataset and experiment (REQ-POS-120's wording, never "a closed loop exists"); safety enforced by default for every run, native or hosted; independently adoptable parts; governed hosting with declared fidelity;
     - that no single leg is unique, and the aim is the combination (REQ-POS-1400: no uniqueness claim for hosting, a closed loop, default-on isolation or TypeScript alone).
   - **What it is for.** A short list of concrete outcomes as design intent, each from §1.1's part list or §2.3's adoption stories, linked to its spec anchor and labelled in plain words "core" or "later" by the tier of the part that delivers it (`package-graph.csv`'s `tier`; REQ-DX-611). The spec's tier codes ("C0" and the like) never appear in README prose; the spec link carries them. Governed hosting of third-party harnesses, experiments and multi-agent orchestration are later tiers.
   - **Status.** An honest block, early in the page:
     - pre-release and under construction;
     - nothing has been released or published, so there is no package to install and nothing to run as a product yet. If it speaks of the repository's own visibility, it says only that the source is public and pre-release: the source being public is not a release, and every package stays private and unpublished;
     - every package is versioned below 1.0, and its API may change;
     - live results come with each release's published conformance reports (REQ-KRN-227), and none exists yet. This is the operator's answer of 2026-11-20, "Show \"pending\" (Recommended)";
     - platform support is stated per release and claims only platforms whose live checks passed. The first planned statement is macOS 14.4 on Apple silicon; Linux stays a declared unverified tier until its live check passes, and Windows refuses sandboxed execution (§3.7; REQ-ARCH-1203);
     - what runs today: the repository's own checks, in a clone on macOS on Apple silicon, the one platform the pinned toolchain's archives serve (a contributor's first commands, `pnpm install`, `pnpm build` and `pnpm test`, linked to CONTRIBUTING's "Development").

     It gives no count, date, gate result or test figure that a later ticket would make stale. It links its sources (the spec, SECURITY.md's supported-version table) and never a file under `docs/build/`. Deliverable 9's status hold keeps it true (design point 2).
   - **What it is made of.** The packages in `packages/`, grouped by `package-graph.csv`'s `layer` column (Foundation, Run, Model, Compute, Authority, Harness, Measurement, Surfaces and Platform at the base). Each links its own README and has a short role in the words of the spec's part map or its own README. The list says that it is not exhaustive and that more parts are planned, and links spec §2.1 and §2.2. It never states a package count.
   - **A repository map:** `packages/`, `examples/`, `tooling/`, `docs/` and `spikes/`, one line each, each named in a code span; only `packages/` and `examples/` may also be links (the allowlist; a `docs/` link would show `docs/README.md`, the internal map). `docs/` is described as the spec, the decision records, the contributor style guide and the project's record, which is historical, not a guide.
   - **Where to start,** by reader:
     - someone evaluating the design: first this README's own design summary and the decision records' index (`docs/adr/README.md`), then the spec's §1 to §3. The index is linked as the project's decision records, and the README says nothing of its columns;
     - someone who wants to use it: there is nothing to install yet; each part's README, and the examples;
     - a contributor: CONTRIBUTING, the code of conduct and the style guide;
     - the start page (deliverable 7).
   - **Community:** contributing, conduct, security, support and governance, each linked, and one plain sentence welcoming questions, bug reports, documentation fixes and design proposals through the issue forms, with no response-time promise. Private vulnerability reporting is open, linking SECURITY.md for how to use it. Until the first public release gate, the project operator holds every governance role; GOVERNANCE.md lists the roles, which are filled at that gate.
   - **Licence and name:** Apache-2.0 (`LICENSE`, `NOTICE`). The licence grants no trademark rights, and "Heniochos" is a working name (GOVERNANCE.md). The name's meaning may be given, sourced in the claims table to `docs/0_landscape_and_scope.md:21`, without a link to that file.

   **The README's rules.**
   - It may say "agent" and "AI agent", qualified on first use, under REQ-ARCH-109 as A2-02 revises it: the root README is one of its three public surfaces, "whether or not the lint checks them". Its first `\bagents?\b` hit, headings included, lies inside "AI agent(s)". Every other glossary rule holds on it (design point 3).
   - It never raises how Heniochos was built ("Not mentioned"). It names no build-process unit or role: no ticket, marker, deferral or shared-decision id, no Q-number, and no coordinator, ruling, worker or agent tooling. "Project operator" appears only as GOVERNANCE.md's role.
   - No badge, external image, logo or diagram. No quickstart, comparison, FAQ or code block that claims to run: each is DOC.4's.
   - Every spec link, here and on the start page (deliverable 7), also gives the section's number and title in text, the title without its parenthetical sources (for example "§3.7 Platforms"), so a reader can find the section if GitHub shows the spec raw (about 1.95 MB; the V row). Those sources carry Q-numbers (§1.2, §3.1, §3.7), which deliverable 9's words case refuses.
   - No superlative, and no claim about another project. No usability, time-to-first-run or performance claim (REQ-DX-623).
   - No link to `AGENTS.md`, `CLAUDE.md`, `docs/brief.md`, a file under `docs/planning/`, `docs/research/` or `docs/build/`, or any file that holds a HUMAN-H11 item (DOC.3's list). Deliverable 9 holds a closed allowlist.
2. **`CODE_OF_CONDUCT.md`,** at the root, as DOC.3's deliverable 4 has it except its preface (below). The answers are "Adopt by reference (Recommended)" and "Stay on 2.1 (Recommended)":
   - **a preface,** changed from DOC.3's (:170) because the source is now public. "Takes effect at the first public release gate" would read as unwelcoming to the visitors who already come. The preface says:
     - the code takes effect once a reporting contact is named (the words of item 42's option), and the reporting section says what happens until then;
     - until it takes effect, everyone in the project's spaces is asked to follow it.

     It ties nothing to the release gate, and its wording names no person, contact or date. DOC.3's amendment note records the change;
   - the adoption of the Contributor Covenant, version 2.1, by name and version, linking its canonical text, `https://www.contributor-covenant.org/version/2/1/code_of_conduct/`. It never adopts 3.0;
   - the project's own reporting and enforcement sections: where a report goes, how it is handled and kept confidential, and who decides an outcome. They state the project's own process, never the Covenant's enforcement guidelines or impact ladder;
   - no Covenant text beyond its name and version, so nothing enters the copied-source ledger, and no licence of the Covenant's is stated.

   **How it reads until HUMAN-H9 (design point 4).** The contact and the roles read "not yet named", GOVERNANCE.md's own placeholder form: no person, address, handle, `<…>` template or TODO. This is the operator's answer of 2026-12-07, "Leave it unnamed (Recommended)" (item 42). The reporting section says three things: a report goes to the reporting contact once one is named; until then no contact exists to receive a conduct report privately; and this file names the contact when one is. It names no interim route. GitHub's private vulnerability reporting is for security reports, and the file does not offer it for conduct. The worker appends DOC.3's dated note to the HUMAN-H9 marker, moved here because the file it names lands here. It is appended at the marker's end, never a rewrite:

   > Amended <date -u +%F>: The conduct reporting contact and enforcement roles join this row, the operator's answer of 2026-11-20, "Fold into HUMAN-H9 (Recommended)" (LEDGER GATE DECISIONS). The contact and roles this row names also fill `CODE_OF_CONDUCT.md`'s placeholders.
3. **`SUPPORT.md`,** at the root, as DOC.3's deliverable 4 has it:
   - where to get help: the README, the start page, each part's README, and the issue forms (question, bug, proposal, documentation);
   - for a vulnerability: private vulnerability reporting is open, linking SECURITY.md for how to use it, and a vulnerability never goes in an issue;
   - it names no chat, forum, list or channel that does not exist, and promises no response time before staffing is named (HUMAN-H9, in words).
4. **`CONTRIBUTING.md`, two sections appended** after "Code style". Every existing section stays byte-unchanged, except DOC.3's one-word fix (deliverable 8).
   - **"Development":**
     - The prerequisites, each by the file that pins it: Node.js (each package's `engines` field), pnpm (`package.json`'s `packageManager`), and the exact releases the tests run on (`tooling/toolchain/manifest.json`, whose archives are for macOS on Apple silicon). `node tooling/toolchain/install.mjs` (`pnpm toolchain:install`) installs them inside the checkout, under `.toolchain/`. No other development platform is stated as verified.
     - `pnpm install`, with what the workspace's settings do: a seven-day release-age floor, lifecycle scripts off, and stores and caches inside the checkout (`pnpm-workspace.yaml`).
     - `pnpm build`, `pnpm typecheck`, `pnpm test` and `pnpm lint:glossary`, each with one line on what it runs.
     - The format and lint commands, linked to "Code style", never listed a second time.
     - No LV-11 leg, sweep or overlap scan is listed or explained.
     - Each sentence is checked against the file it describes, in the claims table.
   - **"Reporting issues":** the issue forms and what each is for, the credential warning, and vulnerabilities through private vulnerability reporting as SECURITY.md describes it, never an issue.
5. **The private reporting route, and `.github/ISSUE_TEMPLATE/`.** GitHub's private vulnerability reporting was enabled on 2026-12-07, on the operator's answer: "Enable GitHub reporting (Recommended)" (item 41). This deliverable names that route wherever a visitor looks for one.
   - **`SECURITY.md`'s Status and Reporting sections are rewritten** (T16's file), and one sentence of its Private security evidence section changes (below). Its other sections (Supported versions, Disclosure and response targets) and the rest of the evidence section stay byte-unchanged. The two sections say:
     - reports go privately through GitHub's private vulnerability reporting: the repository's **Security** tab, then "Report a vulnerability". This is stated in words, with no URL; `governance.test.mjs:124` keeps its rule;
     - no security contact person is named yet, and the disclosure and response targets take effect when one is;
     - nothing has been released or published, so no version is supported (the old Status's last sentence, in the README's words);
     - the instruction that stays: never put vulnerability details, exploit code or captured run content in an issue, a pull request or any other public place;
     - a report made this way is kept private in the repository's Security tab on GitHub (§ Notes, "SECURITY.md and GOVERNANCE.md").

     The rewritten sentences carry no build-process id: the old `(HUMAN-H9)` goes from them. They claim no staffing, no exercised route and no response time in effect.
   - **`SECURITY.md:36`,** by these words only: "**Until those mechanisms exist, nothing holds private evidence.**" becomes "**Until those mechanisms exist, the project's own stores hold no private evidence.**" (ruling 3). The line's second sentence is unchanged. `governance.test.mjs`'s private-evidence case (:134–143) gains a pin on the new words.
   - **The HUMAN-H9 marker** gets a second dated note, appended after deliverable 2's, never a rewrite:

     > Amended <date -u +%F>: The private reporting route is answered by the operator's answer of 2026-12-07, "Enable GitHub reporting (Recommended)" (addendum 29, item 41): GitHub's private vulnerability reporting is enabled on the repository, and `SECURITY.md` names it in words. This row keeps the named security contact, the maintainer and security staffing, the start of `SECURITY.md`'s disclosure and response targets, and the readout that records the route.
   - **The issue forms and the chooser.** GitHub is expected to read these files from the default branch only (not in DOC.3's research record; the V row confirms it), so they take effect when DOC.0's PR reaches `main` through the chain's merges (D-DOC.0-1 expected, AC9).
     - **Four issue forms:**
       - `bug-report.yml` asks for the commit (`git rev-parse --short HEAD`, since nothing is released), the platform and Node.js version, the package, and what happened against what was expected;
       - `feature-request.yml`, "Feature or design proposal", says that GOVERNANCE.md's public proposals (breaking contract changes, licence or trademark policy, new required dependencies, safety defaults) stay open for comment for at least seven calendar days;
       - `question.yml`;
       - `docs-issue.yml`.
     - Each form has a `name`, a `description` and at least one required field. Its `labels` hold exactly the one existing label that fits: `bug`, `enhancement`, `question` and `documentation` respectively, the four labels ruling 2's GET read. It has no `assignees`.
     - Each warns: never paste credentials, tokens, keys or captured run content, and never suggest disabling the sandbox as a workaround.
     - Each routes vulnerabilities to private vulnerability reporting, in words, as SECURITY.md describes it (the Security tab, "Report a vulnerability"), never to an issue.
     - Paths are written in code spans, never as relative links, which do not resolve on an issue page.
     - **`config.yml`** is `blank_issues_enabled: false` with exactly one contact link:
       - `name`: `Report a security vulnerability`;
       - `url`: `https://github.com/SteveVitali/Heniochos/security/advisories/new`;
       - `about`: one line saying to report a vulnerability privately, never in a public issue.

       This is the one URL the ticket writes into `.github/`. The published-text scan's `CONTACT` patterns (`project-licence.mjs:20–22`: an email address, an `@handle`) do not match it, and the claims table confirms that. The link's owner path is the repository's own address, not a named contact.
6. **`.github/pull_request_template.md`.** Paths in code spans, no relative links.
   - A summary, and the linked issue.
   - The checklist:
     - tests added or changed for each behaviour;
     - `pnpm typecheck`, `pnpm test`, `pnpm format:check` and `pnpm lint` pass;
     - the API reports are regenerated (`pnpm api`) if the public surface changed;
     - a design decision is recorded as an ADR under `docs/adr/`, from `docs/adr/_TEMPLATE.md`;
     - third-party material is disclosed (CONTRIBUTING's "Third-party material");
     - generated material is reviewed by its human contributor (CONTRIBUTING's "Inbound terms").
   - **Sign-off:** it follows CONTRIBUTING's DCO section, which is deferred to the first public release gate. The template claims no enforcement.
   - A `## Lint and format exceptions` section, as CONTRIBUTING's "Code style" and `style.md` require.
7. **A start page, `docs/guide/README.md`.** This is DOC.3's fallback path for its reader's index, so DOC.3 can replace the page in place.
   - It routes a newcomer, in under about 50 lines: the root README; the spec's §1, §2, §3.1 and §3.7; the decision records' index; each part's README and the examples; CONTRIBUTING, the code of conduct, the style guide, SUPPORT and SECURITY. It says that private vulnerability reporting is open, linking SECURITY.md.
   - **The record, kept apart.** One plain paragraph, in DOC.4's record-page words: the repository keeps its design record (the canonical spec and the decision records) and the history of its making under `docs/`. That history is a historical record, not a guide, and this page does not describe it.
   - It keeps the glossary's ban on bare "agent", and it links nothing outside the allowlist.
   - `docs/README.md` is the coordinator's living file. The row it gains for this page (mode `living`), and an optional pointer line at its top, are drafted in the run ledger and the PR body for the coordinator to apply, never edited here.
8. **Two of DOC.3's fixes, landed early:**
   - CONTRIBUTING.md:33's `in its manifest` becomes `in its package manifest`, an allowed glossary form (DOC.3's deliverable 2, "The fix");
   - `docs/contributing/style.md:17`'s "From T66 on, both are part of every ticket's final gate and of the coordinator's boundary" is rewritten to the product fact it stands for, naming no build-process unit or role. Nothing else in `style.md` changes.
9. **The checks.**
   - **Published text.** `PUBLISHED_TEXTS` (`tooling/admission/project-licence.mjs`) gains this ticket's new files by name: `README.md`, `CODE_OF_CONDUCT.md`, `SUPPORT.md`, `docs/guide/README.md`, the four forms, `config.yml` and the pull request template. `licence.test.mjs`' AC4 case and LV-11's `plat-600.project-licence` check then scan them: no contact address or handle, provenance wording only as the neutral phrase, no trademark claim (REQ-PLAT-600). DOC.3 replaces the literal entries with its public set's rule.
   - **One new test, `tooling/test/front-door.test.mjs`,** small and offline. It reads tracked files only, fetches nothing, and has a mutation case for each check:
     - **Links.** It reads every relative link and reference definition in this ticket's Markdown files, `CONTRIBUTING.md` and the pull request template. Each resolves against its file to a tracked path (`candidatePaths`) or a directory that holds one.
       - Each `#anchor` on a `.md` target (a bare `#anchor` targets its own file) resolves to an `<a id>` in it, or to a heading slug computed GitHub's way (the ADR states the rule).
       - Each target lies on a closed allowlist: the root's `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SUPPORT.md`, `SECURITY.md`, `GOVERNANCE.md`, `LICENSE` and `NOTICE`; `packages/` and each `packages/*/README.md`; `examples/`; `docs/2_canonical_spec.md`, `docs/adr/README.md`, `docs/contributing/style.md` and `docs/guide/README.md`.
       - A target under `docs/build/` fails as its own finding, and every external link is `https`.
       - The forms and `config.yml` carry no relative link.
     - **Commands.** Every `pnpm <name>` in a code span or fenced block (prose such as "pnpm 10" is not a command) in the README, `CONTRIBUTING.md` (all of it), SUPPORT, the start page and the pull request template is `pnpm install` or a root `package.json` script. Every `node <path>` names a tracked file.
     - **Build-process words.** This ticket's new files, `CONTRIBUTING.md` from "## Development" on, `SECURITY.md`'s Status and Reporting sections, and `style.md` carry no ticket id (tail ids included), marker id, deferral id, shared-decision id or Q-number (the `Q-46` and `Q22-5` forms alike), and the README and the start page carry no spec tier code (`\bC[0-4]\b`; deliverable 1's "core" and "later" rule). This ticket's new files and sections also carry no "coordinator", "ruling" or "ticket", and "operator" only in "project operator".
     - **The glossary.** `lintItems` runs with the glossary's modes, loaded as `glossary.test.mjs` loads them, over this ticket's new files and its new or rewritten sections of CONTRIBUTING and SECURITY (not `style.md`, which DOC.3's grown set reaches): Markdown through `proseLines`, YAML line by line. `bare-agent` findings are dropped on `README.md` alone, and the first-use rule replaces them there: the first `\bagents?\b` hit must lie inside "AI agent(s)", as deliverable 2 states. This is interim; DOC.3's grown lint replaces it (design point 3).
     - **The forms.** Each form parses with the workspace's `yaml` devDependency and holds:
       - top-level keys within `name`, `description`, `title`, `labels` and `body`;
       - `labels` equal to exactly its own one label, from the list `bug`, `documentation`, `enhancement` and `question`;
       - each `body` element of type `markdown`, `textarea`, `input`, `dropdown` or `checkboxes`; every non-markdown element with an `id` (letters, digits, `-` and `_`) unique in its form and an `attributes.label`; every `markdown` element with an `attributes.value` and no `id` or `validations`;
       - at least one required field, the credential and sandbox warning, and the private-reporting route in words ("Report a vulnerability").

       The bug form names `git rev-parse --short HEAD`. `config.yml` parses to exactly `blank_issues_enabled: false` and one contact link with deliverable 5's `name` and `url`, and an `about` that says "privately". The pull request template holds each checklist command and `## Lint and format exceptions`.
     - **The status hold.** Every workspace member (`listMembers`) is `private: true` and versioned below 1.0.0, and every asset in `tooling/toolchain/manifest.json` has the `platform` `darwin-arm64`, `aarch64-apple-darwin` or `node`. A failure names `README.md`'s Status section as the text to change with it, and for an asset also CONTRIBUTING.md's "Development" (design point 2).
   - **`governance.test.mjs`'s SECURITY.md case** (:119–133). Its pin on the old Status sentence (:121–123) moves to the new sentences: the route in words, no contact named yet, and the targets taking effect when one is. A second pin holds the Reporting section's "Report a vulnerability" and its do-not-post instruction. `expect(text).not.toMatch(/https?:\/\//)` (:124) stays, and so do the table and targets pins. The private-evidence case (:134–143) gains a pin on :36's new words (deliverable 5). The case's title drops "no … exercised private route" and keeps HUMAN-H9 for the contact.
   - **`turbo.json`.** `//#test:tooling`'s inputs gain `README.md`, `CODE_OF_CONDUCT.md`, `SUPPORT.md`, `.github/**`, `docs/guide/**`, `docs/contributing/style.md` and `docs/adr/README.md` (a link target the case reads), so a change to any of them re-runs the tooling tests.
   - **The style gate.** The test and the changed module pass `pnpm format:check` and `pnpm lint`, and follow `docs/contributing/style.md`. No ESLint or Prettier configuration changes, and `.prettierignore` is untouched, so Markdown and YAML stay unformatted.
10. **Records.**
    - **One ADR** (the next free number at the worker's start; ADR-350 expected after T94n.4b's ADR-349). It records:
      - each file's place and owner, and the split with DOC.3 and DOC.4;
      - the README's section order, its status block and the status hold;
      - the vocabulary under A2-02, and the interim glossary case;
      - the code of conduct's adoption by reference, with the operator's answers of 2026-11-18 and 2026-11-20 verbatim and dated, the contact's fold into HUMAN-H9, and the preface changed from DOC.3's;
      - `SECURITY.md`'s rewritten Status and Reporting sections, `config.yml`'s one security link and the forms' labels, with the operator's answers of 2026-12-07 verbatim and dated: item 41, "Enable GitHub reporting (Recommended)", and item 42, "Leave it unnamed (Recommended)";
      - the published-text entries;
      - why the package READMEs are untouched;
      - `SECURITY.md:36`'s new words (ruling 3);
      - project rule 7 (`00_MANIFEST.md:470`): on 2026-12-07 the operator made the source repository public (addendum 28, item 40), so the rule's "public repository" clause is met by the operator's own act. Every other clause stands: no npm publish, release notes, upstream proposal or external post before an operator-approved release gate. GOVERNANCE.md:3 is unchanged: its "nothing is published" reads as releases, and it is T16's text;
      - the GitHub behaviour left to the V row.

      Its revisit triggers are DOC.3's and DOC.4's landings, HUMAN-H9, and the private vulnerability reporting setting being switched off, which would make `SECURITY.md`'s Status false.
    - **The claims table** in the run ledger. Every factual sentence this ticket writes, in the README, the start page, SUPPORT, the code of conduct, CONTRIBUTING's new sections, `SECURITY.md`'s rewritten sections, the forms, `config.yml` and the pull request template, with its evidence (file:line, a command and its result, or the recorded GET in addendum 28's file or ruling 2). A sentence with none is removed, not written.
    - **Withheld claims.** For each HUMAN row whose claim these files touch (H8, H9, H16), the run ledger and PR cite its OPEN P row (D-T16-6, D-T16-5, D-T16-4), and no new P row is opened. D-T16-5 stays OPEN and unedited. It still withholds the security-contact claim, the named roles and any exercised route; the route is now set up, not exercised. HUMAN-H11 gets no row: AC7 shows that no file links an H11 item or states the record is published or publishable.
    - **The V row** (AC9).

## Out of scope

- **DOC.4's:** the README's final form in its fixed order, the "In code" block, the tested quickstart, the generated status block and parts table, the diagrams, `project-record.md`, `comparison.md`, `faq.md`, the claim rules, the cold read and the launch drafts.
- **DOC.3's:**
  - the public docs set and its rule;
  - `pnpm docs:write` and `pnpm docs:check`, and their four checks over the set;
  - the glossary lint's grown target set, its per-surface allowance and the ADR amending ADR-039 (this ticket changes neither `targetSet` nor `RULES`);
  - the Diátaxis index;
  - the package README headers, prose fixes and how-to;
  - CONTRIBUTING's "Documentation" section;
  - `pnpm docs:check` in the pull request template and in "Development";
  - the BACKLOG rows.
- **Package READMEs:** untouched (§ Notes, "Why the package READMEs wait").
- **T16's texts:** GOVERNANCE.md, LICENSE and NOTICE are unchanged. In SECURITY.md, only the Status and Reporting sections and :36's words (§ Notes, "SECURITY.md and GOVERNANCE.md"). In CONTRIBUTING.md, only the one-word fix and the appended sections.
- **The internal record.** Nothing under `docs/` is edited, moved or deleted, except the new start page, `style.md:17`, the two notes appended to HUMAN-H9, and the build records this ticket writes or appends (its ADR, run ledger, PR body, its DEFERRALS row, BUILD_INDEX and LEDGER). `docs/README.md` is drafted for, never edited.
- **The build's live instructions:** `AGENTS.md` and `CLAUDE.md`, which DOC.2 refreshes last.
- **GitHub settings and anything public:**
  - no setting is changed: the description, topics, Discussions, labels, private vulnerability reporting, security advisories, the social preview, releases and the visibility are the operator's, and the ticket only reads what ruling 2 and addendum 28's file record;
  - any workflow, Dependabot configuration or CODEOWNERS file (each acts on the build's stacked PRs);
  - any account, channel or post, and any publication (REQ-ARCH-1210; project rule 7).
- **The operator's facts:** names, contacts, the staffing, the targets' start and the conduct roles (HUMAN-H9; item 41 answered only the route); the name's clearance, a logo or wordmark (HUMAN-H8); the purge (HUMAN-H11); the DCO decision (HUMAN-H16).
- **Product code and package versions:** no package changes, and no new dependency.

## Acceptance criteria

- [ ] AC1 — **The README** (deliverable 1).
  - It has each of deliverable 1's sections, in the ADR's order.
  - Its first sentence is at most 30 words and its first paragraph at most 90, each counted in the run ledger.
  - It has no badge, external image, logo, diagram or code block that claims to run.
  - Its "What it is for" items each carry a tier label and a spec link.
  - The positioning sentences use REQ-POS-120's wording and claim no single leg unique.
  - The claims table covers every factual sentence in it.

  *(agentic · layer: engineered)*
- [ ] AC2 — **The status stays true** (deliverables 1 and 9).
  - The Status block states each fact deliverable 1 lists, and no count, date, gate result or test figure.
  - The status-hold case passes over the real tree.
  - A fixture member with `private: false`, and one at `1.0.0`, each fail with the finding that names `README.md`'s Status section, and a fixture toolchain asset with `platform` `linux-x64` fails with the finding that names it and CONTRIBUTING.md's "Development".

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **Every link resolves offline, inside the allowlist** (deliverable 9).
  - The links case passes over the real tree.
  - Each mutation fails with exactly its finding: a link to `docs/build/LEDGER.md` (the build-record finding), a link to `docs/brief.md` (off the allowlist), a missing file, a spec anchor that does not exist, a heading anchor that does not exist, and an `http:` link.
  - The run ledger lists every external link, unfetched.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **The contributor commands are true** (deliverables 4 and 9).
  - The commands case passes, and a planted `pnpm docs:check` and a planted `node tooling/missing.mjs` each fail.
  - Each command in "Development" was run in this ticket, or is one the final gate runs. Its result is in the run ledger.
  - In "Development" and "Reporting issues", the format and lint commands appear only as a link to "Code style", and no LV-11 leg, sweep or overlap scan is listed. The existing sections, `pnpm lv11` at :35 included, stay as deliverable 4 leaves them.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **The words** (deliverables 1 to 9).
  - The build-process case passes. Each mutation fails: `T95` planted in the README, `HUMAN-H9` in SUPPORT, `(HUMAN-H9)` restored in SECURITY.md's Status, `coordinator` in a form, `C0` and `Q22-5` each planted in the README, and `From T66 on` restored in `style.md`.
  - The glossary case passes. Each mutation fails: "an agent platform" as the README's first hit, bare "agents" in SUPPORT, "trace store" on the start page, and "session" in a form.
  - `pnpm lint:glossary` passes, unchanged.
  - The published-text scan passes on every new file and on SECURITY.md through `licence.test.mjs`' AC4 case and `pnpm lv11`'s `plat-600.project-licence`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **The community files, the private route and the templates** (deliverables 2, 3, 5 and 6).
  - CODE_OF_CONDUCT.md has its preface (taking effect once a reporting contact is named, tied to no release gate), the adoption of the Contributor Covenant 2.1 with the `https` link to its canonical text, and its own reporting and enforcement sections with their "not yet named" placeholders. A test checks each by heading and link.
  - SECURITY.md's Status and Reporting sections name GitHub's private vulnerability reporting in words, name no contact, and say the targets take effect when one is named. `governance.test.mjs`'s SECURITY.md case passes with its pins moved and its no-URL rule kept.
  - SUPPORT.md, the four forms, `config.yml` and the pull request template exist at GitHub's documented paths.
  - The forms case passes. Each mutation fails:
    - a form with no required field;
    - a form without the credential warning;
    - an unknown element type;
    - a duplicate `id`;
    - a form whose label is not its own, or not one of `bug`, `documentation`, `enhancement` and `question`;
    - a `config.yml` without the security link, or with any other link.
  - No file exists under `.github/workflows/` (`governance.test.mjs`).

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — **The HUMAN rows are honoured, never pre-answered.**
  - No new or changed file names a person, contact, handle, conduct or security contact, maintainer, staffing, response time in effect, trademark status, logo or DCO enforcement.
  - The one private route named is GitHub's private vulnerability reporting, the operator's answer of item 41: in words in SECURITY.md and the community files, and by the repository's own address only in `config.yml`'s link.
  - No file states that the design and build record is published, or publishable as it stands, and none links, file-level included, a file that holds a HUMAN-H11 item.
  - CODE_OF_CONDUCT.md holds no Covenant text beyond its name and version.
  - GOVERNANCE.md, LICENSE, NOTICE, `AGENTS.md`, `CLAUDE.md` and `docs/README.md` are byte-unchanged. SECURITY.md's diff lies inside its Status and Reporting sections, plus :36's words. CONTRIBUTING.md's lines 1 to 51 are unchanged except :33's one word (`git diff`, and `governance.test.mjs`).
  - The two HUMAN-H9 notes are appended at the marker's end and change no earlier line (`check-build-memory.sh . --staged`).
  - Each withheld claim cites its existing P row, and no new P row is opened.
  - The drafted `docs/README.md` row is in the run ledger and the PR body.

  *(agentic · layer: engineered)*
- [ ] AC8 — **Confidentiality and the reference repositories.**
  - Both sweeps are clean (project rule 1).
  - The reference repositories' names appear nowhere. The worker runs `grep -i -c -f <the pattern file>` over every file it adds or changes, the run ledger and the PR body, and records only the zero count and the pattern file's SHA256, never a name. The coordinator repeats it at landing.
  - No file names, paths, quotes or cites a prior project. Published text uses only the neutral phrase (REQ-SCOPE-102; Q-61).

  *(deterministic · layer: engineered)*
- [ ] AC9 — **Records** (deliverable 10).
  - The ADR is written, with its revisit trigger, and names its consumers (DOC.1 to DOC.4).
  - The claims table is complete.
  - One kind-V row is opened (D-DOC.0-1 expected) for GitHub's behaviour, which no offline check shows:
    - the README's rendering and its links into the spec's anchors (the spec is about 1.95 MB), checkable on the public branch view at the coordinator's boundary push;
    - the issue forms, `config.yml` and the pull request template, expected to take effect only from the default branch, when DOC.0's PR reaches `main` through the chain's merges. The row confirms that, that GitHub shows each form without a syntax error, and that the chooser's security link opens the private report form;
    - that private vulnerability reporting is still enabled at the check.

    Owner: the operator, the coordinator's check counting as evidence. The proxy now is AC3's and AC6's cases.
  - D-T16-4, D-T16-5 and D-T16-6 are cited.

  *(agentic · layer: engineered)*
- [ ] AC10 — **The gate** passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines, `pnpm test:tooling` with it;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0, with every exception listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with `plat-600.project-licence` and `arch-109` passing;
  - `pnpm api` drift and semver: no package moves, and `pnpm-lock.yaml` is unchanged;
  - `pnpm lint:glossary`;
  - both sweeps, and AC8's grep;
  - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is an operator-requested insert, and no requirement id is indexed to it. The PR lists the rows of § Load that it honours as constraints, without claiming any of them (form A, design point 5).

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** the README describes the parts as independently adoptable by design (§2.1 to §2.3) and claims no adoption a test has not shown;
- **enforced safety by default:** the README states it as design intent. The forms never suggest disabling the sandbox;
- **confidentiality:** AC8;
- **secrets:** the forms warn against pasting credentials, and no file holds one;
- **live-first acceptance:** no live result is claimed. The status block says live results come with each release's conformance reports;
- **precedence and the settled-wording table:** Apache-2.0 is final (Q-68);
- **out of scope:** no publication (REQ-ARCH-1210).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The split with DOC.3 and DOC.4 (design point 1).** DOC.0 takes what depends on no later ticket, and the later ticket replaces or extends it. `notes.md` gives each clause's evidence.

  | Clause | DOC.0 lands | Then |
  |---|---|---|
  | DOC.4 deliverable 1, the README | a provisional README: what, aims, for whom, status, packages by layer, map, where to start, community, licence and name | DOC.4 rewrites it whole in its fixed order, re-verifying any sentence it keeps |
  | DOC.4 deliverables 2 to 10 (status block, quickstart, diagrams, record page, comparison, FAQ, claim rules, cold read, launch drafts) | the status paragraph and its status hold only | DOC.4's generated block replaces the paragraph and retires or keeps the hold; everything else is DOC.4's |
  | DOC.3 deliverable 1, the public set | none | DOC.3 |
  | DOC.3 deliverable 2: links, ids, published text, glossary | interim test cases over DOC.0's files; `PUBLISHED_TEXTS` entries by name | `docs:check` and the grown lint replace the interim cases; the set's rule replaces the entries |
  | DOC.3 deliverable 2's fixes: CONTRIBUTING.md:33, `style.md:17` | both | done |
  | DOC.3 deliverable 3, the index | the start page at `docs/guide/README.md`, DOC.3's fallback path | DOC.3's index replaces it in place, or moves it and repoints its links |
  | DOC.3 deliverable 4: code of conduct, HUMAN-H9 note, SUPPORT, forms, `config.yml`, PR template, CONTRIBUTING's "Development" and "Reporting issues" | all, without `docs:check`; four forms with `question.yml` and labels; the preface taking effect once a contact is named (item 42); `config.yml` with the security link (item 41), superseding DOC.3's "no `contact_links`" | DOC.3 adds `pnpm docs:check` and the "Documentation" section, and checks every file with its grown checks |
  | (none of DOC.3's or DOC.4's) SECURITY.md's Status and Reporting | rewritten to name the route item 41 opened | DOC.3 leaves SECURITY.md unedited, as its contract says |
  | DOC.3 deliverable 5, package READMEs | none | DOC.3 |
  | DOC.3 deliverable 7, ADR (b) | the code of conduct's adoption, the answers, the H9 fold, the preface, `config.yml` and SECURITY.md's route in DOC.0's ADR | DOC.3's ADR (b) cites it and records the package headers |
- **The README's status block, and how it stays true (design point 2).**
  - It states only facts that hold until an operator act: nothing released or published, versions below 1.0, live results pending the first release's conformance reports, and the platform plan as §3.7 states it. The source being public is the operator's act already made, and it is not a release; the block says no more of it than that the source is public and pre-release.
  - It states no count, date, gate result or test figure, and links where the status lives (the spec, SECURITY.md's table), never `docs/build/`.
  - The facts a ticket could falsify by an edit, the packages' `private` flag and versions and the toolchain archives' platforms (a round-1b Linux or hosted-runner ticket may add one under REQ-PLAT-112), are held by deliverable 9's status hold. A ticket that changes one fails the case and updates the Status block, and for a platform CONTRIBUTING's "Development", in the same change.
  - The packages list is not exhaustive by its own words, so a new package, such as the reference agent's, leaves it true. DOC.4's generated table makes it complete.
  - DOC.4's generated block, refreshed when the first release ships (answer 10), replaces all of this.
- **The glossary and the README's vocabulary (design point 3).**
  - At the base the lint's target set is package descriptions, export names, schema ids and package Markdown files only (`targetSet`, ADR-039). None of this ticket's files is in it, and this ticket does not change it.
  - The README says "AI agent" on first use. REQ-ARCH-109 as A2-02 revises it permits that on the root README "whether or not the lint checks them", so no lint allowance is brought forward.
  - Deliverable 9's interim case holds every other rule on every new file, and the first-use rule on the README, until DOC.3's grown lint and its ADR amending ADR-039 replace it.
  - Every other file keeps the ban on bare "agent", as DOC.3 keeps it on the root community files and `.github/`.
  - If the coordinator prefers no interim case, the README avoids the word entirely, at a cost to what a visitor learns in its first sentence.
- **The code of conduct's contacts under HUMAN-H9 (design point 4).**
  - The file is DOC.3's in its design, except the preface. Its contact and roles read "not yet named", as GOVERNANCE.md's roster does, so it is true as it reads. The operator confirmed this on 2026-12-07: "Leave it unnamed (Recommended)" (item 42).
  - The preface ties the code's start to the contact being named, not to the release gate, and asks everyone in the project's spaces to follow it meanwhile (the coordinator's ruling under item 40, ruling 2 point 8).
  - The HUMAN-H9 note moves here with the file. DOC.3's amendment note says it is not appended twice.
  - The withheld claim is cited under D-T16-5, and no row is opened.
- **Requirement ids (design point 5): form A, bind without stamping.**
  - No requirement id is indexed to DOC.0, and DOC.3 and DOC.4 stamp none ("None", each). The docs rows of §13.6 are T113's and T114's, at their own layers.
  - So this ticket stamps nothing, and the validator reads no `reqindex` line of its own. Its § Requirement IDs names no id.
  - It honours as constraints the rows § Load lists: the vocabulary (REQ-ARCH-109 with A2-02, REQ-POS-521), the positioning (REQ-POS-120, REQ-POS-1400), the status (REQ-ARCH-1203, REQ-ARCH-1210, REQ-KRN-227, REQ-DX-611, REQ-DX-623), the governance texts (REQ-PLAT-600 to -603, REQ-PLAT-624) and confidentiality (REQ-SCOPE-102).
- **Why the package READMEs wait.**
  - DOC.3's generated header carries the same facts under a test, and would replace a hand line wholesale.
  - Package READMEs are inputs to the glossary lint, the published-text scan, LV-13 and package tests (the `documents-yaml` copy; the `sandbox` and `egress` pins), so a line in all 23 moves many checks for little gain.
  - T94o rewrites `sdk`'s README.
  - A relative link back to the root breaks in a packed tarball.
- **SECURITY.md and GOVERNANCE.md.**
  - **SECURITY.md went stale on 2026-12-07.** Its Status says no private route has been set up, and the operator set one up (item 41). Its Reporting section left a reporter nowhere to go. Deliverable 5 rewrites those two sections, and changes :36's words only. Its supported-version table and its targets stay true and pinned, and its "no URL" rule holds.
  - **The report's holder.** The Private security evidence section says reports are encrypted under the project's own keystore, and :36 said that until those mechanisms exist, nothing holds private evidence. A report made through GitHub arrives privately in the repository's Security tab (addendum 29's question), held by GitHub, not by those mechanisms. So :36 now says the project's own stores hold no private evidence (ruling 3), and the rewritten Reporting section says where a GitHub report is kept.
  - **GOVERNANCE.md** is unchanged. Its roster names roles, never people, and its HUMAN-H8 and HUMAN-H9 tokens are pinned by the same test.
- **Operator follow-ups.** None is open. `notes.md` § 6 records the detail:
  - done by the operator: the visibility, the description, the topics and private vulnerability reporting. The four labels the forms use already exist;
  - decided by the coordinator under item 40 (ruling 2): Discussions stay off; no social preview before HUMAN-H8; `AGENTS.md` and `CLAUDE.md` stay until DOC.2; the spec's appendix rows stay (ratified, append-only); `style.md` :38–40 and :67 and CONTRIBUTING.md:50 stay; a citation file waits on H8 and H9.

  The GitHub rendering check is the V row.
- **The size, at the earlier prices** (`notes.md` § 8 by file):

  | deliverable | earlier | 1.7× | 2.1× |
  |---|---|---|---|
  | 1 README | 152 | 258 | 319 |
  | 2 to 4: code of conduct, SUPPORT, CONTRIBUTING's sections, H9 conduct note | 101 | 172 | 212 |
  | 5 and 6: SECURITY.md's two sections, H9 route note, forms, `config.yml`, PR template | 208 | 354 | 437 |
  | 7 start page | 46 | 78 | 97 |
  | 8 the two fixes | 2 | 3 | 4 |
  | 9 front-door test, `governance.test.mjs`, `PUBLISHED_TEXTS`, `turbo.json` | 251 | 427 | 527 |
  | 10 ADR | 100 | 170 | 210 |
  | **total** | **860** | **1,462** | **1,806** |

  About 288 under the read budget's 1,750 at 1.7 times. At 2.1 times, the highest recent landed ratio, the whole is about 1,806, about 56 over. There is no planned cut and no mid-run checkpoint. If the measured changed lines pass about 1,750 before deliverable 9's test is complete, the worker commits, stops and returns PLAN-CHECK DOC.0; the candidate moves are deliverable 7's start page, then deliverable 8's fixes, each back to DOC.3.
- **Why this is an insert.** The operator asked for the work at the front of the build (addendum 27). DOC.3 and DOC.4 stay where they are, because their tested parts need T113, T114 and DOC.1.
- **Reviews.** Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
