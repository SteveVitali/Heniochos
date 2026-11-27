REVIEW REVISE

One blocking finding, five advisory. Every hash matched: the START, the three drafts, the plan check and the three rulings. I read code only at a09ec62 and ran no git command in the build worktree.

1. **[blocking] T85's AC6 has no REQ-PLAT-324 row.** At a09ec62, `086_T85…md:51` lists rows only for -300 and -323 (LV-01), -310 (LV-05) and -325 (CI-11a). REQ-PLAT-324's `release-gate` report is AC5's (`:50`). So T85 ruling 1's "AC6's rows for … REQ-PLAT-324" is wrong. The draft's own Load line L35 gets it right ("AC6's row for REQ-PLAT-325"), but L322 and L393, and ledger-lines L20, L28 and L45, repeat the error into append-only records. Text:
   - L393: "AC7 — T85 AC6 (moved), its row for REQ-PLAT-325's CI-11a kit stage, and T85 AC5 (moved), its `release-gate` report of REQ-PLAT-324. These are …"
   - L322: "T85's deliverable 4, AC4, AC5 (with REQ-PLAT-324's `release-gate` report), and AC6's row for REQ-PLAT-325's CI-11a kit stage, with REQ-PLAT-324 whole …"
   - ledger-lines L20: "T85a takes T85's deliverable 4, AC4, AC5 (with REQ-PLAT-324's `release-gate` report), and AC6's row for REQ-PLAT-325's CI-11a kit stage:"
   - L28: "T85's deliverable 4, AC4, AC5 (REQ-PLAT-324's release-gate report) and AC6's REQ-PLAT-325 CI-11a row move with it". This stays well under 2 KiB.
   - L45: "AC4 and AC5, with REQ-PLAT-324 reported `release-gate`; and AC6's row for REQ-PLAT-325 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1)."
   - T85's landed PR body (`docs/build/pr/T85.md:33`) repeats the same phrase. It is landed, so it stays.
2. **[advisory] The host-safety scan has a gap.** "No read or spread of a `process.env` member" (L288, AC6 L386) still lets two things through: `env: process.env`, and a child started with no `env`, which inherits the real HOME. T72's and T74's tar calls do exactly that (`ledger/test/packed.test.ts:47`, `authority/test/packed.test.ts:48`). T82c gives `env` to every child (`mcp-packed.test.mjs:145–154`). Also, `deny-ambient.mjs` cannot wrap a vitest run in the same process: T85 uses it only in a spawned child (`import.test.ts:15–24`). Text:
   - L288 and L386: "no `homedir` or `userInfo` identifier, no `process.env` reference, and no string or template literal that starts with `~`".
   - Add to deliverable 3 and AC6: "Every child the test starts (`pnpm pack`, `tar` and the loop) is given that fresh environment as its `env` option, as T82c's are."
   - Delete L291.
3. **[advisory] Size precedent and the example cut.** L507 leaves out T85's own overrun: about 1,830 lines against its plan check's 1,035 after the cut, about 77% over (`pr/T85.md:107`). If the example is cut, AC1's digest-bound plan, AC3, and AC4's example clause cannot hold. Text:
   - Append to L507: "T85 ran about 77% over: about 1,830 against its plan check's 1,035 after the cut (`docs/build/pr/T85.md:107`)."
   - Append to L509: "A ruling that cuts deliverable 4 also restates AC1's plan clause (`plan-without-example`), AC3 and AC4's example clause."
4. **[advisory] The template's promised platforms have no named source.** L274 and AC5 say "a cell per promised platform" without saying which. L5:126 (AC-A1, "fresh supported macOS and Linux install") and `src/profile.ts:46` (`C0_PLATFORMS`) supply them. In L274 read: "… each with a cell per promised platform (for the local topology, macOS and Linux: L5:126's AC-A1 and T85's `C0_PLATFORMS`)."
5. **[advisory] Three small accuracy fixes.**
   - L147: the chain notes have no T45 section. T45's notes are the `model-aisdk` entry under "(T35)" (`chain-notes.md:350`, `:370`). Read "T35 (its `model-aisdk` entry, T45)".
   - L198: `clock` is a `contracts` type, not a `deployment` one (`DeploymentDeps extends AmbientDeps`, `supervisor.ts:171`). Read "Every port it supplies is a member of the public `DeploymentDeps`, and the docs page lists them."
   - L170: a `platform.*` event sits inside the namespace (`kit.ts:286`, `:297`). Read "An event of X1's `deployment.*` kinds would fail S3 `event-outside-namespace`."

**What held:**
- **Split and spec:** no orphan, nothing claimed twice, no `src` or `contracts` change. The spec lines (4659–4661, 4688–4689, 6402–6403, 974) and graph row 59 match the ACs that stamp them. REQ-PLAT-325's split is defined on both sides.
- **The kit:**
  - S2's probe allows exactly `contracts`, `testkit` and `deployment` (`standalone.mjs:186–203`; testkit's graph row depends only on contracts).
  - `deployment` is the only configuration key (`supervisor.ts:167–185`). With S4, `platform` reads passed with a digest-bound plan.
  - S3's refusals are typed and carry paths (`supervisor.test.ts:262–283`).
- **Packed form:** it matches T72, T74 and T82c. testkit has no third-party runtime, and the copied fakes are erasable TypeScript.
- **Template path:** right, with precedent: `contracts/engine/reference.md` is also left out of its package's `files`.
- **ACs:** each carries its layer, and the phase-gate AC and the style-gate clause match T82c's AC9.
- **Rulings 0 and 1:** applied, using the reviewer's text.
- **Records:** T8, T93, T94 and T95 name T85 only for what it keeps. No DEFERRALS row and no HUMAN or GATE marker names it.

**Validator:** I built a scratch copy from `git archive a09ec62` plus the contract, chain row, Plan extensions line, PHASE LOG line (1,590 B with fills), CURRENT STATE edit and T85's note. Result: 0 violations and 31 warnings, exactly the 29 accepted plus T85a's two lines, checked by diff.

**Operator-only points:** none.

**Writes:** the permitted scratch copy, now deleted. Outside the rules, I also wrote a one-line note holding that copy's path to the scratchpad root by mistake (`/private/tmp/claude-501/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/scratchpad/.t85a-r2-path`) and deleted it within the minute. Nothing else.