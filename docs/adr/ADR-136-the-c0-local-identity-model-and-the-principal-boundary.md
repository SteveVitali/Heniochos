# ADR-136: The C0 local identity model and the principal boundary

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T31
- **Requirement ids:** REQ-PLAT-500, REQ-PLAT-502, REQ-PLAT-505, REQ-HST-231, REQ-SEC-209 (shared decision SD-110)
- **Spec:** §8.5 (identity has no C0 package; its rows live in `authority`, `keystore` and `ledger`), §8.1, §9.6 (the engine method inventory's C0 rows), Appendix D.2 (`principal-action@X1`, `engine.rpc-error@1`); L6 §3.1–§3.3 (L6:155–240), L6:646–668; H2:568; S3:1461

## Context

SD-110 names the local `TenantRef`, `PrincipalRef`, `PrincipalSession`, `ScopedPrincipalPort` and a principal-method registry. Their consumers include parts that cannot import `authority`. The engine's router (T77) lives in `kernel` and `contracts/engine`, and the `ledger` and `keystore` identity rows (T83, T84) are in other parts. The `package-graph.csv` edges allow those parts only `contracts`. The glossary lint bans a bare "session" in public identifiers and schema ids. The `heniochos/refusal@1` code grammar is snake_case, and REQ-PLAT-502 asks that a cross-scope id be refused without revealing whether it exists.

## Decision

- **Records in `contracts/authority`.** These are bounded TypeBox sources with committed schemas, each admitted for `authority` with `kernel` and `ledger`:
  - `TenantRef` (`heniochos/identity/tenant-ref@1`) and `PrincipalRef` (`…/principal-ref@1`);
  - `PrincipalAuthSession` (`…/principal-auth-session@1`). This is L6's `PrincipalSession`, renamed for the glossary rule. It has a subject, a kind, a generation, an optional device and expiry, and a ceiling of principal actions that only caps a request;
  - `IdentityRecord` (`…/identity/record@1`). REQ-PLAT-500's six kinds (`IDENTITY_KINDS`) are distinct union members, each naming what it is a member of, with a status from `IDENTITY_STATUSES` (L6 §3.3's lifecycle, without the record-less "uninitialized").
- **`ScopedPrincipalPort`** is an interface over `contracts`' existing `ScopedLookup`. It holds the auth session and the chosen `StoreScope`, with `run` and `receipt`. A reference outside the store, another principal's receipt and an absent resource all answer `not-visible`, and a reference outside the store is never passed to the reader. Content and trace lookups are T70's and C1's.
- **The registry.** `PRINCIPAL_ACTIONS` is the 15 `principal-action@X1` values, held equal to the registry. `PRINCIPAL_METHODS` is the closed C0 registry: each principal-control namespace (`runs`, `approvals`, `content`, from §9.6's C0 rows) with the actions its methods may declare. It names no method, so T77's engine registry stays the only declaration of methods. Each engine method declares one action, and `authorize` checks it here.
- **Behaviour in `authority`.**
  - `bootstrapLocalIdentity` works through a `TrustedLocalHost`, in process or over trusted stdio. The host supplies the ids, the installation digest and the operator's designation.
  - `openAuthSession` gives the owner's auth session. Authentication is by identity: only an auth session this identity opened is accepted, and a copy is not.
  - `scope` checks the auth session and one admitted store before a port exists. An unadmitted store answers `not_found`, whether it exists elsewhere or not.
  - `authorize` refuses a `RunCredential` before anything else (`forbidden`), for every namespace and the receipt path. It refuses an unregistered namespace or action (`method_not_found`) and an action beyond the ceiling (`forbidden`).
- **No principal action in a run's grants** (REQ-SEC-209's floor invariant). `openGrantTable` and `mint` refuse a principal action as `principal_action_in_run`, and any other non-`capability@2` kind as `capability_kind_unknown`. A policy cannot name one, because `parsePolicy` already denies the kind.
- **Codes.** `IDENTITY_REFUSALS` are the code parts of the reserved `engine.rpc-error@1` values `engine/not_authenticated`, `/forbidden`, `/method_not_found`, `/not_found`, `/invalid_params` and `/feature_unavailable`. The Engine relays each as `engine/<code>`, and no new spelling is invented.

## Consequences

- T77 imports the records, the port and the registry from `contracts`, and maps each refusal to its `engine/` error.
- T83 and T84 qualify identity facts with the same refs.
- A store reader sees only admitted stores and checked references, so a foreign record's existence leaves no data-dependent work behind.
- The C1 slices add pairing, team principals, delegations in use, device enrolment and the remaining namespaces (`definitions`, `server`, `trust`, `identity`). Each addition is a registry addition: a minor-position bump in 0.x.

## Alternatives considered

- **All of it in `authority`.** `kernel` and `ledger` could not reach the types, and moving them later would size as breaking.
- **A method-keyed registry in `contracts/authority`.** It would duplicate T77's method declarations, which REQ-DX-250 makes the only source.
- **`trust/*` or `engine/*` codes as `Refusal` codes.** The `heniochos/refusal@1` grammar refuses `/`.
- **Keeping the name `PrincipalSession`.** The glossary lint fails it, as it failed X1's `CopyManifest`.

## Revisit trigger

T77's engine registry needs a namespace or action that `PRINCIPAL_METHODS` lacks, or needs the ceiling enforced differently. The C1 team server is another trigger: it adds principals, devices or delegations to `IdentityRecord`.
