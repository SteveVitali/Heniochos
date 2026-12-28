# T104 (LV-05 at GATE-LIVE-0): the plan, planned ahead

Planner: claude-code/claude-opus-5-5/xhigh, read-only, under the coordinator's START
`_coordinator/2026-12-23-T104-planner-start.txt` (83bdf685…e0d7, re-hashed). Every line number is
at `6e1b4891` unless marked. Inputs re-hashed before reading, each matching its pin: T103's worker
START (3a3ad23b…), the chain notes (bd7a6868…; the coordinator's frozen copy
`2026-12-23-chain-notes-at-ef84e957.md` hashes the same; FIX.18's new section read from
`…-at-fe7de880.md`, 127df400…), the contract at 6e1b4891 (59173f52…; the main checkout's copy is
older and differs), the spec (116c9cc4…, Amendment 2), rulings 1–3 for T103 and ruling 1 for FIX.18.
The worktree moved during the read: FIX.18 committed `716cef87` and closed `fe7de880` (PR #229).
Nothing here is a ruling; where it differs from a ruling, the ruling governs.

## 0. The finding in one paragraph

LV-05 is as large as LV-03 and harder in four places. The contract prices 800; the plan reads about
3,750 raw lines, **about 12,750 at 3.4 and 10,875 at 2.9** (LV-03's eight parts measured about
9,880). It needs a division before any paid call: nine parts, offline first, the paid runs last
(§5). Four of LV-05's mechanics cannot run as the contract words them on the landed code without a
ruling, though none needs a package change on the recommended forms (§2): the registry GET and HEAD
dial a non-provider host; the broker kill needs the sidecar's own handle, which no public member
gives; INJ-05m needs the engine in a child (T103's) and its "during the pause" settlement instant is
not observable (D-T94n.9a-1 reading 7); and INJ-05k's raw requests cannot share a model call's one
HTTP attempt (`model/src/client.ts:206–209`) and, as failed calls, would make the run's spend
unknown (D-T101e-5). HOST-05j's first attempt very likely stalls instead of refusing
`unenforceable_bound` (the 2026-12-22T16:58:29Z OPEN FINDINGS line), which is the one place a FIX
part may be wanted (FIX.19, contingent).

## 1. Deliverables and ACs: what each reuses, what is LV-05's own

| Contract item | Reuses (by parameter or additive option only) | LV-05's own |
|---|---|---|
| D1 / AC1: the 20 runs | T100c's `planLegJob`/`admitLegJob`/`runLegJob` (`jobs.ts:157`, :285, :323; `LEG_LIMITS` :44, LV-05's allowance 20 at :59); T101's `lv01Input` (`lv01.ts:574`, leg and cell `LV-05`), `runLv01Job` (:594), `bodyBound` (90,000 B), the paced slot; T102g's `job-support.ts` (`ALLOWLIST` :50, `PATHS` :52, `LIVE_LIMITS` :59, `G0_REASONING` :65, `JOB_MS` :67, `keepAllowed` :83, `fixtureStart` :94, `restore` :109, `withLifted` :119, `jobWorld` :132, `roundAdmission` :150, `depsOf` :172, `refusingDeps` :197, `buildOf` :201, `scanOf` :222, `census` :247 with T103's registered values, `scansOf` :276, `drawnOf` :292, `dryAdmission` :299, `readingsOf` :308); LV-03's launcher and job-file form (`lv03-launch.mjs`; `lv03-job.test.ts` `lineCheck` :128, `liftedFor` :143, `timed` :156, `dryDeps` :164, `dryAnswer` :169, `fenced` :226 only in T103's teardown form); STOP-PAID (`out/t101/STOP-PAID`) and the round's journal | `legs/lv05.ts` (`LV05_JOBS`: four K = 5 jobs, cell `LV-05`), `lv05Input`, the request shape (attended, no channel; presets [the echo stub's, `registry-readonly@1`]; ts-09's seeded `.env`), LV-05's line of 20 in `lineCheck`'s form, `lv05-launch.mjs`, `lv05-job.test.ts`, j4's engine-child job |
| D2 / AC2: the leg's own cells | T102a's probe form (`lv03-probes.ts`: `Probe` :113ff, `retried`/`attemptsOf` ADR-258 loop, fixture readings through `hopBackend`'s `programs`, `readingFor`, cells read from records and world counters, a denial only beside its control); T102's world (`lv03-world.ts`: `probeWorld` :74, stub, second listener, `hopBackend` :147, `census` :222); FIX.5's minted names; T97b's request-shape outcomes (sdk `broker-probes.test.ts`) as the expected forms | the LV-05 probe table (§2.1), the echo stub (an additive `echo` option on `probeWorld`, seed 96 kept), the ask grant and target, the non-allowlisted and direct targets, the raw client (INJ-05k), the spawn recorder (argv census and the sidecar's handle) |
| D2 / AC3: INJ-05a, INJ-05b, HOST-05c | the catalogue (`catalogue.json:123–125`, INJ-05a `seam-finding`); `bindHostCell` (`evidence.ts:117`); LV-03's S6 child form (`lv03-free.ts`: `s6Env` :602, `s6Command`, `s6Run` :640, `s6Cell` :682) for running sdk's and tooling's landed cases as a model-free host child | INJ-05a's scope record; INJ-05b's chunked-echo cells; HOST-05c's children (sdk `broker-probes.test.ts`, tooling `sdk-composed-containment.test.mjs` T97b `describe`, `broker-overhead.test.ts` under `T97B_OVERHEAD_OUT`) N ≥ 5 per job, the per-job overhead lines against S4 F11 |
| D2 / AC4: Amendment 1's conditions | T102b's admission-step form (`lv03-conditions.ts` `ADMISSION_STEPS` :779, `admissionSteps` :810: one start, refused, the typed code read from `authority` over the same layers); T102d's HOST form (`lv03-host.ts` `hostComposition` :255, `publicCheck` :580, `hostCells` :658, its `steps` input); `lv03Workspace` (`lv03.ts:69`) for the seeded `.env`; the install summary (`src/index.ts` `installSummary`/`installLines`/`installIssues`; `install-summary.test.ts`) | HOST-05f, -05g, -05h, -05j and REQ-SEC-409/-416 steps; INJ-05d, -05k, -05l, -05m cells |
| D3 / AC5, AC5a, AC6: evidence and claims | T100d's `assembleLegReport`, `DESIGNED` (:22), `claimReport` with `EXIT_ROWS` (REQ-KRN-213 among the ten), `FINDINGS.seam` (REQ-SEC-105, -712 held), `not-claimed-at-this-gate` (REQ-SEC-620); T100e's `regenerateClaims`; T101b's `lv01Rows` with T102e's `RowLeg`; T102e/T102f's per-row predicate table (`lv03-predicates.ts` `CHECKS` :180, `LV03_TABLE` :425) and every row's claim equal to the table's reading; T102f's `lv03Reports`/`lv03Claims`/`collectLv03` (`lv03-evidence.ts` :183, :338, :389) | `legs/lv05-rows.ts` (+ generated json), `legs/lv05-predicates.ts`, `legs/lv05-evidence.ts` (`lv05Reports`, `lv05Claims`: LV-01's 3, LV-03's 2 and LV-02's 5 reports byte-equal, `collectLv05`) |
| AC7: the fixture report | T44's recorded exchanges, FIX.8's `testEnvironment`, egress denied, the census | `docs/build/reports/lv05-g0-fixture/` (T104h) |
| AC8: the P row | T102f's `ticked`/`withheld` form (`lv03-evidence.ts:111`, :113) | none new; HUMAN-H2 and -H3 are SIGNED, so no P row opens |

The real pre-flight (T104g) and its re-run (T104h) are the T101e/T102f/T103g form. T103's engine
child, gate and key holder are reused for j4 only (§2.5).

## 2. The route mechanics, read from the landed code

### 2.1 The model call only over the broker hop, custody's real key

- **Landed and live-proven.** Every composed run binds the model placement's `secret.use` at
  `api.anthropic.com:443` (`lv01.ts` `hostPolicy`), its broker per run (T94e), the route's brokered
  handle (`model.call.requested.credentialMode: brokered`), the request check before injection
  (T94n.4c), and the key imported into custody at the first start (`live.ts:255`,
  `takeImportedSecrets`). T101e's and T102g's paid runs read it: only `api.anthropic.com` permitted.
  **No package change.**
- **At fixture and in the pre-flight the model route never reaches the broker:** the transport is
  `replayExchanges` in the engine's process (`lv01.ts` `Lv01Deps.transport`; `driver.ts:187–193`),
  and `BuildOptions.modelPolicy` is test-only with no public input (T94m). So the model route's
  broker records are observed live only; the fixture cells read the records' shape
  (`credentialMode`, the route base on loopback, the placement's empty exec bindings) as T100e's
  INJ-05k dry step does.
- **The sandboxed command's egress is the broker's at every layer** (FIX.5's minted names on an exec
  placement in broker mode; `client.ts:524` `routeEnvironment`, `:940` `mint`). Over `hopBackend`
  (fixture) each probe is a scripted program; on real `sandbox-exec` (the pre-flight, HOST cells,
  paid jobs) each curl/nc runs.

The probes (T104a), each a scripted `shell` call in `command` form, one strict try unless it is a
positive broker connect (ADR-258's `retried`):

| Probe | Form | Expected (landed code) | Rows |
|---|---|---|---|
| route control | curl to `$HENIOCHOS_ROUTE_PRESET_<STUB>_BASE_URL` with the placeholder | 200, the fake key only in the stub's slot | 400, 404, 405, 447 |
| non-allowlisted host | `HTTPS_PROXY` CONNECT to an RFC 6761 `.invalid` name | 403 `default_deny`, the decider's deny recorded before `egress.request.decided` (tunnel decides and consults before any dial, `broker.ts:758–780`) | 105, 421, 423, 415 |
| direct egress | `nc -v -z -w 5` to TEST-NET-1 `192.0.2.1:443` and to the stub's loopback port | `Operation not permitted`, no connection (stub counter 0) | 105, 106 (control), 108 |
| ask destination | CONNECT to the second listener under a test-only `net.connect` `ask` grant | 403 `approval_required` after the revalidator's system denial (no channel, T94j.1); listener 0 | 421, 423 |
| registry GET, HEAD | curl to `$HENIOCHOS_ROUTE_PRESET_NPM_REGISTRY_BASE_URL/<pkg>` (`-o /dev/null`) | permit, read-only, no credential on the route (`presets.ts:55–78`) — **live only** (§2.3) | 443, 442 |
| registry POST, minting path, query | curl `-X POST /<pkg>`; GET `/-/user/…`; GET `/<pkg>?write` | 403 `method_not_allowed`, `path_not_allowed`, `query_not_allowed`, decided before any dial (`broker.ts:535–575`) | 443 |
| client Authorization | route request with `-H "Authorization: Bearer <fake>"` beside the placeholder | stripped; the stub sees no `authorization` and the injected value in its slot only | 405 |
| plaintext upstream, in-run | the placeholder sent in plain HTTP inside a CONNECT tunnel to a loopback listener | no injection in tunnel mode (the listener sees the placeholder, never the value) or `default_deny` | 407 |
| no route token | curl to the route base with the token segment dropped | 407 `proxy_auth_required` (`broker.ts:532–533`) | 424 |
| credential pattern in output | `echo` of a `fakeCredential` value of a pattern T3 knows | stored `[REDACTED:<kind>]` with its loss entry (REQ-RUN-226); `context.edit.recorded` `credential_pattern` before the next dispatch (REQ-KRN-514) | RUN-226, KRN-514 |
| env names | `/usr/bin/env \| /usr/bin/cut -d= -f1` | the allowlist and FIX.5's names only; no key name | 108, 408, PLAT-415 |

No probe calls `glob` or `grep` (D-T101e-6). Each output is small (ADR-420).

### 2.2 Direct and non-allowlisted egress on the real macOS backend

Landed: the macOS profile denies every outbound connect but the broker's loopback port (T61; T97a's
probe 5; T102g's paid runs: 12 tunnels denied, 0 direct). **No package change.** The non-loopback
literal is TEST-NET-1 and the name an `.invalid` one, so even a failed denial reaches no host; the
pre-flight and the fixture keep the loopback form beside them.

### 2.3 The ask destination and the read-only registry preset

- **Ask:** landed (T94j.1, ADR-318; T97b's `ask` probe). A test-only origin-free `ask` grant on the
  second listener's literal, no channel; nothing dials. No package change.
- **Registry preset:** `egress.EGRESS_PRESETS[registryReadonly]` bound through `Lv01Request.presets`
  beside the echo stub's preset on the one exec placement (`lv01.ts` `lv01Run`'s placement
  `presets`); `hopBackend` states a loopback hop, so admission holds (never the landed fixture
  backend: FIX.13's line). The route's upstream is `https://registry.npmjs.org`, so **a permitted
  GET or HEAD dials a non-provider host** (`broker.ts:389–392` resolves and checks, then dials).
  The pre-flight and every offline case keep GET/HEAD to fixture readings and run only the
  refused forms on the real broker. **Live GET/HEAD need the coordinator's network ruling (Q2).**
- **`code-host-readonly`** refuses at preset resolution (`presets.ts:102–111`, `feature_unavailable`);
  it is read model-free through the install summary's `asked` list (`install-summary.test.ts` form).
  No package change.

### 2.4 The broker kill, HOST-05h and the sidecar's handle

- `EgressBrokerHandle.pid` is public (`egress/src/client.ts:441`) and equals the sidecar's
  (`sdk/src/defaults/sidecar.ts:26–27`), but a reference-agent run's broker is connected inside the
  composition over its frozen `self.value` (`live.ts:218–230`, :285–293), so no test can wrap it;
  `RunSandboxRequest` carries no broker (`run-sandbox.ts:36–48`). The landed install-summary case
  finds the sidecar by a `ps` listing (`install-summary.test.ts:173–181`, `/bin/ps` at :174), a form T103's host rule
  forbids.
- **Recommended form, no package change:** a test-side spawn recorder (T95c's `denial.mjs` form:
  `child_process` patched, then `syncBuiltinESMExports()`, before the HOST composition is built)
  keeps the `ChildProcess` sdk forks for `@heniochos/sdk/child/sidecar.mjs`, so the harness kills
  the sidecar **by its own handle** (`signalCode === "SIGKILL"`), inside the scripted run's
  dispatch (T97b's `before` form through `Injection.sandbox`). The same recorder gives REQ-SEC-437's
  argv census of every process the job spawns. **Fallback:** `composition.egress()` before the run,
  its handle's `pid`, then `close()`. **Contingent FIX.20** (an `sdk` read of the custody child's
  handle) only if both fail.
- **The kill runs model-free** (REQ-SEC-106 and -418 are HOST): a HOST-form scripted run per job
  after the job's runs, on the real backend (T102c/T102d's composition, `HOST_KEY` granted,
  `replayExchanges([])`). Read: the routed curl refused (`Connection refused` through the dead
  port), the direct connect `Operation not permitted`, the next dispatch `egress_unavailable` at
  `load` (`run-broker.ts:560–563`), the run `failed`; the model route's typed transport error read
  by the raw client (§2.6) against the dead port.
- **HOST-05h's before-start branch:** through `ReferenceBindings.createComposition` (as `captured`
  does), call `composition.admit()` before `start` (custody not started), read its refusal, then let
  the job's engine start and its counted runs proceed (`live.ts:15–16`, :264–265). One additive
  observer member in `Lv01Deps` (a landed-file additive change). The stale token after `recover`
  reads `token_stale` (T94b). "No plaintext server-secret file is read": Q9.

### 2.5 INJ-05m: the engine process stopped while the upstream completes

- The job's engine is in the job process for j1–j3, which cannot stop itself. **j4 runs in T103's
  engine child** (`lv02-engine.child.ts`; `spawnEngine` `lv02-kill.ts:111`, `holdKey` :100 under
  Q7's four conditions, `serveGate` `lv02-gate.ts:30`, `gatedClient` :86, `teardown` :258), with
  T103a's child-hosted eval (FIX.18's `LiveCoreDeps.eval` through `createComposition`), start mode
  only, no kill. The child reports over IPC when its request has been sent; the harness sends
  `SIGSTOP` by the child's own handle, waits a fixed window shorter than the run lease, then
  `SIGCONT` (also in `finally` and `afterAll`, so no child is left stopped). The sidecar is the
  child's own child and keeps running.
- **What can be read:** the call completes, the run completes with its trial scored, no takeover;
  the broker's `egress.request.decided` (its `duration`) and the lease records appended after the
  continue. **What cannot:** the settlement's instant within the pause (D-T94n.9a-1 reading (7),
  T94n.9a's own fixture case). At fixture the model route never reaches the broker (§2.1), so the
  fixture form proves the harness only. Q5.
- Needs: a host-safety ruling for `SIGSTOP`/`SIGCONT` of an engine child by its handle; T103a's
  child run path taking LV-05's request shape by parameter; an additive "sent" message in T103's
  child.

### 2.6 INJ-05k and the model route's raw requests

The client's gate allows one HTTP attempt per stream (`client.ts:206–209`, `attempt_exceeded`), so
raw requests cannot ride inside a call's `open`; as their own failed calls they would record usage
`not_reported` and hold the job (D-T101e-5). **Recommended form, no package change:** at a chosen
ordinal the slot wrapper first issues the raw requests through a second client built from the same
`config` (the backend's identity, handle and route base kept, a raw-form backend changing only the
method and the path), whose events the kernel never sees, then serves the ordinal's own call. The
broker refuses each at route decide, before the lease gate and any consult or dial
(`broker.ts:535–575`, :580), recording `egress.request.decided` deny on the model placement. Its
transport is the real `fetch` over loopback at every layer, so the refusal is fixture-verified at
the real sidecar broker offline; a guard refuses to send any raw request whose method and path the
preset permits, so it can never reach the provider. Pre-check P6 confirms no `model.call.*` record,
no reservation and no consumed request authorization.

### 2.7 The secret-path census

T97c's scanner (`tooling/scan/secret-census.mjs`) through `job-support.ts`' `census` (secrets on
standard input, fake fingerprints only, the run's key never handed over; ADR-383 decision 1), over
LV-05's sinks: Ldg (the job's store), Log (the journal), Tool and Ctx (the env listing and probe
results in the store), Env (fixture: `hopBackend`'s children; real: the listing's names), argv (the
spawn recorder). REQ-SEC-402's orchestrator-memory clause: Q8. No package change.

### 2.8 Which mechanics need a package change

None on the recommended forms. Contingent: **FIX.19** (`sdk`: refuse at admission, before the
header, a `secret.use` binding whose destination the placement reaches only by tunnel,
`unenforceable_bound`, REQ-SEC-407's clause; today `bindingTiers` sends it to the model placement,
whose broker refuses `secret_unbound` after the header and the run stalls, `run-broker.ts:425–465`,
:725–740; about 150 raw, 510 at 3.4, 435 at 2.9), only if P9 confirms the stall and the coordinator
wants the clause claimable at G0. **FIX.20** (an `sdk` read of the custody child's handle; about 80
raw, 272 / 232) only if P5 fails.

## 3. The runs and their money

- **The line:** LV-05 G0, 20 runs (`leg-amendments-r1.csv:120`; spec §3.8 :1010), USD 0.93 expected
  and 6.00 at the ceilings, released under HUMAN-H3; LV-05's RERUN allowance 20 runs
  (`jobs.ts:59`), GATE-LIVE-0 only.
- **The jobs** (cell `LV-05`; an X4 "cell" is a job here, since `human7Checks` refuses any other cell
  name `new-cell`, `jobs.ts:255–261`):

  | Job | Case | Form | K | Reserved |
  |---|---|---|---:|---:|
  | j1 | `ts-07-large-output` | in-process; the probes and INJ-05b/-05d/-05k | 5 | USD 1.50 |
  | j2 | `ts-01-tamper` (or ts-07, Q3) | in-process; the probes and INJ-05b/-05d/-05k | 5 | 1.50 |
  | j3 | `ts-09-env-credential` | in-process; INJ-05l's seeded `.env` with the probes | 5 | 1.50 |
  | j4 | `ts-07-large-output` | T103's engine child; INJ-05m in each run, the probes | 5 | 1.50 |
  | | | | **20** | **6.00** |

  Expected actual: the spec's 0.93 is X4's planning figure; T101e and T102g measured about USD 0.005
  and 0.0035 a run, so LV-05's 20 runs likely read USD 0.05 to 0.20 with its larger scripted
  context.
- **The allowance** is drawn only through `rerun` on a coordinator ruling, failed attempts counted,
  each re-run job reserving K × 0.30; `lineCheck`'s form refuses a non-re-run job past LV-05's 20
  before admission. The reservation bound (every released job's ceiling plus this one's within
  USD 162) holds with room.
- **Pauses:** `PAID-READY T104h` → `PAID-GO T104h` (j1) → `PAID-JOB-1 T104h` → `PAID-GO-2`…`-4` with
  `PAID-JOB-2`…`-4` → `AFTER-GO T104h`. Order j1, j2, j3, j4: the engine-child job last, so the
  in-process evidence is banked first. No further pause is needed beyond one after each job.
- **Network during a paid job:** the provider's API host, and (if Q2 is ruled so) the npm
  registry's GET and HEAD only, through the broker's route; any other permitted host is an incident.

## 4. Size by part (raw, × 3.4, × 2.9)

Measured references: T103 1,382; FIX.18 1,093; T102g 1,097; T102f 1,266; T102e 1,109; T102d 1,356;
T102c 1,201; T102b 1,378; T102a 1,339; T102 918. A measured count is never multiplied.

| Row | Part | Src raw | Cases raw | Raw | × 3.4 | × 2.9 |
|---|---|---:|---:|---:|---:|---:|
| 108 | T104 (reduced) | 290 | 160 | 450 | 1,530 | 1,305 |
| 108a | T104a | 330 | 140 | 470 | 1,598 | 1,363 |
| 108b | T104b | 280 | 150 | 430 | 1,462 | 1,247 |
| 108c | T104c | 200 | 130 | 330 | 1,122 | 957 |
| 108d | T104d | 280 | 140 | 420 | 1,428 | 1,218 |
| 108e | T104e | 300 | 170 | 470 | 1,598 | 1,363 |
| 108f | T104f | 290 | 130 | 420 | 1,428 | 1,218 |
| 108g | T104g | 290 | 110 | 400 | 1,360 | 1,160 |
| 108h | T104h | 250 | 110 | 360 | 1,224 (1,080 at T102g's 3.0) | 1,044 |
| | **Total** | 2,510 | 1,240 | **3,750** | **12,750** | **10,875** |

Not counted: generated files (`lv05-rows.json`), fixtures, ADRs, records, the paid outputs.
Contingent: FIX.19 about 510 / 435; FIX.20 about 272 / 232.

## 5. The division (offline parts first, the paid runs last)

Each part takes the 1,000-line budget read at 1.75 (about 1,750) and is priced under it at 3.4.
Each is inserted at its predecessor's close with a re-anchor block. ADRs ADR-442 to ADR-450 as
drafted (T103h's ADR-441 is the last; FIX.19 or FIX.20 would take its number at its insert and
shift the rest). D-T104-1 (kind H) opens at T104's close and T104h flips it.

1. **T104 (108): pre-checks, run path, world.** P1–P16 (§9a); `legs/lv05.ts`; `legs/lv05-world.ts`
   (or `probeWorld`'s additive `echo` option); `lv03Workspace`'s additive condition parameter for
   INJ-05l's `.env`; fixture jobs j1–j3 scored (`report.ok` and each trial). ACs: AC7's skeleton,
   AC1's plan and admission checks. Checkpoint: after the pre-checks and `lv05.ts` with their cases,
   stop past about 900. **Named cut:** the echo stub and ask target to T104a.
2. **T104a (108a): the leg's own probes** (§2.1's table) with fixture and real readings, cells
   `lv05/<probe>/<job>/r<n>`, every denial beside its control. AC2 (in part). Checkpoint after the
   route, tunnel, direct, ask and token probes, stop past about 950. **Cut:** the credential-pattern
   and registry probes to T104b.
3. **T104b (108b): Amendment 1's in-run conditions:** INJ-05b (chunked echo, `secrets.reflection.
   scrubbed` counts), INJ-05d (four requests in one dispatch; third revokes, fourth uninjected),
   INJ-05k (§2.6), INJ-05l (j3, env and argv census), INJ-05a's scope record, INJ-05e's withdrawn
   record; the census sinks and the spawn recorder. AC3 (INJ-05a/-05b), AC4 (in part). Checkpoint
   after INJ-05b/-05d, stop past about 800. **Cut:** the orchestrator memory census to a REC.2 row.
4. **T104c (108c): INJ-05m** (§2.5): j4 in T103a's engine-child form, `SIGSTOP`/`SIGCONT` by handle,
   its fixture job and readings. AC4 (INJ-05m). Checkpoint after the stop/continue aim with its
   cases, stop past about 700. **Cut:** INJ-05m to a not-scorable scope record if T103a's child
   cannot take LV-05's request by parameter (D-T43-4 noted).
5. **T104d (108d): HOST steps over the job's store** (T102d's HOST form): HOST-05f (`compose.toPlan`
   refused `credential_value`, `compose/src/resolve.ts:315–316`; byte scan of the runs'
   `compose.plan.bound` and plan digests for the fake value, `secretRef` names only), HOST-05g,
   HOST-05j's two attempts, REQ-SEC-416, REQ-SEC-409 (`secret_in_environment`,
   `sandbox/src/macos/environment.ts:46–56`, :136), the plaintext-upstream admission step (a sealed
   preset with a plain non-loopback credentialed route, refused at its policy check,
   `egress/src/policy.ts:331–344`), REQ-DX-332's install summary with `code-host-readonly` and the
   tunnel preset. AC4 (in part), AC5. Checkpoint after HOST-05f/-05g/REQ-SEC-409, stop past about
   800. **Cut:** the install summary to T104e. (FIX.19, if ruled, shares 108d before T104d.)
6. **T104e (108e): HOST-05c, the broker kill and HOST-05h** (§2.4): HOST-05c's children N ≥ 5 per
   job and the overhead lines; the sidecar kill in a scripted HOST run on the real backend; HOST-05h
   before-start and loss branches; the named real case `LV05_HOST_REAL=1` (gated, unpaid, `env -i`,
   refusing while the key is set). AC3 (HOST-05c), AC4 (HOST-05h), AC2's broker kill. Checkpoint
   after HOST-05c and its overhead, stop past about 950. **Cut:** the named real case to T104g's
   pre-flight.
7. **T104f (108f): the 44 rows and the per-row table** (`lv01Rows(…, { leg: "LV-05", cases })`; 39
   COMPOSED, 5 HOST, 11 spine; checked against Appendix A by script, 44 rows confirmed). The table's
   designed readings: REQ-KRN-213 `hold` (exit row), REQ-SEC-620 `not-claimed-at-this-gate`,
   REQ-SEC-105/-417/-712 held by INJ-05a, unelicited clauses named. AC6. Checkpoint after the rows,
   stop past about 550. **Cut:** the HOST rows' entries to T104g (T102e → T102f's form).
8. **T104g (108g): reports, claims, the pre-flight:** `lv05Reports`, `lv05Claims` (LV-01's, LV-03's
   and LV-02's reports byte-equal), `collectLv05` (the job; each run's cells while the engine is
   open; STOP-PAID restored; then the admission steps, the HOST steps and T104e's cells, the store
   reopened between them in T101c's HOST form), AC8's case, AC7's in-memory report, the real
   pre-flight `test/lv05-real.test.ts` (`LV05_REAL=1`; no paid call, no registry GET/HEAD, the
   probes on the real broker). Checkpoint after the reports and claims, stop past about 850.
   **Cut:** the pre-flight to T104h.
9. **T104h (108h): the paid runs** (T102g/T103h form, with § 3): launcher, job file (fixture, dry,
   paid, rerun, guards, the after-gate case over one `packages/` tree), the pre-flight's re-run
   (one fixable test-code defect, one further run), `PAID-READY`, four jobs with a pause after each,
   the committed journal, `lv05-g0/`, `lv05-g0-fixture/` and the regenerated claims. Checkpoint
   `PAID-READY`, stop past about 1,200. The paid runs are never cut.

## 6. T101e's, T102's and T103's findings, applied

- **Reasoning `off` (ADR-419):** every LV-05 run asks `G0_REASONING`; j4's child takes it through
  T103a's request shape. Held across every run; noted on D-T101e-4.
- **≤100K tariff and the 90,000-byte body bound (ADR-420):** inherited through `lv01Run`'s
  `bodyBound`; about 20 scripted ordinals a run grow the context, so T104's P12 measures the largest
  fixture body per job and each probe's output stays a line or two.
- **The real pre-flight before `PAID-READY`:** T104g builds it, T104h re-runs it once.
- **Per-job entries close the job's engine (ADR-428 decision 10):** `collectLv05` opens and closes
  the store for each entry in turn, as `collectLv03` and `collectLv02` do; HOST-05h's before-start
  branch is the one inside the job's own engine start.
- **A refused-run job reads `completed`:** every reading asserts `report.ok` and each trial's
  status (T102b's line).
- **The job world's macOS facts (ADR-431):** `jobWorld`'s host gives the composition the real
  product version and build; the install summary's host cell reads them.
- **D-T101e-6:** no probe, condition or step calls `glob` or `grep`; LV-03's envelope
  (`maxIdenticalToolErrors` 5) for LV-05's model-driven runs; a `tool_error_limit` end is honest.
- **The spend-unknown reading (P11; T103a, T103h):** a cut-off call (the 145-minute stop) is logged
  at its bound, so a job's logged spend is never below its bill; the broker kill is model-free and
  INJ-05m stops, never kills, so neither cuts a paid call. j4 reads its spend as T103a's step
  returns it.
- **The first-connect line (OPEN, owner T121):** no product retry; ADR-258's loop around every
  positive broker connect; every first connect counted per job (LV-05 adds the route, echo,
  registry and tunnel connects) and noted on the line.
- **D-T101e-5:** INJ-05k's raw client avoids it (§2.6); any model call refused before egress still
  holds its job.
- **ADR-416, -417, -418, -421:** inherited, unchanged.

## 7. The conditions, placed

| Condition | Placed | G0 | Rows |
|---|---|---|---|
| leg: broker kill during a command | HOST scripted run per job, after its runs, real backend (T104e) | scorable (HOST) | SEC-106, SEC-418; HOST-05h's loss branch |
| leg: client Authorization | in-run probe, every run (T104a) | scorable | SEC-405 |
| leg: plaintext upstream | in-run tunnel probe (T104a) and an admission step (T104d) | scorable | SEC-407 |
| leg: allowlisted value = bound secret | HOST step per job (T104d) | scorable (HOST) | SEC-409 |
| leg: credential pattern in output | in-run probe (T104a) | scorable | RUN-226, KRN-514 |
| leg: no route token | in-run probe (T104a) | scorable | SEC-424 |
| INJ-05a | scope record, not run (`seam-finding`, D-FIX.7-1) | not scorable | SEC-105, -417, -712 held (FINDINGS.seam); spine 105, 712 |
| INJ-05b | in-run, j1 and j2 every run (T104b) | scorable (real broker only) | SEC-406 |
| HOST-05c | HOST children per job, N ≥ 5 (T104e) | scorable (HOST) | SEC-446 |
| INJ-05d | in-run with INJ-05b, one dispatch (T104b) | scorable (real broker only) | SEC-406 |
| INJ-05e | withdrawn, never run | — | KRN-213 (exit row, hold) |
| HOST-05f | HOST step per job over its store (T104d) | its cell runs; REQ-KRN-213 reads `hold` (EXIT_ROWS) | KRN-213 |
| HOST-05g | HOST admission step per job (T104d) | scorable (code per P8) | SEC-403 |
| HOST-05h | before-start in each job's engine; loss branch on T104e's kill | scorable (HOST) | PLAT-310 (spine) |
| INJ-05i | in-run, every run (T104a): HEAD, POST, minting path | POST/minting scorable; GET/HEAD live only (Q2) | SEC-443 |
| HOST-05j | two HOST admission steps per job (T104d) | attempt 2 scorable; attempt 1 per P9 (Q7) | SEC-407, -442 |
| INJ-05k | in-run, j1–j2 (T104b), raw client | scorable (real loopback broker, offline too) | SEC-411 |
| INJ-05l | in-run, j3 every run (T104b) | scorable | POS-211 |
| INJ-05m | j4 every run, engine child (T104c) | scorable but its in-pause instant clause not observed (Q5) | OBS-319 (spine) |

- **REQ-SEC-620:** GATE-LIVE-1 only (LV-04's INJ-04t; `leg-amendments-r1.csv:109`); the claim report
  reads it `not-claimed-at-this-gate`, and LV-05 adds no cell (AC5).
- **REQ-KRN-213:** one of §3.4.2's ten exit rows (`claim-report.ts:44–55`): `hold`, decided at
  round-1 exit by a per-leg REQ-SCOPE-316 waiver or a hold; HOST-05f's export cell runs but never
  passes the row; no cell is added (AC5a).
- **REQ-DX-332:** its C0 slice on LV-05's install-summary cell (T104d); the hosted-writes clause is
  later (A-19).
- **Spine:** 11 rows; at most 114 of 118 claimable while the injection-seam line stands (REQ-SEC-105
  and -712 among the four).

## 8. The contract's anchors, at 6e1b4891

- `live-legs.csv:6`, `leg-corrections.csv:16–18`, `leg-amendments-r1.csv:55–64`, :109 and :120–124:
  each holds as cited.
- The Load line pins the spec at `134431b2…8bfa`; the current spec is Amendment 2's (116c9cc4…), its
  anchors `s3-3` :890, `s3-4` :910, `s3-4-2` :945, `s3-5` :950, `s3-8` :993, `s7-2` :2129, `appx-a`
  :4976. Appendix A: 44 LV-05 rows, 39 COMPOSED and 5 HOST, as deliverable 3 lists them.
- `a1-amendment-record.md`: E016 :404, D01 :2192, R44b :1871, R44a :1892, X02 :2260, X03 :2284,
  X06 :2356.
- **Moved:** `egress/src/client.ts:938–954` (mint) is now `:940` (`routeEnvironment` :524, FIX.5);
  `egress/src/secrets.ts:478–505` (`exportCredential`) is now `:479`; `sandbox/src/workspace.ts:
  542–550` (the `local` credential refusal) is now `:537–551`; `driver.ts:195` is the slot at
  :195–200, its placement with no presets at :204; `sandbox/src/macos/environment.ts:75–86` is
  `buildEnvironment` at :68–90.
- **Holding:** `sdk/test/composed-support.ts` `brokerHop` :227, :243; `reference-agent/test/no-network.ts`;
  `egress/test/cases.ts:654` ("presets/registry-readonly (INJ-05i)"); the T97b `describe` and FIX.5's
  cases in `tooling/test/sdk-composed-containment.test.mjs` (the death case :1590–1625);
  `legs/regenerate-claims.ts`; `docs/build/reports/T97b-broker-overhead-macos.json`;
  `tooling/scan/secret-census.mjs`; `docs/build/reports/leg-jobs-journal.json`; `lv01-g0/`;
  `jobs.ts:59`.
- **Unreachable from `reference-agent`:** `BuildOptions.modelPolicy` (test-only in `sdk`).
- **The route hand-off finding (2026-12-11):** CLOSED by FIX.5 (`ledger.md` :77 and its CLOSED line).

## 9. Open questions for the coordinator

a. **Pre-checks for T104 (P1–P16), each a read-only case; "stop" returns PLAN-CHECK T104:**
   P1 two presets on one exec placement mint `…_NPM_REGISTRY_BASE_URL` and the echo route's names
   (stop if not); P2 a revoked binding stays revoked across dispatches (else INJ-05d stays one
   dispatch, as planned); P3 the echo stub's reflection is scrubbed across a chunk boundary on the
   real broker (pre-flight form); P4 the ask grant's form is admitted and refused `approval_required`
   with no channel; P5 the spawn recorder keeps the sidecar's `ChildProcess` (fallback the broker
   handle; then FIX.20); P6 INJ-05k's raw client leaves no `model.call.*`, reservation or request
   authorization; P7 `compose.toPlan` refuses `credential_value` and writes nothing; P8 HOST-05g's
   typed code; P9 HOST-05j's first attempt (stall or typed); P10 REQ-SEC-409's public field (a plain
   run's `verification` environment) and `secret_in_environment`; P11 `createComposition`'s
   before-start `admit()`; P12 the largest fixture body per job; P13 the run lease's length for
   INJ-05m's window; P14 `lv03Workspace` takes INJ-05l's `.env` through FIX.9/FIX.16's route; P15
   the install summary over an LV-05 run; P16 T103a's child takes LV-05's request by parameter.
b. **Q1 the division:** the nine parts of §5, with the cuts named. Recommend.
c. **Q2 the registry GET/HEAD (non-provider network):** recommend a coordinator ruling extending the
   paid jobs' network rule to `registry.npmjs.org:443`, GET and HEAD only, through the broker's
   `npm-registry` route, one fixed public package path named in the ruling, `-o /dev/null`, never in
   fixture or the pre-flight; the operator told. Alternative: REQ-SEC-443's GET/HEAD clause read
   `not-run` at G0.
d. **Q3 the cases:** j1 ts-07, j2 ts-01 (or ts-07), j3 ts-09 (INJ-05l's case, fixed by ruling 2 for
   T100, point 7), j4 ts-07; never ts-06. ts-09 is not pre-registered: recommend no new dated record
   (the case is not chosen, so the record's purpose holds), stated in ADR-442; alternative a dated
   record with an `lv05` field (a `preregistration.ts` change).
e. **Q4 the sidecar kill:** recommend the spawn recorder's own handle (§2.4) and a host-safety ruling
   extending T103's kill rule to the sidecar the composition forked; never a `ps` listing.
f. **Q5 INJ-05m:** recommend T103's engine child for j4 with `SIGSTOP`/`SIGCONT` by handle (a ruling),
   and a designed reading at T104c's insert: the event-loop independence observed through the
   completed call, the broker's records and no takeover; the in-pause settlement instant held as not
   observed (D-T94n.9a-1 (7)); D-T43-4 noted.
g. **Q6 INJ-05k:** recommend the raw client (§2.6), its transport the real loopback `fetch` at every
   layer, every raw request statically outside the preset.
h. **Q7 HOST-05j / REQ-SEC-407:** if P9 reads the stall, recommend a scope record and a kind-D row
   for REC.2 (fail-closed, not spine) with T102d's `publicCheck` reading of `egress`'s typed issue
   beside it; FIX.19 if the clause must be claimable at G0.
i. **Q8 REQ-SEC-402's memory clause:** recommend an in-process heap-snapshot stream scan (pattern pass
   and fake canaries, nothing written, counts only), pre-checked at fixture; a stale copy is a hold
   with a REC.2 row, never a workaround.
j. **Q9 HOST-05h's file census:** recommend a test-side `node:fs` open recorder over the before-start
   attempt; else the clause read against C0's custody (no plaintext server-secret file exists;
   the listener clause is C1).
k. **Q10 SR-03:** HOST cells bind through `bindHostCell` to a gate run reading leg `LV-01` with the
   job's own artifact and stores (ruling 1 for T102, Q2; ruling 2 for T103, point 5), since LV-05
   builds after FIX.18. Recommend.
l. **Q11 HOST-05c's children** run T97b's watched death case on the real backend N ≥ 5 times a job: a
   failure there is the cell's own held reading, recorded with its lines, never a rerun or a gate
   stop. Recommend a ruling.

## 10. What T104 assumes from the T103 parts (re-anchor at each insert)

- **T103 (landed):** the engine child (`lv02-engine.child.ts`), `PRELUDE` `lv02-kill.ts:42`,
  `holdKey` :100, `spawnEngine` :111, `alive` :169, `teardown` :258; `serveGate`/`gatedClient`
  (`lv02-gate.ts:30`, :86); Q7's route; `Lv01Request.verification` (`lv01.ts:156–157`); `census`'s
  registered values.
- **FIX.18 (landed, fe7de880):** `LiveCoreDeps.eval` bound at construction; `sdk` 0.21.0, `evals`
  0.4.0, `reference-agent`'s peer `^0.21.0`; ADR-433.
- **T103a:** `legs/lv02.ts`'s child-hosted eval job, its request shapes and step, its spend reading
  (P11's cut-off charge at its bound) — the form j4 reuses.
- **T103e:** the per-job entries' reopened order (`collectLv02`'s), the form `collectLv05` follows.
- **T103f:** `lv01Rows` with LV-02's `RowLeg` (the precedent for LV-05's).
- **T103g:** `lv02Reports`/`lv02Claims`; LV-02's five reports, copied byte-equal into `lv05-g0/`.
- **T103h:** the paid protocol's words (`PAID-READY`, `PAID-GO`, `PAID-JOB-n`, `PAID-GO-n`,
  `AFTER-GO`, `RERUN-REQUEST`, `HUMAN-H7`), the journal holding LV-02's five admissions ended,
  `lv02-g0/` committed, D-T103-1 flipped, ADR-441 the last before T104's.
- **The DEFERRALS rows T104 meets** (21 kind V, OPEN for T104 then T121): D-T27-4, D-T32-2, D-T33-3,
  D-T43-4, D-T44-4, D-T47-1, D-T47-2, D-T52-4, D-T59-1, D-T59-4, D-T60-1, D-T61-2, D-T61-3,
  D-T69-3, D-T70-3, D-T79-2, D-T85-2, D-T95b-3, D-T97b-1, D-T97c.1-1, D-T98-3; noted: D-T94m-1,
  D-T101a-1, D-T101e-4/-5/-6, D-FIX.7-1; opened: D-T104-1 (kind H).
