# ADR-344: The crashed kit child's cap asserted as the time left

- **Status:** Accepted
- **Date:** 2026-12-05
- **Ticket:** T94n.2b (a separate `test(tooling)` commit by worker ruling 4, outside T94n.2b's budget)
- **Requirement ids:** none stamped. It corrects one assertion of a `tooling` test case in `tooling/test/standalone.test.mjs`.
- **Spec:** none changed. It reads ADR-266 (a crashed kit child names its cause) with ADR-273 decision 3 (one deadline per kit, each child under what is left; its cause's `cap` that child's own timeout). ADR-341 is the same reading's first record.

## Context

ADR-266's case "names the exit status of a child that exits with no report, and carries none of its output" (`tooling/test/standalone.test.mjs`, `:363–368` at T94n.2b's base) asserted the crashed child's cause as `{ code: null, signal: null, status: 3, cap: KIT_CHILD_TIMEOUT_MS }`.

Since ADR-273, `runChildren` gives each child what is left of the kit's one deadline (`tooling/kits/standalone.mjs:329`), and the cause's `cap` is that child's own timeout:
- the time left is `Math.max(1, cap - Math.round(performance.now() - started))`;
- so a child spawned half a millisecond or more after `started` records `299999` or less.

The landed `kit-shards.test.mjs:163` already asserts the same field as at most `KIT_CHILD_TIMEOUT_MS`.

**What happened.** In T94n.2b's gate run 1 (2026-12-04), LV-11's `plat-100` rerun of the Node v26.13.0 line failed this case alone, at `standalone.test.mjs:363:23`, with `- "cap": 300000` against `+ "cap": 299999`. The matrix's own runs of the same file had passed on both lines. Swap was 13.9 to 17.0 GB in use during that gate. T94n.2b changes no `tooling` file, and the case's path reaches none of its change.

**The coordinator's worker ruling 4 for T94n.2b** (`docs/planning/work/_coordinator/2026-12-04-T94n.2b-worker-ruling-4.txt`, SHA256 `5e342f2418d885db946ebe72a10934f54b8d54c04e759586016f593b9fdd7f92`), point 2, rules this a load flake in a landed test. It is corrected in one `test(tooling)` commit with its own ADR, under addendum 23's standing reading.

**That reading** is addendum 23, item 35: `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 `f114b5a7fd5d756f31586deb3f152d6ee4d2d302ebd4d9e7c65d334762579c92` at this commit. The file is append-only, and ADR-341 cited it before addendum 24 was added. In the option the operator chose, the reading is, verbatim: "I'll apply the same reading if another wall-clock bound misses only under swap."

## Decision

1. **The assertion.** The case no longer asserts `cap` inside its `toMatchObject`. It asserts that `r.cause.cap` is:
   - at most `KIT_CHILD_TIMEOUT_MS`, the kit's cap, which a child's time left never exceeds;
   - greater than `KIT_CHILD_TIMEOUT_MS - 10_000`, so a cap from another constant still fails.
2. **Everything else stays.** The case keeps:
   - its `code`, `signal` and `status` (`null`, `null`, `3`);
   - the cause's key set, `cap` among them;
   - that its output carries none of the child's;
   - its message check.
3. **Nothing else changes.** No other `tooling` file, bound, cap or case changes, and nothing in `tooling/kits/`. `KIT_CHILD_TIMEOUT_MS` stays 300,000 ms, and no package version or API report moves.

## Consequences

- A crashed kit child spawned after its deadline's start no longer fails this case. Its cause still names its cap, its status and its time.
- A cause carrying the wrong cap still fails: one past the kit's cap, or one 10 s or more short of it.

## Alternatives considered

- **Pin `started` to the spawn in `runChildren`.** Rejected: that is a `tooling/kits` change, and worker ruling 4 allows no `tooling` change beyond this case.
- **Drop the `cap` check.** Rejected: ADR-266's cause must name its cap, and the key-set check alone would not catch a wrong value.

## Revisit trigger

- A change to `runChildren`'s deadline (ADR-273) or to the cause's fields (ADR-266).
- This case failing on `cap` again.
