# ADR-379: The egress and sandbox conformance kits, the broker's seam refusal, and T97's cut (SD-048's kits; REQ-SEC-445, REQ-SEC-446)

- **Status:** Accepted
- **Date:** 2026-12-11
- **Ticket:** T97
- **Requirement ids:** REQ-SEC-445 (spec :2174; Appendix A :7216) and REQ-SEC-446 (:2175; :7217), each at deliverable 4's slice only: the `egress` kit, its standalone `startEgressBroker` example and its docs page (AC4), held at fixture layer. REQ-SEC-113 (:2087; :7084) is not bound here. The coordinator's ruling 1 for T97 moved its deliverable to T97a. The rest of REQ-SEC-445 (the census) moved to T97c, and the rest of REQ-SEC-446 (the broker probe set) to T97b. Each of the three leg rows moves with its item (decision 13; D-T97-1).
- **Spec:** §7.2 (:2129), its standalone adoption line (:2135: a fake model request through an explicit local test endpoint, adoption class `kernel-free`); §7.1's `sandbox` part (:2012); S4 §4.6 story 1 (the standalone broker child).
- **Builds on:** ADR-101 (SD-048: `StandaloneKit` and the stage runner); ADR-176 (the sandbox core and its kit skeleton); ADR-210 (SD-100: the broker module, its child and `startEgressBroker`); ADR-211 (SD-190: the scripted upstream fault hop); ADR-212 (SD-102: the secret cases); ADR-215 (the macOS backend); ADR-272 (T82a's `session.*` cases in `LOCAL_CASES`). It refines none of them.
- **Consumers:**
  - T97a: the sandbox kit's S6 hook (LV-03 through S1's probes) is added to this kit (decision 12), with the S1 probe suite, AC1 and REQ-SEC-113's LV-03 leg row;
  - T97b: the broker probe set runs beside this kit's `BROKER_CASES`, and its gate-refusal and broker-death probes start a client that `requireSeams` now guards (decision 10), with AC2 and REQ-SEC-446's HOST-05c leg row;
  - T97c: the census (SD-103), AC3 and AC6 with the SD-103 ADR, and REQ-SEC-445's LV-05 leg row; the kit's `SECRET_CASES` are its fixture-layer neighbours;
  - T99: NFT-5 comes from T97a's start-up measurement, not from this ticket (decision 13);
  - T102 and T104: the S6 legs this ADR leaves not-run, LV-03 for the sandbox kit (T102) and LV-05 for the egress kit's `live` (T104);
  - T121: the same legs at GATE-LIVE-1.
- **Evidence:** `packages/egress/test/kit.test.ts` (2 cases), `test/docs.test.ts` (3 cases), the moved source check in `test/broker.test.ts`, `packages/sandbox/test/kit.test.ts` (1 case, as changed), and krn-221's run over the tree (both kits S0 to S4 passed, S6 not-run). The mutants M1 to M8 of `docs/build/runs/T97.md` were each run against its named cases and never committed.

## Context

T19 (ADR-101) gave every part a `StandaloneKit` run in a fresh child by krn-221 (`conformanceKitsCheck`). T46 landed the sandbox kit as a skeleton over fakes, with S4 and S6 not-run (D-T46-8). T47, T59 and T60 landed the egress cases (`EGRESS_CASES`, `BROKER_CASES`, `SECRET_CASES`) without a kit (D-T47-3, D-T59-5). T97's plan check priced the whole contract at about 1,633 raw lines, past the read budget of about 1,660 at 3.4 times. Ruling 1 cut it: T97 keeps deliverable 4 and the sandbox kit's S2 to S4 over the macOS backend, and the rest moves to the run-time inserts T97a, T97b and T97c.

These landed facts shape the design:
- S2's plain-library check (`checkPlainLibrary`) runs `construct` with ambient lookups trapped: enumerable and absent globals, every `process.env` read and `Symbol.for`.
- `child_process.fork` reads `process.env.NODE_V8_COVERAGE` while it normalizes its arguments, so constructing through `startEgressBroker` trips that trap.
- Node loads `cluster` lazily at a server's first `listen`, and that load reads `process.env.NODE_CLUSTER_SCHED_POLICY`.
- S3's construction refusal needs a thrown `RefusedError` for each required seam. Before T97, `connectBroker` and `startEgressBroker` checked neither `append` nor `keyed` at construction.
- Each egress case file tears its case down in `afterEach(teardown)` (`test/support.ts`). The kit runner has no such hook. Its own `s3.teardown` compares only global slots and process listeners.
- The egress no-network guard (`test/no-network.ts`) replaces the global `fetch` outright, and admits `node:http` requests to loopback only.

## Decision

1. **The egress kit's construction (`packages/egress/test/kit.ts`).** `construct` connects the orchestrator's client with `connectBroker` to a broker served in the same process (`serveBroker` over `channelPair`), reads `state()`, and closes both. It does not fork through `startEgressBroker`, whose `fork` reads the environment (Context). The standalone child is still exercised, by S2's adoption (decision 4).
2. **The `node:cluster` warm-up.** The kit imports `node:cluster` beside its other imports, so Node's own environment read happens at load and not inside S2's trapped construction. Nothing else in the kit or the part reads the environment.
3. **Required config and seams.** Every `BrokerStart` key is optional, so `required.config` is empty. `required.seams` is `append` and `keyed`, the seams no default may replace. Each is refused `seam_missing` at `["deps", name]` (decision 10).
4. **S2's adoption (`test/standalone.ts`, the docs page's snippet).**
   - `adoptEgress()` starts SD-190's scripted upstream (`upstreamFaultHop`), with a `{}` JSON fallback, as the explicit local test endpoint.
   - It compiles a `local` `anthropic-messages` endpoint to a route and forks the standalone broker with `startEgressBroker({}, { append, keyed })`, where `keyed` is a Web Crypto HMAC. It loads a policy that permits only loopback.
   - The loop's `beforeModel` forwards one request through the route and needs a 200. `onEnd` sends an off-route path and needs the broker's 403 with `heniochos-refusal: path_not_allowed`. The upstream must have received one request for each permitted one.
   - It sends with `node:http`'s `request` (the guard blocks `fetch`). It imports only `egress`, Node built-ins and `contracts` types: no kernel, no `compose`, no `sdk`.
5. **S3.** The scenarios are `EGRESS_CASES`, `BROKER_CASES` and `SECRET_CASES`. Each is wrapped so that the support's `teardown` runs after it in `finally`, as its own file runs it in `afterEach`. The kit's test runs the kit under a temporary root of its own (`TMPDIR`, restored after) and holds that root empty afterwards, which `s3.teardown` alone would not show (M8).
6. **S4's knobs, each observed on a fresh broker in the same process.** No egress start key is a limit.
   - `listen`: `loopback` or `unix`, the latter a socket in a temporary directory removed after. It is observed as the endpoint's kind.
   - `restarts`: 0 or 2. It is observed as the `egress.broker.lifecycle` payloads' state and restart count.
   - `counter`: 0 or 7. It is observed as the `seq` of the `egress.request.decided` record for one request with no route token.
7. **S6.** The egress kit has no `live`, so S6 reads not-run (`live-leg-not-run`). Its run is LV-05 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1). With S6 required, krn-221 reads the part `blocked`, as it reads evals, keystore, ledger and model.
8. **The example.** `examples/egress/route.ts` (T59) is the standalone `startEgressBroker` example. It routes a fake model request through the forked child to SD-190's scripted local endpoint, imports `contracts` and `egress` only, and runs in CI under LV-11's `dx-150.example-index` (R9). Its `examples/index.csv` row reads landed and is unchanged.
9. **The docs page (`packages/egress/README.md`, "Standalone adoption and the conformance kit").** It names `startEgressBroker`, `connectBroker` and `seam_missing`, and shows `test/standalone.ts` verbatim as its snippet. It names the kit's stages and case lists and the check that runs it. `test/docs.test.ts` holds the snippet equal to the file and its imports to `egress`, `node:*` and type-only `contracts`. It runs the snippet on testkit's bare loop over the loop fixture: the run completes, each model step is permitted, and the last decided record is the off-route deny.
10. **R2, option (a): the broker's seam refusal (`packages/egress/src/client.ts`).**
    - `connectBroker` calls `requireSeams("egress", deps, ["append", "keyed"])` first, before any frame. `startEgressBroker` calls it before its `fork`, so no child starts.
    - The ruling's condition holds: every landed caller passes both seams. They are egress's `secret-cases.ts`, `support.ts` (`inProcess`, whose client spread only overrides `decider` and `renew`), `custody-record.test.ts`, `sidecar.test.ts` and `test/fixtures/orchestrator.child.mjs`; `sdk`'s `placement.test.ts`, `sidecar.test.ts`, `model-route.test.ts` and `src/defaults/run-broker.ts` (through `composition.egress`); and `examples/egress/route.ts`.
    - `egress` moves 0.6.0 to 0.6.1. `pnpm semver` finds no API change, and the exported doc comments are unchanged, so the API report moves only in its version line.
11. **R3: the three landed test changes, and no others.**
    - The schema reads in `broker-cases.ts` and `secret-cases.ts` resolve beside `contracts`' entry (T81a's form), so the kit's transpiled copy reads them too. No assertion changes.
    - The `scripted.ts` source check ("model's SD-188 seam refuses a 529 with retry-after as this hop's") moves unchanged from `broker-cases.ts` into `broker.test.ts`, because a transpiled copy cannot read `model`'s source.
    - Sandbox's `kit.test.ts` reads S4 as passed, with S6 still not-run.
12. **The sandbox kit over the macOS backend (`packages/sandbox/test/kit.ts`; D-T46-8's clause).**
    - **The adoption.** Each adoption builds a fresh world under its own temporary root (`macos/support.ts`), a `createMacosBackend` over it with the fence ledger, and `createSandbox` with the host's `macosFacts`, `spawnGuard` and the fixture clock. It admits the world's profile and opens one handle.
    - **The loop's `exec`.** It runs each command through that handle on the real `/usr/bin/sandbox-exec`, with the loop's authorization, from `/bin` when named bare. A command that ends other than by its own exit code fails the adoption. The handle closes and the world is removed at `dispose`.
    - **S3** runs `SANDBOX_CASES` and kills `SANDBOX_MUTANTS` over fakes, as landed, and adds the 18 `LOCAL_CASES` (T61's 11, T82a's 7), each with its own teardown that holds every recorded process group gone.
    - **S4.** `run` is observed as the run the admission fact names, on a fresh world. `policy` is observed as `createSandbox`'s answer over the macOS backend: `os-sandbox` constructs, and `microvm` is refused `backend_refused_by_policy`.
    - **Construction.** S2's plain-library check traps `tmpdir()`'s environment read, so no temporary root can be made inside construction. The kit's `deps` therefore build the backend over roots under `/var/empty`, which are never made. Constructing the backend and the core makes no file. `/var/empty` is root-owned and read-only, so a write there would fail rather than reach the host.
    - **S6** (LV-03 through S1's probes) gets no hook here. The hook is T97a's and the run T102's.
13. **The cut and its accounting (ruling 1, points 1, 4 and 5).** One row per item, with the row that holds it. D-T97-1 (kind H) records each moved item, and the last insert to land flips it DONE.

    | item | owner | row |
    |---|---|---|
    | D4: the `egress` kit S0 to S4, the `startEgressBroker` example, the docs page (AC4) | T97 | met here |
    | D-T46-8's S2 to S4 over the macOS backend, with the backend-run S3 cases | T97 | met here; D-T46-8 noted, OPEN |
    | D1: the S1 probe suite, start-up overhead N ≥ 20, NFT-5's record for T99 (AC1) | T97a (98a) | D-T97-1 |
    | D-T46-8's S6 hook (LV-03 through S1's probes) | T97a | D-T97-1; S6's run stays T102's under D-T46-8 |
    | REQ-SEC-113's LV-03 leg row (T102; T121) (AC5) | T97a | D-T97-1 |
    | D2: the broker probe set, per-request overhead N ≥ 5 (AC2) | T97b (98b) | D-T97-1 |
    | REQ-SEC-446's HOST-05c leg row (T104; T121) (AC5) | T97b | D-T97-1 |
    | D3: the census (SD-103) (AC3), with AC6's SD-103 ADR and the C0 path subset by tier | T97c (98c) | D-T97-1 |
    | REQ-SEC-445's LV-05 leg row (T104; T121) (AC5) | T97c | D-T97-1 |

    T97's measured size is in its run ledger and PR body.

## Consequences

- AC4 is fixture-verified for the kit's stages S0 to S4. The example runs under R9, and the docs page's snippet runs against the kit's fixtures. AC1 to AC3, AC5's rows and AC6 are the inserts'.
- **A client or a standalone broker with no `append` or `keyed` seam is refused at construction,** before any frame or fork. Earlier, such a client constructed: under M1, S3's two refusals read `permissive-default`. The `startEgressBroker` check's mutant was not run, because removing it forks a child that the case cannot close. The case that fails without it is the refusal test's synchronous-throw assertion.
- **Both kits read `blocked` under krn-221** until their S6 runs, LV-05 for egress and LV-03 for sandbox. They are not-run, never a pass.
- **The sandbox kit now runs the real `/usr/bin/sandbox-exec`** in S2's adoption and in `LOCAL_CASES`, so, like the landed `LOCAL_CASES`, it needs macOS. The Linux backend and its kit run are T108's (1b).
- The egress kit's `construct` exercises the in-process client and broker pair, not the child. A defect only in the child's start reaches S2's adoption and the example, not S3's refusal.

## Alternatives considered

- **(b), a kit-side wrapper in the tools-mcp form** that refuses a missing seam before calling the client. Not taken: ruling 1 chose (a), whose condition holds (decision 10). With (b), the part itself would still hang on a missing seam.
- **Constructing through `startEgressBroker`.** Rejected: `fork` reads `NODE_V8_COVERAGE`, so S2's plain-library check fails on Node's own lookup, not the part's.
- **Allowing the `cluster` read in the check.** Not available: the check is testkit's and unchanged. The warm-up keeps the read out of construction without widening it.
- **`fetch` in the adoption and knobs.** Rejected: the package's no-network guard blocks `fetch` outright, and `node:http` to loopback is the form it admits.
- **A temporary world per sandbox construction.** Rejected: making the root reads `TMPDIR` inside the trapped construction, and nothing would remove it, since the kit has no dispose hook for `deps`.
- **Comparing the system temporary directory before and after the egress kit.** Rejected: another test file running in parallel makes and removes its own roots there. The kit's private root counts only its own.

## Revisit trigger

testkit's S2 check gains an allowance for Node's own lookups, or a dispose hook for `deps`. The broker gains another seam no default may replace. T97a adds the sandbox kit's S6 hook. T104 adds the egress kit's `live`. Or a landed caller of `connectBroker` or `startEgressBroker` stops passing both seams.
