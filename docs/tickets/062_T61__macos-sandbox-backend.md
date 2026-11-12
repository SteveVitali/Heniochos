# T61 — macOS sandbox backend

- **Sequence:** 62 of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T48, T60
- **Run:** `implement-spec spec=docs/tickets/062_T61__macos-sandbox-backend.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1230 changed lines excl. generated/fixtures

## Goal

Build the default-on macOS backend of the local `sandbox`: a generated deny-default SBPL profile (writes confined to the workspace and run temp, REQ-SEC-104's protected set denied inside writable roots, the C0 `fs.read` preset with both credential lists forbidden, outbound network only to the egress broker's port, Unix sockets only to granted paths), every agent-spawned command run under `/usr/bin/sandbox-exec` at its fixed path, an explicit spawn-environment allowlist with recorded names and the fingerprint refusal, the start-up capability probe with enforcement level and platform facts, the macOS support entry, and the local `ComputeFence` with `StopEvidence`. If enforcement cannot be established, a restricted command is refused, never run unwrapped. The generator is the mechanism for two Amendment 1 items: REQ-POS-408's protected VCS set (A-08) and REQ-POS-1306's read-only-workspace profile (A-11), both implemented in T64.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.3](../2_canonical_spec.md#s5-3): [REQ-POS-613](../2_canonical_spec.md#req-req-pos-613)
  - [§7.1](../2_canonical_spec.md#s7-1): [REQ-ARCH-1104](../2_canonical_spec.md#req-req-arch-1104), [REQ-SEC-100](../2_canonical_spec.md#req-req-sec-100), [REQ-SEC-102](../2_canonical_spec.md#req-req-sec-102), [REQ-SEC-104](../2_canonical_spec.md#req-req-sec-104), [REQ-SEC-108](../2_canonical_spec.md#req-req-sec-108), [REQ-SEC-110](../2_canonical_spec.md#req-req-sec-110)
  - [§7.2](../2_canonical_spec.md#s7-2): [REQ-SEC-408](../2_canonical_spec.md#req-req-sec-408), [REQ-SEC-409](../2_canonical_spec.md#req-req-sec-409)
  - [§13.4](../2_canonical_spec.md#s13-4): [REQ-PLAT-314](../2_canonical_spec.md#req-req-plat-314)
  - the row that places the `process-env` weaker mode at C1 (T60's row, read only): [REQ-SEC-412](../2_canonical_spec.md#req-req-sec-412)
- **Spec sections:** [§7.1](../2_canonical_spec.md#s7-1) section text above its table (the `sandbox` part's round-1 posture under Q-41, Q-42, Q-43 and Q-58); REQ-POS-408's and REQ-POS-1306's rows in [§9.6](../2_canonical_spec.md#s9-6) as amended (A-08, A-11), read only for the profile hand-off to T64; [§3.4.2](../2_canonical_spec.md#s3-4-2) and `leg-amendments-r1.csv` condition INJ-03h.
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R31b/R31a (REQ-POS-408, item A-08) and R30b/R30a (REQ-POS-1306, item A-11, whose ADR T64 owns).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - S1:512, :514, :516, :520, :522 (`docs/research/S1_local_sandbox.md`)
  - S4:1360, :1361 (`docs/design/S4_credentials_egress.md`)
  - X5:1206 (`docs/research/X5_risks_landscape_delta.md`)
  - L5:492 (`docs/design/L5_deployment_topologies.md`)
  - P6:776 (`docs/research/P6_vendor_harness_sdks.md`)
  - S1 F8, F19 and F22 on Seatbelt from `/usr/bin/sandbox-exec` (S1:141, :308, :384); S3:1261 (the C0 `fs.read` preset) (`docs/design/S3_authority_capabilities.md`)
- **Hand-off:** `docs/decomposition-prompt.md` [§4.2](../decomposition-prompt.md#inv-safety) (default-on, fail-closed; the fixed path re-checked at each macOS major; Linux only if LV-12 passes; Windows refuses) and [§8.1](../decomposition-prompt.md#obl-002) (OBS-S1-003 at each macOS major).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the OQ-03 and OQ-04 answers).
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026; SD-175 the credential patterns and keyed-fingerprint matching); T9 (SD-032 the effect lifecycle types, `StopEvidence` and `ComputeFence`); T10 (SD-176 the spawn-environment contract and `PlacementCredentials`); T11 (SD-193 the backend-neutral `SandboxProfile`); T16 (SD-015); T46 (SD-090 sandbox conventions and probe shapes, SD-091 the support statement, SD-093 the credential lists, SD-094 narrow-only layering, SD-189 the `ExecHandle` crash and timeout seam); T48 (SD-092 the workspace manifest); T49 (SD-113 `CompiledAuthority` with per-placement profiles and protected paths); T59 (SD-100 the broker protocol); T60 (SD-101 `FingerprintKey` and the scrub, SD-102 credential bindings and placeholders).

## In scope — deliverables

1. **The SBPL profile generator (SD-096).** A deny-default profile from T49's per-placement `SandboxProfile`: no network and an absent field meaning deny; writes only to the workspace and the per-run temp; reads under the C0 `fs.read` preset with both credential lists forbidden and an ask elsewhere; outbound network admitting only T59's broker port; Unix sockets only to granted paths; inside writable roots, writes denied to REQ-SEC-104's set (harness configuration, agent instruction, hook and MCP configuration, shell start-up files, VCS hooks and configuration, not the rest of `.git`); a read-only-workspace variant with no writable workspace root. The last two are the mechanisms of REQ-POS-408 (A-08) and REQ-POS-1306 (A-11) in T64. (REQ-SEC-100, REQ-SEC-102, REQ-SEC-104)
2. **Execution under `/usr/bin/sandbox-exec`.** Every agent-spawned command run under the fixed system path with the generated profile, by default and with no unwrapped path; a restricted command refused with a typed reason when enforcement is unavailable, never a fallback; a startup warning when a dependency is missing; Windows reported as a declared lower tier (T46's refusal). The Linux clause of REQ-POS-613 and REQ-SEC-100 is the Linux helper's (T108, T109). (REQ-POS-613, REQ-SEC-100)
3. **The spawn environment (SD-095).** An explicit allowlist per placement with its names recorded, never the parent environment or a scrubbed copy; variables imported as secrets removed from the orchestrator's environment before any spawn; declared credentials denied or replaced by T60's per-placement placeholders; a placement refused when an allowlisted value equals a bound secret by the per-run keyed fingerprint or matches a credential pattern, always at C0: REQ-SEC-409's `process-env` exception is unreachable, because that weaker mode is C1 (REQ-SEC-412); workspace files never a credential source. (REQ-SEC-108, REQ-SEC-408, REQ-SEC-409)
4. **The start-up probe and the support entry.** A capability probe under the real policy that records the enforcement level and platform facts on the run; the macOS support entry naming each release on which the probe set passed, filling T46's support statement; the macOS version recorded per run and an unprobed major declared an unverified tier. (REQ-SEC-110, REQ-ARCH-1104)
5. **Admission state outside the box.** Admission state kept outside workspaces and sandbox profiles, with the C0 records protected (unwritable to sandboxed processes). (REQ-PLAT-314)
6. **The local `ComputeFence` (SD-097).** The one local process-group implementation, stop with `StopEvidence`, implementing the seam REQ-DX-154 names (stamped by T25), for T39's recovery and LV-02; T46 keeps only T9's seam or a fake.
7. **Sandbox kit cases** for the above, for T97's compute kit.

## Out of scope

- Sandbox core, the Windows refusal and the support-statement record: T46. The workspace manifest: T48. `CompiledAuthority`: T49. The egress broker: T59. The secret broker: T60.
- REQ-POS-408 and REQ-POS-1306 themselves, and the OQ-03 items 1 and 2 checks (REQ-POS-518 in T49, REQ-POS-209 in T64): their owning tickets, using this generator and probe.
- The Linux helper and its LV-12 matrix: T108, T109, T120 (1b). Compute conformance and the egress kit: T97.
- Later slices: transactional C1 SQL placement of admission state (REQ-PLAT-314's C1 slice).
- The live closures: LV-03 (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-05 (T104; T121).

## Acceptance criteria

- [ ] AC1 — On the named host, generated profiles under `/usr/bin/sandbox-exec` deny: a write outside the workspace and run temp; a read under either credential list; any outbound connection except to the broker port; a Unix socket outside the granted paths. A policy with a missing field compiles to deny. A read outside the preset reaches the ask outcome, which with no approval channel is the typed deny. Each denial is paired with an allowed counterpart that succeeds. (REQ-SEC-100, REQ-SEC-102) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Inside the workspace, writes to each REQ-SEC-104 path are denied, including `.git/hooks` and `.git/config`, while `git commit` succeeds (Amendment 1, A-08; T64's REQ-POS-408). The read-only-workspace variant denies every workspace write and allows reads (A-11; T64's REQ-POS-1306). (REQ-SEC-104) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A static check finds no spawn path that bypasses `sandbox-exec`; the binary is invoked only by its fixed absolute path; with enforcement made unavailable (the probe failing), a restricted command is refused with a typed reason and no process starts; a missing dependency produces a startup warning. (REQ-POS-613, REQ-SEC-100) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A spawned process sees exactly the allowlisted names, recorded on the run, and none of the parent's other variables; an imported secret is absent from the orchestrator's environment before the first spawn; a declared credential appears only as its placeholder. An allowlisted value equal to a bound secret or matching a fake-credential pattern always refuses the placement at C0, even in a fixture that supplies a `process-env` exposure grant: that exception of REQ-SEC-409 is unreachable, the mode being C1 (REQ-SEC-412), and no code path for it is built; a credential in a workspace file is never imported. (REQ-SEC-108, REQ-SEC-408, REQ-SEC-409) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Every run records the probe's enforcement level and platform facts; the support entry lists the releases on which the probe set passed, and a run on an unlisted major is marked a declared unverified tier. (REQ-SEC-110, REQ-ARCH-1104) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A sandboxed command cannot write the admission records, and no admission state is read from inside a workspace or profile. (REQ-PLAT-314) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The local `ComputeFence` stops a fixture process group and returns `StopEvidence` that T39's recovery accepts; a child that survives the stop yields no stop evidence. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-1104, REQ-PLAT-314, REQ-POS-613 and REQ-SEC-100, -102, -104 and -110 on LV-03 (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-SEC-108 and -408 on LV-05 (T104; T121); the HOST row REQ-SEC-409 on LV-05 at both gates (T104; T121), bound to the composed run's build and stores (SR-03). All except REQ-SEC-409 are spine rows. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-SEC-100 on LV-03 by INJ-03h (a built-in read of a harness-created file outside every preset path reaches the ask outcome, the typed deny of REQ-SEC-607 in the leg's runs). AC1 covers it at fixture layer. The live condition itself is owed to T102 and T121 and recorded by this contract's leg-closure record AC. (REQ-SEC-100) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADRs: SD-095, SD-096 and SD-097. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-1104
REQ-PLAT-314
REQ-POS-613
REQ-SEC-100
REQ-SEC-102
REQ-SEC-104
REQ-SEC-108
REQ-SEC-110
REQ-SEC-408
REQ-SEC-409

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (default-on, fail-closed; the fixed system path; the credential lists unreadable; macOS only at C0), **secrets** (no secret in a spawned environment or argv), **library of parts** (native helpers behind the exec boundary; no install scripts), **live-first acceptance**, **reserved strings** (the credential list names exactly), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-095 Spawn-environment implementation on macOS (allowlist, `PlacementCredentials.env` merge, guard hook) (consumers T82, T98, T108, T109); SD-096 macOS SBPL profile generator (consumers T97, T102); SD-097 Local process-group `ComputeFence` implementation with `StopEvidence`, the only one (T46 keeps only T9's seam or a fake; T39's scope points here) (consumers T83, T103, T108).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-032 (T9); SD-176 (T10); SD-193 (T11); SD-015 (T16); SD-090, SD-091, SD-093, SD-094, SD-189 (T46); SD-092 (T48); SD-113 (T49); SD-100 (T59); SD-101, SD-102 (T60).
- **Anchors to re-confirm at build time:** S1:512–522 (the row anchors); S1 F8, F19, F22; S3:1261; S4:1360–1361; X5:1206; L5:492; P6:776.
- **Open questions and gaps:**
  - OQ-03 (answered, accept all five) and OQ-04 (answered, Minimal mode): this ticket is the mechanism of items A-08 and A-11 (AC2) and of the item 1 and 2 checks in T49 and T64; nothing is withheld.
  - OQ-02 (answered, Mixed): REQ-SEC-100's LV-03 residual cell is now defined by INJ-03h (AC9); it is no longer unscorable.
  - Gap MAP-MC G5 (class 2): T46 owns the support statement and `platformsClaimed`; this ticket fills the macOS entry (AC5).
  - Gap MAP-MC R6 (class 1): the `SandboxProfile` shape comes from T11 (SD-193).
  - Release-fact read OBS-S1-003 (hand-off §8.1): each macOS major re-checks the fixed path and re-runs LV-03.
