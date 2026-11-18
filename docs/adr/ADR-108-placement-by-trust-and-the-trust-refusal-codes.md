# ADR-108: Placement by trust, the `tcb` statement on `admission@1` and the `trust/*` refusal codes

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T22
- **Requirement ids:** REQ-KRN-216, REQ-SEC-301, REQ-SEC-329, REQ-KRN-217 (SD-051)
- **Spec:** §4.2; K7 §4.4 and §4.10 (K7:1301, :1302), S6 §3.4 rule 2, §3.6 and §3.9 (S6:971, :1012); X1 §4.1 (`admission@1`); ADR-059, ADR-087, ADR-052

## Context

REQ-SEC-301 requires, at resolve time and again on resume, an active admission for every placement of a third-party or promoted package, at the installed digest and covering the run. `in-process` is allowed further only for first-party artifacts and for admitted ones whose placement is in process and which carry the `tcb` statement. Any other case is one of four typed refusals, never a silent move. At C0, admissions arrive through T11's `heniochos/admission@1` seam (X1's shape: store scope, id, subject, evidence, policy, state). That shape has no `tcb` statement. START said the trust refusal codes were already in `contracts` from T11; they were not, and ADR-087 records that this ticket owns them. Their other consumers, T80 in `instructions` and T82 in `tools-mcp`, may not depend on `compose`, so the codes must be in `contracts`.

## Decision

- **The codes.** `TRUST_REFUSAL_CODES` in `contracts/authority` holds `trust/not_admitted`, `trust/digest_mismatch`, `trust/revoked` and `trust/scope`, exactly as REQ-SEC-301 reserves them. A later trust code (`trust/install_script`, S6's others) joins when its owner lands. `compose` returns them as `Issue` codes, because `Refusal.code` is a bare snake_case code.
- **The `tcb` statement.** `admission@1` gains an optional `tcb: { inProcess: true; keys: "in-memory-reachable" }`, S6's statement, under the same schema id. It is the record's statement that its placement is in process and that the package joins the run's trusted computing base. Without it an admission admits only out-of-process placements. This is a breaking change under ADR-052: `contracts` moves to 0.7.0, `CONTRACTS_MAJOR` to `"0.7"`, and every `contracts` peer range to `^0.7.0`.
- **Who is first-party.** First-party code is code whose digest an installed Heniochos release lists (`ResolveContext.firstParty`; S6 §3.4 rule 6). The host's own code, an inline closure included, is `origin: { kind: "application" }`. A model-authored component is `origin: { kind: "model-authored", run }`. The host states the origin; a component never states it about itself. Everything else is a third-party or promoted package.
- **The check, in S6's order,** for a third-party or promoted placement, with the admission the host holds for the component kind:
  - none: `trust/not_admitted`;
  - `revoked` or `quarantined`: `trust/revoked`;
  - not `admitted`: `trust/not_admitted`. A `superseded` admission serves only with `resume: true`, the pinned resume of `AdmissionSelection`;
  - a remote-service subject: `trust/not_admitted`, since it admits no code;
  - an installed tree that differs from the code digest, or no code digest: `trust/digest_mismatch`;
  - a store scope other than the run's (deployment, tenant, store and store epoch): `trust/scope`. X1's admission scope is a store scope; S6's machine, user, workspace and definition levels are the C1 trust part's;
  - `in-process` without the `tcb` statement: `trust/not_admitted`.
  A refused placement returns no plan. The admissions relied on are returned beside the plan as `PlacementAdmission` records, outside its digest, for T26 to list in `compose.plan.bound` (T80 AC6).
- **No language-level class.** `contracts`' four placement classes are the only ones. Anything else, such as `vm`, `realm`, `proxy` or `compartment`, is `placement_unknown` at compile time, and nothing counts as a sandbox. The C2 hardened flag is not built.
- **Model-authored code.** It is never placed `in-process` (`model_authored_in_process`), and never in the run that authored it (`model_authored_same_run`, on resume too). In a later run it is promoted code and needs an admission.
- **C0 placements.** Only `in-process` and `sandboxed-exec` are carried out at C0 (`C0_PLACEMENTS`). A `component-host` or `hosted-participant` placement is refused `placement_unavailable`, first-party code included. The component host and hosting are C1.

## Consequences

- An admitted third-party package runs in process only under an operator's `tcb` statement at its exact digest; without one it may run only as a sandboxed command at C0.
- T80 and T82 read the same codes from `contracts`, and T80's admission writer can state `tcb` when an in-process admission is made.
- The model adapter and a hosted adapter are bound seams, not placed components, so they are identified (ADR-107) but not trust-checked here.

## Alternatives considered

- **Leave `admission@1` unchanged and refuse every third-party in-process placement at C0.** It meets REQ-SEC-301's "only" by never admitting, and REQ-KRN-216's admitted path would not exist.
- **A `compose`-local statement beside each admission.** The `tcb` statement would come from the plan's host rather than from the admission record, which is what REQ-SEC-301 requires to carry it.
- **The codes in `compose`.** T80 and T82 cannot import `compose` (REQ-KRN-204's graph rule), so they would redeclare them.

## Revisit trigger

The C1 trust part lands its `AdmissionRecord` scope levels and expiry; T80 extends `admission@1`; the component host lands; or the C2 hardened in-process mode is taken up.
