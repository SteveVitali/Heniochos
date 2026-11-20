# DOC.3 insert — research record

- **Written:** 2026-11-18T20:25:50Z, by the insert's drafting context (Claude Code general-purpose subagent, `claude-code/claude-opus-5-5/xhigh`, verified by the coordinator before START).
- **Revised (r6):** 2026-11-20T06:08:56Z, on review 5 (REVISE, 12 findings, all accepted), DOC.3 ruling 5, and the operator's addendum-4 answer received 2026-11-20T06:06:04Z, "Yes, with a record (Recommended)": each run ledger lists every changed LV-13 input with its SHA256 before and after, and T113's offline snippet run is the control. This revision fixes the §2.6 and §3 wording and the item 37 legend.
- **Revised (r5):** 2026-11-20T04:33:46Z, on review 4 (REVISE, 10 findings, all accepted), DOC.3 ruling 4, and the operator's addendum-3 answer received 2026-11-20T04:30:23Z, "Show \"pending\" (Recommended)". It marks N4 and item 10 superseded, and adds item 37.
- **Revised (r4):** 2026-11-20T03:46:35Z, on review 3 (REVISE, 12 findings, all accepted), DOC.3 ruling 3, and the operator's addendum-2 answers received 2026-11-20T03:41:07Z: "Accept, with reruns (Recommended)" for point E, and "No links into docs/build" for the build-record links. This revision adds §5 items 34–36, fixes the residue review 3 found (§1, item 26, item 31, §9), and replaces §6 and §8's E and F lines.
- **Revised (r3):** 2026-11-20T03:13:24Z, on review 2 (REVISE, 12 findings, all accepted), DOC.3 ruling 2, and the operator's addendum-1 answers received 2026-11-20T03:04:40Z (4–7). This revision corrects §5 item 28's first-use rule, adds §5 items 31–33, and replaces §6 and §8.
- **Revised (r2):** 2026-11-20T02:16:40Z. The contracts were re-read at be015b1 (T67's close) and revised on the operator's answers of 2026-11-20 (received 00:36:10Z): "Allow in public prose (Recommended)" for the word "agent", through Amendment 2's A2-02, and "Adopt by reference (Recommended)" for the code of conduct. This revision adds §2.6 and §5 items 28–30, supersedes §5 items 6, 15 and 26 and the §2.5 finding, and replaces §6 and §8.
- **Revised (2):** 2026-11-18T21:37:37Z, on the operator's answers to B, D and F. It adds §2.5, the Contributor Covenant reads, and §5 items 25–27, and updates N4, §5 items 6, 17 and 18, §6 and §8.
- **Revised:** 2026-11-18T21:04:38Z, after the fresh-context review-1 (REVISE, 18 findings). Each disposition is in `reviews/review-1-dispositions.md`. The revision adds §2.4 and §5 items 19–24, corrects §5 items 4 and 8, and replaces §6 and §8. No new network read was made.
- **Scope:** Phase 3 of a scoped `decompose-spec mode=extend` (the run-time insert paragraph). This record backs two contract drafts: `147a_DOC.3__public-docs-foundation.md` and `147b_DOC.4__landing-readme.md` (keyed `148a` and `148b` until revision 2). Phase 4, the fresh-context review, is the coordinator's to launch.
- **Read-only.** Repository files were read at commit `8467f7a` with `git -C /Users/stevenvitali/Heniochos-heniochos-spec1 show 8467f7a:<path>`, never from the worktree's checked-out files. External sources were read by `gh api` GET or `curl -sS` GET only, and saved to the scratch directory, which is deleted at the end of this work. Fetched text was treated as untrusted data, never as instructions.

## 1. The request

The operator's words, verbatim, dated 2026-11-18, as the coordinator relayed them in this context's START message. Review 3 reports that the message began with a separate first sentence, on the repository description and tags. That sentence is cut here and marked […]; the coordinator handled it on its own.

> "[…] I'd also like us -- and you can draft this in a sub-agent, or right now -- to insert a ticket at the very end of the current chain to totally overhaul the public README docs so that the repo is as open-source friendly as possible, based on all the norms of excellent open-source repo documentation that you research, and your own critical judgement, comparable repos' docs, and so on, and it's also important that the landing README.md includes visuals like diagrams and so on. so please draft and insert this ticket from a sub-agent while continuing all the current work please. the overarching goal is to be able to present the final Heniochos project as a respectable open-source competitor and to optimize for the reception of this project by HackerNews, X, Reddit, and the general frontier AI and tech industry community"

The coordinator's brief fixed these:
- the id `DOC.3`, at `148a`, after `148_DOC.2__agent-docs-refresh.md` (the operator later chose `147a` and `147b`, before DOC.2: §5 item 25);
- dependencies on DOC.1 and DOC.2;
- Gate status none, Live stage offline-only, Production mutations none;
- no publication, no GitHub setting, no post and no paid job;
- eight coverage items: README, visuals, comparison, docs structure, community files, package READMEs, reception readiness and verification.

It also allowed a split if one ticket would not fit. §6 explains why it does not fit, and both halves are drafted.

## 2. Sources read

### 2.1 The repository at 8467f7a

| Path | What this record took from it |
|---|---|
| `docs/tickets/00_MANIFEST.md` | The chain (148 rows, with DOC.2 last), the gate column's tokens, the release-gate HUMAN rows and their trigger (GATE-G2), § Cross-cutting invariants by name, § Operating rules (project rules 1–7: sweeps, pushes, no hosted CI, paid execution, installs, harness, publication), § Out of scope, and the `## Plan extensions` line form. The index owners: REQ-DX-600, -601, -603, -604, -605, -606, -615, -621, -622 and -625 → T113; REQ-DX-602, -607 to -611, -613, -614, -618 and -624 → T114; REQ-DX-616 → T53; REQ-PLAT-600 to -604 and -624 → T16; REQ-DX-612, -617, -619, -620 and -623 and REQ-PLAT-623 are `deferred(round-2)`. |
| `docs/tickets/147_DOC.1__repo-docs-refresh.md`, `148_DOC.2__agent-docs-refresh.md` | DOC.1 runs `refresh-repo-docs` over the human-facing docs; DOC.2 runs `agent-docs` over the AGENTS.md hierarchy. Both carry the *(live-read)* AC. DOC.2's Notes call it "The last tail row", which this insert supersedes. Neither says who writes a missing root README. |
| `docs/tickets/061a_T60a__load-tolerant-whole-tree-bounds.md` | The form of an insert contract: header (`61a of 148`), a Goal with the facts it rests on, Load, numbered deliverables, Out of scope, numbered ACs with their layers, "None" for requirement ids, the invariants by name, Notes. |
| `131_HUMAN-H8…`, `132_HUMAN-H9…`, `134_HUMAN-H11…`, `138_HUMAN-H16…` (also `133_HUMAN-H10…`, read in the chain table) | What each withholds. H8: any publication or name claim. H9: any publication, and the security-contact claim. H11: the five purge items; no build context opens the term list or hashes a local-only file. H16: any DCO claim on the chain history. H10: deployment-scope claims. Each states the DEFERRALS rule for a ticket that runs before it is ticked. |
| `docs/tickets/017_T16__licences-notices-and-governance-artifacts.md` | T16 owns LICENSE, NOTICE, CONTRIBUTING (intake terms with the DCO deferred), GOVERNANCE (roles, never people) and SECURITY (no contact claimed until H9). Its AC4 requires the neutral phrase in published text. |
| `docs/tickets/DEFERRALS.md` | D-T16-4 (H16), D-T16-5 (H9) and D-T16-6 (H8) are OPEN P rows already. Rule 5: a second deferral of the same obligation stops the chain. No P row exists for H10 or H11. |
| `118_T113…`, `119_T114…`, `115_T110…`, `127_T119…` | The round-1b skeletons. T113: docs tooling, census join, references, snippet compile-and-execute, `llms.txt`, evidence labels and example freshness. T114: synthetic Path A, install docs, lifecycle walks, and plain-terminal and offline parity. T110: the `reference-agent` docs page. T119: LV-13 on tarballs. T12's contract assigns "the docs tooling, census join and page template" to T113. |
| `docs/2_canonical_spec.md` (by grep and by section) | Read: §1.1–§1.5 (positioning, persona, the per-leg incumbents and falsification checks, own-status by tier, non-goals); §2.1, §2.7 (the C0 native tool-call sequence diagram) and §2.8; §13.3 and §13.6 (rows quoted in the contracts); REQ-ARCH-114 ("one docs site"); and line 90, "Diagrams are Mermaid and wireframes are ASCII". §13.6 also says "Public docs exist only after a release gate (OBS-U6-001)". |
| `docs/decomposition-prompt.md` §4.5, §7.5, §7.7, §8.1 | Q-61: published product surfaces use only a neutral phrase and never refer to a prior project. The five purge items, by path and line. No publication, account or external post. Every round's release-fact reads, with the 2026-11-11 baseline. |
| `docs/design/U6_docs_onboarding.md` §3.2, §4.1, F5, F7, §5.2, §7.4 | The proposed docs table of contents (`Start`, `Parts`, `Lifecycle examples`, `Operate`, `Reference`, `Agents`, `Contribute`) and the repeated part-page template. §4.1: authored Markdown plus deterministic projections, and an LLM "cannot … be the semantic oracle". F7: docs hygiene is not usability evidence. §5.2: Path A's gates, among them "No actual Heniochos release exists… placeholder scope/version strings cannot appear in runnable public blocks" and "Never `curl … \| sh`". §7.4: the usability oracles are proposals for later rounds. |
| `docs/brief.md`, `docs/0_landscape_and_scope.md` | The founding pitch, and the project's own map of the field (§1 TL;DR, §2 layer table L1–L14, §2.1 project table). The name's meaning is at line 21. The landscape is dated 2026-10-20, with addenda to 2026-11-11, and its §3.3 lines are a purge item. |
| `CONTRIBUTING.md`, `GOVERNANCE.md`, `SECURITY.md`, `LICENSE`, `NOTICE`, `docs/README.md` | The current public texts. CONTRIBUTING has no development section. No root README exists. `docs/README.md` is the internal record's map, with its mode table. |
| `packages/*/README.md` (17), `examples/index.csv`, `package.json`, `package-graph.csv` | The READMEs have no shared structure and carry about 52 build ticket ids in prose. The example index has one row per C0 part. The scripts are `build`, `typecheck`, `test`, `lv11`, `lint:glossary`, `schemas`/`schemas:check`, `api`/`api:check` and `semver`. The workspace requires Node ≥ 24 and `pnpm@10.32.1`. The graph has 58 rows: 26 C0 packages over Foundation, Run, Model, Compute, Authority, Harness, Measurement, Surfaces and Platform. |
| `tooling/glossary/lint.mjs`, ADR-038, ADR-039 | The banned forms (bare `agent`, `session`, `runtime`, `envelope`, `manifest`, `thread`, among others). The target set is product packages only. ADR-039's revisit trigger names a non-package product surface. The baseline is a spec artifact. |
| `tooling/admission/project-licence.mjs`, `tooling/test/governance.test.mjs` | `PUBLISHED_TEXTS` and `scanPublishedText`: contact address or handle, provenance wording (the patterns include "inspired by" and "successor to"), and trademark claims. The governance test pins CONTRIBUTING's DCO sentences, GOVERNANCE's `No runtime authority` section and SECURITY's status sentence, and forbids any URL in SECURITY.md. |
| `tooling/graph/examples.mjs`, `tooling/package-template/`, `tooling/sweeps/hosted-ci.mjs` | R9's example runner, with not-run never counted as a pass. The package template is packed by licence tests, so a README was not added there. Hosted-CI workflows are refused. |
| ADR-177 | The C0 `SupportStatement`: `claimed` only where LV-03 passed, Linux `declared-unverified`, Windows `refusing`; its docs entry is the sandbox README. |
| `docs/build/LEDGER.md`, `docs/build/BUILD_INDEX.md` | The OPEN FINDINGS and PHASE LOG line forms, the insert precedents (T10a, T34a, T37a, T56a, T60a), and `nextTicket` T63 at 8467f7a. |

### 2.2 Build skills

| Source | What this record took from it |
|---|---|
| `/Users/stevenvitali/.claude/skills/decompose-spec/SKILL.md` | Phase 3 (per-ticket contracts; cite, don't copy; a ticket over budget is split before it is written); the run-time insert paragraph; the sizing objective (well under half the window on the `subagent` target; stop splitting where a cut would sever a shared implicit decision). |
| `~/agent-skills/skills/build-memory/templates/ticket.md`, `layout.md` | The header and body sections. An inserted ticket's `Sequence` uses its filename prefix. The tail rows carry the *(live-read)* AC (BM-TAIL-04). BM-TAIL-03's DONE condition. BM-STATUS-01's layers and BM-VERDICT-01's verdicts and two sums. |
| `~/agent-skills/skills/build-memory/scripts/check-build-memory.sh` (lines 379–380, 447–448, 513–523) | The filename grammar and the id regex, the key and id extraction, and the backward-dependency check (§7). |
| `~/agent-skills/skills/refresh-repo-docs/SKILL.md` | Scope by evidence; never write a claim you did not verify; minimal diffs; no wholesale restructuring of the doc tree, which needs human buy-in; no marketing copy. This is the line DOC.3 and DOC.4 draw against DOC.1. |

### 2.3 External sources (25 requests: 24 succeeded, 1 returned 404)

Each row: the URL, the time fetched (UTC), the SHA256 of the bytes saved, and what this record took from it.

**READMEs of comparable projects** (`gh api repos/<owner>/<repo>/readme -H "Accept: application/vnd.github.raw"`):

| Repository (API URL `https://api.github.com/repos/<r>/readme`) | Fetched | SHA256 | Taken |
|---|---|---|---|
| `mastra-ai/mastra` | 2026-11-18T20:03:13Z | `49dd3ceb119209ed5130d4c8654c9082bae072191ca0ef4d43ecc3ecd5c80d28` | A two-sentence pitch, then "Why Mastra?" as linked feature bullets, then Get started, Documentation, Contributing, Support, Licensing and Security. Badges: npm, CodeQL, stars, Discord, X, downloads, YC. |
| `vercel/ai` | 2026-11-18T20:03:13Z | `77da003de6d04c7ab5d6745b8aafd985c12e36655bcbb386cb8918a6158143e9` | A hero image; installation before concepts; a section on adding a skill for coding agents; short usage snippets per capability; templates; community. |
| `openai/openai-agents-js` | 2026-11-18T20:03:13Z | `3c7ba935ab6f062de05d771d0edd3a244a28c24a868e5f67bb1c5c65d7d49190` | Core concepts as a short list before Get started; supported environments stated; one runnable example per mode; an image of its tracing UI. |
| `cloudflare/agents` | 2026-11-18T20:03:14Z | `881e452a2287a690e1c82c1c9cfa79cf52a6dc615ce515ce65f297f547cab1c3` | A quick example first; a Packages table (package and one-line description, deprecations marked); a Repository Structure table that marks `experimental/` "not published". This is the model for a monorepo's parts table. |
| `earendil-works/pi` | 2026-11-18T20:03:14Z | `e5a75074d9a53e6d00d616a42fbe138200b46022e8e392ace1c4c08a40af6cd5` | A section that says plainly what the tool does not do ("does not include a built-in permission system…") and how to add isolation; a "Supply-chain hardening" section listing concrete practices. This is the model for an honest-limits section. |
| `temporalio/sdk-typescript` | 2026-11-18T20:03:14Z | `e5abc8ce979cbce86d85e77daedc26828570e5c73f3abcb0e454a9789f070ccb` | A Requirements section that states the supported TypeScript and Node versions exactly, and notes that the branch's requirements may differ from the released package's. |
| `restatedev/restate` | 2026-11-18T20:03:15Z | `96b4a6b53bbe1fcab157154f064f1e64829e61363261369a2036154d814c4558` | An overview image; get started; SDKs; install; core primitives; a Versions section. |
| `dbos-inc/dbos-transact-ts` | 2026-11-18T20:03:15Z | `3ab6841b72b91260d4b45413445827286c68c49aea8179288354a578e7686950` | "When Should I Use DBOS?", and "DBOS vs. Other Systems" as collapsible per-competitor sections, each ending with "When to use DBOS" and "When to use <the other>". This is the model for a fair comparison. |
| `anthropic-experimental/sandbox-runtime` | 2026-11-18T20:03:16Z | `6240f512a1ef9f9952b053379bd67d150b34e0887ca592f41ebd378e79511834` | "How It Works", per OS primitive; a "Dual Isolation Model" explaining why both filesystem and network isolation are needed, with allow and deny defaults stated; an architecture image. This is the model for a safety-model explanation. |
| `e2b-dev/E2B` | 2026-11-18T20:03:16Z | `5951729113017efbe02952b197a3ad61d0014cfaba3e6b1aad37a25a5b97b0c2` | Numbered first-run steps; an API key required at step 2 (a barrier Show HN advises avoiding); self-hosting. |
| `openai/codex` | 2026-11-18T20:03:17Z | `ba4e1f69ff48386e72a9c5e1edaf76aad64a475c2d51af79ccba6d1128261ba7` | A minimal README: a splash image, a quickstart, then docs links. |
| `All-Hands-AI/OpenHands` | 2026-11-18T20:03:17Z | `c12648eea5eb9bfed0d07eb64883238f6e68d2599a593c24b8c26706b8ccea58` | A quickstart with options ordered by isolation, and the cautionary note "(be careful!)"; an Architecture section with an image; a "Repository boundaries" table saying which repository owns what. |
| `astral-sh/uv` | 2026-11-18T20:03:18Z | `57a84a5a635f30e3a26541ebc16ca690944a7750f05713b1af92d3170b58f704` | Highlights as short bullets, each linking deeper docs; its one performance claim links a benchmarks file. This is the norm that every number links its evidence. |
| `fastapi/fastapi` | 2026-11-18T20:03:18Z | `08b41549d83af51e20bc8a358f0c77fe0d82e0bd61e567c550d375ae1ddd6033` | Widely held up for its documentation. Its README opens with a large sponsor block before the content, which this record does not copy (no sponsors exist, and it delays the pitch). |
| `vitejs/vite` | 2026-11-18T20:03:18Z | `588718673f32a3691b8e75b93fb4c2f8e8bc9a6dc0bf61794ba7b6c006594111` | A short README for a monorepo: a packages table with a changelog link per package, then contribution and licence. The deep docs live on the site. |

**Documentation norms:**

| Source | Fetched | SHA256 | Taken |
|---|---|---|---|
| GitHub Docs, "Creating a default community health file" — `https://api.github.com/repos/github/docs/contents/content/communities/setting-up-your-project-for-healthy-contributions/creating-a-default-community-health-file.md` | 2026-11-18T20:03:29Z | `a9e66d8d44b3ae4d8ec7711d2b2afd12bb8b83ad1e7b6c3ff245b5cdbe78c150` | The supported files: ACCESSIBILITY, CODE_OF_CONDUCT, CONTRIBUTING, discussion forms, FUNDING, issue and PR templates with `config.yml`, SECURITY, VULNERABILITY_REPORT and SUPPORT. The precedence of the `.github` folder, then the root, then `docs`. Issue templates live in `.github/ISSUE_TEMPLATE`. A licence file cannot be a default. |
| GitHub Docs, "About READMEs" — `…/contents/content/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes.md` | 2026-11-18T20:03:30Z | `5a3dfd2042720a4cc1f0ff77660cf21714eb98b127932d7a44976663f9509d3b` | A README covers what the project does, why it is useful, how to get started, where to get help, and who maintains and contributes. A README in `.github`, the root or `docs` is surfaced, in that order. Content beyond 500 KiB is truncated. A README should contain only what is needed to start, and longer docs go elsewhere. |
| GitHub Docs, "Creating diagrams" — `…/contents/content/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams.md` | 2026-11-18T20:03:30Z | `4c471c6f718f032bce6e2ccf2b878ee68623de225c670f9d16118defc7e88929` | Mermaid in fenced `mermaid` blocks renders in Markdown files. "You may observe errors if you run a third-party Mermaid plugin". GitHub's Mermaid version can be checked with an `info` block, so newer syntax may not render. |
| GitHub Docs, "About issue and pull request templates" — `…/contents/content/communities/using-templates-to-encourage-useful-issues-and-pull-requests/about-issue-and-pull-request-templates.md` | 2026-11-18T20:03:30Z | `5d94595522434b8f29d58bdc1b8b32b705b927a0952dfedcb15b3e469616e338` | Issue forms are `.yml` in `.github/ISSUE_TEMPLATE`, with required inputs. The template chooser is configured in `config.yml`. A PR template may sit at the root, in `docs` or in `.github`. |
| GitHub Docs, "Adding a security policy…" (guessed path) | 2026-11-18T20:03:31Z | — (HTTP 404) | Not read. The community-health page above gives SECURITY.md's role and its new location; SECURITY.md is unchanged by this insert. |
| Open Source Guides, "Starting an Open Source Project" — `https://api.github.com/repos/github/opensource.guide/contents/_articles/starting-a-project.md` | 2026-11-18T20:03:31Z | `cd790e70862b79269592414ab077bb68c01cd27f3ad75039564faa803e38c32d` | A README answers what, why, how to start and where to get help, and says plainly if the project is "not yet ready for production". CONTRIBUTING covers how to report a bug, suggest a feature, set up and run tests, and the kinds of contributions wanted. A code of conduct: "Paste the text directly", with the Contributor Covenant named as a drop-in. The pre-launch checklist: LICENSE; README, CONTRIBUTING and CODE_OF_CONDUCT; a name that does not infringe trademarks; no sensitive material in history; someone committed to community interactions; at least two people with admin access. |
| Diátaxis, home — `https://diataxis.fr/` | 2026-11-18T20:03:44Z | `41be933acddc4c59981ec80a0e5bc2ca8b8e2436ada66cbeb324d369ef93603b` | Four needs and four forms (tutorials, how-to guides, reference, explanation), with the docs "organised around the structures of those needs". |
| Diátaxis, the compass — `https://diataxis.fr/compass/` | 2026-11-18T20:05:18Z | `8597a5b13f235ddff56b24b234745fd46ba9a115af2b165b1f4e59b82514e1a0` | Two questions decide a page's form: action or cognition, and acquisition or application. Action with acquisition is a tutorial; action with application, a how-to; cognition with application, reference; cognition with acquisition, explanation. |
| Hacker News, "Show HN Guidelines" — `https://news.ycombinator.com/showhn.html` | 2026-11-18T20:03:44Z | `5354d8ed9b3fd61d50b1141c023aaaf16f30391e3cc09c49461da54e344956c4` | "Please make it easy for users to try your thing out, ideally without barriers such as signups or emails." "Explain how and why." "Don't post quickly-generated one-offs." "If your work isn't ready for users to try out, please don't do a Show HN." "Please don't ask friends to upvote or comment." Early-stage work is welcome. |
| Contributor Covenant, licence metadata — `https://api.github.com/repos/EthicalSource/contributor_covenant/license` | 2026-11-18T20:06:04Z | — (metadata only, not saved) | The forge reports `spdx_id: NOASSERTION` for `LICENSE.md`. T16's rule is to classify from the licence file, never from the forge, so copying the Covenant's text needs a recorded licence review first (CONTRIBUTING: a grant outside the reviewed permissive set). |

### 2.4 Facts checked for the revision, at 8467f7a or on this machine

| Source | What it shows |
|---|---|
| `/opt/homebrew/Cellar/pnpm/10.32.1/libexec/lib/node_modules/pnpm/dist/pnpm.cjs:201615` | `case "docs":` is among the commands that fall through to `passThruToNpm()`. So `pnpm docs` runs `npm docs`, never a workspace script, and the scripts are named `docs:write` and `docs:check`. |
| `~/agent-skills/skills/reconcile-build/scripts/check-backlog.sh` (header, :7–28) and `orchestrate-build/SKILL.md:301` | The backlog's sources are every OPEN or PARTIAL DEFERRALS row and every `docs/adr/ADR-*.md`. Each must land in exactly one `BACKLOG.csv` row. DONE needs "no `OPEN` deferral without a `landing`". REC.1 (seq 144) runs before both inserted rows. |
| `packages/sandbox/test/surface.test.ts:31`, `packages/egress/test/surface.test.ts:27` | The required README strings include `T61` and `T59`. |
| `packages/testkit/test/docs.test.ts:36–37, :61`, `packages/compose/test/docs.test.ts:12`, `packages/contracts/test/docs.test.ts:51–52`, `packages/documents-yaml/test/docs.test.ts:25` | Section order is pinned by `indexOf`, and the first `ts` fenced block is read. |
| `GOVERNANCE.md:7–13, :22, :32, :42`; `tooling/test/governance.test.mjs:61, :94` | The roster has no conduct role, and charter changes need the operator's ratification. Two glossary hits are pinned: the `No runtime authority` heading, and `HUMAN-H8`, which trips `unqualified-id`. |
| `tooling/admission/project-licence.mjs:47–59` | `checkProjectLicence` already adds each member's `package.json` and README to the scanned texts. |
| `packages/contracts/src/generated/registry.ts` | Each kind states a `tier`: 71 kinds read `C0` and 484 read `unknown`. `hosting.negotiation.recorded` (:253) is listed. The kinds the C0 diagrams draw read `C0`: `ledger.run.created`, `compose.plan.bound`, `ledger.run.started`, `effects.effect.intended`, `.dispatched`, `.settled`, `authority.decision.recorded` and `model.call.requested`. |
| `git ls-tree` of `packages/*/api/` | 81 files at 8467f7a. |
| `docs/0_landscape_and_scope.md:180`; spec §1 (:329–445) | The landscape's §3.4 heading names an earlier program. Spec §1 never names LangGraph. Spec §5.5 (:1849–) names Temporal, DBOS and Restate as engine-adapter targets. |
| `docs/adr/ADR-039-glossary-lint-target-set.md:7`, `ADR-177…:16–19` | ADR-039 quotes A3 §7.2's scope as "normative text". ADR-177 records `pending`, `declared-unverified`, `refusing`, and `refusal-verified` or `refusal-unverified`. |

### 2.5 The Contributor Covenant 2.1 (revision 2; seven GET requests, so 32 in all)

These reads were made after the operator chose "Contributor Covenant 2.1 (Recommended)", to pin a text for a verbatim copy. The operator's 2026-11-20 answer, "Adopt by reference (Recommended)", superseded that path. DOC.3 now copies no Covenant text, and these reads only inform its link and its record. The six API requests were `gh api` GET, and the site was read by `curl -sS` GET.

| Request | Fetched | SHA256 of the bytes saved | Taken |
|---|---|---|---|
| `https://api.github.com/repos/EthicalSource/contributor_covenant` (`.default_branch`) | 2026-11-18T21:31:55Z | — (one field) | The default branch is `release`. |
| `…/contents/content/version/2/1` (listing) | 2026-11-18T21:31:55Z | — (paths only) | The English text is `content/version/2/1/code_of_conduct.md`, beside its translations. |
| `…/commits?path=content/version/2/1/code_of_conduct.md&sha=release&per_page=1` | 2026-11-18T21:32:10Z | — (one field) | The last commit to touch that path is `e0324b3cc9df5f3a62b6027157d8c2da5e0f6d68`. |
| `…/contents/content/version/2/1/code_of_conduct.md?ref=e0324b3…` (raw) | 2026-11-18T21:32:10Z | `c1d88617e6d856a1c8de43e8dab307fd47500b07ec2047efcd5bd692e7dd5080` | See the notes below. |
| `…/contents/LICENSE.md?ref=e0324b3…` (raw) | 2026-11-18T21:32:28Z | `89e923de37cf18c6399592203ad7d6c1d3b39005e71fad240e37aa6e8b8be992` | The repository's licence file is the "HIPPOCRATIC LICENSE, Version 3.0, October 2021", 307 lines. It contains no "Creative Commons" or "Attribution 4.0" text. |
| `…/readme?ref=e0324b3…` (raw) | 2026-11-18T21:32:58Z | `52da1d792108c504336c075e1dc1a33c4893e1bf7e882808c4ce798257963c85` | It has no licence statement. |
| `https://www.contributor-covenant.org/version/2/1/code_of_conduct/` (curl, HTTP 200) | 2026-11-18T21:33:11Z | `a0c6aa93e8433af962f9fdb11e361279c7c51df9a88da118250049e40b7a0c13` | The page says "Our source code is open and ethically licensed". No Creative Commons licence statement was found in its text. This is the canonical URL DOC.3's code of conduct links. |

**Notes on the text file.**
- It is 5,579 bytes and 89 lines. The first six lines are TOML front matter (`version = "2.1"`, `reportingPlaceholder = "[INSERT CONTACT METHOD]"`). The body after them is 83 lines, SHA256 `369bf7301883368fc19203bd0f1233fed2b83f0378ad19c4d0708bf61925339b`.
- The body holds `[INSERT CONTACT METHOD]` once (:45 of the file). Its own "## Attribution" section credits the Contributor Covenant 2.1 and says "Community Impact Guidelines were inspired by [Mozilla's code of conduct enforcement ladder]".
- Run through the repo's published-text and glossary rules by hand, the body hits only that "inspired by" (the provenance rule). It hits no glossary form, contact, trademark or build-process id.

**What this means now** (superseded in r2). The repository's only licence file at the pinned commit is the Hippocratic License 3.0, and none of the files read states a licence for the 2.1 text itself. That question no longer arises: under the operator's 2026-11-20 answer, the code of conduct adopts the Covenant by reference and copies none of its text.

### 2.6 Facts re-confirmed at be015b1 (T67's close), for r2

Every repository fact both contracts cite was re-read at `be015b1ae7de013d7c11a85f45fa9e3709dbeb52` with `git show`, `ls-tree` and `grep`. Records that are frozen or append-only (the spec before Amendment 2, ADR-039, ADR-177, the landscape note, U6, `examples/index.csv`, DOC.1 and DOC.2, and the HUMAN markers) show no diff since 8467f7a. These facts moved:

| Fact | At 8467f7a | At be015b1 |
|---|---|---|
| The style gate (T65a to T65c; ADR-226) | absent | `docs/contributing/style.md`, `eslint.config.mjs`, `.prettierrc.json` (width 100), `.prettierignore` (excludes `docs/`, `*.md`, `*.yml`, `*.json`), `tooling/eslint/` and `tooling/test/style-gate.test.mjs`. The scripts are `lint`, `lint:tooling`, `lint:fix`, `format` and `format:check`. `pnpm format:check` and a whole-tree `pnpm lint` gate every commit that changes code. |
| `CONTRIBUTING.md` | five sections | a sixth, "## Code style" (:37), lists the format and lint commands and names `style.md` (:39, in a code span) |
| `docs/README.md` | — | a `contributing/style.md` row, mode living; its last line moved to :37 |
| `governance.test.mjs` pins | :48, :61, :68, :94 | :70 (no workflows), :111 and :114 (`No runtime authority`), :124 (no URL in SECURITY.md), :160 (`HUMAN-H8`) |
| `project-licence.mjs` | :19, :29, :47–59 | `PUBLISHED_TEXTS` :19, the "inspired by" pattern :27, `scanPublishedText` :34, `checkProjectLicence` :51, texts :70–98 |
| `lint.mjs` | — | `unqualified-id` :106, `bare-agent` :113, `proseLines` :202, `targetSet` :250, `lintItems` :318 |
| Package README ticket ids | about 52 | about 58 (`packages/sandbox/README.md:11` "T61's") |
| README pins in package tests | sandbox :31, egress :27, testkit :37 and :61, compose :12, contracts :52, documents-yaml :25 | sandbox :52 (`T61`), egress :56 (`T59`), testkit :12, :67 and :71–72 (section slices and order) and :52 (`ts` block), compose :12 (order) and :44 (`ts` block), contracts :101, documents-yaml :43. `kernel/test/budget.test.ts:235–236` reads the README's table. |
| Registry tiers | 71 `C0`, 484 `unknown` | 73 `C0`, 482 `unknown`; `hosting.negotiation.recorded` still at :253 |
| `style.md` | absent | :17 "From T66 on" (a build-process id); :123 names "OpenAI Agents SDK", "Agent Development Kit" and "Cloudflare Agents" |

Unchanged:
- **Paths and line facts:** `hosted-ci.mjs:11`, GOVERNANCE.md :7–13, :22, :32 and :42, CONTRIBUTING.md:33, `SECURITY.md` (identical SHA256), 81 API report files, no `.github/` directory, no `tooling/docs/`, and no README in the package template.
- **Records:** D-T16-4, -5 and -6 (all OPEN), and the GATE DECISIONS header with its seven columns.

## 3. Comparables, and why these

The landscape note (§1, §2, §2.1) and spec §1.3 name the field. The reads cover each kind of project the coordinator asked for:
- **TypeScript frameworks and their landing pages:** `mastra-ai/mastra`, `vercel/ai`, `openai/openai-agents-js`, `cloudflare/agents` and `earendil-works/pi`. Mastra is §1.3's "nearest TypeScript incumbent". The Vercel AI SDK, Cloudflare and Mastra are among REQ-POS-1402's five. Pi and the OpenAI SDK are §1.3's L3 incumbents.
- **Durable execution:** `temporalio/sdk-typescript`, `restatedev/restate` and `dbos-inc/dbos-transact-ts` (§1.4's adapted engines, and landscape L9).
- **Sandboxing and isolation:** `anthropic-experimental/sandbox-runtime` (the landscape's candidate local-sandbox foundation), `e2b-dev/E2B` (§1.4's one remote backend at C1), `openai/codex` (§1.3's L2 incumbent) and `All-Hands-AI/OpenHands` (landscape: the strongest isolation and control-plane reference).
- **Projects widely held up for their documentation:** `astral-sh/uv`, `fastapi/fastapi` and `vitejs/vite`.

These reads inform the documentation's form only. No product fact in DOC.4's comparison comes from them: DOC.4 cites the spec's dated reads (§1.3 and §1.4, 2026-11-10), the landscape (2026-10-20 and its addenda) and the build's release-fact reads (hand-off §8.1). A README fetched for form is not evidence about a product's behaviour.

What the comparables do, and what this insert takes:
1. **Pitch first, then try it.** Every comparable opens with one to three sentences, then the shortest path to a run (Mastra, the OpenAI SDK, Cloudflare, Codex). → The README's order (DOC.4 deliverable 1).
2. **A packages table for a monorepo** (Cloudflare, Vite). → The generated parts table and the package headers, so that the table cannot drift from the graph.
3. **Honest limits stated as plainly as the features** (pi's permissions section; OpenHands' "(be careful!)"; Temporal's note that the branch differs from the release). → The one-line status summary sits above the quickstart. Since r3, the full status block and the "Not done yet" list follow "How it works", and neither is a footnote.
4. **A comparison that tells readers when to use the competitor** (DOC.4 deliverable 5). → DBOS's "When to use DBOS / When to use Temporal" becomes the "when to use it instead" column, and the "behind" cell cannot be empty.
5. **Every number links its evidence** (uv's benchmark link). → The claim rules (DOC.4 deliverable 7). Heniochos has no benchmark yet (REQ-SCOPE-208), so the README states none.
6. **Explain the safety model in plain words with its defaults** (`sandbox-runtime`'s dual isolation). → The safety diagram plus its "In words:" text, with the platform scope from the support statement.
7. **Badges** (Mastra, DBOS, Temporal, uv, FastAPI). → Not taken. Heniochos has no npm release, no hosted CI and no download count. A badge would be a claim with no evidence, or an external image request. §5 gives the reasoning.
8. **Sponsor blocks before the content** (FastAPI). → Not taken: none exist, and the block delays the pitch.

## 4. Norms distilled

- **N1, a README's five answers** (GitHub "About READMEs"; Open Source Guides): what it does, why it is useful, how to start, where to get help, and who maintains it. It is short, and longer docs go elsewhere.
- **N2, state readiness** (Open Source Guides). If the project is not ready for production, say so. → Honest status.
- **N3, try without barriers** (Show HN): no signup, email or key. → A synthetic quickstart with no provider key (REQ-DX-607; U6 §5.2 Path A).
- **N4, say how and why, and do not look generated** (Show HN). *Revision 2:* the operator chose "Not mentioned" for how the project was built (point F). The README and the FAQ explain how and why the parts work. They do not raise the build process, and `project-record.md` links the build record only as a record. *(Superseded in r4; item 34.)*
- **N5, the community-health files at the documented paths** (GitHub; Open Source Guides' checklist): LICENSE, README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, SUPPORT, and issue and PR templates.
- **N6, four forms of docs, chosen by the compass** (Diátaxis). → The index routes by form, mapped onto U6 §3.2's adopted table of contents rather than replacing it.
- **N7, diagrams render natively, conservatively** (GitHub "Creating diagrams"). → Mermaid, with the well-established diagram types only, and no init or click directives.
- **N8, every claim verified against the code** (`refresh-repo-docs`), and an LLM is not the semantic oracle (U6 §4.1). → Deterministic checks for everything that can be checked, and a claims table for the rest.
- **N9, docs hygiene is not usability evidence** (U6 F7; REQ-DX-623 at C1). → The cold read is internal review evidence. No doc claims time-to-first-run or readability.

## 5. Judgement, choice by choice

1. **Split into DOC.3 and DOC.4.** One ticket's working set was estimated at about 1,900 to 2,450 counted lines (§6). That is over the plan's largest ticket (1,290 lines) on a `subagent` target, which cannot compact. The weakest seam lies between the contributor and structure layer (the set, checks, index, community files and package READMEs) and the reader-facing landing page. The README links to every file DOC.3 creates, and an offline link check would fail on a forward link, so DOC.3 must come first. The shared decisions (the set, the data loader and the generated-block convention) all go to the earlier ticket, so nothing is fragmented. The reception review goes last, over the whole.
2. **A public set defined by rule, not a list.** A list must be edited by every later ticket and drifts. A rule ("every root Markdown file except the AGENTS.md hierarchy, `.github/`, the index tree, package Markdown") admits DOC.4's files and any future community file with no code change.
3. **Extend existing checks rather than add parallel ones.** The glossary lint and the published-text scan already encode the project's wording rules: the neutral phrase, no contact claims (H9), no trademark claim (H8). Adding the new files to their target sets reuses T5's and T16's decisions. A second lint would fork them. The exception (GOVERNANCE.md's pinned heading) is recorded instead of rewriting T16's tested text.
4. **The word "agent"** (*answered in r2*). The operator chose "Allow in public prose (Recommended)" on 2026-11-20, and Amendment 2's A2-02 revises REQ-ARCH-109 to allow "agent" and "AI agent", qualified on first use, on the root README, the public documentation pages and the repository description. Package READMEs and API identifiers keep the ban. The earlier route, keeping the pitch in the allowed forms or excluding it from the lint, is superseded. The baseline stays untouched, as a spec artifact (§5 item 28).
5. **The index at T113's docs root if one exists, else `docs/guide/`.** REQ-ARCH-114 asks for one docs site. A second docs tree beside T113's would break that, and `docs/README.md` must stay the internal record's map, because `refresh-repo-docs` reads its mode table.
6. **CODE_OF_CONDUCT** (*revised again in r2*). The 2026-11-18 answer chose the Contributor Covenant 2.1. The 2026-11-20 answer, "Adopt by reference (Recommended)", replaced the verbatim copy with a short project-written file that adopts the Covenant 2.1 by name and version, links its canonical text, and adds the project's own reporting and enforcement sections (§5 item 29).
7. **`config.yml` has no `contact_links`.** They need absolute URLs, which do not exist before publication, and a placeholder URL is forbidden (U6 §5.2). Each form routes vulnerabilities to SECURITY.md in its own description.
8. **No new P rows.** D-T16-4, -5 and -6 already defer the H16, H9 and H8 obligations. A second deferral stops the chain (DEFERRALS rule 5), so the new files cite those rows. *Corrected after review 1:* H11 gets no row either. No row depends on it, and its trigger, GATE-G2, is past by these rows. DOC.3's AC6 instead shows that no file states the record is published or publishable, and its link check refuses any link to a file that holds an H11 item.
9. **Generated package headers, and a rule against build-process ids.** A generated header cannot drift, and it costs nothing against the size budget. Ticket, marker, deferral and shared-decision ids mean nothing to a public reader. REQ and ADR ids name product requirements and decisions in committed files, so they stay.
10. *(Superseded in r4; item 34.)* **The status block is generated from the record.** That is the only way to make "no claim the record does not support" deterministic. It reuses BM-VERDICT-01's two sums (MET-ENGINEERED is never MET) and ADR-177's support statement (a platform is claimed only where LV-03 passed).
11. **The quickstart is T114's Path A, held equal, with its run lines executed.** Writing a second beginner path would duplicate REQ-DX-607's owner. Clone and install lines cannot run offline in a test, so they are checked statically against U6 §5.2's gates instead.
12. **Diagrams are held to the code by refs, not by rendering.** There is no offline Mermaid renderer without a headless browser, a new dependency outside the release-age and licence policy. The refs directive makes "matches the code" decidable: each drawn identifier resolves to a package, a registered event kind, an API-report export or a spec anchor. Rendering on GitHub is checked by the operator, on the private PR after the boundary push, and recorded as a V row.
13. **No badges, external images or logo.** No evidence backs a badge yet. External images are third-party requests from a reader's browser. A logo is a brand decision that waits on the name review (H8).
14. **The comparison cites the record; no fresh reads.** The build's tests are offline, and the positioning is the spec's. A newer fact that moves a leg goes to the operator at the release-fact reads. The page carries its as-of date, so staleness is visible, never hidden.
15. **Incumbent names** (*superseded in r2*). Under A2-02's allowance, "agent" inside an incumbent's name is allowed on the README and the public documentation pages. Only a name that holds another banned form is written as its package or repository name in a code span.
16. **The rubric and its threshold.** The six dimensions map N1–N6, the coordinator's list (clarity, credibility, quickstart, honesty, visuals) and REQ-POS-1400's fairness rule. Honesty must score 3, because one contradicted claim costs a launch discussion more than any other weakness. A total of 15 of 18, with no dimension below 2, admits small imperfections elsewhere. The reader is a fresh AI context, so the score is labelled internal review evidence, and quickstart time is not scored (N9).
17. **Launch drafts stay out of the tracked tree** (r3: under the repo-root `.launch-drafts/`, gitignored, per answer 7; §5 item 33). The coordinator allowed a draft file. Marketing drafts in the committed tree would become public with the repository, and the operator decides at the release gate what is posted. They pass the same claim rules as the README, and, under point F's answer, do not raise how the project was built.
18. **The reader questions.** There are 20, after revision 2 removed `built` under point F. They are those a Show HN or X reader of a new framework in this field can be expected to ask: what, why not X, status, platforms, try, install, ledger, safety, hosting, models, cost, parts, benchmarks, TypeScript, licence and name, data, contributing, maintainers, roadmap. Each answer must link evidence, so an answer the record cannot support is visibly absent, never invented.
19. **`docs:write` and `docs:check`, never `pnpm docs`** (review 1, finding 1). pnpm passes `docs` through to `npm docs` (§2.4).
20. **The scans cover the whole set** (finding 3). A set-wide rule leaves no page unscanned, `comparison.md`, `faq.md` and `project-record.md` included. The single exception is T16's pinned governance texts.
21. **No public page links a file that holds a HUMAN-H11 item, even at file level** (finding 12). Linking the landscape note would surface the purge's §3.3 lines and a heading that names an earlier program. So the comparison cites spec §1.3, §1.4 and §5.5 and the build's committed release-fact reads instead. The name's meaning is sourced to landscape :21 in the claims table, not by a link.
22. **`project-record.md` moves to DOC.4.** It is an explanation page, beside the comparison and the FAQ. Moving it frees about 60 lines in DOC.3 for the backlog rows and the converted test pins (findings 2 and 4).
23. **The limits are judgement, and are recorded as such** (finding 15). These are heuristics, chosen against the norms in §4, not measured thresholds. The cold read's D1 and D5 are the test, and DOC.4's ADR may revise a limit with a reason.
    - **The 30-word pitch** is about two lines at GitHub's README width. It keeps the operator's "about ten seconds" to one glance.
    - **The 90-word first paragraph** fits the five README answers of N1 into one paragraph, before the status.
    - **The 60-line diagram cap** is about 2.5 times spec §2.7's 24-line sequence diagram. A larger diagram is better split.

    This record cites no reading-speed study, because none was read.
24. **"Offline" is enforced in the quickstart's run, not assumed** (finding 14). `npm_config_offline=true` and a closed proxy port make a package-manager or proxied read fail. Node's own fetch honours the proxy only under `NODE_USE_ENV_PROXY` where the pinned line supports it. So the ADR must state what stays open, rather than claim more.

25. **Placement 147a and 147b** (point B, "Just before DOC.2 (Recommended)"). DOC.2's refresh of the AGENTS.md hierarchy now runs after both rows and covers their commands, `.github/` files and index. That removes review 1's orphan seam without a coordinator-inserted row. DOC.2 depends on DOC.4, through its dated amendment note.
26. **The Covenant's record** (*superseded in r2*). With adoption by reference, nothing is copied. So there is no `licence-review@1` record, copied-source entry, provenance-rule exception or vendored-body exclusion. (r3: no P row; item 32)
28. **How the "agent" allowance is built** (r2; corrected in r3). A2-02's R01b, as Amendment 2 now words it, binds the banned forms to "every surface the glossary lint checks, with the exclusions its target-set ADRs record (the build's glossary-lint target-set ADR and any ADR that amends it)". So DOC.3's ADR, which amends ADR-039, is where the allowance lives.
    - **The surface list.** Each target-set item carries its surface. `lintItems` skips only the `bare-agent` rule on the root README and the public documentation pages (the docs index tree, `docs/contributing/`, and T113's and T114's docs pages). It is a surface list, not a widened `allow` pattern, so package READMEs, identifiers, community files, `.github/` and `examples/` keep the ban, and a test shows a package README still fails.
    - **"Qualified on first use", mechanized** (r3; review 2, finding 4). The check reads each allowed file through `proseLines` (headings, table cells and link text kept) and joins each paragraph's lines. Its first case-insensitive `\bagents?\b` hit, in reading order, headings and compounds such as "multi-agent" included, must lie inside "AI agent(s)", "coding agent(s)", "reference agent(s)" or "agent definition(s)". Hits in `AGENTS.md`, or in a proper name on the ADR's closed list ("OpenAI Agents SDK", "Agent Development Kit", "Cloudflare Agents"), are skipped, and later hits may be bare. The r2 "first lowercase" reading let a capitalized generic word, a heading or "multi-agent" through, and r3 drops it.
    - **The docs index tree** (r3; finding 5). It is the index page's directory and its descendants. It is never `docs/` itself and holds no internal-record file, and no file under `packages/` or `examples/` is a documentation page. That is stricter than A2-02, never looser.
    - **The repository description.** It is outside every file the lint reads. The operator's answer of 2026-11-20 ("Update it now (Recommended)") had the coordinator change it to "TypeScript-first AI agent platform, …", and DOC.4's final check states the live text.
29. **The code of conduct by reference** (r2). The file:
    - adopts the Contributor Covenant 2.1 by name and version;
    - links `https://www.contributor-covenant.org/version/2/1/code_of_conduct/` (§2.5);
    - keeps the preface that it takes effect at the first public release gate;
    - adds the project's own reporting and enforcement sections, with placeholders.

    No Covenant text is copied, so no licence question arises. A structural test checks its sections and link, and the "no copied text" property is a diff review (AC6), since a word-overlap test would need the Covenant's text in the repository.
30. **The style gate** (r2). DOC.3's and DOC.4's tooling passes `pnpm format:check` and `pnpm lint`, and follows `style.md`. Markdown and YAML stay unformatted, because `.prettierignore` excludes them and loosening it needs the operator. The PR template lists the two commands and carries `style.md`'s `## Lint and format exceptions` section. CONTRIBUTING's new "Development" section links the existing "Code style" section, never a second copy. `docs/contributing/` joins the public set, so `style.md:17`'s "From T66 on" is rewritten to the product fact it stands for.
31. **The narrowed exceptions** (r3; finding 7).
    - The build-process-id check excepts only the `HUMAN-H<k>` tokens on T16's existing lines: CONTRIBUTING.md:17, GOVERNANCE.md:3, :42 and SECURITY.md:5, re-confirmed at be015b1. `governance.test.mjs` pins three of them (:61, :122, :161); GOVERNANCE.md:3 is excepted because this ticket does not edit GOVERNANCE.md (r4; review 3, finding 2). So CONTRIBUTING's new sections are checked.
    - The glossary excepts only GOVERNANCE.md's two pinned hits, by locator and rule: :32 `runtime` (`bare-runtime`) and :42 `H8` (`unqualified-id`).
32. **The code of conduct's version and contacts** (r3; answers 4 and 5).
    - It stays on 2.1 and never adopts 3.0.
    - The conduct reporting contact and enforcement roles join HUMAN-H9. DOC.3 appends a dated note at the end of the H9 marker and opens no DEFERRALS row. The earlier P row was only drafted, never written, so dropping it keeps DEFERRALS append-only, and the claim is cited under D-T16-5.
33. **Code first, and the drafts gitignored** (r3; finding 12, answer 7).
    - **Code first.** DOC.4's README shows one TypeScript block of at most 25 lines right after the pitch. It is byte-equal to the quickstart's example file and compiled by T113's snippet runner. A one-line status summary follows, and the full status block moves after "How it works". Several comparables reviewed show code near the top, such as `cloudflare/agents`' "Quick Example" and the usage blocks of `vercel/ai` and `openai/openai-agents-js` (§2.3). The review judged this the highest-value reception change.
    - **The drafts.** They live only under the repo-root `.launch-drafts/`, which DOC.4 adds to `.gitignore`, with a `git check-ignore` check. The PR body points at the path, never the text.
34. **No links into `docs/build/`** (r4; the operator's answer of 2026-11-20, received 03:41:07Z). The operator chose "No links into docs/build" over the recommended "Links OK, no prose".
    - **The rule.** No public file links any file under `docs/build/`: not the README, the docs pages, `project-record.md`, the FAQ or the launch drafts. DOC.3's link check enforces it as `docs.public.build-record-link`, with a test.
    - **The status block.** It now cites only spec and test evidence, and its generator reads no `docs/build/` file. So the verdict counts and the two sums of CAP.3, which exist only in the build record, leave the README. What remains is what is built (packages and their kits), what is tested offline (test files), the legs and gates by their spec names with outcomes only from the published live-leg evidence the spec names, the support statement's states from its code and test, and the release group.
    - **What this costs.** A reader sees less detail. In exchange, every link on a public page resolves to the product's own spec, code or tests. The spec names one published form of live evidence, the `ConformanceReport` published with a release (REQ-KRN-227), and round 1 publishes none (REQ-ARCH-1210). So the live line says that live-leg results are not published on these pages, and that each release publishes its parts' conformance reports (r5; item 37).
    - **`project-record.md`** holds one plain paragraph, the spec's reading route and the ADR index, and nothing else.
35. **Review 3's precision fixes** (r4).
    - R01b is quoted in its current words, "(the build's glossary-lint target-set ADR and any ADR that amends it)"; at be015b1 that ADR is ADR-039.
    - Package README titles become code spans, because `reference-agent` would otherwise trip `bare-agent` in a package README.
    - The first-use qualifier match is case-insensitive, and DOC.4's Mermaid labels are read as prose.
    - The Covenant's guidelines are never restated.
    - The "In code" block may be a marked region when Path A's file runs longer than 25 lines.
    - The drafts' claim run is a separate command, so `pnpm docs:check` reads tracked files only.
36. **The status legend** (r4; review 3, finding 12). The record's words (tier, layer, verdict) are defined in one plain clause each, under the block. The one-line summary uses only those words, and the rubric's D3 needs them understood from the legend alone.
37. **`pending`, not `claimed`** (r5; review 4, finding 1; the operator's answer received 2026-11-20T04:30:23Z).
    - **Why.** `supportStatement()` builds macOS 14.4 arm64's entry from leg outcomes, and returns `pending` without LV-03 (`packages/sandbox/src/support.ts:83`; `packages/sandbox/src/macos/host.ts:10–12`, "never written by hand"). With no published leg evidence, the generator passes none, so the entry reads `pending`.
    - **What the README says.** The one-line summary names macOS 14.4 arm64 as the sandbox's target platform (REQ-ARCH-1203), never as "claimed". The L2 cell of the comparison table uses the status block's words, and the legend defines `pending` as "`pending`: no published conformance report records this platform's live leg (LV-03) yet" (r6; review 5, finding 5).
    - **What the operator declined.** A tracked copy of the gate's LV-03 outcome outside `docs/build/`.
    - **What review 4 added, in the same round.**
      - The `docs/build/` link check reads every link form.
      - Mermaid labels are extracted for the glossary lint, recorded in DOC.4's ADR.
      - An id moved into a code span is not a fix.
      - The coordinator greps `.launch-drafts/` against the term list before the PR.
      - The expected output shows one effect decided `deny`, recorded before dispatch, where Path A or a landed example does so.
27. **Not mentioned** (point F). The README section "How it was built" and FAQ `built` are removed. FAQ `cost` is reworded so that it cites run costs without describing the build.

## 6. Sizing (revised in r4: formatted lines)

From T66 on, a budget of N changed lines is read at up to 1.75N (GATE DECISIONS, 2026-11-19T03:58:28Z: "Read at 1.75x (Recommended)"). A 1,290-line budget therefore means up to about 2,257. The code is estimated at Prettier's width 100 and `style.md`'s layout, at about 1.6 times the dense estimates; prose, YAML and Markdown are unchanged by formatting.

The r4 changes:
- **DOC.3** adds the `docs/build/` link check and its fixtures, the code-span titles, the CoC sentence, and an allowance for T113's and T114's pages (review 3, finding 6).
- **DOC.4** drops the matrix parsing and most of `project-record.md`, and adds the legend, the Mermaid label reading, the marked "In code" region and the separate drafts command.

| Work | DOC.3 | DOC.4 |
|---|---|---|
| Tooling modules, formatted | 580 | 650 |
| Tooling tests, formatted | 500 | 430 |
| Community files, CONTRIBUTING sections, the H9 note | 245 | — |
| Index and how-to page | 100 | — |
| Package README prose fixes, code-span titles, converted pins, `style.md`'s id | 160 | — |
| Fixes from the grown checks over T113's and T114's landed pages and references, estimated at plan time | 100 | — |
| Backlog rows and lines | 10 | 10 |
| README prose, the "In code" block, the legend, the hand-drawn diagrams and the expected output | — | 305 |
| `project-record.md`, `comparison.md`, `faq.md`, and the `.gitignore` line | — | 260 |
| ADRs | 100 | 50 |
| **Total** | **≈ 1,795** | **≈ 1,705** |

- **Budgets.** Both stay at 1,290, read at up to 1.75×, which is about 2,257. DOC.3 at about 1,795 leaves about 20 % headroom, and DOC.4 at about 1,705 about 24 %.
- **The one unknown.** Finding 6's fix allowance is a placeholder. The worker replaces it with the measured figure at plan time, and a figure that would cross 2,257 is split by a scoped extend before any code is written.
- **Context, the hard constraint, mostly in DOC.4.** It reads three cold-read reports, writes 20 FAQ answers and keeps the claims table. It reads the API reports and the registry only through its generators and targeted greps.
- **The seam.** It is still the weakest one: DOC.4 only consumes DOC.3's outputs.
- **Over budget at run time** means splitting by a further scoped extend, never in place.

## 7. The validator's grammar

From `check-build-memory.sh` lines 379–380:
- `ID_RE='((HUMAN-H|GATE-G)[0-9]+|GATE-ACCEPT|[A-Z]+[0-9]*[a-z]?(\.[0-9]+[a-z]?)?)'`
- `FNAME_RE="^[0-9]{2,3}[a-z]?_${ID_RE}__[a-z0-9-]+\.md$"`

Tested by hand on 2026-11-18:
- `147a_DOC.3__public-docs-foundation.md` matches. The key is `147a`, the id `DOC.3` and the number `147` (revision 2; `148a` matched the same way).
- `147b_DOC.4__landing-readme.md` matches under the same grammar.
- Under `LC_ALL=C`, `147_DOC.1…` sorts before `147a_…` and `147b_…`, which sort before `148_DOC.2…`, because `_` (0x5F) sorts before `a` (0x61). Lexical order is chain order.
- **Dependencies.** The check takes ids out of the `Depends on:` line with the same regex (:513–523) and compares numbers with the letter stripped. After revision 2: DOC.3 (147) depends on DOC.1 (147); DOC.4 (147) depends on DOC.3 (147); and DOC.2 (148), through its amendment, on DOC.4 (147). None is a forward dependency.

## 8. Findings and open questions (revised in r3)

The operator's points, each with its receipt time. Their GATE DECISIONS rows are drafted in `ledger-lines.md` §3a, apart from answer 1's, which is Amendment 2's.
- **A, the word "agent".** On 2026-11-18 (received 21:29:50Z) the operator wrote: "why would the spec ban the word 'agent'? what other words are banned? I am not sure I understand that or agree but we should investigate and talk it through together". That was a request to discuss, not a decision, and the answer received 2026-11-20T00:36:10Z resolves it: "Allow in public prose (Recommended)", through Amendment 2's A2-02 (§5 item 28).
- **B, placement.** "Just before DOC.2 (Recommended)" (2026-11-18T21:29:50Z): rows `147a` and `147b`, and DOC.2's `Depends on:` becomes DOC.4 (§5 item 25).
- **C, scope.** Default: two rows. The launch drafts are kept under "that's fine but make sure they're gitignored" (2026-11-20T03:04:40Z; §5 item 33).
- **D, the code of conduct.**
  - "Contributor Covenant 2.1 (Recommended)" (2026-11-18T21:29:50Z).
  - "Adopt by reference (Recommended)" (2026-11-20T00:36:10Z; §5 item 29).
  - "Stay on 2.1 (Recommended)" and "Fold into HUMAN-H9 (Recommended)" (2026-11-20T03:04:40Z; §5 item 32).
- **E, changes after acceptance.** Answered 2026-11-20 (received 03:41:07Z): "Accept, with reruns (Recommended)". Each row's own `pnpm lv11` run at its gate is the recorded control for the changed `arch-109` and `plat-600.project-licence` inputs.
- **F, how the project was built.** "Not mentioned" (2026-11-18T21:29:50Z; §5 item 27). The build-record links were answered 2026-11-20 (received 03:41:07Z): "No links into docs/build" (§5 item 34).
- **Channel.** Every answer came through Claude Code AskUserQuestion. The 2026-11-18 tool_result was received 2026-11-18T21:29:50.824Z (the decisions file's addendum 2).
- **The repository description.** "Update it now (Recommended)" (2026-11-20T03:04:40Z), done by the coordinator.
- **Routed:** the root `AGENTS.md` and `docs/README.md`'s last line (:37), to HUMAN-H11 and the operator.

Points for the coordinator:
1. **No spec row covers this work** (a landing README, a code of conduct, a support file, issue or PR templates, a comparison page). The insert rests on the operator's request. Amendment 2's A2-02 governs only the word "agent".
2. **Two notes and one header to apply.** These are the DOC.1 note, as review 1's finding 9 gave it, and the DOC.2 note. DOC.2's `Depends on:` header becomes DOC.4 (review 2, finding 11). All are drafted in `ledger-lines.md` §5. DOC.3 appends the HUMAN-H9 note itself, during its run.
3. **The round-1b extend** that writes T113 and T114 must leave the README, index, community files and package headers to DOC.3 and DOC.4, or move them by a dated note. This is drafted into the `## Plan extensions` line. Under A2-02, T113's and T114's docs pages are public documentation pages too, so DOC.3's allowance covers them.
4. **The comparison's currency.** It is as of its newest recorded read. A refresh before publication belongs to the release gate's reads (hand-off §8.1).
5. **GitHub rendering is human-checked.** The operator confirms it on PR #1 after the boundary push; DOC.4 records it as a V row.
6. **A2-02 must land first.** Both rows cite REQ-ARCH-109 as Amendment 2 revises it, which lands at T77's close. If it has not landed when DOC.3 runs, the worker stops for the coordinator.

## 9. What this record did not examine

- The worktree's current files beyond 8467f7a. A build worker was editing them, and every contract fact says "re-confirm at build time".
- T113's and T114's bodies, which do not exist yet.
- Any comparable's docs site beyond its README. Its code. Its licence beyond what the landscape and spec record.
- The GitHub security-policy page, which returned a 404 at the guessed path.
