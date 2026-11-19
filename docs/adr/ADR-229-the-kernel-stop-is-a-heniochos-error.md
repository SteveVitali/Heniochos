# ADR-229: The kernel's drive stop is a HeniochosError

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T65c
- **Requirement ids:** none stamped (a run-time insert). Related: REQ-DX-127, REQ-PLAT-411
- **Spec:** T65c's contract and its amendment note of 2026-11-19 (the `Stop` fix is a design change recorded in an ADR); coordinator ruling 1, rule 4 (the correctness class is fixed, never disabled); ADR-013 (the error family); ADR-226 (the rule set); ADR-228 (authority's `OpaqueInput`, the same rule's first fix)

## Context

T65a's census found 43 `@typescript-eslint/only-throw-error` sites in `packages/kernel/src/kernel.ts`. Each throws the kernel's internal `Stop`, a plain class that is not an `Error`. The drive throws a `Stop` to unwind from any depth of a turn, a step, a tool batch or an approval wait. A `Stop` carries one of four exits: a terminal outcome with the drafts recorded before it, a driver stop, a durable approval wait, or a cancellation to drain.

- Every `Stop` is caught inside the kernel: by the drive's own `catch`, which turns it into the run's exit, and by the model stream's `catch`, which rethrows it. No `Stop` reaches a caller, a seam or a part.
- Only `instanceof Stop` tells a `Stop` from any other throw. No catch in the kernel reads an error's class, code or name. The one helper that names an error's class, `seams.ts`'s `errorClass`, sees only what a host seam throws, and a `Stop` is never thrown into a seam.
- `Stop` values are also used without being thrown. `ended(…)` builds one, `cancelling()` returns one, and `close` reads its exit.
- REQ-PLAT-411's release gate (`checkErrorBrands`) admits no error class outside `HeniochosError`'s family. T65b's first fix for authority, `extends Error`, failed it (ADR-228).

## Decision

1. **`Stop` extends `HeniochosError`,** with the code `kernel/stop` and a fixed message that carries no content ("the run's drive stopped"). It keeps its one `exit` field, so it is itself the `HeniochosError` subclass that carries the stop.
2. **Nothing else about the drive changes.** Every throw site, every `instanceof Stop` test, the shared `CANCEL` stop and every exit the drive maps stay as they were.
3. **The drive's body becomes a nested `drive()` function,** called as `return await drive()` inside the same `try`. This keeps four of the `max-depth` findings within depth 4 without moving any statement. For the same rule, the request record's commit before the next pull is a named local function, `requested`.

## Consequences

- The 43 sites meet `only-throw-error` with no directive, and the change sits in the class header.
- No public API, record or kernel behaviour changes. `Stop` is not exported: the kernel's API report, `api:check` and `semver` show no change. `checkErrorBrands` over the tree has no finding, still 17 packages and 33 codes, because the code reaches `HeniochosError` through `super`, not a `new` expression. The kernel suite passes unchanged, 211 of 211.
- A `Stop` now captures a stack when it is built. That happens once per run's end, and once at module load for `CANCEL`. Building an object at import does no I/O, so it is not an import-time effect.
- If a `Stop` ever escaped, it would arrive as a `HeniochosError` with the code `kernel/stop`, not as a plain object. No path lets one escape today.

## Alternatives considered

- **A separate carrier, `class Stopped extends HeniochosError { stop: Stop }`, as authority's `OpaqueInput` is (ADR-228).** Every one of the 43 throw sites and all three catches would change, for no gain. Authority needed a carrier because its `Opaque` is a parser result returned as data, and `Opaque`'s own `cause` field would collide with `Error`'s `cause`. `Stop`'s one field is `exit`, which collides with nothing.
- **`Stop extends Error`.** This fails REQ-PLAT-411's family gate, as it did for T65b.
- **No exceptions: every step returns its stop, and each caller checks and returns it.** That would rewrite the drive's control flow across the loop, the model step, the tool batch and the approval wait, a behaviour risk far outside a lint ticket.
- **43 directives.** The correctness class may not be disabled (coordinator ruling 1, rule 4).

## Revisit trigger

- A `Stop` must cross the kernel boundary, for example a seam that is handed a callback that may stop the run, or a code path that reads an error's code. Then `kernel/stop` becomes visible to callers and needs its own documented meaning.
- The drive moves to returned stop values for another reason.
