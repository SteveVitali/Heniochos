# ADR-097: The requirement-to-cell coverage join over Appendix A (SD-044)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T17
- **Requirement ids:** REQ-PLAT-401, REQ-PLAT-426 (shared decision SD-044); reads REQ-ARCH-1202
- **Spec:** Appendix A (its header: the columns and hook forms; its index table); §3.5 and `a1-c0-paths.txt`; §3.6 (the NONE groups); §2.3 and §4.4 (every part ships its kit at its tier); L7:795, :820 and AC-L7-A1; the contract's Notes on erratum E5 (Appendix A governs O1's copy)

## Context

REQ-PLAT-401 requires every C0 requirement to map to a fixture cell and to either a named live cell or an explicit statement that no live leg can observe it. REQ-PLAT-426 keeps every routed obligation's original required evidence, and its open status, until the actual readout exists. The authoritative id set is Appendix A, which has nine columns and gives each C0 row a hook naming its leg, kind and gate, or its NONE group. O1's `requirement-map-proposals.md` predates O3, O4r1, O5 and Amendment 1, and lacks REQ-ARCH-1500 to -1504. Appendix A has no column for a fixture cell.

## Decision

- **The index.** `parseRequirementIndex(markdown)` reads the one table whose header row is Appendix A's nine columns, in order (`INDEX_COLUMNS`), and stops at the first line that is not a row. A missing table and a short row are issues. The join never reads O1's copy, and a test shows the copy lacks O3's C0 rows.
- **The fixture cell** of a C0 row is its owning part's conformance kit in the row's round (`{ kit: <Part>, round: <Round> }`). Appendix A names no other fixture path. Every part ships its kit at its tier (§2.3), and Appendix A's own hooks for later tiers name "the part's conformance kit in its round". A C0 row with no part or no round has no fixture cell, and that is a gap. For a label with no C0 package (`identity`, `docs`, `spec-process`, `platform`), the cell is named by the label. Which package's kit runs it is the owning ticket's concern.
- **The live cell** is parsed from the hook. It has a leg (`LV-nn`), a kind (`COMPOSED`, `HOST` or `CI`, the first kind word before the first `·`) and its gates (`G-LIVE-n` or `GATE-LIVE-n`). It also has its named cells (`INJ-`, `HOST-`, `CELL-`, `CI-`, `G0-` with a two-digit number and a letter) and its binding:
  - `composed`: the cell is itself a composed run;
  - `source-commit`: the hook says "bound by source commit" (the 15 LV-12 rows, §3.5);
  - `composed-build`: any other HOST or CI cell, bound to a composed run's build and stores (SR-03).
- **The no-live statement** is `NONE (<group>): <statement>`, where the group is one of §3.6's four. An unknown group or an empty statement is a gap.
- **Gaps.** The join reports a gap and never fills it in:
  - `fixture_cell_missing`;
  - `live_cell_missing`, when the hook names no leg and kind, or no gate;
  - `no_live_statement_missing`;
  - `live_layer_without_composed_cell`: a row whose layer is `live-executed` and whose cell is not composed (REQ-ARCH-1202: only composed cells count as live-executed);
  - `duplicate_id`, over all tiers.

  The report has no completeness flag.
- **Counts.** The join counts ids, C0 rows, kinds, NONE groups, legs and bindings. LV-11's `plat-401.coverage-join` runs the built join over the spec and holds these counts to `a1-c0-paths.txt`'s statements, which are read from the file and never restated: total ids, C0, kinds, LV-12 rows, HOST+CI, HOST+CI bound to a composed run's build and stores, and the NONE groups. Each gap is reported at its row's line, and each mismatch at the statement's line.
- **Obligations.** An `ObligationRecord` is frozen at routing with its `RequiredEvidence`: leg, kind, gate and layer. `attachReadout` only appends. `obligationStatus` stays `open` until a readout with the same leg, kind and gate, at the required layer or above and not `not-run`, is attached. It is then `read` with that readout, whose outcome may be `failed`. A readout is never reported as a pass of its own accord.

## Consequences

- Over the ratified spec, the join reports 2,333 ids and 953 C0 rows (631 COMPOSED, 90 HOST, 169 CI, 63 NONE) with no gap. These equal `a1-c0-paths.txt`, and the LV-11 check re-proves them at each gate.
- Gate tickets can route obligations from the join's live cells and attach their readouts without restating the requirement.
- The hook grammar is now executable. A later amendment that writes a hook in a new form fails the join until the parser learns it, which is the intended alarm.

## Alternatives considered

- **Joining through the manifest's requirement-to-ticket index.** That index records decomposition ownership, not cells, and the ticket contract asks for Appendix A.
- **Reading `requirement-map-proposals.md`.** It is stale, and erratum E5 makes Appendix A govern.
- **Counting LV-12 rows by leg alone for the binding.** The hook text is the spec's statement, and the leg count is checked separately.

## Revisit trigger

An amendment adds a hook form, a NONE group or a fixture column to Appendix A. Another trigger is a later round's acceptance requiring the declared exact-target evidence of REQ-PLAT-401's second clause.
