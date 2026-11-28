REVIEW REVISE: 1 blocking (mechanical), 9 advisory. The split matches the ruling, the spec readings hold, and the validator gives exactly the expected result.

1. **Blocking (mechanical).** `ledger-lines.md:6` uses one `<date>` placeholder and sets its form by location, but two lines need both forms. Line 28 ends `reviews/<date>_insert-T92a/`, which takes the `+%F` form (`00_MANIFEST.md:3159` has `reviews/2026-11-27_insert-T90b/`). Line 57 cites "the `## Plan extensions` line of <date>", which takes the ISO stamp (`091_T90…md:84`: "line of 2026-11-27T21:43:39Z"). Fix: add `<stamp>` for `date -u +%FT%TZ` and keep `<date>` as `+%F`. Then line 28 starts `- <stamp> — inserted T92a`, line 47 reads `updatedAt:       <stamp>`, and line 57 says "line of <stamp>".
2. **Advisory: ruling 0 items 2 and 3 conflict.** `ledger-lines.md:74–77` routes D-T91-5's kit item to T92a unconditionally. But contract line 126 lets T92 wire `VERIFIER_CASES` itself, and D-T91-5 tells T92 to (`DEFERRALS.md:487`). Line 74 should begin "If T92's landed kit does not run `VERIFIER_CASES` in S3, append:". Lines 28 and 36 should read: "D-T91-5 carries a coordinator note routing its kit item to T92a (if T92 left it out), and D-T86-2 one unless T92's close note names T92a".
3. **Advisory.** The adopter's checks (lines 151–155) cannot catch the negative case on line 156, "a score record dropped". The runner's aggregate and the adopter's recount both read the same stored records (ruling 1), so they still match. Add "- each trial has exactly one recorded outcome per scorer, scored or not-scorable;".
4. **Advisory (live-first).** Line 132, "Each runs its case as S3 does", invites the keystore form (`packages/keystore/test/kit.ts:91`). That form ignores the live hook's `KitContext`, so S6 would pass under T101's hook without ever reaching the sandboxed verifier. Separately, AC5 (line 289) closes REQ-EVAL-501 "through S6's lv01. scenarios", but line 132 maps only `VERIFIER_CASES` and `RUNNER_CASES`. Line 132 should end: "…each running its case over the hook's `KitContext` seams (`packages/testkit/src/kit.ts:62–67`), never a fresh fixture; the ADR records how each case reads the context, for T101". Then either add `IDENTITY_CASES` to the mapping, or have AC5 close REQ-EVAL-501's part on T101's composed run.
5. **Advisory.** T92's custody deliverable (plan check: "refuses a subject whose captured task is not a keyed `ContentRef`") means the example and the adopter each need a custody stand-in. Line 161 lists only the engine, store and placement. Add "- a hand-rolled custody stand-in giving each captured task a keyed `ContentRef` over `contracts` types (no `keystore` import)". On line 233, add "(such as `keystore` for custody)". This adds about 40 lines.
6. **Advisory (S4).** Line 128 keeps a required key in `kit.config`, but a key with only one valid C0 value, such as REQ-ARCH-1501's `runner: 'local-task'`, cannot show two observations. Add: "Such a key takes a case whose second value is refused, observed as its refusal code, as the keystore kit's `backup` and `provider` cases are (`packages/keystore/test/kit.ts:70–71`, `:88–89`)."
7. **Advisory (your option now).** S2 traps a `container` lookup and requires every `deps` member to be an object or a function (`packages/testkit/src/adoption.ts:9`, `:13–14`). A runner that calls `engine.bind(credential)` at construction, or takes `credential` as a bare value, would fire the stop rule (lines 227–228) only after T92 lands. You could send T92 these constraints now, under ruling 1 seam item 1.
8. **Advisory (records).** `ledger-lines.md:13`, "Nothing else in these lines changes at commit", freezes predictions about what T92 lands (line 28's T92 clause, line 57's "This ticket keeps…"). Append: "except that the coordinator re-confirms each clause about what T92 landed against `docs/build/pr/T92.md` and amends it, and names in lines 28 and 36 any moved-items row T92 opened".
9. **Advisory (size).** The 750–1,100 raw estimate is a floor. T81a's equivalent files came to 1,058 lines with no example (`docs/build/pr/T81a.md` § Size). T92a adds an example with a JSON-RPC engine, so the honest centre is about 1,250–1,450, right at the 1,400 read line. The cut rule on line 401 should end "…restates AC3, AC4's example clause and deliverable 5's D-T86-2 example item, which stays owed".
10. **Advisory (wording).**
    - Line 171: rows 7–10 and 12 of `examples/index.csv` contain commas. Change "using no comma, as every row's status does" to "using no comma".
    - Line 391's list of banned glossary forms leaves out the unqualified-id rule (`lint.mjs:105–111`), "artefact", "trace store" and "planning ledger". Change "Besides…" to "Among its rules (`lint.mjs:34–147`): a bare T1 to T10 or H1 to H8, …".
    - Line 183: change "Each name the page gives" to "Each `evals` name the page gives".

**Lines ruling 0 changes:**
- Contract line 379: drop "If the coordinator rules instead … for REC.2.", or mark it rejected.
- Contract lines 204–206: add "So a close on 2026-11-28, or on any date the row then holds, writes 'met, not flipped'".
- `ledger-lines.md` lines 28 and 36: name the D-T86-2 note (finding 2).

These already conform and need no change: contract line 126 (item 3), `ledger-lines.md:5–11` (item 4), contract lines 10 and 401 (item 5), and `ledger-lines.md:80–84`.

**Checked and clean:**
- The draft holds the whole "MOVES TO T92a" list. Nothing is orphaned or claimed by both tickets.
- The spec SHA256 equals the manifest's pin (`116c9cc4…fb36`). The REQ-ARCH-1501 and REQ-EVAL-501 rows, Appendix A lines 5159 and 5544, and E4 at :128 and :560 all match.
- I spot-checked every code citation at 6efc355. The readings for krn-221, arch-901 and R9 match `planFor`, `kitOutcome` and `summarise`.
- D-T86-2 holds only 2026-11-28. Only D-T86-2 and D-T91-5 name T92 for the moved items. No later contract, HUMAN marker or GATE marker does.
- Each AC states its layer, and the style-gate clause and the universal phase-gate AC are present. The filled PHASE LOG line is 1,682 bytes.

**Validator,** run on a scratch copy built from `git archive 6efc355`, then deleted. History mode was not run.

| Run | Violations | Warnings |
|---|---|---|
| Baseline | 0 | 44, equal to the accepted list |
| Insert applied, T92 simulated as landed | 0 | 46: the 44 plus exactly the two reqindex lines |
| Insert applied, T92 not simulated | 0 | 47: the extra one is `~ ledger: LEDGER nextTicket 'T92a' is not the lowest chain row that has not landed ('T92'; …)`, expected because T92 has not landed |

One BM-CLOCK-01 warning came only from my dummy future `updatedAt`. Re-running with `--now` cleared it.

**Operator-only points:** none.

**Writes:** only the `mktemp -d` scratch directory under the scratchpad, with TMPDIR and `--json` inside it. I deleted it afterwards and wrote nothing else.