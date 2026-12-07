# DOC.3 — Public docs foundation: the docs index, community files and package READMEs

- **Sequence:** 147a of 148 (docs 3) · **Phase:** docs · **Kind:** docs
- **Tag:** docs
- **base_branch:** current checkout
- **Depends on:** DOC.1
- **Run:** `implement-spec spec=docs/tickets/147a_DOC.3__public-docs-foundation.md live_verification=false`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1,290 changed lines excl. generated/fixtures, read at up to 1.75× from T66 on; estimated in formatted lines (estimate about 1,795 formatted lines, against 2,257, which is 1.75 × 1,290, with an allowance for fixing T113's and T114's pages; the ADRs count, as T37a's did; the generated package headers do not)

## Goal

Give Heniochos the foundation of a public, open-source documentation set, so that DOC.4 can write the landing README on top of it. This ticket makes five things true:
- **One public docs set.** It is defined once, by rule, and checked offline.
- **A reader's index.** It routes a newcomer by need (tutorials, how-to guides, reference, explanation) to the docs the chain already wrote, around the internal design and build record.
- **The community-health files** that GitHub surfaces. Each waits, in its wording, on the release-gate HUMAN rows that own its facts.
- **Consistent package READMEs.** Each package README carries a generated header, held by a test, and a how-to page gives the shared structure.
- **The existing checks reach the new files.** The glossary lint and the published-text scan cover the public set. The glossary lint applies REQ-ARCH-109 as Amendment 2 revises it: "agent" and "AI agent" are allowed on the public documentation surfaces only.

This ticket publishes nothing. It changes no GitHub setting, opens no account and posts nothing. It writes no root `README.md`: DOC.4 does.

**The operator's request (2026-11-18).** The operator asked for a ticket at the end of the chain that overhauls the public README docs to excellent open-source norms, with visuals in the landing README, so that Heniochos can be presented as a respectable open-source project. The request is quoted verbatim in this insert's research record. Its scope did not fit one fresh-context run, so it is split at its weakest seam:
- DOC.3, this ticket, is the foundation: the set, the checks, the index, the community files and the package READMEs;
- DOC.4 (`147b_DOC.4__landing-readme.md`) is the landing page: the root README, its diagrams, the status block, the quickstart, `project-record.md`, the comparison, the FAQ and the reception review.

The two rows sit between DOC.1 and DOC.2, the operator's answer to open question B (2026-11-18): "Just before DOC.2 (Recommended)". DOC.2 depends on DOC.4 and still runs last. Its refresh of the AGENTS.md hierarchy covers these rows' commands, `.github/` files and docs index.

**Facts this contract rests on, at commit be015b1 (T67's close).** Re-confirm each at build time; DOC.1, the round-1b tickets and later inserts will have changed some.
- **No root `README.md` exists.** `docs/README.md` is the coordinator's living map of the internal record, with its mode table (:10), and GitHub shows a root README before it.
- **T16's governance texts.** `CONTRIBUTING.md`, `GOVERNANCE.md`, `SECURITY.md`, `LICENSE` and `NOTICE` are T16's. `tooling/test/governance.test.mjs` pins sections of the first three by heading and text:
  - `section(text, "No runtime authority")` (:111, :114);
  - the "Name and trademarks" sentence with its `HUMAN-H8` (:160);
  - the DCO deferral sentence (from :55) and the SECURITY status sentence (from :119).

  SECURITY.md may hold no URL (:124). CONTRIBUTING.md gained a "Code style" section in T65a (:37), which lists `pnpm format`, `pnpm format:check`, `pnpm lint` and `pnpm lint:fix`, and names `docs/contributing/style.md` (:39, in a code span).
- **The published-text scan.**
  - `tooling/admission/project-licence.mjs:19` lists `PUBLISHED_TEXTS` (NOTICE, CONTRIBUTING.md, GOVERNANCE.md, SECURITY.md).
  - `checkProjectLicence` (:51) adds each workspace package's `package.json` and README (:70–98).
  - `scanPublishedText` (:34) flags a contact address or `@handle`, provenance wording other than the neutral phrase (its patterns include "inspired by", :27), and a trademark claim.
- **The glossary lint.**
  - **Its target set** (`tooling/glossary/lint.mjs`, `targetSet` :250; ADR-039) covers each product package's `package.json` description, its Markdown files outside `test/` and `fixtures/`, and its name, export subpaths, export names and schema ids. ADR-039's revisit trigger names "a non-package product surface".
  - **The rule this ticket changes.** The `bare-agent` rule (:113) bans `agents?`, except for "agent definition", "reference agent", "coding agent" and "AGENTS.md".
  - **Three hits against the T16 texts:**
    - GOVERNANCE.md:32, the heading `No runtime authority`, pinned at :111;
    - GOVERNANCE.md:42, `HUMAN-H8`, which trips `unqualified-id` (:106) and is pinned at :160;
    - CONTRIBUTING.md:33, `in its manifest`, which no test pins.
- **REQ-ARCH-109 as Amendment 2 revises it** (item A2-02, entries R01b and R01a, approved by the operator on 2026-11-20). It lands at T77's close, before this row; re-confirm it. The revised row reads, in part: "On three public surfaces, the root `README.md`, the public documentation pages and the repository description, "agent" or "AI agent" may be used, qualified on first use, whether or not the lint checks them. Package READMEs and API identifiers keep the ban, and no other form's rule changes." The banned forms also bind "every surface the glossary lint checks, with the exclusions its target-set ADRs record (the build's glossary-lint target-set ADR and any ADR that amends it)"; at be015b1 that ADR is ADR-039, and this ticket's ADR is such an ADR.
- **The style gate** (T65a to T65c; ADR-226; `docs/contributing/style.md`).
  - Prettier (width 100, `.prettierrc.json`) formats code only, under `packages/`, `tooling/` and `examples/`, plus the root config modules. `.prettierignore` excludes `docs/` and every `*.md`, `*.yml`, `*.yaml` and `*.json`.
  - ESLint (`eslint.config.mjs`, `tooling/eslint/`) lints every package, the tooling and the examples.
  - `pnpm format:check` and a whole-tree `pnpm lint` gate every commit that changes code, and every final gate from T66 on.
  - Loosening the configuration needs the operator's own answer, and a second configuration file anywhere fails `tooling/test/style-gate.test.mjs`.
  - `style.md` is a living public contributor page. Its :17 says "From T66 on", a build-process id, and its :123 names "OpenAI Agents SDK" and "Cloudflare Agents".
- **The package READMEs.** There are 17, with no shared structure. Their prose cites about 58 build ticket ids (for example `packages/sandbox/README.md:11`: "T61's `./macos` subpath"). Package tests read them:
  - `packages/sandbox/test/surface.test.ts:52` requires `T61`, and `packages/egress/test/surface.test.ts:56` requires `T59`;
  - testkit's `docs.test.ts` slices sections by heading (:12, :67) and pins their order (:71–72); compose's `docs.test.ts:12` pins its section order;
  - the first `ts` fenced block is read by contracts' `docs.test.ts:101`, documents-yaml's `docs.test.ts:43`, compose's `docs.test.ts:44` (under "## Example") and testkit's `docs.test.ts:52`;
  - `packages/kernel/test/budget.test.ts:235–236` reads the README's dimension table;
  - authority, effects, keystore and sandbox tests read README strings.
- **No `.github/` directory exists.** Project rule 3 forbids any workflow file, and `governance.test.mjs:70` and `tooling/sweeps/hosted-ci.mjs:11` hold that.
- **The package template.** `tooling/package-template/` has no README, and `tooling/test/licence.test.mjs` packs it, so it gains none here.
- **The round-1b docs tickets are skeletons at be015b1.**
  - T113 owns the docs tooling, the census join (REQ-DX-600) and the part-page template. T12's contract says the docs page "will later plug into" that template.
  - T114 owns the onboarding walks, synthetic Path A among them (REQ-DX-607, -618).
  - T110 owns the `reference-agent` docs page.
  - T119 runs LV-13 over the docs and examples.

  Read their landed contracts, outputs and run ledgers; DOC.3 builds on what they landed and never makes a second copy of it.
- **Records opened after REC.1 need a backlog landing.** `check-backlog.sh` (the `reconcile-build` skill's script) requires every `docs/adr/ADR-*.md` and every OPEN DEFERRALS row to sit in exactly one `docs/build/BACKLOG.csv` row. BM-TAIL-03 permits DONE only with no OPEN deferral that lacks a landing. REC.1 runs before this row.

## Load (read these — do not re-read others)

- **This insert's research record:** `docs/planning/reviews/2026-11-18_insert-DOC.3/research.md`. It holds the norms, the comparables and the reasons for each choice below. Do not fetch them again; this ticket makes no network read.
- **Skills, by section:**
  - `refresh-repo-docs` ("Never write a claim you didn't verify", Phase 2's editing standards, and its detector, run at close);
  - `agent-docs` (its freshness detector only, run at close; this ticket edits no file in the AGENTS.md hierarchy);
  - `reconcile-build`'s `check-backlog.sh`, run at close.
- **Spec rows** (`docs/2_canonical_spec.md` at the pinned SHA256, with Amendment 2). Each is cited here as a constraint the deliverables honour; none is indexed to this ticket.
  - §13.6, the section text: "Public docs exist only after a release gate (OBS-U6-001)". Also REQ-DX-600, -606, -611, -615, -618, -621, -622, -623 (C1: no usability claim before its tasks run), -624 and -625.
  - §13.3: REQ-PLAT-600, -601, -602, -603, -623 (C1) and -624.
  - §4.1: REQ-ARCH-114 (one docs site); REQ-ARCH-109 as revised by Amendment 2 (A2-02), and REQ-POS-521 (the glossary lint).
  - The release gate: REQ-ARCH-1210. Confidentiality: REQ-SCOPE-102 and -104, with hand-off §4.5's neutral-phrase rule (Q-61) and §7.5's list of HUMAN-H11 items.
- **Design record:** U6 §3.2 (`docs/design/U6_docs_onboarding.md:131–163`: the proposed table of contents and the repeated part-page template) and U6 F7 (:89–98: docs hygiene is not usability evidence).
- **Code and configuration** (re-confirm at build time):
  - `tooling/glossary/lint.mjs` (`RULES`, `targetSet`, `proseLines`, `lintItems`) and `tooling/admission/project-licence.mjs` (`PUBLISHED_TEXTS`, `checkProjectLicence`, `scanPublishedText`);
  - `tooling/test/governance.test.mjs`, `tooling/test/glossary.test.mjs` and `tooling/test/style-gate.test.mjs`;
  - `docs/contributing/style.md`, `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, and ADR-226;
  - `tooling/lib/common.mjs`, `tooling/lib/git.mjs` (`candidatePaths`) and `tooling/lib/workspace.mjs` (`listMembers`);
  - `tooling/graph/graph.mjs` (`BUILD_TIER`, `loadGraph`), `tooling/graph/examples.mjs` (`EXAMPLE_INDEX`), and T26's census module;
  - `tooling/test/whole-tree.mjs` and ADR-214's list rule;
  - `docs/2_canonical_spec_artifacts/package-graph.csv`, `examples/index.csv`, `package.json`, and each C0 workspace package's `package.json`, README and every test that reads that README (find them with `grep -l README packages/*/test/*`);
  - whatever T113 and T114 landed for docs: its docs source root, census join, snippet runner, `llms.txt`, walks and part-page template.
- **Records:**
  - DOC.1's contract and run ledger (`docs/build/runs/DOC.1.md`), and DOC.2's contract, which runs after this row;
  - the HUMAN-H8, -H9, -H10, -H11 and -H16 markers;
  - DEFERRALS rows D-T16-4, -5 and -6, the OPEN P rows for H16, H9 and H8 (re-confirm their status);
  - ADR-038, ADR-039, and T16's ADR-092 to ADR-094;
  - LEDGER GATE DECISIONS, for the operator's answers quoted in § Notes. The coordinator writes their rows from this insert's `ledger-lines.md` §3a, and Amendment 2 writes answer 1's;
  - `docs/README.md`, `docs/build/BACKLOG.csv` and `docs/build/BACKLOG.md`.
- **Chain table and rules:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, `§ Human prerequisites` and `§ Out of scope`.

## In scope — deliverables

1. **The public docs set, defined once.** One tooling module, `tooling/docs/public.mjs` (re-confirm the name against T113's docs tooling, and extend that tooling if it already holds such a set), exports the set as a rule, never as a hand list:
   - every root Markdown file except `AGENTS.md` and `CLAUDE.md`, which DOC.2 owns;
   - every Markdown and YAML file under `.github/`;
   - the docs index tree (deliverable 3) and every Markdown file under `docs/contributing/`;
   - every Markdown file of a C0 workspace package outside its `test/` and `fixtures/` directories;
   - every Markdown file under `examples/`;
   - the docs files T113 and T114 landed, by their recorded paths.

   The rest of `docs/` (spec, design, research, planning, tickets, build, ADRs) is the internal record and outside the set. The set links into it and never edits it.

   **The public documentation pages.** The module also names the subset that is REQ-ARCH-109's (A2-02) "public documentation pages":
   - the docs index tree;
   - `docs/contributing/`;
   - the docs pages T113 and T114 landed.

   The docs index tree is the index page's directory and its descendants. It is never `docs/` itself and holds no internal-record file. No file under `packages/` or `examples/` is a documentation page. This is stricter than A2-02, never looser.

   With the root `README.md`, these are the surfaces where "agent" and "AI agent" are allowed (deliverable 2). Package READMEs, the root community files, `.github/` and `examples/` are not documentation pages in that sense, and they keep the ban.

   **The data loader.** The same module exports the data loader that DOC.4 reuses. It projects T113's census join and T26's census where they hold a field, and adds only what they lack. For each C0 workspace package, from `package-graph.csv` × `listMembers` × `examples/index.csv`, it gives:
   - the name, part, plane, kind, tier and C0 dependencies;
   - the description and version, from `package.json`;
   - the example and kit paths, and the API report files;
   - the spec section anchor, found by parsing the spec's `` ### N.N `part` `` headings and their `<a id>` anchors. A satellite takes its part's anchor.

   **Generated blocks.** It also owns the generated-block markers, `<!-- heniochos:generated <name> … -->` … `<!-- /heniochos:generated <name> -->`. Then:
   - `pnpm docs:write` writes every generated block;
   - `pnpm docs:check` fails on drift, as `schemas` and `schemas:check` do.

   A bare `pnpm docs` is never used: pnpm 10 hands `docs` to `npm docs`, a registry lookup. (REQ-ARCH-114; REQ-DX-600, consumed)
2. **Offline checks over the set.** `pnpm docs:check` runs four checks, and a tooling test runs it over the real tree. No check reads the network.
   - **Links.** Every relative link and image path resolves to a tracked file (`candidatePaths`). Every `#anchor` resolves to a heading slug, computed GitHub's way (the ADR states the rule and its residual), or to an explicit `<a id>`. No link points into a gitignored path, `local-only-docs/` or an absolute local path. No link, file-level included, points to a file that holds a HUMAN-H11 item (hand-off §7.5). No link points to any file under `docs/build/`: the operator's answer of 2026-11-20, received 03:41:07Z, was "No links into docs/build". The check fails on such a link anywhere in the public set, as `docs.public.build-record-link`. It reads inline links and images, reference definitions, HTML `href`/`src` and autolinks, bare URLs included, resolves each relative target against its file, and fails when the resolved path, or any URL's path, is `docs/build` or lies under it, or any URL's path holds the segments `docs/build`, directory links included. External `http(s)` links are listed, never fetched, and must be `https`.
   - **Build-process ids.** Public prose names product things: parts, packages, exports, spec requirement ids and ADR ids. It names no build-process unit: a ticket id (`T<n>`, a tail id such as `CAP.1`), a marker id (`HUMAN-H<k>`, `GATE-G<k>`), a deferral id (`D-…-<n>`) or a shared-decision id (`SD-<n>`).
     - The check reads prose as `proseLines` does, so code blocks, code spans and link targets are blanked.
     - It covers every file of the set. `style.md:17`'s "From T66 on" is rewritten to the product fact it stands for.
     - Its one recorded exception is the `HUMAN-H<k>` tokens on T16's existing lines (CONTRIBUTING.md:17, GOVERNANCE.md:3, :42, SECURITY.md:5). `governance.test.mjs` pins three of them (:61, :122, :161); GOVERNANCE.md:3 is excepted because this ticket does not edit GOVERNANCE.md. The sections this ticket adds to CONTRIBUTING.md are checked like any other prose.
   - **Published text.** The scan covers the whole public set, by its rule. `checkProjectLicence` already scans package READMEs; every other file of the set joins `PUBLISHED_TEXTS`. Each file is checked for no contact address or handle, provenance wording only as the neutral phrase, and no trademark claim. There is no exception. (REQ-PLAT-600)
   - **Glossary.** The glossary lint's target set grows by the set's files outside packages, under a new ADR that amends ADR-039 (whose revisit trigger this is), and applies REQ-ARCH-109 as Amendment 2 revises it (A2-02).
     - **The one allowance.** On the root `README.md` and the public documentation pages (deliverable 1), and nowhere else, the `bare-agent` rule does not fire. "agent", "agents", "AI agent" and "multi-agent" pass there. Every other rule, and every other surface, is unchanged: package READMEs, API identifiers, the root community files, `.github/` and `examples/` keep the ban.
     - **How.** Each target-set item carries its surface. `lintItems` skips only the `bare-agent` rule on items whose surface is the README or a public documentation page; the allowance is a surface list, never a widened `allow` pattern. The ADR records the list and cites REQ-ARCH-109 (A2-02).
     - **First use, qualified.** The ADR mechanizes A2-02's "qualified on first use" this way.
       - The check reads each allowed file through `proseLines` (headings, table cells and link text kept) and joins each paragraph's lines. Code spans, fenced blocks, comments, URLs and link targets are blanked, as `proseLines` does, and any run of whitespace counts as one space when matching a qualifier.
       - Its first case-insensitive `\bagents?\b` hit, in reading order, headings and compounds such as "multi-agent" included, must lie inside "AI agent(s)", "coding agent(s)", "reference agent(s)" or "agent definition(s)" (the qualifier match is case-insensitive too).
       - Hits in `AGENTS.md`, or in a proper name on the ADR's closed list ("OpenAI Agents SDK", "Agent Development Kit", "Cloudflare Agents"), are skipped.
       - Later hits may be bare.

       A first hit that fails is a finding, `glossary.agent-first-use-unqualified`.
     - **The exception.** GOVERNANCE.md's two pinned hits are excepted by locator and rule, :32 `runtime` (`bare-runtime`) and :42 `H8` (`unqualified-id`), because T16's test holds them. The rest of GOVERNANCE.md is checked.
     - **The fix.** CONTRIBUTING.md:33's `in its manifest` is fixed, not excepted: it becomes `in its package manifest`, an allowed form.
     - **The baseline.** `o4r1-lint-baseline.csv` is a spec artifact and gains no entry. A public file that needs any other banned form is reworded.
   - **T113's and T114's pages.** They were written outside the target set. At plan time, run the grown checks over T113's and T114's landed pages and references, and put their fixes in the estimate. A finding in generated output is fixed in its generator or routed to the coordinator, never hand-edited.

     (REQ-ARCH-109 as revised by Amendment 2; REQ-POS-521)
3. **The reader's index.** It is one page: at T113's docs source root if T113 made one, else `docs/guide/README.md`. The ADR records which. If that root is `docs/` itself, the index goes to `docs/guide/README.md`, and the ADR records why. It routes by Diátaxis form, with each section mapped to U6 §3.2's headings:
   - **Tutorials** (Start): T114's synthetic Path A and the other walks it landed. This ticket writes no tutorial of its own (REQ-DX-607, -618 are T114's).
   - **How-to guides** (Operate, Lifecycle examples, Contribute): each package README's adoption section, T114's operate walks, CONTRIBUTING's development section (deliverable 4), `docs/contributing/style.md`, and the package README how-to (deliverable 5).
   - **Reference:** T113's generated references (REQ-DX-604), the API reports, the schemas, the spec's Appendix A requirement index and the glossary, and `llms.txt` for coding agents (REQ-DX-615).
   - **Explanation:** spec §1 and §2, and the ADR index. DOC.4 adds the README's "How it works", `project-record.md`, `comparison.md` and `faq.md`.

   Coverage: every C0 package README, every walk T114 landed, T113's references and `llms.txt` are reachable from the index within two links. Each entry names its tier and labels C0 local, C1 and C2 paths apart (REQ-DX-611).

   `docs/README.md` is the coordinator's living file. The one row it gains for the index (mode `living`) is drafted in the run ledger and the PR body for the coordinator to apply, never edited by this ticket.
4. **Community-health files**, at the locations GitHub documents (root or `.github/`; research record §2):
   - **`CODE_OF_CONDUCT.md`: the Contributor Covenant 2.1, adopted by reference.** This is the operator's answer of 2026-11-20 (received 00:36:10Z), "Adopt by reference (Recommended)". It supersedes the verbatim path of the 2026-11-18 answer, and the file is short and project-written:
     - **A preface.** As CONTRIBUTING's Deferred parts do, it says the code takes effect at the first public release gate, when its reporting contact and enforcement roles are named.
     - **The adoption.** The project adopts the Contributor Covenant, version 2.1, and links its canonical text, `https://www.contributor-covenant.org/version/2/1/code_of_conduct/`. It stays on 2.1 and never adopts 3.0: the operator's answer of 2026-11-20 (received 03:04:40Z), "Stay on 2.1 (Recommended)".
     - **The project's own reporting and enforcement sections.** They say where a report goes, how it is handled and kept confidential, and who decides an outcome. The contact and the roles are placeholders until the operator names them, and no person or address is named. They state the project's own process and never restate the Covenant's enforcement guidelines or impact ladder; the link carries them.
     - **No Covenant text** beyond its name and version. Nothing is copied, so nothing enters the copied-source ledger, and the file states no licence of the Covenant's.

     GOVERNANCE.md's roster (:7–13) has no conduct role, and enforcement is a charter-level matter (:22). The conduct reporting contact and enforcement roles join HUMAN-H9, the operator's answer of 2026-11-20 (received 03:04:40Z): "Fold into HUMAN-H9 (Recommended)". So this ticket appends one dated note at the end of `docs/tickets/132_HUMAN-H9__obs-l4-003.md`. It is a marker file, so the note is appended, never a rewrite:

     > Amended <date -u +%F>: The conduct reporting contact and enforcement roles join this row, the operator's answer of 2026-11-20, "Fold into HUMAN-H9 (Recommended)" (LEDGER GATE DECISIONS). The contact and roles this row names also fill `CODE_OF_CONDUCT.md`'s placeholders.
   - **`SUPPORT.md`.** Where to get help: the index, the package READMEs, issues through the templates once the repository is public, and SECURITY.md for vulnerabilities. It names no chat, forum or channel that does not exist and promises no response time before staffing is named (HUMAN-H9).
   - **`.github/ISSUE_TEMPLATE/`.**
     - Three issue forms (`bug-report.yml`, `feature-request.yml`, `docs-issue.yml`), each with a name, a description and at least one required field. The bug form asks for the commit (`git rev-parse --short HEAD`, since nothing is released), the platform and Node version, and the package.
     - Each form warns: never paste credentials, tokens or captured run content, and never suggest disabling the sandbox as a workaround.
     - Each form's description routes vulnerabilities to SECURITY.md.
     - `config.yml` sets `blank_issues_enabled: false` and has no `contact_links`. Those need an absolute URL that does not exist before publication, and a placeholder URL is forbidden.
   - **`.github/pull_request_template.md`.**
     - The checklist: summary; linked issue; tests added; `pnpm typecheck`, `pnpm test`, `pnpm format:check`, `pnpm lint` and `pnpm docs:check` run; API reports regenerated if the public surface changed; third-party material disclosed; generated material reviewed by its human contributor (CONTRIBUTING's terms).
     - A `## Lint and format exceptions` section, as `style.md` requires of every PR body.
     - Sign-off follows CONTRIBUTING's DCO section, which is deferred to the first public release gate; the template claims no enforcement.
   - **`CONTRIBUTING.md` gains three sections**, after the existing ones, and leaves every tested section and its "Code style" section byte-unchanged:
     - "Development": the prerequisites from `package.json` `engines` and `packageManager`, and the build, typecheck, test, `lint:glossary` and `docs:check` commands, each verified (AC8). The format and lint commands are linked to the "Code style" section, never listed a second time. No LV-11 leg, sweep or overlap scan is listed or explained (project rule 3; Q-61).
     - "Reporting issues": the forms, and vulnerabilities to SECURITY.md;
     - "Documentation": the public set's rules, generated blocks, the "agent" allowance and its first-use rule (the word written in a code span, since CONTRIBUTING.md keeps the ban), the rule against links into `docs/build/`, and the package README how-to.

   No file under `.github/workflows/`. SECURITY.md and GOVERNANCE.md are not edited. (REQ-PLAT-601, -602, -603, -624)
5. **Package READMEs, made consistent.**
   - **The generated header.** Each C0 workspace package README starts with its title, the package name in a code span (# `@heniochos/<name>`), then the generated header block from deliverable 1's data. The header's dependency and example link texts are code spans too, so a name such as `reference-agent` reads as an identifier. It is one short line group:
     - plane, part, kind and tier, the tier linked to spec §3.1;
     - the version, marked unpublished;
     - the C0 dependencies, linked to their READMEs;
     - the smallest example and the kit, from `examples/index.csv`;
     - the API reports, the spec section and the licence.

     The header holds no fenced block, moves no pinned section and keeps the glossary's ban on bare "agent".
   - **The how-to.** One short how-to page, `write-a-package-readme.md` beside the index, gives the shared structure. It is T113's part-page template where T113 landed one, which the page cites and does not copy. Otherwise it is U6 §3.2's part-page sections in order.
   - **Prose fixes.** Build-process ids in package README prose (deliverable 2) are rewritten to the product thing they stand for. A claim this ticket cannot verify is not rewritten into a new claim; it is recorded for the coordinator. DOC.1 has already converged these READMEs' claims; this ticket changes their structure and vocabulary, not their substance. Moving an id into a code span is not a fix; the sentence names the product fact. A `docs/build/` link an earlier ticket wrote is replaced by its spec anchor or test file, or routed to the coordinator.
   - **The package tests stay green.** Every package test that reads its README passes. A pin on a ticket id (sandbox `T61` and egress `T59` at be015b1) is converted, in its own commit, to the product fact it stands for (BM-TEST-01). `documents-yaml`'s README copy of `examples/documents/frontmatter.ts` stays byte-equal.

   (REQ-DX-600, -621, -622, -625, consumed)
6. **The tooling follows the style gate.** Every module and test this ticket adds or changes:
   - passes `pnpm format:check` and `pnpm lint`;
   - follows `docs/contributing/style.md`: named exports, JSDoc on each export, functions near 40 lines and never over 80, symbols cited in comments rather than line numbers, and tests that read the syntax tree or whitespace-insensitive text, never source layout.

   No ESLint or Prettier configuration changes, and `.prettierignore` is untouched, so Markdown and YAML stay unformatted. A lint or format exception is listed in the PR body under `## Lint and format exceptions`.
7. **Records.**
   - **Two ADRs:**
     - (a) the public docs set: its rule, the public documentation pages, its four checks, the generated-block convention, the data loader, the index's place and its Diátaxis × U6 mapping, and the glossary amendment of ADR-039. That amendment covers the grown target set, the per-surface `bare-agent` allowance with its first-use rule (REQ-ARCH-109 as revised by A2-02), and the GOVERNANCE.md exception;
     - (b) the community files and package headers: each file's owner and the HUMAN row it waits on; the code of conduct's adoption of the Contributor Covenant 2.1 by reference, with the operator's answers of 2026-11-18 and 2026-11-20 (00:36:10Z and 03:04:40Z) verbatim and dated; the conduct contact's fold into HUMAN-H9; and why `config.yml` has no contact links.
   - **Withheld claims.** For each HUMAN row whose withheld claim these files touch (H8, H9, H16), cite its OPEN P row in the PR and the run ledger, and open no new row. At be015b1 these are D-T16-6 (H8), D-T16-5 (H9) and D-T16-4 (H16). A second deferral of the same obligation stops the chain (DEFERRALS rule 5).

     HUMAN-H11 gets no row. No ticket depends on it, its trigger is past by this row, and AC6 shows instead that no file states the record is published or publishable.

     **No P row for the conduct contact.** Under the operator's answer "Fold into HUMAN-H9 (Recommended)", the conduct reporting contact and enforcement roles are HUMAN-H9's, through the dated note of deliverable 4. Their withheld claim is cited under D-T16-5, H9's existing P row, and no new row is opened. The separate row earlier drafts proposed was never written, so dropping it keeps DEFERRALS append-only.
   - **The backlog.** Each ADR this ticket writes, and any row it opens, gets an appended `docs/build/BACKLOG.csv` row and `BACKLOG.md` line, with its landing. `check-backlog.sh docs/build/BACKLOG.csv docs/build docs/tickets` exits 0 at close.
   - **The run ledger's claims table:** every factual sentence this ticket writes, with its evidence (file:line, or a command and its result).

## Out of scope

- **DOC.4's work:** the root `README.md`, its diagrams, the status block, the quickstart, `project-record.md`, the comparison, the FAQ, the reception review and any launch draft.
- **Claims in docs that DOC.1 converged.** DOC.1 owns their correctness (`refresh-repo-docs`). This ticket re-verifies only the sentences it writes or rewrites.
- **The AGENTS.md hierarchy:** DOC.2. No edit to `AGENTS.md` or `CLAUDE.md`.
- **The docs tooling, census join, references, snippet runner, `llms.txt` and walks:** T113 and T114. This ticket consumes them and writes no second version.
- **The internal record.** Nothing under `docs/` is edited, moved or deleted, except the index tree, `docs/contributing/style.md`'s one id fix, the dated note appended to HUMAN-H9, and the build records this ticket writes or appends (its ADRs, run ledger, PR body, any DEFERRALS row it appends, BACKLOG rows, BUILD_INDEX and LEDGER). The one `docs/README.md` row is drafted for the coordinator, never written here. No quote from the five HUMAN-H11 items (hand-off §7.5), and no link, file-level included, to a file that holds one.
- **T16's governance texts,** beyond deliverable 2's one-word CONTRIBUTING fix and deliverable 4's added sections: SECURITY.md, GOVERNANCE.md, LICENSE and NOTICE are unchanged.
- **The style configuration.** No change to `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `.editorconfig` or `tooling/eslint/`.
- **Any other glossary rule.** Only `bare-agent` gains an allowance, and only on the surfaces A2-02 names.
- **The operator's facts:**
  - names, contacts, a private reporting route, and the code of conduct's contact and enforcement roles (HUMAN-H9, with its appended note);
  - the name's clearance, a logo or wordmark (HUMAN-H8);
  - the purge (HUMAN-H11);
  - the DCO decision (HUMAN-H16);
  - deployment legal scope (HUMAN-H10).
- **GitHub settings and anything public:** repository description, topics, social preview, Discussions, labels, private vulnerability reporting, releases, any account or channel, and any publication (REQ-ARCH-1210; project rule 7).
- **No new dependency.** The issue forms are parsed with the workspace's existing `yaml` devDependency. No Mermaid, Markdown or link-check package is added.
- **Usability claims.** No time-to-first-run, readability or accessibility claim (REQ-DX-623, C1; U6 F7).

## Acceptance criteria

- [ ] AC1 — **The set.** The module exports the set by its rule, the public documentation pages, the data loader and the generated-block convention. A fixture tree test shows:
  - each rule's members are in, `docs/contributing/` among them;
  - `AGENTS.md`, `CLAUDE.md`, the internal record, and `test/` and `fixtures/` files are out;
  - a new root Markdown file joins with no code change;
  - package READMEs and the root community files are not documentation pages.

  `pnpm docs:write` followed by `pnpm docs:check` is clean on the real tree. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **The checks fail on their findings.** `pnpm docs:check` passes over the real tree. In-memory fixtures each fail with exactly the finding they target:
  - a missing link target;
  - a bad anchor;
  - a duplicated heading slug resolved the way the ADR states;
  - a link into a gitignored path;
  - a file-level link to a file that holds a HUMAN-H11 item;
  - a link to `docs/build/BUILD_INDEX.md` from a docs page, and one to `docs/build/readouts/` from a package README (`docs.public.build-record-link`);
  - the same finding for a reference-style link, an `<a href>`, `../build/LEDGER.md` from the index, and a URL whose path holds `/docs/build/`;
  - an absolute local path;
  - an `http:` link;
  - `T61's` in a package README's prose;
  - `D-T16-5` in SUPPORT.md;
  - `SD-045` in an `examples/` Markdown file.

  The same tokens inside a code span pass. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **The glossary and published-text checks reach the set, with the one allowance.** `pnpm lint:glossary` passes with the new target set, and the ADR lists its allowance surfaces and its one exception, GOVERNANCE.md. The published-text scan covers every file of the set.

  Mutations each fail:
  - "an AI agent" in a package README (`bare-agent`; package READMEs keep the ban);
  - "agents" in SUPPORT.md (`bare-agent`; root community files keep the ban);
  - a docs page whose first hit is a bare "agent" (`glossary.agent-first-use-unqualified`);
  - a docs page whose first hit is a "## Agents" heading (the same finding);
  - a docs page whose first hit is "multi-agent" (the same finding);
  - a bare `session` on a docs page (glossary; no other rule changes);
  - an email address in CODE_OF_CONDUCT.md;
  - a `@handle` in an issue form;
  - "™" in the PR template;
  - "inspired by" in the index.

  These pass: a docs page that says "AI agents" first and "agents" after; a docs page where "AI" ends one line and "agents" starts the next, in one paragraph; and "OpenAI Agents SDK" on a docs page.

  T16's `governance.test.mjs` passes unchanged. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **The index.** It sits where the ADR says and labels each entry by Diátaxis form and tier. A test shows that every C0 package README, every T114 walk, T113's reference outputs and `llms.txt` are reachable from it within two links. Removing one package's entry fails the test. The drafted `docs/README.md` row is in the run ledger and the PR body. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **The community files.**
  - CODE_OF_CONDUCT.md exists, with its preface, its adoption of the Contributor Covenant 2.1, the `https` link to the canonical text, and its own reporting and enforcement sections with their placeholders. A test checks each of these by heading and link. That the sections are project-written, with no Covenant text beyond its name and version, is AC6's review.
  - SUPPORT.md, the three issue forms, `config.yml` and the PR template exist at GitHub's documented paths.
  - Each form parses with `yaml` and has a name, a description, at least one required field and the credential warning. `config.yml` reads `blank_issues_enabled: false` with no `contact_links`.
  - No file exists under `.github/workflows/`.
  - Every relative link in them resolves (AC2).

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **The HUMAN rows are honoured, never pre-answered.**
  - No new or changed file names a person, contact, handle, private route, conduct or security contact, maintainer, response time, trademark status, logo or DCO enforcement.
  - No file states that the design and build record is published, or publishable as it stands.
  - CODE_OF_CONDUCT.md holds no Covenant text beyond its name and version.

  The published-text scan and a review of the diff, recorded in the run ledger, show all three. SECURITY.md, GOVERNANCE.md, CONTRIBUTING's tested sections and its "Code style" section are byte-unchanged (`git diff --stat` and the test). Each withheld claim cites its existing P row, and no new P row is opened. The HUMAN-H9 note is appended at the end of the marker and changes no earlier line (`check-build-memory.sh . --staged`). *(agentic · layer: engineered)*
- [ ] AC7 — **The package READMEs.**
  - Each C0 workspace package README starts with its title and the generated header, equal to `pnpm docs:check`'s output.
  - No build-process id remains in their prose.
  - Every package test that reads its README passes, the converted sandbox and egress pins included.
  - Mutations each fail: drop a header, edit a header by hand, add a dependency link the graph does not hold, add `T90's`.

  The how-to page exists and cites T113's template where one landed. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — **The contributor commands are true.** Every command in CONTRIBUTING's "Development" section names an existing `package.json` script or file. Each was run in this ticket, or is a command the final gate runs, and its result is in the run ledger. No LV-11 leg, sweep or overlap scan is listed or explained, and the format and lint commands appear only in "Code style". *(deterministic · layer: engineered)*
- [ ] AC9 — **Claims, records and boundaries.**
  - The run ledger's claims table covers every factual sentence this ticket wrote, each with its evidence.
  - `refresh-repo-docs`' detector reports no broken reference over the set.
  - `check-backlog.sh docs/build/BACKLOG.csv docs/build docs/tickets` exits 0.
  - `agent-docs`' freshness detector is re-run and its result recorded. A critical issue it reports is recorded for DOC.2, which runs after DOC.4 and refreshes the AGENTS.md hierarchy over these files. This ticket edits none of those files.
  - `git diff` shows no change to `AGENTS.md`, `CLAUDE.md` or the style configuration. Within the internal record, it shows only `style.md`'s one id fix, the note appended to HUMAN-H9, and the build records this ticket writes or appends (its ADRs, run ledger, PR body, any DEFERRALS row it appends, BACKLOG rows, BUILD_INDEX and LEDGER).

  *(agentic · layer: engineered)*
- [ ] AC10 — **The gate passes on the final tree in the build's forms:**
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, with every exception listed in the PR body;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected (re-confirm). This run is recorded in the run ledger as the control for the two LV-11 checks whose inputs this ticket changes after GATE-ACCEPT: the `arch-109` glossary target set and its allowance, and `plat-600.project-licence`'s published texts. The operator's answer of 2026-11-20 (received 03:41:07Z), "Accept, with reruns (Recommended)", makes this run the recorded control;
  - `pnpm api` drift and semver;
  - `pnpm docs:check` and `pnpm lint:glossary`;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit;
  - **The LV-13 inputs.** The run ledger lists every LV-13 input this ticket changes, with its SHA256 before and after: the package READMEs and T113's and T114's pages. T113's offline snippet run is the recorded control, and GATE-LIVE-1 is not reopened. This is the operator's answer of 2026-11-20 (received 06:06:04Z), "Yes, with a record (Recommended)".

  New tooling tests keep the default bound and stay off ADR-214's list unless they are measured over 30 s doing whole-tree work. *(deterministic · layer: fixture-verified)*
- [ ] *(live-read)* The artifact this row writes cites the live state it describes: the CI read of every open PR in the stack (`ci-boundary.sh --stack --no-wait` output with its `read_at` — BM-CI-01); where the build has a production surface, a probe-run record (id, `date -u`, result, sha256) no older than 24 h at the commit. A statement about production state with no such citation is removed, not written.
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it. The PR lists the rows of § Load that it honours as constraints, the glossary row as Amendment 2 revises it among them, without claiming any of them.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **confidentiality:**
  - published text uses only the neutral phrase (Q-61) and names no predecessor or earlier program of any kind;
  - no build context opens the term list, `local-only-docs/` or `.env`;
  - no public file quotes a HUMAN-H11 item or links a file that holds one;
  - no public file explains the overlap scan.
- **library of parts:** the package headers state each package's own dependencies and standalone example from the graph and the example index, never a composition as a requirement.
- **enforced safety by default:** no doc or template suggests disabling the sandbox or approvals as a workaround.
- **live-first acceptance:** every status word names its layer, and nothing is written above its layer. The release-group rows stay reported `release-gate`.
- **secrets:** the issue forms warn against pasting credentials or captured run content.
- **precedence and the settled-wording table:** Q-68 (Apache-2.0), Q-61, and REQ-ARCH-109 as revised by Amendment 2.
- **out of scope:** no publication.
- **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.
- Project rule 7 (publication) and rule 3 bind every file under `.github/` and CONTRIBUTING's added sections. Rule 3 means no hosted CI, so no workflow file, and LV-11 runs on the operator's runner.
- The style gate (ADR-226; `style.md`) binds every code change.

## Notes

- **Shared decisions owned** (in ADRs (a) and (b)):
  - the public set's rule and its public documentation pages;
  - the four offline checks and the build-process-id rule;
  - the generated-block convention and `pnpm docs:write` / `pnpm docs:check`;
  - the data loader;
  - the index's place and its Diátaxis × U6 §3.2 mapping;
  - the package header's fields;
  - the glossary amendment of ADR-039, with its per-surface `bare-agent` allowance and first-use rule.

  DOC.4 consumes them all.
- **Shared decisions consumed:**
  - ADR-038 and ADR-039 (T5);
  - T16's governance texts and their tests, with ADR-092 to ADR-094;
  - ADR-214's whole-tree list rule (T60a);
  - ADR-226's style gate (T65a);
  - T26's census;
  - T113's docs tooling, census join and part-page template;
  - T114's walks.
- **The line against DOC.1 and DOC.2.**
  - DOC.1 converges the existing human-facing docs onto the code. Under `refresh-repo-docs` it makes minimal diffs, does not restructure the tree and writes no marketing copy.
  - DOC.2, which runs after DOC.3 and DOC.4, converges the AGENTS.md hierarchy, their commands, `.github/` files and docs index included.
  - DOC.3 adds what neither may: the public set and its checks, the reader's index, the community files, and one structure for the package READMEs. It touches a DOC.1-converged claim only where its own deliverable rewrites that sentence, and then re-verifies it.
- **Overlap with the round-1b extend.** That extend writes the bodies of T113 and T114 after this contract. The `## Plan extensions` line asks it to leave the root README, the index, the community files and the package headers to DOC.3 and DOC.4, or to move them by a dated amendment note.
- **Why this is an insert.** The operator asked for it on 2026-11-18, in the words the research record quotes. No spec row requires a landing README, a code of conduct, a support file or issue templates. REQ-PLAT-602 and -603 cover governance and security only. The insert rests on the operator's request. Amendment 2's A2-02, approved separately, governs only the word "agent".
- **The operator's points.** Answers are quoted verbatim, with their receipt times. The coordinator writes their GATE DECISIONS rows from this insert's `ledger-lines.md` §3a, and Amendment 2 writes answer 1's.
  - **A, the word "agent".** The 2026-11-18 answer was a request to discuss, not a decision. Answered 2026-11-20 (00:36:10Z): "Allow in public prose (Recommended)". It takes effect through Amendment 2, A2-02 (REQ-ARCH-109). This ticket applies it through deliverable 2's per-surface allowance and first-use rule.
  - **B, placement. Answered 2026-11-18:** "Just before DOC.2 (Recommended)". The rows are `147a` and `147b`; DOC.2 depends on DOC.4 and runs last.
  - **C, scope.** Default: two rows. DOC.4's launch drafts are kept under the operator's 2026-11-20 answer, "that's fine but make sure they're gitignored".
  - **D, the code of conduct.**
    - Answered 2026-11-18: "Contributor Covenant 2.1 (Recommended)".
    - Answered again 2026-11-20 (00:36:10Z): "Adopt by reference (Recommended)", which supersedes the verbatim path (deliverable 4).
    - The version, 2026-11-20 (03:04:40Z): "Stay on 2.1 (Recommended)".
    - The contacts, 2026-11-20 (03:04:40Z): "Fold into HUMAN-H9 (Recommended)", applied through the note of deliverable 4.
  - **E, changes after acceptance. Answered 2026-11-20 (03:41:07Z):** "Accept, with reruns (Recommended)". Each ticket's own `pnpm lv11` run at its gate is the recorded control for the changed `arch-109` and `plat-600` inputs, and nothing else is reopened.
  - **F's build-record links. Answered 2026-11-20 (03:41:07Z):** "No links into docs/build". No public file links into `docs/build/`, and deliverable 2's check enforces that.
  - **The LV-13 inputs. Answered 2026-11-20 (06:06:04Z):** "Yes, with a record (Recommended)". The run ledger records each changed LV-13 input's SHA256 before and after, T113's offline snippet run is the control, and GATE-LIVE-1 is not reopened (AC10).
  - **F, how the project was built. Answered 2026-11-18:** "Not mentioned". That binds DOC.4: neither the README nor the FAQ raises it.
  - **Routed:** the root `AGENTS.md` and `docs/README.md`'s last line (:37), which a public reader opens next, go to HUMAN-H11 and the operator. This ticket edits neither.
- **Fresh-context reviews of this contract** are recorded under `docs/planning/reviews/2026-11-18_insert-DOC.3/`, with the research record.

> Amended 2026-12-07: DOC.0, the operator-requested insert at chain row 95n of `00_MANIFEST.md` after T94n.4b (`095n_DOC.0__open-source-front-door.md`; addendum 27, 2026-12-07), lands these clauses of this contract early, and this ticket extends them rather than writing them again. Deliverable 4: `CODE_OF_CONDUCT.md`, `SUPPORT.md`, the issue forms (four, with `question.yml`), `config.yml`, the pull request template without `pnpm docs:check`, and CONTRIBUTING's "Development" section (without `docs:check`) and "Reporting issues" section. Three of these differ from this contract by the operator's answers of 2026-12-07 (addenda 28 and 29, `docs/planning/work/_coordinator/2026-12-07-operator-addendum-28.txt`). The code of conduct's preface says the code takes effect once a reporting contact is named (item 42), not at the first public release gate (:170). `config.yml` has one contact link, to GitHub's private vulnerability reporting (item 41), where :183 and AC5 have none. Each form carries one existing label and routes vulnerabilities to that private reporting in words, as SECURITY.md describes it (:182). DOC.0 also rewrote SECURITY.md's Status and Reporting sections to name that route. So SECURITY.md:5 holds no HUMAN-H9 token, deliverable 2's exception list (:141) no longer needs it, and `governance.test.mjs`'s pin on it has moved. AC6's "private route" (:296) means any route other than that one. The dated note on HUMAN-H9 is appended at DOC.0's close, not again here. This ticket adds `pnpm docs:check` to the pull request template and to "Development", writes the "Documentation" section, and runs its grown checks over every file DOC.0 wrote, fixing a finding in that file. Deliverable 2: CONTRIBUTING.md:33's `in its package manifest` and `style.md:17`'s rewrite are done. DOC.0 added its files to `PUBLISHED_TEXTS` by name, and this ticket replaces those entries with the set's rule. DOC.0's `tooling/test/front-door.test.mjs` holds interim link, build-process-id and glossary cases over its files; `pnpm docs:check` and the grown lint replace them, and this ticket retires or narrows them in their own commit, the run ledger naming each case. Deliverable 3: DOC.0's start page, `docs/guide/README.md`, sits at this ticket's fallback path, so the index replaces it in place. If the ADR puts the index at T113's docs source root instead, this ticket removes the page and repoints every link to it in the same commit, and redrafts the `docs/README.md` row for the coordinator. AC5 reads four issue forms. AC6's and AC9's HUMAN-H9 note and `style.md` fix are met by DOC.0, so this ticket's diff holds neither. Deliverable 7(b)'s ADR cites DOC.0's ADR for the code of conduct's adoption and preface, the operator's answers, the HUMAN-H9 fold, `config.yml`'s security link and SECURITY.md's route, and records only what this ticket adds. Nothing else here changes.
