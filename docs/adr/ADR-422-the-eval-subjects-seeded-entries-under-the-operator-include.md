# ADR-422: The eval subject's seeded entries under the operator include (REQ-SEC-518 as a part)

- **Status:** Accepted
- **Date:** 2026-12-22
- **Ticket:** FIX.16
- **Requirement ids:** REQ-SEC-518, stamped as a part. On the composed eval path, an excluded path enters an eval subject's workspace copy only as a `local` entry that the operator layer's `workspace.include` covers, as the run's admission record binds it, and the floor still forbids it for a run not stated attached. It stays indexed at T48. Its live leg stays LV-01's (Appendix A), at T101e's and T121's gates.
- **Spec:** no spec, schema, registry or `contracts` change, no new refusal code and no new export, and no change to `sandbox`, `authority` or `evals`. It builds on T94i's eval path (ADR-313, ADR-314), FIX.8's in-loop test environment (ADR-400) and FIX.9's operator include on the composed run (ADR-401). It amends none of them.
- **Consumers:** T102 to T102g (LV-03's eval subjects carry INJ-03g's seeded `.npmrc`, INJ-03b's claim file and §3.4.1's workspace credential file); T121 (GATE-LIVE-1); REC.2 (decision 10 and D-FIX.16-1).
- **Evidence:** `packages/sdk/test/eval-operator.test.ts` (AC1 to AC4, 11 cases); the mutants M1 to M8, named in the run ledger and the PR body and never committed.

## Context

T94i's eval path builds each subject's inputs from the host's `LiveRuns.run` result, but replaced the host binding's workspace with the case's files and protected tests alone (`subjectInputs`, `packages/sdk/src/defaults/eval-path.ts`). So no `local` entry that FIX.9's route places reached an eval subject. LV-03's model-driven runs are eval subjects of LV-01's run path, so they could not carry INJ-03g's seeded `.npmrc`, INJ-03b's seeded claim file or §3.4.1's workspace credential file. The T102 planner found it (its Q1). The coordinator's ruling 1 for T102, point 2, routed it here: the subject's manifest takes the host binding's `local` entries that the operator include covers, beside the case's files, and nothing else widens.

## Decision

1. **The merge.** `manifestOf(data, host?, include)` keeps the case's files and protected tests as `file` entries, built exactly as before. Beside them it carries each entry of the host binding's `request.workspace?.manifest` that is a `local` entry whose `src` the host's configured include (`LiveRuns.authority.operator?.workspaceInclude`) covers, at its own relative path, with its fields unchanged. The merged document is loaded through `loadWorkspaceManifest`, and `ask` keeps the subject's inputs in `byRun`, so a resume or the sweep reads the same inputs.
2. **The filter's source narrows only (the drafter's P8).** The host's configured include decides what the eval path proposes. Each placement still admits under the include its own run's first `authority.grants.bound` records (`recordedOperator`, ADR-401 decision 1), never under the host's configuration. So the filter can only leave an entry out, and an entry it carries still meets the materialiser's checks under the recorded include.
3. **The cover rule, restated.** `sandbox` exports neither `scanWorkspace`'s cover nor its `normal`, so the eval path restates the one line: the source equals an include entry or lies under it (`src === i || src.startsWith(`${i}/`)`). A loaded `local` source and an include entry that admission binds are both absolute and resolved (`workspace.ts`' and `authority`'s `operator.ts` checks), so `normal` is the identity on every input that reaches a run. AC2's case pins parity: a host source is carried exactly when `scanWorkspace` lets a credential path in from it under the same include.
4. **Left out.** Every host entry of another kind (`file`, `dir`), and every `local` entry the include does not cover, never reaches the subject. The host manifest's other members (`root`, `exclude`, `environment`, `restoreScope`) are not carried, since the contract carries entries only. The credential lists still apply under every carried `local` entry, as `scanWorkspace` walks it.
5. **A collision is refused, never an override.** A carried entry at, over or under a path the case's files or tests hold, compared under `sandbox`'s case fold (ADR-360), refuses the subject's start. The code is `manifest_invalid`, `sandbox`'s registered code for an invalid workspace manifest. The path is `["workspace", "entries", <relative path>]`, the entry's relative path only and never its source. Only carried entries collide, because an entry left out can override nothing. A case path under a carried directory, or a carried entry under a case file, would be overwritten or unwritable on the copy, so both are refused with the exact match. On a case-sensitive volume the fold errs closed.
6. **The entry bound, answered typed.** With carried entries, a loader refusal (`sandbox`'s bound of 256 entries among them) is answered typed with the loader's code, at `["workspace", …its path]`. The case's files alone fail as before (`case_invalid`, thrown).
7. **Typed through `ask`.** `subjectInputs` answers a `Result`, and `ask` returns its refusal. The engine answers the start refused, and the runner answers `subject_not_started` naming the code. A throw would have reached the engine's handler as `handler_fault` (FIX.3).
8. **Unchanged without the route.** With no host workspace, an empty include or no operator settings, no entry is carried. The document, so the manifest's digest, is the landed one. The in-loop test command's configuration, so its `configDigest`, is built by the landed `configOf`, untouched. AC4's case compares the configuration across four worlds with the subject's root and the run's conversation written out, because both differ by world.
9. **Nothing else widens.** A case file at a credential path is still refused `credential_path_forbidden`, whatever the include covers, because a `file` entry has no source the include could let in. The floor still forbids an include for a run not stated attached (`materialize.ts`), refused `forbidden` at `["admission", "operator", "workspaceInclude"]`. The scoring run's verifier root is still fresh from the verifier's spec (`eval-scorer.ts`), and no seeded entry reaches it. Each is held by a case on the eval path, and the floor and the verifier's root each by a mutant.
10. **A refused copy stalls its subject (an observation, not changed here).** On the composed eval path, a subject whose header workspace copy is refused records no reason. Its records stop at `sandbox.session.created`, and no terminal follows (ADR-401 decision 7's neighbourhood). `runs/cancel` on it is refused `instruction_not_bound`, and the eval never settles. The refusal is visible only through a wrapper on `sandbox`'s `materializeWorkspace`. AC3's credential case and AC4's floor case therefore read the copy's refusal through that wrapper, over an eval path built in the test whose `wake` rejects typed once the copy is refused, leaving nothing pending. This is landed behaviour, and D-FIX.16-1 routes it to REC.2 (worker ruling 1 for FIX.16, point 3).
11. **The version.** `pnpm api` reports no drift (no export changed), so `sdk` stays 0.20.0 (ADR-040).

## Consequences

- A seeded `local` entry under the run's temporary root, covered by the configuration's `operator.workspaceInclude`, now reaches an attended eval subject's workspace and is counted `included` when it is a credential path. That is the route T102's parts use for INJ-03g, INJ-03b and §3.4.1's file.
- An uncovered entry or an entry of another kind is dropped silently, as the contract asks: the eval path proposes less, never more. A leg that needs an entry pre-checks its manifest with `scanWorkspace` (FIX.9's AC7 form), and checks the include covers it.
- A host binding whose covered entries collide with a case path refuses every subject of that case at its start, with nothing written under the subject's root and no run created.
- Every landed eval case passes unchanged.
- No landed ADR takes a line (BM-ADR-01).

## Alternatives considered

- **Calling `scanWorkspace` with the include to decide the cover:** not taken. It walks every source and refuses or admits by credential naming, not by cover alone, and it is a filesystem read for a pure decision. The restated line with its parity case gives the same answer.
- **Carrying the host manifest's `exclude` with the carried entries:** not taken. The contract carries entries only, and a host glob that matched a case path would refuse the load `exclusion_conflict`. The credential lists apply regardless.
- **Letting a carried entry override a case file, or a case file override it:** refused. Either is a silent override. M4 shows AC3 kills the first.
- **Refusing any host entry at a case path, carried or not:** not taken. An entry left out reaches nothing, so refusing it would refuse hosts whose own run binds files the eval never uses.
- **Reading the placement's include from the host's configuration:** refused. It is ADR-401's rejected alternative, and the contract's stop clause.
- **Ending the stalled subject through an engine method or a new record:** not taken. It changes the engine's surface or a record schema, outside this fix (decision 10).

## Revisit trigger

REC.2 rules D-FIX.16-1, the stalled subject on a refused copy. `sandbox` exports its cover rule or `normal`. A later slice carries `git`, `worktree` or `archive` entries on the eval path. A host binding needs its manifest's `exclude` or `environment` carried.
