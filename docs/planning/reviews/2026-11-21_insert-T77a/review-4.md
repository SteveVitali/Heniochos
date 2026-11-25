REVIEW CLEAN

Checks 1–6 pass. Every finding from reviews 1–3 was applied as rulings 1–3 say; I checked each one against the files. I have five findings, all advisory, none blocking.

- **1, the replay.** It gives `116c9cc4…fb36` (9,411 → 9,417 lines) and `a2-c0-paths.txt` `23299649…`.
  - All 22 old texts are unique in the base and when applied, and none overlap.
  - The 8 insertion entries keep every base word and character. The replacements change only the counts, dispositions and joining "and"s their scopes name.
  - All 23 fences and every "base lines" locator match `a2_edits.py` and the base. Neither base nor result has an `ADR-[0-9]{3,}` token.
- **2, the validators.** I assembled the scratch tree from the spec, the c0 file, the contract and the manifest via `apply-extensions.mjs` (1/1/3/1, no refusal).
  - Plain run: 0 violations and 13 warnings, exactly the 13 lines of `accepted-warnings.txt` and the same as a be015b1 baseline run. `--planning`: 0/0.
  - With the record, the answers and every `ledger-lines.md` block applied and filled, there is one more warning: "nextTicket 'T77a' is not the lowest chain row that has not landed ('T68')". It comes from using be015b1 as the base and will not appear at T77's tip.
  - `--staged` (reasoned): both GATE rows carry `retro:`. Every other new act date is `<date>` or `<ts>`. T5 is the only executed contract touched, and its note goes at the end of the file.
- **3, the expected reds.** Exactly the six, and deliverable 0 fixes all of them.
  - The generated cites' text sits at 7733–7839, and custody's at 2033, 2036 and 2418.
  - The coverage join gains no gap, only `path-count-mismatch`. `generate.mjs` reads only D.1–D.3.
  - No other code reads spec line numbers, counts or the digest, and `docs/` is prettier-ignored. boundary.sh shows no new warning, and it runs no test suite.
- **4, R01b.** It still means what answer 1 allows. The new wording names ADR-039 and its amendments by role, with no ADR number in the spec.
- **5, T77a.** Every cited line in guard.ts, meter.ts, run/budget.ts, kernel.ts and identity.ts:14 matches.
  - `account` then `settle` works on contracts' `BudgetMeter`: settle needs only accounted proofs on the owner's run stream (meter.ts:889–896) and checks no binding.
  - Feasible in one run: about 725 lines against 1,400. T67 overran its estimate by about 32%, and even +60% fits, though 280 test lines look tight.
- **6, the records.** Both GATE rows have 7 columns and the retro clause. The PHASE LOG line is 1,362 B unfilled and about 1.42 KiB filled. §2c is right. Both D-row notes grow their rows. T105 (57→59) and T103 (93→94, COMPOSED 89→90) match their contracts.

**Findings (all advisory):**
1. **The warn points leave out the reconciliation's charge.** REQ-KRN-134 says "when a charge … brings its remainder". Deliverable 4(b) charges model calls, tokens and cost, but deliverable 2's list does not include it. "Before any charge" can also be read per charge, so a crash between a charge's record and its warning would leave that dimension unwarned. Change in deliverable 2:
   - after "- `onSpawn`'s spawn." add "- deliverable 4's reconciliation charge (its model calls, tokens and cost).";
   - "before any charge, such as a ceiling of 0" → "before the run's first charge, such as a ceiling of 0".
2. **The reservation-id derivation must be recognisable.** `exposure` lists every open reservation by id only, closure-pool ones included (meter.ts:1003–1010, :872–877). The released body names the attempt, and case (a) matches usage by attempt. A hash derivation fits 128 characters but fails both. Change in deliverable 4: after "from the run and the attempt id" insert ", in a form the guard recognises and from which it recovers the attempt id".
3. **The decisions-file pin is stale.** The file now hashes `ba782227…d30a46`, because Addendum 1 (received 03:04:40Z) was appended. Its lines 1–15 still hash to `3a93c468…`, and START cites that hash for the whole file. Change:
   - record line 6, after "SHA256 `3a93c468…cfae`" insert " of its lines 1–15, the whole file when copied (Addendum 1 was appended later)";
   - in both GATE retro clauses, "(decisions file 3a93c468…)" → "(decisions file lines 1–15, 3a93c468…)".
4. **"Public documentation pages" and the spec.** The spec lives under `docs/`, and R01b's keep-the-ban sentence names only package READMEs and API identifiers; the spec is bound only by the row's first sentence. I don't suggest a spec edit, since it would move the digest. In GATE row 2's reading, after "outside every bound surface;" add " the public documentation pages are the published documentation, not the spec, whose normative text keeps the ban;".
5. **Placeholders other than `<date>` and `<ts>`.** `<T77's close sha>`, `<reviewer harness, verified>` and `<result>` are listed and fine.
   - `<chainTip at insertion>` is already known: write "chainTip → stevenvitali/heniochos-spec1-t77 (unchanged)".
   - For the reviews path's `<date>`, add to ledger-lines §1: "(the date the coordinator creates that directory in the amendment commit)".

**Only the operator can decide:** nothing.

**What I wrote:** files only in three `mktemp -d` directories (the scratch tree, the replay output and a be015b1 baseline). My first validator run also wrote its default report to `$TMPDIR/build-memory-check.g8r0S4Mu`, outside them. I deleted all four.
- Not in START's exceptions: read-only inline `python3 -I -B -` comparisons run from stdin, and applying the `ledger-lines.md` blocks inside the scratch tree. Neither touched the repo.
- I did not run gen.sh. No `__pycache__` was written, and all 9 inputs re-hash unchanged.