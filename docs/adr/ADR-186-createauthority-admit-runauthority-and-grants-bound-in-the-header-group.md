# ADR-186: createAuthority, admit, RunAuthority and AdmissionRefusal, with authority.grants.bound in the header group

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T49
- **Requirement ids:** REQ-SEC-215, REQ-SEC-216, REQ-SEC-240, REQ-POS-518 (shared decision SD-112); REQ-ARCH-1008, REQ-RUN-202, REQ-SEC-223
- **Spec:** §8.1 (REQ-SEC-215, -216, -240); §4.2 (REQ-POS-518); §5.1 (REQ-RUN-202); S3 §3.7 (S3:627–651, the factory and the run seam), §3.10 (S3:684, `authority.grants.bound` "run header, after `compose.plan.bound`"), §3.12 (S3:734–735); ADR-112 (the header order), ADR-133 (the grant table), ADR-134 (the kinds), ADR-139 (the operator layer)

## Context

SD-112 is this ticket's: the factory, the admission call, the run's authority and a typed refusal. Admission must record `authority.grants.bound` in the run's header group (REQ-ARCH-1008, REQ-SEC-223), and S3:684 places it after the plan binding. T23's header order (REQ-RUN-202, ADR-112) lists `ledger.run.created`, `compose.plan.bound`, `kernel.strategy.bound` and the start, and refuses any other first group, so the kind had no place there. ADR-112's revisit trigger is exactly this: "REQ-RUN-202's order gains a member". `authority` may import only `contracts`, so it cannot call the ledger; the ledger writes the header group from `RunHeader`. The grant table (ADR-133) records its bound change before it opens, through an injected recorder.

## Decision

- **`createAuthority(config, deps)`** returns `Result<Authority, Refusal>`. The config holds the host's operator and user policy layers, the protected roots, the broker's endpoints and the operator settings. A layer that does not parse refuses with the parse's code and path, and a layer other than operator or user refuses `config_invalid`. A root that is not absolute, or a missing custody or keystore root, refuses `config_invalid`, as does a missing seam. Nothing permissive is substituted (S3:734). The deps are the store, an id source, the header seam, an optional `append` for mid-run records, the trusted host's operator-layer binder and the egress check.
- **`admit(run)`** returns `Result<RunAuthority, AdmissionRefusal>`, in this order:
  1. A fallback request refuses.
  2. A run layer other than definition or repository refuses `layer_unknown`, because the operator and user layers are the host's.
  3. The layers resolve (T30). A refusal keeps its code, and `widening_layer` also becomes the refusal's one issue.
  4. A `policy@1` preset refuses `feature_unavailable` (ADR-187).
  5. The placements are checked, and the operator layer is bound over the bound floor (ADR-139).
  6. The backend is resolved, a factory by calling it.
  7. The grant table opens with an injected `check`: the pending version is compiled, probed and judged (ADR-187), and only with no issue does the recorder map the bound change to the v4 `GrantsBoundBodyV4` and call the header seam.
- **`AdmissionRefusal`** is `{ refusal, cause, issues }`. `refusal` is a `heniochos/refusal@1` value whose code is the first issue's code, or the refusing step's own. `cause` is S3's K1 reason (`denied`, `enforcement_unavailable`, `definition_invalid` or `unsupported_requirement`), and `issues` lists every enforceability issue. It is a record beside the refusal, as egress's `EgressAdmissionRefusal` is, because the refusal schema admits no extra members.
- **The bound body.** It holds the grant-set digest, version 1, the three vocabulary ids, the floor digest and `policyDigests`: each layer's digest, then the operator layer's (D-T31-4). It holds `presets` (the egress preset documents bound to the placements, by the `heniochos/egress-preset@1` schema and their digests) and the admission outcomes, with a granted request naming its grant. It holds `enforcement`: `probe` refers to `heniochos/probe-report@1` with the digest of the placements' reports as one canonical list in placement order, and `profileDigest` and `egressDigest` are the digests of the compiled profiles and policies in the same order. It also holds the mode and no standing imports at C0. A test validates it against the committed v4 schema, and `ADMISSION_SCHEMAS` holds the three schema digests equal to the committed files.
- **The header group.** `RunHeader` gains `grantsBound: { schema, payload }`, the shape of `strategy`. The ledger's `headerGroup` emits `authority.grants.bound` after `compose.plan.bound` and before `kernel.strategy.bound`. `headerOrderBreak` admits it only there and only once, and `HEADER_KINDS` names it, so a later group holding it is `header_order`. It is appended under the writer's `authority` producer (ADR-103, ADR-112). The member is named `grantsBound`, a name no other type uses: `grants` reordered the printed members of other generated types, `GenerationTuple` and `EnforcedDecisionBody` among them.
- **`RunAuthority`** holds the run id, the bound record, `view()`, `compile()` (cached per version, ADR-187), `compiles()`, `narrow` and `revoke`. A change that adds or keeps authority is judged before its record, and a refusal leaves the version as it was; a revocation is never refused (ADR-187). `derive` and the approval mint are not exposed. A change that would record an `issued` grant refuses `feature_unavailable`, because the v4 issuance body is the approval stages' (T57, T58; D-T30-5). The table stays internal (ADR-133).

## Consequences

- The kernel (T64) and the composition (T94) set `RunHeader.grantsBound` from the header seam's argument, commit the header group, and return the committed `authority.grants.bound` record.
- Until D-T30-4 states the kind's table fields, a real store refuses a header group that carries it. The ledger's own test uses a fixture kind entry, as T23 did for `kernel.strategy.bound`.
- REQ-RUN-202's text lists no `authority.grants.bound`. This ADR adds it at S3:684's place on the authority of REQ-ARCH-1008 and REQ-SEC-223, and the coordinator collects the wording for REC.2.
- `contracts` moves to 0.26.0 (the `RunHeader` signature changed), with every peer range, `CONTRACTS_MAJOR` and the reference-part literal (ADR-052). `ledger` moves to 0.8.1, because its header order admits a new kind, and `authority` to 0.2.0.

## Alternatives considered

- **Folding the body into `compose.plan.bound`**, which S3:684 allows ("R2 may fold it"). REQ-SEC-223 and REQ-ARCH-1008 name the kind itself, and the plan binding carries only digests.
- **Appending the kind in a second group before the first intent.** REQ-ARCH-1008 calls it a header group, committed once, atomically.
- **Passing an extra draft to `Ledger.createRun`.** That changes a `contracts/run` seam's signature for one member that `RunHeader` already models as `strategy`.
- **A `grants` member.** It reprinted unrelated generated types (ADR-056's printer).

## Revisit trigger

- D-T30-4 states the kind's fields, so that a real store commits the header.
- T57 or T58 lands the v4 issuance body, which `RunAuthority` then records for mints, derivations and narrowings.
- REC.2 settles REQ-RUN-202's wording.
- A run needs more than one bound record.
