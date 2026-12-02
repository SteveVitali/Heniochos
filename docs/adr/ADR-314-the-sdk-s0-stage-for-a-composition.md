# ADR-314: The `sdk` S0 stage for a composition

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94i
- **Requirement ids:** REQ-DX-110 (as a part). REQ-DX-330, the census, is not stamped: it is T94k's.
- **Spec:** §12.6 (REQ-DX-110), SD-048 (T19's kits), testkit's `STAGE_TABLE.sdk` (`packages/testkit/src/conformance.ts:101`: `{ stages: ["S0"], census: true }`). Builds on ADR-296 decision 3. Amends no decision.

## Context

`sdk`'s kit plan has two halves: the S0 stage and the census. T94 ruling 1 gave S0 to the eval insert, now T94i. The coordinator's ruling 2 for T94i (point 3) moved the census to T94k, since every shipped cell holds an `instructions` instance that counts no call before T94k compiles the instruction set. Worker ruling 1 for T94i (`docs/planning/work/_coordinator/2026-12-01-T94i-worker-ruling-1.txt`, SHA256 `28baa64f019dbe662719a7de94b2424418d53cc513005f7a3586394075fca114`) kept S0 here.

T19's runner has no path for a composition's S0:
- testkit's `runStandalone` refuses a composition (`refuseComposition`, `packages/testkit/src/kit.ts:258–270`);
- krn-221's `partsOf` skips one (`tooling/kits/standalone.mjs:67–76`).

The S0 T19 runs for a part is `staticStage` (`tooling/kits/standalone.mjs:79–`): the part's packages' AdoptionGraph findings (`packageFindings`, `tooling/graph/gate.mjs:391–405`) and their core-import findings. Nothing in it is part-specific.

## Decision

1. **`sdk`'s S0 is `staticStage` over `sdk`'s one package,** with its graph row (52), as `partsOf` would give a part's members. `tooling/test/sdk-s0.test.mjs` holds it:
   - over the real tree, `partsOf` does not list `sdk`, and `staticStage` reads `s0.static-isolation` passed;
   - over a workspace fixture whose `sdk` source re-exports `@heniochos/server` (a composition outside row 52's edges) and declares it, every assertion fails, at a location under `packages/sdk/`.
2. **No runner change.** `tooling/kits/` and `tooling/graph/` are unchanged, as deliverable 6 requires. S0 for a composition is a test over the existing stage, not a new kit path.
3. **The census is T94k's.** krn-224 still reads `sdk` as pending, until T94k converts it.

## Consequences

- LV-11's graph gate already runs the same per-package findings over `sdk` (`packageFindings` over every member, `gate.mjs:391–405`). So the S0 test restates, for a composition, what the gate holds for the whole tree. That is the reading recorded for REC.2: S0 for a composition is the graph gate's per-package check, scoped to one package.
- The real-tree case reads the workspace's graph inputs once and takes about 6 s, under the 30 s whole-tree threshold, so it is not on `tooling/test/whole-tree.mjs`'s closed list.
- No kit file exists for `sdk`: `packages/sdk/test/census.ts` is T94k's.

## Alternatives considered

- **Teaching `partsOf` or testkit's runner to run a composition's S0.** That changes `tooling/kits/` or testkit's `src`, both of which deliverable 6 forbids. The stage needs no runner change to hold.
- **Moving S0 to T94k with the census** (the plan check's proposed cut). Worker ruling 1 for T94i did not take it: it saves too little, and S0 shares no code with the census.

## Revisit trigger

- T94k lands `sdk`'s census, and krn-221 or testkit gains a composition path that runs S0 itself; or REC.2 reads S0 for a composition otherwise.
- The marks for REC.2 are listed in DEFERRALS row D-T94i-1.
