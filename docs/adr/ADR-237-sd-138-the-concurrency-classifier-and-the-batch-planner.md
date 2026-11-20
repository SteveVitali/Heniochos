# ADR-237: SD-138, the concurrency classifier and the batch planner

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T68
- **Requirement ids:** REQ-KRN-418, REQ-POS-203, REQ-POS-404; SD-138; SD-180 (ADR-075's `CallConcurrency`) consumed
- **Spec:** §9.3 and §9.6; K3 §4.6

## Context

ADR-075 typed `CallConcurrency` as `shared` or `exclusive` with resource keys (`fs:`, `proc:`, `mcp:`, `browser:`, `*`, `*-read`). K3 §4.6 gives a per-call classifier that is never model-visible, and a planner over the execution envelope's `guards.maxParallelCalls`.

## Decision

- **The classifier.** The tool declares it as `execution.concurrency: { classify, version }`. The surface compiler reads only the model-facing core, so the classifier never reaches a declaration or the surface artifact. Its `version` is in the registry digest, and its function is not.
- **`classifyConcurrency`.** `EXCLUSIVE` (`exclusive` on `*`) when there is no classifier, an unknown tool, a foreign tool, a throw, or an answer outside `heniochos/call-concurrency@1`'s shape and key pattern. An unadmitted MCP tool is `exclusive` on `mcp:<server>` (K3 §7.7).
- **Conflict.** Two `shared` calls never conflict. Otherwise two calls conflict when either holds `*` or `*-read`, or when they share a key.
- **`planBatches(calls, cap)`.** It walks the calls in source order. A `shared` call joins the current batch when the batch holds no conflicting key and is under `cap`; any other call starts a new batch. Wait hints then split a batch before each hinted call. So the hinted plan refines the plain one, and a hint never merges or reflows two batches.
- **`runBatches`** runs batches in order, each batch's calls concurrently, and reports results in source order. `dispatchAll` answers rejections first, outside any batch, and plans only valid calls.
- **`startsEarly`** is true only for a `shared` classification. An unknown or unresolved tool has none, so it runs in sequence (REQ-POS-404).

## Consequences

- T69's built-ins declare their classifiers (`read`, `glob` and `grep` shared on `fs:`; `write` and `edit` exclusive on their paths; `shell` exclusive on `*` unless proved read-only).
- K1's C1 `admitToolBatch` may serialise the planned batches further, never parallelise them.
- Each call in a batch keeps its own decision and settle, so a batch is never one combined effect.

## Alternatives considered

- **Hints applied while walking.** Rejected: a hint then reflows later calls into batches they were not in, which merges calls the plain plan kept apart.
- **A whole-batch rule** (one unsafe call serialises the batch). Rejected: the per-call rule is K3's.

## Revisit trigger

Reopen this if any of these happens: a C1 placement adds a key family; `admitToolBatch` lands; or a provider's parallel-call capability needs a stricter cap.
