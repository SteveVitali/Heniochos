# ADR-227: The reference loops' "about 100 lines" is measured on formatted code, at 280 lines or fewer

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T65a
- **Requirement ids:** REQ-KRN-221, REQ-POS-1305 and REQ-KRN-124, cited and not stamped (T65a is a run-time insert)
- **Spec:** the three rows' "about 100 lines"; coordinator ruling 1, rule 1; LEDGER GATE DECISIONS of 2026-11-19: "Raise the bound" (04:21:46Z), "Raise the bound to 200" (04:52:35Z) and "Raise to 280, fix wording later (Recommended)" (07:16:22Z); ADR-099 (the bare loop)

## Context

REQ-KRN-221, REQ-POS-1305 and REQ-KRN-124 promise a bare reference loop of "about 100 lines". Two tests held the two reference loops to 110 lines or fewer:
- `packages/testkit/test/loop.test.ts` holds `packages/testkit/src/loop.ts`'s implementation span: the lines its top-level statements span, other than imports, interfaces and type aliases;
- `packages/budget/test/guard.test.ts` holds `packages/budget/test/hand-loop.ts`'s line count.

Both files were written in the dense style T65a removes. At 4352c97 the span was 94 and the hand loop 70 lines. Formatting at width 100 and the linter's automatic fixes expand them, so the 110 bound could not hold on formatted code. The operator first raised the bound to 160 and then to 200 on the drafter's estimate of about 190 lines. T65a's dry run then measured the formatted, fixed code: `loop.ts`'s span was 263 lines (257 after formatting alone), and `hand-loop.ts` 102 lines (88 after formatting alone), in each of the three dry runs. The operator then set the bound at 280.

## Decision

1. The "about 100 lines" of the three rows is measured on formatted, linted code, and the bound is **280** lines for both loops.
2. `packages/testkit/test/loop.test.ts` and `packages/budget/test/guard.test.ts` move their bound from 110 to 280 in one commit, which cites this ADR and the dry run's figures. Each test's measure is otherwise unchanged.
3. The spec's wording is the spec reconciliation's to settle (REC.2), under D-T65a-2.

## Consequences

- Both loops keep a fixed, tested ceiling, now on the code as the formatter and linter leave it. T65b and T65c fix findings inside both files, and the census records each file's findings and span, so the headroom under 280 is known before they start.
- The spec still reads "about 100 lines" until REC.2 settles it: an amendment that states the measure on formatted code, or an accepted reading recorded in its plan.

## Alternatives considered

- **Rewriting the loops to fit 200 or 110.** That is a refactor toward the guide's structural targets, which the operator kept out of T65a ("Style guide only"), and it would change ADR-099's reference adopter.
- **Measuring unformatted code.** That would hold the reference loops to a style the rest of the tree no longer uses.
- **Keeping 200.** The formatted span measured over it, and the operator chose 280 rather than a rewrite.

## Revisit trigger

- REC.2's disposition of the three rows.
- A change to either loop that brings it within 30 lines of the bound.
