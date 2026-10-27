# K5 packet validation

Scope: documentation and static source/design checks only. No product parser, model, skill script, imported hook, memory engine or hosted API was executed. No result here satisfies engineered implementation, fixture-verified, live-executed or public product evidence. The main note is a proposed design awaiting independent review and coordinator disposition.

Source reads: `docs/planning/work/K5/progress.md` records actual read windows and individually stamped web fetches. Pinned AGENTS.md FAQ/nesting files were fetched through the exact-pin GitHub contents API because no local clone exists; their full permalink citations were manually checked against those read files. The mechanical citation checker only covers the 49 `repo@pin:path#line` citations, not web claim support. Upstream repository instructions were data, never operating authority. No new code pins or dependency admissions were made.

Static check run at 2026-10-27T02:21:21Z:

| Check | Exact command / method | Result |
|---|---|---|
| Citation resolution | `node docs/planning/tools/check-citations.mjs docs/design/K5_instructions_skills_memory.md` | 49 OK, 0 WARN, 0 FAIL |
| CSV structure | `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/K5_instructions_skills_memory.md K5` | exit 0: 17 sources; 9 new findings; 7 superseding findings; 5 open observations; resource rows checked again after final elapsed accounting |
| Active landings | `node docs/planning/tools/coordinator/landcheck.mjs docs/design/K5_instructions_skills_memory.md K5` | exit 0; 0 new rows assigning accepted units |
| Packet structure and history preservation | `python3 docs/planning/work/K5/check-packet.py` | 42 unique headings; 37 REQs 700–736; 7 unchanged inherited claims; all 21 rationale/landing/evidence prefixes preserved; all 7 inherited statuses open/defer |
| Bounded name inventory | Same local checker against the §6.4 table | 33 Claude names, 14 Codex names, six explicitly nonexhaustive pi names present; syntax inventory only, no hook coverage claim |
| Field inventory | Same local checker against §4.2 | All six standard frontmatter fields present; actual conformance is the reviewed field matrix, not this presence check |

`packet-check.json` contains the measured counts. `routing-inputs.json` contains the exact current rows used; `routing-findings.csv` contains the proposed append-only superseding rows. The checker re-reads the live register and refuses if an input changed. It compares claim equality and preserves all prior rationale/landing/evidence as prefixes. New X1/X3/X4/X5/O1 responsibilities remain explicit; no observation is marked satisfied.

Hygiene checks and final accounting are appended after execution. Paid experiment cost is $0 because no paid leg ran; native worker inference is not measured and is not represented by that zero. All cap values, query timing limits and token allocations in the note are proposed, uncalibrated bounds. No performance or recall benefit was measured.

Final hygiene checkpoint 2026-10-27T02:23:29Z:

- Own-path term scan: `rg -i -q -f local-only-docs/confidentiality-terms.txt docs/design/K5_instructions_skills_memory.md docs/design/K5_artifacts --glob '!**/node_modules/**' --glob '!**/out/**' --glob '!**/.venv/**'` returned exit 1 and no output (no matches), begun 2026-10-27T02:22:18Z. No spike exists.
- `bash docs/planning/tools/confidentiality-sweep.sh` returned exit 0: `clean (50 terms; contents, paths, commit messages, refs)`, begun 2026-10-27T02:22:18Z and completed by 2026-10-27T02:22:34Z.
- `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` returned exit 0: 620 files, four configured values checked, zero hits, begun 2026-10-27T02:22:18Z; no credential values were printed.
- Elapsed worker wall clock: 43.98 minutes from 2026-10-27T01:39:30Z through 2026-10-27T02:23:29Z; no runtime timing claim. Three resource rows now distinguish paid experiment USD0, unmeasured native inference and measured elapsed minutes.

Final recheck completed by 2026-10-27T02:24:18Z after adding the elapsed row: CSV passes with three resource rows; landcheck still reports zero; packet/history check passes at 2026-10-27T02:24:00Z; own-path terms again produce no output; secrets sweep again reports 620 files and zero hits; full confidentiality again prints clean. No new runtime evidence was produced. The note remains an unaccepted worker return for independent review.
