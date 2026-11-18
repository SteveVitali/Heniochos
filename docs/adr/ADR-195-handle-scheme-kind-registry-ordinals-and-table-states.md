# ADR-195: The handle scheme, the kind-to-owner registry, lineage-monotonic ordinals and the handle-table states (SD-132)

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T52
- **Requirement ids:** REQ-DX-149, REQ-KRN-545, REQ-KRN-546, REQ-KRN-547, REQ-KRN-548, REQ-SCOPE-305
- **Spec:** §9.1; §12.6; §13.7; K2 §6.1–§6.7 (K2:1032–1165); U1 §5.6 (U1:728–739); X1 §8; ADR-076

## Context

`contracts` (T13) already holds `HANDLE_KINDS` (`out`, `hist`, `in`, `proc`), `HandleId` as `{ kind, ordinal }`, `HandleBinding` and `HandleResolution`. `HandleBinding` carries the origin run, the lineage, the introducing item, an optional blob and an encrypted `labelRef`. `HandleResolution` is `available` (with its blob) or `unavailable` in `ended`, `erased`, `expired`, `missing`, `redacted` or `unknown`. K2 §6.3 names six states: `ok`, `erased`, `redacted`, `expired`, `unknown_handle` and `missing`. U1 §5.6 adds `proc`: a live sandbox-session binding that is kept through compaction, holds no content and resolves `ended` after its sandbox session exits or the run resumes. REQ-DX-149 allows `_`-prefixed extension kinds, but `contracts`' `HandleKind` has none, and adding one would reprint every type that uses it. K2 §6.3 lists the binding sites: `effects.effect.settled.spill` (the tools part's, DK2-3), `context.compaction.recorded.handles`, `context.edit.recorded.handles` and `ledger.input.received.handles` (C1).

## Decision

- **One grammar.** A handle prints as `<kind>:<n>`, where `n` is a positive integer with no leading zero (`printHandle`, `parseHandle`). Parsing refuses three things:
  - a positional address (`message 12`, `step:7`, a bare or bracketed index) as `handle_positional`;
  - a random or malformed id as `handle_malformed`;
  - an unregistered kind as `handle_kind_unregistered`.
- **The kind registry is data.** `HANDLE_KIND_OWNERS` maps `out` and `proc` to `tools`, and `hist` and `in` to `context` (U1:728). `handleKinds(extensions)` adds `_`-prefixed kinds with their owners, and never re-registers a first-party kind.
- **Bindings at C0.** `bindHandles` binds the four first-party kinds only. An extension kind's binding is refused `feature_unavailable` until `contracts`' `HandleKind` admits extensions, which is REQ-DX-149's C1 slice. A content kind binds its blob, and `proc` binds none (`handle_binding_invalid`).
- **Ordinals.** The handle table (`HANDLE_TABLE`, P-handles) folds the bindings of the lineage's binding sites in seq order. `nextHandle` is one more than the kind's lineage maximum. Bindings are never removed, so the maximum never falls, not even after erasure: an erased handle reads `erased` and is never rebound. A binding whose ordinal is not the next one keeps the first binding and is listed in `conflicts`. `checkBindings` refuses it before append as `handle_ordinal_invalid`. The part keeps no counter, and a test checks that no module holds a variable or a collection.
- **Inline, same group, printed after commit.** A binding rides inline in the event that creates it, so its blob reference commits in that group, and the store confirms the blob with it (REQ-RUN-219). `checkPrinted` is H3's check: it refuses any registered handle that a request prints before its binding is in the committed table (`handle_unbound`).
- **The states.** `resolveHandle` returns `contracts`' `HandleResolution`. K2's `ok` is `available`, and its `unknown_handle` is `unavailable`/`unknown`, with reason code `handle_unbound`, or the parse refusal's code for a malformed text. The reason schema is `heniochos/context/reason-codes@1` (`CONTEXT_REASONS`).
  - `erased`, `redacted`, `expired` and `missing` come from the content read.
  - A `proc` handle is `live` while the injected `live` check (the tools part's) holds. It is `ended` with reason `sandbox_session_ended` after its sandbox session exits, and `ended` with reason `resumed` once a `ledger.run.resumed` follows its binding. A process never survives a crash.
- **The C0 dereference path** is `readHandle`, `read` with a handle (K3's tool calls it), for `out` and `hist`. An `available` handle gives its bytes, with an offset and a limit. Every other state gives the typed state with no bytes, never empty bytes. Reading `in` and `proc` handles is refused `feature_unavailable` at C0 (`proc` is read through `pty_read`, C1).

## Consequences

- REQ-KRN-545, -547 and REQ-SCOPE-305 hold by construction. REQ-KRN-546 holds through the inline binding and `checkPrinted`. REQ-KRN-548 holds through `resolveHandle` and `readHandle`.
- The tools part (T68) binds `out` spills and `proc` handles through `bindHandles` and `checkBindings`. The assembler (T66) calls `checkPrinted` on each request it builds.
- A live `proc` handle's liveness is the tools part's runtime fact, injected. The fold contributes only the resume rule, so no liveness is held across a crash.

## Alternatives considered

- **Extend `contracts`' `HandleResolution` with `ok`, `unknown_handle` and `live`.** Rejected: it would reprint every user, a breaking `contracts` bump that moves every peer range. The local `LiveResolution` member covers `live` without it.
- **Bind extension kinds now, by widening `HandleKind`.** Rejected for the same reason, and REQ-DX-149 puts extension kinds in its C1 slice.
- **Rebind a reused ordinal to the newer event.** Rejected: H4 forbids reuse, and the first binding is the one the model saw printed.

## Revisit trigger

`contracts` gains extension handle kinds, a `live` resolution or K2's state names, or the tools part records sandbox-session exits as ledger facts that the fold could read instead of the injected check.
