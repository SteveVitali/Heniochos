# ADR-125: Knob declaration and validator, data-only plans, and the YAML parse seam (SD-053)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T27
- **Requirement ids:** REQ-KRN-215, REQ-DX-144, REQ-SCOPE-304, REQ-KRN-211, REQ-KRN-209, REQ-PLAT-227, REQ-DX-106
- **Spec:** §4.2 (REQ-KRN-211, -215; K7:1309, :1313); §4.3 and its C0 paragraph (REQ-KRN-209; K7:1307); §12.6 (REQ-DX-144, U1:1393; REQ-DX-106 as revised); §13.2 (REQ-PLAT-227, L3:499); §13.7 (REQ-SCOPE-304, A4:571); K7 §5.3, §5.4 rules 2–3, §5.6; U1 §5.3 rules 1, 2 and 5; L3 F5 and the `yaml@2.9.1` row; ADR-052, ADR-101, ADR-105

## Context

SD-053 is this ticket's: the knob declaration and validator, the data-only and argv rules, and the YAML parse seam. T53, T54, T81, T88 and T94 consume it. The sources leave several things open:
- K7 §5.6 and REQ-SCOPE-304 ask that every knob have "a registered runtime reader" and a parity test. U1 §5.3 rule 1 says the reader "is not data": a component reads its knobs from its `create` configuration. A component-only part never depends on `compose` (REQ-KRN-204), and neither does a satellite.
- K7 §5.6 rule 5 reports a knob `dormant` where "its declared precondition cannot hold in the plan". `KnobSpec.precondition` (T12) is a free string.
- REQ-KRN-211 says a definition's executables are argv data that run only as `sandboxed-exec` effects. `KnobSpec` (T12) has no member marking a knob as an executable.
- REQ-DX-106 says the satellite "implements the YAML parse seam typed in `contracts`". No such type existed.
- REQ-PLAT-227 asks for "terminable workers, local refs and trusted registries" for untrusted schema and YAML work. L3 F5 reads the registry as "a frozen trusted format registry".
- `package-graph.csv` places `documents` at C1 and `documents-yaml` at C0; §4.3 says `documents` "has no C0 core package".

## Decision

- **Knob declarations.** `compose` validates every declaration in a plan. A knob is exactly a `KnobSpec`, with no other member. Its name is a field name. Its `schema` normalises as a JSON Schema 2020-12 document (SD-154), and its `default` is a value that schema accepts. Its `effect` names at least one observable, its `effectTest` is a label, and `researchOnly` is `true` or absent. Each name is declared once. Codes: `knob_spec_invalid` and `knob_duplicate`.
- **Knob values.** A set value outside its knob's schema is refused `knob_value_invalid`, beside T22's `knob_undeclared`. The schema check runs before the I-JSON digest, so a NaN under an integer knob is now `knob_value_invalid`. T22's test is updated to say so, and still shows `config_not_json` on an unbounded knob. `configDigest` stays the only knob digest.
- **Readers and parity.** The reader registration lives in `contracts/compose` as pure functions over data, so a component-only part or a satellite needs no `compose` edge:
  - `KnobReader` and `KnobRegistration` (declarations, a reader per knob, and the effect-test ids the kit runs);
  - `knobParity`, which fails `knob_reader_missing`, `knob_effect_test_missing` or `knob_reader_undeclared`;
  - `readKnobs`, which reads a configuration only through the registered readers, defaults applied. A part that reads its configuration this way makes its readers its runtime path.
  `compose` registers its own knob, `production`, as `COMPOSE_KNOBS`, and `documents-yaml` registers its four bounds as `YAML_PARSER_KNOBS`. Each kit asserts parity and runs an S4 case per knob.
- **Preconditions** are a closed grammar: `slot:<slot key>` holds when the plan fills that slot, `component:<kind>` when it holds that kind. Any other string is `knob_spec_invalid`. A knob the plan sets where its precondition cannot hold is listed in `PlanResolution.dormant` and not refused. `experiments` refuses factors over dormant knobs at C1.
- **Research-only.** `CompileOptions.production` (compose's knob, read through its reader and checked against its schema) refuses a `researchOnly` plan, `research_only_refused`, at each offending knob. T94's compositions set it.
- **Executables.** A knob whose effect includes `exec-arguments` holds an executable reference. Its default and any set value must be argv data, a non-empty array of non-empty strings; a shell string is refused `exec_not_argv`. Each one appears beside the plan in `PlanResolution.exec` as a `SandboxedExecRequest` `{ instance, knob, effect: "sandboxed-exec", argv }`, data for the run's `DecisionPoint` and `EffectGate` (T37, T46). `compose` imports only `contracts` and runs nothing; a test checks its manifest, its imports and its API report.
- **Data only.** A function, symbol or other non-data value anywhere in a code-built plan is refused `plan_not_data` (the walk is ADR-126's).
- **The YAML parse seam** is `YamlParser` in `contracts/compose`, registered in `seamTypeHomes`: `parse(text, options?) → Promise<Result<JsonValue, Refusal>>`, with the closed `YAML_REFUSAL_CODES`. It is asynchronous, so an implementation can run untrusted text in a terminable worker.
- **`documents-yaml`** implements it over `yaml@2.9.1`, in the parser's core schema with no custom tags, merge keys off and unique keys. It then walks the composed tree:
  - it refuses any explicit tag (standard ones too, so nothing is constructed or coerced), any anchor, any alias, a plain `<<` key, a non-string key, a non-finite number and more than one document;
  - it caps UTF-8 size before parsing, and nesting (the root at depth 0) and node count (keys counted) during the walk;
  - the value language is literals; references, bindings and placeholders are data of those forms, interpreted by the C1 schema stage.
- **Bounded work.** Each `parse` and `check` runs in a fresh `worker_threads` worker, started from a fixed eval text so that no package module has an import-time effect. It has fixed heap and stack limits, `execArgv: []` and an empty environment. Its deadline (`deadlineMs`) runs from the worker's `online`; at the deadline the worker is terminated (`work_deadline_exceeded`), on abort it is terminated and the call rejects with `signal.reason`, and a crash or out-of-memory is `work_failed`.
- **Untrusted schemas.** `check(schema, value)` refuses a non-local `$ref`, `$dynamicRef` or `$recursiveRef` (`schema_ref_not_local`), and a `$schema` other than 2020-12, the one trusted registry (`schema_registry_untrusted`). It then runs `contracts`' bounded check (REQ-PLAT-226), where `format` is an annotation, so no format registry is ever consulted.
- **The parser's configuration** is its four bounds, each required: an unbounded default would be permissive (REQ-KRN-201). `YAML_DEFAULTS` holds the knobs' declared defaults. Their observable is the model request: a bound decides which frontmatter reaches it.
- **The `documents` part at C0** is `documents-yaml` only, as the graph and §4.3 say. Its kit (`packages/documents-yaml/test/kit.ts`, part `documents`) and its smallest adopter (`examples/documents/frontmatter.ts`) run over the satellite. The `documents` core package and its loader are C1 (REQ-DX-112).
- **The parser's adoption** (T14, T16). `yaml@2.9.1` is the version `package-graph.csv` pins, exact in `dependencies` (`savePrefix: ''`). It was already in the lock as a build dependency, published 2026-09-11T20:30:10.905Z (`lock-times.json`, re-recorded with read-only `npm view`), well past the seven-day floor. The offline install added only the importer. Its live admission evidence is T106's collection (D-T14-1). T16's classifier reads its shipped licence text as ISC, in runtime scope: `allow`, `licence/allowed`, with no human review, so D-T16-7's list is unchanged.
- **Versions.** The new `contracts` exports reach `Issue` and `Result` from the `./compose` report, and the classifier sizes a new reachable declaration as breaking. So `contracts` moves to 0.12.0 (ADR-052), with `CONTRACTS_MAJOR` "0.12", the reference-part literal, and every peer range at `^0.12.0`. `compose` is 0.3.0, because `PlanResolution`, `CompileOptions` and its issue codes changed, and `documents-yaml` starts at 0.1.0.

## Consequences

- T53 and T81 inject a `YamlParser`; they never import `documents-yaml`. T94's compositions construct it with stated bounds and compile with `production: true`.
- T54, T87 and T88 declare each command knob with an `exec-arguments` effect and hand `PlanResolution.exec` to the effect gate. A flag-only knob is argv data too, for example `["--fast"]`.
- Each part's kit asserts `knobParity` over its registration and runs one S4 case per knob. A knob read outside `readKnobs` is not caught by parity; S4's two-value effect test is the backstop.
- A parse costs one worker start, tens of milliseconds. That suits frontmatter and policies, not a hot loop.
- The C1 `documents` loader reuses the seam and the bounded worker. Its schema stage interprets references, bindings and templatable fields.

## Alternatives considered

- **The registry in `compose`.** Satellites and component-only parts could not register without a `compose` edge (REQ-KRN-204; graph rule R4).
- **A `KnobSpec` member such as `exec: true`** to mark executables. That changes T12's schema id, and the existing `exec-arguments` observable already means "the arguments a sandboxed exec receives".
- **A synchronous seam.** A synchronous call cannot be pre-empted, so it could not meet "terminable workers" for untrusted frontmatter.
- **Exporting the in-thread parse.** That would offer a path without the time bound. The read stays internal and runs only inside the worker.
- **Re-exporting `Result` and `Issue` from `./compose`** to keep `contracts` at a minor-sized change. That would give two import paths for one type. The breaking-sized bump follows ADR-052 instead.

## Revisit trigger

Reopen when the C1 `documents` loader lands (REQ-DX-112), when an `EffectDescriptor` for decision outcomes is added (K7 §5.6 rule 1 lists one), when `experiments` (C1) consumes `dormant`, or when a parser other than `yaml@2.9.1` is admitted. Reopen too if worker start-up cost matters for a caller that parses at volume.
