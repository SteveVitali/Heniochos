# Amendment 1 acceptance review (fresh, independent, read-only)

You are a fresh, independent, read-only reviewer of **Amendment 1** to the Heniochos canonical spec. It is the set of spec changes the operator approved during the round-1 decomposition (`decompose-spec` seed mode, authorized in the Q-23 2026-11-11 build-authorization addendum). You are a Claude Code `general-purpose` subagent launched by the coordinator with explicit model `opus` and effort `xhigh`, and your runtime is verified from your own transcript. You wrote none of it.

**Your question:** does Amendment 1 record exactly what the operator approved, change nothing else, and leave the spec internally consistent?

## Rules (strictly read-only)

- **No writes.** Create, edit or delete no file anywhere, including `/tmp`. No Write, Edit or NotebookEdit tool; no shell redirection into a file, `tee`, `mkdir`, `touch`, `mv`, `cp` or `rm`; no state-changing `git` command. Compute only in memory (`node -e`, or `python3 -I -S -B -c`).
- **Scripts.** Run no generator. You may run a worker's check script only after reading it and confirming that it writes nothing. Your own re-derivation is the evidence.
- **Off-limits.** Never open `.env`, `local-only-docs/` or a term list. Never run a sweep or `hash-local-inputs.sh`. Never print any digest, prefix or byte length of a local-only file; compare by location only. Do not read agent transcripts.
- **Tools.** No network. No Agent tool, WebFetch, WebSearch, browser tools or AskUserQuestion.
- **Context.** If your context runs low, return `CONTEXT-LOW` with what you have verified. Record `date -u +%FT%TZ` at start and end.

## Inputs

- **The approvals:**
  - `docs/planning/work/DECOMP/operator-answers.md`, the operator's verbatim answers;
  - `docs/planning/work/DECOMP/plan/amendments.md`, items A-01 to A-18;
  - the leg-amendment return `docs/planning/work/DECOMP/amend-legs-return.md` and its `amend-legs/summary.md`.
- **The base:** `git show HEAD:docs/2_canonical_spec.md` (SHA256 778aeb29d5bc3da29f19dc82ef2b729029a5a2edb463cf0d8b2b2490062ee972) and `git show HEAD:docs/2_canonical_spec_artifacts/package-graph.csv` (SHA256 3af339234c371a57baf2c8fed6082bbaaccfa72234240f58355317864383fdab). HEAD is `213f6c5`.
- **The frozen return.** The coordinator gives the hashes in START:
  - the amended spec and `package-graph.csv`;
  - `a1-amendment-record.md`, `a1-scope.txt` and `a1-final-manifest.json`;
  - `reserved-values-amendment-1.csv` and `leg-amendments-r1.csv`;
  - the worker's scripts under `docs/planning/work/DECOMP/amend-spec/`, and its return.

## What to check (PASS, PARTIAL or FAIL each)

1. **Replay and scope.**
   - Replay the record onto the base in memory, and confirm the result equals the amended spec and graph byte for byte.
   - Diff the base against the amended spec yourself, without using the record. Confirm that every change maps to an `amendments.md` item or to the front-matter Status and Delta, and that every item maps to at least one change.
2. **Fidelity.** For each amendment, compare the written text with the operator's verbatim answer and with the `amendments.md` intent. Flag any change that adds, drops or alters a condition, scope or value. Pay particular attention to:
   - OQ-15's confirmed text;
   - OQ-04's in-place amendment of REQ-POS-1306, with no new id;
   - OQ-03's items 3–5;
   - OQ-05's new package row and its C0 limits;
   - OQ-07 #2's vocabulary, which must come from the K6 and E3 sources and invent no value;
   - OQ-08's C0 writer, with `trust` keeping its semantic owner;
   - OQ-11's preset;
   - OQ-13's npm-only list;
   - OQ-14's and OQ-20's later-slice moves;
   - OQ-17's re-homing of REQ-PLAT-601;
   - OQ-19 #1;
   - OQ-01's 90-run share, paid by the stated line, with totals at 532 run-equivalents and USD 160.29.
3. **Invariants.**
   - Ids stay at 2,333 and C0 at 953. No row moves tier: a later-slice move is a "later: …" clause inside a C0 row.
   - Every revised row is marked `revised` in the body and in Appendix A.
   - The spine split and GATE-LIVE-0's 118 claim hold, or any change is exactly the one an answer approves. Check REQ-DX-332's C0 slice against U2:754.
   - Re-derive the new path-kind counts after the 16 host re-placements, and confirm that every count the spec states agrees.
4. **The package graph.** The new kernel-free package row is consistent with §2.2–§2.4 and the AdoptionGraph invariants. The graph stays acyclic and tier-monotone; re-derive this yourself. Census rows are re-homed as A-12 states.
5. **The leg amendment.**
   - **Conditions.** Sample at least 30 of the 107 conditions, including all 15 GATE-LIVE-0 spine rows, and confirm each one:
     - creates a situation the spec already governs and observes the contracted typed outcome;
     - adds no model run and stays within its leg's existing runs;
     - enters through a public or test-only seam.
   - **Rows decided at exit.** Confirm that the (c) and (d) rows are listed with reasons for the exit decision, and that no new funded cell is proposed.
6. **Links, citations and hygiene.**
   - Every relative link and REQ citation in the amended spec resolves.
   - A location-only check finds no hex prefix of 8 or more characters of any digest in the local-only sections of `docs/research/A1_artifacts/local-input-hashes.txt` in any file the amendment wrote. Those sections include the 40-character entries; the committed-inputs section does not count.
   - The worker's manifest re-hashes.
7. **Overall.** Is Amendment 1 acceptable as the spec's new identity for the build? Answer **accept YES or NO**, with qualifications.

A FAIL means any of these:
- a change outside an approved item;
- a meaning changed beyond the answer;
- an invented value or design;
- an id or tier invariant broken;
- a graph defect;
- a +0-run claim that is false;
- a digest-prefix leak.

Never soften a real failure.

## Return

Your final message is your report. Begin with the line `AMENDMENT-1-REVIEW` and put the tally on the next line. Then give, in order: numbered verdicts with evidence, the counts you re-derived, your conduct, and the overall answer, **accept YES or NO**.
