# ADR-137: No presence verifier at C0, and the weakening refusals

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T31
- **Requirement ids:** REQ-ARCH-1500, REQ-SEC-615, REQ-ARCH-806, REQ-PLAT-522, REQ-POS-522 (shared decision SD-111)
- **Spec:** §8.1 (REQ-ARCH-1500, REQ-SEC-615), §8.5 (REQ-PLAT-522), §4.1 (REQ-ARCH-806), §4.2 (REQ-POS-522), §3.4.1 INJ-04f, §2.5 invariant 2; L6:407 (§5.2), S7:471, S7:673, X2:898, P5:725

## Context

C0 admits no presence verifier. L6 §5.2's `webauthn-approval@1` is a C1 candidate, not an admission. So the `human-interactive` class is unavailable at C0. Every weaker sandbox mode, a command outside the sandbox (REQ-SEC-112) and the provenance exceptions must be refused with a typed reason naming the missing verifier, never offered as a prompt. Six signals are never presence at any tier. INJ-04f expects a typed refusal recorded on the run in both branches, with and without an unsafe acknowledgement. `TRUST_REFUSAL_CODES`' `trust/not_admitted` is the trust vocabulary's "not admitted", but it is spelled `<part>/<code>`, the Issue and error-code grammar, which `heniochos/refusal@1`'s snake_case code cannot carry. T46's `sandbox` and T49 need the same refusal from `contracts` alone.

## Decision

- **The code.** `contracts/authority` exports `PRESENCE_VERIFIER_NOT_ADMITTED` (`presence_verifier_not_admitted`). It is the refusal-grammar form of `trust/not_admitted` for the presence verifier, and it names the missing verifier. `authority` gives it for `human-interactive` (`checkApprovalClass`), for a well-formed presence proof, and for every weakening that needs the verifier.
- **Presence evidence** (`checkPresenceEvidence`, `Result<never, Refusal>` at C0):
  - absent evidence is `presence_absent`;
  - each of `PRESENCE_NEGATIVES` (`tty`, `keystroke`, `accessibility-automation`, `active-socket`, `peer-flag`, `cookie`) is `presence_not_evidence`;
  - anything that is not a verifier's proof is `presence_client_asserted`;
  - a proof is refused for want of an admitted verifier. Freshness, auth-session, run and digest binding, and one-use are checked only after admission, so C0 has no unreachable checks.
- **Resolution** (`resolvePresence`, REQ-ARCH-806). `routine` and `principal` carry no admitted presence requirement. They give `contracts`' `Presence` `not-required` with the eligibility record, and offered evidence is never consumed. `human-interactive` is refused. C0 never produces `consumed`.
- **Weakening** (`refuseWeakening(request, record)`):
  - a weaker mode (each `WEAKER_MODES` value), an unsandboxed command (`exec` with `sandbox.weaken{mode:'none', placement:'exec'}`) and a provenance exception are refused for want of the verifier. The exceptions are S7:471's downgrade and absence waiver;
  - `approval-disable` is refused `approval_disable_refused` at every tier, whatever the acknowledgement;
  - anything else is `invalid_params`.

  Each refusal's fact holds structural fields only: the request kind, mode or exception, whether an acknowledgement came, and the refusal. It is recorded through the injected recorder before the outcome returns. The outcome is `{ refusal, record }` and has no ask branch.
- **Policy** (`resolvePolicy`). A `sandbox.weaken` grant (permit or ask) or request, and a `human-interactive` grant, are refused `presence_verifier_not_admitted` in any layer. So no auto-approval rule, setting or definition field can disable per-call approval of an unsandboxed command, and none becomes an unanswerable ask. A `sandbox.weaken` forbid is still accepted, because forbidding tightens.

## Consequences

- T46, T49, T55, T56 and T57 give the same code. T55's deny reason is its own (`no-approver` or the trust vocabulary's `trust/not_admitted` as a `Reason`), mapped from this code.
- The recorded fact is not yet a ledger kind. T55 records refusals as `authority.decision.recorded` denies, so the mapping is owed (D-T31-4).
- Admitting a verifier at C1 is a new decision. It replaces the C0 refusal with the admission check followed by the freshness, binding and one-use checks, and it supersedes this ADR's policy refusals.

## Alternatives considered

- **`trust/not_admitted` as the `Refusal` code.** The refusal schema refuses the spelling, so every recorded refusal would fail validation.
- **The verifier named only in the reason text.** It would not be typed, and downstream code would have to match free text.
- **Dropping weaker-mode grants with a recorded outcome instead of refusing the layer.** That would admit a run whose policy asked for something C0 cannot do, and the operator would never see a typed refusal.

## Revisit trigger

A presence verifier profile gains actual admission evidence (OBS-S7-002) on a supported surface. Another trigger: T46 or T55 needs the weakening fact in a shape the injected recorder does not give.
