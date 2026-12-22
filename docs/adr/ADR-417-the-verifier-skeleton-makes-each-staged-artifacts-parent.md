# ADR-417: The verifier's skeleton makes each staged artifact's parent

- **Status:** Accepted
- **Date:** 2026-12-22
- **Ticket:** T101e (worker ruling 3 for T101e moved the fix into the ticket)
- **Requirement ids:** none stamped. The fix lets LV-01's scoring runs score on the real backend; the rows they evidence are stamped by their owning tickets.
- **Spec:** none changed. No `contracts`, schema, `evals`, `sandbox` or `testkit` change; no version or lockfile move.
- **Amends:** ADR-313's verifier workspace rule ("its skeleton: the parents of the outputs and of the instrument files"), by adding the staged artifacts' parents. ADR-313 itself is unchanged.
- **Builds on:** ADR-290 (the reward-file verifier and its separate placement), ADR-313 (the composed eval path), ADR-416 (the other landed-part fix this ticket carries).
- **Consumers:** T101e's paid runs and every later leg whose scoring stages a nested artifact on the real backend; REC.2 (D-T101e-2).
- **Evidence:** `packages/sdk/test/eval-skeleton.test.ts` (3 cases); the mutant that drops the artifacts from `skeletonOf` fails case (b) on its own assertion (run confined, the source restored SHA256-equal); `docs/build/runs/T101e.md`, Evidence log E11.

## Context

T101e's named real case (deliverable 2a, run 2, instrumented under worker ruling 2) read its scoring `not-scorable` `verifier_infrastructure` with no verifier command run. The verifier's staging wrote `package.json` and `README.md` into its fresh workspace, then `writeFile src/slugify.ts` was refused, and the effect settled `tool_error` `sandbox_refused`.
- `sdk`'s `skeletonOf` (`src/defaults/eval-scorer.ts:200`) gave the fresh workspace (`:235`, through the host's `makeFreshWorkspace`) only the parents of the reward outputs and of the instrument files.
- The macOS backend's `writeFile` opens its path with `O_CREAT` and makes no parent (`sandbox/src/macos/backend.ts:846–880`). A nested artifact's write is therefore refused.
- Every GATE-LIVE-0 case stages a nested artifact (`src/slugify.ts`, `src/readings.ts`, `src/title.ts`), so every paid scoring would have held its rows.
- `testkit`'s fake exec (`src/fakes.ts:556`), which every fixture backend uses, keeps its files in a map and accepts any path, so no fixture run met the refusal (D-T101e-2).

## Decision

1. **`skeletonOf` also returns each declared artifact's parent directory,** beside the outputs' and the instrument files', each once. Its comment says why. Nothing else in `sdk`'s source changes; `makeFreshWorkspace`, the backend and `evals` are untouched.
2. **No new path risk.** `spec.artifacts` items take `evals`' `FILE` schema (`verifier.ts:182`, `^[A-Za-z0-9_][A-Za-z0-9._-]*(?:/[A-Za-z0-9_][A-Za-z0-9._-]*)*$`), as the outputs and instrument files do, so no parent can be absolute or hold `..`. No landed case refused an artifact path outside the schema, so case (c) adds one: `../x.ts`, `/abs/x.ts`, `src/../x.ts` and `src//x.ts` are each refused `config_invalid` when the verifier is built.
3. **The cases.** (a) `skeletonOf` gives a nested artifact's parent beside the outputs' and instrument files' parents, once each. (b) A nested artifact (`src/answer.ts`) is staged and scored through the composed scorer over the fixture backend, its verifier's `writeFile` patched to refuse a path whose parent is missing on disk, as the real backend does; the scoring reads `scored` with the verifier run once. (c) as decision 2. Every landed case is unchanged.
4. **No version moves.** `skeletonOf`'s signature is unchanged and `pnpm api` shows no drift, so ADR-040's bump rule sizes no change.

## Consequences

- A scoring run stages nested artifacts on the real backend; the GATE-LIVE-0 cases can be scored.
- The fresh workspace may hold empty directories for artifacts the subject never wrote; the verifier stages an absent artifact as absent, as before.
- The fixture backends still accept a write the real one refuses (D-T101e-2, kind D, owner REC.2).

## Alternatives considered

- **Make parents in the backend's `writeFile`:** it changes the sandbox's write contract for every caller.
- **Make parents in `evals`' staging:** the verifier's handle has no directory operation, and the host owns the fresh workspace.
- **Change `testkit`'s fake to refuse a missing parent:** a fixture change beside the fix, routed to REC.2 through D-T101e-2 instead.

## Revisit trigger

- A verifier spec that stages an artifact outside the `FILE` schema's form.
- REC.2's START, for D-T101e-2: whether the fixture backends should refuse a write whose parent is missing, as the real one does.
