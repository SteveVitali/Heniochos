# ADR-139: Operator-layer settings through the admission record; mid-run changes refused (OQ-07 #3)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T31
- **Requirement ids:** REQ-ARCH-1500 (with REQ-SEC-211, REQ-SEC-518 and REQ-SEC-440, whose settings it names)
- **Spec:** §8.1 (REQ-ARCH-1500's operator-scope holder and operator-layer settings); L6:215 (§3.3, the machine operator); manifest § Decomposition decisions, OQ-07 ("#3 operator-layer settings are recorded through the existing admission records, and mid-run changes are refused")

## Context

REQ-ARCH-1500 names the C0 operator-scope holder as the machine operator: "a host-configured identity outside the workspace and outside every run's credentials". It lists three operator-layer settings as host configuration, "changed only at admission, and each change is recorded on the run": the floor (REQ-SEC-211), `workspace.include` (REQ-SEC-518) and a `direct` credential handle (REQ-SEC-440). OQ-07 #3 rules that they are recorded through the existing admission records, with nothing new registered. T30's floor lift already arrives in the operator policy layer, and the grant table's bound record (`authority.grants.bound`, mapped by T49 to `GrantsBoundBodyV4`) is the run's admission record in `authority`.

## Decision

- **The holder.** `OperatorScopeHolder` is `{ kind: "machine-operator", id }`, with the id taken from the trusted host's configuration. Bootstrap refuses a host whose operator id equals any minted identity id, so the holder is no principal. `scope` and `authorize` refuse it (`not_authenticated`), as they refuse every credential that is not an auth session the identity opened.
- **The layer.** Only the trusted host holds the `LocalIdentity`, and its `bindOperatorLayer(floor, settings)` binds the layer at admission. The layer holds the admission's bound floor (its digest and the operator's lifts, still bound by T30's `bindFloor`), `workspaceInclude` (absolute, resolved paths) and `direct` (credential handle names, never values). The result is a frozen `OperatorLayer` with its digest. No policy layer can carry these settings: `policy@1` has no such members, so a user, definition or repository document holding one is `policy_unknown_field`, and a floor change from any of them is T30's `widening_layer`.
- **Recorded through the admission record.** `openGrantTable` takes the layer in its deps and records it in the bound change, before the table opens. A layer bound over another admission's floor is refused `config_invalid`. T49 maps the layer's digest into `GrantsBoundBodyV4.policyDigests`, beside the policy layers' digests, with no new kind or registry entry.
- **No mid-run change.** The layer is frozen. `changeOperatorLayer` refuses every change `operator_setting_mid_run`, naming the setting. The next admission binds a new layer.

## Consequences

- T46 (sandbox) and T60 (credentials) read `workspaceInclude` and `direct` from the bound layer and refuse a mid-run change with the same code, recording their own ADR for OQ-07 #3. T48 applies REQ-SEC-518's floor rule for unattended runs.
- The mapping into the v4 bound body is owed with D-T30-5's (D-T31-4).

## Alternatives considered

- **New `policy@1` members for the two settings.** These would widen a closed document that T30 owns, and the setting could then arrive from a non-operator layer.
- **A new admission kind for the layer.** OQ-07 #3 rules that nothing new is registered.

## Revisit trigger

T49's admission records the layer differently. Another trigger: T46 or T60 needs a setting the layer lacks, or C1 separates the machine operator from a tenant administrator in its own record.
