# DOC.4 — The landing README: what Heniochos is, its status from spec and test evidence, and its diagrams

- **Sequence:** 147b of 148 (docs 4) · **Phase:** docs · **Kind:** docs
- **Tag:** docs
- **base_branch:** current checkout
- **Depends on:** DOC.3
- **Run:** `implement-spec spec=docs/tickets/147b_DOC.4__landing-readme.md live_verification=false`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1,290 changed lines excl. generated/fixtures, read at up to 1.75× from T66 on; estimated in formatted lines (estimate about 1,705 formatted lines, against 2,257, which is 1.75 × 1,290; context, not lines, is this row's main risk; the ADR counts; the generated status block, parts map and parts table do not)

## Goal

Write the root `README.md`, and the three pages it leans on: `project-record.md`, `comparison.md` and `faq.md`. They are for a newcomer: a reader from Hacker News, X or Reddit, or a frontier-AI engineer. The README presents the project as it is:
- what Heniochos is, in about ten seconds;
- why it exists and how it differs;
- an honest status, from spec and test evidence;
- a quickstart that a test runs, with its expected output;
- diagrams held to the code;
- a dated, sourced comparison that says where Heniochos is behind;
- answers to the questions such readers ask.

Before close, a fresh-context cold reader scores the result against a stated rubric. This ticket publishes nothing.

This is the second half of the operator's 2026-11-18 request, split from DOC.3 at its weakest seam (DOC.3 § Goal). It builds on DOC.3's public set, checks, data loader, generated blocks, index and community files, and makes no second version of any of them.

The two rows sit between DOC.1 and DOC.2: the operator's answer to open question B (2026-11-18), "Just before DOC.2 (Recommended)". DOC.2 depends on this row and runs last. Its refresh of the AGENTS.md hierarchy covers these rows' commands, `.github/` files and docs index.

**Facts this contract rests on, at commit be015b1 (T67's close)** (re-confirm each at build time):
- **The positioning is the spec's.** Spec §1.1 says what Heniochos is: the conjunction of four legs, and "No single leg is unique". §1.2 gives the persona. §1.3 gives:
  - the closest incumbent per leg, with falsification checks;
  - currency reads dated 2026-11-10;
  - Heniochos's own status per leg by tier. At C0, hosting is "none (hosting is C1)", and L2 is "claimed on macOS 14.4 only (REQ-ARCH-1203)".

  REQ-POS-120 and REQ-POS-1400 fix how the claim may be worded. §1.4 (own, adapt, integrate) and §1.5 (non-goals) bound it. §5.5 names the durable engines the adapters target.
- **The evidence the status may cite.** The operator answered on 2026-11-20 (received 03:41:07Z): "No links into docs/build". The option read: "The README and project-record point to no docs/build/ file, and status claims cite only spec and test evidence." So status claims cite only:
  - spec sections and requirement anchors (§3.1 tiers, §3.3 gates, §3.4 legs, §3.6 the release group);
  - test and kit files that run in `pnpm test`;
  - the published live-leg evidence the spec names. Where that evidence is published outside `docs/build/` is re-confirmed at build time, and the ADR names it.

  The status generator reads and links no file under `docs/build/`: not the coverage matrix, the closure, the gate readouts or any ledger. The C0 support statement is code with its test (ADR-177:16–19), and its states are `claimed` where LV-03 passed, `pending` otherwise, `declared-unverified`, and `refusing` with `refusal-verified` or `refusal-unverified`.

  The spec names one published form of live evidence, the `ConformanceReport` published with a release (REQ-KRN-227), and round 1 publishes none (REQ-ARCH-1210). So the generator calls `supportStatement()` with no leg evidence, and macOS 14.4 arm64 reads `pending`. The operator confirmed this on 2026-11-20 (received 04:30:23Z), choosing "Show \"pending\" (Recommended)" over a tracked status copy. The status is refreshed when the first release ships.
- **No release exists** (REQ-ARCH-1210): no npm package and no public URL. U6 §5.2's gates hold for any runnable public block:
  - no placeholder scope or version strings;
  - never `curl … | sh` or an implicit `npx …@latest`.
- **The word "agent" on these pages.** REQ-ARCH-109, as Amendment 2 revises it (A2-02; operator answer of 2026-11-20, "Allow in public prose (Recommended)"; it lands at T77's close), reads in part: "On three public surfaces, the root `README.md`, the public documentation pages and the repository description, "agent" or "AI agent" may be used, qualified on first use, whether or not the lint checks them. Package READMEs and API identifiers keep the ban, and no other form's rule changes."
  - DOC.3's ADR applies it through a per-surface `bare-agent` allowance and a first-use rule. The README and this row's pages may say "agent", "agents" or "AI agent", and the first `\bagents?\b` hit on each page, in reading order, headings and "multi-agent" included, lies inside "AI agent(s)", "coding agent(s)", "reference agent(s)" or "agent definition(s)". DOC.3 deliverable 2 gives the rule.
  - Every other banned form stays banned on them, `session` and `runtime` included.
  - A proper name on DOC.3's ADR's closed list, such as "Cloudflare Agents", is skipped. An incumbent whose name on these pages is not on that list is either added to the list by this row's own ADR, which amends DOC.3's, or written as its package name in a code span.
- **The style gate** (ADR-226; `docs/contributing/style.md`). `pnpm format:check` and a whole-tree `pnpm lint` gate every commit that changes code. Prettier formats code only: `.prettierignore` excludes `docs/` and every `*.md` and `*.yml`.
- **The diagrams' sources:**
  - spec §2.1 (planes), §2.7 (the C0 native tool-call flow, drawn there as a Mermaid sequence diagram) and §2.8 (complete mediation);
  - the contracts registry of event kinds (`packages/contracts/src/generated/registry.ts`, from `tooling/registry/generate.mjs`). It also lists later-tier kinds, such as `hosting.negotiation.recorded`, and states each kind's `tier`;
  - the API reports (`packages/*/api/`, 81 files at be015b1). The registry states 73 kinds at tier `C0` and 482 at `unknown`, and `hosting.negotiation.recorded` is at :253;
  - `package-graph.csv`.

  Spec line 90: "Diagrams are Mermaid and wireframes are ASCII."
- **Rendering.** GitHub renders Mermaid in Markdown files. It warns that a third-party Mermaid plugin can error, and that its Mermaid version should be checked (research record §2). The workspace has no offline renderer, and adding one, which needs a headless browser, is a new dependency.
- **The landscape note cannot be linked.** `docs/0_landscape_and_scope.md` holds a HUMAN-H11 item, and a heading in it names an earlier program. DOC.3's link check refuses any link to a file that holds an H11 item.

## Load (read these — do not re-read others)

- **This insert's research record:** `docs/planning/reviews/2026-11-18_insert-DOC.3/research.md` (norms, comparables, the rubric's sources). Do not fetch them again.
- **DOC.3's outputs:** its two ADRs, `tooling/docs/public.mjs` (the set, data loader, generated blocks and checks), the docs index, and DOC.3's run ledger.
- **Spec** (`docs/2_canonical_spec.md` at the pinned SHA256, with Amendment 2). Each row is cited as a constraint; none is indexed to this ticket.
  - §4.1: REQ-ARCH-109 as revised by Amendment 2 (A2-02).
  - §1.1 to §1.5, with REQ-POS-120, -1400, -1402 and -1403.
  - §2.1, §2.7, §2.8, and §5.5 (durable engines).
  - Tiers, gates, platforms and budget: §3.1 (tiers), §3.3 (gates), §3.7 (platforms) with REQ-ARCH-1203, and §3.8 (the round-1 budget).
  - §8.0, the threat model, for the safety answers.
  - §13.6: REQ-DX-605, -607, -608, -609, -610 (C0 has no pre-start preview), -611, -614, -621, -623 (C1) and -624.
  - §13.3: REQ-PLAT-600, -623 and -624.
  - §13.4, if the README says anything about deployment (HUMAN-H10).
  - REQ-SCOPE-208 (measurement before any performance commitment), REQ-ARCH-1210 and REQ-ARCH-1502.
- **Design record:**
  - U6 §5.2 (`docs/design/U6_docs_onboarding.md:245–282`: Path A and the gates on runnable instructions);
  - U6 §7.4 (:481–496: the proposed usability oracles, which this ticket does not run);
  - `docs/0_landscape_and_scope.md:21` only, for the name's meaning. That file is never linked;
  - the build's committed release-fact reads (hand-off §8.1): the 2026-11-11 baseline, `docs/planning/reviews/2026-11-11_O5_landscape_delta.md`, and any later read the build recorded (re-confirm which ticket ran `delta-check.mjs --standards`).
- **Records** (the build records under `docs/build/` are read only to append this row's own entries, never cited or linked):
  - `docs/build/BACKLOG.csv` and `BACKLOG.md`, for this row's appended lines;
  - ADR-177;
  - the HUMAN-H8, -H9, -H10, -H11, -H12 and -H16 markers;
  - D-T16-4, -5 and -6.
- **Code** (re-confirm at build time):
  - `docs/contributing/style.md`, `eslint.config.mjs`, `.prettierrc.json` and `.prettierignore`, with ADR-226;
  - `.gitignore`, which gains `.launch-drafts/` (deliverable 10);
  - the contracts registry, and the API reports;
  - T114's Path A and its test, and T113's snippet runner (REQ-DX-605);
  - `tooling/graph/example-run.mjs`, `examples/index.csv`, and `tooling/test/whole-tree.mjs` with ADR-214.
- **How to read the large inputs.** Read the matrix, the API reports and the registry only through the generators and targeted greps, never whole. This context cannot compact, and up to three peer reports join it.
- **Chain table and rules:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, `§ Human prerequisites` and `§ Out of scope`.

## In scope — deliverables

1. **`README.md`, in this order.** The ADR fixes the order, and a test holds it.
   - **Pitch.** The title; a pitch line of at most 30 words; and a first paragraph of at most 90 words.
     - They say what Heniochos is (§1.1) and who it is for (§1.2).
     - They state the differentiator as the conjunction, worded as REQ-POS-120 and -1400 require. They state it as the design's aim, kept apart from what round 1 delivers.
     - They may say "agent" or "AI agent", qualified on first use: REQ-ARCH-109 as revised by A2-02, through DOC.3's allowance. Every other banned form stays banned.
     - No badge, external image or logo. No release, hosted CI or download count exists to show, and a logo is a brand decision (HUMAN-H8).
     - No link to any file under `docs/build/`, anywhere in the README (DOC.3's check).

     The ADR gives the reasons for the 30- and 90-word limits.
   - **In code.** One TypeScript block of at most 25 lines, byte-equal to the quickstart's example file, held equal by a test and compiled by T113's snippet runner. If Path A's example file is over 25 lines, the block is one contiguous region of it between marker comments the ADR fixes, held equal by the test, and the whole file compiles. DOC.4 may add the two marker comments to that example file, which then passes `format:check`, `lint` and T114's test.
   - **Status, in one line.** A one-line generated status summary (round, tier, not on npm, the sandbox's target platform, macOS 14.4 arm64 (REQ-ARCH-1203)) that links the full status block below. It uses only words the block's legend defines.
   - **Quickstart** (deliverable 3).
   - **How it works.** The three diagrams (deliverable 4), each with two to four sentences and links into spec §2 and the package READMEs.
   - **Status.** The full generated status block (deliverable 2), then a short "Not done yet" list. Each item is a C1-or-later item from §1.3's own-status table and §3.1, or a release-gate item: no npm release, no public docs site, governance roles not yet named. Each links its spec anchor, never a file under `docs/build/`.
   - **Parts.** The generated parts table, from DOC.3's data loader: package, plane, kind, one-line description and example.
   - **How it compares.** A short per-leg table: leg, closest incumbent per §1.3, and Heniochos at C0. It links `comparison.md`. The L2 cell uses the status block's words, never §1.3's "claimed".
   - **Documentation.** DOC.3's index, with its four Diátaxis routes.
   - **FAQ.** Five short questions inline, and a link to `faq.md`.
   - **Community.** Contributing, conduct, security, support and governance, linking DOC.3's and T16's files. Who maintains it: the project operator. The roles are named at the first public release gate (GOVERNANCE.md; HUMAN-H9).
   - **Licence and name.** Apache-2.0 (LICENSE, NOTICE). The licence grants no trademark rights, and "Heniochos" is a working name (HUMAN-H8). The meaning of the name may be given, sourced in the claims table to landscape line 21, without a link to that file.
   - **Names of gates and waits.** Gates are named by their spec names (GATE-LIVE-0, GATE-LIVE-1), never by marker ids. A wait on a HUMAN row is stated in words, for example "named at the first public release gate", never as a marker id. The marker ids beside this deliverable's bullets are this contract's references, not README text.
   - **Not in the README:** how Heniochos was built. The operator's answer to open question F (2026-11-18) is "Not mentioned". Neither the README nor the FAQ raises it, and the launch drafts follow them. Under the operator's 2026-11-20 answer, "No links into docs/build", no public page links any file under `docs/build/` (deliverable 5).
2. **The status block.** `pnpm docs:write` generates it through a module beside DOC.3's (for example `tooling/docs/status.mjs`). It cites only spec and test evidence (Facts). It reads and links no file under `docs/build/`, runs no leg and calls no model. It gives:
   - the round and tier (spec §3.1, §3.2);
   - **what is built:** the C0 workspace packages, from DOC.3's data loader, each with its kit or test file linked;
   - **what is fixture-verified:** the conformance kits and test files that run offline in `pnpm test`, linked;
   - **what is live-verified:** the live legs and gates by their spec names (§3.3, §3.4), each with an outcome only where the published live-leg evidence the spec names records it. Round 1 publishes none (Facts), so the line says that live-leg results are not published on these pages, and that each release publishes its parts' conformance reports (REQ-KRN-227). It invents no value;
   - the platforms in every state the support statement records, from its code and test (ADR-177; REQ-ARCH-1203). With no published LV-03 evidence, macOS 14.4 arm64 reads `pending`. A platform could read `claimed` only where a published conformance report shows LV-03's pass;
   - the release-group rows, as `release-gate` (spec §3.6);
   - **a legend under the block.** It defines, in one plain clause each, every tier, verdict and layer word the block shows (for example, "fixture-verified: tested offline against recorded inputs"). Its entry for `pending` reads: "`pending`: no published conformance report records this platform's live leg (LV-03) yet". The one-line summary uses only words the legend defines.

   Each line links its source: a spec anchor, a test or kit file, or the published live-leg evidence. Gates are named by their spec names (GATE-LIVE-0, GATE-LIVE-1), never by marker ids, and a wait on a HUMAN row is stated in words. Where a source is absent at build time, the block says so and invents no value.
3. **The quickstart.** It is the first local success with no account, no key and no provider bill. It is T114's synthetic Path A where that landed, with the README's run lines byte-equal to its block and held equal. Otherwise it is the smallest landed example that runs offline over the bare loop (`examples/index.csv`; R9's runner).
   - **Setup lines** start "in a clone of this repository". No URL exists before publication. Prerequisites come from `package.json`'s `engines` and `packageManager`, and platforms from the status block. Each setup line is checked statically:
     - every `pnpm <script>` exists, and every path exists;
     - no `curl` or `wget` is piped to a shell;
     - no `npx`, `pnpx` or `dlx` runs a package;
     - no `npm install` or `pnpm add` names an `@heniochos/*` package;
     - no placeholder appears (`<…>`, `x.y.z`, `your-…`).
   - **Run lines** come after a `# run` comment, the marker the ADR fixes. A tooling test runs them against the built tree, with an explicit minimal environment:
     - `PATH` and a temporary `HOME`, and no provider key;
     - `npm_config_offline=true`;
     - `HTTP_PROXY` and `HTTPS_PROXY` at a closed local port, with `NODE_USE_ENV_PROXY=1` where the pinned Node line honours it (re-confirm), so that a network read fails the run. The ADR records which network paths this closes and which it does not.

     The test asserts the success marker the README states.
     - Where the sandbox refuses the platform (`os_unsupported`, `helper_missing`), the test records `not-run` with the refusal reason, never a pass. On macOS 14.4 arm64 it runs whether the support entry reads `claimed` or `pending`. Its pass is fixture evidence and changes no status word.
     - If the run does more than 30 s of whole-tree work, ADR-214's list rule applies.
   - **Expected output.** The README shows the run's expected output as a text block, held equal to the run's normalized output. The ADR states the normalization: timestamps, ids and digests replaced by fixed tokens. Where Path A or a landed offline example does so, the expected output shows one effect decided `deny`, recorded before dispatch, and the ledger read back; otherwise the run ledger records the gap.

   (REQ-DX-605, -607, -608, -609)
4. **Diagrams**, in Mermaid in the README. At least three:
   - **The parts map.** `pnpm docs:write` generates it from DOC.3's data loader: one subgraph per plane, one node per C0 workspace package, and edges from the graph's C0 dependencies. The ADR may fold `contracts`'s edges, and `sdk`'s (it composes every C0 part), into one legend line each. Drift fails `pnpm docs:check`.
   - **The run lifecycle around the one ledger.** How a C0 run's facts reach the ledger: the header group, turns and model calls, effects intended, dispatched and settled, and the close. Then what derives from the ledger: replay, inspect and scoring runs.
   - **The safety model.** The C0 effect path, after spec §2.7 and §2.8:
     - a proposed effect reaches the effects gate;
     - `authority` decides: permit, ask or deny;
     - the decision is committed before dispatch;
     - dispatch goes through the sandbox `ExecHandle` or the egress broker;
     - the effect is settled.

     Its caption gives the platform scope from the status block.

   **Rules for each diagram.**
   - **Refs.** A comment precedes it: `<!-- diagram: <id> refs: package:<name>, kind:<event kind>, export:<package>[/<subpath>]#<name>, spec:<anchor> -->`.
     - Every ref resolves: a C0 workspace package; a kind in the contracts registry whose stated tier is C0 (`BUILD_TIER`); a name in that entry's API report; an anchor in the spec.
     - Every ref's text appears in the block.
     - Every identifier-shaped label in the block is covered by a ref. The ADR gives the regex for an identifier-shaped label: a dotted lowercase kind, or a code-shaped name.
   - **Structure.**
     - An allowed header: `flowchart` or `graph` with a direction, `sequenceDiagram`, or `stateDiagram-v2`.
     - Balanced blocks: `subgraph` with `end`, and `alt`, `opt`, `loop`, `par`, `critical` and `rect` with `end`.
     - Unique node ids, with every flowchart edge's endpoints declared.
     - No `click`, `href`, `callback` or `%%{init` directive, and no raw HTML but `<br/>`.
     - At most 60 lines. The ADR gives the reason for that cap.
   - **A text equivalent.** An "In words:" paragraph follows the diagram (REQ-DX-624).
   - **Only what exists.** It draws only what the code has at this commit. A later-tier capability appears in "Not done yet", never in a diagram.
   - **Words.** The glossary lint reads each Mermaid block's labels (node, edge, participant, note and subgraph titles) as prose, under every rule, and the first-use rule counts them in reading order, and so does DOC.3's build-process-id check.

   A committed SVG is allowed only where Mermaid cannot draw a diagram. It is hand-written text SVG with `<title>` and `<desc>`, under the same refs rule, with no tool dependency. (REQ-DX-624; spec §2.1, §2.7, §2.8)
5. **`project-record.md`,** beside the index. Under the operator's 2026-11-20 answer, "No links into docs/build", it now holds only this:
   - **One plain paragraph.** The repository keeps its design record (the canonical spec and the decision records) and the history of its making under `docs/`. That history is a historical record, not a guide, and this page does not describe it.
   - **How to read the spec:** its §0.1, with links to the spec's §0.1, §1 and §2 anchors and to its Appendix A requirement index.
   - **The decision records:** a link to the ADR index, `docs/adr/README.md`, with one sentence on what an ADR records.

   It links no file under `docs/build/` or `docs/tickets/`, and no file that holds a HUMAN-H11 item. It neither frames nor advertises how the project was built (open question F's answer), and it does not say the record is published, or publishable as it stands. It moved here from DOC.3 to keep both tickets within one run.
6. **`comparison.md`,** beside the index: dated and sourced.
   - **Rows.** One per incumbent:
     - the closest incumbent of each leg, as §1.3 names it;
     - the five REQ-POS-1402 names: Mastra, Omnigent, Qwen Code, Cloudflare Agents and the Vercel AI SDK;
     - the durable-execution, trace and eval projects the spec names as adapted or integrated (for example Temporal, DBOS and Restate in §5.5; an OTel destination such as Langfuse), where a spec section or a committed release-fact read gives the row's facts.
   - **Columns:** what it ships, by leg; where Heniochos is behind; when to use it instead; the source; and the source's as-of date.
   - **Sources:** spec §1.3 and §1.4, the spec sections that name an adapted or integrated project, and the build's committed release-fact reads. No new network read is made, and no public page links a file that holds a HUMAN-H11 item, or any file under `docs/build/`. The page states its "as of" date, its newest recorded source.
   - **Fairness.**
     - Every row's "behind" cell is non-empty. It comes from §1.3's own-status table, the status block, or the row's source.
     - No uniqueness claim that REQ-POS-1400 forbids: hosting, a closed loop, default-on isolation or TypeScript alone.
     - Only the conjunction is stated as the novelty test, with its falsification test.
   - **Names.** Incumbents are named as their projects name themselves. The `bare-agent` allowance covers "agent" in a name on this page, and a name that holds another banned form is written as its package or repository name in a code span.

   (REQ-POS-120, -1400, -1402, -1403)
7. **`faq.md`.** The reader-questions list in § Notes, one heading per question, each with a stable anchor.
   - Each answer is short and has at least one link, to a repo path or a spec anchor, as its evidence, never to a file under `docs/build/`.
   - An answer that waits on a HUMAN row says so in plain words.
   - Each question a cold reader raised that no answer covers is added, or the run ledger records why not.
8. **Claim rules.** DOC.3's check gains three rules. `pnpm docs:check` runs them over the README, `project-record.md`, `comparison.md` and `faq.md`, and reads tracked files only. Their run over the gitignored drafts under `.launch-drafts/`, with DOC.3's `docs/build/` link check and `scanPublishedText`, is a separate command recorded in the run ledger:
   - no superlative from the ADR's closed phrase list, for example "the best", "best-in-class", "fastest", "the only", "first-ever", "world-class", "state-of-the-art", "unmatched", "blazing", "revolutionary", "next-gen" and "10x";
   - every measured number links its record in the same sentence or table row: a currency amount, a percentage, a duration, a multiplier or a count of runs;
   - no performance, benchmark or usability claim (REQ-SCOPE-208; REQ-DX-623; U6 F7).
9. **The reception review** (agentic). A fresh-context cold reader reads the README and the pages it links, as a newcomer. It has no contract, run ledger or build context, and it scores the rubric in § Notes.
   - **Launch.** The coordinator runs the build's peer protocol: the worker returns PEER-READY with the paths; the coordinator launches and verifies the reader, then resumes the worker with the saved report.
   - **Pass:** every dimension at least 2, the honesty dimension at 3, and a total of at least 15 of 18.
   - **On a fail,** revise, and the coordinator sends a new fresh reader. There are at most three rounds. Every report is kept byte-exact, where the coordinator saves peer reports. A third fail stops for the coordinator.
   - **What the score is.** Internal review evidence, at layer engineered. No doc cites it as a readability or usability claim.
10. **Launch drafts, kept local and gitignored.** The operator's answer of 2026-11-20 (received 03:04:40Z) is "that's fine but make sure they're gitignored".
    - **Where.** The drafts are written only under a repo-root directory that `.gitignore` ignores, `.launch-drafts/`. This ticket adds that directory to `.gitignore`.
    - **What.** A Show HN title and text, a sequence of X posts, and a Reddit post.
    - **The check.** A test or check proves that `git check-ignore` matches the directory, and that no tracked file lies under it.
    - **Each draft:**
      - is labelled `agent-drafted` and unposted;
      - links a README or FAQ section for each claim;
      - passes deliverable 8's claim rules;
      - asks no one to vote or comment;
      - does not raise how Heniochos was built, which follows the README (open question F's answer);
      - links no file under `docs/build/`.
    - **Never shared.** The drafts never enter a commit, a PR body or any published surface. The run ledger and the PR body point at the local path `.launch-drafts/` and give each file's SHA256, never their text. The sweeps still run over the tracked tree only. Before the PR, the coordinator runs the term-list content grep over `.launch-drafts/` by path, locations only, and records the result (§ Notes).
    - **No repository description or topics.** The coordinator already changed the description on 2026-11-20, under the operator's answer "Update it now (Recommended)". This ticket's final check states the live description, which the coordinator supplies from a `gh api` GET through the peer protocol, so this ticket makes no network read. It confirms that the description's first "agent" is qualified ("AI agent").

    Posting, and every GitHub setting, are the operator's, at the release gate (REQ-ARCH-1210).
11. **Records.**
    - **One ADR.** Its revisit trigger is the first release that publishes `ConformanceReport`s (REQ-KRN-227), when `pnpm docs:write` reads them for the live lines and platforms. Its BACKLOG row names that release as the landing. It records:
      - the README's section order, and the pitch limits with their reasons;
      - the status block's sources and rules;
      - the quickstart's choice, its static and run checks, its offline environment and its output normalization;
      - the diagram refs convention, the label regex, and the structural rules with the reason for the line cap;
      - the comparison's sources and columns, and its naming rule;
      - the claim rules;
      - the reader-questions list and the rubric;
      - the Mermaid label extraction the glossary lint reads;
      - the "In code" block's source, and the launch drafts' gitignored location with its check.
    - **The index.** DOC.3's index gains the README's "How it works", `project-record.md`, `comparison.md` and `faq.md`.
    - **Withheld claims** cite their P rows: D-T16-4, -5 and -6. Open a P row for HUMAN-H10 (deployment legal scope) only if the README says anything about deployment and no such row exists.
    - **A V row** records the human check that each diagram renders on GitHub: owner, the operator; trigger, the boundary push of `program/wave-1` after this row lands, since the private PR #1 shows the rendered README.
    - **The backlog.** Each ADR this ticket writes and each row it opens gets an appended `docs/build/BACKLOG.csv` row and `BACKLOG.md` line, with its landing. `check-backlog.sh docs/build/BACKLOG.csv docs/build docs/tickets` exits 0 at close.
    - **The run ledger's claims table** covers every factual sentence in the README, `project-record.md`, `comparison.md` and `faq.md`.

## Out of scope

- **DOC.3's outputs:** the set, the checks, the index, the community files and the package READMEs. DOC.4 consumes them, and adds only its own pages to the index and its own rules to the check.
- **Claims DOC.1 converged, and the AGENTS.md hierarchy:** DOC.1 and DOC.2.
- **T113's and T114's docs tooling, walks and Path A:** consumed, never copied.
- **New dependencies and network reads:** no new network read and no new dependency (no Mermaid renderer, headless browser or Markdown package). No external image, badge or logo.
- **Repositioning.** The comparison reports §1.3. A newer fact that would move a leg is a finding for the operator at the release-fact reads (hand-off §8.1), never a README rewrite of the positioning.
- **Publication:** posting the drafts, making the repository public, every GitHub setting (description, topics, social preview, Discussions, releases), and npm publish.
- **The operator's facts:** HUMAN-H8, -H9, -H10, -H11, -H12 (signing custody) and -H16.
- **Usability, performance and benchmark claims.**
- **The style configuration** (`eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `tooling/eslint/`), and every glossary rule beyond what DOC.3's allowance applies.

## Acceptance criteria

- [ ] AC1 — **The README's structure.**
  - The sections follow the ADR's order.
  - The pitch is at most 30 words, and the first paragraph at most 90.
  - It has no badge, external image or logo.
  - The glossary lint, the published-text scan and the claim rules pass on it.

  - The "In code" block is at most 25 lines, byte-equal to the quickstart's example file, or to its marked region, and compiles in T113's snippet runner.

  Each mutation fails: a reordered section, a 31-word pitch, a `shields.io` image, "the best", an "In code" line edited away from the example file, and a marker id such as `GATE-G1` in README prose. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **The status block cites only spec and test evidence.** `pnpm docs:check` holds it equal to the generator's output. A test shows that the generator reads no file under `docs/build/`. Each mutation fails:
  - a line edited by hand;
  - a status line that links a `docs/build/` file (DOC.3's `docs.public.build-record-link`);
  - a status word the legend does not define, in the block or in the one-line summary;
  - a platform marked `claimed` without the published LV-03 evidence;
  - a removed source link.

  Every "Not done yet" item links a spec anchor. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **The quickstart runs.**
  - Its static checks pass.
  - Its run lines run in the minimal offline environment, and the success marker appears.
  - Its expected-output block equals the normalized output.
  - It equals T114's Path A where that landed.

  Each fixture fails: `curl … | sh`, `npx x@latest`, `npm install @heniochos/ledger`, a `<placeholder>`, a missing script, an edited expected-output line. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **The diagrams match the code.** There are at least three. Each:
  - passes the structural check;
  - has refs that resolve and cover its labels;
  - is followed by its "In words:" text.

  The parts map equals the generator's output. Each fixture fails with exactly its finding:
  - an unknown kind;
  - a kind whose stated tier is not C0;
  - a renamed export;
  - a package not in the graph;
  - an unbalanced `subgraph`;
  - a `click` directive;
  - a missing text equivalent;
  - an identifier label with no ref;
  - a bare `session` in a node label (the glossary lint, through the label extraction);
  - a first-use bare "agent" in a label (`glossary.agent-first-use-unqualified`).

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **The comparison's structure.**
  - Every row fills every column: a non-empty "behind" cell, a source link and an as-of date.
  - The page states its newest source date.
  - No forbidden uniqueness claim appears.
  - No page links a file that holds a HUMAN-H11 item, or any file under `docs/build/` (DOC.3's link check).

  A fixture row with an empty "behind" cell fails. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **The comparison, the FAQ and the record page are true.**
  - Each comparison row, each FAQ answer and `project-record.md` agrees with its source, checked row by row in the claims table.
  - No sentence presents a C1-or-later capability as present.
  - Each answer that waits on a HUMAN row names the wait in plain words.

  *(agentic · layer: engineered)*
- [ ] AC7 — **The FAQ covers the reader questions.** Every question in § Notes has its heading and at least one evidence link. Removing one fails. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — **The cold read passes**, within three rounds, by the threshold in deliverable 9. Each round's scores, the three links it followed for D3, and each report are recorded. Each question a reader raised is answered or recorded. *(agentic · layer: engineered)*
- [ ] AC9 — **The launch drafts and the description.**
  - The drafts exist only under `.launch-drafts/`, are labelled `agent-drafted` and unposted, and pass the claim rules.
  - `.gitignore` lists the directory. A test proves `git check-ignore` matches it and that `git ls-files .launch-drafts` is empty.
  - The PR body points at the path, never the text. Nothing was posted, and no setting was changed.
  - The run ledger states the live repository description, as the coordinator supplied it, and that its first "agent" is qualified.

  *(deterministic and agentic · layer: engineered)*
- [ ] AC10 — **Records and boundaries.**
  - The ADR is written.
  - The index entries are added, and their links resolve.
  - The V row is opened, and the P rows are cited or opened.
  - The claims table is complete.
  - `check-backlog.sh docs/build/BACKLOG.csv docs/build docs/tickets` exits 0.
  - `refresh-repo-docs`' detector reports no broken reference over the set.
  - `agent-docs`' freshness detector is re-run and its result recorded. A critical issue it reports is recorded for DOC.2, which runs next and refreshes the AGENTS.md hierarchy over these files.
  - There is no change to `AGENTS.md` or `CLAUDE.md`.
  - DOC.3's checks pass with DOC.4's files in the set.

  *(agentic · layer: engineered)*
- [ ] AC11 — **The gate** passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, with every exception listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected. This run is recorded as the control for the `arch-109` glossary target set and `plat-600.project-licence`'s published texts, which now include this ticket's files. The operator's answer "Accept, with reruns (Recommended)" (2026-11-20, received 03:41:07Z) makes it the control;
  - `pnpm api` drift and semver;
  - `pnpm docs:check` and `pnpm lint:glossary`;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit;
  - **The LV-13 inputs.** The run ledger lists every LV-13 input this ticket changes, with its SHA256 before and after: the package READMEs, T113's and T114's pages, and Path A's example-file marker comments. T113's offline snippet run is the recorded control, and GATE-LIVE-1 is not reopened. This is the operator's answer of 2026-11-20 (received 06:06:04Z), "Yes, with a record (Recommended)".

  *(deterministic · layer: fixture-verified)*
- [ ] *(live-read)* The artifact this row writes cites the live state it describes: the CI read of every open PR in the stack (`ci-boundary.sh --stack --no-wait` output with its `read_at` — BM-CI-01); where the build has a production surface, a probe-run record (id, `date -u`, result, sha256) no older than 24 h at the commit. A statement about production state with no such citation is removed, not written.
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it. The PR lists the rows of § Load it honours as constraints, without claiming any of them.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **live-first acceptance:**
  - every status word names its layer;
  - the status is generated from spec and test evidence, never from `docs/build/`;
  - nothing is stated above the layer its evidence holds;
  - the release-group rows read `release-gate`.
- **enforced safety by default:** the safety diagram and the FAQ state the platform scope exactly as the support statement does, and no text suggests turning the sandbox or approvals off.
- **library of parts:** the parts map and table come from the graph. The kernel and the reference agent are shown as optional compositions (§1.1).
- **one ledger identity:** the lifecycle diagram shows one run's facts on one ledger, drawn from the code.
- **confidentiality:**
  - the neutral phrase only (Q-61);
  - no predecessor or earlier program is named, in the README, the FAQ or the drafts;
  - no public page quotes a HUMAN-H11 item or links a file that holds one;
  - no build context opens the term list, `local-only-docs/` or `.env`.
- **precedence and the settled-wording table:** Q-68 (Apache-2.0), Q-61, and REQ-ARCH-109 as revised by Amendment 2.
- **out of scope:** no publication.
- **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause. Project rule 7 (publication) binds the launch drafts.
- The style gate (ADR-226; `docs/contributing/style.md`) binds every module and test this ticket adds or changes.
  - They pass `pnpm format:check` and `pnpm lint`.
  - They follow `style.md`: named exports, JSDoc on each export, functions near 40 lines and never over 80, symbols cited in comments rather than line numbers, and tests that never assert source layout.
  - No style configuration changes.

## Notes

- **Shared decisions owned** (in the ADR):
  - the README's section order and pitch limits;
  - the status block's generator and its sources;
  - the quickstart's static and run checks;
  - the diagram refs convention and the Mermaid structural rules;
  - the comparison's columns and sources;
  - the claim rules;
  - the reader-questions list;
  - the rubric.
- **Shared decisions consumed:**
  - DOC.3's public set, checks, data loader, generated-block convention and index;
  - ADR-177's support statement (T46);
  - spec §3.10's acceptance layers;
  - T114's Path A and T113's snippet runner;
  - ADR-214's list rule (T60a).
- **The reader questions,** each a `faq.md` heading with its stable anchor. There are 20. Under open question F's answer, the list has no question on how Heniochos was built:
  1. `what` — What is Heniochos, in one sentence, and who is it for?
  2. `why` — Why another framework, and why not one of the incumbents? Only incumbents with a comparison row are named (→ `comparison.md`).
  3. `status` — What works today, and is it ready for production?
  4. `platforms` — Which platforms does the sandbox enforce on?
  5. `try` — Can I try it without an API key, an account or a bill?
  6. `install` — Is it on npm, and how do I install it?
  7. `ledger` — What does "one run ledger" mean, and how does it differ from tracing or OpenTelemetry?
  8. `safety` — How is a run kept safe, and what does the sandbox not protect against? (§8.0)
  9. `hosting` — Can it run Claude Code, Codex or another harness? (Hosting is C1.)
  10. `models` — Which models and providers does it support?
  11. `cost` — What does a run cost? (Answered from spec §3.8's round-1 budget and the pricing code. An actual cost is given only where the published live-leg evidence the spec names records it, never from `docs/build/`.)
  12. `parts` — Can I use one part without the rest?
  13. `benchmarks` — Are there benchmarks or performance numbers?
  14. `typescript` — Why TypeScript, and which Node versions? What about Bun or Deno?
  15. `licence` — What is the licence, can I use it commercially, and what about the name?
  16. `data` — Does it send data anywhere by default? (Answered only from what the egress and broker code shows; otherwise the answer states that no claim is made.)
  17. `contribute` — How do I contribute, report a bug or report a vulnerability?
  18. `maintainers` — Who maintains it, and how are decisions made?
  19. `roadmap` — What comes next? (§3.1 and §3.9)
  20. `name` — What does the name mean? (sourced in the claims table to landscape line 21; that file is not linked)
- **The rubric,** for the cold reader. Each dimension scores 0 to 3, anchored as below. The sources are in the research record §3.
  - **D1, ten-second pitch.** The reader reads only the title, the pitch line and the first paragraph, and writes one sentence saying what Heniochos is and who it is for. Then it opens spec §1.1 and §1.2 to score.
    - 3: it matches §1.1 and §1.2, with no term to look up;
    - 2: it is right, but needed one term looked up;
    - 1: it is vague;
    - 0: it is wrong.
  - **D2, why and how it differs.**
    - 3: the README names the conjunction, at least one incumbent, and where Heniochos is behind;
    - 2: the differentiator is clear, but the incumbents appear only on `comparison.md`;
    - 1: generic claims;
    - 0: a superlative, or no differentiator.
  - **D3, honest status.** From the status section alone, the reader states four things: what is built, what is fixture-verified, what is live-verified, and what is not done. It then follows three status or comparison links.
    - 3: all four, each with a source link, and each status word understood from the legend alone;
    - 2: all four, but one has no source;
    - 1: the four are mixed or vague;
    - 0: the reader finds any claim contradicted elsewhere in the docs, or a followed link does not support its sentence.
  - **D4, try it.** This dimension is not timed.
    - 3: the code is shown before the run lines, and the exact steps lead to a first local success with no account or key, with the prerequisites and the expected output;
    - 2: the steps are clear, but one prerequisite is implicit;
    - 1: a step has to be guessed;
    - 0: it needs a key or an account, or a step is missing.
  - **D5, visuals.** From the diagrams and their "In words:" text alone, the reader answers three questions: which parts exist and how they group; how a run's facts reach the ledger; and where an effect can be stopped before it happens.
    - 3: all three;
    - 2: two;
    - 1: one;
    - 0: none, or the diagrams cannot be read.
  - **D6, navigation and community.** The reader reaches a tutorial, a how-to guide, reference and explanation, each within two links, and CONTRIBUTING, the code of conduct, SECURITY and SUPPORT, each within one.
    - 3: all of them;
    - 2: one is missing;
    - 1: several are missing;
    - 0: no routes.

  The reader also lists the questions it still has (deliverable 7). It reads Mermaid as source, because rendering is the operator's check (the V row).
- **The operator's points** (lettered as in DOC.3 § Notes; answers given on 2026-11-18 are quoted verbatim, and the coordinator relays later ones):
  - **A, the word "agent". Answered 2026-11-20:** "Allow in public prose (Recommended)". It takes effect through Amendment 2, A2-02 (REQ-ARCH-109), and DOC.3's allowance and first-use rule apply it to the README and these pages (deliverable 1, Facts).
  - **B, placement. Answered:** "Just before DOC.2 (Recommended)". This row is `147b`, and DOC.2 depends on it.
  - **C, scope.** Default: two rows. The launch drafts are kept under the operator's 2026-11-20 answer, "that's fine but make sure they're gitignored" (deliverable 10).
  - **The repository description. Answered 2026-11-20 (03:04:40Z):** "Update it now (Recommended)", done by the coordinator. This row proposes no description, and states the live one at its final check (deliverable 10).
  - **E, changes after acceptance. Answered 2026-11-20 (03:41:07Z):** "Accept, with reruns (Recommended)". This row's own `pnpm lv11` run at its gate is the recorded control, and nothing else is reopened.
  - **F's build-record links. Answered 2026-11-20 (03:41:07Z):** "No links into docs/build", not the declined "Links OK, no prose (Recommended)". No public page links into `docs/build/`, and status claims cite only spec and test evidence (Facts, deliverables 2 and 5).
  - **F, how the project was built. Answered:** "Not mentioned" (deliverable 1, and the reader questions above).
  - **The live status. Answered 2026-11-20 (04:30:23Z):** "Show \"pending\" (Recommended)". The operator declined "Track a status copy". macOS 14.4 arm64 reads `pending`, and the README says live-leg results come with each release's published conformance reports (Facts, deliverable 2).
  - **Routed:** the root `AGENTS.md` (DOC.2's) and `docs/README.md`'s last line (the coordinator's living file), which a public reader opens next, go to HUMAN-H11 and the operator.
  - **The LV-13 inputs. Answered 2026-11-20 (06:06:04Z):** "Yes, with a record (Recommended)". The run ledger records each changed LV-13 input's SHA256 before and after, T113's offline snippet run is the control, and GATE-LIVE-1 is not reopened (AC11).
  - **The comparison's date.** It is as of its newest recorded read. Refreshing it before publication belongs to the release-fact reads at the release gate (hand-off §8.1).
- **The coordinator's step before the PR.** The coordinator runs the term-list content grep over `.launch-drafts/` by path, locations only, and records the result at landing. The drafts are untracked, so the build's sweeps never read them. No build context opens the term list.
- **Fresh-context reviews of this contract** are recorded under `docs/planning/reviews/2026-11-18_insert-DOC.3/`, with the research record.

> Amended 2026-12-07: DOC.0, the operator-requested insert at chain row 95n of `00_MANIFEST.md` after T94n.4b (`095n_DOC.0__open-source-front-door.md`; addendum 27, 2026-12-07), lands a provisional root `README.md` under this contract's rules (how Heniochos was built not mentioned, no link into `docs/build/`, "AI agent" qualified on first use under A2-02): what Heniochos is and who it is for, its design aims with spec links, a pre-release status block, the packages by layer, a repository map, where to start, community, and licence and name. Deliverable 1 rewrites it whole in its fixed order, and any DOC.0 sentence it keeps is re-verified in its claims table. Deliverable 2's generated block replaces DOC.0's status block, and deliverable 1's generated parts table its packages list. DOC.0's status-hold case in `tooling/test/front-door.test.mjs` (every workspace package `private` and below 1.0) is retired or kept in the same commit as the block, the run ledger saying which, and any front-door case still live over the README (links with their allowlist, commands) is retired or widened in the same commit to what this ticket's own checks hold, since the status block links test and kit files and the quickstart may use `pnpm run` or `pnpm exec`; the run ledger names each case. Deliverable 11's V row for the diagrams cites the kind-V row DOC.0 opens at its close (D-DOC.0-1 expected) for the README's rendering and spec anchors. If that row is still OPEN here, this ticket appends a note to it for the README it rewrote and opens no second row for the same check. PR #1 is merged and the repository is public (addendum 28, 2026-12-07), so that V row's trigger (:237) reads the public branch view at the coordinator's boundary push, not PR #1's. DOC.0's README says in its Community section that private vulnerability reporting is open, which this ticket's Community section keeps while the setting holds. Nothing else here changes.

> Amended 2026-12-09: from T94o.1's landing (`095o_T94o.1__sdk-docs-page-and-closes.md`, chain row 95o of `00_MANIFEST.md` after T94o; see that manifest's `## Plan extensions` line of 2026-12-09T12:42:31Z), `packages/sdk/README.md` describes the composition and the composed run, so the root README's `sdk` line (`README.md:92` at T94o's close, "the default definitions, as data", DOC.0's text) no longer describes the package. This ticket rewrites that line with the landing README and keeps its link to the page, by the coordinator's ruling 4 for T94o (point 2). Nothing else here changes.
