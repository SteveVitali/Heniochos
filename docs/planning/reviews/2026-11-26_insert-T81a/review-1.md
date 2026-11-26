REVIEW REVISE. The START's SHA256 and every input hash matched. I wrote nothing except the allowed scratch copy, which is now deleted. I built it with `git -C /Users/stevenvitali/Heniochos archive 630f301` (the shared object store, never the build worktree) and set GIT_NO_LAZY_FETCH=1, so nothing was fetched.

1. **Ruling 0 point 1, the validator column (blocking).** The text that needs to change is at draft:139, :243 and :284, and at ledger-lines:18 and :28, with draft:49 and :53 needing context. For D4's bullet I would write: "**reference parser and validator behaviour:** each cell cites its K5 §4.2 row (K5:203–217) and K5 F1 (K5:23–32), naming a `skills-ref` file range only where that K5 cell names one (`parser.py` 12–27, 42–64). Each cell carries layer `engineered`, described as 'design-layer, as read at the pin in K5 F1; not re-read at build', states nothing beyond K5's reading, and the page claims no validator conformance (K5:219, :556)."
   - Two reasons. F1 maps no `validator.py` range to a row, so a per-row range would be an invented citation. And "design-layer" is not one of BM-STATUS-01's six layer words, so draft:165's docs test would fail.
   - Ruling 0 cites K5:199–213, but the column runs to K5:217; rows 214–217 also have validator cells.
   - AC4 bullet 3: "Every validator cell cites its K5 §4.2 row and K5 F1, is labelled `engineered` (design-layer) and states nothing beyond K5's reading."
   - AC9: "its validator column's source, K5 §4.2 and F1, read at the pin and not re-read".
   - ledger-lines:18: "whose reference-validator column cites K5 F1's reading of `skills-ref` at the pin, as design, and claims no validator conformance". ledger-lines:28: "skills-ref as K5 F1 read it, design-layer".
   - draft:49: append "; K5 F1 (K5:23–32) later read `validator.py` and `parser.py` at the same pin".
2. **Ruling 0 point 6, where the matrix lives (blocking).** Replace draft:141's "Otherwise it lives in `test/`…" with: "Otherwise its rows are a `test/` data module shipped as the README's table, which the docs test holds equal to it, never `test/` alone. LV-13 reads the packed tarballs, and `files` is `dist`, `api`, `LICENSE`, `NOTICE` (`package.json` at 630f301). The ADR states which and why."
   - Add to AC4: "The matrix ships in the packed tarball: in `README.md`, or under a path `package.json` `files` lists."
   - Add to AC6:263: "or a `files` entry for it".
   - Hint for the worker: a new src module must be named like `./[a-z]+.js` (`surface.test.ts:47–53`), and `files` keeps `LICENSE` and `NOTICE` (:46).
3. **Ruling 0 point 4, the 120 s stop (blocking).** Delete the stop-rule bullet at draft:189. Replace draft:271's second sentence with: "A child past the 180 s cap is a timeout, rerun once and load-attributed. One over 120 s on either line is reported with its load, and the run ledger records that ADR-255's revisit trigger (ADR-255:43) fired. Nothing stops."
   - ADR-255:21 has its own 120 s stop line, so T81a's ADR should record that it departs from it by ruling 0.
4. **Ruling 0 point 3, the commit point (advisory).** Keep only the first fill at ledger-lines:24 and delete :25.
   - `<date>` in the PHASE LOG line should be `date -u +%F`, as T76a's and T78a's lines are (LEDGER.md:240 and :246).
   - Also draft the CURRENT STATE edit: nextTicket → T81a, plus updatedAt.
5. **The source scan (blocking).** Draft:123's option "or moves to a package-suite test" would take the scan's `spawns.length === 0` conjunct out of `trust/no-install-path`'s check (trust-cases.ts:403–408 and :422–429), which D-T80-2 cites. The case's name would stay with a weaker check, contradicting D2 and AC3. I would write: "the scan reads the part's built files beside the resolved `@heniochos/instructions` entry, so `trust/no-install-path` keeps the same conjunct in the kit's child and in the package suite".
   - There is also a hazard for T81, which is building now. ExecHandle's method is `exec(` (`contracts/src/compute/seams.ts:49`), and the scan's `\bexec\(` would match T81's injected exec-handle call. Add that to draft:184's likely stop cases, and the coordinator may want to warn T81's worker.
6. **The adopter's ports (advisory, high).** At draft:129, K5:128 names `FileSnapshot`, current-read authorization and an event sink, but T53 built `CompileDeps` (`files`, `content`, optional `channels` and `counter`; compile.ts:85–90), and `FileSnapshot` is not in `api/index.api.json`. I would write: "through T53's `CompileDeps` ports, K5:128's design ports as T53 built them; the ADR maps each K5:128 port to its built type, or records it as not built at C0".
   - Add the flows the spec names: "the instruction adoption selects root and nested instructions for one edit target (spec:2691; X1 `public-surface-joins.csv` row 30); the skill adoption lists selected metadata, then reveals one exact body (row 87)".
   - AC2's "each run alone on the bare loop" needs a mechanism, because S2 runs only one `adopt`. I would write: "`adopt` runs both, each given only its own ports; the docs test runs each one alone, as context's docs.test.ts:45–55 does".
7. **AC4's normative-prose cells (advisory).** The version/digest/signature surface has no pinned text, and the unknown-keys surface has only the frontmatter table (notes.md:88, :94). Add: "a surface the pin does not specify cites the frontmatter table (L25–L32) as 'not specified at the pin'".
   - "No committed file holds text of the pinned file" cannot be met literally, since field names are its text. I would write: "no sentence, list item or table row of the pinned file is reproduced; field, file and directory names are identifiers".
8. **S4 (advisory).** Testkit's S4 fails only a `kit.config` key that has no case (testkit kit.ts:408–411), so the contract needs an anchor. At D1:110 I would write: "`kit.config` holds every key of T81's constructor configuration, less those the ADR lists with their reasons; a limit case for each numeric limit key, as budget's, ledger's and documents-yaml's kits have".
   - T69's and T74's kits have knob cases only, so "as T69's and T74's kits do" overstates the precedent.
9. **The snippet on LV-13 (advisory; the drafter's point 7, which ruling 0 did not decide).** LV-13 runs snippets against packed tarballs (spec:927; REQ-DX-605 at spec:4749). Tools' and context's adopters import test support modules that no tarball ships. Add to D3: "the adopter imports only `@heniochos/*` entries and `node:` built-ins, or the ADR lists each relative import for T119". This is the coordinator's call.
10. **T106's note (advisory).** At ledger-lines:48, "reads as T81a" implies T81a is the last kit-owning ticket before T106, but T89, T92 and T97 own kits in between (files 090_, 093_ and 098_). I would write: "names T81a for the `instructions` kit, which T81a lands over T81's case modules".
11. **Owners not redirected (advisory).** ADR-264:91 names "T81's `instructions` kit", and T81's own § Cross-cutting invariants (line 74) cites the kit rule. Add "§ Cross-cutting invariants' kit rule" to T81's note, and have AC9 record ADR-264:91's new owner.
12. **Records check (clean).** The scratch copy had the contract, the chain row, the Plan extensions line, the PHASE LOG line and the three notes applied, with nextTicket left at T81.
    - The validator reported 0 violations and 24 warnings: the 21 in `accepted-warnings.txt` plus exactly ledger-lines:64–66, byte-equal.
    - T119's dated note on a skeleton raised nothing, so ruling 0 point 5 holds: keep it.
    - The filled PHASE LOG line is 1,570 to 1,634 bytes, under 2 KiB.

**Checked and correct:**
- **Spec:** the three spec rows, their Appendix A rows and §2.3; §3.4.2 has no row for these ids.
- **Design:** the K5 anchors.
- **Code:** every line reference at 630f301; S2's probe allows exactly `contracts`, `testkit` and `instructions`.
- **Example rule:** R9, arch-901 and krn-221 read the planned example as the draft says.
- **Split fidelity:** the "MOVES TO T81a" list is held whole, with nothing orphaned.
- **ACs and size:** layers are tagged, the phase-gate AC and the style clause are present, and the budget is credible but tight.

**For the operator:** nothing. The departure from ADR-255:21 is the coordinator's to rule, because the operator's words there cover only the 180 s cap.