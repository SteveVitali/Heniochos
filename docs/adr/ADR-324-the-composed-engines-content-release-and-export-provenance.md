# ADR-324: The composed engine's content release and export provenance

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94l
- **Requirement ids:** REQ-DX-110, as a part: the composed build's content release, export configuration and provenance, as `sdk` assembly code adding no mechanism (T94o closes it). Bound, not stamped: REQ-DX-213, REQ-DX-214 and REQ-POS-215 (T79's); REQ-SEC-711 and REQ-SEC-713 (T70's); REQ-RUN-227 (T71's).
- **Spec:** §9.6 (REQ-DX-213, -214, REQ-POS-215), §7 (REQ-SEC-711, -713), §2.6 and §5.1 (REQ-RUN-227); L6 §6.3. Builds on ADR-240 (T70), ADR-242 (T71), ADR-262 decisions 8 and 9 (T79), ADR-296 decision 3, ADR-311 decisions 1, 4, 8 and 10, and ADR-323. **Amends ADR-311 decision 10** (the engine's `release` and `provenance` stand-ins).

## Context

T94h bound the engine plane with `content/export`'s `release` and `provenance` left as listed stand-ins that refused `feature_unavailable`, naming T94l (ADR-311 decision 10). These items came here by the coordinator's ruling 1 for T94 (`docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), its ruling 0 for T94c (`2026-11-29-T94c-ruling-0.txt`, `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`), its rulings 0 and 1 for T94h (`2026-11-30-T94h-ruling-0.txt`, `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`; `2026-11-30-T94h-ruling-1.txt`, `27f569b96768d55418e919d5c1f83b307494ce0c061a597fe939744a08356835`), and its rulings 0 to 3 for T94l (`2026-11-30-T94l-ruling-0.txt`, `87b74028150d02f4435eaaed4f7af02b5e89919178db838c4db9b4f001755dc1`; `2026-11-30-T94l-ruling-1.txt`, `c9e0e9f385ef128d8f32f187be01344ebd64b9f08c41710b4168116804dcd315`; `2026-12-02-T94l-ruling-2.txt`, `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8`; `2026-12-02-T94l-ruling-3.txt`, `6a2c833c900954cb34e39de79a51e02cb7ab3356797eee210d7415f56d1c5bb3`). Ruling 3 moved the disclosure gate and the plaintext cases to T94l.1.

The provenance could not be a reading: the `data.*` facts have one writer (`ledger.ts:725–735`), `copy` records an in-store copy only (`governance.ts:784–815`), and `exportRuns` exports whole runs' records, needing a current release for every ref they hold (`:816–905`), so neither records a selection of items.

## Decision

1. **One release authority per store scope** (`sdk/src/defaults/engine-content.ts`, `engineRelease`), built once in the engine plane at the engine role's start (`composed-engine.ts:618`). It is T70's `createContentRelease` over:
   - `identity`: the engine's guarded identity (ADR-311 decision 8), so a session its client closed is refused `not_authenticated` before the host's identity is asked;
   - `journal` and `stream`: `ledger`'s `scopeJournal` under producer `authority`, on the host owner's control stream `{ partition: <owner principal>, domain: "authority", stream: "content-disclosure" }`. At C0 the local host has one owner, so one stream serves every decision;
   - `generations`: `current()` is `{ storeEpoch, session: 1, placement: 1, principalPolicy: 1, grants: 1, writer: 1, scopeFreeze: <the system index's freeze count> }`, and `epoch(ref)` is `erased` when the system index holds the item's scope epoch erased, else the item's own epoch. The index is folded again before each decision. At C0 only an erasure moves an item's epoch, and only a freeze moves the tuple;
   - `decrypt`: the store's controlled read, after which the scope's port is retired unless a driven run holds it, as the engine's read does;
   - `deliver`: the configured destination the recipient's id names (decision 3).

   Its consumers: `contentMethods`' `release` (decision 2), governance's `release.covers` (ADR-325), and T94l.1's disclosure gate and secret-use check, which take this same `authority` (`EngineRelease.authority`).
2. **The `ReleasePort` adapter** (`engine-content.ts:171–210`). Its `decide`, in order:
   1. refuses `plaintext: true` with the typed code **`plaintext_unavailable`** (`PLAINTEXT_UNAVAILABLE`), before anything, so nothing is reserved, recorded or decrypted. This is the interim of the coordinator's ruling 3 for T94l, point 3; T94l.1 replaces it with the disclosure gate;
   2. refuses a selection over 16 source scopes `bounds_exceeded` (decision 5);
   3. reserves the source scopes for the export (ADR-325 decision 6);
   4. calls T70's `decide` with the principal's own credential, which `contentMethods` passes.

   `open` takes no credential and none is kept for it. A reference-only export passes; its decision is recorded and nothing is decrypted or delivered, because `contentMethods` opens only a plaintext decision (`kernel/src/content.ts:232–237`).
3. **The export configuration** is one optional member, `LiveCoreDeps.exports?: readonly ExportDestination[]` (`live.ts`). `LiveCoreConfig` is I-JSON and holds no adapter. `ExportDestination` is a new `sdk` export, classed as assembly code (ADR-296 decision 3): `{ id, deliver(chunk), erase? }`.
   - The default is none, so every export is refused `export_unconfigured` before any release call (`content.ts:204–208`).
   - `contentMethods` takes the ids; the release's `deliver` routes each chunk by `recipient.id`.
   - The engine role's start checks the list first (`checkExports`). An id that repeats, fails `id("destination")` (`bodies.ts:613`) or has no `deliver` is refused `config_invalid` at `["deps", "exports", n]`, and no engine starts. So no export can deliver and then fail its provenance.
   - **REQ-POS-215's "recorded on the ledger"** reads as: each export's decision (`content.disclosure.authorized`, binding the recipient's digest) and its provenance record (`data.copy.published`, naming the destination's id) are on the store.
4. **The provenance export** is one new `ledger` export in `governance.ts`, `recordContentExport(ledger, record)`, appending through the governance writer (`governanceSystem`), so the one-writer rule holds. `Governance` and `GovernanceDeps` print as before. Its record is the kernel's `ExportRecord` shape. It appends one `data.copy.published` on the system stream:
   - `sources`: the delivered items' erasure scopes, the first `items` of the selection; none for a reference-only export, as D-T79-7 and `exportRuns` read them (`governance.ts:872–875`);
   - `destination`: `{ kind: "external", id }`, with:
     - **`profile`**, the digest of `{ id: "heniochos/export-profile/content-release@1", delivery, decision: { stream, seq, hash } }`, so the record binds the decision record beside it and its delivery;
     - **`lossReport`**, the digest of each selected item that did not leave as plaintext: `{ item, digest, reason }`, with reason `reference_only` or `not_delivered`;
   - `copies: []`, `items`, `by` (the principal) and `purpose`.

   It refuses `request_invalid` a malformed record, and a reference-only record with items. A failed append is a typed refusal, which `contentMethods` turns into an unknown outcome (`content.ts:241–245`). `contracts` does not change: `copy-published@1` fits as it stands. The semver gate sizes it `export-added`, a patch: `ledger` 0.17.1.
5. **The 16-scope bound.** The release admits 32 items (`FLOW_LIMITS.selection`), but the body holds at most 16 source scopes, and provenance is recorded only after delivery. So the adapter refuses a selection over 16 distinct scopes before any reservation and decision, and the `ledger` export refuses it too, before any append.
6. **The stand-ins go** (amends ADR-311 decision 10): `release` is the adapter, and `provenance` is `recordContentExport` over the store's ledger.

## Consequences

- A reference-only export is reserved, decided and recorded beside its provenance; a plaintext export is refused with nothing recorded until T94l.1 lands (`sdk/test/engine-export.test.ts`).
- `sdk` is 0.13.0: `LiveCoreDeps` and `LiveCoreComposition` change print (`signature-changed`), a pre-1.0 major the coordinator approved (ruling 2 for T94l, point 6). No peer range moves.
- **For REC.2:**
  - what the provenance's two digests cover (decision 4);
  - the interim refusal's code, `plaintext_unavailable`, which T94l.1 ends;
  - one disclosure stream under the host owner's partition at C0;
  - the generation tuple's constants, with only the freeze count moving at C0.

## Alternatives considered

- **A member on `Governance` for the provenance.** The API report prints the interface whole, so it sizes `signature-changed` and moves `sdk`'s peer range (review 1, finding 1; ruling 1 for T94l, point 2).
- **`exportRuns` with an `include` profile.** It exports whole runs and needs a release for every ref they hold, so it cannot record a selection.
- **The configuration in `LiveCoreConfig`.** It is I-JSON, so it cannot hold an adapter.
- **Letting T70's `decide` refuse plaintext.** T70 has no such rule; its decision would be recorded first. The adapter refuses first, so nothing is recorded.

## Revisit trigger

T94l.1 lands the disclosure gate, which replaces decision 2's interim refusal. Or a principal other than the host's owner can export at C0, which needs a disclosure stream per principal. Or C1 adds a second store scope to one engine.
