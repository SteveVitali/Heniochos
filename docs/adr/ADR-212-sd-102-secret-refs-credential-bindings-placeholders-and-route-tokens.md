# ADR-212: SD-102 — secret refs, credential bindings, placeholders and route tokens

- **Status:** Accepted
- **Date:** 2026-11-17
- **Ticket:** T60
- **Requirement ids:** REQ-SEC-400, REQ-SEC-401, REQ-SEC-403, REQ-SEC-404, REQ-SEC-405, REQ-SEC-407, REQ-SEC-412, REQ-SEC-428, REQ-SEC-440, REQ-SEC-447 (shared decision SD-102; consumes SD-086, SD-099, SD-100, SD-176)
- **Spec:** §7.2; §2.5 invariant 3; S4 §3.3–§3.5, §3.6.4, §3.8, §3.9, §3.12, §3.13

## Context

T59 landed the broker module of the custody+broker sidecar with no credential path: `BROKER_ENFORCEMENT` held no injection, the route rule's `credential` member held only a slot, and `EgressDeciderDeps.binding` was an empty slot. T60 owns the secret classes and refs, the compiled credential binding, the placeholder format and the route tokens. `egress` has an edge to `contracts` only, so custody (`keystore`), the compile-time hook (`compose`) and the model client (`model`) are reached only through `contracts` types, structural seams and stand-ins. The plan schema already held secrets as `bindings.secrets`, names of the grammar `^[A-Z][A-Z0-9_]{0,127}$` (T22), where S4 §3.3 sketched `[a-z0-9][a-z0-9-]{0,62}`.

## Decision

1. **Records in `contracts` 0.27.4, additive.** `SecretRef` (`heniochos/secret-ref@1`: a reference name and a class of the closed `SECRET_CLASSES`), `CredentialBinding` (`heniochos/credential-binding@1`: id, grant, secret, destination origin, port, path prefix and methods, header slot and scheme, exposure), and the four C0 bodies, all exported from `./compute` with flat ids. `SECRET_NAME_PATTERN` is the plan's existing grammar, now one constant that the plan schema and `SecretRef` both use, so a plan, a grant and a binding name a secret one way; the plan schema's bytes are unchanged. This deviates from S4 §3.3's lower-case sketch, for REC.2.
2. **Compile.** `compileBindings(grants, policy, reach)` turns each `secret.use{name, destination}` grant into one binding on the placement's routes to that destination that declare a credential slot, and writes the binding id into those routes. A grant with no destination is `secret_unbound`, two destinations `binding_spans_destinations`, a destination reachable only by tunnel `unenforceable_bound` (REQ-SEC-407, also raised at admission by T47's `checkEnforceability` with the reach map), an unknown class `secret_class_unknown`; OAuth token sets, run capabilities and `process-env` exposure are `feature_unavailable` (C1). The path prefix is the longest segment prefix of the routes' admitted paths; the methods are their union.
3. **Placeholders and route tokens.** A placeholder is `heniochos-ph-` and 26 lowercase base32 characters, 130 bits of 17 random bytes, one per run, placement and secret, minted on the orchestrator's side like T59's route tokens: both are run capabilities, not secrets (S4 §3.12). C0 mints no shaped placeholder (C1, per adapter fidelity record). `mint` records `secrets.placement.minted` before it pushes the placeholders; `revoke` voids the placement's placeholders and route token, then records `secrets.placement.revoked`.
4. **Injection rules.** On every route request the broker first refuses any placeholder outside the bound slot (body, query, path, another header, a route whose binding is another or none, another placement's) as `placeholder_misplaced`, and any other value in a live binding's slot as `credential_slot_mismatch`. It strips `authorization`, `proxy-authorization`, `x-api-key`, `api-key`, `cookie` and the slot, and injects the value only into the slot, only when the request falls inside the binding and its upstream is verified TLS or a declared loopback endpoint (`plaintext_injection_refused` otherwise, a guard behind `checkPolicy`'s own rule). A tunnel never injects. A decider's permit pairs with the route's binding: on an `ask` route the broker injects only when the verdict names that binding (D-T59-5's T60 part).
5. **Custody seam.** The broker reads values through an injected `SecretSource` in its own process (T94 binds it to the keystore in the sidecar), owns each buffer, and zero-fills it at close. No frame returns a value: `bind` answers outcomes and custody kinds only.
6. **Handles and exports.** `brokeredHandle` builds `model`'s `brokered` `CredentialHandle` from a placement's credentials; `admitCredentialHandle` refuses a `direct` handle in a composition unless the operator layer names it (`credential_mode_refused`), and answers the mode the call records. The operator's naming is an admission input, not a new `CredentialHandle` member, so T44's union is unchanged. `exportCredential` gives a base-URL-honouring command or MCP server its route's placeholder and base URL, and refuses every other export by environment, file or argument to any recipient (`secret_export_refused`).
7. **Records.** Four C0 kinds, audit, with derived bounds: `secrets.bindings.bound` (50,926 B; the path prefix by reference in the `pathPrefix` slot, because the ledger treats a path as content), `secrets.placement.minted` (6,980 B), `secrets.placement.revoked` (165 B), `secrets.reflection.scrubbed` (399 B). `bindings` holds at most 16, a C0 cap sized so the bound body fits one store record of 65,536 bytes. `secrets.exposure.granted` (the C1 `process-env` mode) and `secrets.oauth.*` (C1) are not stated. `credentialCensus` traces every decided record's binding through `secrets.bindings.bound` to a `secret.use` grant.

## Consequences

- The orchestrator holds placeholders, route tokens, binding ids and the fingerprint key, never a value; AC1's process census holds it over a heap snapshot of an orchestrator child.
- A run binds at most 16 credentials; more is `bounds_exceeded`.
- The custody report that S4:1007 places inside `secrets.bindings.bound` is not in this body; T94 records it (D-T32-5's dated note), additively.
- The route rule's `credential.binding` is now written by `compileBindings`; authority's compile (T49) still writes only the slot, and T94 runs the two in order.

## Alternatives considered

- **S4's lower-case `SecretName` grammar.** It would change `heniochos/plan@1`'s `bindings.secrets`, a breaking `contracts` move with every peer range, for a cosmetic gain; an additive form holds.
- **Minting placeholders in the broker.** Equivalent, since placeholders are not secrets; the client mints them as it mints route tokens, so the broker answers no capability back either.
- **A new `direct` member naming the operator.** Sized as breaking in `contracts`, and the naming is a host-configuration fact recorded on the run (REQ-ARCH-1500), not a property of the handle.

## Revisit trigger

A run that needs more than 16 bindings; C1's `process-env` exposure, `inspect` destinations, shaped placeholders or OAuth token sets; or REC.2 ruling on the name grammar.
