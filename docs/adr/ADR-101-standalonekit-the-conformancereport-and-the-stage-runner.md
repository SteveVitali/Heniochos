# ADR-101: `StandaloneKit`, the `ConformanceReport`, the stage runner and the standalone-set declaration

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T19
- **Requirement ids:** REQ-KRN-221, REQ-KRN-222, REQ-KRN-201, REQ-KRN-227, REQ-PLAT-407, REQ-ARCH-110, REQ-ARCH-111, REQ-ARCH-901, REQ-KRN-226, REQ-PLAT-406 (SD-048); REQ-KRN-225 (the review record)
- **Spec:** §2.2 (the 40-part map); §2.3 (the standalone-required set and the kit rule); §4.2; §4.4 (kits, `testkit`'s standalone adoption); K7 Part K7-D (K7:934–1106) and §7.1 (K7:1108–1170); L7-C (L7:262–350); ADR-045's revisit trigger

## Context

Every part of the 40-part map ships a conformance kit at its tier, staged S0–S4 per REQ-KRN-221. S5 (one foreign loop) applies from C1, and S6 (a live leg) only to parts with a real backend. K7 §6.3 sketches `StandaloneKit`, `ConformanceReport` and a `KitOutcome` of passed, failed and not-run. L7 §5.1 names `runStandalone(kit, bareLoop, injectedSeams)`. Five things constrain the design:
- T17's evidence vocabulary is the one outcome set (ADR-095, ADR-096).
- T18's bare loop and fakes are the reference adopter (ADR-099, ADR-100).
- `testkit` may load no parser or third-party runtime dependency, so S0 cannot run inside it (ADR-045).
- ADR-045 left open how a CI-side verdict enters a report.
- The kit rule needs a check that each standalone-required C0 part has its kit and a smallest adopter.

## Decision

- **The home.** Everything lives in `testkit`:
  - `src/conformance.ts`: the stages, K7's per-part stage table (`STAGE_TABLE`), the standalone set, the report, its validation, the shipping check and the plan;
  - `src/kit.ts`: `StandaloneKit` and `runStandalone`.

  Their only dependency is `contracts`. `KIT_VERSION`, which is written into every report, is held equal to the package version by a test.
- **One vocabulary.** Every stage, assertion and knob record carries `contracts`' `EvidenceOutcome`, with T17's `NotRun` class and a reason code in T1's grammar. `foldStage` folds a stage's assertions as T17's report fold does: failed, then the worst not-run class, then passed. A stage with nothing to fold is not-run (`no-assertion`).
  - `summarise` passes a report only when every stage the tier requires passed and no stage failed.
  - `admitForShipping` refuses `knob_inert`, `stage_failed` and `stage_not_run`. It also refuses an invalid report.
  - `validateConformanceReport` checks the bindings and each stage's outcome against its fold. It also checks:
    - an S6 pass only in a live mode;
    - `factor: eligible` only on a passed knob;
    - a dated record for every quarantined assertion;
    - the summary against the stages.
- **Which stages a part needs.** `STAGE_TABLE` is K7 §7.1 over the 40 parts of `ownership-map.csv`. `documents` and `strategies` take S0–S4. `keystore` takes S0–S4 and S6, with the custody child process on LV-08. Further rules:
  - S5 is required from the part's foreign tier (C1 for `budget` and `authority`).
  - S6 is required for a part with a backend, from the table or from the kit.
  - A part outside the map takes S0–S4.
  - A composition (the census rows) is refused with `kit_part_composition`, because its census (T26) checks it.
- **How a CI-side verdict enters a report** (ADR-045's trigger). S0, S1 and S2's module-load probe need a parser, the package graph or a fresh process. They arrive as assertions: `options.stages.S0`, `options.stages.S1`, and `options.probe()`, which is read after every stage has run. If one is not supplied, the stage is not-run `blocked` (`ci-stage-not-supplied`, `module-probe-not-supplied`), never a pass. `contracts` has no kit module. Its report records `arch-913.contracts-s0` as its S0.
- **The CI side** is `tooling/kits/standalone.mjs`. A part's kit is `test/kit.ts` in one of its packages, exporting `kit`. Its stages:
  - **S0**: T8's per-package AdoptionGraph findings (`packageFindings`, factored out of the gate unchanged) plus T1's core-import findings over the part's packages.
  - **S1**: the import closure of the kit and of the part's example. Each first-party import must be an exported subpath, and each name it takes must be in that entry's committed API report. No relative import may leave the kit's or the example's directory, and no import may be computed.
  - **S2's probe**: the kit runs in a fresh process through R9's child runner, which now also records every module loaded (`runInChild`). A module is refused when it is the kernel, an undeclared `compose`, a composition, a first-party package outside the part's graph closure, or ambient async context.

  The subject's `implDigest` is a digest over the part's built files.
- **The S3 cases every kit owes**, made operational:
  - **(a)** Each `required` configuration key and seam is removed in turn. Construction must throw a typed `Refusal` (code, reason and a non-empty path) from any copy of `contracts`. Otherwise the result is `permissive-default` or `untyped-refusal`, and a kit with no case is `refusal-case-missing`.
  - **(b)** A `PolicyCase` reports its attempts and how many the part's events show. Switched off, it makes no attempt; switched on, it makes at least one; and every attempt is observed.
  - **(c)** Every event other than the loop's own `_app.*` is in the part's namespace and carries the event envelope: a versioned schema id with a digest, a producer, the reserved attributes and a hash.
  - **(d)** After adopt, run and `dispose`, the set of global slots and process listeners is unchanged.
  - **The `authority` floor**: under each runtime input, the decision is at least as strict as the default (deny, then ask, then permit).
- **S4.** Every configuration key needs a knob or limit case. A `KnobCase` is observed at two different values, and equal observation digests make it inert. Because of that, a test that passes with the knob inert fails. A dormant precondition is not-run `blocked` (`knob-dormant`). A `LimitCase` must fire at its boundary minus one and hold at the boundary and plus one. Only a passed record is `eligible` as an experiment factor, and only for the report's `implDigest`.
- **Quarantine** goes through T17's `quarantineCell`, over a cell built for the failed scenario in the scenario's mode. A failure in a recorded or synthetic mode is a deterministic mismatch and is never quarantined. An admitted record is listed in the report.
- **The plan.** `conformancePlan` seals a part version's S0–S6 plan by digest. The plan carries:
  - its required stages from the table;
  - its public adoption entries and example, marked kernel-free;
  - its actual backend, or null;
  - its foreign-consumer stage, or null.

  `checkConformancePlan` refuses a plan missing any of these, a non-public entry, a stage weaker than the table, or a digest mismatch.
- **The standalone set.** `STANDALONE_REQUIRED` lists the thirteen §2.3 parts at the tier each is first required (`hosting`, `trace` and `experiments` at C1). `NEXT_ADOPTION_TIER` lists `context`, `tools`, `instructions` and `verify`. The smallest adopter is the part's example from the example index, run against the bare loop over the built packages. LV-09 installs it from tarballs (T118).
- **LV-11 (CI-11a).**
  - `krn-221.conformance-kits` runs every landed part's kit. It fails on a failed stage or an invalid report. A landed part with no kit, or any report not passed, is not-run (`kit-not-run`). For each kit whose example ran kernel-free, it seals and checks that part version's plan, with the example's public entries and the table's backend and foreign stage, and records the plan's digest.
  - `arch-901.standalone-set` fails a landed standalone-required C0 part on any of `kit-missing`, `adopter-missing`, `adopter-run-failed`, or `adopter-loads-kernel`, `-composer`, `-server` and `-composition`. It is not-run (`standalone-part-not-landed`) until every such part has landed.
- **`testkit`'s own kit** is `packages/testkit/test/kit.ts`:
  - Its construction is the bare loop.
  - Its scenarios run `runStandalone` over a bounded fake part kit, a step guard with one limit, one label knob and one recording policy, and over that kit's non-conforming variants.
  - Its adoption example is `examples/testkit/kit.ts`. The docs page shows it verbatim.
  - `checkCensus` joins it when T26 lands.
- **Typecheck builds first.** A kit imports its own package by its public name, so `typecheck` now depends on the package's own `build` (`turbo.json`). `packages/*/test/kit.ts` is a `test:tooling` input.
- **Deviations from K7 §6.3's sketch** (recorded here for REC.2):
  - `version` and `implDigest` come from the build (`options.subject`), not the kit, because a kit cannot know its own build's digest.
  - `declaredDependsOn` is not a kit field. `package-graph.csv` is the one declaration, and S0 checks it.
  - `example` is not a kit field either. The example index is its one source.
  - `KitOutcome` is T17's `EvidenceOutcome` with a not-run class.
  - Every stage runs, and every stage is reported. A failed stage does not stop the pipeline.
  - A knob's `observed` holds digests of its observations, never their content.
  - A scenario returns named `{ name, holds }` checks.
  - The report adds `record`, `schemaVersion`, `tier`, `quarantines` and `summary`.

## Consequences

- Each part ticket lands `test/kit.ts` with its package, and `krn-221.conformance-kits` runs it. `arch-901.standalone-set` makes a standalone-required part's missing kit or adopter a failure, and not a pass.
- Kits alone close no C0 row. REQ-KRN-221, -222, -227 and REQ-PLAT-407 close on LV-11 CI-11a over the composed build (T106, T121). REQ-ARCH-110, -111, -901, REQ-KRN-226 and REQ-PLAT-406 close on LV-09 (T118). REQ-KRN-201 closes on LV-13 CI-13a (T119).
- The teardown case sees global slots and process listeners only. A registration the part makes in an injected registry, or a timer it leaves, is the owner's scenario to show.
- A dormant knob keeps its part's report from passing until its precondition is established. This is conservative: L7 asks the kit to establish preconditions, never to claim them.
- S1 reads the committed API reports, so a kit that imports a new export fails S1 until `pnpm api` has run.

## Alternatives considered

- **S0 and S1 inside `testkit`.** They need TypeScript and the package graph, which `testkit`'s graph row cannot carry (ADR-045).
- **A separate outcome set for kits (`not-applicable`, `skipped-by-tier`).** That would be a parallel vocabulary. "Not applicable" is T17's not-run `skipped` with the reason `not-applicable`.
- **Stopping at the first failed stage, as K7 §6.8's diagram does.** A report that shows every stage gives the owner the whole picture, and the summary fails either way.
- **Trusting owner-written assertions for the S3 obligations.** A kit could then pass S3 without showing a refusal, an off switch, a namespace or a teardown. The runner performs those checks itself.
- **A JSON Schema for the report.** T17's precedent is a hand-written validator over TypeScript types, because a report is a verification artifact and not a ledger payload (ADR-095).

## Revisit trigger

- T20's fixtures or T26's census change what a kit or report carries.
- T27's knob registry gives knobs a declared schema that should replace config-key coverage.
- A part needs S5 (C1).
- A live leg (T107, T118) runs S6 through the hook.
- A part's teardown needs more than global slots and process listeners.
- LV-11 runs kits against packed tarballs.
