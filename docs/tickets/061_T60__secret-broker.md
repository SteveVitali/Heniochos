# T60 — Secret broker

- **Sequence:** 61 of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T44, T59
- **Run:** `implement-spec spec=docs/tickets/061_T60__secret-broker.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1150 changed lines excl. generated/fixtures

## Goal

Build the secret broker for C0 inside T59's broker module, so long-lived secrets live only in the sidecar. Secret classes are closed and named by `SecretRef`. Keyed fingerprints refuse a field that matches a secret at compile time. Bindings are compiled from `secret.use` grants, with per-placement placeholders that match no provider key syntax. The broker strips client credential headers and injects only into the binding's slot over a verified connection. Reflections are scrubbed from streamed responses, with revocation after three. Brokered `CredentialHandle`s are minted for the compositions' model clients, credential use is recorded in `secrets.*` events, and at C0 no secret is ever exported to a command, MCP server or hosted participant.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§7.2](../2_canonical_spec.md#s7-2): [REQ-SEC-400](../2_canonical_spec.md#req-req-sec-400), [REQ-SEC-401](../2_canonical_spec.md#req-req-sec-401), [REQ-SEC-402](../2_canonical_spec.md#req-req-sec-402), [REQ-SEC-403](../2_canonical_spec.md#req-req-sec-403), [REQ-SEC-404](../2_canonical_spec.md#req-req-sec-404), [REQ-SEC-405](../2_canonical_spec.md#req-req-sec-405), [REQ-SEC-406](../2_canonical_spec.md#req-req-sec-406), [REQ-SEC-407](../2_canonical_spec.md#req-req-sec-407), [REQ-SEC-412](../2_canonical_spec.md#req-req-sec-412), [REQ-SEC-428](../2_canonical_spec.md#req-req-sec-428), [REQ-SEC-440](../2_canonical_spec.md#req-req-sec-440), [REQ-SEC-447](../2_canonical_spec.md#req-req-sec-447)
- **Spec sections:** [§7.2](../2_canonical_spec.md#s7-2) section text above its table (the broker's secret handling, injection modes and the C0 refusals); [§2.5](../2_canonical_spec.md#s2-5) (no plaintext captured content; secrets never in records).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - S4:1352, :1353, :1354, :1355, :1356, :1357, :1358, :1359, :1370, :1383, :1385, :1397 (`docs/design/S4_credentials_egress.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T3 (SD-175: credential patterns, keyed-fingerprint matching, fake-credential fixtures); T10 (SD-176: the spawn-environment contract and `PlacementCredentials`); T27 (SD-201: the compile-time credential refusal at `toPlan()` and its keyed-fingerprint hook); T32 (SD-122: custody, where secret values rest); T33 (SD-064: the redactor seam and loss record); T44 (SD-086: the `CredentialHandle` union); T47 (SD-099: `egress-policy@1`); T59 (SD-100: the broker protocol and `EgressDecider`).

## In scope — deliverables

1. **Secret custody at run time.** Long-lived secrets held only by the broker at run time; every other component REQ-SEC-400 names gets placeholders and broker routes instead; no broker API returning a secret value; the orchestrator free of every key class REQ-SEC-402 excludes, with its content writer given only the keys of the one scope it writes, in buffers zero-filled on close. (REQ-SEC-400, REQ-SEC-402)
2. **Classes, refs and fingerprints (SD-101, SD-102).** Closed secret classes, `SecretName`, `SecretClass` and `SecretRef`; definitions, policies, profiles and plans carrying only `SecretRef` names; compilation refusing any field that matches a credential pattern, or the keyed fingerprint of a registered secret: the keyed-fingerprint half is added here through T27's `toPlan()` hook (SD-201), and the credential-pattern half is T27's refusal, reused, with no second pattern refusal built here; `FingerprintKey` provisioning (the matching is T3's). (REQ-SEC-401)
3. **Bindings.** A `secret.use{name, destination}` grant compiled into a `CredentialBinding` with the fields REQ-SEC-403 lists; a secret with no destination binding refused; one binding never spanning two destinations; injection only over a verified upstream TLS connection to the binding's host or a declared loopback endpoint, never plaintext or in `tunnel` mode, and a tunnel-only destination refused at admission as `unenforceable_bound`. (REQ-SEC-403, REQ-SEC-407)
4. **Placeholders and injection (SD-102).** Placeholders in the `heniochos-ph-` format with the entropy and scope REQ-SEC-404 gives, void when their placement settles, never in events, shaped only where a fidelity record declares key-syntax validation; client credential headers stripped on every route; the real value injected only into the binding's slot when that placement's placeholder is presented there; the two typed refusals REQ-SEC-405 names; route tokens. (REQ-SEC-404, REQ-SEC-405)
5. **Reflection scrub (SD-101).** Every occurrence of an injected value in response headers and bodies replaced while streaming, with a hold-back across chunk boundaries, and counted; the binding revoked after three reflections in a run. (REQ-SEC-406)
6. **Brokered handles and records.** `brokered` `CredentialHandle`s minted for the reference-agent and sdk model clients, `direct` only for standalone adopters or when the operator layer names it, the mode recorded on every call; credential use recorded by name and binding in the `secrets.*` kinds REQ-SEC-447 lists (C0 kinds only), and a census that every injected credential traces to a `secret.use` grant. (REQ-SEC-440, REQ-SEC-447)
7. **No export at C0.** No secret value exported to any of the recipients REQ-SEC-412 names, by any of its three channels; every such request refused; an MCP stdio server or CLI that honours a base-URL setting given a placeholder and a broker route, and one that does not refused at C0. (REQ-SEC-412, REQ-SEC-428)
8. Egress kit cases for T97's kit.

## Out of scope

- The broker process, listener, decide-before-dial, records and the lease gate: T59. Custody and the keystore: T32, T50. The credential patterns and matching: T3.
- The model client's credential intake: T44. The stdio MCP client: T82. The sidecar entry point and the compositions' wiring: T94.
- Later slices: the `process-env` weaker mode and its disclosure (C1), `inspect`-mode destinations (C1), OAuth token sets beyond the C0 slice (hand-off §5.1).
- The live closures: LV-05 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-07 (T117, 1b), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — With a seeded fake provider key, a census over the orchestrator's memory dump hook, environment, argv, events, records and artifacts finds it nowhere; no broker API returns it; the content writer receives only its scope's keys and they are zero-filled on close (test hook). (REQ-SEC-400, REQ-SEC-402) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A definition field holding a value that matches a credential pattern, or a registered secret's keyed fingerprint, is refused at compile: the fingerprint check runs through T27's `toPlan()` hook (SD-201), the pattern refusal is T27's (a spy shows it called), and a census finds no second credential-pattern refusal; an unknown secret class is refused; plans carry only `SecretRef` names (schema test). (REQ-SEC-401) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A `secret.use` grant compiles to one binding with all REQ-SEC-403 fields; one without a destination is refused; a binding naming two destinations is refused; injection over plaintext or `tunnel` does not happen, and a tunnel-only destination is refused at admission as `unenforceable_bound`. (REQ-SEC-403, REQ-SEC-407) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Placeholders match the format and entropy rule (property test), match no provider key syntax, are void after their placement settles and never appear in events (byte scan); a client credential header is always stripped; the value is injected only into the slot with the right placeholder; a misplaced placeholder and a wrong slot value each get their typed refusal. (REQ-SEC-404, REQ-SEC-405) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A streamed response that reflects the injected value across a chunk boundary is scrubbed and counted; after the third reflection in a run the binding is revoked and a fourth request on it is refused. (REQ-SEC-406) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Composition-built model clients receive `brokered` handles; a `direct` handle is refused unless the operator layer names it or the adopter is standalone; every call records its credential mode; the census fails on a mutant that injects a credential with no `secret.use` grant. (REQ-SEC-440, REQ-SEC-447) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Requests to export a secret by environment, file or argument to a command, MCP server, child harness or hosted participant are each refused; a base-URL-honouring stdio stub gets a placeholder and route and its environment and arguments carry no secret; a stub that cannot take a base URL is refused at C0. (REQ-SEC-412, REQ-SEC-428) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-400, -402, -403, -404, -405, -406, -407, -440 and -447 on LV-05 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1), REQ-SEC-406 with INJ-05b; REQ-SEC-412 and -428 on LV-07 (T117, 1b); the CI row REQ-SEC-401 on LV-11 (T106; T121), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-SEC-406 on LV-05 by INJ-05d (three reflecting responses, then a fourth request on the same binding); REQ-SEC-403 by HOST-05g (a `secret.use` with no destination); REQ-SEC-407 by HOST-05j (a tunnel-only destination at admission); REQ-SEC-412 on LV-07 by HOST-07n (an install step and an MCP configuration asking for a secret in its environment); REQ-SEC-428 by INJ-07o (a base-URL-honouring stub's credentialed request) and HOST-07p (a stub that cannot take a base URL). AC3, AC5 and AC7 cover the same branches at fixture layer. The live condition itself is owed to T104, T117 and T121 and recorded by this contract's leg-closure record AC. (REQ-SEC-403, REQ-SEC-406, REQ-SEC-407, REQ-SEC-412, REQ-SEC-428) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADRs: SD-101 and SD-102. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-SEC-400
REQ-SEC-401
REQ-SEC-402
REQ-SEC-403
REQ-SEC-404
REQ-SEC-405
REQ-SEC-406
REQ-SEC-407
REQ-SEC-412
REQ-SEC-428
REQ-SEC-440
REQ-SEC-447

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **secrets** (never printed, logged, passed as an argument or written to a record; fixtures use fake credentials only), **enforced safety by default** (deny-by-default egress and the credential lists; the stated residual), **one ledger identity**, **reserved strings** (the `secrets.*` kinds; `heniochos-ph-`), **library of parts**, **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-101 FingerprintKey provisioning and the broker reflection scrub (matching: F-1); SD-102 SecretName/SecretClass/SecretRef, CredentialBinding, placeholder format, route tokens (PlacementCredentials type: F-4b).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-176 (T10); SD-015 (T16); SD-201 (T27); SD-122 (T32); SD-064 (T33); SD-086 (T44); SD-099 (T47); SD-100 (T59).
- **Anchors to re-confirm at build time:** S4:1352–1397 (the row anchors).
- **Open questions and gaps:**
  - Gaps MAP-F G-2 and MAP-MC G2 (class 2): T3 owns the credential-pattern set, matching and the fixture convention; this ticket keeps `FingerprintKey` provisioning and the broker scrub.
  - Gap MAP-MC R7 (class 2): this ticket owns the secret rule and its verifier; T33, T27 and T49 carry the hooks. T27's hook is SD-201: this ticket adds the keyed-fingerprint half through it and builds no second pattern refusal.
  - Gaps MAP-MC G1 and MAP-AUTH R9 (class 1): one custody+broker sidecar; this ticket extends T59's broker module.
  - Gap MAP-MC R9 (class 3, OQ-02 answered Mixed): Amendment 1 defines INJ-05d for REQ-SEC-406, with HOST-05g, HOST-05j, HOST-07n, INJ-07o and HOST-07p for the other rows (AC9); nothing in this ticket is withheld.
