# ADR-168: The `CredentialHandle` union and the credential-mode field

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T44
- **Requirement ids:** REQ-KRN-316 (shared decision SD-086; consumers T60, T94; closes D-T12-3)
- **Spec:** §6.1 (REQ-KRN-316; K4:1014); K4 §3.3 `CallOptions.credentials`, §3.15; S4 §3.5 (S4:388–390, `CredentialHandle`), §3.8 (S4:478–483), S4:358 (the credential-bearing headers); ADR-063; D-T12-3

## Context

SD-086 is this ticket's: the `CredentialHandle` union and the credential-mode field. T12 left `credentials` out of `ModelCallOptions` until this union existed (ADR-063, D-T12-3). S4 sketches the union with `brokered` (route, base URL, run-capability placeholder headers) as the composition default and `direct` (a `SecretSource`, mode `standalone`) as the named weaker mode, and has every call record `credentialMode` on `model.call.requested`. S4's `SecretSource` is broker-internal, and its secret buffer is not representable outside the broker. The testkit bare loop and its fake call `stream` without any credential.

## Decision

- **The union** (`contracts/model`): `{ kind: "brokered", route, baseUrl, headers }`, whose headers are placeholders the broker replaces, and `{ kind: "direct", mode: "standalone", source: DirectSecret }`. `DirectSecret.resolve(options)` yields the secret's bytes or a typed refusal, at dispatch. No handle holds a secret value. `CredentialMode` is the handle's `kind`.
- **`ModelCallOptions.credentials?: CredentialHandle`** (D-T12-3). It stays disjoint from `CommonCallOptions`. It is optional: a call with no handle sends no credential, for a local endpoint or a fake. The client refuses a `provider` or `gateway` call without one before anything is sent (`credentials_missing`).
- **At dispatch only.** The client's gate (ADR-167) strips any value the backend put in the dialect's credential slot and, once the consumer has pulled past `start`, sets the slot from a `direct` handle's resolved bytes or sets a `brokered` handle's placeholder headers and sends to its route. An unavailable direct secret ends the call `error/auth` (`credential_unavailable`). The resolved value lives only for that call: the gate uses it once more to replace it in provider error text before that text is captured (K4 §3.15's fixed-string redaction), and forgets it when the stream ends.
- **Never in a request body, event, record, artifact or error body.** The backend never sees the secret. The recorder keeps no credential-bearing header (S4:358's list) and no request body, and replaces credential-shaped text in what it records. The replay keeps credential headers by name only.
- **The credential-mode field.** `model.call.requested` gains an optional `credentialMode` (`brokered` | `direct`), and `requestedDraft` records it from its input. It is optional in the body so that landed fixtures stay valid. A composition records it on every call; T60's census holds that.
- **No login flow, no foreign identity.** No `model` source imports anything but `contracts` and `node:crypto` or names an OAuth, login, subscription or refresh-token flow, and the gate refuses any header a backend did not declare (a static check plus the runtime gate).

## Consequences

- `contracts` 0.25.0 adds `CredentialHandle`, `CredentialMode`, `DirectSecret`, each with an admission record; T12's key-set assertion now reads `"capture" | "credentials"`.
- T60 mints `brokered` handles for the compositions and refuses `direct` there unless the operator layer names it; T94 passes them in.
- The live LV-05 leg holds the property on real traffic (D-T44-4).

## Alternatives considered

- **A required `credentials` member.** It forces a fake loop to invent a handle and gives local endpoints no honest value.
- **`credentialMode` on the `start` event.** The loop already knows the handle it passed; the durable record is what S4 asks for.
- **Resolving the secret when the stream starts.** It would hold the secret while the loop commits the request record, for no gain.

## Revisit trigger

- T60's broker needs a handle member the union lacks (an expiry, a scope).
- A dialect needs more than one credential slot, or a scheme prefix on it.
- A composition must record a mode for a call with no handle.
