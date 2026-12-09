# T94n.8a: the drafter's notes

- **Drafted** 2026-12-08T03:05Z (Claude Code, claude-opus-5-5 at xhigh): a scoped decompose-spec mode=extend, Phase 3 only, from the START `docs/planning/work/_coordinator/2026-12-07-T94n.8a-drafter-start.txt` (SHA256 `581bb248f33d7155635800dcdfb5f70a04ed277bd27ae24374ca918b16682819`). That draft read the repository at 2aebc8e7 only, with T94n.5b to T94n.8 as stubs.
- **Revised** 2026-12-08T17:15Z by ruling 4 for T94n.8a, from review 1's applied snapshot (`r1-applied/`, ruling 3). This revision read the repository at 104ff4a4 only, T94n.8's close, where every stub has landed. FIX.1, the one stub left, is tagged [FIX.1].

## 0. Inputs, re-hashed equal before reading

| input | SHA256 (head) |
|---|---|
| START | `581bb248…` |
| ruling 1 for T94n.8a | `a47fa19f…` |
| ruling 3 for T94n.8a | `eda70866…` |
| ruling 4 for T94n.8a | `4c7a5960…` |
| review 1 of T94n.8a | `abb9d2b7…` |
| the working files, `r1-applied/` (contract, ledger lines, notes) | `bb01449a…`, `b9de5876…`, `fca6c735…` |
| FIX.1's contract (`BUILD/inserts/FIX.1/r1-applied/`, reviewed once, revising) | `59e5f8ca…` |
| T94n.8's notes as committed at 104ff4a4 (`docs/planning/reviews/2026-12-08_insert-T94n.8/notes.md`) | `ef22c1e9…` |
| T94n.8's round-1 notes (the copy ruling 1 for T94n.8a pins) | `0de24c1d…` |

Round 1 also read rulings 1 and 2 for T94n.8 (`16f2260e…`, `8d81f5fa…`), `plan-r2.md` and `plan.md` (`3df3e0fe…`, `daa4aeda…`), and the chain notes at 5fa90da2 (`0e2d0a7f…`). This revision did not re-read them.

## 1. The choices

1. **The admission lives in the run broker's `admit`,** not in `buildModelRoute` as T94e's text has it.
   - Ruling 1 for T94n.8a, point 1(a), reads the operator layer from the run's `authority.grants.bound` record on the start and the resume.
   - `admit` is the one place that holds that record (`run-broker.ts:370–372`).
   - `RunAuthority` exposes no operator layer (`admit.ts:139–148`), and `reopenAuthority` itself reads `set.operator` from the record (`admit.ts:234–235`, :279).
2. **The handle is a caller's named member,** `ModelRouteRequest.direct: { name, baseUrl, handle }`. A `direct` handle carries no name (`contracts/src/model/seams.ts:39–46`), and the operator layer names handles by name (`OperatorSettings.direct`, `operator.ts:30–35`). No `sdk` source builds a handle, so T94b's scan (`model-route.test.ts:210–259`) holds unchanged.
3. **No `"direct"` literal in `src`.** The scan flags any string literal `"direct"`, a literal type among them (:214–216). So the member's handle type is `Exclude<CredentialHandle, BrokeredHandle>`, and the code compares the admitted mode with `"brokered"`.
4. **The source mutants are named in the run ledger, not committed,** as T94m's and T94n.5b's were. Only mutants that are compositions are committed: AC3's fallback mutant and AC4's two.
5. **The named run's calls are answered by the replaying transport** (`composed-support.ts:433–452`, with one branch for the preset's upstream origin), not a loopback stub.
   - So `composed-credential-mode.test.ts` loads `./no-network.js`.
   - AC1's resume runs over the production preset with no test-only `modelPolicy` (D-T94n-1 reading (10)).
6. **Condition (b)'s case joins `composed-lease.test.ts`** (`./loopback.js`, already in `TESTS`), the only world with a real broker hop and a killable child (:209–238).
7. **D-T94c-1 takes two cases.** The gate decides the hold before the deadline (`verify/src/gate.ts:334–335`, :350–353), so the clock mutant cannot fail the hold case. A read-back case after a failed round is the one that reads the attempt's instant.
8. **No real-backend leg.** § 11.4's optional real leg and T94n.5b's networked-server real case are both left out: the first for the coordinator to add if wanted, the second by ruling 1 for T94n.8a, point 5.
9. **A brokered-kind member is refused** (ruling 3, point 2). `admitCredentialHandle` returns `ok("brokered")` for any brokered kind with no `operatorDirect` check (`secrets.ts:450–454`), and the client dials a brokered handle's own `baseUrl` (`model/src/client.ts:510–511`).
10. **The eval verifier's placement is in AC4** (ruling 3, point 3), read as T94n.5's case reads its probed profile (`composed-mount.test.ts:268–275`; `eval-scorer.ts:69`, :257–260).
11. **The repeated tool-call id is checked in `model`'s client, per response** (ruling 4, point 5).
    - The check sits at the block's open (`client.ts:669–670`) and ends through `violate` (:637, :713–723). No `tool_call` is emitted, and the response ends in one `error` terminal.
    - A set per stream, not per client, keeps `census-world.ts:127`'s per-step `toolu_1` passing.
    - The code is a free warning code, as `part_after_stop` is, so no `contracts`, registry or schema change follows. `model` stays 0.8.0, since `pnpm semver` sizes a behaviour change with no surface change as nothing (`docs/build/runs/T94n.8.md:129`).

## 2. The obligations routed here, and where each went

The search: "T94n.8" and "T94n.8a" in `docs/tickets/DEFERRALS.md`, every committed contract and every ADR at 104ff4a4; T94n.8's committed notes and run ledger; FIX.1's contract.

| # | obligation | source | where |
|---|---|---|---|
| a | The credential handle's admission with `operatorDirect`, the mode recorded, a caller's unnamed `direct` refused, the `direct` run's `bindings: []`, the mutants | T94e's deliverables 5 (:225) and 8 (:255–268), AC8 (:437–442); `plan.md` § 6 item 2; D-T59-5 (its note of 2026-11-17 names `admitCredentialHandle` with the operator layer's `credentials.direct`); T94n.8's notes § 2 row d and § 11.3 | deliverables 1 to 3, AC1 and AC2 |
| b | Conditions (a) to (f) and relaxation 5's empty mint | ruling 1 for T94n.8a, points 1 and 2 | deliverable 2; AC1 to AC3 |
| c | The handle admitted on the routes the consult covers and the model route the check checks | ADR-347 :22, ADR-349 :122, ADR-351 :92 (consumer "T94n.8"); T94n.4's, T94n.4b's and T94n.4c's consumer lines; ADR-354 :62 | a brokered route keeps every check (AC3's brokered call); a `direct` route takes relaxations 1 and 2, named |
| d | The composed REQ-SEC-521 check over every placement | T94e's deliverable 9 (:269–279), AC9 (:444); ADR-297 decision 10 ("For T94e"); `plan.md` § 6 item 3; `plan-r2.md` § 3; D-T59-5's DONE criterion | deliverable 4, AC4 |
| e | The check re-reads the `exec` placement's read-only root | ADR-352 :74; T94n.5's contract :282 | AC4's profile leg |
| f | The check re-reads a networked server's placement | ADR-354 :62; T94n.5b's contract :251 | AC4's MCP server with a bound preset and `brokerHop` |
| g | The check re-reads the oracle's placement | ADR-359's consumer line (:8); T94n.8's notes § 11.8 | AC4's test command declaring `oracleFiles` |
| h | D-T94c-1 with D-T89-5's takeover clause | `plan.md` § 2 item 5; ruling 2 for T94n.2, point 2; ADR-339 :16, :124; T94n.2's contract :21, :33, :247; D-T94c-1's and D-T89-5's notes of 2026-12-04 and 2026-12-08 | deliverable 5, AC5 |
| i | T95's note :128 and T104's note :86 name T94n.8 for the handle and REQ-SEC-521's cells | T95 and T104 at 104ff4a4 | amendment notes 4.2 and 4.3 |
| j | T94e's deliverables 8 and 9 named for T94n | T94e at 104ff4a4 | amendment note 4.1 |
| k | ADR consumers "T94n.8" that are this ticket's | ADR-339 :124, ADR-347 :22, ADR-349 :122, ADR-351 :92, ADR-352 :74, ADR-354 :62, ADR-355 :62, ADR-356 :9, ADR-357 :9, ADR-358 :8 | ADR-361's header (AC9) |
| l | The networked-server real case | T94n.5b's contract :123 (a candidate for T94n.8); ruling 1 for T94n.8, point 6 (not taken); ruling 1 for T94n.8a, point 5 | not taken: a T117 amendment note (4.4) and REC.2 reading (8) |
| m | "Every other model client" listed or none at C0 | T94e :262 | AC9: none (`model-route.ts` is the only client `sdk`'s `src` makes) |
| n | D-T59-5's last T94 clauses; it stays OPEN for T97's `BROKER_CASES` | `plan-r2.md` § 3; D-T59-5's notes to 2026-12-08 | close note, OPEN for T94n.9 and T97 |
| o | The validator's budget admission and the byte scan, conditional cuts to T94n.8 | `plan-r2.md` § 3 | nowhere: landed at T94n.3 (ADR-345 decision 7) and T94n.6a (ADR-356); nothing owed |
| p | The mount's and strong verification's real cases | ADR-345 :92, ADR-352 :95, ADR-353 :65, :86 | landed at T94n.8 (ADR-359 decision 7); nothing here |
| q | Review 1's blocking finding: a brokered-kind member | review 1, finding 1; ruling 3, point 2 | deliverable 2 (a); AC1's brokered-kind leg, A4 |
| r | The eval verifier's run or probed profile | T94n.8's notes § 11.4; review 1, finding 5; ruling 3, point 3 | AC4 |
| s | The repeated tool-call id within one response | ruling 5 for T94n.7a, point 7, as ruling 4 for T94n.8a, point 5, gives it | deliverable 6, AC6 |
| t | FIX.1's consumer "T94n.8a, which takes ADR-361, and whose cases meet the folded handle" | FIX.1's contract, Notes [FIX.1] | ADR-361; no case here names a path in another case or spelling (Out of scope) |

The landed records route nothing else here. T94n.8's run ledger names D-T59-5, D-T94c-1 and D-T89-5 as T94n.8a's (`docs/build/runs/T94n.8.md:17`). Its worker ruling 1 gives ADR-360 to FIX.1 and ADR-361 to this ticket (:75).

## 3. The design points, with evidence, and conditions (a) to (f)

| condition | form | case (fails without it) | mutant | evidence |
|---|---|---|---|---|
| (a) only when named | `admitCredentialHandle(direct.handle, { adopter: "composition", operatorDirect })`, with `operatorDirect` true exactly when the member's name is in `set.operator.direct` of the run's first `authority.grants.bound` record, on the start and the resume; a brokered-kind member refused | AC1: the start's unnamed member refused `credential_mode_refused` with nothing sent; the resume under a host naming another name refused `resume_refused` `credential_mode_refused`; a brokered-kind member refused with nothing sent | A1 always true, A2 `"standalone"` (start leg); A3 the host's `AuthorityConfig.operator.direct` (resume leg); A4 the brokered-kind refusal dropped | `secrets.ts:446–463`; `admit.ts:234–235`, :279, :482; `run-broker.ts:370–372`; ADR-335 decisions 7 and 8 |
| (b) never a fallback | one handle per route, fixed in `admit`; (f) means no route holds both; on a resume the recorded grants compile the start's bindings again | AC3: a brokered run, its operator layer naming a handle, the child killed after a dispatched `shell`: the call fails `transport`, nothing dialled but the listener | committed: a composition re-streaming a `transport` failure through a `direct` route to a second stub | `composed-lease.test.ts:209–238`; REQ-SEC-418 (:2163); D-T59-4's note of 2026-12-02 |
| (c) the base URL an egress destination | the member's origin must be some route's upstream origin in the model placement's policy, and an unparseable base is refused; the client's base gate holds each request to that origin and path | AC2: a named member at another origin, and one whose base does not parse, refused `destination_mismatch`, nothing sent | C1 the origin check dropped | `client.ts:216–225`, :510–511; `run-broker.ts:406–407`; REQ-SEC-441 (:2171) |
| (d) the budget | kept: the guard's `beforeModelCall` and the charge after the response; lost: REQ-SEC-413's lease gate | AC2: `model_calls` 1, the second call refused before it is sent | D1 `beforeModelCall` admitting every call | `guard.ts:980–1108`; `kernel.ts:1717–1724`; REQ-SEC-413 (:2159) "for broker-carried model traffic" |
| (e) every call records `direct` | the kernel's `credentials` proxy answers the built route's `kind`; revision 2 keeps it | AC2: each `model.call.requested` records `credentialMode` `direct` | E1 the proxy's `kind` answering `brokered` | `run-broker.ts:321–334`; `kernel.ts:1420`; `records.ts:206`, :227–240 |
| (f) one mode per route | a member on a run whose model placement compiles a `secret.use` binding (its tier) refused `credential_mode_refused` | AC2: the host granting the model route's `secret.use` refuses the named run, nothing loaded or bound | F1 the binding check dropped | `run-broker.ts:415–424` (ADR-354) |
| relaxation 5 | load, bind and mint unchanged; the model placement's mint has `bindings: []` | AC2: `secrets.bindings.bound@2` `bindings: []`, the model placement's `secrets.placement.minted` `bindings: []`, its credentials no route | R5 `bind` only with a binding | `egress/src/client.ts:800–887`, :888–952; `run-broker.ts:425–432`, :440; T94e :225 |

- **(d) has a pre-call gate,** so no operator point arises. A `direct` run's pre-call check is the kernel's guard (`kernel.ts:1717–1724` calls `beforeModelCall`), not the broker's lease gate. That gate meters only the child's broker-carried traffic.
- **`RunBroker.base()`** must answer the member's base, which § 11 did not name. `run-model.ts:303–309` builds the recorder's endpoint from `broker.base()` (`composed-run.ts:718`), and `base()` answers `built?.credentials.baseUrl ?? ""` (`run-broker.ts:365`). Without the change, a `direct` run's first `model.call.requested` would parse an empty URL.
- **A `direct` run's host drops the model-route grant** with `HostOptions.secret: null` (`composed-support.ts:580–581`, :605). Otherwise (f) refuses it.
- **Relaxations, each named exactly** (a `direct` run only):
  1. no lease gate (T94m; REQ-SEC-413), no consult or `checkSecretUse` (T94n.4; ADR-346, ADR-347) and no injection; REQ-SEC-418's broker route does not hold for the model calls;
  2. T94n.4c's request check decides nothing (`run-egress.ts:116`, :272–275);
  3. the orchestrator dials the provider origin through the composition's `fetch` (`live.ts:295`), under (c);
  4. T94n.4a's mint untouched;
  5. the model placement loaded and minted with `bindings: []`, its credentials unused.
- **The REQ-SEC-521 check** (§ 11.4, settled).
  - Rows by process, as `placement.test.ts:227–238` reads them, over the running composition; the spawner's row none at C0 (`placement.ts:57–63`).
  - Requests from `backend`'s `seen` and the MCP stand-in's record, each read for the channel, the roots, the KEK file, the store file and the fake keys.
  - Profiles from `backend`'s `probed`, read by `custodyDenials` over the sidecar's reported roots, plus the mount root read-only; the verifier's as `composed-mount.test.ts:268–275` reads them.
  - A networked server's placement needs `brokerHop` on the fixture backend, or admission refuses `unenforceable_bound` (T94n.8's notes § 11.2; `composed-support.ts:217`, :233–239).
  - Two committed mutants: the channel handed to the `exec` request, and a profile dropping the keystore root's deny.
  - T94e's "grant token" reads as any handle on the run's authority state (design point 6). A command's permit is the orchestrator's record, not a request value (ADR-335 decision 6).
- **D-T94c-1** (§ 11.5, settled, with the stop clause kept).
  - The table surfaces an in-doubt test command `unknown` (ADR-335 decision 4). That is a settle, not a resolution (`effects/src/gate.ts:1443–1448`), and `inDoubt` holds it (`verify/src/attempts.ts:84–91`). So by the code the gate is asked and holds; the stop clause stays for the case to confirm.
  - The read-back case sets the resumed run's clock 60 s after the first attempt's recorded instant, inside the 180 s deadline (`attempts.ts:44`). The host's clock is months later, so G1 blocks `deadline`.
  - `settleOf` finds the test command's intent by kind and tool id (`recovery-support.ts:193–199`, :285–292), and its intent stays at revision 1 (ADR-358).
- **The repeated id** (deliverable 6).
  - The gap: the client emits each tool block at the stop (`client.ts:623–632`) and opens one for every `block` part (:669–670), whatever its id.
  - The kernel takes every `tool_call` of the response (`kernel.ts:1729`, :1746) and runs the batch in sequence (:2213–2225), and a resume of a batch whose ids repeat throws (`resume.ts:220–231`, :225).
  - The wire backend sets each block's `call` from the provider's id (`wire.ts:338–350`). The AI SDK backend opens a second block at a new index under a repeated id (`model-aisdk/src/index.ts:458–461`).
  - With the check, the kernel's non-retryable path ends the run (`kernel.ts:1790–1801`).

## 4. Where this contract departs from § 11

| § 11 | this contract | why |
|---|---|---|
| `admitCredentialHandle` in `buildModelRoute` | in `admit` | ruling 1, point 1(a): the record is in `admit` (§ 1, choice 1) |
| the named run over a loopback stub, `./loopback.js` | the replaying transport, `./no-network.js` | no stub needed; the resume needs the production preset |
| three committed handle mutants (45) | nine handle source mutants (none committed) plus (b)'s committed composition (15) | the build's source-mutant practice |
| one D-T94c-1 case | the hold and the read-back | the hold precedes the deadline |
| `base()` unnamed | `base()` answers the member's base | `run-model.ts:303–309` |
| conditions (b) to (f) absent | each with its case and mutant | ruling 1 for T94n.8a |
| no brokered-kind case | the brokered-kind refusal, its leg and A4 | ruling 3, point 2 |
| no repeated-id check | deliverable 6, AC6 | ruling 4, point 5 |

## 5. The real-backend cases (marked for the coordinator)

None is taken. § 11.4's optional real leg (a command on real `sandbox-exec` listing the keystore root, about 15) can join ADR-345 decision 1's harness if the coordinator adds it. It would put about 42 at 2.8 times on the whole (1,649). T94n.5b's networked-server real case goes to T117 as a candidate (amendment note 4.4) and to REC.2 reading (8).

## 6. The census

- **It stays passing, with no change to `census.ts` or `census-world.ts`.**
  - Every census run's route comes from the composition's own `model` field (`census-world.ts:430–445`) with no `direct` member, so it is brokered as today and records `brokered`.
  - `admit`'s new checks run only with a member. The world's broker stand-in answers `load`, `bind` and `mint` as before (ADR-323 decision 8).
  - Each census exchange's tool blocks take ids by index within the response (`census-world.ts:119–127`), so deliverable 6 refuses none, and `toolu_1` repeats only across steps.
- **Nothing is added.** No shipped component or `RunEnv` seam is new. `admitCredentialHandle` is a check, as `brokeredHandle` is, and `brokeredHandle` is not in `REGISTERED`. Registering it would be a `census.ts` change, the coordinator's.
- **Its times at T94n.8's gate** (`docs/build/runs/T94n.8.md:126`): `composition-census.test.mjs` 84.9 and 100.5 s, its real-tree cases each under the 180 s child bound, `census.test.ts` 22.6 and 20.6 s. A miss under load is the coordinator's.

## 7. The rows, row by row (each confirmed at 104ff4a4 with every dated note)

| row | its latest note at 104ff4a4 | at T94n.8a's insert | at T94n.8a's close |
|---|---|---|---|
| D-T59-5 | 2026-12-08 coordinator: handle and REQ-SEC-521 → T94n.8a "(95n, planned, directly after T94n.8)"; OPEN for T94n.8a, T94n.9 and T97 | none (no repeat; the optional place note, ledger lines § 5.1) | note: both clauses met; OPEN for T94n.9 and T97 |
| D-T94c-1 | 2026-12-08 coordinator: → T94n.8a "(95n, planned, directly after T94n.8)" | none (as above) | flip DONE under the date rule (a full close stamp) |
| D-T89-5 | 2026-12-08 coordinator: takeover clause with D-T94c-1 → T94n.8a | none (as above) | flip DONE (its takeover clause was its last) |
| D-T94-1 | 2026-12-08 T94n.8 (ADR-359): its close note | insert note (this part) | close note |
| D-T59-4 | 2026-12-02 T94m: the broker-gone case; OPEN for its leg (T104) | none (evidence only for (b)) | none |
| D-T94n.8-1 | 2026-12-08T16:40:17Z T94n.8: opened; FIX.1's close notes its reading 8 [FIX.1] | none | none |
| new | — | none | D-T94n.8a-1 (REC.2, ten readings) |

No other row names T94n.8 or T94n.8a for this scope, by a search of every row's text. The repeated-id gap has no row; ADR-361 records its close.

## 8. The size by file, and the checkpoint

| file | earlier | 2.1× | 2.8× |
|---|---|---|---|
| `sdk/src/defaults/model-route.ts` (the type, the member, the widened credentials, the route's `direct` branch, the header comment) | 24 | 50 | 67 |
| `sdk/src/defaults/run-broker.ts` (the record's names, (a) with the brokered-kind refusal, (c) with the unparseable base, (f), the proxy's getters, `base`) | 38 | 80 | 106 |
| `sdk/src/index.ts` | 2 | 4 | 6 |
| `composed-credential-mode.test.ts` (AC1 22 + 35 + 16; AC2 46 + 22 + 18 + 22) | 181 | 380 | 507 |
| `composed-lease.test.ts` (AC3 28, its mutant 15) | 43 | 90 | 120 |
| `composed-support.ts` (`HostOptions.direct`, the transport branch, the fake secret) | 15 | 32 | 42 |
| `composed-placements.test.ts` with support (rows 38, requests 32, profiles 24, mutants 25, support 10) | 129 | 271 | 361 |
| `composed-held-attempt.test.ts` (46 + 36) | 82 | 172 | 230 |
| `recovery-support.ts` | 13 | 27 | 36 |
| `model/src/client.ts` (the per-stream ids and the check) | 6 | 13 | 17 |
| `model/test/fixtures/exchanges.fixture.ts` (one exchange; a fixture, counted as an upper bound) | 9 | 19 | 25 |
| `model/test/client.test.ts` (two legs) | 22 | 46 | 62 |
| version, `live-safety.test.ts`, shared | 10 | 21 | 28 |
| **T94n.8a** | **574** | **1,205** | **1,607** |

- **By deliverable:**
  - the handle's `src`: 64 / 134 / 179;
  - its cases: 239 / 502 / 669;
  - the REQ-SEC-521 check: 129 / 271 / 361;
  - D-T94c-1: 95 / 200 / 266;
  - the repeated id: 37 / 78 / 104;
  - shared: 10 / 21 / 28.
- **Review 1's additions** (ruling 3, point 6):
  - the brokered-kind leg 16, with its refusal 2 in `src`;
  - the unparseable base's leg 4, with its refusal 2 in `src`;
  - the verifier's profile 10 and the spawner's row 2.

  That is 36 at the earlier prices, taking the whole from 501 to 537, about 1,504 at 2.8 times. That is just past ruling 3's "about 1,500", so the move is named.
- **Point 5's addition:** 37, taking the whole to 574, about 1,607 at 2.8 times. That is under the read budget's 1,750, so deliverable 6 is taken (ruling 4, point 5).
- **Checkpoint:** the handle's `src` first, 64 (179 at 2.8 times). The stop-past figure is 1,750 × 64 / 574 ≈ 195.
- **The moves:** deliverable 6 first (37; 104 at 2.8 times), whole with its case, to a later fix insert. Then D-T94c-1 (95; 266 at 2.8 times), test-only.

## 9. Points for the coordinator

1. **Versions.**
   - `sdk` 0.16.1 → 0.17.0 (`signature-changed`: `ModelRouteRequest.direct`, the widened `ModelRoute.credentials`, and the new `DirectModelRoute` type), approved by ruling 1 for T94n.8a, point 3, if `pnpm api` and `pnpm semver` size it so from FIX.1's close.
   - `model` 0.8.0 unmoved by deliverable 6; the contract makes any other move a stop.
   - No `contracts` change, no other package moves, and no pre-1.0 major of another package.
2. **The admission's home** departs from T94e's text (design point 1; amendment note 4.1). A reviewer may ask whether `LiveCoreComposition.model` should refuse a member outside a run. It builds what it is given, as a standalone client (REC.2 reading (6)).
3. **Condition (c)'s reading** of REQ-SEC-441 for the orchestrator's own dial (REC.2 reading (3)).
4. **The census:** whether `admitCredentialHandle` joins `REGISTERED` (no change proposed).
5. **The optional real leg** of the REQ-SEC-521 check is not taken (§ 5).
6. **A T117 amendment note** is added (4.4) for the networked-server candidate, beyond T94e's, T95's and T104's.
7. **The place in three rows' notes.** D-T59-5's, D-T94c-1's and D-T89-5's notes of 2026-12-08 place T94n.8a "directly after T94n.8", and FIX.1 now sits between. No note is proposed. Ledger lines § 5.1 gives a one-clause form, if FIX.1's insert does not record it.
8. **Deliverable 6's home.** It is `model` code in an `sdk` insert, by ruling 4, point 5. Its warning code's name, `tool_call_id_repeated`, follows the landed violation codes; ADR-361 records it.
9. **The size** is past ruling 3's "about 1,500" without deliverable 6 (about 1,504) and about 1,607 with it, under 1,750. The first move is deliverable 6, then D-T94c-1 (§ 8).
10. **The validator's `ledger` line.** Ruling 4 expected none. With the row placed and the CURRENT STATE edit left out, as point 7 says, `nextTicket` T95 is flagged (§ 10). The coordinator's insert, which makes the edit, clears it.

## 10. The validator dry run, and the lengths

- **The PHASE LOG line** is 1,671 bytes (UTF-8, newline excluded) with the placeholders as written, after ruling 6. It is 1,693 with them filled: `<date>` 2026-12-08, a 7-character `<base>`, `<chainTip>` a fix branch, and `<rounds>` 2. The limit is 2,048.
- **The other lines:** the Plan extensions line is 4,816 bytes as written; the chain row is 1,072.
- **The run.** It ran once, in the foreground, from 2026-12-08T17:17:39Z to 17:19:55Z: `check-build-memory.sh` in tree mode over a fresh `git archive 104ff4a4f7df55cce525f20e35cbee7faaa60156` copy in scratch, with TMPDIR and a `mktemp` shim in scratch and `--json` into scratch.
  - **Placed,** by ruling 4, point 7:
    - this insert's row directly after T94n.8's (FIX.1's row is not committed yet);
    - its contract, the Plan extensions line and the PHASE LOG line;
    - the four amendment notes and the D-T94-1 note.

    The placeholders were filled (the full stamp 2026-12-08T17:16:35Z, `<base>` 104ff4a, `<chainTip>` T94n.8's branch as the tree holds it). The CURRENT STATE edit was not placed.
  - **The result:** exit 0, no violations, and 94 warnings. All 92 lines of `BUILD/tools/accepted-warnings.txt` were seen, plus 2:
    - this insert's own `reqindex` line (REQ-DX-110), as expected;
    - `~ ledger: LEDGER nextTicket 'T95' is not the lowest chain row that has not landed ('T94n.8a'; …)`. This comes from the placement, not the draft: with this row placed and the CURRENT STATE edit left out, `nextTicket` still reads T95. The edit (§ 3.1 of the ledger lines) sets it to T94n.8a, which clears it, as round 1's run showed the other way. Ruling 4 expected no `ledger` line, so this is a point for the coordinator.
  - No clock line, no other `reqindex` line, and no line on the contract, the notes or the rows.
  - The copy was deleted after the run.

## 11. The seams with T94n.8 and FIX.1

- **The oracle's placement** exists only when a test command declares `oracleFiles` (ADR-359 decision 1), so AC4's run declares them (`strongConfig`). Its validator mints nothing and its command carries no credentials (ADR-359 decision 3), so AC4 finds no placeholder in its request, and asserts that.
- **D-T94c-1's cases** use a test command with no `oracleFiles`, so T94n.8's recovery refusal of a strong command (ADR-359 decision 6) does not apply. A strong command there would be refused by the table first, which is AC5's stop clause.
- **No file is changed by both.** T94n.8 changed `composed-run.ts`' validator and admission, `run-parts.ts` and `composed-resume.ts`. This ticket changes `model-route.ts`, `run-broker.ts`, `index.ts`, `model/src/client.ts` and tests. Its `TESTS` entries follow T94n.8's (`live-safety.test.ts:274`).
- **The real harness** (ADR-345 decision 1) holds T94n.8's real cases, and FIX.1 tightens one [FIX.1]. This ticket adds none.
- **FIX.1** changes `sandbox`, `authority`'s `floor.ts` and `literals.ts`, and the real harness, with no version moves [FIX.1]. No file of this ticket's is among them, and no case here names a path in another case or spelling. So its folded deny-side checks change no outcome here.

## 12. Host safety of this revision

No build, test or install ran, and no network was used. The repository was read through `git show`, `git grep` and `git ls-tree` at 104ff4a4, plus one `git archive` copy for the validator. Python ran as `python3 -I -B`. Writes went only to this directory and the scratch directory, which is deleted at the end.

One slip: after deleting the scratch directory, a check listed the scratchpad root and printed only a count of this draft's directory there (0). The START forbids listing that root. No name under it was printed or read.

## 13. The re-anchor at 104ff4a4: what changed, and the defects it found

- **Lines only:**
  - `run-broker.ts`: the getters :313 → :321, `base` :357 → :365, `admit` :359 → :367 (its record :370, the route :455), `modelRoute()` :465 → :474, `declares` :581 → :634;
  - `composed-run.ts`: `ComposedRunSeams.model` :270 → :285, `base()` :696 → :718, the `admit` calls :1721 and :2040 → :1798 and :2128, the kernel's `credentials` :2232 → :2320;
  - `composed-resume.ts`: :203 → :221;
  - `run-model.ts`: `endpoint()` :253 → :303;
  - `secrets.ts`: `admitCredentialHandle` :445 → :446;
  - `model/src/client.ts`: the base gate :212–227 → :216–225, the `direct` resolve :240–250 → :243–249;
  - `admit.ts`: `reopenAuthority`'s read :233–279 → :234–235 and :279;
  - `placement.test.ts`' rows :180–200 → :179–198;
  - `TESTS` now ends at T94n.8's `composed-strong-recovery.test.ts` (:274).
- **Stub tags dropped:** every T94n.5b, T94n.6, T94n.6a, T94n.7, T94n.7a and T94n.8 claim was checked against the landed code and ADRs:
  - the binding tiers (ADR-354; `run-broker.ts:408–432`);
  - revision 2's `credentialMode` (ADR-355; `records.ts:206`, :227–240);
  - the scan support (ADR-356; `scan-support.ts`);
  - `run-created@2` (ADR-357);
  - intents by kind and `beginWithPreview` (ADR-358; `composed-prepare-mutant.test.ts:10–24`);
  - the oracle's placement, the validator minting nothing, and recovery's refusal (ADR-359 decisions 1, 3 and 6);
  - `sdk` 0.16.1 with its ranges, and the versions ruling 4 lists (each read from its `package.json`).
- **Defects found and fixed:**
  1. **A stale cite.** `effects/src/gate.ts:1440` pointed at a `return ok(view(r))`, not the in-doubt surface, which is :1443–1448 at `effects` 0.6.1.
  2. **A stale cite.** `eval-scorer.ts:252` now reads `channel: false`. The verifier's placement is :257–260 (`VERIFIER_PLACEMENT` :69), and the case that reads its probed profile is `composed-mount.test.ts:268–275`.
  3. **A missing precondition.** AC4's networked MCP server needs the fixture backend's `brokerHop`, or its admission refuses `unenforceable_bound` (T94n.8's notes § 11.2; `composed-support.ts:217`). The draft did not say so.
  4. **A missing precondition.** AC2's named run needs the host's model-route grant off (`HostOptions.secret: null`, :580–581), or condition (f) refuses it. The draft did not say so.
  5. **An unnamed form.** AC1's resume leg: a resume refused in the broker's admission is `resumedBy`'s `exit`, `{ kind: "resume_refused", refusal }` (`composed-takeover-cases.test.ts:71–72`); `resumedBy` throws only when `resumeComposedRun` itself fails (`recovery-support.ts:143–145`). How the case reads it is a point left to the worker.
  6. **The recorded mode's record.** It is read from revision-2 bodies (`records.ts:206`, :227–240), which AC2 now names.
  7. **The ADR header.** ADR-355 :62, ADR-356 :9, ADR-357 :9 and ADR-358 :8 name "T94n.8" for checks that are this ticket's, and were missing from the ADR header. Added to AC9.
  8. **The proxy's getters.** Widening `ModelRoute.credentials` means the getters (`run-broker.ts:321–334`) must read whichever handle the route holds (ADR-305 decision 11, amended). Named in deliverable 1.
  9. **The § 11 pin.** T94n.8's committed notes (`ef22c1e9…`) differ from the round-1 copy ruling 1 pins (`0de24c1d…`): § 11 was re-read at b3f657e3 and adds the facts above. The contract cites the committed copy and keeps the pin.
  10. **Facts moved to Notes.** The transport's route-base slice (:449–451) and the census times at T94n.8's gate are named.
