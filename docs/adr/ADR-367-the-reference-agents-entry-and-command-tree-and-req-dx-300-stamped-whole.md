# ADR-367: The reference agent's entry and command tree (SD-166), and REQ-DX-300 stamped whole

- **Status:** Accepted
- **Date:** 2026-12-09
- **Ticket:** T95
- **Requirement ids:** REQ-DX-300 (spec :4097; Appendix A :5270), stamped whole at this ticket. No other id is bound here: REQ-DX-301, -302, -309, -311, -312, -328 and -332 moved with their deliverables to T95a, T95b and T95c (Context).
- **Spec:** §12.1 REQ-DX-300 (U2:722); the package's name, open (spec :4074, §13.3); U2 §3.1 (`createReferenceEngine`'s pseudo-signature, `ReferenceConfig`, `PublicBindings`); package-graph.csv row 47. Cites, never amends: ADR-296 (`sdk`'s surface and the shipped cells' plan digests), ADR-298 (the policy-file reader), ADR-299 (the composition's assembly and start order), ADR-047 (T8's graph gate) and ADR-048 (non-graph edges).
- **Consumers:** T95a (the call map and the `engine/feature_unavailable` refusal, resume and unpark, the onboarding), T95b (the session and diff views, the install summary) and T95c (packaging and release admission), each building on decision 6; T96 (the headless and CI client) and T110 (the plain interactive surface), which consume SD-166; T101 at GATE-LIVE-0 and T121 at GATE-LIVE-1, which run REQ-DX-300's LV-01 leg (D-T95-2).

## Context

T95's contract gives the reference agent's entry and flows: seven deliverables over `sdk`'s round-1 composition, with SD-166 (`createReferenceEngine`, the command tree, the call map, the feature-unavailable refusal, and the session and diff views) owned here. Its plan check estimated about 2,830 raw lines against a budget of 1,150, read at up to about 2,012. Two coordinator rulings set this ticket's scope, each a gitignored file in the main checkout under `docs/planning/work/_coordinator/`:
- ruling 1 for T95 (`2026-12-09-T95-ruling-1.txt`, SHA256 `ac3884a582a67ecc5ad12850649008ad1d6fe87c325255e4356e051682a632e3`): T95 keeps deliverable 0 (the package), deliverable 1 less the onboarding, and deliverable 7 (the policy files, ADR-368). It moves:
  - deliverable 2 (the call map and its refusal, AC2, REQ-DX-301), deliverable 3 (resume and unpark, AC3, REQ-DX-302) and the onboarding half of D-T93a-2 to T95a;
  - deliverable 4 (the session and diff views, AC4, REQ-DX-311 and -312, with the gap MAP-MS G1 ADR) and deliverable 5 (the install summary, AC5, REQ-DX-332) to T95b;
  - deliverable 6 (packaging and release admission, AC6, REQ-DX-328 and -309) to T95c.

  AC8's leg rows for each moved id go with its insert. D-T95-1 routes every moved item;
- ruling 2 for T95 (`2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`): the measured size is the size, and T95 closes as built.

U2 §3.1 proposes `createReferenceEngine(config: ReferenceConfig, deps: PublicBindings): Promise<Engine & Closable>`, as a pseudo-signature, "not implementation": the configuration carries references and a deployment profile, never a secret value; the bindings carry public factories or existing parts; after construction every surface uses only the engine and its client. `sdk` (ADR-296 to ADR-365) exports the round-1 composition, `createLiveCoreComposition`, with its host port, its supervisor's start order and its in-process engine, and the definitions' compiler, `compileDefinition`.

## Decision

1. **The package.** `packages/reference-agent` (`@heniochos/reference-agent`) is private at 0.1.0, ESM, `sideEffects: false`, with one typed entry over `dist/`, `engines.node` `>=24.15.0`, and the root LICENSE and NOTICE copied. It matches package-graph.csv row 47 (Surfaces, `core`, `composition`, C0, one edge `sdk`) in T85's peer-and-dev form: `peerDependencies` `@heniochos/sdk` `^0.17.0` and `devDependencies` `@heniochos/sdk` `workspace:*`. It declares no part and no third-party package: every part is reached through `sdk`'s namespaces. Row 47's TUI dependencies belong to T110's plain interactive surface. The offline install added only the package's importer to the lockfile (its `packages` and `snapshots` key sets unchanged), and `tooling/release-age/lock-times.json`'s `lockfileSha256` was refreshed. The abort release gate's module (`test/release-gates/abort.mjs`) lists no scenario: nothing here opens a stream of its own. The package has no `test/census.ts`, so the composition census lists it pending (`tooling/kits/census.mjs`); the contract gives it no census entry. It has no README: no licence, published-text or front-door check needs one, and the reference agent's docs page is T110's.
2. **The entry.** `createReferenceEngine(config: ReferenceConfig, bindings: ReferenceBindings): Promise<Result<ReferenceEngine, Refusal>>`. In order:
   - it validates the configuration (`contracts.validateConfig`, refusing `config_invalid` at `["config", …]`) and the four required bindings (`requireSeams`, refusing `seam_missing` at `["deps", name]`), constructing nothing on a refusal;
   - it compiles each shipped definition with `compileDefinition` and the host's implementation digests (decision 4);
   - it reads the host's policy files through `sdk`'s reader (ADR-368);
   - it constructs the composition (by default `createLiveCoreComposition`) with the configuration's deployment, scope and imported-secret names, and the bindings' host, transport, identity, run inputs, clock and ids, and starts it with the configuration's profile through the supervisor: custody, then the store, then the engine;
   - it answers the started engine. A started composition whose engine field refuses is drained at once, at the clock's present instant, and the refusal is answered.

   `ReferenceConfig` is I-JSON: `deployment`, `scope`, `profile` (a `heniochos/deployment@1` profile), `model` (`endpoint` and `model`, by reference) and optional `importedSecrets` (names only). `ReferenceBindings` extends `AmbientDeps` with `host` (the composition's host port: `createCompositionHost()` in production, injected readers in a test), `fetch`, `identity` (the host's `LocalIdentity`), `run` (each run's inputs no published data carries), and three optional members: `yaml` (ADR-368), `definitions` (default `{ coding: referenceCodingDefinition({ model }), conversation: referenceConversationDefinition({ model }) }`) and `createComposition`.
3. **A refusal is a value.** Every refusal is answered as `Result`'s error with its part's own registered code: `config_invalid`, `seam_missing`, compose's issue code at `["definitions", <tag>, …the issue's path]`, the layout's (`target_unsupported` at `["host", "platform"]` off macOS and Linux), the policy reader's (ADR-368), the composition's construction refusal, the supervisor's start refusal (unchanged, with its issues), or the engine field's. A part's construction refusal, thrown as `RefusedError`, is caught and answered; any other throw propagates. This is the one departure from U2 §3.1's pseudo-signature, which answers a bare `Engine & Closable`. No refusal code is added.
4. **The production compile (D-T76-3).** `compileDefinition` compiles with `production: true`, so a definition whose compaction sets the research-only `stateCarrier: "off"` is refused `research_only_refused` at `["definitions", "coding", "components", 2, "config", "stateCarrier"]` before any composition is built. The same plan compiles outside production through `compose.toPlan` (`test/entry.test.ts`).
5. **The started engine.** `ReferenceEngine` is the composition's one `Engine` (`call`, `bind`), with:
   - `scope`, the store scope the engine serves;
   - `definitions`, one `DefinitionEntry` per shipped definition, in order;
   - `commands`, the command tree;
   - `open(credential?)`, which binds the credential, or the owner's new auth session, as one in-process client and answers a `ReferenceConnection`: `client`, the generated `contractsEngine.engineClient` over that client's binding (the schema-defined Engine client), and `close()`, which drops the credential;
   - `close(deadline)`, the composition's drain: the engine, then the store, then custody.
6. **The command tree, and what T95a to T95c build on.** `src/commands.ts` exports:
   - `DefinitionEntry` (`key`, the tag the engine stores the definition under; `definition`; `cell`; `planDigest`; `settingsDigest`; `verified`, true when the plan stops on a validator; `components`, the published component list), and `definitionEntry(key, compiled)`, which reads one from a `CompiledPlan`;
   - `CommandNode` (`name`, `summary`, an optional `entry` on a leaf, `children`), `ROOT_COMMAND` (`"reference-agent"`; the published name stays open, spec :4074), `commandTree(entries)` and `commandAt(tree, path)`.

   The tree is frozen data: a `start` and a `definitions` branch, each with one leaf per definition, in order, each naming its entry. `commandAt` answers the node a path names, or `undefined`; an unknown path invents no refusal code. The tree calls nothing: binding a command to the engine's methods, and refusing a C1 flow `engine/feature_unavailable`, is T95a's call map. The tree is built from each definition's published component list, so the component list rebuilds the same plan by hand: each knob resolved, the configuration digest, each instance id over its domain, kind, slot, configuration digest and ordinal, the envelope from budget's resolver, and the plan digest over the behaviour projection (D-T22-1's published-list clause; `test/commands.test.ts`).

   The inserts build on these exports and on the fixture composition support in `test/support.ts`:
   - `world(label, readers?)`, a per-test root with a home, an environment object, a release root and a host port whose readers are all injected, instruction files read under the root only;
   - `reference(w, bindings?, config?)` and `started(w, bindings?)`, which build and start the reference engine over the real composition and its real sidecar child and drain it after the test;
   - `fakeComposition(refusal?, started?)`, a recording stand-in for the composition;
   - `bindings`, `localIdentity`, `policyPath`, `writePolicy`, `steppedClock`, `noTransport`, `filesUnder`, `later`, `tempRoot`, and `SCOPE`, `PROFILE`, `MODEL`, `CONFIG`, `FACTS` and `LATER`.
7. **Public exports only (AC1).** The source imports `@heniochos/sdk` and its own relative modules only, and no built-in. Two checks hold this:
   - the package's import scan (`test/scan.test.ts`), whose mutants (a part's entry point, an internal path, a path that leaves the package, a `node:` built-in, a dynamic import and a re-export) each fail;
   - T8's graph gate (`tooling/test/reference-agent-graph.test.mjs`), over row 47 and fixture packages: an internal-path import and a leaving-the-package import each give `deep-import`, a declared part edge `r0.edge-not-in-graph`, and the real package passes the per-package rules.
8. **REQ-DX-300 stamped whole.** Its parts are this ADR (the entry, the tree, the public-exports boundary) and ADR-368 (the policy files over `sdk`'s reader). Its LV-01 leg is D-T95-2 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases).

## Consequences

- Every later surface starts from one call that answers a typed refusal or a started engine, and reaches the engine only through the generated client. The headless client (T96) and the interactive surface (T110) share the configuration and bindings.
- A definition the production compile refuses never reaches the composition, and nothing starts.
- The tree carries no behaviour, so the call map (T95a) can bind and refuse commands without changing it. A leaf's entry gives the plan digest a run of it binds.
- The package carries no README, census module or packed form. The packed form is T95c's and the docs page T110's; the census reads the package pending.
- Returning `Result` rather than throwing differs from U2's pseudo-signature, and a surface must check `ok`.

## Alternatives considered

- **Throw `RefusedError`,** as the parts' factories do. Rejected: the entry joins several parts' refusals, the reader's and the supervisor's among them, which arrive as values. A value keeps each code and path as the part gave it.
- **Build the tree from the definitions' declarations,** not the compiled plans. Rejected: the published component list is what a run binds (instance ids and digests), and the contract's AC1 names it.
- **Compile with `compose.toPlan`.** Rejected: it does not compile for production, so a research-only knob would pass (D-T76-3).
- **Declare the parts the entry reaches** (contracts, deployment, authority, documents-yaml) as edges. Rejected: row 47 has one edge, `sdk`, and the graph gate refuses any other (`r0.edge-not-in-graph`, dev edges included).

## Revisit trigger

Reopen this decision when a surface needs a construction path `sdk` does not export, when the published component list changes form, when row 47 gains an edge, or when the reference agent's published name is settled (spec §13.3).
