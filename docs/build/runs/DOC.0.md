# Run ledger: DOC.0, the open-source front door

- **Spec:** `docs/tickets/095n_DOC.0__open-source-front-door.md` (SHA256 `dbf81490…4d2c`)
- **Base:** `stevenvitali/heniochos-spec1-t94n-4b` at `d689ffb0` (DOC.0's insert commit, on T94n.4b's close 848e39a5)
- **Branch:** `stevenvitali/heniochos-spec1-doc-0` (created 2026-12-07T19:17:59Z, git reflog)
- **Config:** implement-spec full, with `live_verification=false` as the contract's Run line gives it; autonomous; no subagents (worker prompt rule 7: the reviews use the on-disk fallback)
- **Harness:** claude-code/claude-opus-5-5/xhigh
- **Skills:** ca89962
- **Started:** 2026-12-07T19:17:59Z (git reflog, branch creation)
- **Closed:** 2026-12-07T20:03:00Z
- **Commits:** `5a4cce3e` (the change), then the close (`docs(build): close DOC.0`)

## Inputs re-hashed

Each equal to its pin, at 2026-12-07T19:17Z:
- START `2026-12-07-DOC.0-worker-start.txt` (`a2ecbba0…6edf`), the worker prompt (`a65c9a4f…a209`), the chain notes (`9eca251c…98ae`) and the contract (`dbf81490…4d2c`).
- The spec (`116c9cc4…fb36`) and `package-graph.csv` (`2213cb9f…474b`).
- The work files the contract pins: addendum 27 (`3e50adb7…89d3`), the operator's decisions (`5d44199c…7797`), addenda 28 and 29 (`3f2885bd…9e37`), the drafter's START (`add6a811…a1f9`), rulings 1 to 3 for DOC.0 (`3dbdb5ed…98bc`, `f28d6b57…1db279`, `15441d4b…141c`) and the reference-name pattern file (`402b1962…0536`, used only through `grep -i -c -f`).
- **START's text.** Lines 1, 66, 67, 138 and 145 of the START file end at exactly 260 characters (66 and 67 are one line twice). The cut rules are the standing ones, read in full from T94n.4b's START (its :90, :186 and :193): `CONF_TERMS` names the term list's absolute path without opening it; LV-11's one expected red result is `scope-104.overlap-scan corpus-not-supplied`; a kit or example child counts as a timeout only when its named cause says so (`ETIMEDOUT` at its cap), and a real case's signal death is never a timeout.

## Deferrals read

- Read first, as the run's rule. No OPEN row is closed by this ticket.
- The rows this ticket's files touch, each cited and left OPEN and unedited: D-T16-4 (HUMAN-H16, the DCO), D-T16-5 (HUMAN-H9: the named security contact, the staffing and any exercised route; the route is now set up, not exercised) and D-T16-6 (HUMAN-H8, the name). No new P row is opened.
- To open at the close: one kind-V row, D-DOC.0-1, for GitHub's behaviour (AC9).

## Requirements

- D1 `README.md`, provisional, about 120 to 170 lines: what it is (first sentence ≤ 30 words, first paragraph ≤ 90), the design aims (REQ-POS-120's wording, no single leg unique), what it is for (each item "core" or "later", with a spec link), an early Status block, the packages by `layer`, a repository map, where to start, community, licence and name.
- D2 `CODE_OF_CONDUCT.md`: the preface (takes effect once a reporting contact is named), the Contributor Covenant 2.1 by reference with its canonical `https` link, the project's own reporting and enforcement sections with "not yet named"; HUMAN-H9's conduct note appended.
- D3 `SUPPORT.md`: where to get help, the private reporting route linking SECURITY.md, no channel or response time.
- D4 `CONTRIBUTING.md`: "Development" and "Reporting issues" appended after "Code style"; :33's one-word fix (D8).
- D5 `SECURITY.md`'s Status and Reporting sections rewritten, :36's words (ruling 3); HUMAN-H9's route note; four issue forms with one label each; `config.yml` with one security link.
- D6 `.github/pull_request_template.md`.
- D7 `docs/guide/README.md`, under about 50 lines; the drafted `docs/README.md` row.
- D8 CONTRIBUTING.md:33 `in its package manifest`; `style.md:17` rewritten to its product fact.
- D9 `PUBLISHED_TEXTS` entries; `tooling/test/front-door.test.mjs` (links, commands, words, glossary, forms, status hold, each with mutations); `governance.test.mjs`' SECURITY.md pins moved; `turbo.json` inputs.
- D10 ADR-350, the claims table, the kind-V row, the P rows cited.

## Acceptance criteria

AC1 the README (engineered) · AC2 the status hold (fixture-verified) · AC3 the links (fixture-verified) · AC4 the commands (fixture-verified) · AC5 the words, glossary and published text (fixture-verified) · AC6 the community files, route and templates (fixture-verified) · AC7 the HUMAN rows honoured (engineered) · AC8 confidentiality and the reference names (engineered) · AC9 the records (engineered) · AC10 the gate (fixture-verified) · the universal phase-gate AC.

## Plan

- **Order:** the prose files first (D1 to D8), then the test and its seams (D9), then the records (D10), then the gate.
- **The README's section order (for the ADR):** the title and its first paragraph (what it is and who it is for); Status, second, so the honest block is early; the design aims; what it is for; what it is made of; the repository map; where to start; community; licence and name.
- **The test reads text only.** Each check is a pure function over file text and the tracked path set (`candidatePaths`), so every mutation is an in-memory fixture: no temporary directory, no file written, no network. The status hold takes `listMembers(REPO_ROOT)` and the toolchain manifest's assets, and its mutations are fixture members and assets.
- **No package moves.** Only `tooling/admission/project-licence.mjs` changes among modules (`PUBLISHED_TEXTS`), and no package source, version, README or lockfile.
- **Commands not run here:** `node tooling/toolchain/install.mjs` and `pnpm toolchain:install` download archives (network) and replace `.toolchain/`, so they are not run; LV-11's toolchain check reads their install records in the final gate.

## Test matrix

| AC | case | mutation (each must fail with exactly its finding) |
|---|---|---|
| AC2 | status hold over the real members and toolchain assets | a member `private: false`; a member at `1.0.0`; an asset with `platform` `linux-x64` |
| AC3 | links over the README, CoC, SUPPORT, start page, PR template and CONTRIBUTING.md | `docs/build/LEDGER.md`; `docs/brief.md`; a missing file; a spec anchor that does not exist; a heading anchor that does not exist; an `http:` link |
| AC4 | commands over the README, CONTRIBUTING.md, SUPPORT, start page and PR template | a planted `pnpm docs:check`; a planted `node tooling/missing.mjs` |
| AC5 | build-process words | `T95` in the README; `HUMAN-H9` in SUPPORT; `(HUMAN-H9)` in SECURITY.md's Status; `coordinator` in a form; `C0` and `Q22-5` in the README; `From T66 on` in `style.md` |
| AC5 | glossary (interim) | "an agent platform" as the README's first hit; bare "agents" in SUPPORT; "trace store" on the start page; "session" in a form |
| AC6 | forms and `config.yml` | no required field; no credential warning; an unknown element type; a duplicate `id`; a label not its own, and one outside the four; `config.yml` without the security link, and with another link |
| AC6 | the code of conduct, by heading and link; the pull request template's commands and section | (structure checks) |
| AC6 | `governance.test.mjs`' SECURITY.md case, pins moved, no-URL rule kept | (existing case) |
| AC5 | `licence.test.mjs` AC4 and LV-11 `plat-600.project-licence` over the new `PUBLISHED_TEXTS` entries | (existing cases) |

## Progress

- 2026-12-07T19:26:08Z — Phase 0 and 1 done: inputs re-hashed, branch created, Load read, baseline of `governance`, `glossary` and `licence` tooling tests green (3 files, 37 tests). Next: the prose files.
- 2026-12-07T19:40:54Z — Phase 2 to 4 done: every deliverable written (README, code of conduct, SUPPORT, CONTRIBUTING's two sections and :33, SECURITY.md's Status, Reporting and :36, the two HUMAN-H9 notes, four forms, `config.yml`, the pull request template, the start page, `style.md:17`, `PUBLISHED_TEXTS`, `front-door.test.mjs`, `governance.test.mjs`' pins, `turbo.json`), ADR-350 and the ADR index, and D-DOC.0-1 appended. Targeted suites green: `front-door` 34 of 34, `governance` 8 of 8, `licence` and `glossary` 29 of 29; Prettier and ESLint clean on the changed modules. The final gate is running (scratch `logs/gate/`). Next: the gate's results, the claims and gap tables, the PR body, the sweeps, the change commit, then the close.
- 2026-12-07T20:02:03Z — the final gate green (§ Gate); the change committed as `5a4cce3e` after both staged sweeps; `ci: none-declared (locally-green)`. Next: the close.

## Self-review (on-disk fallback, no subagent)
- Every changed and new file was re-read from disk in full after writing (worker prompt rule 7: no fresh-context reviewer), and each README, start-page, SUPPORT, code-of-conduct, CONTRIBUTING and SECURITY sentence was checked against its source for the claims table.
- **Fixed in review.** (1) A bare "manifest" in "Development" (a glossary ban) became "the pin in that file". (2) The README's "What it is for" items each gained their part's spec link, and their wording moved to §2.3's and the part READMEs' own words. (3) Six sentences were removed (§ Claims table). (4) The test's YAML surfaces and command scope were simplified (one Markdown list for links and commands, a superset of the contract's command scope).
- **Design.** The test's checks are pure functions over text, the tracked path set and parsed YAML, so every mutation is an in-memory reader over the real tree with one file's text replaced: no temporary directory, no file written, no network. The links case returns one finding per link, in a fixed order (build record, missing, off the allowlist, anchor), so each mutation fails with exactly its finding.
- **Findings, none blocking.** (1) GitHub's heading slug is approximated as ADR-350 states it; the spec's anchors are explicit `<a id>`s, so the approximation decides only the root files' headings. (2) The commands case reads all of `CONTRIBUTING.md`, the code of conduct included in its list (it holds no command). (3) "Blank issues are turned off" and "through the issue forms" become true on GitHub when this change reaches `main` (the V row).
- **Mechanical.** Prettier and ESLint clean on the three changed modules; `front-door` 34 of 34, `governance` 8 of 8, `licence` and `glossary` 29 of 29; the final gate below.

## Gap table
| item | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 README sections, in ADR-350's order | engineered | engineered | met | `README.md` headings; ADR-350 "The README" |
| D1 first sentence ≤ 30 words, first paragraph ≤ 90 | engineered | engineered | met | 17 and 44 words (`awk`, § Evidence log) |
| D1 design aims, REQ-POS-120's wording, no single leg unique | engineered | engineered | met | `README.md:17–24`; claims table |
| D1 "What it is for": each item labelled and linked | engineered | engineered | met | `README.md:30–40`, eleven items, each a "core"/"later" label and a `§n.n` link; no `C[0-4]` (the words case) |
| D1 Status facts; no count, date, gate result or test figure | fixture-verified | fixture-verified | met | `README.md:7–13`; the status-hold case and its three mutations |
| D1 packages by `layer`, not exhaustive, §2.1/§2.2 linked, no count | engineered | engineered | met | `README.md:44–96`; `package-graph.csv` |
| D1 map, where to start, community, licence and name | engineered | engineered | met | `README.md:98–125`; only `packages/` and `examples/` linked in the map |
| D1 rules: "AI agent" first; no build words; no badge, image, diagram, quickstart, comparison, FAQ or runnable block; no superlative or usability claim; no forbidden link; spec links titled | fixture-verified | fixture-verified | met | the glossary case (first-use rule) and the words and links cases; `README.md` has no fenced block or image (`grep -c '^```\|!\['` = 0) |
| D2 code of conduct: preface, Covenant 2.1 by reference, own sections, "not yet named", no Covenant text | fixture-verified | fixture-verified | met | `CODE_OF_CONDUCT.md`; the code-of-conduct case |
| D2 HUMAN-H9 conduct note | engineered | engineered | met | `132_HUMAN-H9__obs-l4-003.md:34`; `check-build-memory.sh . --staged` |
| D3 SUPPORT | fixture-verified | fixture-verified | met | `SUPPORT.md`; links, commands, words, glossary and published-text cases |
| D4 "Development" and "Reporting issues"; lines 1 to 51 unchanged but :33 | fixture-verified | fixture-verified | met | `CONTRIBUTING.md:53–72`; `git diff` (one changed line in 1–51); the commands case |
| D5 SECURITY.md Status and Reporting; :36's words; no URL | fixture-verified | fixture-verified | met | `SECURITY.md:3–11, 38`; `governance.test.mjs`' moved pins |
| D5 HUMAN-H9 route note | engineered | engineered | met | `132_HUMAN-H9__obs-l4-003.md:36` |
| D5 four forms, `config.yml` | fixture-verified | fixture-verified | met | `.github/ISSUE_TEMPLATE/`; the forms case and its nine mutations |
| D6 pull request template | fixture-verified | fixture-verified | met | `.github/pull_request_template.md`; the forms case's template check |
| D7 start page, under about 50 lines, the record kept apart | fixture-verified | fixture-verified | met | `docs/guide/README.md` (31 lines); links, words and glossary cases |
| D7 drafted `docs/README.md` row | engineered | engineered | met | § Drafted `docs/README.md` row; the PR body |
| D8 CONTRIBUTING.md:33, `style.md:17` | fixture-verified | fixture-verified | met | `git diff`; the words case's `From T66 on` mutation |
| D9 `PUBLISHED_TEXTS` | fixture-verified | fixture-verified | met | `project-licence.mjs` `PUBLISHED_TEXTS`; `licence.test.mjs` AC4; LV-11 `plat-600.project-licence` (§ Gate) |
| D9 `front-door.test.mjs` | fixture-verified | fixture-verified | met | 34 cases, each check with a mutation (§ Test matrix) |
| D9 `governance.test.mjs` pins, `turbo.json` inputs | fixture-verified | fixture-verified | met | the moved pins; `turbo.json` `//#test:tooling` gains the seven inputs |
| D9 style gate | fixture-verified | fixture-verified | met | `pnpm format:check`, `pnpm lint` (§ Gate); no config change |
| D10 ADR-350, claims table, P rows cited, the V row | engineered | engineered | met | ADR-350; § Claims table; § Withheld claims; D-DOC.0-1 |
| AC1 | engineered | engineered | met | the D1 rows |
| AC2 | fixture-verified | fixture-verified | met | the status-hold case: `private: false` and `1.0.0` each name README's Status; `linux-x64` names it and CONTRIBUTING's "Development" |
| AC3 | fixture-verified | fixture-verified | met | the links case and its six mutations, each exactly its finding; § External links |
| AC4 | fixture-verified | fixture-verified | met | the commands case (`pnpm docs:check`, `node tooling/missing.mjs`); "Development"'s commands in § Gate or recorded not run (the installer: network) |
| AC5 | fixture-verified | fixture-verified | met | the words case (seven mutations) and glossary case (four); `pnpm lint:glossary`; `licence.test.mjs` AC4 and `plat-600.project-licence` |
| AC6 | fixture-verified | fixture-verified | met | the code-of-conduct, forms and `governance.test.mjs` cases; no `.github/workflows/` |
| AC7 | engineered | engineered | met | no person, contact, handle, staffing, response time, trademark status, logo or DCO enforcement (the claims table; `scanPublishedText`); GOVERNANCE.md, LICENSE, NOTICE, AGENTS.md, CLAUDE.md, `docs/README.md` byte-unchanged (`git diff --stat`); the H9 notes appended |
| AC8 | engineered | engineered | met | both sweeps clean; the reference-name grep, zero over every file (§ Evidence log) |
| AC9 | engineered | engineered | met | ADR-350 (consumers DOC.1 to DOC.4; revisit trigger); D-DOC.0-1; D-T16-4/5/6 cited |
| AC10 | fixture-verified | fixture-verified | met | § Gate |
| Universal AC | engineered | engineered | met | stamps from `date -u`; layers stated; no living-record pin; protected records appended; harness in the header; `ci: none-declared (locally-green)` |
| Out of scope: no package, lockfile, GOVERNANCE, LICENSE, NOTICE, AGENTS.md, CLAUDE.md, `docs/README.md`, workflow, Dependabot or CODEOWNERS change; no GitHub setting | — | — | met | `git diff --stat d689ffb0` names only this ticket's files |
| Cross-cutting invariants (library of parts, enforced safety, confidentiality, secrets, live-first, Apache-2.0, no publication) | engineered | engineered | met | README:42 "By design"; the forms' sandbox warning; AC8; no live claim (README:11) |
| Operating clauses (manifest § Operating rules: clock, CI, layers, gate records, production, tests, harness, records, reporting; project rules 1 to 7) | engineered | engineered | met | dates from `date -u`; `ci-boundary.sh`; layers here; operator words verbatim (ADR-350); no production mutation; no living-record pin; harness header; appends only; sweeps before each commit; no push; no paid call; no install; rule 7 per ADR-350 |

## Claims table
Every factual sentence this ticket writes, with its evidence. A sentence that states a design aim cites the spec; a normative sentence (an instruction, or the process a file sets) cites the answer or contract clause that sets it. Spec lines are `docs/2_canonical_spec.md` at the pinned SHA256.

**`README.md`**
| line | sentence (abridged) | evidence |
|---|---|---|
| 3 | an open-source, TypeScript-first platform for AI agents, built as a library of independently adoptable parts | spec:334 (§1.1); `LICENSE` Apache-2.0; "AI agents" under A2-02 (REQ-ARCH-109, spec:1159; the 2026-11-20 answer "Allow in public prose (Recommended)", LEDGER:122) |
| 3 | for TypeScript teams building AI agent products or internal platforms, with or without its kernel, and for researchers and evaluators | spec:361 (§1.2, Persona row) |
| 7 | pre-release and under construction | the status hold (every member `private: true` and `0.x`); `SECURITY.md` Supported versions row |
| 9 | nothing released or published; no package to install, nothing to run as a product | the status hold (all `private: true`); `SECURITY.md` "none: nothing has been released"; `GOVERNANCE.md:3`; project rule 7 |
| 9 | the source is public, and pre-release | addendum 28, item 40; ruling 2's GET (public, `main` default) |
| 10 | every package below 1.0, and its API may change; no version is supported yet | the status hold (versions `0.x`; SemVer's major version zero); `SECURITY.md` Supported versions |
| 11 | live results come with each release's published conformance reports; none exists yet | REQ-KRN-227 (spec:1310); the 2026-11-20 answer "Show \"pending\" (Recommended)" (LEDGER:119); nothing released |
| 12 | support stated per release, claiming only platforms whose live checks passed; first planned: macOS 14.4 on Apple silicon; Linux declared unverified until its live check; Windows refuses sandboxed execution | REQ-ARCH-1203 (spec:2070, "macOS 14.4 arm64"); §3.7 (spec:980–988); the host, spec:855 (arm64, Apple M3 Pro) |
| 13 | what runs today: the repository's own checks, in a clone on macOS on Apple silicon, the one platform the toolchain's archives serve; first commands `pnpm install`, `pnpm build`, `pnpm test` | `tooling/toolchain/manifest.json` (platforms `darwin-arm64`, `aarch64-apple-darwin`, `node`; the status hold); this run's host (`sw_vers` 14.4, `uname -m` arm64) and § Gate; `package.json` scripts `build`, `test` |
| 17–22 | the four design aims | §1.1 (spec:347–351: the conjunction; L1 to L4); REQ-POS-120's wording (spec:441); "governed hosting with declared fidelity" (spec:351, 353) |
| 24 | no single one is unique; the aim is the combination | §1.1 (spec:353, "No single leg is unique … What is unclaimed is the conjunction"); REQ-POS-1400 (spec:442) |
| 28 | "core" is the first tier, the live-verified core; "later" a later tier | §3.1 (spec:782, "C0 is build round 1, the live-verified core"); `package-graph.csv` `tier` |
| 30 | core: ledger append and replay | §2.3 (spec:521, `ledger` story); `package-graph.csv` ledger C0 |
| 31 | core: record and recover every action a run takes on the world | `packages/effects/README.md` opening; `package-graph.csv` effects C0 |
| 32 | core: sandbox on by default, fails closed | §2.3 (`sandbox` story, "default-on, fail-closed policy"); sandbox C0 |
| 33 | core: decide which effects a run may cause, with durable approvals | §2.2 (spec:487, "C0 minimal own engine with basic durable approvals"); `packages/authority/README.md` opening; authority C0 |
| 34 | core: one model client reporting usage and cost, explicit unknowns | §2.3 (`model` story: `UsageRecord`, `CostRecord`, explicit unknowns); model C0 |
| 35 | core: hold a run to a finite budget | §2.3 (`budget` story, "conserve a finite account"); §2.2 "C0 single run"; budget C0 |
| 36 | core: a dataset through a scorer, into separate scoring runs | §2.3 (`evals` story); evals C0 |
| 37 | later: traces projected from the ledger, and exported | §2.3 (`trace` story, export a satellite, C1); trace C1 |
| 38 | later: experiments over evals and budgets | §2.3 (`experiments` story, C1); experiments C1 |
| 39 | later: governed hosting of third-party harnesses with declared fidelity | §1.1 (spec:342, 353); §2.2 (spec:498) hosting C1; `package-graph.csv` hosting C1 |
| 40 | later: several AI agents, with subagents | §1.1 (spec:341, multi-agent orchestration); `package-graph.csv` subagents C1 |
| 42 | by design, a hand-written loop can adopt the ledger, sandbox, authority, budget, model adapter and evals without the kernel | §1.1 (spec:345, "A hand-rolled loop can adopt …") |
| 46 | the parts live in `packages/`, grouped by layer; not exhaustive, more planned; each package's README describes it | `pnpm-workspace.yaml:4`; `package-graph.csv` `layer`; §2.2's 40 parts against 23 packages; every `packages/*/README.md` (the links case) |
| 48–96 | each package's layer and role | `package-graph.csv` `layer` for each of the 23; each role in its README's opening words (`contracts`, `compose`, `documents-yaml`, `testkit`, `ledger`, `effects`, `budget`, `model`, `model-aisdk`, `sandbox`, `egress`, `authority`, `keystore`, `context`, `tools`, `tools-mcp`, `instructions`, `verify`, `strategies`, `kernel`, `evals`, `sdk`, `deployment`) |
| 100–104 | the repository map | `pnpm-workspace.yaml:1–5` (`packages/*`; "spikes/ is never a member"); `examples/index.csv` and `examples/*/*.ts` (import the parts' public exports); `tooling/`; `docs/2_canonical_spec.md`, `docs/adr/`, `docs/contributing/style.md`, and the record under `docs/` |
| 108 | the spec is one large file | `wc -c docs/2_canonical_spec.md` (about 1.95 MB); the V row for its rendering |
| 109 | nothing to install yet; the examples show the public exports in use | the status hold; `examples/` |
| 111 | the start page routes each kind of reader | `docs/guide/README.md` |
| 115 | questions, bug reports, documentation fixes and design proposals through the issue forms on the Issues tab | the four forms; their effect from the default branch is the V row (D-DOC.0-1) |
| 117–121 | the community links' descriptions | `CONTRIBUTING.md` sections; `CODE_OF_CONDUCT.md`; addendum 28's GET (private vulnerability reporting enabled; item 41); `SUPPORT.md`; `GOVERNANCE.md:3` and its roster row 1 ("Holds every role until the first public release gate") |
| 125 | Apache-2.0; the licence grants no trademark rights; "Heniochos" a working name | `LICENSE`; `GOVERNANCE.md` Name and trademarks; Q-68 |
| 125 | the name: Greek, ἡνίοχος, the charioteer, the one who holds the reins | `docs/0_landscape_and_scope.md:21` (not linked) |

**`docs/guide/README.md`**
| line | sentence (abridged) | evidence |
|---|---|---|
| 3 | pre-release; nothing released or published | as README:9 |
| 7–12 | what each route holds (README; spec §1, §2, §3.1, §3.7; the decision records) | the targets (the links case); spec headings 329, 446, 777, 978; `docs/adr/README.md` |
| 14 | the spec is one large file | as README:108 |
| 18–19 | each package has a README; the examples show the public exports | as README:46 and 101 |
| 23–27 | what CONTRIBUTING, the code of conduct, the style guide, SUPPORT and SECURITY hold; private vulnerability reporting is open | each file's sections; `style.md` Tools and Functions ("targets for review"); addendum 28's GET (item 41) |
| 31 | the design record and the history of its making live under `docs/`; that history is historical, not a guide | `docs/2_canonical_spec.md`, `docs/adr/`, and the record under `docs/`; DOC.4's record-page words |

**`SUPPORT.md`**
| line | sentence (abridged) | evidence |
|---|---|---|
| 3 | pre-release, nothing released yet | as README:9 |
| 7–10 | where to get help | the README, the start page, `packages/*/README.md`, the four forms |
| 14 | private vulnerability reporting is open; never in an issue | addendum 28's GET (item 41); `SECURITY.md` Reporting |
| 18 | no chat, forum or mailing list; no response time, since no one is named to staff support | ruling 2 (Discussions stay off); no such channel in the tree; `GOVERNANCE.md` roster "not yet named"; D-T16-5 |

**`CODE_OF_CONDUCT.md`**
| line | sentence (abridged) | evidence |
|---|---|---|
| 3 | takes effect once a reporting contact is named; everyone asked to follow it until then | item 42's option words; ruling 2 point 8 (normative) |
| 7 | adopts the Contributor Covenant 2.1 by reference, at its canonical URL; not a later version | the answers of 2026-11-18 ("Contributor Covenant 2.1 (Recommended)", LEDGER:110) and 2026-11-20 ("Adopt by reference (Recommended)", "Stay on 2.1 (Recommended)", LEDGER:112–113, which records the URL); unfetched |
| 9 | this file adds only the project's own reporting and enforcement process | the file's sections |
| 13–15 | a report goes to the contact once named; none is named, so no one can yet receive a report privately; this file will name the contact | item 42, "Leave it unnamed (Recommended)"; the 2026-11-20 answer "Fold into HUMAN-H9 (Recommended)" (LEDGER:114); D-T16-5 |
| 17 | GitHub's private vulnerability reporting is for security only, not conduct | contract design point 4 (normative) |
| 21–28 | handling, confidentiality, recusal, enforcement | contract deliverable 2 (normative; the project's own process, not the Covenant's guidelines) |
| 32–35 | contact and roles "not yet named" | item 42; `GOVERNANCE.md`'s placeholder form |

**`CONTRIBUTING.md`, the appended sections**
| line | sentence (abridged) | evidence |
|---|---|---|
| 55–58 | Node.js per each package's `engines`; pnpm per `packageManager`; the exact releases in `tooling/toolchain/manifest.json`, archives for macOS on Apple silicon; no other platform verified | `packages/*/package.json` (23 of 23 `"node": ">=24.15.0"`); `package.json:5` (`pnpm@10.32.1`); the manifest's assets (Node 24.22.2 and 26.13.0, pnpm 10.32.1, Rust 1.99.1; platforms `darwin-arm64`, `aarch64-apple-darwin`, `node`) |
| 59 | the installer downloads from official sources, checks the published checksum and the pin, installs under `.toolchain/` | `tooling/toolchain/install.mjs:1–6` and its URLs (nodejs.org, static.rust-lang.org, registry.npmjs.org); `package.json:20`; not run here (network): `.toolchain/*.install.json` and LV-11's toolchain check in § Gate |
| 60 | `pnpm install`; the seven-day floor, scripts off, stores inside the checkout | `pnpm-workspace.yaml:10` (`minimumReleaseAge: 10080`), `:15` (`ignoreScripts: true`), `:23–25` (`storeDir`, `cacheDir`, `stateDir`) |
| 62–65 | build, typecheck, test, lint:glossary | `package.json:10, 11, 17, 30`; `turbo.json` `test` `dependsOn: ["build"]`; `packages/*/tsconfig.json` `include: ["src", "test"]`; `tooling/glossary/lint.mjs:2–4` (the target set); each run in § Gate |
| 66 | formatting and linting are in Code style | `CONTRIBUTING.md:37–51` |
| 70 | the four forms; blank issues off | the forms; `config.yml:1`; the V row (D-DOC.0-1) |
| 71–72 | the credential and sandbox warning; vulnerabilities privately, never in an issue | normative; addendum 28's GET (item 41); `SECURITY.md` Reporting |

**`SECURITY.md`, the rewritten sections**
| line | sentence (abridged) | evidence |
|---|---|---|
| 5 | private vulnerability reporting is open on GitHub (Security tab, "Report a vulnerability") | addendum 28's file, the GET that read it enabled (item 41); the V row's re-read |
| 5 | no security contact person named yet; targets take effect when one is | `GOVERNANCE.md` roster ("Security contacts and backups … not yet named"); D-T16-5; `SECURITY.md:23` (targets take effect when the route is set up and staffed) |
| 5 | nothing released or published, so no version is supported | the Supported versions row |
| 9 | report privately through the Security tab; a report made this way is kept private in the Security tab | item 41; addendum 29's question (contract § Notes, "The report's holder"); the V row |
| 11 | never put details, exploit code or run content in a public place | T16's instruction, kept (normative) |
| 38 | the project's own stores hold no private evidence | ruling 3 |

**The forms, `config.yml` and the pull request template**
| file | sentence (abridged) | evidence |
|---|---|---|
| each form | the credential and sandbox warning; the route in words | normative; item 41; `SECURITY.md` Reporting |
| `bug-report.yml` | nothing released yet, so give the commit | the status hold |
| `feature-request.yml` | public proposals (four kinds) stay open at least seven calendar days | `GOVERNANCE.md:20`, "Public proposals" |
| `question.yml` | the README, the start page and each package's README may answer it | the files exist (the links case) |
| `config.yml` | the one security link to the repository's own private report form; "privately" | item 41; ruling 2 (the repository's address); the V row; `scanPublishedText` finds no contact in it |
| PR template | the checklist commands are root scripts; the ADR template exists; third-party and inbound sections | `package.json` scripts (the commands case); `docs/adr/_TEMPLATE.md`; `CONTRIBUTING.md:5` and `:19` |
| PR template | sign-off follows the DCO section; enforcement marked deferred to the first public release gate; no check enforces it until then | `CONTRIBUTING.md:3` and `:17`; D-T16-4 |

**`docs/contributing/style.md:17`** (not a published-text file; recorded for completeness): "Both are among the checks a change must pass before it is merged." Evidence: the pull request template's checklist; every contract's final gate (`format:check`, `lint`); the sentence it replaces.

**Removed for lack of evidence, or for the contract's limits (never committed):**
- the sandbox role's "on a backend it admits" (no part README says it);
- a `pnpm test:matrix` line in "Development" ("with the toolchain's Node.js releases": outside the contract's four commands, and unchecked here);
- "so that the action can be recovered after a crash" and "kept apart from the runs they score" (replaced by the part README's and §2.3's own words);
- `contracts`' "public-API conventions every part follows" and `documents-yaml`'s "bounded … for definitions" (replaced by each README's words);
- the code of conduct's "An outcome is proportionate to the conduct" (too near the Covenant's impact ladder) and its scope sentence (Covenant text beyond name and version).

## External links (unfetched)
- `https://www.contributor-covenant.org/version/2/1/code_of_conduct/` (`CODE_OF_CONDUCT.md:7`; the URL LEDGER:113 records).
- `https://github.com/SteveVitali/Heniochos/security/advisories/new` (`config.yml:4`; the repository's own private report form, item 41 and ruling 2).
- `https://developercertificate.org/` (`CONTRIBUTING.md:15`, T16's, unchanged).

## Drafted `docs/README.md` row (for the coordinator; never edited here)
```
| `guide/README.md` | living | The reader's start page: what a newcomer reads first, kept apart from the project's record (DOC.0; DOC.3's index replaces it) |
```
Optional pointer line at its top: `> New here? Start with the root [README](../README.md) or the [start page](guide/README.md).`

## Withheld claims (P rows cited, none opened)
- HUMAN-H8, the name's clearance: D-T16-6 (OPEN). The README says "a working name" only.
- HUMAN-H9, the named security contact, the staffing, the targets' start, the conduct contact and roles: D-T16-5 (OPEN, unedited). The route is set up (item 41), not exercised.
- HUMAN-H16, DCO enforcement: D-T16-4 (OPEN). The pull request template claims no enforcement.
- HUMAN-H11: no row. No file links an H11 item or says the record is published or publishable.

## Gate
One run of each on the final tree (the change commit `5a4cce3e`'s content, staged, with ADR-350, the ADR index and the DEFERRALS row uncommitted), 2026-12-07T19:39:32Z to 20:02:03Z. One-minute load averages at the step boundaries ran 5.95 to 57.93, and 80.35 was read mid-matrix at 19:54:12Z (other work on the host). Free disk ran 34 to 23 GiB, and swap in use 6,589 to 7,367 MB. There was no disk wait, no interruption, no timeout and no rerun. Each step's time is read at the gate script's 30 s poll, so it is an upper bound to the next 30 s. Each command's full output is in the scratch directory's `logs/gate/`.
- **`TURBO_FORCE=true pnpm typecheck`** (19:39:32Z to 19:40:02Z): exit 0, 48 of 48.
- **`TURBO_FORCE=true pnpm test:matrix`** (19:40:02Z to 19:51:02Z): exit 0.
  - **Totals:** v24.22.2 (floor) 49 of 49 in 5m39.0s, then v26.13.0 (reference) 49 of 49 in 4m55.1s.
  - **Per package, on each line:** tooling 686 (652 at the base, plus `front-door`'s 34), `contracts` 511, `kernel` 416, `sdk` 405, `authority` 393, `effects` 173, `testkit` 157, `sandbox` 150, `context` 130, `budget` 125, `compose` 102, `model` 89, `egress` 85, `keystore` 74, `tools` 71, `instructions` 61, `deployment` 54, `evals` 48, `verify` 45, `tools-mcp` 43, `strategies` 14, `documents-yaml` 12, `model-aisdk` 18, `package-template` 2.
  - **This ticket's files** (v24, v26): `front-door.test.mjs` 34 tests, 107 ms and 132 ms; `governance.test.mjs` 8, 46 ms and 34 ms; `licence.test.mjs` 24, 18.7 s and 9.8 s; `glossary.test.mjs` 5, 1.29 s and 0.98 s.
  - **The watched bounds.** krn-221: 103.3 s and 88.6 s, against its 600 s; the context kit's shards: 11.2 s, 8.8 s and 7.0 s on v24.22.2, and 13.2 s, 5.7 s and 5.3 s on v26.13.0. No ADR-267 or ADR-271 trigger fires (each is two-thirds of its bound: a kit child over 200 s, krn-221 or the case over 400 s, a context case over 200 s).
  - **The sandbox's broker probe** (`ac1.network-broker-port-only`), on each line: attempt 1 of 3 exited 1, and attempt 2 of 3 exited 0, as at T94n.4b's gate.
  - **Warnings:** six `TimeoutOverflowWarning` lines on each line, the same count as T94n.4b's gate, from landed `sdk` cases.
- **`pnpm lv11`** (19:51:02Z to 19:59:02Z, with the confidentiality term list at floor 50): exit 1, the expected red only. 59 of 66 pass, with 6 not-run: `dx-150`, `plat-207`, `plat-211`, `plat-212`, `plat-220`, and `krn-221`, which the matrix runs. The one red is `scope-104.overlap-scan` (`corpus-not-supplied`, expected, ADR-033). `plat-600.project-licence` (over the ten new `PUBLISHED_TEXTS` entries), `arch-109.glossary-lint`, `plat-112.toolchain`, `scope-103.confidentiality-sweep`, `scope-107.secret-scan`, `plat-410.adoption-graph` and `krn-224.composition-census` pass.
- **`pnpm format:check`** (19:59:02Z to 19:59:32Z): exit 0. **`TURBO_FORCE=true pnpm lint`** (19:59:33Z to 20:00:33Z): exit 0, 49 of 49.
- **`pnpm api`** (20:00:33Z to 20:01:03Z): exit 0, 82 reports written, no drift (`git diff --stat -- packages` empty after it).
- **`pnpm semver`** (20:01:03Z to 20:01:33Z): pass, 0 changes against HEAD. `pnpm-lock.yaml` and every package are unchanged (`git diff --stat d689ffb0 -- packages pnpm-lock.yaml` empty).
- **`pnpm lint:glossary`** (20:01:33Z to 20:02:03Z): exit 0, clean over 8,998 lines in 586 items, unchanged.
- **Both sweeps** (staged, before the change commit, twice): clean. **The reference-name check:** zero (§ Evidence log).
- **`ci-boundary.sh --no-wait`:** `ci: none-declared (locally-green)`.

## Size
Changed lines, counted as the contract counts them (the ADR counted; the run ledger, PR body, DEFERRALS row, BUILD_INDEX, LEDGER and the generated ADR index not), against the 1,000 budget read at up to 1.75 times (about 1,750):

| deliverable | lines | priced earlier |
|---|---|---|
| 1 README | 125 | 152 |
| 2 to 4: code of conduct 35, SUPPORT 18, CONTRIBUTING's sections 21, the H9 conduct note 2 | 76 | 101 |
| 5 and 6: SECURITY.md 8, the H9 route note 2, the forms 144, `config.yml` 5, the PR template 24 | 183 | 208 |
| 7 start page | 31 | 46 |
| 8 the two fixes | 4 | 2 |
| 9 `front-door.test.mjs` 594, `governance.test.mjs` 19, `project-licence.mjs` 17, `turbo.json` 7 | 637 | 251 |
| 10 ADR-350 | 64 | 100 |
| **total** | **1,120** | **860** |

The total is 1.12 times the budget, inside the 1.75 read. The test is 2.5 times its price: Prettier sets each mutation table one row to several lines at a width of 100. The plan-check stop (about 1,750 before deliverable 9's test was complete) was never reached.

## Evidence log
- **Inputs:** re-hashed at the start (§ Inputs re-hashed), each equal to its pin.
- **The README's counts:** first sentence 17 words, first paragraph 44 words (`sed -n 3p README.md`, split at the first full stop, `awk '{print NF}'`); 125 lines.
- **Files written (lines):** `README.md` 125; `CODE_OF_CONDUCT.md` 35; `SUPPORT.md` 18; `docs/guide/README.md` 31; `bug-report.yml` 53; `feature-request.yml` 39; `question.yml` 20; `docs-issue.yml` 32; `config.yml` 5; `pull_request_template.md` 24; `tooling/test/front-door.test.mjs` 594; ADR-350 64. Changed: `CONTRIBUTING.md` +22/−1; `SECURITY.md` +5/−3; `style.md` +1/−1; the HUMAN-H9 marker +4; `project-licence.mjs` +16/−1; `governance.test.mjs` +16/−3; `turbo.json` +7.
- **The front-door cases and the mutation each fails** (34 cases, all in-memory; none writes a file):
  - links over the five new Markdown files and `CONTRIBUTING.md` (none found), and the forms and `config.yml` (no relative link); mutations: `docs/build/LEDGER.md` → `build-record-link`, `docs/brief.md` → `off-allowlist`, `packages/no-such-part/README.md` → `missing-target`, `#s99-9` on the spec → `missing-anchor`, `CONTRIBUTING.md#no-such-section` → `missing-anchor`, `http://example.com/` → `external-not-https`, a relative link in a form → `form-relative-link`;
  - commands: `pnpm docs:check` → `unknown-pnpm-command`; `node tooling/missing.mjs` in a fence → `missing-node-script`;
  - words: `T95`, `HUMAN-H9`, `(HUMAN-H9)` in SECURITY.md's Status, `Q22-5` and `From T66 on` → `build-id`; `coordinator` in a form → `build-role`; `C0` in the README → `tier-code`;
  - glossary: "An agent platform." first in the README → `first-agent-unqualified`; "agents" in SUPPORT → `bare-agent`; "trace store" on the start page → `trace-store`; "session" in a form → `bare-session`;
  - forms: `required: false` → `form-no-required-field`; the warning line removed → `form-no-credential-warning`; `type: slider` → `form-unknown-type`; a second `id: question` → `form-bad-or-duplicate-id`; `["bug"]` and `["triage"]` on the question form → `form-label`; `contact_links: []` → `config-no-security-link`; a second link → `config-other-link`; the template's section renamed → `template-missing-item`;
  - the code of conduct, by heading and link (no mutation: structure pins);
  - the status hold over the real members (24, the package template included) and the four toolchain assets; `private: false` → `member-not-private` naming "README.md, Status"; `1.0.0` → `member-at-1.0`; `linux-x64` → `toolchain-platform` naming "README.md, Status" and "CONTRIBUTING.md, Development".
- **`governance.test.mjs`' moved pins:** the SECURITY.md case is now titled "names the private reporting route in words and claims no security contact until HUMAN-H9, …"; Status pins the route sentence and the no-contact sentence and refuses `HUMAN-`; Reporting pins `choose "Report a vulnerability"` and the do-not-post sentence; the no-URL rule, the supported-version table and the targets stay; the private-evidence case pins :38's new words.
- **Published text:** `PUBLISHED_TEXTS` gains ten entries; `licence.test.mjs` (AC4 over them) and `glossary.test.mjs` 29 of 29; LV-11 `plat-600.project-licence` in § Gate.
- **The reference-name check:** `grep -i -c -f` with the pattern file (SHA256 `402b1962b67c06edeb79ea75b05da4bf039d60245a216479ab565b0035030536`) over every added or changed file, this ledger and the PR body: every count 0, over the 25 files the two commits hold (the 18 of the change, and ADR-350, the ADR index, DEFERRALS, this ledger, the PR body, BUILD_INDEX and LEDGER). The pattern file was hashed and passed to `grep -f` only, never printed.
- **Commands in "Development":** `pnpm build`, `pnpm typecheck`, `pnpm test` (inside `test:matrix`) and `pnpm lint:glossary` ran in § Gate. `pnpm install` was not re-run: the workspace was installed at the base, and `pnpm-lock.yaml` did not move. `node tooling/toolchain/install.mjs` (and `pnpm toolchain:install`) was not run: it downloads archives (network) and replaces `.toolchain/`; its install records (`.toolchain/*.install.json`) and LV-11's toolchain check (§ Gate) are the evidence.
- **Before the change commit:** both staged sweeps clean (`confidentiality: clean (50 terms, floor 50; pre-commit)`; `secrets: clean (pre-commit)`); `check-build-memory.sh . --staged`: no violations, 37 changed protected lines judged (the two HUMAN-H9 notes appended at the marker's end).
- **No package or lockfile moved:** `git diff --stat d689ffb0 -- packages pnpm-lock.yaml` is empty; `pnpm semver` in § Gate.

## Evidence report
| AC | Kind | Layer | State | Evidence |
|---|---|---|---|---|
| AC1, the README | agentic | engineered | met | sections in ADR-350's order; 17 and 44 words; § Claims table |
| AC2, the status stays true | deterministic | fixture-verified | met | the status-hold case over 24 members and 4 assets; three fixture mutations, each its finding |
| AC3, links offline inside the allowlist | deterministic | fixture-verified | met | the links case; six mutations, each exactly its finding; § External links |
| AC4, the contributor commands | deterministic | fixture-verified | met | the commands case and its two mutations; § Gate; the installer not run (network), with its records |
| AC5, the words | deterministic | fixture-verified | met | the words case (seven mutations) and glossary case (four); `pnpm lint:glossary`; `licence.test.mjs` AC4; `plat-600.project-licence` |
| AC6, the community files, route and templates | deterministic | fixture-verified | met | the code-of-conduct and forms cases (nine mutations); `governance.test.mjs` with its pins moved and its no-URL and no-workflow checks |
| AC7, the HUMAN rows honoured | agentic | engineered | met | § Claims table; § Withheld claims; the protected files byte-unchanged; the H9 notes appended (`--staged`) |
| AC8, confidentiality and reference names | deterministic | engineered | met | both sweeps clean; the reference-name counts all zero |
| AC9, records | agentic | engineered | met | ADR-350; § Claims table; D-DOC.0-1; D-T16-4, -5 and -6 cited |
| AC10, the gate | deterministic | fixture-verified | met | § Gate; § Size |
| universal | agentic | engineered | met | this ledger, the PR body, BUILD_INDEX, LEDGER |

Every contract case is shown, and each new check has a mutation that fails it. GitHub's behaviour is D-DOC.0-1, and nothing is claimed live.

## Close
- **2026-12-07T20:03:00Z:** the close's records.
  - **LEDGER:**
    - `nextTicket` T95, the lowest chain row not landed (T94n.4c's row is the coordinator's to insert);
    - `lastCompleted` DOC.0;
    - `chainTip` `stevenvitali/heniochos-spec1-doc-0`;
    - `updatedAt` 2026-12-07T20:03:00Z;
    - the PHASE LOG's done line (1,832 bytes).
  - **BUILD_INDEX:** row `95n.0` (the seq `95n` is T94n's; `95n.0` is unique and matches the boundary's row pattern), with ADR-350. The PR cell reads "stacked (opened by the coordinator at landing)".
  - **DEFERRALS:** D-DOC.0-1 opened (kind V, owner the operator). D-T16-4, D-T16-5 and D-T16-6 cited and unedited. No row flips at this close.
  - **`ci-boundary.sh`:** `ci: none-declared (locally-green)`.
- **The close commit** holds ADR-350, the ADR index, DEFERRALS, this ledger, the PR body (`docs/build/pr/DOC.0.md`), LEDGER and BUILD_INDEX. Before it, both sweeps and the reference-name check run over it, and `check-build-memory.sh` runs in tree mode, with `--staged`, and with `--planning docs/research-ledger.md`.
- **`build-trace.py record`** was not run. No ticket of the chain carries a `runs/*.trace.jsonl`, and its usage measurement reads the session's transcripts, which this run's START forbids reading beyond its own.
- **The scratch directory** (`DOC.0/` in the session scratchpad) is deleted after the close commit. The figures it held are in § Gate and § Evidence log.
