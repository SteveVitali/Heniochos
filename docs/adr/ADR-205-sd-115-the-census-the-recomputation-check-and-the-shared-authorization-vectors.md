# ADR-205: SD-115 — the census, the recomputation check and the shared authorization vectors

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T55
- **Requirement ids:** REQ-SEC-202, REQ-SEC-203, REQ-SEC-710 (shared decision SD-115; hand-off D-T37-1)
- **Spec:** §2.8 (complete mediation); S3 §4.1 condition B, §4.4 ("determinism and replay"), §4.10, §4.14 (AC-S3-6, AC-S3-7); X1r1 canonical-event-registry.csv (`egress.request.decided`); ADR-153, ADR-183, ADR-202

## Context

REQ-SEC-202 asks for a ledger census: every dispatched effect and every proxied connection traces to a permit in a committed group. With `decide` wired, `ExecHandle` and `EffectGate` must refuse an absent, unverified, reused or mismatched `Authorization`. REQ-SEC-203 asks that P-audit recomputation reproduce recorded decisions.

The package graph gives `authority`, `sandbox` and `effects` no edge between them, only `contracts`. A connection's record (`egress.request.decided`) is the broker's body, which is T59's and still unstated. D-T37-1 asks that `effects`' gate fixture drop its decision fixture fields and builder, which `effects` cannot replace with `authority`'s.

## Decision

1. **`census(events, options)`** reads one run's committed records in stream order.
   - **Dispatches.** An `effects.effect.dispatched` passes when the latest `authority.decision.recorded` for its effect, before the marker, is a permit. That decision may be in the same group or an earlier one. A permit by grant must name its grants.
   - **Connections.** The broker's record is read through an injected `connection` projection. A forwarded connection passes when it matched a rule of the egress policy compiled from the run's grant set (`rules`), or when it follows an egress permit for its origin effect.
   - **Findings.** The census answers `dispatch_without_permit` and `connection_without_permit`.
2. **`recompute(records)`** re-runs `decideEffect` over each recorded decision's inputs, which P-audit derives from the ledger. Its findings:
   - `monitor_changed` when the recorded `monitorVersion` is not the current one;
   - `input_mismatch` when the inputs' digest is not the recorded `inputDigest`;
   - `decision_mismatch` when the outcome differs.

   A `revalidated` decision reproduces as a permit. A `revalidation-failed` one is checked only for its inputs, because it may rest on the authorization presented, which is not a decide input.
3. **Agreement with no edge, as in ADR-183.** testkit 0.6.0 holds `AUTHORIZATION_VECTORS`: `none`, `minted`, `unminted` and `tampered` presentations, each with its expected answer.
   - `createStandInAuthority` is a stand-in with `authority`'s minting and guard rules.
   - `standInDecisionDrafts` is a stand-in of `authority`'s drafts builder. It builds bodies the committed decision schema admits, under the same schema references.
   - **Who runs what.** `authority`'s suite runs the vectors against its real guard and `verify`, and holds the stand-in's drafts to its own: the same kind, schema and scope, and both bodies valid. `sandbox`'s suite and `effects`' suite run the same vectors over the stand-in.
4. **The enforcement points.**
   - **`sandbox` 0.4.0.** It takes the contracts `AuthorizationGuard` as an optional `authorizations` dep. With it wired, a command needs an authorization the guard accepts for the run, and the refusal is `unauthorized`, its path naming `forged`, `mismatched` or `reused`. Expiry is still checked first, and an absent authorization is refused as before.
   - **`effects` 0.5.1.** It needs no new seam: the gate's re-check already calls the injected `DecisionPoint.verify` and checks the presented digest. A re-check with no authorization now refuses `recheck_required` instead of throwing.
   - **The gate's mapping.** `absent` is `recheck_required`, `forged` is `authorization_mismatch` and `mismatched` is `digest_mismatch`. A reused authorization, presented for a second effect, is `authorization_mismatch`, because the gate binds every authorization to its own effect.
   - **D-T37-1.** The gate's fixture now runs `authority.decision.recorded` on its stated fields, and its drafts come from `standInDecisionDrafts`.

## Consequences

- The census and the recomputation run over fixture records here. The composed runs and P-audit (C1) run them over the real store: LV-01 (T101, T121) and LV-11 (T106).
- The connection projection is injected until T59 states the broker's body.
- The stand-in's semantics are held to `authority`'s only by the shared vectors and the drafts-agreement test. A change to either side's rules changes the vectors, and every consumer's test with them.
- **Who passes the guard.** `sandbox` gets the guard from the composition (T64, T94). `effects` keeps using the decision point it is constructed with.

## Alternatives considered

- **A dev edge** from `sandbox` or `effects` to `authority`. It is refused as `r0.edge-not-in-graph` (`tooling/graph/isolation.mjs`), and T47 to T54 held the same line.
- **A census keyed by `Authorization.decision`.** That reference cannot name the decision's own record (ADR-153, ADR-203), so the census joins by effect ordinal in committed order instead.
- **The guard in `effects`' gate as well.** It would duplicate the gate's binding to its own effect and its durable attempt count, which already refuse a second use.

## Revisit trigger

- T59 states the broker's record.
- T64 or T94 wires the guard and `decide`.
- P-audit (C1) takes over recomputation.
- A change to either side's minting or guard rules.
