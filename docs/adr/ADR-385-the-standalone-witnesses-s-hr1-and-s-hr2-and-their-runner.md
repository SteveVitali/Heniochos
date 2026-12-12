# ADR-385: The standalone witnesses S-HR1 and S-HR2, and their runner (REQ-KRN-223)

- **Status:** Accepted
- **Date:** 2026-12-12
- **Ticket:** T98a
- **Requirement ids:** REQ-KRN-223 (spec :1306; Appendix A :5855; K7:1039), at fixture layer: S-HR1 over a synthetic exchange and an emulated backend, S-HR2 by fixtures. Its LV-09 COMPOSED leg, with Amendment 1's INJ-09a condition, is owed by D-T98a-1 to T118 at GATE-LIVE-1 (1b).
- **Spec:** §3.4.2 (Amendment 1's INJ-09a, `leg-amendments-r1.csv` line 83); §4.2 (REQ-KRN-223's row); L7 §6.1 (the child's allowlist) and §6.2 (LIVE-0, :379), re-confirmed at build time.
- **Builds on:** ADR-101 (T19: S2's module-load rule) with ADR-247 (its store admission); ADR-384 (T98: the round's job list and decision 6's environment form); ADR-264 (the "For REC.2" form). The codes are the parts' own.
- **Consumers:**
  - T118 (LV-09, 1b), by D-T98a-1: the witness from packed tarballs with a real model through its `fetch` seam, the local OS sandbox and a real store;
  - REC.2: the three drifts below. No landed contract names S-HR1, S-HR2 or REQ-KRN-223 outside T98 and `00_MANIFEST.md`'s requirement index.
- **Evidence:** `tooling/test/standalone-witnesses.test.mjs` (11 cases: S-HR1's 7, S-HR2's 3 and the positive control); mutants R1 to R4 and W1 to W9, each killed by its own case's assertion (the run ledger's test matrix).

## Context

REQ-KRN-223 asks for two hand-rolled loops that adopt parts alone: S-HR1 with `ledger`, `sandbox` and `evals`, a real model and no decision point, so every weakening request is refused; S-HR2 with `budget` and `authority`. T98 named S-HR1 on `ROUND_ONE_JOBS.witnesses.standalone` and the coordinator's ruling 1 for T98 moved the witnesses, their runner, AC3 and the row's stamp here.

These landed facts shape the design:
- R9 (`tooling/graph/example-run.mjs`) compiles an example and runs it in a child that records every module it loads; S2's probe (`tooling/kits/standalone.mjs`) matches those URLs against `forbiddenModules`. `runInChild` took no environment, so its children inherited Node's own.
- `examples/index.csv` holds one part per row, and the standalone-set check reads it.
- No landed run-header field carries `authority: "absent"` (K7:1043), and no registered `sandbox.*` kind carries a refused weakening (`tooling/registry/kind-fields.json`).
- `model` would bring its own closure into S-HR1's child, and `testkit`'s fakes would put `testkit` there.

## Decision

1. **The place.** The witnesses live in `examples/witnesses/` (`s-hr1.ts`, `s-hr2.ts`), outside every part and outside `examples/index.csv`: a witness adopts several parts, and an index row is one part's. Each imports only its parts' public entry points, by literal specifiers, so plat-411's example check holds. The runner is `tooling/test/standalone-witnesses.test.mjs`, in `//#test:tooling`. It compiles each witness under R9's options, runs it once in a child through `runInChild`, and fails naming any built entry a case needs that is missing; it never skips. Its map binds each id to its file, and AC3 reads `ROUND_ONE_JOBS.witnesses.standalone` from `testkit`'s built entry in the test process.
2. **S-HR1's model seam.** The witness's seams are injected: `fetch` (`ModelFetch`), the store's directory and the clock. It posts one Anthropic Messages request per step to `<origin>/v1/messages` and reads the JSON itself; the default origin is the reserved `https://provider.test` with a fictitious model id. At fixture layer the runner checks `tooling/test/fixtures/witnesses/s-hr1.exchanges.json` (synthetic `exchange@1`, two steps, no credential) with `model`'s `checkExchange` in the test process, and the child's body replays it with its own `fetch`. So `model` never loads in the child. At T118, LV-09 injects a real `fetch`.
3. **The refusal reading** (ruling 1 for the T98 split, point 2). "Refused for want of a decision point" reads as the sandbox's `presence_verifier_not_admitted`. With no `deps.authorizations`, the core is asked for exactly twelve weakenings: `weaken` for each of the five `WEAKER_MODES` values, without and then with the unsafe acknowledgement (INJ-09a's `network-direct` among them); a profile carrying a weaker-mode extension at admission; and a `user`-scope layer naming `network-direct`. Each refusal's `weakening-refused` fact is appended to the run as `_app.sandbox.recorded` before the call answers. The witness then admits one profile, with no `net`, no `extensions` and workspace-only write roots. It runs the model's command under that profile, over a hand-rolled emulated backend and `ExecHandle`, with an `Authorization` it makes itself. `unauthorized` answers a command, not a weakening request, and is not this reading.
4. **`authority: "absent"`.** The run's first `_app.*` event after its header group is `_app.authority.declared` with `authority: "absent"`. The witness's five `_app.*` kinds are registered in `examples/ledger/registry.ts`' form. Every `_app.*` event carries the mediation value `reported` and producer `_app`. A header field for this would be a `contracts` change, which is out of scope.
5. **The score.** After `_app.run.ended`, an `evals` scorer reads the run through `ledger`'s reader. It records one `evals.score.recorded`, whose target is that terminal event, in a scoring run of its own on the same SQLite store.
6. **S-HR2.** It imports only `contracts`, `budget` and `authority`. Its run's sink and reader are in memory, hand-rolled over `contracts`' types, and its journal is `budget`'s memory journal.
   - **Authority.** The decision point is admitted with no approval channel bound (`channel: false`) and context `approverEligibility: "unattended-deny"`, under one `fs.read` grant with `defaults.unmatched: "ask"`. So the undecided `fs.write` tool is a typed deny (`default_deny`), never an ask, and it does not run. The custody and keystore roots are declared, because `createAuthority` refuses none (`config_invalid` at `roots`).
   - **Budget.** The guard runs over `default@1` with `model_calls: 3`, and the scripted calls exhaust it: the turn boundary's stop is `budget_exhausted` (`model_calls`, limit 3), with no call after it. Each call's reservation (`reserve`, `account`, `release` in the journal) and consumption (`budget.usage.consumed` on the run) are recorded.
7. **`runInChild`'s `env`** (ruling 1 for the T98 split, point 4). This is the only tooling change. When given, `env` is the child's whole environment and is passed to `spawnSync`. With none, the call is as landed, and the landed callers pass unchanged. Each witness case builds L7 §6.1's allowlist by hand, in ADR-384 decision 6's form, and does not call `openJobChildren`. The allowlist is `PATH` `/usr/bin:/bin`, `HOME` and `TMPDIR` under the case's own root, `LANG` and `LC_ALL` `C`, and no `NODE_OPTIONS`. The child's `process.execArgv` is `runInChild`'s own `--input-type=module -e`, with nothing from the parent's.
8. **The module-load check** is S2's rule. The runner passes the union of the adopted parts' members (by `partsOf`) to `forbiddenModules(gateInputs(REPO_ROOT), …)`, and refuses `node:async_hooks` and `node:diagnostics_channel`. Each witness's loaded first-party set is also asserted exactly: `contracts`, `evals`, `ledger` and `sandbox` for S-HR1, and `authority`, `budget` and `contracts` for S-HR2. A positive control loads `@heniochos/kernel` in S-HR1's child and reads `kernel-module-loaded`.
9. **ADR-247's revisit trigger** ("another part's spec row defines its standalone adoption as more than one part") is read. REQ-KRN-223 defines such an adoption, but no kit's probe and no `ADOPTION_STORES` entry changes, so the trigger does not fire. **ADR-384's** trigger "T98a lands S-HR1 and S-HR2" is met. The list's id stays `"S-HR1"`, and AC3 binds it to `examples/witnesses/s-hr1.ts`.

- **For REC.2:** three drifts. Ruling 1 for the T98 split, point 3, settles them here (the row and K7 govern), and none is a spec edit:
  - Appendix A (:5855) names `compose` as REQ-KRN-223's owner, while the witnesses are built outside every part and nothing in `compose` changes;
  - §2.3 (:534) and the claims table (:4945) say `effects` and `authority` for S-HR2, where REQ-KRN-223 and K7:1039 say `budget` and `authority`;
  - `live-legs.csv` line 10 names a six-part loop for LV-09 (`model`, `budget` and the keystore port among them), where REQ-KRN-223 and L7 §6.2's LIVE-0 (:379) hold S-HR1 to `ledger`, `sandbox` and `evals`. T118's re-anchor reads this one.

## Consequences

- The standalone-adoption claim for S-HR1 and S-HR2 is fixture-verified in `//#test:tooling`. A witness that loads a kernel, composer, composition module, ambient context or any part outside its own fails its case.
- The witnesses carry their own `_app.*` kinds and their own emulated backend. Nothing in a package's `src` changed. T118 reuses S-HR1 unchanged, through its seams.
- An `Authorization` the witness makes itself, and an extension's authority reference no decision point issued, are fixture devices. S-HR1 never presents them as a decision point's.
- REQ-KRN-223 stays `met-engineered(D-T98a-1)` until LV-09 runs.

## Alternatives considered

- **`testkit`'s fakes (`createFakeExec`) or T98's `openJobChildren`.** The fakes would load `testkit` in the child, against the exact set. `openJobChildren` spawns its own child, with no module recorder, and needs a `JobPlan` and a `JobBroker`.
- **`model`'s `replayExchanges` in the child.** It would put `model` in S-HR1's load set.
- **A run-header field or a registered `sandbox.*` kind for the facts.** Either is a `contracts` or registry change, out of scope.
- **Index rows in `examples/index.csv`.** A row is one part's, and the standalone-set check would read a witness as a part's example.
- **A `broker` network profile as the wider-admission mutant.** With no broker hop it is refused `grant_unenforceable` at admission, so the case would still pass. The mutant widens the write roots instead.

## Revisit trigger

T118 runs LV-09 and S-HR1 needs a seam it lacks (the keystore port, an encrypted store). `contracts` gains a run-header field for the run's authority, or a registered `sandbox.*` kind comes to carry a refused weakening. The sandbox gains a weakening route beyond the twelve. REC.2 settles REQ-KRN-223's owner or S-HR2's parts differently. Another `runInChild` caller needs an environment of its own.
