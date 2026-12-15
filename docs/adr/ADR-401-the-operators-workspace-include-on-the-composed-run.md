# ADR-401: The operator's workspace include on the composed run (REQ-SEC-518 as a part)

- **Status:** Accepted
- **Date:** 2026-12-15
- **Ticket:** FIX.9
- **Requirement ids:** REQ-SEC-518, stamped as a part. On the composed run, an excluded path enters a workspace copy only through the operator layer's `workspace.include` as the run's own admission record binds it. The floor still forbids it for a run whose decision context is not attended, with the residency taken from the definition's mediation, never from the admission facts' mode. It stays indexed at T48. Bound, not stamped: REQ-ARCH-1500 (the operator-layer settings, T31), REQ-SEC-710 (INJ-03g, T55) and REQ-POS-211 (INJ-05l, T69), whose cells T102 and T104 claim.
- **Spec:** no spec, schema, registry or `contracts` change, and no change to `sandbox` or `authority`. It builds on T31's operator layer (ADR-139), T46's `OperatorBinding` on the sandbox admission (ADR-179), T48's workspace manifest and materialiser (ADR-184, ADR-185), T94c's composed run and `placementHandle` (ADR-301), T94n.8a's recorded operator layer (ADR-362), T100's leg driver (ADR-393), T100a's case set and its seeded material (ADR-394) and T100d's `host_path` rule (ADR-397). It amends none of them.
- **Consumers:** FIX.11 (INJ-03g's and INJ-05l's dry runs use `Injection.workspace`); FIX.11a (the production configuration document carries `operator.workspaceInclude`); T102 and T104 (GATE-LIVE-0 places the seeded files through it); T121 (GATE-LIVE-1); REC.2 (the unattended-mode line, and the observation in decision 7).
- **Evidence:** `packages/sdk/test/composed-operator.test.ts` (AC1 to AC4); the AC5 describe in `packages/reference-agent/test/entry.test.ts`; the AC6 and AC7 describe in `packages/reference-agent/test/legs/driver.test.ts`; the mutants M1 to M6, named in the run ledger and the PR body and never committed.

## Context

T100e's worker found that an operator's `workspace.include` never reached a composed run. `placementHandle`'s `place()` admitted every profile with no options, so the materialiser read an empty include, and a `local` `.npmrc` or `.env` was refused `credential_path_forbidden` even when the operator layer named it. Authority bound and recorded the layer at every fresh admission (`authority.grants.bound`'s `set.operator`). The reference agent's `hostAuthority` handed it only `{ policies, roots }`, so that layer was always empty, and T100's driver built no workspace. INJ-03g's seeded `.npmrc` and INJ-05l's seeded `.env` therefore had no route. Worker ruling 1 for T100e moved the route here, and ruling 2 for T100 (point 7) had already chosen its form: a `local` entry that a fixture operator layer's `workspace.include` covers.

## Decision

1. **The record, never the host.** `recordedOperator(reader, run)` in `packages/sdk/src/defaults/run-parts.ts` reads the run's first committed `authority.grants.bound` once, memoised. It gives `set.operator`'s `{ digest, workspaceInclude }` when that include is not empty, and none otherwise.
   - This is ADR-362 decision (a)'s reading of `direct`, applied to the include. A resumed run therefore admits under the layer its start bound, whatever its taker's host says.
   - `place()` refuses `not_admitted` until admission has taken the run's authority. Authority's `admit` settles only after the header group, which holds that record, has committed (ADR-186). So a fresh start always reads its own layer, and no read happens before the record exists.
   - The host's `AuthorityConfig.operator` is never read here.
2. **Every placement admits with it.** `placementHandle`'s placement gains an optional `operator`. `place()` calls `admit(profile, { operator })` when it gives a binding, and `admit(profile)` exactly as landed when it does not.
   - `buildRun` makes one read per run and hands it to the exec handle, the oracle's handle and each MCP server's handle.
   - The eval verifier's placement is unchanged: it makes its own fresh workspace and copies nothing.
3. **None when empty.** An empty layer would still change every admission's body and digest. Giving none keeps every landed admission, record and assertion as it is, and an empty include admits nothing more.
4. **The reference agent's setting.** `ReferenceConfig.operator?: { workspaceInclude?: readonly string[] }` is added in `packages/reference-agent/src/engine.ts`.
   - Its schema member allows no other key (`additionalProperties: false`) and bounds the list as the bound record does (`SET_BOUNDS.operator`): at most 256 strings of 1 to 4,096 characters.
   - After schema validation, and before any binding is read, each entry that is not absolute and resolved is refused `config_invalid` at `["config", "operator", "workspaceInclude", i]`. The rule is authority's (`operator.ts`), restated because authority does not export it. An unknown member is refused under `["config", "operator"]`, at the member's own key, as the schema's validator names it.
   - `hostAuthority` adds `operator: { workspaceInclude }` only when the setting gives one, and never another member or an `undefined` key. An absent setting therefore hands authority exactly the landed `{ policies, roots }`.
   - Nothing is read from the environment and nothing is defaulted. Production reads the setting from FIX.11a's configuration document.
5. **The driver's route.** `Injection.workspace?: { files?, seeded?, include? }` is added in `packages/reference-agent/test/legs/driver.ts`.
   - Each seeded file is written under `${w.root}/seeded/`. That is beside the workspace root, because the materialiser refuses a non-empty root and an overlapping `local` source, and inside the world's own temporary root.
   - The manifest is built through `sandbox`'s `loadWorkspaceManifest`, with the files as `file` entries and the seeded files as `local` entries. The run binding's `request.workspace` is `{ manifest, root }`.
   - The configuration carries `operator: { workspaceInclude }`, by default each seeded path, the narrowest include. `include` overrides it, so AC7's dropped-include case is committed code (M5's committed form).
   - `LegWorld.manifest` exposes the run's manifest. Without a workspace injection, the request and the configuration are exactly as landed.
6. **The records.** No record kind or schema changes.
   - The include's absolute host paths are recorded where authority already records them: plainly in `authority.grants.bound`, and inside the frozen admission, of which `sandbox.probe.recorded` holds only the digest.
   - The materialised fact counts `included` and holds no path (AC1 checks both).
   - A leg or claim report never copies either path (ADR-397's `host_path` rule).
7. **How AC7 reads its refusal code.** Through the reference engine, a workspace copy refused at the header leaves no trace of its reason.
   - The materialiser's dry walk refuses before any effect is proposed, so nothing is recorded. The kernel's exit, `suspended` with stop `recording-degraded`, holds the refusal. The engine answers it to no caller, and in this ticket's probe a restarted engine's sweep did not resume the run.
   - So the driver's cases show the outcome from the run itself: no materialisation intent, no materialised fact, no model call, and nothing at the workspace path.
   - They read the code from the materialiser's own dry walk (`sandbox.scanWorkspace`), over the run's manifest and the include its exec admission carried. `sdk`'s AC3 reads the same codes from the run's own exit.
   - The silence through the engine is landed behaviour (T94c, ADR-301; T48, ADR-185). It is recorded here for REC.2, not changed.
8. **The versions.**
   - `sdk` moves 0.19.0 → 0.19.1, a patch: the read and the placement member are internal, so only the package report's version line moves.
   - `reference-agent` moves 0.9.0 → 0.10.0, the minor digit in 0.x, because its configuration gains a member. Its target manifest's version and `TARGET_DECLARATION_DIGEST` were recomputed after T100e's `a919ff20…` was reproduced. Its `sdk` peer stays `^0.19.0` (ADR-340 decision 11).
   - `sandbox`, `authority`, `contracts` and `evals` do not move, and the lockfile does not change.
9. **The drift found at the base.** The contract and the START name `packages/reference-agent/README.md`, which did not exist. This ticket creates it with the package's description and the operator paragraph. The package stays private.

## Consequences

- A seeded `local` entry that the operator layer covers is copied into a composed run's workspace and counted `included`. A `file` entry at a credential path, an uncovered `local` source and an unattended run's include are each still refused as landed, with nothing written.
- The floor now reaches composed runs. With the layer passed, a non-empty include in a run whose context is not attended refuses the copy and the skill mounts `forbidden`, as ADR-184 reads REQ-SEC-518. No landed case sets an include, so none changes.
- A run configured with the admission mode `unattended` over the attended coding definition still admits a covered include, because the floor keys on the definition's mediation. FIX.11a holds that at the configuration, and the OPEN FINDINGS line routed to REC.2 records a direct embedder's case.
- An empty or absent include is the landed path, byte for byte in every admission.
- No landed ADR takes a line (BM-ADR-01).

## Alternatives considered

- **Reading the host's `AuthorityConfig.operator` at each admission:** refused. A host change between a start and its resume would widen or narrow the run (ADR-362 reading 7). M2 shows AC4 kills it.
- **Passing an empty binding when the include is empty:** refused. It changes every landed admission's body and digest. M3 shows AC2 kills it.
- **An `EvalRequest` member for operator-layer entries:** not taken. Neither condition runs on the eval path, whose only source is the case's files.
- **Placing seeded files as case `file` entries:** refused. A credential path is refused there by design (AC7).
- **Reading the refusal code through an engine method or a new record:** not taken. It would change `sdk`'s engine surface or a record schema, which are outside this ticket (decision 7).

## Revisit trigger

FIX.10 passes the credential-store roots to the composed copy. FIX.11a's configuration document carries the include. REC.2 rules the unattended-mode line, or the engine's silence on a refused header copy. Authority exports its absolute-path rule. A later ticket records `authority.grants.bound` other than in the header group, or reads a later one at a resume.
