# S5r1 validation record

Recorded: 2026-10-27T01:32:35Z

## Required document checks

| Command or check | Result |
|---|---|
| `node docs/planning/tools/check-citations.mjs docs/design/S5r1_routing_repair.md` | PASS: 0 unique pinned-code citations; 0 failures. This narrow repair adds no repository pin; local documents and the versioned paper were read directly. No --allow needed. |
| `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/S5r1_routing_repair.md S5r1` | PASS: four exact register headers; sources 0; findings 2 new owned rows; observations 0; resource rows 2. The six inherited copies are intentionally outside normal proposals. |
| `node docs/planning/tools/coordinator/landcheck.mjs docs/design/S5r1_routing_repair.md S5r1` | PASS: 0 new rows name done units. |
| `node docs/design/S5r1_artifacts/check-routing.mjs --check-current` | PASS at 2026-10-27T01:32:35Z: 3082 assertions; exact six correction identities/statuses, all eight prior and complete submitted histories, original note/CSV mirror, all fifteen expected downstream route sets, actual-helper equivalence across every saved ledger unit/stage, unchanged primary and seven original artifacts, original three observations open. |
| `rg -il -f local-only-docs/confidentiality-terms.txt docs/design/S5r1_routing_repair.md docs/design/S5r1_artifacts` | PASS: no output; exit1 means no matches. No spike, installed dependencies or runtime output tree exists for this repair. |
| `bash docs/planning/tools/confidentiality-sweep.sh` | PASS: clean. |
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` | PASS: 0 hits; no credential values printed or examined by the worker. |
| Structural Python assertions | PASS: no duplicate headings/trailing whitespace; all four proposed CSV mirrors exactly equal note blocks; no inherited correction in normal proposals; zero emitted REQs. |

## Reproduction and interpretation

Routing measurement stdout is preserved in `routing-results.json`; human-readable before/after and every downstream ID are in `routing-results.md`. The checker writes nothing and inspects no secrets. Its default replays the frozen pre-return snapshot; --check-current additionally checks those eight rows still match live last rows before application. Unrelated coordinator register growth changed the total CSV-width assertion count only; it did not change inherited targets or route results. The final assertion count and input hashes correspond to the timestamp above.

This is local-measurement / fixture-verified evidence of document preservation and dispatch selection, not a security or statistical experiment. No paid call, install, model execution, Docker operation, shared-state mutation, commit, push or acceptance occurred. Source and skill reads with actual date-command heartbeats are in `docs/planning/work/S5r1/progress.md`. Inherited evidence strings are retained history, not claims of new upstream re-audits.

Original review stays **8 PASS / 0 PARTIAL / 1 FAIL**; group9 is the only repair target. Fresh independent review and coordinator original-then-correction overlay plus actual routing verification remain required for parent acceptance.
