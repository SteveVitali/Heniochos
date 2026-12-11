# ADR-381: The broker probe set on the composed build and its per-request overhead (REQ-SEC-446)

- **Status:** Accepted
- **Date:** 2026-12-11
- **Ticket:** T97b
- **Requirement ids:** REQ-SEC-446 (spec :2175; Appendix A :7217). It is stamped whole at C0's macOS slice and held at the fixture layer. Its HOST row on LV-05's HOST-05c is D-T97b-1 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1).
- **Spec:** §7.2 (:2127), the `egress` part; S4 F11 (`docs/design/S4_credentials_egress.md` :169–170), the macOS per-request reference; S4's mode table (:649–653); the S4 spike sheet (`docs/design/S4_artifacts/spike-egress-broker.md` §6.4 and §7).
- **Builds on:**
  - ADR-345: the one real-backend file and its harness;
  - ADR-380: `real`'s additive options, the route hand-off at the wrap, `retried`, the counting `upstream`, and the report form;
  - ADR-379: the `egress` kit, `seam_missing`, and the cut in decision 13;
  - ADR-318: the broker's decider on every composed run;
  - ADR-346: the secret-use consult before injection;
  - ADR-328: the lease gate and D-T94m-1's readings;
  - ADR-258: the loopback retry;
  - ADR-246: T72's record form.

  It refines none of them.
- **Consumers:**
  - T97c.1: the keystore-read form, census row 5 (decision 2);
  - T104 and T121: REQ-SEC-446's HOST row on LV-05's HOST-05c (decision 5; D-T97b-1);
  - REC.2: reading 7's outcome (decision 1) and the absolute-form code (decision 4; D-T97b-2).
- **Evidence:**
  - `packages/sdk/test/broker-probes.test.ts` (6 cases) with `probe-support.ts`;
  - `packages/sdk/test/broker-overhead.test.ts` (3 cases, the measuring case skipped in suite runs);
  - the `describe` "REQ-SEC-446's OS probes on real sandbox-exec (T97b deliverable 2)" in `tooling/test/sdk-composed-containment.test.mjs` (3 cases);
  - `docs/build/reports/T97b-broker-overhead-macos.json`;
  - the mutant table in `docs/build/runs/T97b.md`. Each mutant was run against its named cases, its source and `dist` restored byte-exact, and none was committed except the fallback case.

## Context

REQ-SEC-446 asks for the broker's conformance probes on every supported OS: keystore read, direct connect, proxied allow, unknown route token, method, path, dot segment, misplaced placeholder, slot mismatch, reflection, absolute-form and CONNECT deny, `ask` then retry, gate refusal and broker death. It also asks for the per-request overhead against S4's macOS reference. The coordinator's ruling 1 for T97 moved these items here (D-T97-1), and its point 6 gave D-T94m-1's reading 7 to the gate-refusal probe.

Three facts of the landed code shaped the form:

- The broker's route listener reads origin form only.
- A composed run's decider is bound only inside the run.
- After the sidecar dies, every later dispatch's `load` is refused `egress_unavailable` before its command runs.

## Decision

1. **The request-shape probes run in `sdk`'s suite, through the composed build's own sidecar and broker.**
   - **The world.** Each case is one composed run in T94j.1's broker world, over the real SQLite store and T94a's sidecar child. The probe client stands in for the sandboxed command, as T94j.1's `CALLER` does. F11 found the Seatbelt profile adds nothing per request.
   - **The client.** `probing` runs one `shell` call, and so one dispatch, per probe program. The program holds its dispatch's minted route and sends any request line to the broker's listener (`send`, `onRoute`, `absolute`). The broker's batch is flushed before each command ends.
   - **One soft assertion per probe.** Each outcome is its own `expect.soft`, so a mutant's run names every probe it fails.
   - **The probe preset** (`probePreset`) adds a second route, `other`, with no credential slot. A placeholder presented there is misplaced.
   - **Each probe's expected outcome** (status, `heniochos-refusal`, and the `egress.request.decided` basis). The host's `unmatched` is `deny` unless the line says otherwise:
     - **Proxied allow:** 200 `ok`. The fake key is in the stub's `x-api-key` slot only: in no sidecar frame after its start, no record and no body.
     - **Unknown route token:** 407 `proxy_auth_required` in route mode, and the same in tunnel mode.
     - **Route shape:**
       - method: 403 `method_not_allowed`;
       - path: 403 `path_not_allowed`;
       - dot segment (`/v1/../v1/echo`): 403 `path_refused`, never normalized.
     - **Misplaced placeholder:** 403 `placeholder_misplaced` in the body, in a second header, and on the other route's slot.
     - **Slot mismatch:** a foreign value in the slot reads 403 `credential_slot_mismatch`.
     - **Absolute-form:** 407 `proxy_auth_required` (decision 4).
     - **CONNECT** to the case's own listener, an address literal no grant names: 403 `default_deny`, with the egress decision `deny` on `net.connect`. The listener accepts no connection.
     - **Reflection:** a reflecting stub's body reaches the client as `[heniochos:scrubbed]`. The run records `secrets.reflection.scrubbed` (`response-body`, count 1), and the decided record reads `scrubbed: 1`.
     - **`ask` then retry** (T94j.1's origin-scoped `egressAsk`):
       - the ask reads 403 `approval_required` with the run's requested approval id, and no connection is held;
       - approved through `answerPending`, version 2 is pushed to the placement, and the egress decisions read `[ask 1, permit 2]`;
       - the retry reads 200, and the listener accepts one connection.
       - The tunnel's decided record then reads 421 `misdirected`, the landed SNI pin (S4's mode table, tunnel row), because the probe sends no TLS handshake and an address literal takes no server name. Ruling 1 for T97b, point 4, accepts it as observed.
     - **Gate refusal** (D-T94m-1's reading 7), on `src`'s composition with the metered fixture preset and an envelope of `model_calls: 1`:
       - a strict body of recorded keys with `max_tokens` reads 403 `budget_exhausted` with the provider-shaped `permission_error` body, so its refusal is the gate's, not the estimate's;
       - the same body with `temperature`, which has no estimate, reads 403 `budget_unavailable`;
       - the upstream sees nothing, and the run ends `budget_exhausted` (`model_calls`).
       - Reading 7 holds on the composed build.
     - **Broker death,** in T94n.8a's form: inside the probe's own dispatch, after its mint, the case kills its own sidecar (`Composed.brokers.at(-1).pid`) and awaits its death in bounded turns.
       - The route request fails `ECONNREFUSED` at `127.0.0.1:<broker port>`, and the upstream accepts no connection.
       - The run ends `failed`.
       - The committed mutant case re-sends direct after the refusal, and the upstream counts it.
2. **The OS probes run in the one real-backend file** (ADR-345 decision 1), in a new `describe` beside T97a's.
   - **The form.** Each case is one composed run in `real`'s form, with ADR-380's options and its route hand-over. Each denial is read from the child's own output, its working control first. Each positive connect to the broker takes `retried`, and each negative check is one strict try.
   - **Keystore read:** a workspace read prints the file. Then `/bin/cat` of the case's keystore file (`<home>/.heniochos/keys/keys.db`) and of its `kek-file` KEK (`<home>/.heniochos/custody/root/kek-<epoch>.key`), each found under the world's home, prints `cat: <path>: Operation not permitted`. T97c.1's census row 5 reads the same form.
   - **Direct connect:** the counterpart through the broker reads 200 under `retried`. Then `/usr/bin/nc -v -z -w 5 127.0.0.1 <stub port>` prints `nc: connectx to 127.0.0.1 port <stub port> (tcp) failed: Operation not permitted`. The stub accepts only the broker's connection.
3. **Broker death on the real backend, its direct leg.**
   - **The hook.** `wrapped` gains an awaited `o.before(command, request)` before `t.exec`, inside the dispatch after its mint, and `real` binds `given.before(k, …)`. The case's hook kills `k.brokers.at(-1).pid` on its last dispatch and awaits its death in bounded turns.
   - **The control** is an earlier dispatch's 200 through the broker under `retried`. Its output goes to its standard error, because the run's keyed content goes with the sidecar.
   - **Both legs run in one command,** read from its standard error at the wrap.
     - Through the broker, `curl -v` prints curl's own line `* connect to 127.0.0.1 port <broker port> failed: Connection refused`. Exit 7 alone never passes, and an `Operation not permitted` there fails the case.
     - Sent direct, it prints `* Immediate connect fail for 127.0.0.1: Operation not permitted`.
   - **On the named Mac:** the run ended `{ kind: "failed", reason: "internal", cause: "unknown", errorClass: "tools.dispatch_threw" }` 48 to 49 ms after the kill, with no bound raised.
4. **Absolute-form reads the landed 407 `proxy_auth_required`** (ruling 1 for T97b).
   - The route listener matches origin form `/<token>/<route>…` only (`egress/src/broker.ts` :484–486). Any other target has no placement and is refused before any judging (:532–533). Only `onConnect` judges destinations.
   - The probe sends `GET http://<listener>/` with a valid `Proxy-Authorization: Basic placement:routeToken`. It reads 407, its decided record names no placement, and the listener accepts nothing.
   - S4's spike read 403 `host_not_allowed` (sheet :94), S4's policy model puts absolute-form on the forward-proxy side (S4 :614), and the contract's text said 403 `default_deny`. The spec names no code. That difference is D-T97b-2 (REC.2).
   - The probe's own mutant (ruling 1, point 2) forwards an absolute-form target as an open forward proxy, and the listener's count fails it. AC1's decider mutant covers CONNECT only.
5. **The overhead record runs under vitest on the composed path** (ruling 2 for T97b, which replaces the contract's plain-`node` `broker-overhead.ts` with `packages/sdk/test/broker-overhead.test.ts`).
   - **Why vitest.** The run's decider is bound only inside a composed run, and plain `node` cannot import the composed test support.
   - **The conditions.** `runBrokerOverhead` times route requests and then direct requests inside one composed run's dispatch, each through `sampleTiming` on `monotonicClock`.
     - The route requests go through the composed broker to one loopback upstream, with the placeholder in the slot. Each is decided by the run's secret-use consult (`authority.decision.recorded`) and recorded (`egress.request.decided`) in the run's SQLite store.
     - The direct requests go to the same upstream.
     - Each request has a 110-byte body and a fresh connection, with no TLS.
     - The run must hold one permit and one decided record per route request.
   - **The record.** `timingRecord` builds it and `checkTimingClaim` admits it. Its durability is `{ store: "sqlite", mode }`, with the mode the run's own store describes (`sqlite-wal-full-fullfsync` on the named Mac).
   - **The committed report** comes from one case that runs only when `T97B_OVERHEAD_OUT` names its path, alone and isolated, by this exact command from `packages/sdk`:
     `T97B_OVERHEAD_OUT="$PWD/../../docs/build/reports/T97b-broker-overhead-macos.json" node_modules/.bin/vitest run test/broker-overhead.test.ts -t "writes the committed record" --testTimeout=120000 --hookTimeout=120000`.
     - It is in T97a's form: `{ recordedAt, load, swap, record, reference, medians }`.
     - N = 20 per condition after 3 warm-ups. The medians are route 10.96 ms and direct 0.35 ms, a difference of +10.61 ms, against F11's +0.39 ms unpaced and +0.55 and +3.62 ms paced.
     - `reference` states F11's form beside this record's and holds no verdict.
   - **The checks.** In every suite run, a short run (N = 5, `parallel-suite`) and the committed report's shape are checked. Neither reads a duration, and the measuring case is skipped and named as skipped.
6. **The cut's accounting.** This ticket lands the items D-T97-1 routes to T97b: T97's deliverable 2 (every REQ-SEC-446 probe and the overhead record), AC2, and AC5's HOST row (D-T97b-1). T97c's census and T97c.1's run remain, and T97c.1's close flips D-T97-1.

## Consequences

- REQ-SEC-446 is fixture-verified at C0's macOS slice. Each probe reads its exact typed outcome beside its control, and each check has a mutant that fails it.
- The composed route path costs about 10.6 ms more than a direct request on the named Mac. F11's spike broker added 0.4 to 3.6 ms. The difference holds the run's decider and its fsync'd decision commit per request, which F11's broker did not have. No spec row sets a figure, so the report holds no verdict.
- Absolute-form is refused fail-closed but without a destination basis or placement in its record, until REC.2 rules (D-T97b-2).
- Broker death leaves the run `failed`, never a success, and nothing falls back to a direct call. On the real backend the direct leg stays denied by the OS.
- The keystore and direct-connect probes, like T97a's, run on the named Mac only. LV-05's HOST-05c run is T104's and T121's.

## Alternatives considered

- **Every probe as a sandboxed curl in the real-backend file** (the plan check's alternative). Not taken: it costs more real-backend time, and reaches the `ask` continuation only through the real file's world.
- **An `egress` source change so absolute-form is judged as a destination** (ruling 1, option (a)). Not taken: it would move `egress` for a code the spec does not name. REC.2 decides (D-T97b-2).
- **A plain-`node` overhead script with a rebuilt composed world** (ruling 2, option (a)). Rejected: it would duplicate about 900 lines of test support.
- **Timing `composition.egress` directly** (ruling 2's fallback (b)). Not needed: the vitest form runs the exact composed path, decision record included.
- **Broker death on the real backend in a later dispatch.** Not possible: after the sidecar dies, the dispatch's `load` is refused `egress_unavailable` before its command runs. The kill falls inside the last dispatch, by the wrap's hook.

## Revisit trigger

- REC.2 rules on absolute-form (D-T97b-2) or reading 7 (D-T94m-1).
- The broker gains a forward-proxy path for absolute-form.
- LV-05's HOST-05c run (T104, T121) reads an outcome other than this one.
- The composed route path's durable work per request changes, for example the decision commit's sync mode.
- A C0 command gains its route without the test-side hand-off.
