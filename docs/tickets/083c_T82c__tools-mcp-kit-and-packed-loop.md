# T82c — The tools-mcp kit, krn-221's member kits and the packed-tarball loop

- **Sequence:** 83c of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T82a, T82b
- **Run:** `implement-spec spec=docs/tickets/083c_T82c__tools-mcp-kit-and-packed-loop.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 700 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes the half of T82a behind T82a's own fallback seam. T82a came from T82's split at the process-placement seam (T82 ruling 1). T82a's plan check then sized it at about 1,860 changed lines raw, against its 800-line budget read at 1.75 times (about 1,400). It proposed the cut that T82a's Notes name as its weakest seam, between deliverables 1 to 3 and 4 to 6, and the coordinator accepted it on 2026-11-26 (T82a worker ruling 1). This ticket:
- adds the `tools-mcp` module of the `tools` part's conformance kit, with its S2 bare-loop adoption, over an in-memory session and server;
- narrows testkit's plain-library environment trap so that a read by Node's own ESM loader is not taken as the part's lookup, and S2 then checks T82's client constructor as it is (finding F1);
- makes krn-221 run every member's kit of a part, through `runKit` as T82b leaves it;
- installs the packed set's third-party closure offline and runs the hand-rolled loop there;
- writes its ADR.

Each item moved here is cited from T82a's contract, as `T82a deliverable n (moved)` or `T82a ACn (moved)`, and never restated. What this contract adds is what the plan check's findings F1, F2 and F3 settle, and the seam with T82b. It changes no `contracts` surface, no `tools`, `tools-mcp` or `sandbox` `src` behaviour, and no body, schema or kind table (deliverable 5).

This ticket was inserted at run time after T82b. The lines cited below are at 2ac506f, T82's close with T82a's insert. T82a's anchors for deliverables 4 to 6 were taken at 3afea01, and match at 2ac506f: between the two, no file changed under `tooling/kits`, `tooling/pack`, `tooling/graph`, `tooling/test` or `packages/testkit`. When this contract was written, T82a's worker was building deliverables 1 to 3, and T82b's contract was under review. The worker re-confirms every file, symbol and line against the tree T82b leaves, and against T82a's and T82b's ADRs (ADR-272 and ADR-273 expected).

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T82a's plan check, `docs/planning/work/BUILD/inserts/T82c/T82a-plan-check.md`, SHA256 `283aa84ecff7287bc4759b63fb4f16e3c6f26ebc4630d7169c5173ad14964bc9`: its D4 to D6 rows, its proposed cut, its probes, and findings F1, F2 and F3;
  - the coordinator's worker ruling 1 for T82a, `docs/planning/work/_coordinator/2026-11-26-T82a-worker-ruling-1.txt`, SHA256 `d39fc5272b1599f4c021b22d992adb401b25c1d9b14bfa3e0a2ce85bcb23dc85`: "MOVES TO T82c", "YOUR FINDINGS" and "RULES FOR THE SPLIT", rule 3;
  - the operator decisions file, `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 `149bfa860b2698d04de3a03956be8f4041cad71178cca3d57f674eb9b7363750`: addendum 14, item 21, the reading of "with only an `ExecHandle`";
  - the coordinator's ruling 0 for T82b, `docs/planning/work/_coordinator/2026-11-26-T82b-ruling-0.txt`, SHA256 `839d7e90172ddc86f5f05fcbc7238b242cd2c0466bf126ca1d98a9e5200cb10b`: point 8, the seam with this ticket;
  - the coordinator's ruling 0 for T82c, `docs/planning/work/_coordinator/2026-11-26-T82c-ruling-0.txt`, SHA256 `ef9af411fba97db2c9250a406a07bac940cc0f43d150fe3d407a1b1d42444b2b`: points 1, 3, 6 and 8.
- **T82a's contract** ([`083a_T82a__macos-sessions-and-tools-mcp-kit.md`](083a_T82a__macos-sessions-and-tools-mcp-kit.md)), with its dated note:
  - deliverables 4, 5 and 6, and deliverable 7's stop cases for them;
  - AC4, AC5 and AC6; AC8's kit, krn-221 and packed-test clauses; AC9's CI-11a row; AC10's points on the kit, krn-221's per-member form and the offline form, and its last point;
  - the § Load anchors and § Notes hints those items cite;
  - for the boundary only: deliverables 1 to 3, AC1 to AC3 and AC7.
- **T82's contract** ([`083_T82__tools-mcp-stdio-client.md`](083_T82__tools-mcp-stdio-client.md)), with its dated notes: deliverable 7, AC7 and AC8's CI row, which T82a took and this ticket now holds.
- **T82b's contract** ([`083b_T82b__context-kit-s3-shards.md`](083b_T82b__context-kit-s3-shards.md)):
  - deliverable 2, the runner's shard run and testkit 0.10.0;
  - deliverable 3, `runKit`'s shard children, their bound, the one deadline per kit and the cause that names its child;
  - § Out of scope, "Other kits and checks".
- **What T82, T82a and T82b land** (re-confirm each by name):
  - ADR-270: decision 1 (`InteractiveExec`), decision 9 (the import claim: the client library loads at the first connect, after the HTTP refusal), and its Consequences' C0 reading of REQ-KRN-405;
  - T82a's ADR (ADR-272 expected): what this ticket may rely on (worker ruling 1, rule 3);
  - T82b's ADR (ADR-273 expected): the shard declaration, `runKit`'s landed form (synchronous or async), and testkit's version;
  - the `tools-mcp` package: its exports and API report; `McpPlacement` (`src/client.ts:67–77`); `McpClientDeps` (:99–112); `connectServer` (:270–502), with its `seam_missing` refusal carrying no path (:300–301) and the library's dynamic import (:326); `checkConfig` (`src/config.ts:94–141`); and `package.json`, which already has its `@heniochos/testkit` `workspace:*` devDependency;
  - its package suite in `packages/tools-mcp/test/`: each test file needs a process: five start their servers through `childExec` (`support.ts:52–110`), and `boundary.test.ts` uses `spawnSync`, `support.ts` registers vitest's `afterEach` (:31–44), and no file exports a case list.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin):
  - [§9.3](../2_canonical_spec.md#s9-3): [REQ-KRN-405](../2_canonical_spec.md#req-req-krn-405), this ticket's row: its body row, §9.3's part table and its Appendix A index row (LV-11 CI · G-LIVE-1 · CI-11a, kit stage S2);
  - for the boundary only: [REQ-KRN-200](../2_canonical_spec.md#req-req-krn-200), the plain-library rule that S2's check traps (T18's); [REQ-KRN-221](../2_canonical_spec.md#req-req-krn-221), [REQ-KRN-222](../2_canonical_spec.md#req-req-krn-222) and [REQ-KRN-227](../2_canonical_spec.md#req-req-krn-227) (T19's); [REQ-DX-533](../2_canonical_spec.md#req-req-dx-533) (T1's).
- **Spec sections:** [§9.3](../2_canonical_spec.md#s9-3)'s "Standalone adoption" (satellite `tools-mcp`, DOC-026) and its Tiers paragraph as amended; [§2.3](../2_canonical_spec.md#s2-3): the kit rule, the next adoption tier (`tools`) and "Live witnesses".
- **Package graph:** `docs/2_canonical_spec_artifacts/package-graph.csv` rows 26 and 27.
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T65a (the 1.75 reading and the style gate), T81a, T82a and T82b.
- **The style guide:** `docs/contributing/style.md` (AC9).
- **Code** (at 2ac506f; re-confirm as T82a and T82b leave it):
  - every anchor T82a's § Load gives for its deliverables 4 to 6: CI-11a's `tooling/kits/standalone.mjs`, `tooling/graph/example-run.mjs`, `tooling/graph/examples.mjs`, `tooling/test/standalone.test.mjs`, `tooling/test/whole-tree.mjs`, T1's pack harness and `pack.test.mjs`, `pnpm-workspace.yaml`, `contracts`' `typebox`, and the models (`state-carrier.test.mjs`, the `tools` kit and adopter, `model-aisdk`'s kit, testkit's `knobStage` and `runStandalone`);
  - testkit's plain-library check, `packages/testkit/src/adoption.ts`:
    - `trapAmbient` (:89–151), whose `process.env` proxy records every read from any caller while the construction runs (:134–150);
    - the membrane (:154–194), which records a `context-object` lookup when a collaborator is read from a member of an injected object (:166–170);
    - `checkPlainLibrary` (:200–245), which awaits the construction under the traps (:225–237);
  - its tests, `packages/testkit/test/adoption.test.ts` (:46–216), and the README's "The adoption check" paragraph under `## Bare loop and seam fakes` (:132–135), which names the five lookups;
  - testkit's runner, `packages/testkit/src/kit.ts`:
    - `refusalOf` (:171–183), which takes a refusal only with a non-empty `path`;
    - S3's refusal cases (:251–265), which await `construct`;
    - S2 (:505–535), whose plain-library check runs first, with `deps(fresh().seams)` (:509–521);
    - `fresh` (:494), the default fixture when no `options.fixture` is given; CI-11a's child passes none (`standalone.mjs:259`);
  - `KIT_VERSION` (`src/conformance.ts:44`), and `createFakeDecisionPoint` among testkit's exports (`src/index.ts:133`);
  - the fixture's decision point permits only `exec` (`src/fixture.ts:101`), and permits an effect only when every requirement kind is listed (`src/fakes.ts:680`);
  - the bare loop's dispatch asks its decision point before a tool runs (`src/loop.ts:231–244`), and its run still ends `completed` after a denied call (:350–351);
  - `tools`: `mcpCall`, the `mcp.call` requirement (`src/requirements.ts:87–88`), and `dispatch`'s `DispatchSeams`, whose `decide` is the caller's port (`src/dispatch.ts:69–103`, :212–261);
  - `contracts`: `requireSeams`, whose missing-seam refusal's path is `["deps", name]` (`src/factory.ts:49–61`);
  - the precedents: the instructions adopter's own ledger (`packages/instructions/test/adopter.ts:122–130`), and the model kit's adopter, which fails its run from `onEnd` (`packages/model-aisdk/test/kit.ts:102–106`).
- **`DEFERRALS.md` rows:** D-T82-5 (the moved items, with its dated note of this insert); for the boundary only, D-T19-2 (krn-221's CI-11a leg) and D-T1-2 (REQ-DX-533's LV-09 leg).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T1, T18 (with T19's kits and "`testkit` version"), T28, T45, T69 (and its host-safety incident), T72, T74, T81a and T82, and T82a's and T82b's once they are written.
- **Earlier tickets:**
  - T1 (SD-006, SD-174; ADR-006, ADR-010: the pack harness), T15 (SD-013), T16 (SD-014, SD-015), T14 and T27 (the release-age floor and the exact pins);
  - T18 (SD-047, with the plain-library check; ADR-099, ADR-100: the bare loop and `adopt(seams)`), T19 (SD-048; ADR-101), T20 (ADR-102), T79 (ADR-263) and T81 (ADR-266, ADR-267);
  - T68 (SD-136: intake and dispatch), T69 (SD-139; ADR-239: the `tools` kit), T72 and T74 (the landed packed tests), T80 (SD-142), T81a (ADR-269: a kit with its own adopter ports);
  - T82 (ADR-270), T82a (its ADR) and T82b (its ADR).

## In scope — deliverables

1. **The `tools-mcp` kit** (T82a deliverable 4 (moved); worker ruling 1, "MOVES TO T82c", D4). T82a's bullets hold, with these points settled:
   - **Construction (F1, F2).** `construct` is async and calls T82's `connectServer`, by the name ADR-270 gives.
     - Its seams are the client's own seams at the top level of the kit's deps: the `InteractiveExec` session, the list cache, the content and record seams and the clock. The kit's construction assembles `McpPlacement` itself from that session and the kit's own placement data.
     - So no seam is read through a nested record. With `McpClientDeps` passed as the kit's deps unchanged, S2's membrane records `context-object deps.placement.exec`: `connectServer` reads `deps.placement`, then `.exec` (`client.ts:299–300`; `adoption.ts:166–170`). The ADR records this for REC.2.
   - **Refusals (F2).** `connectServer` returns a refusal as a value. The kit throws it as a `RefusedError` with the refusal's code and reason unchanged.
     - A refusal that carries a path keeps it: `id` and `transport` are refused at `["id"]` and `["transport"]` (`config.ts:95–96`, :109–110).
     - T82's `seam_missing` carries none (`client.ts:300–301`), and S3 takes a refusal only with a path (testkit `kit.ts:171–183`). So the kit gives it the missing seam's path in `requireSeams`' form, `["deps", <the seam's name>]` (`factory.ts:59`).
     - `required` lists each configuration key and seam whose absence T82's client refuses with a typed refusal. The ADR lists every other seam with its reason, for REC.2. The kit adds no presence check of its own, so a refusal S3 sees is always the client's.
   - **S2's plain-library check (F1).** It runs over `connectServer`'s whole construction, an in-memory connect included, with deliverable 2's exception in place.
     - The client library is loaded before S2 runs: the kit module's evaluation awaits one `connectServer` whose in-memory session refuses its start. The library loads at `client.ts:326`, before the start (`transport.ts:52–55`), so only its module evaluation and one `Client` construction come before S2, and S2's connect is the client's first protocol exchange.
     - The library's first load, its module evaluation, then happens outside the construction. That is where a statically imported dependency of any other part also loads. The ADR records this for REC.2.
   - **S2's adoption (F3).** The fixture's decision point permits only `exec` (`fixture.ts:101`; `fakes.ts:680`). CI-11a's child supplies no fixture (`standalone.mjs:259`), and an MCP tool's requirement is `mcp.call` (`requirements.ts:87–88`). So the loop's own decision point denies the MCP call.
     - The adopter makes its one MCP call through `tools`' intake and `dispatch`, with its own decision port, as the instructions adopter keeps its own ledger (`instructions/test/adopter.ts:122–130`). That port permits `mcp.call` on its one tool only. `dispatch`'s executor is the connection's `execute`. The call is made during the bare loop's run, from a hook, or from an adopter tool whose `requires` is the requirement of what the loop itself runs, never an `exec` requirement standing in for `mcp.call`, never in `adopt` before the run.
     - The loop's own decision point is never asked to permit `mcp.call`.
     - A denied call still ends the loop `completed` (`loop.ts:242–244`, :350–351). So the adopter fails its adoption, as the model kit's adopter fails from `onEnd` (`model-aisdk/test/kit.ts:102–106`), unless that call's outcome is `ok` with the in-memory server's answer.
     - The built-ins run over the loop's `ExecHandle`, as T69's adopter runs them.
   - **S3 (F2).** No T82 test file exports a case list; each needs a process: five through `support.ts`'s `world` and `stub` over `childExec` (`support.ts:52–110`), and `boundary.test.ts` through `spawnSync`. And `support.ts` registers vitest's `afterEach` (:31–44). So none can run in the kit's child, and T82a's clause on moving T82 case modules has nothing to move.
     - `scenarios` are this ticket's own cases, in `test/`, over the in-memory session and server, each by its own id.
     - For each of T82's AC1, AC2, AC3, AC4 and AC6, and AC5's in-client clauses, at least one case re-checks in memory a behaviour of that AC that needs no process.
     - The ADR maps each case to the T82 test file whose behaviour it re-checks in memory, and lists each T82 behaviour that needs a process and stays in the package suite.
     - No T82 test file is moved or changed.

   (REQ-KRN-405)
2. **S2's loader exception** (F1, option (b); testkit, after T82b).
   - **The trap.** `checkPlainLibrary`'s `process.env` trap no longer records a read whose immediate caller is a frame of Node's own ESM loader, a file under `node:internal/modules/esm/`, read from V8's structured call sites under the trap's own `Error.prepareStackTrace` and `Error.stackTraceLimit`. It is identified by those frames alone, never by a variable's name or a list of names (ruling 0 for T82c, point 1). On a dynamic `import()`, even of a built-in, the loader reads `process.env.WATCH_REPORT_DEPENDENCIES` (the plan check's F1).
   - **Nothing else changes.** A read from any other frame stays recorded: a `node:` built-in module's, a module's own top level, the library's and the part's. So do the global, registry, container and context-object traps. A trap that cannot read its caller's frame records the read, fail-closed.
   - **Its reason.** A loader's read of its own setting is not a lookup the part makes (REQ-KRN-200). ADR-270 decision 9 loads the client library at the first connect, which the trap would otherwise refuse as an environment lookup. The ADR records the exception for REC.2.
   - **Tests** in `packages/testkit/test/adoption.test.ts`:
     - a construction that awaits `import()` of a built-in passes, and fails with the exception removed;
     - a construction that reads `process.env` itself still fails `environment-variable`, naming the variable;
     - a construction that loads, for the first time, a module whose top level reads `process.env` still fails;
     - a read from a `node:internal/modules/` frame outside `esm/` is still recorded;
     - with the stack unreadable, the loader's read is recorded.

     Every existing case passes unchanged (BM-TEST-01).
   - **The version.** testkit moves to the next minor after T82b's, which is 0.11.0 if T82b leaves 0.10.0, and `KIT_VERSION` with it (chain notes, T19). There is no new export. Every testkit edge stays `workspace:*`.
   - **The README.** testkit's "The adoption check" paragraph (`## Bare loop and seam fakes`, :132–135) names the exception in one sentence, under no new heading.
3. **krn-221's member kits** (T82a deliverable 5 (moved); worker ruling 1, D5), over `runKit` as T82b leaves it (T82b deliverable 3; T82b ruling 0, point 8).
   - `conformanceKitsCheck` runs each member kit of a part through `runKit` in its landed form, synchronous or async, one kit after another, never two kits at once. So the most children at once stays T82b's bound for one kit.
   - Each member kit gets its own kit deadline (`KIT_CHILD_TIMEOUT_MS`). A member kit that declares T82b's shards runs sharded, and its merged report is that kit's report.
   - `conformanceKitsCheck` passes `runKit` no `cap` and no test-only switch, which ADR-255's guard holds.
   - This ticket changes only `conformanceKitsCheck`'s loop over a part's member kits and the part's details. `runKit`, its shard children, their bound, their deadline and their cause form are T82b's, unchanged.
   - **One more fixture case** beside T82a's four (T82a deliverable 5, "Tests"): a two-kit part whose satellite's kit declares two shards. It passes with both kits passed. It runs under a w of at least 2, fixed for the call as T82b's own `runKit` tests fix it, and shows that the satellite's kit ran in shard children. With one of its shard cases failing, krn-221 fails, naming that member, its case and its reason.
4. **The packed-tarball install and loop** (T82a deliverable 6 (moved), with its stop rule; worker ruling 1, D6). The loop's session stand-in is the test's own, in memory or over T82's `test/fixtures/stub-server.mjs`; the ADR says which.

   (REQ-KRN-405)
5. **The seam with T82, T82a and T82b, and the stop rule** (worker ruling 1, "RULES FOR THE SPLIT", rule 3).
   - **This ticket builds over** T82's and T82a's landed code, and needs no change to T82a's session (rule 3). It relies only on what T82a's ADR names for it.
   - **It changes none of these:**
     - any `contracts` surface: a type, schema, seam, kind or generated file under `packages/contracts/`;
     - any line under `packages/tools/src/`, `packages/tools-mcp/src/` or `packages/sandbox/`, or the `tools` and `tools-mcp` `package.json` files;
     - a landed event body, its source or its `kind-fields.json` entry, the generated kind table, or a committed schema;
     - T82a's backend session, its core pass-through and their tests;
     - T82b's `runKit` shard run, its concurrency bound, its deadline and its cause form, and its runner's shard function;
     - in testkit, anything beyond deliverable 2's exception, its tests, its version and its README sentence. That covers S2's module-load probe (`standalone.mjs:251`) and `checkPlainLibrary`'s other traps;
     - `package-graph.csv`, `examples/index.csv` and `pnpm-lock.yaml`;
     - `KIT_CHILD_TIMEOUT_MS`, `CHILD_TIMEOUT_MS`, `KRN_221_TIMEOUT_MS`, `WHOLE_TREE_TIMEOUT_MS` and `TEST_TIMEOUT_MS`.
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator, before writing code around it. The likely cases are T82a deliverable 7's stop cases for its deliverables 4 to 6, and these:
     - with the library loaded first and deliverable 2's exception in place, S2's plain-library check still finds a lookup, for example the client or the library reading a global or the symbol registry at construction. The exception is never widened;
     - `connectServer`, `McpClientDeps` or `McpPlacement` as T82 landed them cannot be built from the kit's flat seams, or the in-memory server cannot complete a call through T82's transport;
     - T82b's landed `runKit` cannot run a part's member kits one after another without a change to `runKit`;
     - the lockfile would change. `tools-mcp` already has its testkit devDependency.
6. **Records.**
   - One ADR (AC8).
   - The leg-closure row (AC7).
   - D-T82-5's remainder: at close, the worker flips it DONE by a dated note only on a UTC date later than every date in the row; otherwise the run ledger and PR body give the evidence and the coordinator flips it at landing.
   - The run ledger and the PR body record the move. T82a's deliverables 4 to 6, AC4 to AC6, AC8's kit, krn-221 and packed-test times, AC9's CI-11a row and AC10's kit, krn-221, offline-form and last points moved here, with REQ-KRN-405 whole. They moved from T82a by the coordinator's worker ruling 1 for T82a of 2026-11-26 (`2026-11-26-T82a-worker-ruling-1.txt`, SHA256 `d39fc5272b1599f4c021b22d992adb401b25c1d9b14bfa3e0a2ce85bcb23dc85`), and to T82a from T82 by ruling 1 for T82.

## Out of scope

- **Everything T82a keeps** (worker ruling 1, "T82a KEEPS"): its deliverables 1 to 3, the backend session, the core's pass-through and the real-sandbox test; AC1, AC2, AC3, AC7, AC10's own points and AC11; AC8's times for its own cases and the real-sandbox test; AC9's LV-07 rows; and its three ids stamped as parts.
- **Everything T82 keeps** (T82 ruling 1, "T82 KEEPS"): the session seam, the transport, the client, its child-process stand-in and its package suite.
- **T82b's work:** the runner's shard run and its merge, `runKit`'s shard children and their bound and deadline, and the `context` kit's partition.
- **Earlier parts:**
  - the bare loop and the plain-library check's other rules: T18;
  - `StandaloneKit`, the stage runner and CI-11a: T19;
  - the `tools` kit, its adopter and its docs page: T69;
  - the pack harness's empty-cache install: T1;
  - the packed tests of `ledger` and `authority`: T72 and T74.
- **Later:**
  - the composition's binding of the client and the session: T94 (D-T82-4);
  - an indexed `tools` example (D-T8-2);
  - LV-09's online harness run (D-T1-2, T118).
- **The live closure:** LV-11's CI-11a at GATE-LIVE-1 (T121) for REQ-KRN-405.

## Acceptance criteria

- [ ] AC1 — T82a AC4 (moved) (deliverable 1), with these settled:
  - `s2.plain-library` passes over `connectServer`'s construction, with the library loaded first and deliverable 2's exception in place;
  - each required key and seam is refused with a typed refusal that carries a path, and the session seam's `s3.refusal deps.<name>` case carries T82's `seam_missing` code;
  - the adopter's MCP call is decided by its own decision port and completes with the in-memory server's answer;
  - with that call decided by the loop's own decision point instead, `s2.bare-loop` fails;
  - the kit test checks every S3 case id by name.

  (REQ-KRN-405) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — S2's loader exception (deliverable 2):
  - each of deliverable 2's five tests passes, and the first fails with the exception removed;
  - every existing case in `adoption.test.ts` passes unchanged;
  - testkit is at the next minor after T82b's, with `KIT_VERSION` equal, and `pnpm api` shows no new export.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T82a AC5 (moved) (deliverable 3), on `runKit` as T82b leaves it:
  - deliverable 3's sharded-satellite fixture case passes;
  - with its failing shard case, krn-221 fails, naming the member, the case and the reason;
  - `conformanceKitsCheck` starts a part's next member kit only after the previous one's `runKit` call has returned, as the call-site guard or each fixture kit's recorded start and end shows;
  - krn-221 reads every landed part's kit as it did at T82b's close, except `tools`, which now reads both kits.

  (REQ-KRN-405) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T82a AC6 (moved) (deliverable 4), with the loop's session stand-in as deliverable 4 says. (REQ-KRN-405) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The seam (deliverable 5):
  - a `git diff` against T82b's close shows no change under `packages/contracts/`, `packages/tools/src/`, `packages/tools-mcp/src/` or `packages/sandbox/`, nor to `packages/tools/package.json`, `packages/tools-mcp/package.json`, any file under `packages/tools/test/`, or a landed file under `packages/tools-mcp/test/`;
  - nor to `tooling/registry/kind-fields.json`, the generated kind table, a committed schema, `package-graph.csv`, `examples/index.csv`, `pnpm-lock.yaml`, `tooling/graph/example-run.mjs` or the five bounds;
  - in `tooling/kits/standalone.mjs`, it shows changes only in `conformanceKitsCheck` and the helpers that build a part's details entry;
  - in `packages/testkit/`, it shows changes only to deliverable 2's files;
  - T82a's and T82b's tests pass unchanged;
  - if the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — T82a AC8 (moved), its clauses for the `tools-mcp` kit child, krn-221 and the packed-tarball test, with its caps and triggers. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — T82a AC9 (moved), its CI-11a row: REQ-KRN-405 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1). This is a leg closure, a record of the owed leg, closed only by the leg ticket's evidence. The PR and the `BUILD_INDEX.md` row record its closing leg and leg ticket, and a `DEFERRALS.md` row is opened at close for it. *(agentic · layer: engineered)*
- [ ] AC8 — The ADR (expected ADR-274). It notes that T82's contract held these items, that T82a took them by ruling 1 for T82, and that they land here by the coordinator's worker ruling 1 for T82a of 2026-11-26 (`2026-11-26-T82a-worker-ruling-1.txt`, SHA256 `d39fc5272b1599f4c021b22d992adb401b25c1d9b14bfa3e0a2ce85bcb23dc85`). It records:
  - T82a AC10 (moved), its kit point, with deliverable 1's settled points:
    - the flat seams and the placement the kit assembles;
    - the refusal and its path;
    - each seam left out of `required`, with its reason;
    - S3's own cases mapped to T82's tests, with each process-only behaviour listed;
    - the preload's form and what runs before S2;
    - the adopter's own decision port and why;
  - deliverable 2's exception: what it ignores and why that is not one of REQ-KRN-200's lookups, and the version move; and that a script named as a loader frame (a `vm` filename or `sourceURL` or a part that replaces the global `Error` or its stack hooks) is not guarded against, just as a module's top level is not; and that option (a), checking only `checkConfig` and the placement and connecting at adoption, was declined: it leaves the client's real constructor unchecked;
  - T82a AC10 (moved), its krn-221 point, over T82b's `runKit`;
  - T82a AC10 (moved), its offline-form point;
  - T82a AC10 (moved), its last point: this ticket lands the `tools-mcp` S2 stage that T69's contract names as T82's and T82's first dated note gives to T82a; and REQ-KRN-405, which ADR-270's Consequences name as T82a's, is stamped here. Both move by worker ruling 1, recorded in T82a's dated note of this insert.

  Each point where the spec and K3 are silent is marked for REC.2. *(agentic · layer: engineered)*
- [ ] AC9 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with krn-221 reading `tools` as passed with both kits passed;
  - `pnpm api` drift and semver (testkit's move as sized);
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This moved here from T82a with its ACs (worker ruling 1, "MOVES TO T82c"), after it had moved to T82a from T82. The manifest's generated index keeps it at T82 (Notes). This ticket stamps it whole, and neither T82's PR nor T82a's stamps it.

REQ-KRN-405

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: no `tools` → `tools-mcp` edge; the satellite carries the part's third-party runtime dependency; the adopter loads no kernel or `compose`, and S2's probe holds it; S2's plain-library check is narrowed only by Node's own ESM loader;
- **live-first acceptance**: no CI-11a cell is claimed from the kit test, and the leg is owed (AC7);
- **reserved strings**: the part, kind and refusal names exactly as registered;
- **out of scope**: no HTTP MCP at C0;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR (AC8), with no shared-decision id. T82a's ADR covers its own deliverables 1 to 3. This ADR's consumers are T106 and T121 (CI-11a), T118 (the pack harness at LV-09), every later kit whose `construct` loads a module lazily (deliverable 2), and any later part with more than one member kit (deliverable 3).
- **Shared decisions consumed:**
  - SD-001, SD-004, SD-006, SD-174 (T1); SD-146, SD-147, SD-148, SD-154 (T2); SD-024, SD-026 (T3);
  - SD-013 (T15); SD-014, SD-015 (T16); SD-045 (T8); SD-047 (T18); SD-048 (T19);
  - SD-136 (T68); SD-139 (T69); SD-142 (T80).
- **Kit:** the `tools-mcp` module of the `tools` part's kit (S0–S4) is this ticket's, moved from T82 to T82a and then here. The `tools` kit and its docs page stay T69's, and the `tools-mcp` package README is T82's.
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps REQ-KRN-405 at T82. T82a's contract still lists the id in its frozen `## Requirement IDs` section, under its dated note, and this ticket lists it too. So the validator's REQ-KRN-405 `reqindex` warning falls on both files: T82a's line stays accepted, and this file adds one.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 2ac506f, as T82a and T82b leave them;
  - ADR-270's names for `connectServer`, `McpClientDeps`, `McpPlacement` and the refusal codes;
  - T82a's ADR number and what it says this ticket may rely on;
  - T82b's ADR number, `runKit`'s landed form, the shard declaration's name, and testkit's version at T82b's close.
- **Hints from earlier gates** (not requirements):
  - S2's traps are process-wide, and they watch the whole awaited construction. The in-memory server and session run inside it, so their own code reads no environment variable, no unusual global and no `Symbol.for` (`adoption.ts:89–151`).
  - Under vitest a transformed module's `import()` may never reach Node's loader. The mutation confirms test 1 and `kit.test.ts`'s S2. The frame outside `esm/` can be a `vm` script named under `node:internal/modules/cjs/`, never a call such as `module.enableCompileCache()` that changes the process.
  - S3's teardown case compares every global name before and after an adoption (`kit.ts:186–198`). With the library loaded at the kit module's evaluation, its load-time globals are already present before either snapshot.
  - `tools.mcp.connected` and `tools.mcp.refused` are `tools.` kinds, so S3's namespace and envelope scan (`kit.ts:366–387`) can cover them if the kit's record seam commits to the fixture's sink. The ADR says which form the kit takes.
  - A kit imports its own package by name, so `typecheck` builds the package first. A new export the kit uses fails S1 until `pnpm api` has run (chain notes, T19).
  - The kit's child transpiles only the kit directory's TypeScript, and resolves `@heniochos/*` entries only. So the kit names the client library only through `@heniochos/tools-mcp`, and the in-memory server is a `.ts` module in `test/`, not `test/fixtures/stub-server.mjs`.
  - A whole-tree case over 30 s joins ADR-214's closed list with its measurement (`tooling/test/whole-tree.mjs:1–5`).
  - Name binaries by absolute path, check `pwd` inside the worktree, and never use `npx`, a package-manager exec, or `cd` in an env script (chain notes, T69). A final gate wants at least about 12 GiB free (chain notes, T61).
  - krn-221 took 50 s and 66 s in T82's gate 5, and 91 s and 99 s in T81a's gate 1 (v24 and v26).
- **Size.** The estimate is about 860 to 1,000 changed lines raw:
  - the plan check's figures: about 520 for the kit, about 160 for krn-221's member kits (src 50, tests 110), and about 180 for the packed install and loop;
  - up to about 140 more that this contract adds: deliverable 2's exception, its tests, its version and its README sentence (about 65); the adopter's own dispatch seams and its completion check (about 40); and deliverable 3's sharded-satellite fixture case (about 30).

  Read at 1.75 times, this budget is about 1,225, above the estimate's top. The kit's own S3 cases over an in-memory server are new code, with no T82 case list to reuse (F2), and they are the least certain figure. If this ticket's own plan check sizes it raw over about 1,225, the worker returns the per-deliverable breakdown and the coordinator rules. The weakest seam left is deliverable 4, the packed loop.
- **Why this is an insert.**
  - T82a's plan check sized T82a at about 1,860 changed lines raw, against 800 read at 1.75 times (about 1,400).
  - It proposed this cut at T82a's own fallback seam, and the coordinator accepted it (T82a worker ruling 1).
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-11-27: by the coordinator's worker ruling 1 for T82c of 2026-11-27 (`2026-11-27-T82c-worker-ruling-1.txt`, a gitignored work file, SHA256 `583127dfa61e698c17a1bde8c5a6b3d5de04af4df55166593a2ecd27ee7f6be1`), on this ticket's stop-rule block at planning, deliverable 2 (testkit's ESM-loader exception), its AC2 and the preload were dropped, and option (a) was taken, following T45's ADR-173 decision 6. With the library loaded first and the loader exempted, S2's plain-library check still found the client library's own reads: zod's `globalThis.__zod_globalConfig` in every mode, and `globalThis.window` under `auto`. So the kit's `construct` checks the configuration and the placement only and never loads the library; the connect runs in the adoption and in S3; S2's plain-library check covers construction, as for every other kit; and testkit does not move. Where deliverable 1, AC1 or Notes say S2 runs over `connectServer`, read construction, with the connect in the adoption and S3, a C0 reading that ADR-274 records for REC.2. Every other deliverable and AC stands, and the size budget stays 700.
