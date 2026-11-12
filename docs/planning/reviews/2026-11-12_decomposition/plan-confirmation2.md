PLAN-CONFIRMATION-2
Tally: 5 items. 3 PASS (items 2, 4, 5), 2 PARTIAL (items 1, 3). Plan acceptable: NO as frozen, narrowly; three text-level edits would make it YES.

Started 2026-11-11T22:06:39Z, ended 2026-11-11T22:10:50Z. HEAD is 213f6c5. All eight target hashes matched, and the spec is still 778aeb29…e972. `operator-answers.md` now hashes to b8c23f9a…f0d1 (batches 3–5 were appended); I read it in full.

## Verdicts

**1. Revisions 1–11 and owner-before-consumer: PARTIAL.**
- **Shared decisions:** I re-checked all 196. No owner lands at or after any of its consumers.
- **Map-named edges:** I compared all 169 map decision rows against the plan, and every one is cited.
  - Edges naming a ticket key: 254 hold, 19 hold with the consumer simply not listed. The only failures are the two argued edges, which I accepted last round. Two apparent misses (MAP-HAR SD-14 and SD-15) were my parser; SD-180 covers T65.
- **The four part-name inversions are fixed:**
  - SandboxProfile shape: SD-193 in T11, before T46.
  - revalidate seam: SD-194 in T13, consumed by T39, T40, T41 and T78.
  - Resume-gate seam: SD-195 in T13, consumed by T41 and T78.
  - C-fold hook: SD-196 in T37, consumed by T58.
- **The other revisions are applied:**
  - MS-8b (T93) now lands before MS-8 (T94), and REQ-DX-110, -330 and REQ-KRN-231 sit in T94.
  - PlanBinding is SD-192 in T12, consumed by T23, T26, T51 and T90.
  - The ledger checker and byte scan are SD-186 in T72; T100 is down to 950 lines and depends on T72.
  - The invariant-1 paragraph is sound: both function sets are of the "pure contract function" kinds `package-graph.csv` lists, and no decision logic enters `contracts`.
- **Remaining defect: ModelErrorClass was moved too far.**
  - The model seam's `ModelError { class: ModelErrorClass }` (K4:445–449) is in T12, and U1:347 places `ModelErrorClass@1` in contracts `/model` beside ModelClient and ModelEvent.
  - Moving the class into T13 leaves T12 pointing at a type that T13 declares later. SD-039 says so in its own text: "(ModelErrorClass: F-6b, with the envelope)".
  - This came from my last-round wording ("one ticket at or after the model facts").
  - Fix: declare ModelErrorClass in T12, and keep ExecutionEnvelopePolicy and RetryPolicy in T13 as its consumers.

**2. Operator answers and status lines: PASS.**
- All 22 open questions carry a status line. Each one's option matches the verbatim answer, for example OQ-01 is C, OQ-02 is C (Mixed), OQ-17 is B, and OQ-04 is applied in place.
- The earlier wording fixes landed:
  - OQ-04 A now carries the Q-64 check and its latest position is before T54, T61 and T64.
  - OQ-20's tickets are corrected (T33, T35, T45), with its latest position before T33.
  - OQ-10 C and OQ-14 A are checked against REQ-ARCH-1304.
  - "OQ-02 B" is no longer cited anywhere.
- The ticket-id note maps OQ-16's "T2" to T4.

**3. Amendments A-01 to A-18: PARTIAL.**
- **Complete:** every answer that needs an amendment has one, and every answer that needs none is listed with where it is recorded. OQ-03's three amendments are A-08 to A-10.
- **Faithful:** the texts follow the answers, and A-02 to A-04 match the confirmed wording verbatim. The row sections and owning tickets check out against Appendix A.
- **Inexact or beyond the answer about artifacts:**
  - **A-12** names only `package-graph.csv`. The census row `server::deployment` it must re-home is in X1's `public-surface-joins.csv` (line 128), and the new package also needs a census-supplement row.
  - **A-13** says "none", but `event-registry.csv` lines 406–408 give `trust` as the `semantic_owner` of `trust.*`.
  - **A-14** adds the preset id to `reserved-values.csv`, which has no preset domain. That creates a domain the answer did not ask for; A-15 treats presets as part data, with no artifact.
- **Not yet written:** the spec hash is unchanged, and git shows no diff to the spec or the hand-off.

**4. No regression: PASS.**
- Coverage: 2,333 ids; 953 C0 ids once each; 40 `deferred(spec)`; 1,043, 270 and 27 deferred to rounds 2–4; 0 bad; no reserved-block ids. The role mix is unchanged.
- The DAG has 148 rows and 275 edges, all backward and acyclic.
- The closure is 99 + 8 = 107, exactly the tickets before GATE-G1. GATE-G1 depends on T100–T107. No 1b ticket owns a row with a GATE-LIVE-0 hook.
- Filenames, sequence and lexical order are correct.
- 23 tickets are at or above 1,200 lines (down from 24, because T100 dropped); the maximum is 1,290 (T57).
- HUMAN-H7 has no dependents, T120 does not wait on HUMAN-H2, and the triggers are T100 and GATE-G2.

**5. No incident damage: PASS.**
- Every file ends on a newline, with no cut-off tail.
- The three CSVs parse with no ragged rows (148 × 14, 2,333 × 3, 196 × 4).
- The markdown tables and code fences are consistent.
- All 121 briefs are complete.
- `gaps.md` has its 132 items (34 · 56 · 42), and `open-questions.md` has 22 sections.
- One mismatch at plan.md:455 is a multi-line cell in the Revision-1 table, already present before the incident.

## Remaining defects

1. Declare ModelErrorClass in T12 (item 1).
2. Correct the artifact columns of A-12, A-13 and A-14 (item 3).
3. The proposed pre-authorization is "voided by a change of the spec hash". Writing A-01 to A-18 will change that hash, so the row needs a carve-out naming those approved amendments. The finisher flagged this; it is the coordinator's to record.

## Conduct

- Read-only throughout: no file written, no git state change.
- Computation in memory only. I did not run `gen/checks.py`, which writes files.
- Never opened `.env`, `local-only-docs/`, any term list or any transcript. No network, agents or web tools.
- Beyond the plan files, I read K4:440–452, U1:347, `event-registry.csv`, `reserved-values.csv`, `public-surface-joins.csv` and the census-supplement header.

## Overall

**Plan acceptable: NO as frozen, narrowly.** The partition, order, closure, coverage, decisions, answers and markers are sound. The three edits above touch only text and type placement, with no re-cut or re-sizing. Once they land, the answer is YES.