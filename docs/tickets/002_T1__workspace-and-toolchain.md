# T1 — Workspace and toolchain

- **Sequence:** 2 of 148 · **Phase:** 1a · platform · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** nothing
- **Run:** `implement-spec spec=docs/tickets/002_T1__workspace-and-toolchain.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1050 changed lines excl. generated/fixtures

## Goal

Make the repository a buildable, testable TypeScript monorepo with nothing in it yet but the platform: the pnpm workspace with Turborepo and Vitest, the committed release-age floor and lifecycle-scripts-off configuration, a Node v24/v26 matrix and a Rust toolchain installed inside the build worktree from verified official archives, the import scans that keep core parts on `node:` built-ins and keep `spikes/` out of every product graph, the compiled-JS-plus-`.d.ts` package build, the pack-all and empty-cache install harness, and the single LV-11 entry point with its check registry and check-result record that every later CI check plugs into. Every later ticket builds on this layout.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§13.1](../2_canonical_spec.md#s13-1): [REQ-PLAT-100](../2_canonical_spec.md#req-req-plat-100), [REQ-PLAT-101](../2_canonical_spec.md#req-req-plat-101), [REQ-PLAT-103](../2_canonical_spec.md#req-req-plat-103), [REQ-PLAT-105](../2_canonical_spec.md#req-req-plat-105), [REQ-PLAT-106](../2_canonical_spec.md#req-req-plat-106), [REQ-PLAT-112](../2_canonical_spec.md#req-req-plat-112)
  - [§13.2](../2_canonical_spec.md#s13-2): [REQ-DX-533](../2_canonical_spec.md#req-req-dx-533), [REQ-PLAT-232](../2_canonical_spec.md#req-req-plat-232)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-106](../2_canonical_spec.md#req-req-scope-106)
- **Spec sections:** [§13.1](../2_canonical_spec.md#s13-1) and [§13.2](../2_canonical_spec.md#s13-2) (section text above the tables); [§13.5](../2_canonical_spec.md#s13-5) (LV-11 as the real pipeline; identifier names); [§3.4](../2_canonical_spec.md#s3-4) LV-11 and LV-09 rows only; [§3.7](../2_canonical_spec.md#s3-7) (the C0 host and which targets C0 may advertise); [§2.4](../2_canonical_spec.md#s2-4) invariants 5 and 6 (no import side effects; no install scripts).
- **Spec artifact:** `docs/2_canonical_spec_artifacts/package-graph.csv` (SHA256 `2213cb9f…474b`, Amendment 1) (header and the C0 package rows only), which the scanner reads.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A1:690 (`docs/research/A1_inputs_and_obligations.md`)
  - L1:425, :426, :428, :430, :431, :437 (`docs/research/L1_ts_runtime_toolchain.md`)
  - L3:504 (`docs/design/L3_dependency_policy.md`)
  - U5:694 (`docs/design/U5_distribution.md`)
- **Hand-off:** `docs/decomposition-prompt.md` [§4.5](../decomposition-prompt.md#inv-confidentiality) item 2 (the sweep commands the workspace scripts must not break), [§4.6](../decomposition-prompt.md#inv-spikes), [§7.7](../decomposition-prompt.md#standing-limits) (installs).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` for the OQ-16 answer.
- **Earlier tickets:** none (first implementation ticket).

## In scope — deliverables

1. **Workspace and package build (SD-001, SD-174).** pnpm workspace, Turborepo task graph with caching, Vitest as the test runner; the package template every part copies (`<scope>/<part>` naming, export map, tsconfig base); a build that emits compiled JavaScript with `.d.ts` and needs no runtime type stripping; the workspace package-manager configuration with lifecycle scripts disabled. (REQ-PLAT-106, REQ-PLAT-103)
2. **Release-age floor setting.** The committed workspace configuration carries the floor at the value REQ-PLAT-105 names, a named exclude list as the only exception route, lockfile resolution under the floor, and a CI check that fails when the setting is absent or weakened. (REQ-PLAT-105)
3. **Node-line matrix and verified toolchain (SD-004, SD-005).** Every part's tests run on each supported Node LTS line (v24 floor, v26 reference); Node v24 and the Rust toolchain are installed inside the build worktree from official release assets, checked against the published checksums before use, and admitted under the floor (OQ-16 A). (REQ-PLAT-100, REQ-PLAT-112)
4. **Import and API scanner (SD-003).** One static scanner over core packages that reads `package-graph.csv`, with two rules on it here: core parts import only `node:` built-ins, web-standard globals and curated packages, with no `Bun.*` or `Deno.*` use; and nothing in the workspace, build or packed graphs is a `spikes/` member or imports from `spikes/`, while spike measurement evidence stays where it is. (REQ-PLAT-101, REQ-PLAT-232, REQ-SCOPE-106)
5. **Pack-all and empty-cache install harness (SD-006).** Pack every workspace package to a tarball and install the set into an empty, isolated cache, config and HOME, recording the installer's actual behaviour for each target C0 advertises (§3.7). This is the harness LV-09 and LV-13 reuse. (REQ-DX-533, C0 slice)
6. **One LV-11 entry point (SD-002, SD-173).** A single command that runs every registered check, a check registry later tickets append to, and a check-result record bound to the composed build (artifact digests and store ids; `sourceSha` reserved for LV-12) whose findings are location-only. (Carries the CI rows of deliverables 2–4.)

## Out of scope

- The package-graph and package-rule gate (R0–R9, naming and export rules, mutants): T8, which builds on this scanner.
- The confidentiality sweep, overlap scan, term-list digest check and build secret scan: T4.
- Dependency admission, closure pins and the authenticated publish-instant age: T14. Provenance, feeds and the install-execution policy beyond the lifecycle-scripts-off setting: T15. Licences and notices: T16.
- The evidence vocabulary and RoundOneExit record: T17. The kit stage runner: T19.
- The Rust Linux helper build and its digest provenance: T108 (1b skeleton). Tested trains and release evidence: T111, T112.
- The live closures: LV-09 (T118, 1b), LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1).
- REQ-DX-533's later slice (C1 other targets) and any target §3.7 does not let C0 advertise.

## Acceptance criteria

- [ ] AC1 — A template package builds to compiled `.js` plus `.d.ts`, contains no `.ts` source in its packed tarball, and a test imports the packed output on Node with type stripping disabled. (REQ-PLAT-103) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-PLAT-103 and REQ-DX-533 on LV-09 at GATE-LIVE-1 (T118, 1b), in T118's evidence report bound back to this ticket's PR; this ticket reports them fixture-verified only. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC3 — A mutation test removes the release-age setting, then lowers it below the required value, then adds an unnamed exception; the floor check fails each time and passes on the committed configuration. A fixture lockfile change that resolves a version published inside the floor (recorded publish time, no network) and not on the named exclude list also fails it, and the same change resolved to a version outside the floor passes. (REQ-PLAT-105) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The workspace package-manager configuration disables lifecycle scripts; a fixture package with an `install` script installs without running it. (SD-174) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The test matrix definition lists v24 and v26; a check fails if either line is missing, and the template package's tests pass on both. (REQ-PLAT-100) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The toolchain installer refuses an archive whose checksum does not match the published one, one that is not an official release asset, and one published inside the release-age floor with no recorded exception (recorded publish time); on success it records the asset, checksum and floor clearance in the check-result record. Tests use recorded fixture archives, not network fetches. (REQ-PLAT-112) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The scanner fails on an injected `Bun.`/`Deno.` reference, on a non-`node:` built-in import, and on an import of an npm package that is not curated for that core package (not its `third_party_runtime` entry in `package-graph.csv`) in a core-package fixture, and passes on the clean tree. (REQ-PLAT-101) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Injecting an import from `spikes/` into product code fails the build check; `spikes/` is not a workspace member; no packed tarball contains a `spikes/` path; spike measurement sheets are untouched. (REQ-PLAT-232, REQ-SCOPE-106) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The harness packs every workspace package, installs the set into a fresh empty cache, config and HOME, and records the installer's result per C0-advertised target; an injected install failure is recorded as a failure, never a pass. (REQ-DX-533) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — One LV-11 command runs every registered check; a registered synthetic failing check makes it exit non-zero and writes a check-result record that carries the build's artifact digests and store-id fields and reports findings by location only. *(deterministic · layer: fixture-verified)*
- [ ] AC11 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): the CI rows REQ-PLAT-100, -101, -105, -112, -232 and REQ-SCOPE-106 on LV-11 over the composed build (T106 at GATE-LIVE-0, re-checked by T121 at GATE-LIVE-1), each check registered in the entry point; fixtures here never close them. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC12 — Review AC: the workspace uses pnpm workspaces, Turborepo and Vitest on the reference Node lines, recorded in the PR; REQ-PLAT-106 is reported `release-gate` and listed as not live-verified. *(agentic · layer: engineered)*
- [ ] AC13 — ADRs: build tooling lives outside the product package graph and the composition census (gap MAP-PLAT K5); the toolchain-archive installation inside the worktree (OQ-16 A); and one ADR per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-533
REQ-PLAT-100
REQ-PLAT-101
REQ-PLAT-103
REQ-PLAT-105
REQ-PLAT-106
REQ-PLAT-112
REQ-PLAT-232
REQ-SCOPE-106

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (build tooling stays outside the part map), **live-first acceptance** (fixture acceptance never closes a C0 row), **confidentiality**, **spikes are throwaway**, **secrets**, **precedence and the settled-wording table** (REQ-PLAT-112's open-question wording is settled by Q-47), and **out of scope** (no publication, no installs outside the build's declared toolchain).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-001 workspace layout and package template; SD-002 the one LV-11 entry point, check registry and check-result record; SD-003 the static import-graph and API scanner over `package-graph.csv`; SD-004 the Node-line matrix; SD-005 toolchain archive verification; SD-006 the pack-all and empty-cache install harness; SD-173 the location-only finding format inside the check-result record; SD-174 lifecycle scripts disabled in the workspace configuration.
- **Shared decisions consumed:** none.
- **Later consumers** of the decisions above: T4, T6, T8, T14, T17, T19 and T27 (the LV-11 entry point and record); T4, T8 and T26 (the scanner); every implementation ticket (the layout and the Node-line matrix).
- **Anchors to re-confirm at build time:** every design-note anchor above; the pnpm setting name REQ-PLAT-105 gives; the Node LTS end-of-life dates REQ-PLAT-100 states.
- **Open questions and gaps:**
  - OQ-16 (answered, A): Node v24 and Rust are the build's own declared toolchain, installed in the worktree from official, checksum-verified archives under the floor; no outside install. Gap MAP-PLAT G14 is settled by it.
  - Gap MAP-PLAT K5 (class 2): record the build-tooling placement as an ADR here.
  - Settled wording: REQ-PLAT-112's "exception from Open question 2" is Q-47 (a security release may skip the floor after a recorded review); the Q-47 records themselves are T14's.
