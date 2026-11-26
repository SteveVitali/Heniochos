REVIEW CLEAN. I found nothing blocking. Every input hash matched, and both rulings are applied. I wrote only the allowed scratch copy: `git -C /Users/stevenvitali/Heniochos archive 630f301` (never the build worktree, nothing fetched), with TMPDIR and `--json` inside it. It is now deleted.

1. **The S3 namespace trap (advisory).** testkit's S3 checks that every event on a fixture's ledger starts with `${kit.namespace ?? kit.part}.`, which is `instructions.` (kit.ts:366–387). The S3 teardown adoption runs on such a fixture (:284). T53's kinds are `instruction.*` (kinds.ts:27–31) and T80's are `trust.*`, so an adopter that commits its drafts to the loop's ledger fails with `event-outside-namespace`. Add to the hints: "The adopter commits its drafts to its own stand-in ledger, as context's adopter does (context `adopter.ts:14–60`), never to the loop's seams: S3 holds the fixture ledgers to `instructions.` (testkit `kit.ts:366–387`), and T53's kinds are `instruction.*` and T80's `trust.*`."
2. **Native stricter cells (advisory).** Draft:157 makes each cell cite T81's ADR. T81's ruling requires the ADR to record only the ASCII name reading (point 4), so the ADR may be silent on choices T81's code still enforces. Change it to: "citing T81's ADR or, where the ADR is silent, T81's refusal code and the kit case ids that hold it, marked for REC.2".
3. **Stale kit-time hint (advisory).** Draft:371 gives "effects about 32 s, authority 1.4 s". The 1.4 s is T74's S4-not-run baseline (runs/T74.md:49). T80's gate (runs/T80.md:171) measured: "context 83.2 s / 41.6 s, effects 19.9 s / 56.1 s, authority 21.3 s / 8.7 s (v24 / v26, load 26–34)".
4. **The pinned copy in Load (advisory).** Draft:54 defers to "the byte-exact copy the coordinator's START names". Cite it the way the rulings are cited: "`docs/planning/work/BUILD/inserts/T81/agentskills-specification-69ef37e9424c.mdx`, SHA256 `b9079c0c10b7930e8c6a20ff2bc10cda2a3343c55185120e3f1116a1a529b220`". Its line ranges all check out (notes §5; L25–L32, L58–L65 and L216–L224 match the pin row).
5. **REQ-KRN-700's C0 slice (advisory).** The row names "instruction, skill, memory and migration parts" (spec:2705). Add to AC9: "REQ-KRN-700's C0 slice: the instruction and skill parts; the memory and migration parts come at C1 and later (§9.2 Tiers; K5:564)".
6. **S4 wording (advisory).** testkit needs one knob or limit case per key name (kit.ts:408–470). At draft:123, change "a knob case for each key" to "a knob case for each other key", so a numeric limit key does not also need a knob case.
7. **Size (advisory).** The README carries `test/adopter.ts` verbatim, so the adopter is counted twice: in context, the adopter's 61 lines sit inside a 179-line README, and authority's page is 573 lines. Add to the Notes estimate: "the README's verbatim copy of `test/adopter.ts` (about 60–120)". The raw-over-1,050 stop still covers it, so the budget is credible but tight.

**Checked and correct at 630f301:**
- **The split.** T81a holds ruling 1's "MOVES TO T81a" list whole, citing T81's text. Nothing is orphaned or claimed by both, and the seam keeps T81a out of landed `src`, bodies, schemas, kind tables and `contracts` (one additive export only).
- **The spec.** REQ-KRN-700, -706 and -736, their Appendix A rows, §9.2's text above its table and §2.3 match the ACs that stamp them; no §3.4.2 row names these ids. LV-13 reads packed tarballs (spec:927), and the README packs whatever `files` says, so ruling 0 point 6 fits.
- **The kit.**
  - Every name `cases.ts`, `trust-cases.ts` and `support.ts` import is in the API reports.
  - The only reads to move are `support.ts:59–70` and `trust-cases.ts:403–408`.
  - S2 allows exactly `contracts`, `testkit` and `instructions` (standalone.mjs:183–227).
- **The example and docs page.** R9, arch-901, krn-221 and the tools and context precedents read as the draft says. Every cited line is right.
- **The records.**
  - The PHASE LOG line is 1,621 bytes filled, and ruling 1's operator quote is at runs/T79.md:42.
  - No later contract, DEFERRALS row or HUMAN/GATE marker names T81 as the source beyond T106 and T119.
  - ACs are tagged with layers, and the phase-gate AC and the style clause are present.
- **Validator.**
  - The unchanged copy gave 0 violations and 21 warnings, equal to `accepted-warnings.txt`.
  - With the insert applied it gave 0 violations and 24 warnings: those 21 plus exactly ledger-lines §6's three, byte-equal.
  - T119's dated skeleton note raised nothing, so ruling 0 point 5 holds: keep it.
  - Adding the CURRENT STATE edit gives one more warning, "nextTicket 'T81a' is not the lowest chain row that has not landed ('T81')". That comes from T81 not having landed in the copy and clears once it lands.

**For the operator:** nothing. The 120 s stop line was ADR-255's own, not part of the operator's option text (ADR-255:15, :21), so the coordinator could rule the departure.

harness: claude-code/claude-opus-5-5/xhigh