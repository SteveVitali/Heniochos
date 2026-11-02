# U6 validation and evidence limits

Recorded: 2026-11-02T00:26:23Z

- `python3 docs/planning/work/U6/check-census.py`: PASS at 2026-11-02T00:26:23Z;128 unique surface rows,39 mapped parts; baseline37 A3,37 K7,51 package/family and33 standalone adoption entries all covered; required fields, safe unique routes, scenario/check IDs and headings valid;26 unique emitted requirements inside REQ-DX-600–699.
- `node docs/planning/tools/check-citations.mjs docs/design/U6_docs_onboarding.md`: exit0;0 unique code-audit citations,0 failures. No new repository pin exists, so no `--allow` is needed. This check does not verify web pages or accepted-note semantic derivations; primary web reads and local scopes are recorded separately.
- `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/U6_docs_onboarding.md U6`: exit0; sources5/findings4/obligations4/resource3; all new unit-owned IDs; no superseding incoming rows.
- `node docs/planning/tools/coordinator/landcheck.mjs docs/design/U6_docs_onboarding.md U6`:0 rows name a done unit in new landings/owners.
- Targeted `rg -l -i -f local-only-docs/confidentiality-terms.txt` over U6 note/artifacts/WIP, excluding node_modules/out/.venv: no output, exit1 means no matches.
- `bash docs/planning/tools/confidentiality-sweep.sh`: exit0; clean (50 terms; contents, paths, commit messages, refs).
- `node --env-file=.env docs/planning/tools/secrets-sweep.mjs`: exit0;688 files and4 configured secret values checked;0 hits. No values printed.
- Final incoming-register refresh at2026-11-02T00:25:40Z: zero open/defer findings and zero open obligations naming U6; `routing-at-freeze.json` retained.

## Scope of these checks

These are mechanical checks of research/design artifacts, not fixture verification of Heniochos, a runnable example, a release, a helper, an agent host, a protocol peer, onboarding usability or accessibility. All proposed product observations remain open. Route encoding is `u6-route@1`; human labels retain their meaning while generated addresses use ASCII slugs plus identity hashes, and collisions refuse generation.

No install, Docker, live hosted call, paid model call, product/site implementation, commit, push or publication was performed. Worker inference and active elapsed time are not measured. The unexplained interrupted wall interval is not reported as active effort. All writes were confined to the primary note, sibling artifacts and U6 WIP.

## Reproduction

The design-data emitter and checker are in the permitted WIP path: `docs/planning/work/U6/build-census.py` and `check-census.py`. They use only the Python standard library, read baseline CSVs and write U6 artifacts. They are not a product generator, fixture runner or future package implementation. The CSV is durable evidence and does not depend on retaining a spike.
