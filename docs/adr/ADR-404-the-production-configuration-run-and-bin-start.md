# ADR-404: The production configuration, the production run, and the bin's start

- **Status:** Accepted
- **Date:** 2026-12-16
- **Ticket:** FIX.11a
- **Requirement ids:** none stamped. Bound: REQ-SEC-518 (the operator's include is never admitted in an unattended run), REQ-PLAT-508 (the C0 bootstrap through the trusted local host, which FIX.11's identity serves), and REQ-DX-317 and REQ-DX-320 (the headless client's start and its process handling). T105 claims the packed `bin`'s cells live.
- **Spec:** no spec text changes, and no schema or registry entry. It builds on ADR-301 (the composed run's request and seams), ADR-311 (the engine's `LiveRuns`), ADR-373 (the target manifest and its digest), ADR-375 to ADR-377 (the headless client's request, run path and live controls), ADR-399 (the shipped `bin` and its start refusal), ADR-401 (the operator's include) and ADR-403 (the installation record, `operatorFile` and `productionIdentity`), and amends none of them (BM-ADR-01).
- **Consumers:** T105 (the packed `bin` over the production composition, with the document and the installation record under a scratch home); REC.2 (a direct `sdk` embedder's own `run`, which FIX.9's OPEN FINDINGS line holds).
- **Evidence:** `packages/reference-agent/test/production.test.ts` (AC1 to AC4); `packages/reference-agent/test/headless-bin.test.ts` (AC4 as a process, and T100e's start refusal, unchanged); `tooling/test/scripted-slot.test.mjs` (AC5); mutants M1 to M5, named in the run ledger and the PR body and never committed.

## Context

T100e's `bin` (ADR-399) hands the shipped binding, `runHeadlessProcess`, only the host's `fetch`, so its start refuses `config_invalid` at `["bindings", "identity"]`. No configuration document existed, and nothing built a production `LiveRuns.run(launch)`. FIX.11 gave the identity over an installation record and the host port's `operatorFile`, an owner-only, bounded JSON reader in the layout's `trust/` directory.

The sandbox's include floor keys on residency, which it reads from the definition's mediation; the admission mode reaches only authority's admission facts. So a run admitted `unattended` over the attended coding definition would still admit a covered include (review A of FIX.9's insert, finding 1).

## Decision

1. **The document** is `reference-agent.json` in the layout's `trust/` (`deployment.defaultLayout(host.facts()).trust`), beside the operator policy file. The name sets it apart from the policy layers that `readPolicyFiles` reads, and from FIX.11's `installation.json`.
   - **The read** happens once per start, through `host.operatorFile(layout, "reference-agent.json", 65_536)`. FIX.11's reader checks `trust/` on its `lstat` and the file on the open handle's `fstat`, reads at most 65,536 bytes (one more is read so that a larger file is refused), decodes fatal UTF-8 and parses with no reviver. `src/production.ts` holds no read of its own.
   - **Absent** (`undefined`, for `ENOENT` only), the configuration is handed on unchanged, so T100e's refusal stands exactly.
   - **The refusals** are `config_invalid`. A malformed file is refused at `["config"]`. A link, a file that is not regular, a file that is not the process's uid's or that its group or others can reach, or a `trust/` that fails the directory check, is refused at `["config", "mode"]`. A member that fails the schema is refused at `validateConfig`'s path. The layout's and the host port's other refusals pass through.
   - **No path** comes from argv or the environment, and no member is defaulted.
2. **`ReferenceConfig.runs`** holds `limits`, `workspace`, `admission` (`mode`, `channel`), `capabilities` and `tariff`. `CONFIG_SCHEMA` closes it (`additionalProperties: false`, every member required), and closes `admission` with `mode` one of `interactive` and `unattended` and `channel` a boolean. `limits`, `tariff` and each capability record stay open objects, which the run's own start checks, as `scope` and `profile` stay open.
3. **The configuration check** is `checkedConfig` in `engine.ts`: `validateConfig`, FIX.9's include check, then REQ-SEC-518's floor at configuration. A non-empty `operator.workspaceInclude` with `runs.admission.mode: "unattended"` is refused `config_invalid` at `["config", "runs", "admission", "mode"]`. It runs in the `bin`'s start, before any binding is built, and in `createReferenceEngine`'s configuration step, before any binding is called. The production `run` takes its admission facts from `runs.admission` alone, and a resume or the sweep reopens the start's recorded mode, so the check holds the floor for every run the `bin` drives. Neither landed floor changes.
4. **`productionRun(config)`**, exported, answers the `LiveRuns["run"]` binding.
   - **The request:** `limits`; the placement `{ id: "exec-reference-agent", workspace: [runs.workspace] }`; and the admission facts `{ mode, channel }` from `runs.admission`, with the launch's `principal` and `writableRoots: [runs.workspace]`.
   - **The seams:** `model: { endpoint: config.model.endpoint, capabilities: runs.capabilities }`, `tariff: () => runs.tariff`, and `decisions: {}`.
   - **Nothing else:** no model wrapper, and no `sandbox`, so the composition's own sandbox places the run.
   - **Its refusals,** at build time: `["config", "runs"]` with no `runs`; the member's path for a missing member; and `["config", "runs", "workspace"]` for a workspace that is not absolute and resolved (FIX.9's rule). Every other value is refused by the run's own start codes.
5. **The start is reached through the shipped binding.** `runHeadlessProcess`'s start (`headless-entry.ts`) calls `configuredStart(host, configuration)` (`src/production.ts`, not exported) whenever the configuration hands no `config`, as the `bin`'s does.
   - **With a document,** it checks the document, builds the production `run`, then FIX.11's `productionIdentity`, and hands both, with the configuration's `fetch`, to `createReferenceEngine`.
   - **Partly configured:** with no `runs`, the run builder refuses at `["config", "runs"]` before the identity is built. With no `operator.designation`, the identity refuses at `["config", "operator", "designation"]` before the installation record is read or written.
   - **The `bin` file and T100e's static check are unchanged,** since the `bin` still calls only the binding over `createReferenceEngine` and `createCompositionHost()`. An embedder that hands its own `config` reads no document, so T100e's binding cases are unchanged.
6. **The version:** `reference-agent` 0.11.0 → 0.12.0. The landed `TARGET_DECLARATION_DIGEST` (`sha256:b6b959e5…`) was reproduced first, then recomputed as `sha256:f93d71bd…` for the new version.

## Consequences

- A configured installation's `bin` starts the production composition, and T105 can run it with the document and the installation record under a scratch home.
- The unconfigured `bin` now makes the layout's owner-only directories under its home before it refuses (the host port's `operatorFile`, as for the record), and a `trust/` that was loosened by hand is refused at `["config", "mode"]` instead of at `["bindings", "identity"]`.
- On a host the C0 layout does not serve, the unconfigured `bin` answers the layout's refusal (exit 3), not T100e's.
- The `bin`'s header comment still reads as T100e left it, since the contract keeps the file unchanged. The README and this record describe the start as it now stands.
- `headless-entry.ts` changes where the contract's "reached through the shipped binding" requires it, by one call and its doc lines. No other landed source changes meaning.
- A direct `sdk` embedder's own `run` sets its own admission facts, which no configuration check sees. That stays FIX.9's OPEN FINDINGS line for REC.2.

## Alternatives considered

- **The workspace from the process's working directory:** refused. ADR-375 decision 1 makes the host's `run` binding the workspace's source, and a configured path reads no ambient state.
- **A default admission mode:** refused. A headless start has no terminal, so the operator chooses attended or unattended.
- **A reader in `reference-agent`:** refused. Its source may import no built-in and parse no text (`scan.test.ts`), so FIX.11's host port reads the document.
- **Reading the document in the `bin` file:** refused. The `bin` would gain calls that T100e's static check refuses, and its check would need a converted case.
- **Building the identity before the run:** refused. A document without `runs` would write the installation record before its refusal.
- **Checking the unattended floor in `productionRun`:** refused. The run builder answers one binding, and the check belongs where the configuration is read, in both of its readers.

## Revisit trigger

- A second part reads a document in `trust/`, or the document gains a member that is not `ReferenceConfig`'s.
- The sandbox's include floor keys on the admission mode, so the configuration check becomes redundant.
- A headless start gains a terminal channel, or the operator asks for a per-request workspace (U2 §5.1's "cwd/workspace binding").
- T105 finds that the packed `bin` needs a member the document does not carry.
