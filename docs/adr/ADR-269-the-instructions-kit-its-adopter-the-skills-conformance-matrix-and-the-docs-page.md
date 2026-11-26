# ADR-269: The instructions kit, its adopter, the skills conformance matrix and the docs page

- **Status:** Accepted
- **Date:** 2026-11-26
- **Ticket:** T81a
- **Requirement ids:** REQ-KRN-700, REQ-KRN-706, REQ-KRN-736
- **Spec:** §9.2 (`instructions`: Formats, Standalone adoption, Tiers), §2.3 (the next adoption tier and the kit rule); K5 §3.1, §4.1, §4.2 and F1 (`docs/design/K5_instructions_skills_memory.md`), K5:556 and OBS-K5-001 to -004; X1 `public-surface-joins.csv` rows 30 and 87; A2 `standards-pins.csv` row 7; coordinator ruling 1 for T81, rulings 0 to 2 for T81a

## Context

T81's contract held these items as its deliverable 5, with AC6, AC7 and AC8's CI rows. They land here by the coordinator's ruling 1 for T81 of 2026-11-25 (`docs/planning/work/_coordinator/2026-11-25-T81-ruling-1.txt`, SHA256 `ea5cc14112795f169d8f070056bffe60b02d0d72c96c8cf0abb05989fda1da13`), which split T81 at that seam on its plan check. Coordinator ruling 1 for T81a (`2026-11-26-T81a-ruling-1.txt`, SHA256 `4dcad4fe53420b7ead3bfc6bdd1bdcd7ea2bbaee485633ce29cbdb85ac78c4bb`) kept every deliverable here, with no cut.

The `instructions` part already ships T53's instruction set (ADR-198 to ADR-200), T80's trust rules (ADR-264) and T81's skills loader (ADR-265). It imports `contracts` only (package-graph.csv row 30), and it is a next-adoption-tier part (§2.3), as `tools` and `context` are. This record lands the `instructions` kit that ADR-264's Consequences name as T81's.

## Decision

### The kit (REQ-KRN-700)

`packages/instructions/test/kit.ts` exports `kit`, a `StandaloneKit` at tier C0 for part `instructions`, which krn-221 finds by that path.

- **Construction.** `construct` is `createSkills`, the part's one constructor (ADR-265). `required` lists the configuration key `generation` and the six seams `files`, `content`, `yaml`, `admissions`, `resolver` and `authSessions`. Each absence refuses with a typed `Refusal` (`seam_missing`).
- **S2.** `adopt` is the adopter below. The probe admits only `contracts`, `testkit` and `instructions`, so the kit's YAML seam is T81's fixture parser, never `documents-yaml`.
- **S3, by module and export.** These lists run by id, 37 cases in all (18 + 7 + 12). The plan check's figure of 38 was a miscount.
  - `INSTRUCTIONS_CASES` (`test/cases.ts`, T53).
  - `TRUST_CASES` (`test/trust-cases.ts`, T80).
  - `SKILL_CASES` (`test/skill-cases.ts`, T81, over `test/skill-support.ts` and `test/fixtures/skills.fixture.ts`).
- **S4.** `kit.config` holds both keys of `SkillsConfig`, `generation` and `limits`, set to `SKILL_LIMITS`. Both have an effect at C0, so no key is left out.
  - The knob `generation` holds that each delivery's label carries the configured generations.
  - The knob `limits` takes the caps as a whole: the C0 caps activate `fmt`, and a tighter body cap refuses it.
  - Nine limit cases, `limits.<cap>`, one for each cap of `SKILL_LIMITS`. Each trips one below its fixture load and holds at and above it, refused `bounds_exceeded` at its own path:
    - `sources` and `entries`, with a load of 2;
    - `indexBytes`, the measured canonical size of the `fmt` and `lint` index, 3,263 bytes;
    - `files` and `treeBytes`, over the `fmt` tree;
    - `bodyBytes`, over `fmt`'s body;
    - `resourceBytes`, over the largest resource read;
    - `depth` and `reads`, each at 3, over a three-read traversal.
  - The boundaries come from the fixture's own text, except `indexBytes`, whose item shape the loader builds. A change to that shape moves it, and S4 then reports it.
- **S6** is not applicable: the part has no real backend (`STAGE_TABLE`).
- **The kit test.** `test/kit.test.ts` runs the kit through `runStandalone`. It checks every case id by name, and a variant with T80's module dropped fails it.

### The case modules' move

- `test/cases.ts`, `test/trust-cases.ts` and `test/support.ts` import the part as `@heniochos/instructions`, not `../src/index.js`. Every case id and check name is unchanged.
- **The schema read.** `committedSchema` finds a committed schema beside the resolved `@heniochos/contracts` entry, as tools' and context's supports do.
- **The source scan.** `trust/no-install-path`'s scan reads every file of the built directory beside the resolved `@heniochos/instructions` entry (`dist/`, its `.js` and `.d.ts` modules), with T81's narrowed `PROCESS_API` unchanged (T81 ruling 2). The conjunct `spawns.length === 0` is the same in the kit's child and in the package suite. At T81's close all 24 built files pass it, as `src/` does.
- T81's modules were already kit-ready (ADR-265), so none was changed.

### The adopter (REQ-KRN-700)

`test/adopter.ts` exports `adopt(seams)` (ADR-100) and the two adoptions it runs, `adoptInstructions` and `adoptSkill`. Each runs alone, with only its own ports. Neither uses a model client, a remote memory, a kernel or `compose`. It imports only `@heniochos/*` entries and `node:` built-ins, so no relative import is kept for T119.

- **The instruction adoption** (X1 row 30, DOC-029) selects the root and nested `AGENTS.md` for one edit target, in precedence order, through `compileInstructions`, `forAction` and `revealInstruction`. Its ports against K5:128:

  | K5:128 | built type | the adopter supplies |
  |---|---|---|
  | `FileSnapshot` | `CompileDeps.files`: `InstructionFiles` | `nodeFiles()` over a temporary tree |
  | `ContentPort` | `CompileDeps.content`: `ContentPort` | a memory port of keyed references |
  | current-read authorization | not built at C0 as a port; reads stay under the roots `InstructionSelection.roots` names | the one root it selects |
  | event sink | not built: each call returns its drafts | its own stand-in ledger (testkit's fake ledger) |
  | (T53's own) | `CompileDeps.channels`: `ChannelResolver`, `CompileDeps.counter`: `TokenCounter`, both optional | none, so counts are `unknown` |

- **The skill adoption** (X1 row 87, DOC-086) lists the selected metadata, then reveals one exact body, through `createSkills`, `catalogue`, `index` and `activate`. Its ports against K5:195:

  | K5:195 | built type | the adopter supplies |
  |---|---|---|
  | content-addressed directory reader | `SkillsDeps.files`: `InstructionFiles`, with `SkillsDeps.resolver`: `ExtensionResolver` | `nodeFiles()` and its one installed skill |
  | trust/admission lookup | `SkillsDeps.admissions`: contracts' `AdmissionReader` | the record `admit` gave for the principal's admission |
  | event sink | not built: each call returns its drafts | its own stand-in ledger |
  | script executor | `ScriptRun`, per call | none: it runs no script |
  | (T81's own) | `SkillsDeps.yaml`: contracts' `YamlParser`; `SkillsDeps.content`: `ContentPort`; `SkillsDeps.authSessions`: `AuthSessionCheck` | one recorded answer; a memory content port; a check of its one auth session |

- **No commits to the loop's seams.** The adopter commits its drafts to its own fake ledger, never the loop's. S3 holds the loop's fixture ledgers to the `instructions.` namespace, and the part's kinds are `instruction.*` and `trust.*`.

### The conformance matrix (REQ-KRN-706)

- **Where it ships: the README.** The rows are a `test/` data module, `test/matrix.ts` (`MATRIX`, `REVISIONS`, `matrixTable()`). The docs page shows the rendered table, and the docs test holds the two equal, as effects' crash matrix is shown (T73).
  - REQ-KRN-706's LV-13 leg runs against the packed tarballs (T81a ruling 0, point 6), and every packed tarball carries `README.md`. A pack of the package at this ticket holds the page byte for byte.
  - This changes no `src` line and adds no export, so no version moves. A `src` export would have been an additive surface with no runtime consumer.
- **Its revision form.** `MATRIX.revision` is an integer, and `MATRIX.pin` names the pin row's revision, `agentskills/agentskills@69ef37e9424c0a7ea9dd2293b559e43ec8176379:docs/specification.mdx`, from `SKILLS_PIN`. `REVISIONS` maps each revision to its rows' canonical digest. The docs test holds the current revision to the highest key and to its digest, so a changed row needs the next revision, and earlier entries stay.
- **Its rows.** There are 15 rows, one for each row of K5 §4.2 (K5:203–217), with three separate columns.
  - **Normative prose** cites the pinned file's line ranges, through `SKILLS_PIN.lines` where the part records them. Two surfaces the pin does not specify, unknown top-level keys and version, digest and signature, cite the frontmatter table as "not specified at the pin". No sentence, list item or table row of the pinned file is reproduced.
  - **Reference parser and validator** restates K5 §4.2's reading, citing its K5 row and F1 (K5:23–32). It names a `skills-ref` file range only where K5's cell names one: `parser.py` 12–27 and 42–64. Every cell is `engineered` (design-layer, as read at the pin in K5 F1; not re-read at build), and the page claims no validator conformance (K5:219, K5:556).
  - **Native stricter choice** cites ADR-265 (with ADR-264 for digest identity), names the refusal codes, and lists the kit cases that hold it, at `fixture-verified`. The stricter ASCII name reading is the `name` row (ADR-265, citing L62).

### The docs page and its claims (REQ-KRN-736)

`packages/instructions/README.md` covers the whole part: T53's instruction set, T80's trust rules, T81's skills, the kit, the matrix and the adopter. Its adoption section shows `test/adopter.ts` as it is.

- **Claims.** Each claim row names its layer in BM-STATUS-01's words, and none reaches above `fixture-verified`. The reference column is `engineered`. Nothing is claimed staging-verified, live-executed, public or human-completed, and each row names the leg that owes the rest.
- **The residual matrix** has REQ-KRN-736's six classes. Conformance is `fixture-verified` for the native profile, `engineered` for the reference column, and makes no validator claim. Erasure, hook coverage, token savings, recall quality and latency are each "no claim at C0", each with the slice, leg or observation that owes it: OBS-K5-002, -003 and -004, and T94's composed run for erasure (D-T53-3).
- **The docs test** (`test/docs.test.ts`) checks the surface names against the API report, and the adoption snippet, and runs each adoption alone. It also checks:
  - each port cell's export;
  - the matrix's table, revision and digest, and each case a row names among the kit's S3 ids;
  - the claim layers and the six residual classes;
  - the refused phrases.
  With the matrix, the residual matrix or the adoption section removed, or a row's case dropped from the kit, it fails.

### The example rule

The adopter is `test/adopter.ts`, shown on the page, and `examples/index.csv`'s `instructions` row stays planned, as `tools`' and `context`'s did (T69, T76; T81a ruling 0, point 2).

- R9 reads the part not-run, `example-not-landed`, and `dx-150.example-index` stays not-run (ADR-049).
- `arch-901.standalone-set` checks only the standalone-required C0 parts, so it does not read this part.
- krn-221's plan for the part reads `plan-without-example`: a detail, not a finding.
- dx-150 and D-T8-2 are routed by the coordinator.

### The kit's time

The kit child's time through `runKit`, and krn-221's, are recorded on each line with their loads, in the run ledger and the PR body.

- Before the gate, the child took 4.5 s on v26.13.0 and 2.7 s on v24.22.2, at a 1-minute load of 59 to 68. The kit adds little to krn-221.
- **The departure from ADR-255.** ADR-255's 120 s stop line ("Above 120 s … the worker stops") is not applied: a child past 120 s is reported, and nothing stops. This is by T81a ruling 0, point 4, under the operator's addendum 10, item 17, received 2026-11-25T18:18:19.132Z: "continue regardless of load and as long as at least 10GB free".
- ADR-267 has since raised the cap to 300 s, with its revisit trigger at two-thirds of each bound: 200 s for a kit child, 600 s for krn-221.

### REQ-KRN-700's C0 slice

The instruction and skill parts. The memory and migration parts come at C1 and later (§9.2 Tiers; K5:564).

### A correction to ADR-265, recorded here for REC.2

ADR-265:124's "0.3.0" reads 0.2.1 (additive), as `package.json`, the API report and T81's semver gate record. A dated note on ADR-265 was refused by BM-ADR-01: a landed ADR gains only a "Superseded by" line. So the correction is recorded here for REC.2, and ADR-265 stays as it landed (coordinator ruling 2 for T81a, which withdrew ruling 1's ADR-265 point).

## Consequences

- `krn-221.conformance-kits` now runs the `instructions` kit and reads the part `passed`. LV-11 and LV-13 still owe the CI legs (D-T81a-1, D-T81a-2).
- A later ticket that changes a skills cap, the item shape or a matrix row updates the kit's boundary, or takes a new matrix revision.
- **Readings marked for REC.2**, where the spec and K5 are silent:
  - the matrix ships in the README rather than as a `src` export;
  - `limits` is one configuration key whose nine caps each have a limit case;
  - K5:128's current-read authorization and both parts' event sinks are not built as ports at C0;
  - the YAML and admission ports are `contracts` seams, not `instructions` types;
  - the reference column restates K5's reading, unexamined at build.

## Alternatives considered

- **A `src` export for the matrix**, as T74's `CLAIM_TIERS` is from `authority`. It would ship too, but as an additive export, `api/` and version churn and a public surface for documentation data. The README form keeps the seam's strictest reading: no `src` line changes.
- **An adopter that imports the kit's support modules.** It would be shorter, but its snippet could not run against the packed tarballs at LV-13 (REQ-DX-605) without the `test/` tree.
- **Boundaries measured at import.** A top-level measurement of the index size would be an import-time effect (REQ-DX-120). The one measured constant is checked by S4 itself.
- **A count pin of the case lists in the kit test.** It would break on every later case. The test checks every id by name, and the dropped-module variant shows that it fails.

## Revisit trigger

- T119's LV-13 run against the packed tarballs, or T121's CI-11a at GATE-LIVE-1 (D-T81a-1, D-T81a-2).
- A kit child over 200 s or krn-221 over 600 s (ADR-267).
- A change to the pinned `Agent Skills` file, to K5 §4.2, or to any matrix row, which takes a new revision.
- C1's memory and migration slices of REQ-KRN-700 and REQ-KRN-736.
