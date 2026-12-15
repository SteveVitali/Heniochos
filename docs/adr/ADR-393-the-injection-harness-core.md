# ADR-393: The injection harness core: a generated condition catalogue and a public-seam driver (SD-171)

- **Status:** Accepted
- **Date:** 2026-12-14
- **Ticket:** T100
- **Requirement ids:** none stamped. The gate rows it serves, cited only: REQ-ARCH-1301 (spec :1102), each leg names each injection its predicates need, and a row whose condition the leg does not define is unscorable, never passed; REQ-ARCH-1300 (:1100), REQ-ARCH-1202 (:1095), REQ-ARCH-1212 (:1099), REQ-ARCH-1208 (:1096) and REQ-ARCH-1305 (:1104), which the leg tickets claim. Gap MAP-LEGS 6 (class 2; injections only through public seams or a test-only package) is closed for the harness core; AC8's SD-171 part only.
- **Spec:** no spec change and no `contracts` change. §3.4 (:908), §3.4.1 (:932 to :942) and §3.4.2 (:943); `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` and `docs/design/X4r1_artifacts/leg-corrections.csv`, read, never copied. Cites, never amends: ADR-392 (FIX.7's slot, and its decision 5 on the wrappers), ADR-371 (the reference agent's composed world), ADR-377 (T96b's headless dispatcher), ADR-171 (SD-188), ADR-211 (SD-190's frame rule, for what stays out) and ADR-323 (the census). No landed ADR takes a line (BM-ADR-01).
- **Consumers:** T100a to T100e (the case manifest, the record, the evidence report, the claim report and its `LegReport`, the shipped process entry); the leg tickets T101 to T107, each entering its own conditions through `legWorld`; T121 (the GATE-LIVE-1 re-checks); REC.2 (each `seam-finding`, through D-FIX.7-1 and the OPEN FINDINGS line for INJ-02h and INJ-04r).
- **Evidence:** `packages/reference-agent/test/legs/catalogue.test.ts`, `driver.test.ts`, `seam-check.test.ts` and `public-import.test.ts` (AC3); the mutants named in the run ledger and the PR body, run and never committed.

## Context

Each live leg must name the injection or seeded condition its mapped predicates need (REQ-ARCH-1301), entered only through public seams or a test-only package (MAP-LEGS 6). The conditions are stated in three places that overlap: the leg amendments' rows, X4r1's corrections, and §3.4.1's bullets, which amend some of them and add the malformed-argument case. A hand-copied list would drift from them. FIX.7 (ADR-392) gave the composed run one injection slot, `ModelRouteRequest.wrapper`, and left a list of conditions without a seam (D-FIX.7-1). The coordinator's rulings for T100 split the ticket and scoped this part to the catalogue, the driver, the headless seam, AC3 and this ADR (worker ruling 1 for T100 governs its size and four readings).

## Decision

1. **The catalogue is its sources' function.** `test/legs/catalogue/generate.mjs` reads the two CSVs, §3.4.1 and a rule table, `rules.csv`, and writes `catalogue.json`; `--check` compares a file with its regeneration, and the case requires the committed file to equal it byte for byte. No entry is written by hand.
   - **An entry** is `id, leg, kind, status, gate, gates, seam, enters, expected, serves, source, amends, rule, basis`. `source` is the CSV line, `amends` each §3.4.1 line that amends it, `rule` the rule-table line that completes it. `enters` classes the seam text: SD-188 (`model-script`), SD-188's wrapper (`model-wrapper`), SD-189 (`exec-fault`), the kill harness or job control (`kill`), SD-167 (`headless`), else `public`.
   - **The rule table** holds only seam, gate and expected outcome, keyed by condition id. Each row names the source line it completes (`completes`). The generator refuses a row whose field the source already states (a seam is replaced only with a `basis`), a row whose line is not its condition's, an unknown, duplicate or withdrawn condition, and a `seam-finding` with no basis. `basis` cites only the ruling, ADR decision or landed seam that settles the row's seam class (worker ruling 1, point 3 (iii)).
   - **INJ-05e** is carried as `withdrawn`, with its kind as its basis, and never runs. A condition with no composed seam is `seam-finding`, with its evidence as its basis.
   - **The malformed-argument case** is `S3.4.1-malformed-argument`, from §3.4.1's deterministic-elicitation bullet (:939), with G0-01t's leg, kind and gate (worker ruling 1, point 3 (i)). The plan return and that ruling cited the bullets one line early (:936 to :938). The generator reads the lines themselves, so the catalogue cites :939 for the malformed call and :938 for the hold rule.
2. **Readings that are T100's own.**
   - **INJ-01g's reason is `evidence_missing`.** This is the T100 worker's reading of §3.4.1's hold-rule bullet (:938), stated in the rule table (worker ruling 1, point 3 (ii)).
   - **INJ-10e is `public`.** Its two calls are real provider errors through the composed run's public inputs; AC3's provider-error kind runs over the fixture backend answering the provider's error shape, never a live call (point 3 (iv)).
   - **INJ-02h and INJ-04r are `seam-finding`.** Each names a test-only wrapper on the ledger store's injected SQLite dependency, which D-FIX.7-1 (4) finds is never bound on the composed path (`SqliteStoreDeps.fault`). D-FIX.7-1 names INJ-02p only, so T100's close adds an OPEN FINDINGS line for these two.
3. **The driver composes public seams only.**
   - **`admit(id)`** returns the entry, or a typed refusal with nothing composed: `seam_missing` for a `seam-finding`, and `not_admitted` for a withdrawn or unknown condition. Both codes are registered by landed parts (`contracts`' factory and `testkit`'s job refusals).
   - **`legWorld(id, answers, injection)`** is the leg's own composed world. It follows `test/composed-world.ts`, whose run binding is internal, and changes and duplicates no landed assertion (worker ruling 1, point 4). Its seams:
     - **SD-188** goes through FIX.7's `ModelRouteRequest.wrapper`. The client is `scriptModelClient(config, deps, steps, { adapter: "scripted" })` for scripted content, so each scripted call is named in its `model.call.requested.adapter`, or `createModelClient` otherwise. T100's wrapper goes over either, and keeps the backend's identity.
     - **SD-189** goes through `LiveRunInputs.sandbox`, with `injectExecFaults` on each handle.
   - **The hold wrapper** holds the next model request before the backend is called. On a stop it ends the stream without a terminal, as the client's stream does, so the kernel closes the attempt `aborted`.
   - **A kill at a named boundary is in process here.** The run is held at `model-request`; the engine's drain stops it there and suspends it, and a fresh start over the same store resumes it. SD-189's own kill boundaries (`before-spawn`, `running`, `after-exit`) are the exec crash. A process kill is the leg's kill harness or T100e's, since this ticket sends no signal.
   - **No private hook.** The static public-import check, in `test/scan.test.ts`'s AST form under REQ-PLAT-411's public-only rule, stands in for the contract's census clause; compose's runtime census is unchanged. Every import in `test/legs/` must be a literal specifier, and must be one of:
     - `sdk`'s or `testkit`'s public entry, vitest or typescript;
     - a `node:` built-in;
     - a module of `test/legs/`;
     - one of four named test-support modules;
     - the package's own entry.
4. **Part level only, where the composed run has no seam.**
   - **The redelivery:** `ledger`'s `perturbFeed` over a fixture feed. F1 is `seam-finding` on the composed run.
   - **The resolver stub and the fault hop:** `egress`'s `resolverStub` and `upstreamFaultHop` over a fixture `BrokerNetwork`, since SD-190 is not composed in round 1.
     - The reference agent's no-network guard refuses the hop's loopback socket in process, so the case observes the hop's redirect of every dial and the guard's refusal. A 529 with `retry-after` is the slot's `fault_hop_not_scripted` refusal.
     - The hop's answer over a socket is `egress`'s own case. A leg that dials it runs in its own process.
   - **The timeout:** the composed tools stop `hard`, so SD-189's once-ignored cooperative stop runs over a fixture handle.
5. **A5, the headless seam.** INJ-10i's seam is entered through the public client, `runHeadless` (ADR-377):
   - the CLI's `--wait-ms`;
   - a stdout writer the harness closes, reporting the broken pipe as the embedder does;
   - `HeadlessIO.triggers`, whose alarm the harness rings.

   Signals and the shipped process entry are T100e's.
6. **The G0 seam check.** It checks each GATE-LIVE-0 condition's seam against the driver, INJ-01a's first. Each finding carries its evidence, D-FIX.7-1's item or this ADR. No runnable condition may name a seam round 1 does not compose.
7. **Wrapper uses are reported, not recorded.** Each use of a hold, re-issue or timing wrapper is named per cell in T100d's `LegReport`, not in the run record (ADR-392, decision 5). T100 adds nothing to any run record.

## Consequences

- A leg ticket enters a condition by its id. The driver refuses a withdrawn or `seam-finding` condition, so it cannot be run and passed by accident; its rows hold at GATE-LIVE-0 until REC.2 names a seam.
- A change to a source CSV, §3.4.1's bullets or the rule table fails the regeneration case until the catalogue is regenerated. A rule that restates a source field is refused.
- The fault hop and the redelivery are exercised at part level only in this package. Their composed conditions stay `seam-finding`.
- The in-process kill shows the drain's suspension and the sweep's resumption. It does not show a process death: the record a crash leaves, and the takeover's fence, are the leg's.

## Alternatives considered

- **A hand-written catalogue,** or a rule table that restates its sources' fields. Rejected: either drifts from the sources, and the generator's refusals and the byte-for-byte case are what hold the catalogue to them.
- **A thrown refusal in the driver.** Rejected: a typed refusal with a registered code is what a leg's claim report can carry.
- **Dialling the fault hop by a raw socket that the guard does not patch.** Rejected: it would work around a landed guard. A child-process fixture is the leg's, at a cost this core does not carry.
- **A process kill in this ticket.** Rejected by the host rules: T100e owns the signals.

## Revisit trigger

Reopen when any of these happens:
- REC.2 names a round-2 seam for any `seam-finding`: SD-190's crossing, a forwarding or rewriting hop, a composed projector, a store-fault slot or a meter slot;
- the operator takes option A (D-FIX.7-1 (8));
- a leg needs an in-process kill point other than `model-request`;
- the leg amendments, X4r1's corrections or §3.4.1 change their form so that the generator's extraction no longer holds.
