# T82 — tools-mcp stdio client

- **Sequence:** 83 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T16, T69, T80
- **Run:** `implement-spec spec=docs/tickets/083_T82__tools-mcp-stdio-client.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1100 changed lines excl. generated/fixtures

## Goal

Ship the `tools-mcp` satellite: the stdio MCP client over the official v2 client library with the revision negotiated explicitly (2026-07-28 preferred, a typed refusal on no overlap, the negotiated revision recorded), `protocol` modes and the required-server refusal, list caching with recorded surfaces, the break and re-issue rule, refused elicitation and sampling, the unadmitted-server default read through T80's admission records, stdio servers inside the default-on sandbox with no keystore access, and the C0 typed refusal of every HTTP MCP server (Amendment 1, A-16). Add the `tools-mcp` stage to the `tools` kit's S2 bare-loop adoption. This is round 1's OBS-003 negotiation fixture for the stdio client (hand-off §8.2).

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.3](../2_canonical_spec.md#s9-3): [REQ-ARCH-1103](../2_canonical_spec.md#req-req-arch-1103), [REQ-KRN-405](../2_canonical_spec.md#req-req-krn-405), [REQ-KRN-433](../2_canonical_spec.md#req-req-krn-433), [REQ-KRN-434](../2_canonical_spec.md#req-req-krn-434), [REQ-KRN-435](../2_canonical_spec.md#req-req-krn-435), [REQ-KRN-436](../2_canonical_spec.md#req-req-krn-436), [REQ-KRN-437](../2_canonical_spec.md#req-req-krn-437), [REQ-KRN-440](../2_canonical_spec.md#req-req-krn-440), [REQ-KRN-441](../2_canonical_spec.md#req-req-krn-441), [REQ-POS-616](../2_canonical_spec.md#req-req-pos-616), [REQ-SEC-300](../2_canonical_spec.md#req-req-sec-300), [REQ-SEC-338](../2_canonical_spec.md#req-req-sec-338)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-POS-311](../2_canonical_spec.md#req-req-pos-311), [REQ-POS-419](../2_canonical_spec.md#req-req-pos-419)
- **Spec sections:** [§9.3](../2_canonical_spec.md#s9-3) section text above its table and its Tiers paragraph as amended (C0 refuses an HTTP MCP server); [§8.3](../2_canonical_spec.md#s8-3), the Tiers paragraph as amended (`tools-mcp` reads admissions through a `contracts` seam).
- **Amendment record:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries E019 and R35b to R37a (A-16, the HTTP clauses of REQ-KRN-433, -441 and REQ-POS-616; operator answer OQ-14) and E018 (A-13).
- **Leg amendment:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`, the LV-07 rows for INJ-07f, INJ-07i, HOST-07j, INJ-07k, INJ-07q and HOST-07r (spec [§3.4.2](../2_canonical_spec.md#s3-4-2)).
- **Hand-off:** [§8.2](../decomposition-prompt.md#obl-003) (OBS-003, the adapter negotiation fixture); `docs/research/A2_artifacts/standards-pins.csv`, the MCP rows (the pinned revisions).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K3:1769, :1805, :1806, :1807, :1808, :1809, :1812, :1813 (`docs/design/K3_tools_aci.md`)
  - P3:1017 (`docs/research/P3_pi_openclaw.md`)
  - P4:1010 (`docs/research/P4_opencode_kilo_qwen_gemini.md`)
  - P6:779 (`docs/research/P6_vendor_harness_sdks.md`)
  - S6:970, :1026 (`docs/design/S6_supply_chain_trust.md`)
  - X5:1205 (`docs/research/X5_risks_landscape_delta.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T10 (SD-176) and T61 (SD-095): the spawn-environment contract and its macOS implementation; T13 (SD-178, SD-180): `CallOutcome`, concurrency and stop-kind types; T15 (SD-013) and T16 (SD-014): the install policy and licence records for the client library; T22 (SD-051): trust refusal codes; T54 (SD-135): `ToolDefinition` and effect-class derivation; T60 (SD-102): `secret.use` and credential bindings; T68 (SD-136, SD-138): the intake pipeline and concurrency classifier; T69 (SD-139 and the `tools` kit); T80 (SD-142): `admission@1` and the trust emission.

## In scope — deliverables

1. **Client and negotiation.** The official v2 client library as the satellite's one third-party runtime dependency, admitted under T14 to T16's policies; revision negotiation set explicitly (stdio `server/discover` probe for 2026-07-28, the accepted older revisions, a typed refusal on no overlap), never inferred from SDK default constants, the negotiated revision recorded per server and on every MCP effect; `protocol: auto | legacy | 2026-07-28` with `auto` as default, and a required server whose negotiation fails refusing the run with `unsupported_requirement`. C0 has the stdio client only; the ACP clauses of REQ-ARCH-1103 are C1. (REQ-ARCH-1103, REQ-KRN-433, REQ-KRN-434, REQ-POS-419, REQ-POS-616)
2. **Lists and breaks.** Tool lists cached per server and credential identity for `ttlMs`; a list-change notification refreshes the cache and yields a new recorded surface (T54's snapshot) ahead of the next model request, with changed summaries appended; a broken response stream re-issued only for `pure`, `observe` or naturally `idempotent` effect classes, otherwise settled `unknown`. (REQ-KRN-435, REQ-KRN-436)
3. **Input requests.** Never auto-fulfilled: elicitation refused with a typed reason at C0, sampling refused, roots answered from the workspace manifest only on legacy connections. (REQ-KRN-437)
4. **The unadmitted-server default.** A server without a trust-admission record (read through T80's records and T11's types) gets the row's fixed defaults (`irreversible`, server-exclusive, `untrusted` output, a scoped `mcp.call` requirement) regardless of annotations; an admitted server's annotations lower class and concurrency only through its admission mapping, and annotations are policy inputs that never grant authority. (REQ-KRN-440, REQ-POS-311)
5. **Process isolation and secrets.** Every stdio server starts inside the run's sandbox, its profile compiled for its placement from the run's grants, an environment allowlist and no ambient credentials or network, and a profile the backend cannot enforce refuses the process; no keystore path in any profile and no key material over any protocol, secrets only through destination-bound `secret.use`; tools with invalid header annotations excluded individually. (REQ-SEC-300, REQ-SEC-338, REQ-KRN-441)
6. **HTTP refused at C0 (A-16).** An HTTP MCP server, and the deprecated HTTP+SSE transport, are refused with a typed reason, fail-closed. (REQ-KRN-433, REQ-KRN-441, REQ-POS-616)
7. **Kit stage.** The `tools-mcp` stage of the `tools` kit's S2 bare-loop adoption: a hand-rolled loop uses the registry, surface compiler, intake pipeline, built-ins and this client with only an `ExecHandle`, without the kernel or `compose`. (REQ-KRN-405)

## Out of scope

- The registry and surface compiler: T54; intake, outcomes and the concurrency classifier: T68; built-ins and the `tools` kit and docs page: T69. REQ-POS-304 stays in T68 at fixture layer; its MCP-bridged composed path runs through this client on LV-07 (T117).
- Admission records, tree digests and `trust.*` emission: T80; Agent Skills and skill scripts: T81. The macOS backend: T61; the secret broker: T60; the egress broker: T59.
- Later slices: the HTTP clauses of REQ-KRN-433, -441 and REQ-POS-616 (Streamable HTTP, the 400-body probe, egress-proxied HTTP servers; A-16); elicitation through the approval channel (REQ-KRN-437, C1); the ACP adapters of REQ-ARCH-1103; the dual-revision client and server adapters (round 2, hand-off §8.2); REQ-KRN-440's, REQ-SEC-300's and REQ-SEC-338's C1 slices; `tools-mcp-serve` (C1).
- The live closures: LV-07 (T117, 1b); LV-11 at GATE-LIVE-1 (T121).

## Acceptance criteria

- [ ] AC1 — Negotiation fixtures (OBS-003): against stdio stubs offering 2026-07-28, each accepted older revision and only an unaccepted one, the client probes `server/discover`, selects as the row states, refuses with a typed reason on no overlap, and the run ledger shows the negotiated revision for each server and each MCP effect; a test that changes the SDK's default revision constant leaves the negotiated result unchanged. `protocol: legacy` records `legacy`; a required server whose negotiation fails refuses the run with `unsupported_requirement`, and an optional one is dropped while the run proceeds. (REQ-ARCH-1103, REQ-KRN-433, REQ-KRN-434, REQ-POS-419, REQ-POS-616) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A list-change notification between two model requests refreshes the cache and records a new surface before the second request; a changed summary is appended and the earlier one kept; a cache keyed by a different credential identity is not reused. A broken stream re-issues a `pure`, `observe` or `idempotent` call once and settles any other class `unknown` with no re-issue. (REQ-KRN-435, REQ-KRN-436) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A server's elicitation request is refused with a typed reason and sampling is refused; roots are answered from the workspace manifest on a legacy connection and not otherwise. (REQ-KRN-437) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A tool from an unadmitted server whose annotations claim read-only is recorded `irreversible`, exclusive on its server, with `untrusted` output and a scoped `mcp.call` requirement, and its schema is validated without code generation (SD-154); the same tool from an admitted server takes a lower class only through its admission mapping; no annotation changes an authority decision. (REQ-KRN-440, REQ-POS-311) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A stdio server process runs under the macOS sandbox with the placement's compiled profile, an environment holding only allowlisted names, no ambient credentials and no network; a profile the backend cannot enforce refuses the start with a typed reason; no profile contains the keystore path and a protocol scan finds no key material; a secret reaches the server only by destination-bound `secret.use`. One of two listed tools with invalid header annotations is excluded and the other stays. (REQ-SEC-300, REQ-SEC-338, REQ-KRN-441) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — An HTTP MCP server configuration and an HTTP+SSE configuration are each refused with a typed reason before any connection, and nothing from them loads (A-16). (REQ-KRN-433, REQ-KRN-441, REQ-POS-616) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The S2 stage runs a hand-rolled loop over the registry, surface compiler, intake, built-ins and this client with only an `ExecHandle`, from packed tarballs, with no kernel or `compose` import; `tools` keeps `contracts` as its only workspace dependency and `tools-mcp` adds only `tools` and the client library (T8's graph check). (REQ-KRN-405) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-436, -437, REQ-SEC-300, -338 and REQ-POS-311 on LV-07 (T117, 1b); REQ-KRN-433, REQ-POS-419, REQ-POS-616 and REQ-ARCH-1103 on LV-07 under the Amendment 1 condition INJ-07i (T117, 1b); REQ-KRN-434 under HOST-07j, REQ-KRN-435 under INJ-07k, REQ-KRN-440 under INJ-07f, and REQ-KRN-441 under INJ-07q and HOST-07r, all on LV-07 (T117, 1b); the CI row REQ-KRN-405 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-1103
REQ-KRN-405
REQ-KRN-433
REQ-KRN-434
REQ-KRN-435
REQ-KRN-436
REQ-KRN-437
REQ-KRN-440
REQ-KRN-441
REQ-POS-311
REQ-POS-419
REQ-POS-616
REQ-SEC-300
REQ-SEC-338

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (a satellite carries the part's third-party runtime dependency; no kernel import), **enforced safety by default** (default-on sandbox; fail-closed refusal; annotations never grant), **secrets** (no key material reaches an extension), **reserved strings** (`unsupported_requirement` and the event spellings exactly as registered), **out of scope** (no HTTP MCP at C0), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-154 (T2); SD-024, SD-026 (T3); SD-176 (T10); SD-178, SD-180 (T13); SD-013 (T15); SD-014, SD-015 (T16); SD-048 (T19); SD-051 (T22); SD-135 (T54); SD-102 (T60); SD-095 (T61); SD-136, SD-138 (T68); SD-139 (T69); SD-142 (T80).
- **Anchors to re-confirm at build time:** K3:1769, :1805–1809, :1812, :1813, S6:970, :1026, X5:1205, P3:1017, P4:1010, P6:779 (the row anchors); the MCP pins in `standards-pins.csv` at the round's release-fact reads (hand-off §8.1, §8.2).
- **Kit:** this ticket adds the `tools-mcp` S2 stage; the `tools` kit and docs page are T69's.
- **Open questions and gaps:**
  - OQ-14 (answered; A-16) settles gap MAP-HAR G-MCP-HTTP (class 3): C0 refuses HTTP MCP servers and the HTTP clauses are C1 (AC6).
  - OQ-08 (answered; A-13) settles gap MAP-HAR G-TRUST (class 3) for REQ-KRN-440: the client reads T80's admission records (AC4).
  - OQ-02 (answered Mixed; A-07): INJ-07f, INJ-07i, HOST-07j, INJ-07k, INJ-07q and HOST-07r define these rows' LV-07 conditions (AC8).
  - Gap MAP-HAR R-POS304 (class 2): REQ-POS-304 is T68's; its composed path is this client on LV-07.

> Amended 2026-11-26: split at the process-placement seam by the coordinator's ruling 1 for T82 of 2026-11-26 on this ticket's plan check, which sized it at about 2,755 changed lines raw against its 1,100-line budget read at 1.75 times (about 1,925). Both are gitignored work files, cited by name and SHA256: `2026-11-26-T82-ruling-1.txt` (`a6fd158e6540a05cc6e1971ff3f38aca1c242a3f56ca82ed2021b61175a915cc`) and `T82-plan-check.md` (`7a9c12f99717e8bd374a1ed66c490f036e7f8d2cfbf6f5445e18c778234b3ffe`). The run-time insert T82a, at chain row 83a of `00_MANIFEST.md` (`083a_T82a__macos-sessions-and-tools-mcp-kit.md`; see that manifest's `## Plan extensions` line of 2026-11-26T16:12:59Z), takes from this contract: deliverable 5's backend half, the macOS backend's implementation of this ticket's session seam, a stdin pipe and streamed output under the placement's compiled profile; AC5's real-sandbox clauses, a stub stdio server under the real macOS backend with its environment, credentials, network and keystore checks, and the refusal of an unenforceable profile on the real backend, in `tooling/test/` over the built packages; deliverable 7 and AC7, the S2 stage, with where it lives, krn-221's run of a satellite member's kit, and the packed-tarball install of the satellite's third-party closure; and AC8's CI row, REQ-KRN-405 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1). Where the Goal ("Add the `tools-mcp` stage to the `tools` kit's S2 bare-loop adoption") and Notes' Kit line name this ticket as the source of the S2 stage, read T82a. § Out of scope's "The macOS backend: T61" reads T61 and T82a, and § Out of scope's LV-11 closure (T121) is T82a's row. REQ-KRN-405 goes with those ACs: T82a stamps it, and this ticket does not. REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441 split: each ticket stamps them as parts, naming the part the other holds. The generated index keeps all four at this ticket. This ticket keeps deliverables 1 to 4 and 6; deliverable 5's in-client rules (the environment allowlist, no keystore path in any profile and no key material over any protocol, secrets only through destination-bound `secret.use`, the per-tool header-annotation exclusion, and the in-client refusal when the sandbox seam reports a profile it cannot enforce); the plan check's option (b), an additive `contracts` session seam beside `ExecHandle`, never changing `ExecHandle` itself, with a child-process stand-in that is test-only; AC1 to AC4, AC6, AC5's in-client clauses at fixture layer over the stand-in, AC8's LV-07 rows and the universal phase-gate AC. By the same ruling: its ADR names the seam, `InteractiveExec`, and its methods (start, stdin write, streamed stdout and stderr, exit and kill), how the composition binds it, and what T82a must supply, and T82a needs no change to this ticket's transport (rule 3); AC4's admitted half includes the `tools` registry change, moved as the semver gate sizes it (finding 2); AC6's "nothing from them loads" reads as the ruling's four points, each held by a test, with the ADR recording why the literal form cannot hold (finding 4); and the client is handed T2's validator, never AJV's code generation (finding 5). By the operator's answer of 2026-11-26 (addendum 14, item 21, "Read it as the compute seams (Recommended)"), an `ExecHandle` plus the additive `InteractiveExec` meets REQ-KRN-405's "with only an `ExecHandle`": this ticket's ADR and T82a's record it as a C0 reading, and REC.2 settles the wording. The size budget stays 1100.

> Amended 2026-11-26: by the coordinator's worker ruling 1 for T82a of 2026-11-26 (`2026-11-26-T82a-worker-ruling-1.txt`, a gitignored work file, SHA256 `d39fc5272b1599f4c021b22d992adb401b25c1d9b14bfa3e0a2ce85bcb23dc85`), T82a was split again. The run-time insert T82c, at chain row 83c of `00_MANIFEST.md` (`083c_T82c__tools-mcp-kit-and-packed-loop.md`; see that manifest's `## Plan extensions` line of 2026-11-26T23:58:24Z), takes from T82a what the note above gives T82a from this contract's deliverable 7, AC7 and AC8: the S2 stage, with where it lives, krn-221's run of a satellite member's kit, and the packed-tarball install of the satellite's third-party closure; AC8's CI row, REQ-KRN-405 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1); and REQ-KRN-405 itself, which T82c stamps. Where the note above reads T82a for those, read T82c. T82a keeps deliverable 5's backend half and AC5's real-sandbox clauses, and stamps REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441 as parts. Nothing else here changes.
