# ADR-315: The scoring run's guard for the verifier's two commands

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94i
- **Requirement ids:** none stamped; REQ-DX-110 as a part, as ADR-313. Bound: REQ-EVAL-527 (T91), the verifier's own effect.
- **Spec:** E3:463 rule 1 (the clear, then the protected test); SD-114, REQ-SEC-202 (the authorization guard). Amends ADR-313 decision 12 ("One permit, two commands"), by worker ruling 2 for T94i. ADR-313 is otherwise unchanged.

## Context

The verifier's one effect runs two commands under one single-use permit: the clear, then the protected test (E3:463 rule 1). Its one requirement declares both commands. ADR-313 decision 12, as landed at 24ac286, said the scoring sandbox's guard serves that permit for the two, "consumed by the first, it passes the second unchanged".

The code returned null for the dispatching authorization's second use without calling the guard. So that use skipped all of authority's guard checks (`authority/src/point.ts`): absent, forged (never minted for its effect), mismatched (the call's effect, run or args), and reused. No case showed a mismatched second use, or a third use refused.

Worker ruling 2 for T94i (`docs/planning/work/_coordinator/2026-12-01-T94i-worker-ruling-2.txt`, SHA256 `b5f1f49ccc7870376154871a38f413064afd9d2560fd68a2ff91491c300b8208`) ruled that only consumption is relaxed, and only once. The relaxation must be exactly as narrow as E3:463 rule 1 needs.

## Decision

1. **`verifierGuard`** (`sdk/src/defaults/eval-scorer.ts`) is the scoring run's sandbox guard. Every use goes through the run point's guard (`runDecisions`' `guard.use`) unchanged, with one exception: the dispatching authorization's second use.
2. **The second use** is checked as the guard checks it, all but consumption:
   - the authorization is minted and unchanged for the effect it was minted for. This is the point's own `verify` (authority's pure check, which consumes nothing), over the proposed effect the dispatching state now keeps;
   - the call's effect is the authorization's, and its run the authorization's effect's run, compared over `contracts`' canonical digests;
   - its args are absent or the authorization's.

   A failure is `mismatched`. An absent authorization is `absent` from the guard.
3. **Only once.** The second use is the dispatching authorization's, by canonical equality, at one recorded use. The first use, any other authorization, and every use after the second go through the guard unchanged. The first use consumed the permit, so a third use is refused `reused`.
4. **Within the seam list.** This is `sdk` assembly code only; authority's guard and point are unchanged.

## Consequences

- `sdk/test/eval-guard.test.ts` holds it, red first (3 of 4 at 2026-12-01T20:41:46Z), over a stand-in point with authority's guard semantics:
  - the two commands are served, then a third use is refused `reused`;
  - a second use naming another effect, another run or other args is refused `mismatched`;
  - an altered and an absent authorization are refused;
  - the unchecked second use, the mutant, fails the mismatched case.
- `sdk/test/eval-path.test.ts` still runs both commands under the one permit, on the composition's real point.
- The authority-side form is a requirement that declares N commands, each consumed once. It is for T94j's revision to consider, since T94j owns `mint`; otherwise REC.2 rules on it (D-T94i-1's dated note).

## Alternatives considered

- **Reading the guard's verdict without consuming.** `AuthorizationGuard.use` consumes, and has no read-only form. The point's `verify` is authority's own non-consuming check of minting and integrity, so it is used. The call's effect, run and args are compared in `sdk`, over canonical digests.
- **A multi-use authorization from authority.** That changes `authority`'s `src`, which deliverable 6 forbids, and touches `mint`, which is T94j's.
- **The unchecked second use (24ac286).** Refused by the ruling: single-use authorization is a safety invariant.

## Revisit trigger

- T94j's revision of `mint`, or REC.2's ruling on D-T94i-1's guard reading. Either may give the declared-commands form in authority, after which this guard delegates every use.
