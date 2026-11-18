# T27 — Knobs, data-only plans and documents-yaml

- **Sequence:** 28 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T14, T19, T26
- **Run:** `implement-spec spec=docs/tickets/028_T27__knobs-data-only-plans-and-documents.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1230 changed lines excl. generated/fixtures

## Goal

Close the C0 `compose` and `documents` parts: the knob registry and validator (every configurable field a declared knob with schema, default, observable effect, effect test and a registered runtime reader), the plan-level data-only and argv-data rules, `secretRef`-only plans with the credential-pattern refusal, and the `documents-yaml` satellite that implements the YAML parse seam with its rejections and caps for bounded untrusted input; then the `compose` and `documents` kits and docs pages. This is the first satellite with a third-party runtime dependency, so it is admitted through T14 first.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-KRN-211](../2_canonical_spec.md#req-req-krn-211), [REQ-KRN-215](../2_canonical_spec.md#req-req-krn-215)
  - [§4.3](../2_canonical_spec.md#s4-3): [REQ-KRN-209](../2_canonical_spec.md#req-req-krn-209), [REQ-KRN-213](../2_canonical_spec.md#req-req-krn-213)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-144](../2_canonical_spec.md#req-req-dx-144)
  - [§13.2](../2_canonical_spec.md#s13-2): [REQ-PLAT-227](../2_canonical_spec.md#req-req-plat-227)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-304](../2_canonical_spec.md#req-req-scope-304)
- **Spec sections:** [§4.2](../2_canonical_spec.md#s4-2) and [§4.3](../2_canonical_spec.md#s4-3) section text above their tables (responsibility, standalone adoption, tiers); [§12.6](../2_canonical_spec.md#s12-6), REQ-DX-106's row (the `documents-yaml` satellite and its pinned parser); [§2.3](../2_canonical_spec.md#s2-3) (kits and smallest adopters for standalone-required parts); the C0 plan path REQ-KRN-213's branches run on: [REQ-KRN-228](../2_canonical_spec.md#req-req-krn-228)'s row as A-21 amends it (`toPlan()` refuses a credential-pattern value under REQ-SEC-401) and [REQ-KRN-207](../2_canonical_spec.md#req-req-krn-207)'s row (the plan artifact; resume binds the recorded digest); [§3.4.2](../2_canonical_spec.md#s3-4-2) (the rows decided at round-1 exit).
- **Amendment 1 erratum (2026-11-12):** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries X02 and X03 (E1: INJ-05e withdrawn, code d; HOST-05f re-targeted to the C0 plan path), X06 (§3.4.2's exit list) and X11b (A-21); the LV-05 rows INJ-05e and HOST-05f of `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A4:571 (`docs/research/A4_prior_program_lessons.md`)
  - K7:1307, :1309, :1311, :1313 (`docs/design/K7_composition_definitions.md`)
  - L3:499 (`docs/design/L3_dependency_policy.md`)
  - U1:1393 (`docs/design/U1_sdk_packages.md`)
  - K7 §5.3 the document model, from K7:557, and Part K7-C, K7:541–933 (`docs/design/K7_composition_definitions.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` (including the confidentiality wording rule for published docs), `§ Operating rules`.
- **Earlier tickets:** T1 (SD-002 LV-11 registry); T2 (SD-154 adopter-schema normalisation and code-free validation); T3 (SD-175 credential patterns and fake-credential fixtures); T8 (SD-045 graph rules: satellite isolation); T12 (SD-040 `KnobSpec`, `plan@1`); T14 (dependency admission for the parser); T16 (SD-015; licence notices for the parser); T19 (SD-048 the kit runner and S4); T22 and T26 (resolve, assemble and the census the compose kit covers; T22's `toPlan()` and T26's plan artifact by digest are the C0 plan path of AC5 and AC11).

## In scope — deliverables

1. **Knob registry and validator (SD-053).** Knobs declared only as `KnobSpec` with bounds in the JSON Schema and digested only as `configDigest`; every configurable field a declared knob with schema, default, observable effect, effect test and a registered runtime reader; the validator rejecting undeclared knobs and out-of-schema values; a schema/runtime parity test failing on a knob with no reader; a knob whose precondition cannot hold reported `dormant`; a plan setting a research-only knob away from its default marked `researchOnly` and refused by production compositions. (REQ-DX-144, REQ-KRN-215, REQ-SCOPE-304)
2. **Data-only plans and argv data.** Definitions and plans as data only; every executable a definition references (the four kinds REQ-KRN-211 lists) held as argv data and handed to the run only as `sandboxed-exec` effects for the run's `DecisionPoint`, never executed by `compose`. (REQ-KRN-211)
3. **`secretRef`-only plans and the compile-time credential refusal (SD-201).** Secrets carried only by `secretRef` name in definitions and plans, with no value in any of the four places REQ-KRN-213 names; on the C0 plan path (§4.3: definitions are built in code; erratum E1), a value matching a credential pattern (T3's set) rejected on export: compiling a code-built participant that carries one through T22's `toPlan()` is refused with a typed reason (REQ-KRN-228's credential exception) before any plan artifact or `compose.*` event is written. This refusal is SD-201, the credential-pattern half of REQ-SEC-401, built once here over T3's matcher (SD-175), with the hook through which T60 plugs in the keyed-fingerprint half; T60 builds no second pattern refusal. The load branch ("flagged at load") has no C0 operation, since the only C0 plan load is resume by the recorded digest, which a patched artifact fails first; it is decided at round-1 exit (AC11a). (REQ-KRN-213)
4. **`documents-yaml` satellite.** The satellite package depending only on `contracts` and the pinned YAML parser, implementing the YAML parse seam: loading evaluates nothing; custom tags, anchors, aliases, merge keys and duplicate keys rejected; size and nesting caps enforced; the value language limited to the forms REQ-KRN-209 allows; bounded untrusted schema and YAML work with size and depth limits, terminable workers, local refs and trusted registries only. Injected into `instructions` by a composition, never imported by a core part. (REQ-KRN-209, REQ-PLAT-227)
5. **Kits and docs pages.** The `compose` kit (S0–S4 through T19's runner, with the cases T22 and T26 added) and the `documents` kit (S0–S4) with its smallest adopter, run over the `documents-yaml` satellite, `documents`' only C0 package (§4.3: `documents` has no C0 core package); the `compose` and `documents` docs pages with compiled examples, using only the neutral confidentiality phrase.

## Out of scope

- Resolve and placement: T22. Assemble, `plan.bound`, envelope binding and the census: T26.
- The stage runner and S4's knob-effect machinery: T19 (consumed). The secret rule and its verifier: T60. Content capture redaction: T33.
- Running argv data: the sandbox and effects (T46, T37). Injecting `documents-yaml` into `instructions`: T53, T81 and the compositions (T94, T95).
- C1 slices: the `documents` definition loader (REQ-DX-112), experiments refusing dormant, untested or out-of-live-set factors and accepting research-only knobs under purpose `research`, and the later slices of REQ-DX-144, REQ-KRN-209, -213 and REQ-SCOPE-304.
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1), LV-05 (T104; T121), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The validator rejects an undeclared knob and an out-of-schema value; a knob declared other than as `KnobSpec` fails a check; the config digest is the only knob digest. (REQ-KRN-215, REQ-DX-144) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The parity test fails on a fixture knob with no registered runtime reader and on one with no effect test; a knob whose precondition cannot hold is reported `dormant`. (REQ-SCOPE-304, REQ-KRN-215) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A plan setting a research-only knob away from its default is marked `researchOnly`, and a production composition fixture refuses it. (REQ-DX-144) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A definition's referenced executables are validated as argv arrays (a shell string is refused) and appear in the resolved plan only as `sandboxed-exec` effect requests; `compose` has no exec path (graph and API check). (REQ-KRN-211) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — On the C0 plan path (erratum E1; SD-201): compiling a code-built participant whose plain config field holds a fake credential value (T3's fixtures) through `toPlan()` is refused with a typed reason (rejected on export), and no plan artifact or `compose.*` event carries the value; a `secretRef` name passes; no credential value appears in a plan, digest input or `compose.*` event (scan over the fixture run's output). The refusal is REQ-SEC-401's credential-pattern half over T3's matcher, with no second pattern set (SD-201), and a fixture check plugged in through its keyed-fingerprint hook runs on the same `toPlan()` input and can refuse it. For the load branch, resume against a fixture-patched plan artifact carrying the value fails its digest before any flag; no C0 operation loads such a plan, so "flagged at load" is not claimed (AC11a). (REQ-KRN-213) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The YAML seam rejects a custom tag, an anchor, an alias, a merge key and a duplicate key, refuses input over the size and nesting caps, evaluates nothing on load, and accepts only the REQ-KRN-209 value forms; this is the row's property evidence, with an API report over the composed build, listed as not live-verified. (REQ-KRN-209) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Untrusted schema and YAML work runs under size and depth limits in a terminable worker (a fixture that would run past its bound is terminated), resolves local refs only, and refuses a non-trusted registry. (REQ-PLAT-227) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — `documents-yaml` depends only on `contracts` and the parser, the parser cleared T14's admission and T16's licence check, and T8's gate shows no core part importing the satellite. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The `compose` and `documents` kits pass through T19's runner (S0–S4) with conformance reports, the `documents` kit runs over `documents-yaml`, the `documents` smallest adopter loads no kernel, composer or server, and both docs pages exist with compiled examples on public exports only. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-211 on LV-01 (T101, three cases; T121, all cases); the CI rows REQ-DX-144, REQ-KRN-215, REQ-PLAT-227 and REQ-SCOPE-304 on LV-11 (T106; T121). REQ-KRN-213 owes no LV-05 closure: it is decided at round-1 exit and recorded unscorable on LV-05 (AC11a), while HOST-05f's export-branch evidence is still owed (AC11; T104, T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — Amendment 1 leg conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2); `leg-amendments-r1.csv` as the 2026-11-12 erratum amends it, E1), for the LV-05 cells first written as unscorable: REQ-KRN-213's export branch and its `secretRef`-only clause by HOST-05f (HOST, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T104, T121), re-targeted to the C0 plan path: a model-free step in each LV-05 job builds in code a participant whose plain config field holds a synthetic value matching the credential-pattern set (SD-175) and compiles it through `toPlan()` (REQ-KRN-228), the C0 plan export that writes the plan artifact (REQ-KRN-207), expecting the compile refused with a typed reason (REQ-SEC-401), no plan artifact or `compose.*` event written with the value, and the LV-05 runs' plans, digests and `compose.*` events carrying only `secretRef` names (byte scan). INJ-05e, the load branch, is withdrawn as not definable at C0 (decision d), so no load condition is owed (AC11a). AC5 covers the export branch at fixture layer. The live condition itself is owed to T104 and T121 and recorded by this contract's leg-closure record AC. *(deterministic · layer: fixture-verified)*
- [ ] AC11a — Recall residual (OQ-02, Mixed; [§3.4.2](../2_canonical_spec.md#s3-4-2) as the 2026-11-12 erratum amends it): REQ-KRN-213 is one of the ten rows §3.4.2 leaves undefined on their legs and decides at round-1 exit, beside REQ-SEC-435's OQ-10 cell (class d, not definable at C0, for its load branch: INJ-05e withdrawn). Its LV-05 load-branch cell ("flagged at load") stays unscorable on LV-05 and the row is never reported passed, whatever HOST-05f shows; round-1 exit decides the row by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)), and it is no funded cell. The PR and `BUILD_INDEX.md` row say so. *(deterministic · layer: engineered)*
- [ ] AC12 — ADRs: SD-053 (knob declaration and validator, `secretRef` and data-only rules, the YAML parse seam) and SD-201 (the compile-time credential refusal at `toPlan()` and its keyed-fingerprint hook). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-144
REQ-KRN-209
REQ-KRN-211
REQ-KRN-213
REQ-KRN-215
REQ-PLAT-227
REQ-SCOPE-304

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (satellites hold third-party dependencies and are never imported by a core part; the kit rule), **secrets** (references only), **enforced safety by default** (argv runs only as sandboxed effects), **confidentiality** (published docs), **live-first acceptance**, **out of scope** (installs under the floor), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-053 knob declaration and validator, `secretRef`/data-only rules and the YAML parse seam; SD-201 the compile-time credential refusal: the credential-pattern half of REQ-SEC-401 at `toPlan()` over T3's matcher, with a hook through which the keyed-fingerprint half plugs in (consumer T60).
- **Shared decisions consumed:** SD-001, SD-002, SD-004 (T1); SD-146, SD-147, SD-148, SD-154 (T2); SD-024, SD-026, SD-175 (T3); SD-045 (T8); SD-040 (T12); SD-015 (T16); SD-048 (T19).
- **Anchors to re-confirm at build time:** K7:1307–1313 and §5.3; U1:1362 and :1393; L3:499; A4:571; the YAML parser version REQ-DX-106 names, against T14's admission at build time.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed; Amendment 1 with its 2026-11-12 erratum, §3.4.2): HOST-05f, re-targeted to the C0 plan path, observes REQ-KRN-213's export branch and its `secretRef`-only clause (AC11); INJ-05e is withdrawn (decision d), so the load branch stays undefined at C0 and the row is decided at round-1 exit (AC11a). This withholds any pass of REQ-KRN-213 before that decision; the fixture ACs proceed.
  - A-21 (operator, Amendment 1 erratum): REQ-KRN-228's row now states its credential exception under REQ-SEC-401; this ticket's export-branch refusal (AC5) is that exception, on T22's `toPlan()`, and it is SD-201, to which T22's contract points.
  - Gap MAP-F G-2 (class 2): the credential-pattern set is T3's; this ticket consumes it.
  - Gap MAP-MC R7 (class 2): T60 owns the secret rule and verifier; this ticket owns SD-201's credential-pattern refusal at `toPlan()` and its hook, through which T60 adds the keyed-fingerprint half, building no second pattern refusal.
  - Gap MAP-PLAT K6 (class 2, ordering): T14–T16 land before this first satellite.
  - A-AC co-location: REQ-SCOPE-304 rides the knob registry (twin REQ-KRN-215); no conflicting clause was found.
