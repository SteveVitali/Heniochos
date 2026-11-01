# I3 document validation

Recorded: 2026-11-01T20:53:38Z

These checks establish document shape, arithmetic, source-file preservation, register-history preservation and text hygiene only. They are **not** implemented profile/E2 fixtures, power verification, live model evidence or coordinator acceptance. No external repository citations/pins were introduced.

| Check | Started / finished UTC | Result | Output |
|---|---|---|---|
| document invariants | 2026-11-01T20:53:26Z / 2026-11-01T20:53:26Z | PASS | PASS 149 document assertions; scope: Document shape/arithmetic/preservation/routing only; no product fixture or runtime claim |
| citation resolution | 2026-11-01T20:53:26Z / 2026-11-01T20:53:26Z | PASS | check-citations: 0 unique citation(s), 0 failure(s) |
| proposed CSV | 2026-11-01T20:53:26Z / 2026-11-01T20:53:26Z | PASS | sources.csv: 13 rows; superseding 0 []; new 13; findings.csv: 9 rows; superseding 4 [FND-P2-010 FND-P5-002 FND-K4-016 FND-E5-008]; new 5; observation-obligations.csv: 1 rows; superseding 1 [OBS-K4-008]; new 0; resource-log.csv: 4 rows; superseding 4 [I3 I3 I3 I3]; new 0 |
| new downstream landings | 2026-11-01T20:53:26Z / 2026-11-01T20:53:26Z | PASS | landcheck: 0 row(s) name done units (references in parentheses can be fine; landings that assign work must not) |
| own-path term grep | 2026-11-01T20:53:26Z / 2026-11-01T20:53:27Z | PASS | No output (grep exit1 = no matches) |
| full confidentiality sweep | 2026-11-01T20:53:27Z / 2026-11-01T20:53:38Z | PASS | clean (50 terms; contents, paths, commit messages, refs) |
| secret sweep | 2026-11-01T20:53:38Z / 2026-11-01T20:53:38Z | PASS | secrets-sweep: 646 file(s), 4 env value(s) checked, 0 hit(s) |

Exact argument vectors and exit codes are in [validation-results.json](validation-results.json). The command runner is `docs/planning/work/I3/validate-document.py`; the read-only document checker is [check-design.py](check-design.py), with all 149 assertion descriptions and expected downstream routes in [design-check-results.json](design-check-results.json).

The first checker iteration falsely treated a parent heading and fenced-content heading as empty; its heading classification was corrected before the passing result. No product code or runtime behavior was changed or tested.

The 13 accepted source-file fingerprints in [accepted-source-read-manifest.json](accepted-source-read-manifest.json) match current files. Hashing a file is not a claim of reading every line: the manifest explicitly lists the independently reread anchors. Superseding finding rows preserve full prior claim/rationale/landing/evidence prefixes. The original observation question, earliest readout, required evidence and blocks remain identical and status remains open. New work routes only to unaccepted X1/X3/X4/O1.

Costs: zero external paid/model/runtime calls; native session inference unmeasured. The resource row covers 10.48 recovery minutes through the final validation/handoff checkpoint 2026-11-01T20:54:21Z, including the final checks above; interrupted predecessor duration is unmeasured and the interruption excluded. No installs, Docker/system changes, external messages, product code, commits or pushes.
