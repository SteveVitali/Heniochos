# DOC.0 — The open-source front door: a provisional README, the community files and a contributor's first steps

- **Spec:** `docs/tickets/095n_DOC.0__open-source-front-door.md` (SHA256 `dbf81490ca7d72f0fe536f9e19890528b4fa7e21c22af4d3c06cafd744344d2c`).
- **Branch:** `stevenvitali/heniochos-spec1-doc-0`, base `stevenvitali/heniochos-spec1-t94n-4b` at `d689ffb0` (DOC.0's insert, on T94n.4b's close 848e39a5). PR stacked (opened by the coordinator at landing).
- **Commits:**
  - `5a4cce3e`: the change;
  - then the close (`docs(build): close DOC.0`), with ADR-350, the ADR index, D-DOC.0-1 and the build records.
- **ADR:** ADR-350.
- **Requirement ids:** none stamped (form A: no id is indexed to this operator-requested insert). Honoured as constraints, none claimed: REQ-ARCH-109 as A2-02 revises it, REQ-POS-521, REQ-POS-120, REQ-POS-1400, REQ-ARCH-1203, REQ-ARCH-1210, REQ-KRN-227, REQ-DX-611, REQ-DX-623, REQ-PLAT-600 to REQ-PLAT-603, REQ-PLAT-624 and REQ-SCOPE-102.

## Summary

The repository is public (addendum 28, item 40), and at the base a visitor met `docs/README.md`, the internal map, because there was no root README. This change lands each piece of DOC.3's and DOC.4's work that depends on no later ticket:
- a provisional root `README.md`: what Heniochos is and who it is for, an early Status block held true by a test, the design aims in the spec's terms, what it is for (each item "core" or "later", with its spec section), the packages by layer, a repository map, where to start, community, licence and name;
- `CODE_OF_CONDUCT.md` (the Contributor Covenant 2.1 by reference, its contact and roles "not yet named"), `SUPPORT.md`, and CONTRIBUTING's "Development" and "Reporting issues";
- `SECURITY.md`'s Status and Reporting sections naming GitHub's private vulnerability reporting in words (item 41), and :36's words (ruling 3);
- four issue forms, a `config.yml` with one security link, and a pull request template;
- a start page, `docs/guide/README.md`;
- two of DOC.3's fixes (CONTRIBUTING.md:33, `style.md:17`);
- `tooling/test/front-door.test.mjs`, the published-text entries, `governance.test.mjs`' moved pins and `turbo.json`'s inputs.

Nothing is published, no package or lockfile moves, and no GitHub setting is touched.

## The operator's answers carried
- 2026-11-18: "Contributor Covenant 2.1 (Recommended)"; answer F, how Heniochos was built: "Not mentioned".
- 2026-11-20: "Allow in public prose (Recommended)"; "Adopt by reference (Recommended)"; "Stay on 2.1 (Recommended)"; "Fold into HUMAN-H9 (Recommended)"; "No links into docs/build"; "Show \"pending\" (Recommended)".
- 2026-12-07: item 41, "Enable GitHub reporting (Recommended)"; item 42, "Leave it unnamed (Recommended)".

## Deferrals
- **Opened:** D-DOC.0-1 (kind V; owner the operator, the coordinator's check counting as evidence): the README's rendering and spec-anchor links on the public branch view; the forms, `config.yml` and the template taking effect from the default branch when this PR reaches `main`, with no syntax error and the chooser's security link opening the private report form; private vulnerability reporting still enabled. Proxy now: the links and forms cases.
- **Cited, none opened, none edited:** D-T16-4 (HUMAN-H16, DCO enforcement), D-T16-5 (HUMAN-H9: the named contact, staffing, targets' start, conduct roles; the route is set up, not exercised; stays OPEN) and D-T16-6 (HUMAN-H8, the name).
- **Closed:** none.

## The drafted `docs/README.md` row (for the coordinator to apply)
```
| `guide/README.md` | living | The reader's start page: what a newcomer reads first, kept apart from the project's record (DOC.0; DOC.3's index replaces it) |
```
Optional pointer line at its top: `> New here? Start with the root [README](../README.md) or the [start page](guide/README.md).`

## Acceptance criteria
| AC | layer | state | evidence |
|---|---|---|---|
| AC1 the README | engineered | met | sections in ADR-350's order; first sentence 17 words, first paragraph 44; the claims table (run ledger) |
| AC2 the status stays true | fixture-verified | met | the status-hold case over the real tree; `private: false`, `1.0.0` and `linux-x64` fixtures each fail with their finding |
| AC3 links | fixture-verified | met | the links case; six mutations, each exactly its finding; external links listed unfetched |
| AC4 commands | fixture-verified | met | the commands case; `pnpm docs:check` and `node tooling/missing.mjs` fail; "Development"'s commands in the gate (the installer not run: network) |
| AC5 the words | fixture-verified | met | words (seven mutations) and glossary (four) cases; `pnpm lint:glossary`; `licence.test.mjs` AC4; `plat-600.project-licence` |
| AC6 community files, route, templates | fixture-verified | met | the code-of-conduct and forms cases (nine mutations); `governance.test.mjs` with moved pins and its no-URL rule |
| AC7 HUMAN rows honoured | engineered | met | no contact, person, staffing, response time, trademark status or DCO enforcement; the protected files byte-unchanged; the H9 notes appended |
| AC8 confidentiality and reference names | engineered | met | both sweeps clean; the reference-name grep zero on every file (pattern file SHA256 `402b1962…0536`) |
| AC9 records | engineered | met | ADR-350; the claims table; D-DOC.0-1; D-T16-4/5/6 cited |
| AC10 the gate | fixture-verified | met | below |
| universal | engineered | met | the run ledger, this body, BUILD_INDEX, LEDGER |

## Verification
On the final tree, 2026-12-07T19:39:32Z to 20:02:03Z, one run each, no rerun, no disk wait, no interruption (the run ledger's § Gate has timings and host state):
- `TURBO_FORCE=true pnpm typecheck`: 48 of 48.
- `TURBO_FORCE=true pnpm test:matrix`: v24.22.2 49 of 49 (5m39.0s) and v26.13.0 49 of 49 (4m55.1s); tooling 686 on each line (652 at the base plus `front-door`'s 34); krn-221 103.3 s and 88.6 s; no ADR-267 or ADR-271 trigger.
- `pnpm lv11` (term list, floor 50): 59 of 66, 6 not-run, the one red the expected `scope-104.overlap-scan` (`corpus-not-supplied`); `plat-600.project-licence` and `arch-109.glossary-lint` pass.
- `pnpm format:check`: exit 0. `TURBO_FORCE=true pnpm lint`: 49 of 49.
- `pnpm api`: no drift. `pnpm semver`: pass, 0 changes; no package or `pnpm-lock.yaml` change.
- `pnpm lint:glossary`: clean over 8,998 lines in 586 items.
- Both staged sweeps clean before each commit; the reference-name check (`grep -i -c -f`, pattern file SHA256 `402b1962…0536`) zero on every added or changed file, the run ledger and this body; `check-build-memory.sh` clean in tree, `--staged` and `--planning` modes.
- `ci: none-declared (locally-green)`.

## Size
| deliverable | lines | priced earlier |
|---|---|---|
| 1 README | 125 | 152 |
| 2 to 4: code of conduct, SUPPORT, CONTRIBUTING's sections, the H9 conduct note | 76 | 101 |
| 5 and 6: SECURITY.md, the H9 route note, four forms, `config.yml`, PR template | 183 | 208 |
| 7 start page | 31 | 46 |
| 8 the two fixes | 4 | 2 |
| 9 `front-door.test.mjs` 594, `governance.test.mjs` 19, `project-licence.mjs` 17, `turbo.json` 7 | 637 | 251 |
| 10 ADR-350 | 64 | 100 |
| **total** | **1,120** | **860** |

1,120 changed lines against the 1,000 budget (1.12 times), inside its 1.75 read (about 1,750); the ADR is counted, the build records and the generated ADR index are not. The test runs 2.5 times its price, because Prettier sets each mutation table's row over several lines at a width of 100.

## Lint and format exceptions

None. No ESLint directive, `prettier-ignore` or `@ts-expect-error` is added, and no ESLint or Prettier configuration changes. Markdown and YAML stay unformatted (`.prettierignore` untouched).

## Known limits, for the reviewer
- **GitHub's behaviour is the V row.** The forms and the chooser take effect only from the default branch, and the README's rendering of the spec's anchors is checked on GitHub, not here.
- **The interim cases are DOC.3's to replace,** with its `docs:check` and grown lint; the status hold is DOC.4's to retire or keep.
- **The package READMEs are untouched** (ADR-350): DOC.3's generated header carries their facts.
- **No live result is claimed.** The README says live results come with each release's conformance reports.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
