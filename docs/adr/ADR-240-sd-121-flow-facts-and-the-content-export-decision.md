# ADR-240: SD-121, flow facts and the content export decision with revalidation at decrypt and handoff

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T70
- **Requirement ids:** REQ-HST-238, REQ-PLAT-512, REQ-SEC-241, REQ-SEC-632, REQ-SEC-702, REQ-SEC-703, REQ-SEC-704, REQ-SEC-705, REQ-SEC-707, REQ-SEC-711, REQ-SEC-712, REQ-SEC-713, REQ-SEC-718; SD-121 owned; SD-038 (T13), SD-181 (T11), SD-104 (T29), SD-110 (T31), SD-135 (T54) and SD-114 (T55) consumed
- **Spec:** §8.1, §8.2, §8.5; §2.5 invariants 2 and 3; S5 §4.1–§4.3 (S5:118–185) and §5.4 (S5:234–258); L6:357–370; S3:1496; S7:690; H2:575

## Context

S5 gives `authority`'s C0 information-flow slice two halves. S5-A binds content to its origin, readers, integrity and generations as authenticated host facts, records how labels propagate, and leaves enforcement to the C2 slice. S5-B §5.4 makes a principal's release of captured content a current, bound, finite decision, re-checked before each controlled decrypt, enqueue and handoff in one order with revocation. T13 put the label type, its joins and `untrustedSinceTrustedInput` in `contracts`, and T11 the content-release decision (`heniochos/content-release@1`). No part produced either. The registry names the flow kinds' owner `flow-facts` and the disclosure kinds' owner `content/disclosure`; neither names a part, and the spec's §8.1 rows place the C0 slice in `authority`. `authority` imports `contracts` only, so it reaches the store, the keystore, the egress broker and the context assembler through injected seams.

## Decision

- **Flow facts (`createFlowFacts`).** A fact exists only after its record commits, and only a fact the binder minted is an input (`flow_fact_unauthenticated` otherwise). A bound source's integrity comes from its admitted source kind (`FLOW_SOURCE_KINDS`, `sourceIntegrity`). Only an authenticated principal input and a trusted built-in, package or host tool are endorsed; an MCP or provider tool never is; an opaque retained state is `unknown` with opaque coverage. The API takes no content text, so a claim inside content changes no label. `sourceIntegrity` agrees with T66's assembler table for the sources both name.
- **Joins and records.** `derive`, `context` and `recover` join every input with T13's `joinFlowLabels`. Each records one of three kinds, stated with `owner: authority`, retention audit, tier C0 and the content slots `content` and `label`: `flow.label.bound`, `flow.derivation.recorded` (with the transform from `FLOW_TRANSFORMS`) or `flow.context.bound`. A record names at most 32 inputs and 16 signals. A wider join composes through intermediate derivations and never drops an input. A record shows integrity, coverage and signals; the label itself, with its readers and provenance, is sealed as captured content before the commit. The derived value's member is `derived`, because the ledger refuses its content-field name `output` inline.
- **One commit (REQ-SEC-707).** A fact's record commits in one group with the caller's own drafts for the same value, a copy's own record among them, so a crash at that commit leaves neither and no consumable fact. `recover` re-binds a value stored again to the store's current generations. It keeps every provenance edge and takes nothing from regenerated content, and an erased source refuses `source_erased`.
- **The exposure indicator (REQ-SEC-705).** Each bind appends an exposure fact. A principal input opens an interval and every other source adds its integrity. `flow.context.bound` records the indicator, which never clears the prior retained state's label.
- **Recorded, not enforced (REQ-SEC-704).** No C0 path refuses a value for its integrity, readers or coverage.
- **Restrict-only signals (REQ-SEC-718).** `restrictLabel` and `restrictVerdict` apply a classifier's, scrubber's, hook's or instruction's restriction only toward less trust, more reader policies, opaque coverage or a stricter verdict. A waiver, a restriction that would raise integrity and a malformed signal are ignored. Each signal is recorded on the fact's or the decision's record (`restricted`, `signalled`, `ignored`). An effect decision's model or judge input stays T55's raise-only `DecideFacts.advisory`. `decide` takes no waiver.
- **The export decision (SD-121; REQ-SEC-241, -632, -713).** `createContentRelease` authorizes a read or an export through T31's principal boundary (`content.read`, `content.export`). It records `content.disclosure.authorized` on the principal's authority journal (control stream), audit, C0, before any byte is decrypted. The body binds:
  - the immutable selection (count and digest);
  - the exact recipient with its route and model (digest);
  - a snake_case purpose code;
  - finite limits within L6's defaults (`RELEASE_LIMITS`: 2 MiB, 16 KiB chunks, 128 chunks);
  - an expiry within 30 minutes;
  - the generation tuple current at the decision;
  - the delivery;
  - a binding digest over all of them.

  Delivery is `plaintext` only for an explicit `plaintext: true` whose recipient handles every item's media type. Only then does the decision carry T11's `ContentRelease`, naming the committed record. Otherwise it is `reference-only`, nothing is decrypted, and only the references leave. Reads take the same rule. No label is changed by a release.
- **Revalidation (REQ-PLAT-512, REQ-SEC-711).** `open` (dispatch), each `decrypt`, each `enqueue` and each `handoff` run the pure monitor `checkRelease` in one serial order with `revoke`. The monitor refuses on a revocation (`authority_revoked`), a passed expiry, a moved binding field (`binding_mismatch`), a moved generation or item epoch (`generation_stale`), a passed limit, or a decrypt under a reference-only decision. A revocation ordered first refuses the step and zero-fills every queued chunk. One ordered after a handoff began cannot recall it. The monitor's input holds digests, generations, epochs and counters. The store's controlled decrypt is an injected port, so the monitor never holds a key or a decrypted byte.
- **The secret-use route (REQ-SEC-712).** `checkSecretUse` is conjunctive:
  - authority: a verified authorization whose `secret.use` requirement contains the route's secret and destination (T29's `contains`);
  - integrity: an authenticated, current request fact;
  - flow: every captured item the request would carry is covered by its own current plaintext export decision for that recipient and route, the L6 check C0 already requires.

  A content export decision is never secret-use authority, a secret-use authorization never opens a release, and the two are separate records (`authority.decision.recorded` and `content.disclosure.authorized`).

## Consequences

- **Versions.** `contracts` 0.30.1 is additive: four bodies and seven vocabularies under `./authority`. Every peer range stays `^0.30.0`. `authority` 0.8.0 is breaking-sized and has no dependent ranges. No graph edge was added.
- **For REC.2.**
  - The four kinds' owner is `authority`, where X1 says `flow-facts` and `content/disclosure`.
  - Their bodies are `authority`'s own C0 bodies under `heniochos/authority/`.
  - The disclosure record binds selection and recipient by digest, purpose by code.
  - Reads also need `plaintext: true` for plaintext.
  - Only `content.disclosure.authorized` is stated. Its reserved, handed-off, held and closed siblings, and a durable revocation record, are not. At C0 a revocation reaches the monitor through the injected generations (a session, policy or grant generation moved) or through `revoke` on the instance.
- **The C0 paths not exercised (REQ-SEC-707, a NONE (later) row).** These close live in the round that runs them:
  - promotion of a memory or skill (C1);
  - fork (C1);
  - the cross-custody copy XC-1, refused until its round-3 fixtures pass;
  - restore into a fresh installation (T71 and LV-08);
  - a remote or hosted recipient.
- **For T94 (the composition).**
  - It binds the sink, the label store (`ledger`'s content store sealed by `keystore`), the generations reader over the store's epochs and the identity's generations, and the authority journal and stream.
  - It binds the controlled decrypt (`ledger`'s content read through `keystore`) and the transport `deliver`.
  - It reserves budget's disclosure budgets (`createDisclosureGate`, REQ-SEC-716) before `open`.
  - It calls `checkSecretUse` from the egress decider's path for a credentialed route.
  - It maps T66's segments to bound facts, so `context` covers the assembled request.
  - Facts are authenticated in process. After a restart the composition rebinds from the durable records, and no C0 rebuild exists.

## Alternatives considered

- **Extend T11's `ContentRelease` with route, model, limits and generations.** Rejected. A new member on a landed type sizes as breaking, and the release names its decision record, so it cannot also be that record. The record binds every field, and the release names it.
- **A flow predicate on the label's readers for the secret-use route.** Rejected for C0. It would refuse every model call whose context joins private content, which §2.5's stated allowed-egress residual leaves open at C0. Label-reader rules are the C2 slice.
- **Record each signal as its own event.** Rejected. No registry kind carries one, and the records the signals act on already hold them.
- **Hold labels inline in the records.** Rejected. S5:167 keeps readers and provenance encrypted from the first write.

## Revisit trigger

The C2 IFC slice, which adds enforcement and label-reader flow predicates, or T79's `content.read` and `content.export` engine methods. Or a round that states the other `content.disclosure.*` kinds, or that makes revocation a durable record.
