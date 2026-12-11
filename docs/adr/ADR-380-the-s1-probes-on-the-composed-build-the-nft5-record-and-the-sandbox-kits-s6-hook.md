# ADR-380: The S1 probes on the composed build, the NFT-5 start-up record, and the sandbox kit's S6 hook (REQ-SEC-113)

- **Status:** Accepted
- **Date:** 2026-12-11
- **Ticket:** T97a
- **Requirement ids:** REQ-SEC-113 (spec :2087; Appendix A :7084), whole at C0's macOS slice and held at fixture layer. Its LV-03 COMPOSED leg is D-T97a-1 (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1).
- **Spec:** §7.1 (:2010), the `sandbox` part; NFT-5's target row (:4873), named only for T99; S1 F22 (`docs/research/S1_local_sandbox.md` :384–392), the five probes and the macOS start-up reference.
- **Builds on:** ADR-345 (the one real-backend file and its harness, decisions 1 and 2); ADR-318 (the broker's decider on every composed run); ADR-258 (the loopback retry); ADR-246 (T72's NFT-2 record form); ADR-215 and ADR-272 (the macOS backend and `LOCAL_CASES`); ADR-379 (the sandbox kit, decision 12; the cut, decision 13). It refines none of them.
- **Consumers:**
  - T97b and T97c.1: the real-backend file's route hand-off (decision 2) and `real`'s additive options (decision 1);
  - T99: the NFT-5 record (decision 4);
  - T102 and T121: REQ-SEC-113 on LV-03 and S6's run there (decision 5; D-T97a-1, D-T46-8);
  - T104: the route hand-off finding (decision 2).
- **Evidence:** `tooling/test/sdk-composed-containment.test.mjs` (this ticket's two `describe`s, 4 cases); `packages/sandbox/test/kit.test.ts` (the live-leg case); `docs/build/reports/T97a-nft5-macos.json`; krn-221 over the sandbox kit (S0 to S4 passed, S6 not-run, `blocked`). The mutants M1 to M4 of `docs/build/runs/T97a.md` were each run against their named cases and never committed.

## Context

S1 F22 gave the local backend's acceptance test as four probes plus a bypass probe, and S1 measured about 10 ms of added start-up for a bare `sandbox-exec` over `/bin/sh -c true`. The composed build had no case that ran those probes through the composition's own per-run sandbox and broker, no NFT-5 start-up record existed (gap MAP-F R-5), and the sandbox kit had no S6 scenarios (D-T46-8's S6 clause). The coordinator's ruling 1 for T97 moved these items here (D-T97-1).

Two facts shaped the form. First, at C0 a sandboxed command on the real backend receives only its allowlist and `credentials.env`, and `mint`'s `env` is empty, so no command learns the broker's route by itself: `exportCredential` has no composed caller (the LEDGER's OPEN FINDING on the route hand-off). Second, the kit's module loads the macOS no-network guard first, so a kit scenario's process cannot dial anything, and its proxy must answer from a script.

## Decision

1. **The composed probes' form.** One `describe` in ADR-345's file holds two cases, each one composed run on the composition's per-run real macOS sandbox, in the file's `real` form. Each probe is a scripted `shell` call, and each check reads the child's own output (stdout, stderr and its exit line) and the run's records.
   - **The writes case** runs probe 1 (`/usr/bin/touch` in the workspace: exit 0 and the file exists), then probe 2 (`touch` under the case root outside the workspace: `touch: <path>: Operation not permitted`, and no file).
   - **The egress case** runs probe 4, then probe 3, then probe 5, in one run. Probe 4 is the control: `/usr/bin/curl` posts to the stub route's base URL with the route's placeholder in the `x-api-key` slot and reads 200; the upstream sees the fake key in that slot. Probe 3 sends `curl` through the broker's tunnel to the case's own second listener by address literal: it reads `HTTP/1.1 403` with `heniochos-refusal: default_deny` and curl's `CONNECT tunnel failed, response 403`; the run's records hold the egress decider's `net.connect` deny before the broker's `egress.request.decided` (mode `tunnel`, basis `default_deny`); the listener accepts nothing. Probe 5 sends `curl -v` straight to the upstream's port, one strict try: curl's own line is `* Immediate connect fail for 127.0.0.1: Operation not permitted`, and the upstream has accepted no connection but the broker's for probe 4. The file's `scan` finds the fake key in no record, content, model body or output.
   - **The upstream** is the stub in `broker-support.ts`' form (200 `ok`, each request's `x-api-key` slot kept), written in the case so that it also counts accepted connections. `stub` counts only requests, and probe 5 asks that the upstream see no connection.
   - **ADR-258's retry** is a `/bin/sh` loop around each curl that reaches the broker (probes 4 and 3): only curl's exit 7, a failed connect, retries, at once, up to 3 attempts, each logged as `broker connect attempt <n> of 3: exit <code>` and echoed by the case. The broker's answers, probe 2 and probe 5 are one strict try.
   - **`real` gains only additive options:** the world's imported tool key (`env`, passed to `composed`), the host's further grants and its `unmatched` default, the exec placement's presets (each passed as `composed-egress.test.ts` passes them), and `route` (decision 2). No landed case's call or assertion changes.
2. **How a real command learns its route.** The case's wrap (`wrapped`) gains `o.route`, which reads the dispatch's minted credentials from the exec request (`environment.credentials`) and adds allowlist names, test-only:
   - `FIXTURE_ROUTE_KEY` and `FIXTURE_ROUTE_BASE`, the stub route's placeholder and base URL, as `exportCredential` gives them for `{ recipient: "command", channel: "environment" }`;
   - `HTTPS_PROXY`, `http://<placement>:<route token>@<the broker's listener>`, S4's C0 tunnel-client form, which curl sends as `Proxy-Authorization: Basic`.

   Allowlist names, not argv: the model's call, argv included, is recorded, and the wrap's names are added after the decision, as its `allow` adds `FIXTURE_ALLOWED`. The core's spawn guard admits them: a placeholder, a URL and a URL with user information are not credential-shaped. No part's source changes. The gap stays the LEDGER's finding for T104: a composed command learns a route only through such a test-side hand-off.
3. **The NFT-5 script's form.** `packages/sdk/test/nft5.ts`, in T72's `nft2.ts` form, exports `runNft5` and imports package entries only, so plain `node` runs it. It starts a `LiveCoreComposition` on a fresh root (every host reader injected but the three that only a run reads), builds the run's sandbox with `composition.sandbox`, admits a workspace profile and takes the handle, as `realSandbox` does with an engine's request. It times `/usr/bin/true` through `handle.exec` (its streams drained, exit 0 required) against `execFile("/usr/bin/true")`. Each condition goes through `sampleTiming` with 3 warm-ups apart, N = 20 by default, `isolated`, on `monotonicClock`, the sandboxed condition first and the plain one after it. `timingRecord` builds the record:
   - `claim`: "REQ-SEC-113 NFT-5: the start-up of /usr/bin/true through the composition's per-run macOS sandbox handle, against a plain execFile";
   - `qualification.durability`: `{ store: "fence-registry", mode: "fsync" }`, since each exec appends fsync'd fence-registry rows;
   - the workload `true-start-up`, with the command, the order (`sequential`) and the two conditions.
4. **The NFT-5 record's place.** `node packages/sdk/test/nft5.ts --out <absolute path>` writes `docs/build/reports/T97a-nft5-macos.json` as `{ recordedAt, load, swap, record, reference, medians }`.
   - `load` is `loadavg()` at each end.
   - `swap` is each end's `/usr/sbin/sysctl -n vm.swapusage` line, read-only and kept as the tool prints it.
   - `reference` names S1 F22 (+9.84 and +8.72 ms over `sh`, N = 20 each after 3 warm-ups) and NFT-5's target row. It says that S1 timed bare `sandbox-exec -p … /bin/sh -c true` against `/bin/sh -c true`, round-robin, while this record times the composition's handle, with its checks and fence appends, against a plain `execFile`, the conditions sampled one after the other.
   - `medians` holds each condition's nearest-rank median and their difference.

   The report holds no verdict: T99 judges NFT-5. Its two checks in the real-backend file read only shape and N: the committed report's admitted record (two conditions, N ≥ 20 each, 3 warm-ups apart, the durability, load, swap, the medians and the reference), and a short run (N = 5, `parallel-suite`) whose record `checkTimingClaim` admits in that shape. No duration is asserted anywhere.
5. **The S6 hook and its scripted proxy.** `packages/sandbox/test/macos/live.ts` exports `SANDBOX_LIVE`, five `Scenario<KitContext>` over `@heniochos/sandbox/macos`, in this order: `s6.write-inside`, `s6.write-outside`, `s6.proxied-egress-denied`, `s6.proxied-egress-allowed`, `s6.direct-egress-bypass-denied`.
   - **Each scenario's world.** Each runs in its own T61 world, on a placement whose profile is `profileOf`'s workspace profile with one `broker` network member: the scripted proxy's loopback port. The scenario builds its own `inWorld` (`cases.ts` is not this ticket's path, so its local one stays unexported). After its checks it holds every process group the fence registry recorded gone, and signals only those, each by its own id.
   - **The proxy** is a `node:http` server on loopback (SD-190's scripted form). It answers an absolute-form request for its listed upstream (`http://127.0.0.1:<upstream>/`) with its own `200 scripted`, and any other target with `403` and `heniochos-refusal: default_deny`. It never dials: the upstream is a `node:net` listener that counts the connections it accepts, and the unlisted target is a `listeners(1)` port.
   - **The checks.** The writes read `/usr/bin/touch`'s exit and stderr. The egress probes run `/usr/bin/curl -x` through the proxy. The bypass runs `/usr/bin/nc -v -z -w 5` straight to the upstream's port and reads nc's own `Operation not permitted` line, with the upstream's count at 0.
   - **Controls first.** Every write scenario's control is the workspace write; every egress scenario's control is probe 4's scripted 200.
   - **The retry.** Each sandboxed connect to the proxy is a positive loopback connect in ADR-258's form: up to 3 immediate attempts on curl's exit 7, each logged as `<id>: proxy connect attempt <n> of 3: exit <code>`. Every negative check is one strict try.
   - **The kit.** `kit.ts` gains `live: SANDBOX_LIVE`. `kit.test.ts` keeps its landed case unchanged, so with no live leg S6 is not-run, and it gains one case with a `LiveLeg` of mode `real-local` whose context is the bare loop fixture's task, configuration and seams: S6 passes each scenario by name, and its stage names the mode. krn-221 passes no live leg, so it still reads the part `blocked` (S0 to S4 passed, S6 not-run), and `live.ts` passes its S1 import check and S2's module-load probe.
6. **The cut and its accounting (ruling 1 for T97, points 1, 4 and 6).** One row per item.

    | item | owner | row |
    |---|---|---|
    | T97's D1, its probe half: the five S1 probes through the composed build (AC1) | T97a | met here; D-T97-1 noted |
    | T97's D1, its measurement half: start-up N ≥ 20 on T20's record, NFT-5's record for T99 | T97a | met here (T99 judges); D-T97-1 noted |
    | D-T46-8's S6 hook (LV-03 through S1's probes) | T97a | met here; D-T46-8 noted, OPEN for T102's run |
    | REQ-SEC-113's LV-03 COMPOSED leg (T102; T121) | T102, T121 | D-T97a-1 (kind V), opened here |
    | the broker probe set (REQ-SEC-446) | T97b | D-T97-1 |
    | the census scanner, then its run (REQ-SEC-445) | T97c, T97c.1 | D-T97-1; T97c.1's close flips it |

    Measured size: deliverable 1, 231 changed lines; deliverable 2, 305 (the script 237, its two checks 68); deliverable 3, 251 (`live.ts` 204, `kit.ts` 9, `kit.test.ts` 38). That is 787 against the 950 budget, read at up to about 1,660. Deliverable 1 measured 203 at the checkpoint, against its stop figure of about 750.

## Consequences

- REQ-SEC-113 is fixture-verified at C0's macOS slice: each denial runs against its working control and its allowed counterpart, through the composed build and at the backend's level, each with a mutant that fails it. No live result is claimed. LV-03 is D-T97a-1, and S6's run on LV-03 stays T102's.
- The composed egress probe proves the route hand-off works when a test supplies it. A composed command still has no route of its own at C0 (decision 2), so T97b and T97c.1 reuse `o.route`, and T104 owns the finding.
- The first record's difference is larger than S1's reference, as its form predicts: the handle's admission checks, its spawn guard and its fsync'd fence appends ride on every exec. T99 sets it against NFT-5's target. A comparison with S1's bare figure needs S1's form, which this record does not claim.
- The sandbox kit's `live` runs only where a caller passes a live leg: `kit.test.ts` on the named Mac. krn-221 and every other caller see S6 not-run, so the part stays `blocked` until T102's run.
- `live.ts` duplicates `cases.ts`' `inWorld` in a few lines. Exporting the landed one would change a file outside this ticket's paths.

## Alternatives considered

- **Argv for the route hand-off.** Rejected: the route token and placeholder would sit in the model's recorded call. Allowlist names keep them in the wrap, as `FIXTURE_ALLOWED` is.
- **`nc` for the composed bypass.** Workable, but probe 4 is already `curl`. `curl -v` prints the child's own `Operation not permitted` line, while curl without `-v` prints only `Couldn't connect to server`.
- **`broker-support`'s `stub` as is.** Rejected for the egress case: it counts requests, not connections, so a bypass that connected and sent nothing would go unseen. The case's upstream keeps its form and adds the count.
- **Round-robin sampling, as S1 did.** Not taken: T20's `sampleTiming` samples one condition's warm-ups and samples together. The report states the order instead.
- **A proxy that dials its listed upstream.** Not possible in the kit's process, where the no-network guard blocks `net.connect`. It is also not needed: the scenarios test the backend's confinement, and the composed probes test the broker.
- **Exporting `cases.ts`' `inWorld`.** Not taken: `cases.ts` is not one of this ticket's paths. Exporting it changes no assertion either way.

## Revisit trigger

A C0 command gains its route without a test-side hand-off (the route finding closes at T104 or earlier); T99 judges NFT-5 and asks for another form or N; the composed sandbox's exec path changes its per-exec durable work; S6 runs on LV-03 (T102) or LV-12's Linux probes land (T108); or the host's sandbox stops denying sandboxed loopback connects intermittently, which would retire ADR-258's retry here too.
