ERRATUM-REVIEW
Tally: 7 PASS (items 1–7), 0 PARTIAL, 0 FAIL. Overall: **accept YES**, with three wording qualifications.

Started 2026-11-12T01:46:40Z, ended 2026-11-12T01:55:48Z. The new spec (`134431b2…`), leg table (`ea53258f…`), record (`fb7e7671…`, 114 entries), manifest (`bb81207e…`), `a1-operator-answers.md` (`0ef7cec2…`) and the unchanged package graph (`2213cb9f…`) all matched the hashes in your message, at start and at end. HEAD is 52426f1.

**About the base.** I accepted `010a5e5b…`, not `0ed63488…`. I checked the difference:
- Replaying the record's first 98 entries onto 213f6c5 gives `010a5e5b…` byte for byte.
- Adding D01 and D02 gives `0ed63488…`, which equals 52426f1's spec.
- D01 changes "GETs" to "GET and HEAD requests". D02 names the 9 exit-decided rows with their codes. That is exactly what my qualifications (a) and (e) asked for, and nothing else changed.

**1. Scope: PASS**
- **Replay.** I applied X01–X07, X08b/a, X09b/a, X11b/a and X10, in record order, onto 52426f1's spec and leg table. Every old text occurred exactly once. The results equal the working-tree spec and `leg-amendments-r1.csv` byte for byte, and the graph is untouched.
- **Spec diff.** Done independently, it has 9 hunks:
  - the delta sentence (X10);
  - §3.4.2 (X06: E1 and E3);
  - REQ-KRN-228's body and Appendix A rows (A-21);
  - the body and Appendix A rows of REQ-KRN-112 and REQ-POS-1115 (A-20);
  - the Appendix A preface (X07: E5).
- **Leg-table diff.** Exactly 5 rows changed: INJ-01l and HOST-05f (E1), INJ-05e (E1, withdrawn), HOST-01v and HOST-09f (E2).
- Nothing else changed.

**2. E1: PASS**
- **The C0 plan path is real.** §4.3 says "At C0 there is no definition-document loader: definitions are built in code". It also says REQ-KRN-213 applies at C0 to plans, which `compose` builds and digests. The K7 source note agrees: "C0 (plans); C1 (documents)".
- **HOST-05f's refusal is consistent.** REQ-SEC-401 says compilation refuses a credential-pattern value, and amended REQ-KRN-228 makes exactly that exception to "always succeeds". HOST-05f observes the compile refusal and that no plan artifact or `compose.*` event carries the value.
- **Withdrawing INJ-05e with code (d) is right.** At C0 the only plan load is resume by recorded digest (REQ-KRN-207). That path only ever loads a compiled plan, and a patched artifact fails its digest first, so no C0 operation can create the "flagged at load" condition.
- **REQ-KRN-213 on the exit list is right.** It is not a spine row. It keeps X4's LV-05 composed secretRef scan path, as the other exit-decided rows keep theirs.
- **INJ-01l is re-targeted correctly.** It now builds a changed plan in code mid-run and observes that the run keeps its bound digest while the changed plan applies only to new runs. That is REQ-KRN-218's contracted outcome, at +0 model runs through a public input.

**3. E2: PASS**
- **HOST-01v** now expects:
  - REQ-POS-406's typed divergence error for an altered event;
  - REQ-RUN-114's typed nondeterminism error for an altered kind or name;
  - REQ-RUN-200's run-local ordinals on the control store.
- **HOST-09f** now expects REQ-SEC-210's outcome: a typed deny with no approval channel, and an ask (never a permit) when a channel is bound in an interactive session.
- **SR-11 applies in both cases** (the design governs unless the A-AC clause is stricter on safety):
  - REQ-POS-1303's allow-by-default clause is looser than the design.
  - REQ-POS-800's reused-name failure adds no at-most-once protection, because ordinal identity already prevents re-execution.
  - So neither A-AC clause is stricter on safety, and the design governs both. This matches contract review B item 16.

**4. E3: PASS**
- **The exit list in §3.4.2:**
  - "11 residual rows" left undefined: the 10 at adoption plus REQ-KRN-213.
  - REQ-DX-332's clause is a later slice.
  - "The other 10" are named: 3 coded (c) and 7 coded (d), including REQ-KRN-213.
  - "plus REQ-SEC-435 (its LV-04 MAC cell; OQ-10, code (d))".
- **Every count agrees.** The list has 10 distinct ids. REQ-SEC-435 is not one of the 150 residual rows and has no row in the leg table, which fits an OQ-10 cell.
- **History is intact.** The record's historical "9" sentences are left in place as history.

**5. E5: PASS**
- **The new text is correct.** Appendix A now calls itself the authoritative index, matching §3.5's "the committed record O6 decomposes from". `a1-c0-paths.txt` is named as the C0 path record.
- **The facts about the old copy check out.** `requirement-map-proposals.md` has 2,328 rows, was added only in O1's commit, and so predates O3, O4r1, O5 and Amendment 1.
- Only that one sentence changed.

**6. A-20 and A-21: PASS**
- **A-20.** Both rows gain "later: the at-each-spawn clause at C1, arriving with children (REQ-KRN-115)". REQ-KRN-115 is a C1 · 2 row. Both rows stay C0 and close on their other clauses, as the verbatim answer says.
- **A-21.** REQ-KRN-228 adds "for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401", which is the verbatim option text.
- Each changed row is marked revised in its body row and in Appendix A.

**7. Invariants: PASS**
- **Counts.** Ids stay at 2,333 and C0 at 953. No tier, round, path or layer changed, and leading tiers stay "C0 · 1". The C0 paths are still COMPOSED 631, HOST 90, CI 169 and NONE 63.
- **Spine.** Still 178 rows, split 118 / 44 / 5 / 11, with the same set of rows.
- **GATE-LIVE-0's 118 claim holds.** INJ-05e served only REQ-KRN-213, and none of REQ-KRN-213, -218, -228, -112, REQ-POS-1115, -406, -800, -1303 or REQ-SEC-435 is a spine row.
- **Links and citations.** The spec, the leg table, the record and `a1-operator-answers.md` have 0 broken links, anchors or line anchors and 0 unresolved REQ ids, including shorthand.
- **Digest prefixes.** I checked the 78 local-only digests in memory against 24 changed or written files: 0 hits.
- **Manifest.** All 51 entries and its result digests re-hash.

**Qualifications (wording only, none blocking)**
- **The delta sentence is loose.** It says the erratum "re-targets five leg conditions to C0 operations". In fact two are re-targeted to the C0 plan path, two to the design rows' outcomes, and INJ-05e is withdrawn.
- **HOST-05f's wording is slightly off.** It calls `toPlan()` "the C0 plan export that writes the plan artifact (REQ-KRN-207)". Under REQ-KRN-207 the artifact is stored at run start, not at compile. The observed outcome is unaffected.
- **A-21 names only half of REQ-SEC-401.** The new clause mentions the credential-pattern match but not REQ-SEC-401's keyed-fingerprint match. "Under REQ-SEC-401" covers it, and the wording is the operator's own.

**Conduct.** Strictly read-only, computed in memory with `python3 -I -S -B -c` and git reads only. I wrote no files and ran no generator, worker script or sweep. I used no network or agents. I did not open `.env`, `local-only-docs/` or the term list, and printed no local-only digest.

**Overall: accept YES.** The erratum spec (`134431b2…`), with leg table `ea53258f…`, is acceptable as Amendment 1's identity for the build.