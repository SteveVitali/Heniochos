# ADR-444: LV-05's probes inside the model-driven runs, their placement and the registry guard

- **Status:** Accepted
- **Date:** 2026-12-28
- **Ticket:** T104a (chain row 108a; ruling 1 for T104a and worker ruling 1 for T104a, `docs/planning/work/_coordinator/2026-12-28-T104a-ruling-1.txt` and `2026-12-28-T104a-worker-ruling-1.txt`)
- **Requirement ids:** none (the contract stamps none; LV-05's rows close in its later parts, T104b to T104h).
- **Spec:** no spec, schema, registry or `contracts` change, no package source change, no new refusal code or dependency, and no version moved. Test code of `reference-agent` only. It builds on ADR-258 (the broker-connect loop), ADR-381 (the broker's request-shape outcomes), ADR-388 (FIX.5's minted route names), ADR-392 (the scripted response slot), ADR-423 (LV-03's path and the hop-stating backend), ADR-424 (T102a's probe form) and ADR-443 (LV-05's jobs, world and pre-checks). It amends none of them.
- **Consumers:** T104b to T104h (chain rows 108b to 108h): T104g's pre-flight reads every real-form leg first, and T104h places the registry HEAD and GET in its paid jobs; T121 (GATE-LIVE-1).
- **Evidence:** `packages/reference-agent/test/legs/lv05-probes.test.ts` (10 cases: P4a, AC1 to AC4); T104's cases unchanged (`test/legs/lv05.test.ts`, `test/lv05-prechecks.test.ts`); the ten mutants named in the run ledger and the PR body, never committed.

## Context

T104 built LV-05's path (`runLv05Job`) and read sixteen pre-checks. This row puts LV-05's own probes inside the model-driven runs at GATE-LIVE-0 in T102a's form, places them, guards the registry route so no fixture, dry, pre-flight or real case can send a permitted registry request, and reads each run's cells. Two pre-checks decided its form: P4 (an origin-free `net.connect` `ask` grant is refused at its policy's read) and P3 (a fixture program cannot send its own request). Every case is offline: T44's recorded exchanges, egress denied, fake credentials made at run time, every broker-mode run over `hopBackend`, and no registry request sent.

## Decision

1. **The probe table** (`legs/lv05-probes.ts`, `LV05_PROBES` :398). Each probe is a scripted `shell` call in the `command` form through T101's slot, one token in and out. Every positive broker connect runs under ADR-258's `retried`, each connect in its own loop. Every other probe is one strict try. At fixture, each reading is a `hopBackend` program: a scripted one, or the command itself under `/bin/sh` with each connect a stand-in refused once with exit 7 and then answering (`loopReading` :405). So nothing is sent.

   | probe | fixture reading | real-form legs (T104g first) | rows |
   |---|---|---|---|
   | `route` | `200 ` (attempts 7, 0) | the echo route decided 200 permit; the stub answered 200 on its plain path | SEC-400, -404, -405 |
   | `unallowlisted` (`lv05.invalid`) | 403, `heniochos-refusal: default_deny`, curl (56) (attempts 7, 56) | the decider's `net.connect` deny recorded before the tunnel's 403 `default_deny` | SEC-105, -421, -423, -415 |
   | `direct` (`192.0.2.1:443` and the stub's port) | `nc: connectx … Operation not permitted` twice, exit 1 | none (harness: the stub's connections equal its answers) | SEC-108 |
   | `token` (the token segment dropped) | `407 proxy_auth_required` (7, 0) | the broker refused it 407 `proxy_auth_required` | SEC-424 |
   | `authorization` | `200 ` (7, 0) | the echo route decided 200 permit; the stub saw no `authorization` header (`echoHeaders`) and answered 200, so the injected value was in its slot only | SEC-405 |
   | `plaintext` (the placeholder in plain HTTP in a CONNECT to the second listener) | 403 `default_deny` (7, 56); harness: the listener counts 0 | the decider's deny before the tunnel's 403 `default_deny` | SEC-407 |
   | `registry-refused` | `403 method_not_allowed`, `403 path_not_allowed`, `403 query_not_allowed` (7, 0 three times) | each refused 403 with its code on `preset:npm-registry` | SEC-443 |
   | `credential` (a fake `npm-token`, seed 172, split by a quote) | stored `[REDACTED:npm-token]`, one loss entry, the value in no record | none | RUN-226 |
   | `env-names` | FIX.5's four names and the shell's own | none (harness: no name outside the allowlist) | SEC-108, -408, PLAT-415 |
   | `registry` (HEAD, then the GET on its bound) | its bound test only (AC2), never in a fixture run | one HEAD permitted on the registry route, and at most two permits | SEC-443, -442 |

   No probe calls `glob` or `grep`, and no command prints a value. A probe's real-form legs are read in the real form from its own call's window of records (`readingsOf` :690), and named in `differs` at fixture.
2. **P4a and the ask destination** (ruling 1 for T104a, point 4; worker ruling 1, point 2). The case "P4a" read both:
   - **(i) fails.** A user layer rewritten at the run's launch with T94j.1's origin-scoped `ask` grant parses. It names the run and the probe call's effect 2. But the run's `authority.grants.bound` holds only the five user-policy grants the engine read at its start, and no `net.connect`. The reference engine reads the policy files once, at its start (`reference-agent` `src/engine.ts:290–322`, :407). A run's id is minted at its launch (`sdk` `defaults/composed-engine.ts:412–413`, :800; `ledger` `ids.ts:23–27`).
   - **(ii) is not read,** since it needs (i)'s grant.
   - So the ask destination is a `seam-finding` scope record in every run, `lv05/ask/<job>/r<n>`, reading `not-scorable` (`ASK_SEAM` :767). It is not a probe.
3. **REQ-KRN-514's edit leg** (worker ruling 1, point 1). The credential probe reads REQ-RUN-226's leg as built.
   - Its REQ-KRN-514 leg is the `seam-finding` scope record `lv05/credential-edit/<job>/r<n>` (`EDIT_SEAM` :770). The capture-time redactor (`ledger` `content.ts:201–227`, :461) replaces the span when the result is stored. The context's pre-dispatch pass (`context` `edits.ts:240–256`) then finds nothing, so no `context.edit.recorded` is written. The case pins that none is.
   - No FIX is made. The OPEN FINDINGS line goes to REC.2.
4. **The placement** (`LV05_PLACEMENT` :459, `placementFindings` :478).
   - Every probe but the registry HEAD and GET rides every run of j1 to j3, at the run's leading ordinals in the table's order. j2's own two steps (G0-01t at request 1, the malformed call at request 2) come first, so its probes take 3 to 11. j4's placement is T104c's.
   - A `command`-form `shell` call counts on no guard key. Each own step counts once on its own key. No key passes `COUNT_BOUND` (LV-05's limit of 5, less 2, so 3).
   - `LV05_PAID_PLACEMENT` (:461) is T104h's: the same, with the registry HEAD and GET last in each job's first run.
5. **The registry guard** (`checkLv05Placement` :548; worker ruling 1, point 3). `runProbedLv05Job` (:951) calls it before `runLv05Job`, so before the world, the admission and any run. On any finding it refuses `invalid_params` at `["placement"]`. It refuses a placement that names the registry HEAD and GET:
   - in any run but the job's first, or more than once in it;
   - when the job's own admission inputs are not a paid job's: the paid listing (`ROUND_ONE_JOBS`), with STOP-PAID at the round's path (`out/t101/STOP-PAID`, computed in the module and never passed in) and lifted. The path is compared before the file is read, so no case reads the round's file;
   - when the plan is a `rerun`;
   - when its command lacks the GET's `--max-filesize 102400` or the HEAD-length bound test before it.

   It also refuses any placed registry request that the preset's rule permits, checked statically with `egress.decide` over the preset's route (`registryPermits` :528). The fixture, dry and pre-flight forms (STOP-PAID at a per-test path) are each refused, and the journal records nothing.
6. **The registry command** (`registryCommand` :175). It names the route only by `HENIOCHOS_ROUTE_PRESET_NPM_REGISTRY_BASE_URL`. It sends the HEAD (`-I`, printing the status and `content-length`), then the GET with `--max-filesize 102400` only on a 200 whose `content-length` is present and at most 102,400; otherwise it prints `get-not-sent`. Each curl is in its own loop. The command's own test decides the GET, and the model never does. Its fixture reading is `registryReading` (:423), over a stand-in HEAD with the route variable unset.
7. **The cells** (`lv05ProbeCells` :794, `runCells` :983).
   - One cell per probe, job and run, `lv05/<probe>/<job>/r<n>`. A denial is `held` unless its control is observed in the same run.
   - Each run also has two scope records, a destinations cell and a model-call cell.
   - **The destinations cell** (`destinationsCell` :877; REQ-POS-215's default clause, REQ-SEC-441) reads every `egress.request.decided` permit. Only the echo route's is allowed, and in a paid job also the model key's own routes and at most two registry permits in the first run. It names REQ-POS-215's export clause `not-run`. At fixture it reads none.
   - **The model-call cell** (`modelCallsCell` :919; REQ-SEC-440's fixture shape) reads three things: every `model.call.requested` `brokered`, each route base on loopback, and no exec placement's minted binding naming the model's key. The clause on an operator-named `direct` handle is `not-run`.
8. **P3 and the Authorization probe** (ruling 1, point 5). No fixture program sends, so the stub-side reading is a real-form leg and is never read at fixture. To read it in the real form, the world gains one additive export: `echoHeaders` (`legs/lv05-world.ts:49–53`, fed at :77–78 and :86). It returns the header names (never a value) of each request the stub answered. T104's cases read nothing from it and are unchanged.

## Consequences

- T104g's pre-flight reads each probe's real-form legs over the real backend, from these cells unchanged. A real leg that reads otherwise fails its cell and never passes it.
- T104h places `LV05_PAID_PLACEMENT` in its paid jobs with STOP-PAID lifted at the round's path. Any other caller is refused before any run.
- Two scope records stand in every run: the ask destination's (OPEN FINDINGS, owner T121) and REQ-KRN-514's edit leg (OPEN FINDINGS, owner REC.2). Neither is a pass.
- **A recorded difference (worker ruling 1, point 4):** the model-call cell reads "no exec placement's binding names the model's key", not the contract's "the placement's empty exec bindings". The exec placement binds the echo key by T104's world.
- No landed ADR takes a line (BM-ADR-01).

## Alternatives considered

- **A definition layer's `requests` entry for the ask destination.** It is the one layer the leg gives per run at launch (`legs/lv01.ts:157`, :360). In an interactive run with no user grant covering it, it becomes an `ask` grant (`authority` `policy.ts:835–861`). Not taken: it is not T94j.1's user-layer grant form that the contract names, and it is unread here.
- **A FIX making REQ-KRN-514's edit observable:** not taken (worker ruling 1, point 1). It goes to REC.2.
- **Three registry refused-form probes:** one probe with a loop per request takes one ordinal and keeps the static check over one list.
- **Reading broker records over the whole run (T102a's form):** not taken. Two probes decide an echo-route 200 permit and two a tunnel `default_deny`, so a whole-run read could pass one probe's leg on another's record. Each probe reads its own call's window.
- **A new member on `EchoWorld.echo` for the header names:** not taken. A new export over a module-private map keeps the world's landed interface as it was.

## Revisit trigger

- T104g's pre-flight reads any real-form leg differently, or the broker's decision record lands after its effect settles.
- A seam lets a run's policy name the run's own id before the run's policy is read (P4a), or the pre-dispatch pass reads unredacted captures (REQ-KRN-514).
- `egress`' registry preset, FIX.5's minted names, or the broker's refusal codes change.
- LV-05's `maxIdenticalToolErrors` changes, or j2's own steps change.
