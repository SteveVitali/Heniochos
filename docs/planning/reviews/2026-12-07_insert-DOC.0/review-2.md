REVIEW REVISE (DOC.0, round 2, at 848e39a5; START hash verified)

1. **Blocking: a platform claim no check holds.** Contract :94 says the toolchain's archives serve only "macOS on Apple silicon", and :133 says CONTRIBUTING's "Development" will too. At the base, `tooling/toolchain/manifest.json` has the `platform` values darwin-arm64 ×2, node and aarch64-apple-darwin. REQ-PLAT-112 pins the archives CI uses, and round-1b T108 (§13.1, the Linux helper's Rust build) and T120 (hosted ubuntu-24.04 runners) can add a Linux asset. Nothing fails when one does. Contract :381 says the `private` flag and versions are the "one fact" a ticket could falsify. Fix: extend the status hold, AC2, :381, the Plan extensions line, ledger-lines § 7 and notes :63 (rows 7, 8, 11 to 14).
2. **Blocking: AC4 (:277) cannot pass as written.** It applies to the whole file, but `CONTRIBUTING.md:35` ("One licence per package") lists `pnpm lv11` and its checks, and deliverable 4 (:131) keeps that section byte-unchanged. Fix: scope AC4 to "Development" and "Reporting issues" (row 9).
3. **Advisory: the first sentence overstates (:83).** "Parts that can each be adopted alone" goes further than §1.1 (:332), "independently adoptable parts", for compositions such as the kernel and sdk. Use the spec's phrase (row 1).
4. **Advisory: no invitation in Community (:104).** For open-source reception, add one plain welcome through the issue forms, with no response-time promise (HUMAN-H9) (row 2).
5. **Advisory: two rules the words case does not enforce.** :87's "C0 never in README prose" has no check, and Q-numbers also appear as `Q22-5` in spec titles (spec §2.6). Extend the case and AC5 (rows 6 and 10).
6. **Advisory, minor:**
   - :140 "The operator enabled". Addendum 28 records the coordinator's PUT on the operator's answer (row 3).
   - :156 "seven days" should be "seven calendar days", as GOVERNANCE.md:20 has it (row 4).
   - A bare `#anchor` link should be stated to resolve against its own file (row 5).

```
C: «built as a library of parts that can each be adopted alone» ⇒ «built as a library of independently adoptable parts»
C: «**Community:** contributing, conduct, security, support and governance, each linked.» ⇒ «**Community:** contributing, conduct, security, support and governance, each linked, and one plain sentence welcoming questions, bug reports, documentation fixes and design proposals through the issue forms, with no response-time promise.»
C: «The operator enabled GitHub's private vulnerability reporting on 2026-12-07» ⇒ «GitHub's private vulnerability reporting was enabled on 2026-12-07, on the operator's answer»
C: «open for comment for at least seven days;» ⇒ «open for comment for at least seven calendar days;»
C: «Each `#anchor` on a `.md` target resolves» ⇒ «Each `#anchor` on a `.md` target (a bare `#anchor` targets its own file) resolves»
C: «carry no ticket id (tail ids included), marker id, deferral id, shared-decision id or Q-number.» ⇒ «carry no ticket id (tail ids included), marker id, deferral id, shared-decision id or Q-number (the `Q-46` and `Q22-5` forms alike), and the README and the start page carry no spec tier code (`\bC[0-4]\b`; deliverable 1's "core" and "later" rule).»
C: «versioned below 1.0.0. A failure names `README.md`'s Status section as the text to change with it (design point 2).» ⇒ «versioned below 1.0.0, and every asset in `tooling/toolchain/manifest.json` has the `platform` `darwin-arm64`, `aarch64-apple-darwin` or `node`. A failure names `README.md`'s Status section as the text to change with it, and for an asset also CONTRIBUTING.md's "Development" (design point 2).»
C: «each fail with the finding that names `README.md`'s Status section.» ⇒ «each fail with the finding that names `README.md`'s Status section, and a fixture toolchain asset with `platform` `linux-x64` fails with the finding that names it and CONTRIBUTING.md's "Development".»
C: «  - The format and lint commands appear only in "Code style", and no LV-11 leg, sweep or overlap scan is listed.» ⇒ «  - In "Development" and "Reporting issues", the format and lint commands appear only as a link to "Code style", and no LV-11 leg, sweep or overlap scan is listed. The existing sections, `pnpm lv11` at :35 included, stay as deliverable 4 leaves them.»
C: «`coordinator` in a form, and `From T66 on` restored in `style.md`.» ⇒ «`coordinator` in a form, `C0` and `Q22-5` each planted in the README, and `From T66 on` restored in `style.md`.»
C: «The one fact a ticket could falsify by an edit, the packages' `private` flag and versions, is held by deliverable 9's status hold. A ticket that changes either fails the case and updates the Status block in the same change.» ⇒ «The facts a ticket could falsify by an edit, the packages' `private` flag and versions and the toolchain archives' platforms (a round-1b Linux or hosted-runner ticket may add one under REQ-PLAT-112), are held by deliverable 9's status hold. A ticket that changes one fails the case and updates the Status block, and for a platform CONTRIBUTING's "Development", in the same change.»
L: «A ticket that sets a workspace package public or at 1.0 changes the README's Status block in the same commit, as DOC.0's status-hold case requires.» ⇒ «A ticket that sets a workspace package public or at 1.0, or adds a toolchain archive for another platform, changes the README's Status block (for a platform, CONTRIBUTING's "Development" too) in the same commit, as DOC.0's status-hold case requires.»
L: «regenerates DOC.4's block.» ⇒ «regenerates DOC.4's block.\n- **A toolchain archive for another platform (T108's Linux build, T120's hosted runners, or any CI ticket under REQ-PLAT-112).** It fails DOC.0's status-hold case by design. That ticket updates the README's Status and CONTRIBUTING's "Development" in the same change.»
N: «The status hold fails if a ticket sets a package public or at 1.0. That can only be release tooling (round 1b) or an operator act» ⇒ «The status hold fails if a ticket sets a package public or at 1.0, or adds a toolchain archive for another platform. That can only be release tooling, a round-1b Linux or hosted-runner ticket, or an operator act»
```
I applied all 14 rows in order to copies; each old string matched exactly once. The contract stays at 428 lines, and the size change is negligible (ruling 3 stands). The L rows add about 110 bytes to the Plan extensions line (3,369 bytes as validated) and one § 7 bullet.

**Checked and correct:**
- Every operator answer is quoted verbatim, and A2-02 is read correctly.
- GitHub behaviour is stated as fact only where DOC.3's research record (§2) supports it; the rest is hedged to the V row (:153, :323).
- The `config.yml` URL has no "@", so neither CONTACT pattern matches it.
- The SECURITY.md rewrite agrees with the governance pins (:121–124, :134–143) and the no-URL rule.
- No "PR #1" reference remains in the contract; DOC.4's note re-points :237.
- The labels and the code of conduct preface use item 42's words, and nothing pre-answers H9.
- Licence AC4 and LV-11 `plat-600` pass once the new files exist.
- The turbo inputs, the yaml devDependency and every command and spec anchor exist.
- The DOC.3 note references are accurate. D-T16-4, D-T16-5 and D-T16-6 are cited correctly.
- The size of 860 lines (not 798) is credible, and the ADR is counted consistently.

**Validator:** one run, 2026-12-07T19:04:53Z to 19:06:26Z, on a fresh `git archive 848e39a5` with every block placed exactly once:
- the row directly after T94n.4b's 95n row;
- `nextTicket` set to DOC.0, with `updatedAt` 2026-12-07;
- the fills as the START gives them.

It exited 0 with no violations and 82 warnings, identical as a set to `accepted-warnings.txt`'s 82 lines, with no `nextTicket` line. The filled PHASE LOG line is 1,544 bytes (under 2,048).

**Operator points:** none. Row 1 is a fix to the draft only, and settled wording is kept.

**Reference-name grep** (`-i -c -f`, pattern file hash verified): contract 0, ledger-lines 0, notes 0. My replacement text also gives 0.

**Writes:** none outside `/private/tmp/claude-501/s/415467495153/scratchpad/DOC.0-review-2/`, which is now deleted. No new files appeared under `~/agent-skills`.