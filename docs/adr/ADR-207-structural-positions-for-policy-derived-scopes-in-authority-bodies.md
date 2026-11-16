# ADR-207: Structural positions for policy-derived scopes in authority bodies

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T56a (a run-time insert after T56)
- **Requirement ids:** none indexed. Related, not stamped: REQ-RUN-223 (the content rule and its conformance case) and REQ-SEC-223 (the authority bodies' content split); REQ-SEC-201 and REQ-RUN-224 are answered below
- **Spec:** §5.1 (REQ-RUN-223, REQ-RUN-224); §8.1 (REQ-SEC-201, REQ-SEC-223); §0.1 item 1 (the adopted v4 contract); S3 §3.5 (S3:536) and §3.9 (S3:680, S3:684, S3:688); approval-contract.md:188 and :223; approval-event-overlays.csv:11; the coordinator's ruling of 2026-11-16 and its narrowing (LEDGER OPEN FINDINGS); ADR-052, ADR-057, ADR-105, ADR-108, ADR-134, ADR-186, ADR-204

## Context

T55 bounded and stated `authority.grants.bound` (ADR-204), so a real store loads the kind. The ledger then refused any header whose definition-layer request scope holds a `paths` or `cwd` member. REQ-RUN-223's check is by member name: `checkMetadataBody` refuses every `CONTENT_FIELDS` name (packages/ledger/src/append.ts:48). The adopted v4 body holds each request scope inline, as S3:642's `GrantRequest` (`GrantAdmissionOutcome.request`, approval-contract.md:223). So no run whose definition requests `fs.*` or `exec` could be admitted on a real store; a `net.fetch` request appended.

The coordinator ruled under REQ-SEC-223 on 2026-11-16, and narrowed the ruling after this insert's fresh-context review:
- Only argument-derived scopes and previews in an authority body are captured content, held by reference.
- A registry-declared position names the colliding member itself (`paths`, `cwd`), never a whole scope. It covers a scope only from the operator or user layer, a shipped preset, or a definition the embedder builds. These are structural, and the adopted v4 body is not revised.
- A scope from a repository layer, or from any other repository- or attacker-chosen source, is content and gets no position (X1:426, R2:667).
- The operator may overrule the ruling, and REC.2 reconciles it with REQ-RUN-223's wording.

This ADR records the mechanism. The ruling is the coordinator's, not this ticket's.

## Decision

1. **The kind-table member.** `KindSpec` (`heniochos/kind-spec@1`, packages/contracts/src/sources/registry.ts) gains an optional `structuralPositions`, under the same schema id (ADR-108's precedent). It is a closed list of JSON Pointers (RFC 6901), each to the colliding member itself. Its only wildcard is a whole `*` token, which matches one array index. An empty token is refused as malformed, since no member named `""` is a content field. A numeric token matches that array index or a member of that name, as RFC 6901 reads it. A kind that does not state the member has no positions, which is the behaviour before this ticket.
2. **One list of six names.** `AUTHORITY_EVENT_KINDS` in `contracts/authority` (packages/contracts/src/authority/vocabulary.ts) holds REQ-SEC-223's six kinds by exact name. The kind table has ten `authority.*` kinds, so a prefix is never the test. `ledger`'s loader imports the list. `authority`'s kinds test holds `AUTHORITY_KINDS`' keys equal to it, and a tooling test holds the generator's copy equal to it. No graph edge is added: `ledger` and `authority` already depend on `contracts`.
3. **The generator** (`tooling/registry/positions.mjs`, called from `applyKindFields`) refuses each misuse with a typed failure:
   - `structural-positions-kind`: a list on any kind outside the six;
   - `structural-positions-invalid`: a list that is not a non-empty array;
   - `structural-position-malformed`, `-duplicate` and `-slot`: a malformed, empty or repeated pointer, or one with a segment that is a declared content slot;
   - `structural-position-unresolved`, `-not-scope` and `-not-path-set`: checked against every committed body version.
     - The resolver walks the root `$ref` and `$defs` (both the pointer and the factored bare-name forms, ADR-057), `properties`, `items`, and every `anyOf` and `oneOf` branch.
     - The pointer must resolve in at least one branch.
     - Wherever it resolves, the member's parent must be the `scope` of a branch whose own `kind` is one `capability@2` constant (the `byKind` form). The constants come from the committed `capability-kind@1` schema, which the kind's `sources` then name.
     - The member must be a path set: a closed object of exactly `include` and `except`, both required, each an array of strings with authority.ts:39's pattern.
   - A `kind` that is a union beside an `anyScope` (S3's `Grant`, `QualifiedSourceGrant`) is not the `byKind` form. It is refused `not-scope` until a producer extends the resolver under its own ADR.
4. **The ledger.**
   - The loader (`packages/ledger/src/registry.ts`) checks the positions itself, because the `table` and `extensions` options bypass the generator. It refuses with `kind_spec_invalid`:
     - a list that is not an array;
     - a list on any kind outside the six, extension kinds included;
     - a malformed, empty or repeated pointer;
     - a pointer with a segment that is a declared content slot.
   - `LoadedKind.structuralPositions` carries the list, and `validateDraft` passes it to `checkMetadataBody`.
   - **The check.** Only the exact member a position names skips the `CONTENT_FIELDS` name check. Its value is still walked, so inline binary, a data URI, a reference outside the slots, and a content field inside it are still refused. So is a content field beside it, or at any undeclared position. A malformed position passed to `checkMetadataBody` skips nothing.
   - **Cycles and sharing** (amended by the coordinator's review of 2026-11-16). The ancestor chain stops a cycle. A global seen-set walks an object once wherever it is reached at a path that is no proper prefix of a declared position. Below such a path no position can match, so the verdict does not depend on where the object sits, and its first walk is the strictest. Only an object on the way to a declared position is walked again at each occurrence. So an object aliased at a declared and a later undeclared position is checked at both, and the walk stays linear: a chain of objects each holding two references to the next is walked once per object, which a visit-counting test holds.
5. **`authority.grants.bound` declares** `/admissionOutcomes/*/request/scope/paths` and `/admissionOutcomes/*/request/scope/cwd` (tooling/registry/kind-fields.json). These are the only inline request-scope members that collide with `CONTENT_FIELDS` (authority.ts:56–64): `paths` in `fs.read`, `fs.write` and `sandbox.weaken`, and `cwd` in `exec`.
   - `admissionOutcomes` holds only definition-layer requests. policy.ts:356 refuses `requests` in every other layer, a repository layer's as `widening_layer`. policy.ts:381–393 builds the outcomes from the definition document's requests alone. admit.ts:137 maps exactly those outcomes.
   - The other five kinds declare none here. Their producers (T57, T58) declare their own under the same rule, citing each scope's derivation.
   - An argument-derived scope never gets a position: it travels by content reference (REQ-SEC-223). When T58 raises `standingImports` above 0, an approval-minted `importedGrant.scope` is argument-derived (S3:536) and stays a `ContentRef` with no position. The generator already refuses a position there (`not-scope`, the `Grant` form).
6. **The residual premise.** admit.ts takes the definition layer as run-supplied data (`RunAdmission.layers`, admit.ts:57–61, :157–159). The ruling covers a definition the embedder builds with the SDK, not one read from a repository file. The ledger cannot check where a definition came from, and nothing in C0 parses a definition document. This premise is stated, not enforced. It is the embedder's to keep: a definition loaded from a repository- or attacker-chosen file must not be passed as the definition layer.
7. **Versions.** `pnpm semver` sizes `contracts` and `ledger` as breaking: `KindSpec`, `CONTRACTS_MAJOR`, `LoadedKind` and `checkMetadataBody`'s options changed. So `contracts` moves to 0.27.0, with `CONTRACTS_MAJOR` (`"0.27"`), the reference-part literal and all 16 `^0.26.0` peer ranges (ADR-052; ADR-186:34's precedent). `ledger` moves to 0.9.0. No non-breaking route holds: the member must be on `KindSpec` for the generated table and the loader to carry it.

## Why specific over general

REQ-RUN-223 and R2 state a general rule about all event metadata: "paths … are content". REQ-SEC-223 and S3 §3.9 state the rule for authority bodies, and for scopes in particular:
- REQ-SEC-223 makes "argument-derived scopes and previews" captured content, not every scope.
- S3:680 names what that means: "Scopes derived from call arguments (paths, argv, hosts, previews) are captured content."
- S3:688 holds a minted grant's scope "by `ref` when argument-derived". By implication, a scope that is not argument-derived is held inline.
- S3:536 makes a grant set's digest "a structural artifact … when every grant came from a policy document", and makes approval-minted grants captured content.

The adopted v4 body draws the same line in its types. A source grant's scope may be `SourceGrant['scope'] | EncryptedContentRef` (approval-contract.md:188). An admission outcome's request is a plain `GrantRequest`, with no encrypted alternative (:223). The specific text about this very field governs the general text about every field. This is the reading rule, not §0.1's order of precedence, which this ADR does not rest on.

## The counter-texts

- **R2 §3.9 (R2:593), "command lines, paths, arguments, outputs and messages are content".** The same line gives the rule's reason: metadata is not application-encrypted, so it must hold no captured content to stay non-sensitive. A path set the operator, the user, a shipped preset or the embedder wrote is configuration. It is not captured from the run, so R2's reason does not reach it. R2's own classes name definitions and profiles as structural (R2:667).
- **R2 §4.3 (R2:667), "anything derived from … the workspace is `content`".** This is why the narrowing gives a repository layer, or any workspace-derived scope, no position. A repository layer cannot request at all (policy.ts:356). A definition read from a repository file is workspace-derived; that is the residual premise of Decision 6.
- **X1 §7 (X1:426), "URLs/paths chosen by an attacker … are captured content".** No declared position covers an attacker-chosen path. Model output, tool arguments, approval-minted scopes and a repository layer never reach `admissionOutcomes`, and the generator refuses a position on the `Grant` form. The one gap is a definition file an attacker can edit, which the embedder must not pass as the definition layer (Decision 6).
- **ADR-057:21 and approval.ts:8, "captured content (`Encrypted*Ref`, scopes, patterns, destinations) to the keyed `ContentRef`".** That mapping applies to the leaves the adopted body types as encrypted references, such as a source grant's `EncryptedContentRef` alternative and a standing import's pattern and scope. ADR-057 itself mapped `GrantAdmissionOutcome.request` inline (`byKind`, approval.ts:328), because the body types it as a `GrantRequest`. This ADR changes no mapping.
- **CR-02 (X3:553), which moved a command line held in metadata to content.** `HandleBinding.label` carried a command line from the run's own activity, which is captured content. A policy-derived scope is not. No position here admits a command line: `exec`'s `program` and `commands` are not `CONTENT_FIELDS` names and were inline before this ticket.
- **REQ-SEC-201 (S3:1456), which lists the definition layer with the repository layer as run-time input.** REQ-SEC-201 is about authority: no such input can add a grant, lift the floor, raise a mode or change enforcement. A definition only requests (policy.ts:356, :368). Its request is granted only inside an operator or user grant (policy.ts:384–385), otherwise asked, or dropped or refused when unattended. A declared position changes where the scope's bytes are kept, inline or by reference. It does not change what the scope grants, so REQ-SEC-201 holds unchanged. That the definition is run-supplied is Decision 6's residual.

## Consequences

- A real store appends `authority.grants.bound` for a definition that requests `fs.read`, `fs.write` and `exec`. The fixture workaround (a `net.fetch` request with a comment naming the finding) is gone. `packages/ledger/test/header.test.ts` appends the header on the memory and SQLite stores.
- The content rule is weakened nowhere else.
  - The skip is one name check at one exact member of one of six kinds.
  - Every other check still runs inside it.
  - `CONTENT_FIELDS` is unchanged.
  - The ledger still validates no body against its schema at append.
- T57 and T58 consume the mechanism. Each declares only policy-derived positions, citing each scope's derivation. T72's invariant checker and byte scan honour the positions.
- **Not this ticket's: the later steps of `validateDraft`.** `checkIJson` (packages/contracts/src/json.ts) also detects cycles by the ancestor chain only, and `canonicalize` expands a shared object at each occurrence. So a body of doubled references still costs exponential work after `checkMetadataBody` passes it, as it did before this ticket. That is recorded for the coordinator, not changed here.
- The generated `InstructionSet` type prints its `workspace` member after `items` now. This is a type-checker print-order artifact of the new optional `KindSpec` member: ADR-062 orders union members canonically, but not object members. The type is unchanged, and `contracts` is breaking-sized for `KindSpec` anyway.
- **To reverse the ruling,** the operator or REC.2 deletes `authority.grants.bound`'s `structuralPositions` line from kind-fields.json and regenerates. The ledger then refuses a `paths` or `cwd` scope again, exactly as before. Admitting such runs would then need a revision of the adopted v4 body, holding request scopes by `ContentRef`, which only the operator can authorize. REC.2 may instead reword REQ-RUN-223 to name REQ-SEC-223's split.

## Alternatives considered

- **Revising the v4 body to hold each request scope by `ContentRef`.** It revises an adopted record (out of scope), and makes structural configuration erasable.
- **Skipping the name check for a whole scope, or for every authority body.** Then a `stdout` or `args` beside `paths`, or a path at any other position, would pass. The tests fail both mutants.
- **A prefix test (`authority.*`).** The table has ten `authority.*` kinds, four of them outside REQ-SEC-223.
- **A separate generated export instead of a `KindSpec` member,** to keep `contracts` additive. The loader reads `KindSpec` entries, including the `table` and `extensions` options, so the positions would be split from the entry they qualify.
- **Keeping the global seen-set at every path.** An object aliased at a declared and an undeclared position would be checked only at the first, so the undeclared occurrence would pass.
- **The ancestor chain alone.** Every shared sub-object would be walked again at each occurrence, 2^depth steps for a chain of doubled references, before the size cap applies.

## Revisit trigger

- C1 definition documents (K7): a definition read from a document or repository file. Its scopes are then workspace-derived, and the residual premise must be enforced, not stated.
- Any producer that would declare a position: T57, T58, or a later authority body.
- An `anyScope` (the `Grant` form) that would need a position.
- T58 raising `standingImports` above 0.
- A new `capability@2` kind with a path-set member.
- The operator overrules the ruling, or REC.2 rewords REQ-RUN-223 or REQ-SEC-223.
- Schema validation of bodies at append, which would let the ledger check positions against the committed schema.
