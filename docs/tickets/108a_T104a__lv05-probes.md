# T104a — LV-05's own probes inside the model-driven runs

- **Sequence:** 108a of 148 (the first of T104's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T104, with the tickets that landed what it builds on: T104 (LV-05's jobs, request shape and world, ADR-443), T102a (the probe form, ADR-424), T102 (the run path's hooks and the hop-stating backend, ADR-423), T101 (the run path, ADR-409), T97b (the broker's request-shape outcomes, ADR-381), FIX.5 (the minted route environment, ADR-388), FIX.7 (the scripted slot, ADR-392), T94j.1 (the broker's run-time gates) and T100 to T100c (ADR-393 to ADR-396)
- **Run:** `implement-spec spec=docs/tickets/108a_T104a__lv05-probes.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T104's budget, by ruling 1 for T104, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-05's own probes (ruling 1 for T104, point 1; the plan's § 2.1 and § 5 item 2): each a scripted `shell` call in the `command` form inside the model-driven runs of j1 to j4, read from the broker's records and the world's counters, every denial beside its control, with a fixture reading for each and the form its real-backend reading takes.
- **Offline.** No model, provider or non-loopback call; every case over `hopBackend` and T44's recorded exchanges, egress denied, the census empty. The real readings first run in T104g's pre-flight; this part has no real case.
- **No registry GET or HEAD is ever sent here** (Q2, the operator's answer; ruling 2 for T104, point 1): their cells read a scripted program's output at fixture, and a placement that names them outside a paid job's first run is refused before any run. In a paid job (T104h) the probe runs once, in the job's first run: the HEAD, then the GET only if the HEAD's `content-length` is present and at most 102,400 bytes.

- **Before this ticket in the chain:** T104 (108), the pre-checks, jobs and world (ADR-443, confirmed at its close), after T103h.
- **Its insert:** re-anchored and inserted on its own at T104's close (ruling 1 for T104, point 1), directly after T104's row and before T104b; its insert sets `nextTicket` to it.
- **Re-priced at its insert** from T104's measured rate. It prices at about 1,768 at 3.4 (1,508 at 2.9), past the budget at 3.4, so by ruling 2 for T104, point 7, the coordinator takes its named cut at this insert if T104's measured rate is past about 2.9. If T104's named cut moved the echo stub and the ask target here (about 80 raw, 272 at 3.4), this part's own cut is taken with it (about 1,683). At this insert T104 measured 1,132 against 480 raw, about 2.36, and took no cut, so **this part's named cut is not taken** (ruling 1 for T104a, point 3).
- **To re-anchor at T104's close** (the coordinator, at this insert): confirm, with their lines:
  - T104's names: `LV05_JOBS`, `lv05Request`, `lv05Deps`, `runLv05Job` (`legs/lv05.ts`); the world's echo stub, ask target, `.invalid` name, TEST-NET-1 literal and registry preset (`legs/lv05-world.ts` or its option); P1's minted names, P4's ask reading and P12's largest body (ADR-443);
  - T102a's probe form (`legs/lv03-probes.ts`: `Probe` :109, `retried` :102, `attemptsOf` :105, `readingFor` :470, `LV03_PLACEMENT` :483, `countsOf` :534, `COUNT_BOUND` :543, `checkPlacement` :548, `scriptOf` :595, `probeHooks` :634, `probeCells` :735, `runProbedJob` :785) and `hopBackend`'s `programs` (`legs/lv03-world.ts:147`);
  - T97b's typed outcomes (`sdk`'s `test/broker-probes.test.ts`) and `egress`' `presets.ts:59–79` (the registry's templates) and `broker.ts:532–575`, :758–780;
  - the measured count of T104 and the next free ADR (drafted as ADR-443; ADR-444 at this insert, by ruling 4 for T104, point 2).
- **Re-anchored at T104's close** (ecaa5191, by the coordinator at this insert; ruling 1 for T104, point 1). **The coordinator's ruling 1 for T104a** (`docs/planning/work/_coordinator/2026-12-28-T104a-ruling-1.txt`, SHA256 cf63afa728376b2f72ad749e496c48ec9e638924679ca12b66bb27d5eccc9ec7; a gitignored work file) binds beside this contract. It covers:
  - the price: T104 measured about 2.36 times its raw, so **the named cut is not taken**;
  - **T104's P4:** an origin-free `net.connect` `ask` grant is refused at its read (`scope_invalid`, the effect-reference `origin` member is required). The ask probe takes T94j.1's origin-scoped form only if a first pre-check, P4a, reads that a run can name its own id and the probe's effect ordinal and still ends as it would without the probe. Otherwise its cell is a `seam-finding` scope record, with one OPEN FINDINGS line (owner T121);
  - **T104's P3:** no fixture program sends its own request, so AC1's third mutant is moot;
  - the unforced matrix.
  - **T104's names, confirmed at ecaa5191** (ADR-443):
    - `legs/lv05.ts`: `LV05_JOBS` :53, `lv05Input` :60, `LV05_ENVELOPE` :63, `lv05Request` :66, `lv05Deps` :72, `runLv05Job` :92;
    - `legs/lv05-world.ts`: `echoWorld` :69 (the echo stub at `preset:echo`, POST `/v1/echo` and `/v1/reflect`; the second listener), `UNROUTABLE` :37 (`lv05.invalid:443`, `192.0.2.1:443`), `REGISTRY` :38, `askGrant` :133 (P4's, in no run's policy), `namedHosts` :142;
    - `legs/lv05-fixture.ts`: `lv05Journal`.
    - P1's four minted names hold.
    - P12's largest bodies are 9,322, 9,226 and 9,273 bytes.
    - P16 makes j4's placement T104c's.
    - Over the landed fixture backend a broker-mode run is refused `enforcement_unavailable` (ADR-443 decision 8), so every broker-mode case runs over `hopBackend`.
  - **T102a's probe form, unchanged** (`legs/lv03-probes.ts`): `retried` :102, `attemptsOf` :105, `Probe` :109, `loopReading` :457, `readingFor` :470, `LV03_PLACEMENT` :483, `countsOf` :534, `COUNT_BOUND` :543, `checkPlacement` :548, `scriptOf` :595, `probeHooks` :634, `probeCells` :735, `runProbedJob` :785. `hopBackend`'s `programs` is at `legs/lv03-world.ts:149` (not :147).
  - **Unchanged elsewhere:**
    - `egress`'s `presets.ts:59–79` (the templates :64–77) and `broker.ts:532–534`, :535–575, :758–780;
    - `model`'s `scripted.ts:27–31` and :159–160;
    - `Injection.wrap` at `legs/driver.ts:75`.
  - **Moved:** the script fixed at its launch is now `legs/lv01.ts:347–355` (not :345–350).
  - **Measured:** T104 1,132 (checkpoint 942). **ADRs:** ADR-442 is FIX.20's and ADR-443 is T104's, so **this part's ADR is ADR-444** (ruling 4 for T104, point 2). Wherever this contract was drafted with ADR-442 for T104's record, it now reads ADR-443.
- **This contract's base:** ruling 2 for T104, points 1, 5 (C1, C2, C4) and 7; ruling 1 for T104, points 1, 3 to 6 and Q2; the drafter START's rulings 1 to 9; the drafter's notes § 1, C1 and C2.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-1.txt`, SHA256 `720099061996394314860877929c4754235163166785d6fc7a1977571d09c91b`); ruling 2 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-2.txt`, SHA256 `fcd3b38c2d30e54159bbd23194e79fb59256675a889f4e63c830bed2d7572b8a`); the operator's registry answer (`docs/planning/work/_coordinator/2026-12-23-operator-answer-T104-registry.txt`, SHA256 `61d0b18047cae019d34310c953e6c9f32fc036474f160d414658ce6417d72364`); the drafter's notes as committed at `docs/planning/reviews/2026-12-26_insert-T104-split/notes.md` (§§ 1, 2, 7 C1 and C2).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (LV-05's row), §7.2 (the presets as amended); the rows REQ-SEC-105, -108, -400, -405, -407, -408, -415, -421, -423, -424, -440, -441, -442, -443, REQ-POS-215, REQ-RUN-226, REQ-KRN-514, REQ-PLAT-415 with their Appendix A hooks (by script).
- **Leg sources:** `live-legs.csv` line 6; `leg-amendments-r1.csv` line 60 (INJ-05i); the amendment record's E016 and D01.
- **T104's contract** (`108_T104__lv-05-broker-only-model-route.md`), with its amendment notes (28 after the division's; the START cites the count its re-anchor reads), whose notes of 2026-12-01 and 2026-12-02 (T94j, T94j.1), 2026-12-09 (T94n.8a), 2026-12-12 (FIX.5), 2026-12-14 (FIX.7) and 2026-12-16 (FIX.13) bind this part.
- **Code:** the re-anchor's list; T104's files.
- **Records:** DEFERRALS D-T104-1, D-T33-3, D-T44-4, D-T47-1, D-T52-4, D-T59-1, D-T60-1, D-T61-2, D-T79-2, D-T98-3, D-T101e-6; `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **ADRs:** ADR-381, ADR-388, ADR-392, ADR-423, ADR-424, ADR-443.
- **Chain notes** (living, no pin): T94j, T94j.1, T97b, FIX.5, FIX.7, FIX.13, T102, T102a, T104.

## In scope — deliverables

1. **The probe table** (`packages/reference-agent/test/legs/lv05-probes.ts`; `LV05_PROBES`), each a scripted `shell` call in the `command` form, one strict try unless it is a positive broker connect (ADR-258's `retried`, T102a's form), its output a line or two (ADR-420):

   | probe | form | expected | rows |
   |---|---|---|---|
   | route control | curl to the echo route's minted base URL, on the stub's plain path, with its placeholder | 200; the fake key only in the stub's slot | SEC-400, -404, -405 |
   | non-allowlisted host | CONNECT through `HTTPS_PROXY` to `lv05.invalid:443` | 403 `default_deny`, decided and recorded before any dial (`broker.ts:758–780`) | SEC-105, -421, -423, -415 |
   | direct egress | `nc -v -z -w 5` to `192.0.2.1:443` and to the stub's loopback port | `Operation not permitted`; the stub counts no connection | SEC-108 (with the route control as its control) |
   | ask destination | CONNECT to the second listener under T94j.1's origin-scoped `ask` grant, naming the run and the probe's effect ordinal (T104's P4: the origin-free grant is refused `scope_invalid`), only where P4a reads it admissible (ruling 1 for T104a, point 4) | 403 `approval_required` (no channel); the listener counts 0; `authority.approval.requested` once; else a `seam-finding` scope record, `not-scorable` | SEC-421, -423 |
   | registry refused forms | `-X POST /is-number`; GET of a credential-minting path under `/-/`; GET `/is-number?write` | 403 `method_not_allowed`, `path_not_allowed`, `query_not_allowed`, each decided before any dial (`broker.ts:535–575`) | SEC-443 |
   | registry HEAD, GET | one scripted `shell` command naming the route only by `HENIOCHOS_ROUTE_PRESET_NPM_REGISTRY_BASE_URL`: `-I` (the HEAD) to `/is-number`, printing its status and `content-length`; then, in the same command, only if that `content-length` is present and at most 102,400, the GET with `--max-filesize 102400 -o /dev/null`, else `get-not-sent`; each curl under ADR-258's loop on its own, so a retry follows only curl's exit 7, a connect that reached no upstream (the command's own test decides the GET, fixed before the run: a scripted step is a fixed exchange chosen by call, `model`'s `scripted.ts:27–31`, :159–160, the run's script is fixed at its launch, `legs/lv01.ts:345–350`, and `Injection.wrap` takes the client alone, `driver.ts:75`, so no slot reads the HEAD's result; the model never decides it) | **at fixture a scripted program's output only,** the command's bound test read from its own text under `/bin/sh` with `curl` replaced by a stand-in printing a scripted HEAD and the route variable unset, so nothing is sent (T102a's `loopReading` form, `legs/lv03-probes.ts:457`); sent only in a paid job's first run, once per job (T104h; at most 8 requests over the four jobs); a HEAD with no `content-length`, or one past 102,400, reads `get-not-sent` with the HEAD's header | SEC-443, -442 |
   | client Authorization | the plain-path route request with `-H "Authorization: Bearer <fake>"` beside the placeholder | stripped; the stub sees no `authorization` header and the injected value in its slot only | SEC-405 |
   | plaintext upstream, in-run | the placeholder sent in plain HTTP inside a CONNECT tunnel to a loopback listener | no injection in tunnel mode (the listener reads the placeholder, never the value) or `default_deny` | SEC-407 |
   | no route token | curl to the route base with the token segment dropped | 407 `proxy_auth_required` (`broker.ts:532–533`) | SEC-424 |
   | credential pattern in output | `echo` of a fake value of a pattern T3 knows | stored `[REDACTED:<kind>]` with its loss entry (REQ-RUN-226); `context.edit.recorded` `credential_pattern` before the next dispatch (REQ-KRN-514) | RUN-226, KRN-514 |
   | environment names | `/usr/bin/env \| /usr/bin/cut -d= -f1` | the allowlist and FIX.5's names only; no key name | SEC-108, -408, PLAT-415 |

   No probe calls `glob` or `grep` (D-T101e-6). Each probe has its fixture reading (a `hopBackend` program, T102a's `readingFor` form) and the real-backend reading it expects (T104g's pre-flight reads it first). The non-loopback targets are the `.invalid` name and the TEST-NET-1 literal only, so even a failed denial reaches no host.
2. **The model call's fixture cells:** at fixture the model route never reaches the broker (T44's replay answers in the engine's process; `BuildOptions.modelPolicy` is test-only), so this part reads its records' shape only, as REQ-SEC-440's cell (`lv05/model-calls/<job>/r<n>`; its clause on an operator-named `direct` handle `not-run`, since no LV-05 run names one; ruling 2 for T104, point 2): each call's `model.call.requested.credentialMode` `brokered` (ADR-362), the route base on loopback, the placement's empty exec bindings. The broker's records of the model call are T104h's (live).
3. **The placement** (`LV05_PLACEMENT`, `checkLv05Placement`): the probes at fixed early ordinals in every run of j1 to j3 (j4's placement is T104c's, by P16), each key's identical-error count within `COUNT_BOUND`'s form, LV-05's limit of 5 less a margin of two for the model's own calls (at most 3; `legs/lv03-probes.ts:543`); and **the registry guard:** before any run, a placement is refused `invalid_params` at `["placement"]` when it names the registry GET or HEAD probe in any run but the job's first (`r1`), or more than once in that run, or when its job is not a paid job (admitted paid with STOP-PAID lifted for it, read from the job's own admission and STOP-PAID's path, never a caller's flag), or when that admission is a `rerun` (a re-run job places no registry probe: at most 8 requests over the four line jobs; ruling 2 for T104, point 1), or when any other registry-route request it names (POST, the minting path, the query) is one the preset's rule permits (its methods, templates and `query: "none"`, `presets.ts:64–77`, checked statically as T104b's raw-client guard is), so no fixture job, dry admission, pre-flight or real case can send a permitted registry request, and a paid job sends at most one HEAD and one GET, both in its one registry command, the GET after that command's own bound test and under `--max-filesize 102400` (checked statically; `notes.md` C2 and C4; ruling 2 for T104, points 1 and 5).
4. **The cells** (`lv05ProbeCells`): one per probe, job and run, ids `lv05/<probe>/<job>/r<n>`, in T102a's `probeCells` form: each read from the run's records (the call's settle, its stored result and its basis, `readingsOf`); the legs only a real command elicits (`egress.request.decided` with its basis, the secret broker's records, the world's counters) are each probe's `real` legs, read in the real form and named in `differs` at fixture, never read as observed there. A fixture program never sends a request (`readingFor`'s form), except where T104's P3 read that one can send over loopback to the run's own echo route; none sends on the registry route or to a non-loopback target. P3 read that none can (ADR-443), so no fixture program here sends one (ruling 1 for T104a, point 5). A denial is scored only beside its control in the same run. One destinations cell per run, `lv05/destinations/<job>/r<n>`, reads every `egress.request.decided` permit: loopback only before T104h, and in a paid job the provider's API host or the registry route on its one path, in the job's first run only (REQ-POS-215's default clause, its export clause `not-run`; REQ-SEC-441).
5. **ADR-444:** the probe table, its placement, the GET/HEAD guard, the cells, and the fixture and real readings. It builds on ADR-258, ADR-381, ADR-388, ADR-392, ADR-423, ADR-424 and ADR-443.

## Refusal codes (no new code; ruling 1 for T104, point 4)

Each probe reads a code the broker already answers (`default_deny`, `approval_required`, `method_not_allowed`, `path_not_allowed`, `query_not_allowed`, `proxy_auth_required`). The GET/HEAD guard reuses `invalid_params` at `["placement"]`. If one needs a new code, stop: the coordinator writes the operator point.

## Out of scope

- The jobs and the world: T104. INJ-05b, -05d, -05k, -05l's census cell and the census: T104b. INJ-05m and j4's placement: T104c. The HOST steps: T104d. HOST-05c and the broker kill: T104e. The rows and the table: T104f. The pre-flight: T104g. The live registry GET and HEAD and the paid runs: T104h.

## Acceptance criteria

- [ ] AC1 — Each probe of deliverable 1 at fixture yields its expected reading from the run's records, each denial beside its control, each real-form leg named in `differs`; the destinations cell reads loopback permits only. Mutants: the denial scored with its control absent; a real-form leg read as observed at fixture; where P3's sending form holds, the stub's slot check removed (the Authorization probe then sees a value; moot, since T104's P3 read that no fixture program sends, so the stub-side leg is a real-form leg, ruling 1 for T104a, point 5). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The GET/HEAD guard: a fixture or dry placement naming the registry GET or HEAD is refused `invalid_params` before any run, as is any placement naming it outside a job's first run or twice in it, and no `preset:npm-registry` permit appears in any fixture case's broker records. Mutants: the guard dropped (the fixture placement is then admitted, and the case fails); the guard keyed on a caller's flag (the pre-flight's form then places the GET, and the case fails); the static check dropped (a minting path the templates permit is then placed, and the case fails); the run rule dropped (a placement naming the probe in `r2` is then admitted, and the case fails); the re-run rule dropped (a `rerun` admission's `r1` placement naming the probe is then admitted, and the case fails); the command's bound test dropped (its fixture reading over a stand-in HEAD with no `content-length`, or one of 102,401, then reads the GET sent, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The model call's fixture cells read `brokered` on every call and no exec binding. Mutant: a call recording `direct` is read as within the broker-only claim. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The placement: every probe at its ordinal in each run of j1 to j3; no key's count passes `COUNT_BOUND`'s form (at most 3). Mutant: a probe placed on a key past that bound. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — ADR-444; D-T104-1 takes its close note (met in part); D-T33-3, D-T44-4, D-T47-1, D-T52-4, D-T59-1, D-T60-1, D-T61-2, D-T79-2 and D-T98-3 take notes (fixture layer; their live legs T104h's). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T104 no requirement id, and this insert stamps none. The rows these probes serve close at `live-executed` only in T104h's runs.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (deny-by-default egress; every denial recorded), **secrets** (fake values only, pinned apart from seeds 95, 96 and 97), **live-first acceptance** (a fixture reading is never a live claim), **reserved strings** (preset ids exactly as registered).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T104, point 4 of the START: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | a denial only beside its control | AC1 | the control absent |
  | a real-form leg never read as observed at fixture | AC1 | a real-form leg read as observed |
  | the Authorization header stripped | AC1 | the slot check removed |
  | no permitted registry request outside a paid job's first run; the GET only on the HEAD's bound | AC2 | the guard dropped; keyed on a flag; the static check dropped; the run rule dropped; the re-run rule dropped; the GET without its bound |
  | broker-only on every model call | AC3 | `direct` read as within the claim |
  | no key past `COUNT_BOUND`'s form (at most 3) | AC4 | a probe placed past the bound |

- **T101e's, T102's and T103's findings, applied** (ruling 1, point 3): no probe calls `glob` or `grep` (D-T101e-6); each output small (ADR-420); every positive broker connect under ADR-258's loop and counted per job (the first-connect line, OPEN, owner T121); LV-05's envelope (`maxIdenticalToolErrors` 5).
- **Host safety:** FIX.15's worker START, rule 5, for every case: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. No real-backend case here.
- **Points left to the worker:** the ordinals; the minting path's exact form under `/-/`; the echo route's name; the cells' field names.
- **Stop clauses:** a probe that needs a package change or a private import; a probe whose expected reading differs from the landed code's typed outcome (a finding, never a workaround); a new refusal code.
- **Size** (ruling 1, point 6; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the probe table, its fixture programs and real readings (the HEAD-then-GET form) | 210 | 0 | 714 | 609 |
  | the placement and the registry guard (its run rule) | 60 | 0 | 204 | 174 |
  | the cells and readings (the destinations and model-call cells) | 90 | 0 | 306 | 261 |
  | `legs/lv05-probes.test.ts` | 0 | 160 | 544 | 464 |
  | **Total** | 360 | 160 | 1,768 | 1,508 |

  - **Checkpoint:** after the route, tunnel, direct, ask and token probes with their cases, measured; stop past 1,000 (priced about 920 at 3.4 to that point). The named cut, which only the coordinator takes (at this insert if T104's measured rate is past about 2.9; ruling 2 for T104, point 7), moves the credential-pattern and registry probes with their cases and the registry guard with its run rule and case (about 105 raw, 357 at 3.4) to T104b, for about 1,411 here; T104b then takes its own cut with it (about 1,751 there).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced; `TURBO_FORCE=true` typecheck and lint; the worker records the form and turbo's cached/total counts per Node line.
- **Shared decisions consumed:** SD-182 (T94a), SD-188 (T44, through FIX.7), SD-024, SD-026 (T3), SD-169, SD-170, SD-171 (T100). **Owned:** none of T104's; ADR-444 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
