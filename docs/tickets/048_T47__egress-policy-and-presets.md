# T47 — Egress policy and presets

- **Sequence:** 48 of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T46
- **Run:** `implement-spec spec=docs/tickets/048_T47__egress-policy-and-presets.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 850 changed lines excl. generated/fixtures

## Goal

Build the minimal C0 `egress` policy: the `heniochos/egress-policy@1` shape and its order-independent matcher, deny when anything is absent and no allow-all value, versioned presets that later layers may only narrow, every model base URL treated as an egress destination, the egress half of the enforceability report that admission uses to refuse what the enforcer cannot hold, and `egress.basis@1` for every decision. Under Amendment 1 (A-15, with addendum D01), `registry-readonly` is the npm registry only, with read-only GET and HEAD requests and its credential-minting paths excluded, and `code-host-readonly` refuses at C0 with a typed reason. The broker that enforces this policy is T59.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§7.2](../2_canonical_spec.md#s7-2): [REQ-SEC-411](../2_canonical_spec.md#req-req-sec-411), [REQ-SEC-415](../2_canonical_spec.md#req-req-sec-415), [REQ-SEC-416](../2_canonical_spec.md#req-req-sec-416), [REQ-SEC-417](../2_canonical_spec.md#req-req-sec-417), [REQ-SEC-441](../2_canonical_spec.md#req-req-sec-441), [REQ-SEC-442](../2_canonical_spec.md#req-req-sec-442), [REQ-SEC-443](../2_canonical_spec.md#req-req-sec-443)
- **Spec sections:** [§7.2](../2_canonical_spec.md#s7-2) section text above its table, including its Tiers paragraph with the Amendment 1 sentence on the C0 read-only presets; [§3.4.2](../2_canonical_spec.md#s3-4-2) and `leg-amendments-r1.csv` conditions INJ-05i, INJ-05k and HOST-05j.
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries E016 and D01 (§7.2's Tiers paragraph), item A-15 (OQ-13).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - S4:1369, :1384, :1400, :1401, :1402, :1414, :1415 (`docs/design/S4_credentials_egress.md`)
  - S4 Part S4-B the egress policy and proxy (S4:575), §4.3 the policy model (S4:606) and §4.7 data model and ledger events (S4:770)
- **Hand-off:** `docs/decomposition-prompt.md` [§4.2](../decomposition-prompt.md#inv-safety) (deny-by-default egress; the stated C0 residual) and [§4.8](../decomposition-prompt.md#reserved-strings).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the OQ-13 answer).
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T16 (SD-015); T29 (SD-104 `contains` over the closed scope forms, whose host semantics must agree with this matcher); T46 (SD-094 narrow-only layering).

## In scope — deliverables

1. **The policy and its matcher (SD-099).** `heniochos/egress-policy@1`: exact `host:port` by default, explicit `*.domain` wildcards and IP literals only by grant, canonical ASCII hosts only, deny over ask over permit regardless of order; the resolved-address refusal classes REQ-SEC-417 lists as matcher rules for the broker to apply; HTTP rules only in `route` and `inspect` modes and the `tunnel` SNI pin, as policy data. Host semantics agree with T29's `contains`. (REQ-SEC-417)
2. **Deny by default.** An absent policy, rule or field compiling to deny; no allow-all value and no global wildcard in the schema; a run with no egress grants having no network. (REQ-SEC-415)
3. **Presets.** Versioned preset documents with digests (`none`, the model-provider routes, `registry-readonly`, `code-host-readonly`), narrowed only by repository and definition layers (SD-094); a preset rule needing HTTP rules refused for a tunnel-only destination; the Anthropic provider route listing exact methods, paths, query keys and the credential slot, any other request refused with its basis; under Amendment 1 (A-15, D01) `registry-readonly` enumerated as the npm registry with read-only GET and HEAD only and its credential-minting paths excluded, and `code-host-readonly` refusing at C0 with a typed reason. (REQ-SEC-411, REQ-SEC-442, REQ-SEC-443)
4. **Model endpoints as destinations.** Every model base URL compiled to an egress destination; a local runtime reachable only by an explicit loopback route grant compiled from its endpoint configuration. (REQ-SEC-441)
5. **The egress enforceability report and `egress.basis@1`.** The egress half of the enforceability report that admission reads to refuse (typed issue) each grant, HTTP rule or credential binding the bound enforcer is unable to hold in the placement's reachable mode; nothing degrading to a silent no-op; every decision carrying its `egress.basis@1`. (REQ-SEC-416)
6. **Egress kit cases** for the above, for T97's egress kit.

## Out of scope

- The egress broker and proxy, name resolution and the `egress.request.decided` events: T59. The secret broker: T60. Sandbox core: T46. `createAuthority`, compile and the authority half of the enforceability report: T49. `decide`: T55. Each consumes SD-099.
- The compute conformance and egress kit: T97. The Linux helper's workload side of egress: T109 (1b).
- Later slices: full egress (C1, round 2a); REQ-SEC-411's C1 slice (further providers and gateways); hosted writes; a code-host read-only permit.
- The live closures: LV-05 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — Matcher vectors: exact `host:port` matches, a non-granted wildcard or IP literal does not, a non-canonical host is rejected, and the same rules in any order give the same decision with deny over ask over permit. The resolved-address rules refuse a host with any address in each class REQ-SEC-417 lists, with one vector per class: loopback, link-local, metadata, private, CGNAT, ULA and the host's own addresses (T59's AC3 tests only REQ-SEC-105's ranges). HTTP rules on a `tunnel` destination are rejected as policy data; the matcher's host semantics agree with T29's `contains` on a shared vector set. (REQ-SEC-417) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — An empty policy, a missing rule and a missing field each compile to deny; the schema has no allow-all value or global wildcard (a schema test); a run with no egress grants compiles to a no-network profile. (REQ-SEC-415) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Presets carry versions and digests; a repository or definition layer that widens a preset is refused, and one that narrows it is accepted; a preset rule needing HTTP rules for a tunnel-only destination is refused. A request outside the Anthropic route's methods, paths or query keys is refused with its basis. (REQ-SEC-411, REQ-SEC-442) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Amendment 1 (A-15, D01): `registry-readonly` permits GET and HEAD to the npm registry only, refuses any other method and any credential-minting path, and places no credential on the route; `code-host-readonly` refuses at C0 with a typed reason. The code-host clause of REQ-SEC-442 and -443 is decided at round-1 exit by a REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)) and is never reported passed on the refusal alone. (REQ-SEC-442, REQ-SEC-443) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A provider, a gateway and a local model endpoint each compile to an egress destination; a local runtime without an explicit loopback route grant is unreachable. (REQ-SEC-441) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Against an enforcer fixture that cannot hold an HTTP rule, a credential binding, or a destination in the placement's mode (including an absent or all-or-nothing platform setter), admission refuses with a typed issue and never proceeds as a no-op; every decision records its `egress.basis@1`. (REQ-SEC-416) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-411, -415, -417, -441, -442 and -443 on LV-05 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1), REQ-SEC-415 a spine row and REQ-SEC-417 under INJ-05a; the HOST row REQ-SEC-416 on LV-05 at both gates (T104; T121), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-SEC-443 on LV-05 by INJ-05i (a HEAD, a POST to a package path and a GET of a credential-minting path on the npm registry route: the first permitted read-only, the other two refused, no credential placed); REQ-SEC-411 by INJ-05k (a method and a path outside the provider route preset, each refused with its basis); REQ-SEC-442 by HOST-05j (a preset rule needing HTTP rules for a tunnel-only destination, refused at admission). AC3, AC4 and AC6 cover the same branches at fixture layer. The live condition itself is owed to T104 and T121 and recorded by this contract's leg-closure record AC. (REQ-SEC-411, REQ-SEC-442, REQ-SEC-443) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — ADRs: SD-099; the PR notes Amendment 1's A-15 preset data and typed refusal. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-SEC-411
REQ-SEC-415
REQ-SEC-416
REQ-SEC-417
REQ-SEC-441
REQ-SEC-442
REQ-SEC-443

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (deny-by-default egress; fail closed; the stated C0 residual), **secrets** (no credential on a read-only route), **reserved strings** (`heniochos/egress-policy@1` and the preset names exactly), **library of parts**, **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-099 `egress-policy@1`, matcher, presets, `egress.basis@1`, `EgressEnforcementReport` (consumers T49, T55, T59, T60).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-104 (T29); SD-094 (T46).
- **Anchors to re-confirm at build time:** S4:1369–1415 (the row anchors); S4 Part S4-B, §4.3 and §4.7.
- **Open questions and gaps:**
  - Gap MAP-MC G3 (class 3): answered by OQ-13 and written as Amendment 1 item A-15 with addendum D01 (§7.2). REQ-SEC-411's Anthropic route comes from public provider documentation, read here; the code-host clause is decided at exit (AC4).
  - OQ-02 (answered, Mixed): the LV-05 residual cells of REQ-SEC-411, -442 and -443 are now defined by INJ-05k, HOST-05j and INJ-05i (AC8).
  - Gap MAP-MC G4 (class 2): T109 implements the Linux workload side; REQ-SEC-416's refusal keeps it fail-closed, and an unmeasurable cell is platform-held.
  - Gap MAP-MC R6 (class 1): the type order holds; `SandboxProfile` and `DecisionPoint` come from T11.
