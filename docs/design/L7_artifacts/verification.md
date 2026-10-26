# L7 local verification sheet

Measured at `2026-10-26T21:04:44Z` using `date -u +%FT%TZ` immediately before the local validation run.

Command (repository root):

```sh
python3 docs/design/L7_artifacts/check-routing.py
```

Result:

```text
PASS: 116 unique findings; exact current claims; complete route fields and note index
PASS: 65 unique obligations; exact current required evidence; all open; complete route fields and note index
PASS: inherited CSV proposals preserve current shared contributions, owners and readout gates
PASS: 21 C0 packages each have fixture and named live path
PASS: 30 unique REQs in allocated 400-499 range; no duplicate headings
PASS: 54 trials / 648 calls / 5,308,416 input / 663,552 output maximum; USD20 arithmetic
Scope: local documentation checks only; no product fixture/live test ran
docs/design/L7_artifacts/routing-findings.csv eb8e31d1b7916fa2a033b4a87c17b8ffe35be4db1915b693b410831d1931c358
docs/design/L7_artifacts/routing-obligations.csv c2ebd9a1b3bcd3df1f61242aadc67854e78305db1895424cadb46662f1451839
```

Scope: exact-field comparisons against the latest shared register rows at this timestamp; preservation of accepted shared-row contributions; unique routing/index counts; all 21 C0 package fixture/live paths; emitted REQ range; duplicate headings; proposed budget arithmetic. This is a local documentation measurement, not a product test, model call, OS enforcement probe, elapsed wait, or live benchmark. The script is read-only and reproducible while the corresponding register rows are unchanged. A later shared-row revision needs explicit reconciliation, not a weakened equality check.

No paid API/hosted calls were made. Session inference cost is not measured. No package install, Docker operation, account, publication or workflow file was created.

## Final hygiene checks

Recorded at `2026-10-26T21:05:46Z` after final routing/accepted-S7 reconciliation:

| Check | Exit | Observed result |
|---|---:|---|
| `node docs/planning/tools/check-citations.mjs docs/design/L7_test_strategy_ci.md` | 0 | 0 unique recognized upstream citations; 0 failures. Local accepted notes and read windows are recorded separately; this does not validate new upstream pins. |
| `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/L7_test_strategy_ci.md L7` | 0 | 2 source rows; 122 finding rows (116 superseding + 6 new); 65 superseding observation rows; 2 resource rows. |
| `node docs/planning/tools/coordinator/landcheck.mjs docs/design/L7_test_strategy_ci.md L7` | 0 | 0 rows assign work to done units. |
| `node docs/planning/tools/plan.mjs check` | 0 | 81 units; 81 ledger rows; 53 Q rows; 115 OL IDs; USD91 spike allocation; 0 violations, 0 warnings. |
| `bash docs/planning/tools/confidentiality-sweep.sh` | 0 | Clean across 50 terms, contents, paths, commit messages and refs. |
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` | 0 | 452 files, 4 environment values checked, 0 hits; no values printed. |
| Owned note/artifact term grep | 1 | No output; standard grep exit 1 means no matches. |

The read-only local routing checker also passed after the shared-row merge. Final scope remains design and documentation checks only; no observation obligation is satisfied by this run. No shared state was written by this worker.
