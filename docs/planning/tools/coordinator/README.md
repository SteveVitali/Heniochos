# Coordinator helper scripts

Read-only helpers the coordinator uses at dispatch and acceptance (only `merge.mjs --apply` writes, and only by appending a note's proposed rows verbatim). Node 20+, no dependencies; run from anywhere (paths resolve from this directory).

| Script | Use |
|---|---|
| `node rows.mjs <UNIT>` | Open or deferred findings (last row per id) whose landing names the unit; open obligations it owns or that land on it. Paste into the worker prompt. |
| `node order.mjs <UNIT…>` | Transitive dependents, routed findings and owned obligations, sorted for dispatch order (run it on `plan.mjs ready`). |
| `node csvcheck.mjs <note> <UNIT>` | Validates a returned note's CSV blocks: header matches the register, column counts, no embedded newlines, obligation status `open`/`satisfied`, new ids owned by the unit; lists superseding ids. Exit 1 on a defect. |
| `node landcheck.mjs <note> <UNIT>` | New rows whose landing or owner names a done unit (route those to downstream owners such as X1, X3, L7, O1). |
| `node merge.mjs <note> [--apply]` | Appends the note's CSV rows to the registers; dry run without `--apply`. Append coordinator rows (errata, routing, combined rows) after it. |
| `node regcheck.mjs` | Every register parses with a constant column count and a trailing newline. Exit 1 on a defect. |

Promoted from the Devin Desktop session's scratch copies by operator decision on 2026-10-26 (hand-off record `docs/planning/reviews/2026-10-26_codex_handoff.md` §9).
