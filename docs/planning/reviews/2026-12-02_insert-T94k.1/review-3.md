REVIEW REVISE: T94k.1 round 3 at 15ba663. Every START hash matched (binding prompt, rulings, reviews, the three later drafts, the T94k.1 drafts and returns, the chain notes and the accepted-warnings file). I found 3 blocking and 8 advisory findings. The validator was clean, with exactly the expected warnings.

1. **Blocking: R22's errorClass is wrong at 15ba663.** The restart's `open()` throws `McpStartRefused` (`tools-mcp/src/transport.ts:24–27`, `:52–56`; code `tools-mcp/start_refused`). That code is not `CONNECTION_CLOSED`, so the reissue's catch calls `failed(e)`, which answers `remote_protocol_error` (`client.ts:412`, `:413–433`, `:465–477`, `:160–163`), never `provider_unavailable`. A case asserting `provider_unavailable` fails. The fixture can already break the stream with no change (`stub-server.mjs:45–51`, `break`). Affects draft :185, :199 and AC4 :301. Fix: R1–R3.
2. **Blocking: one cite still reads dc38632's `host.ts`.** Draft :171 cites `host.ts:93–112`. At 15ba663 those lines cover `freshWorkspace`, `instructionFiles` and part of `compositionRoots` (:99–119); the four roots are at :105–110. Every other file:line I checked holds at 15ba663, return 6's re-cites included. Fix: R4.
3. **Blocking (records): the PHASE LOG line says D-T67-3 takes a coordinator note at insert.** Revision 6 dropped § 6.4, so only 6.1–6.3 are placed. No D-T67-3 note is owed at the insert: the row's 2026-12-02 note already gives T94k.1 the kernel member, and deliverable 12 notes it at close. Fix: L:R5.
4. **Advisory (records): the pricing is attributed to review 2.** The § 2 and § 3 lines credit review 2 with source at 1.75 times plan. Review 2 (finding 8) and ruling 5, point 5 priced source at about 2.2 times; 1.75 is the drafter's own factor (contract Notes, "Size"). The size is still credible: T94k landed 1,191 against its priced middle of about 1,190 (`runs/T94k.md:113`). At 2.2 times, this ticket would be about 1,960, or about 2,005 with the conditional case; the checkpoint should read against that. Fix: L:R6–L:R8.
5. **Advisory: § 8 names T94k.2 as the insert before T94l.** By its own letter map (L:141), that is T94k.3. Fix: L:R9–L:R11.
6. **Advisory: AC11's list of receiving inserts omits T94o** (cut 5), at draft :338. Fix: R12.
7. **Advisory: R18's point exists in `sdk`.** The kernel's writer is the one the `createRun` wrap returns (`kernel/src/assembly.ts:64–79`; `kernel.ts:1079–1085`), and both terminal appends go through it (`:2205`, `:2599`). The `closingWith` mutant is right. Two traps remain:
   - a wrapped writer must also be the writer handed over, or ADR-319 decision 2's identity guard lets `ledgerOf` re-run the hand-over;
   - a `recording-degraded` or `superseded` suspension can record no revoke anywhere.

   The last sentence of R13 is the coordinator's call. Fix: R13.
8. **Advisory: a minted placement with no connection.** At :176 a placement is revoked only through its connection. A server whose `mint` succeeded but whose start failed has neither. Fix: R14.
9. **Advisory: deliverable 12's move list stops at ruling 5,** but ruling 6, point 1 accepted cut 6. Fix: R15.
10. **Advisory: notes § 13's AC2 clause still asks for `compose.plan.bound`,** which R17's directly called case cannot show (`assembly.ts:204–208`). Fix: N:R16, N:R17.
11. **Advisory (coordinator's call): 6.1 names no receiver for what it narrows out of D-T94-1,** the moved-items row. Fix: L:R18.

**These hold:**
- **Review 2 and rulings 5 and 6:** R1–R25 are applied as ruled, with R2's 15ba663 form at :172 and R22 as modified (but see finding 1).
- **Late admission:** the call point after the wrap commits the set (`kernel.ts:2391–2395`); a refusal through the admission facts (`table.ts:120–126`); a fault ends `refused/enforcement_unavailable` (`table.ts:99`); R19 and R20 are in the text; `kernel` moves 0.10.0 to 0.11.0, and `sdk` is its only ranged dependent.
- **Trust:** complete after cut 5, and `binding.trust` is wholly out.
- **MCP:**
  - no egress for an `mcp-stdio` placement (`compile.ts:194`, `:232`);
  - the per-dispatch skip;
  - the fail-closed resume: typed, inside `buildRun`, before the hand-over (`composed-run.ts:1104`);
  - `seam_missing` fits `tools.mcp.refused`'s `code()` (`contracts/src/sources/tools.ts:123`) with no `contracts` change;
  - "no record inside the wrap" is right.
- **Moved items:** cuts 1–6 are wholly out, and §§ 11–13 are complete apart from finding 10.
- **Seam:** refusal codes are free strings (`contracts/src/errors.ts:25–32`), so the resume check needs no `contracts` change. Host safety holds.
- **Records:** chain row, CURRENT STATE edit, 5.1–5.4 and 6.1–6.3 each name only T94k.1's part, and the accepted-warning line matches. The PHASE LOG line fills to 1,580 bytes (1,575 after L:R5 and L:R8), with base 15ba663 and chainTip `stevenvitali/heniochos-spec1-t94k`.
- **Later drafts:** no other collision with T94k.1.

**Validator**, run once from 09:32:05Z to 09:33:23Z: exit 0, 0 violations, 62 warnings. They are the 61 accepted lines plus `~ reqindex: ticket 095k_T94k.1__trust-and-mcp.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`. There was no `nextTicket` warning and nothing else; all 17 temp files stayed in my directory.

**Replacements.** Each old string occurs once; none needs a new fenced subsection.
```
R1 «the stamping `exec` refuses a second start, so that call answers `provider_unavailable`, and the ADR records» ⇒ «the stamping `exec` refuses a second start, so `open()` throws `McpStartRefused` and that call answers `remote_protocol_error` (`client.ts:465–477`, `:413–433`; `tools-mcp/src/transport.ts:52–56`), and the ADR records»
R2 «a broken stream's reissue answers `provider_unavailable`, and no second start runs.» ⇒ «a broken stream's reissue (a reissuable call to the stub's `break` tool, `stub-server.mjs:45–51`; `client.ts:408–411`) answers `remote_protocol_error`, and no second start runs.»
R3 «A broken stream's reissue answers `provider_unavailable` with no second start» ⇒ «A broken stream's reissue answers `remote_protocol_error` with no second start»
R4 «(`host.ts:93–112`)» ⇒ «(`host.ts:105–110`)»
L:R5 «D-T94-1, D-T80-5, D-T82-4 and D-T67-3 take the coordinator's notes at insert;» ⇒ «D-T94-1, D-T80-5 and D-T82-4 take the coordinator's notes at insert;»
L:R6 «(about 46 lines a case, source about 1.75 times its plan)» ⇒ «(about 46 lines a case, source about 2.2 times its plan)»
L:R7 «T94k.1 keeps about 1,760 at those prices.» ⇒ «T94k.1 keeps about 1,760 at those case prices, with its source at about 1.75 times its plan, accepted by the coordinator's ruling 6 for T94k.1 (2026-12-02), point 1.»
L:R8 «about 1,760 at review 2's prices against» ⇒ «about 1,760 at review 2's case prices against»
L:R9 «read T94k.1 and T94k.2, which land between T94k and T94l,» ⇒ «read T94k.1, T94k.2 and T94k.3, which land between T94k and T94l,»
L:R10 «its seam diff) reads T94k.2;» ⇒ «its seam diff) reads T94k.3, the insert directly before it;»
L:R11 «add T94k.1 and T94k.2.» ⇒ «add T94k.1, T94k.2 and T94k.3.»
R12 «and what it leaves, with the cuts' receiving inserts (T94k.2 and T94n).» ⇒ «and what it leaves, with the cuts' receiving inserts (T94k.2, T94n and T94o).»
R13 «and for a suspended run `closingWith` before its lease is released. If none exists without a `kernel` change, the stop rule fires.» ⇒ «and for a suspended run `closingWith` before its lease is released. The kernel appends every terminal group through the writer that wrap returns (`kernel/src/assembly.ts:64–79`; `kernel.ts:1079–1085`, `:2205`, `:2599`), and the wrap's hand-over takes that same writer, so ADR-319 decision 2's identity guard keeps `ledgerOf`'s later `opened` a no-op. A suspension whose stream takes no append (`recording-degraded`, `superseded`) can record no revoke at all; the ADR marks it for REC.2, and it is not a missing point. If none exists without a `kernel` change, the stop rule fires.»
R14 «the connections already made close, each placement revoked before the run's terminal.» ⇒ «the connections already made close, and every placement minted so far, the refused server's among them, is revoked before the run's terminal. A dropped optional server's minted placement is revoked too, at the point the ADR names.»
R15 «This drafter's cut 6 went to T94k.2 under its point 5.» ⇒ «This drafter's cut 6 went to T94k.2 under its point 5, and ruling 6 for T94k.1 (`2026-12-02-T94k.1-ruling-6.txt`, SHA256 `b5c2eef5b5b4dc6290fef0511108ce94a918a77ecc9f4851cd725da0bf2191f4`), point 1, accepted it with the size.»
N:R16 «**AC2's clause,** as return 4 held it:» ⇒ «**AC2's clause,** as return 4 held it, brought to R17's case:»
N:R17 «  - `compose.plan.bound` listing an in-process admission with the digest unchanged, and a shipped cell's binding unchanged;» ⇒ «  - the run's plan resolution, called directly, listing an in-process admission id in `binding.trust` with the digest unchanged, and a shipped cell's binding unchanged;»
L:R18 «T94k.1 refuses a resume whose configuration names a required MCP server.» ⇒ «T94k.1 refuses a resume whose configuration names a required MCP server. Of what it narrows out, `binding.trust` is T94o's (95o), the refresh clause T94k.2's (95k, after T94k.1), by ruling 6 for T94k.1, point 1, and the reconnection T94n's (95n).»
```
**Operator points:** none. The coordinator decides R13's last sentence and L:R18.

**Writes:** only my directory, `/private/tmp/claude-501/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/scratchpad/T94k.1-review-3/`. It held the 15ba663 archive with the drafts and every note applied, `apply.py`, the `mktemp` shim, the TMPDIR and the report, and it is now deleted. Every read was from 15ba663, the hash-pinned inputs or the validator script.