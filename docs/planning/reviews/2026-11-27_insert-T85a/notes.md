# T85a insert: the drafter's notes

Drafted from the repository at d57f0ea (T84's close), read with `git show d57f0ea:<path>`, and from the two split records, re-hashed before reading: `T85-plan-check.md` `1849cd8de71f7e9d4072f87b44417943169746db0a93c3bf50ff4f128c2780d6` and `2026-11-27-T85-ruling-1.txt` `99999a33b3120facddea2b8dd8620160ddc84267d27d4441d1316e8f1a940b8f`, both matching. Spec SHA256 at d57f0ea: `116c9cc4…fb36` (the manifest's Identity pin); `package-graph.csv` `2213cb9f…474b`. Nothing was read from the build worktree, and no git command ran there.

## Choices

- **ID and file.** `T85a`, chain sequence `86a`, `086a_T85a__deployment-kit-docs-and-transcript-template.md`. The validator's grammar accepts it: `FNAME_RE="^[0-9]{2,3}[a-z]?_${ID_RE}__[a-z0-9-]+\.md$"`, with `ID_RE`'s `[A-Z]+[0-9]*[A-Z]*[a-z]?` matching `T85a` (`check-build-memory.sh:379–380`). The validator run below found no filename or chain violation.
- **The kit's part is `platform`, not `deployment`.** krn-221 keys parts by `package-graph.csv`'s `part` column (`partsOf`, `standalone.mjs:66–76`), row 59 gives `platform`, and R9 and `planFor` look up the `platform` row of `examples/index.csv` (`standalone.mjs:163–171`). ADR-047:31 names `platform` as Amendment 1's label. So `kit.part` is `platform`, and S3's default namespace is `platform.`.
- **Scope** is exactly ruling 1's "MOVES TO T85a" list, cited from T85's contract as `T85 deliverable 4 (moved)`, `T85 AC4 (moved)`, `T85 AC5 (moved)` and `T85 AC6 (moved)`. Beyond it, the contract adds only what the code forces or the START asks for: S3's obligatory cases (the runner runs them), the host-safety test (START, question 5), the example (question 3), and deliverable 9's row on S4's reading.
- **The seam** (deliverable 8): no change under `packages/deployment/src/`, `packages/contracts/` or `packages/testkit/`, nor to `packages/deployment/package.json`, an API report, the graph, the lockfile, CI-11a, R9, the bounds, the registry or a schema. The worker re-confirms every T85 name against T85's ADR and landed code, and the stop rule lists the likely cases.
- **The requirement index: form A**, as T75a to T82c used.
  - The generated index keeps REQ-PLAT-324 (`release`) and REQ-PLAT-325 (`impl`) at T85 (manifest lines 1898–1899).
  - T85a stamps REQ-PLAT-324 whole and REQ-PLAT-325 as a part. T85 stamps REQ-PLAT-300, -310 and -323 whole and REQ-PLAT-325 as a part.
  - Form B, re-indexing to T85a, would hand-edit a generated section. It also cannot express REQ-PLAT-325's two parts, since the validator refuses an index id listed twice (`check-build-memory.sh:1200`).
  - The warning is read from every id inside a ticket's `## Requirement IDs` section (`check-build-memory.sh:1209–1218`). So T85a's section names only those two ids, and T85's dated note goes after `## Notes`, outside its own section.
  - Two warnings result, both on T85a's file, and none on T85's.
- **The size budget: 450** changed lines, read at 1.75 times as about 790.
  - The plan check's 525 includes the example: 115 + 50 + 85 + 55 + 110 + 50 + 60 = 525, and T85 keeps 1,035, which together give its 1,560.
  - Up to about 135 more lines this contract adds or the plan check may have left out: the template's test (about 20), the host-safety scan and census (about 25), the kit's refusal wrapper and `required` (about 15), the README's verbatim copy of `test/adopter.ts` (about 50) and the example's failure checks (about 25).
  - That gives an estimate of about 525 to 660 raw. 450 read at 1.75 is about 790, 1.2 times the estimate's top, the headroom T81a (600 for 610–860) and T82c (700 for 860–1,000) carried.
  - The weakest seam left is the example.
- **The template's path** is `packages/deployment/topology-transcript.md`, outside `test/`, so the glossary lint reads it (`lint.mjs:293–300`). It is not in `files`, so `package.json` does not change.
- **The docs page shows `test/adopter.ts`**, because T85 AC4 asks that "the docs page's snippets run against the kit's fixtures", and names the indexed example by its path, as REQ-DX-150's documentation example.
- **The packed loop** drives the supervisor over T85's fake modules, copied into the box, which the ruling makes kit-ready. It does not depend on the example, so dropping the example leaves it unchanged.

## The five questions

### 1. The kit's stages, and how krn-221 reads them

**Rule.** With `construct` given, testkit's runner runs S3's obligatory cases, and they must pass. S4's absence reads not-run `skipped`, never failed, provided the kit declares neither `knobs` nor `limits`. `platform`'s report then reads `skipped`, and krn-221 reads it not-run, never failed.

**Evidence** (at d57f0ea):
- **S3 runs** because `construct` is given: `contract = kit.construct != null || …`, and `contractStage` runs (`packages/testkit/src/kit.ts:703–718`).
  - **The refusal case is obligatory.** Without `construct`, `config`, `deps` and a non-empty `required`, S3 fails `s3.refusal refusal-case-missing` (:416–426). Each refusal must be a typed `Refusal` with a non-empty `path` (:201–213, :429–442). So the kit needs `config`, `deps` and at least one required key or seam that T85's constructor refuses at construction.
  - **Teardown** runs because `adopt` is given (:460–475).
  - **The namespace and envelope scan** passes with no events (`s3.namespace-and-envelope`, :559–563), and fails any non-`_app.` event outside `platform.` (:273–293, :297).
  - **No owner scenarios** are needed: `kit.scenarios ?? []` (:495).
- **S4** is not-run `skipped`, reason `stage-not-in-kit`, when `kit.knobs || kit.limits` is falsy (:719–728).
  - Declaring either one, even as an empty list, runs `knobStage`, where each `config` key with no case fails `knob-without-effect-test` (:584–589).
  - S4 is required for `platform`: it is not in `STAGE_TABLE`, so `requiredStages` gives S0–S4 (`conformance.ts:59–63`, :186–197; ADR-101:36).
  - The summary is therefore `skipped` (RANK 1, `conformance.ts:174–180`, :223–237), and the report still validates (:390–400).
- **S6** is not applicable: no backend, `notRun(..., "skipped", "not-applicable")` (`kit.ts:734–735`).
- **krn-221** (KIT_VERSION 0.10.0, `conformance.ts:44`):
  - `kitOutcome` makes findings only for stages whose outcome is `failed`, and records `status: report.summary.status` (`standalone.mjs:505–528`);
  - `conformanceKitsCheck` returns findings only when there are some, and otherwise `notRun: "kit-not-run"` unless every part passed (:613–619; ADR-101:62);
  - the whole-tree case admits `skipped` (`tooling/test/standalone.test.mjs:99–101`).
  - So `platform` reads `{ status: "skipped", stages: { S0–S3: passed, S4: not-run, … } }`, and krn-221 stays not-run as it is now: `egress` has no kit yet, and `sandbox`'s kit has no S4 (`packages/sandbox/test/kit.ts`, header). It is never failed.
- **Models.**
  - T69's tools kit and T81a's instructions kit declare `knobs` and `limits`, and read passed. T82c's tools-mcp kit shows a refusal returned as a value thrown typed with a path.
  - T46's sandbox kit is the precedent for a kit with no S4: its header says a stage it gives nothing for "is not-run, never a pass".

**POINT FOR THE COORDINATOR (the main one).**
- **The problem.** `platform` can never read `passed` while S4 is out of its kit, so krn-221 can never pass while that holds. D-T19-2's verification needs "`krn-221.conformance-kits` passes, with every landed part's report passed" (DEFERRALS line 103), and T106's AC2 needs "every C0 conformance kit … passes". Once T88, T89, T92 and T97 land their kits, `platform` would be the last part holding krn-221 at not-run.
- **Its source.** This is not created by the cut. It comes from T85's own "S0–S2" against testkit's rule that a part outside the map takes S0–S4 (ADR-101:36). The spec's kit rule (§2.3) binds only the 40-part map, and `deployment` is outside it (§2.2's Amendment 1 paragraph).
- **What the draft does.** It keeps the ruled scope, S0–S2 with no S4, and records the residual as a kind-D `DEFERRALS.md` row at close (deliverable 9), unblocked by the coordinator's ruling before T106, with REC.2 as the fallback.
- **The options:**
  - **(a) Recommended: add S4 to T85a.** This needs about 40 to 70 more raw lines, still under the about 790 read budget. Exact text:
    - replace deliverable 1's "**S4 is not in the kit**" bullet with: "- **S4.** `knobs` holds a knob case for each top-level key of `kit.config`, observed through T85's public exports (for example `validate`'s report or `status`) at two values whose observations differ, and `limits` holds a limit case for each numeric limit key whose trip T85's code shows. Every key has a case, since testkit fails one with none (`kit.ts:584–589`). The ADR lists each key with its case.";
    - in AC1, read "each knob and limit passes in S4, and the report's summary is `passed`" for the S4 clauses, and "krn-221's details read `platform` passed" for "`skipped`";
    - drop deliverable 9's S4 row, AC7's "and for S4's reading (deliverable 9)", and AC9's second and third bullets' S4 wording.

    REQ-PLAT-407 (T19's) asks a falsifiable effect test of every configurable knob, which `deployment`'s profile has (its run and maintenance limits).
  - **(b) As drafted:** S4 stays out, and the row routes it to the coordinator before T106.
  - **(c)** A `STAGE_TABLE` row for `platform` (S0–S3). This is a testkit change (0.11.0, `KIT_VERSION`, sized breaking; chain notes, T18) that departs from ADR-101:36, and it is not recommended.

### 2. The packed-tarball S2 loop

**Rule.** This is T72's, T74's and T82c's landed offline form:
- `contracts` and `deployment` are packed with the toolchain's pnpm under a temporary `HOME` and `XDG_*` directories inside the box, and each tarball is extracted into a fresh `node_modules/@heniochos/<name>`;
- `contracts`' runtime closure (`typebox`) is linked by realpath from the worktree's install, with no installer run and nothing fetched. `deployment` has no third-party runtime (row 59's `third_party_runtime` is empty);
- `node_modules/@heniochos` holds exactly the two;
- a hand-rolled loop script runs in plain Node with type stripping, as T74's runs its `.ts` example. It drives the supervisor over T85's fake modules copied in: validate, start order, status, custody loss to `degraded`, drain. Its JSON is compared;
- the box is removed after.

**Evidence:**
- `packages/ledger/test/packed.test.ts:23–83`: the box, the env with `HOME` and `XDG_*` under the box (:26–34), `install` (:35–48), and the `typebox` realpath link (:55–57);
- `packages/authority/test/packed.test.ts`: the example copied and run with `--disable-warning=ExperimentalWarning`, and `node_modules/@heniochos` held to exactly the installed names;
- `tooling/test/mcp-packed.test.mjs:1–8`: the closure roots linked by realpath, "with no installer run, so nothing is fetched (T72's and T74's form)", and the kit's `memory.ts` copied into the box (:163);
- chain notes, T82c: "Form (a): the tarballs are extracted, with `typebox` and `@modelcontextprotocol/client` linked by realpath."

The contract allows one branch, recorded in the ADR: if a T85 fake imports another first-party package, such as testkit, that package's tarball is installed beside them in the same way.

### 3. The example

**Recommendation: keep it.** T85a lands `examples/deployment/local.ts` and flips the `platform` row to landed. Evidence:
- **ADR-049:15.** "`example` stays empty until the part's ticket lands it. That ticket then fills in the path and the packages it actually imports." The `platform` row (`examples/index.csv` line 20) reads `planned; deployment sits outside the 40-part map (Amendment 1)`.
- **R9 and dx-150.** R9 reads a planned row not-run `example-not-landed` (`examples.mjs:126–129`), and `dx-150` passes only when every required part's example passed (:150–152). D-T8-2's "unblocked by" is "each C0 part ticket (its example), then T121". REQ-DX-150 (T8's) asks every non-composition part for an install-and-use example that "becomes the part's documentation example".
- **krn-221's plan.** It seals a digest-bound plan only from an indexed, kernel-free example. Without one it records `plan-without-example` (`standalone.mjs:462–491`). REQ-PLAT-406 (T19's) asks "every standalone part" for that plan, and row 59 makes `deployment` `standalone`.
- **arch-901** reads only the standalone-required C0 parts (`standalone.mjs:651`), so it is unaffected either way.
- **Precedent.** `egress`, the other C0 `standalone` part (row 19), landed its example (`examples/index.csv` line 11, T59). The rows kept planned (tools, context and instructions: T69, T76 and T81a) are next-adoption-tier parts, whose `dx-150` routing the coordinator holds "across tools, context and instructions" (T81a contract, deliverable 5, citing T81a ruling 0, point 2). `platform` is not on that list.
- **No owner.** No later contract names `platform`'s example (a grep of every ticket at d57f0ea).
- **Its constraints**, all in the contract:
  - it exports `adopt(seams)` (ADR-100; `example-run.mjs:250–262`);
  - it is compiled strict with `types: []`, so it has no `node:` modules (`example-run.mjs:24–35`);
  - its own in-memory ports stay inside `examples/deployment/` (`examples.mjs:23–47`; S1 over the example in the kit run, `standalone.mjs:419–431`);
  - the row's `packages` equals its imports (`examples.mjs:96–106`).

  About 60 to 85 raw lines.

**If the coordinator drops it** (T81a's form): the row stays planned, R9 reads `example-not-landed`, krn-221 reads `plan-without-example`, and `platform` joins the coordinator's `dx-150` routing with D-T8-2. The contract's Notes say this, and deliverable 4 is its weakest seam.

### 4. The docs page and the template

**The docs page** is `packages/deployment/README.md`, in T81a's form (deliverable 5, AC4):
- an adoption section that shows `test/adopter.ts` as it is, run in the docs test against the kit's fixtures, which is T85 AC4's "snippets run against the kit's fixtures";
- a ports section held to `api/index.api.json`;
- the indexed example named by its path, its imports held to its row (authority's `docs.test.ts` form);
- BM-STATUS-01 layer words on every claim, none of the last four at C0, and the owed legs named;
- no deployment legal scope, since HUMAN-H10 withholds deployment-scope claims (marker file `133_HUMAN-H10__obs-l6-003.md`, "Withheld until done: any publication; deployment-scope claims");
- the neutral phrase (Q-61), the glossary lint (`lint.mjs:106–146`) and `scanPublishedText` (ADR-092; `project-licence.mjs:18–30`, :88–99, which reads each package `README.md`).

**The template** is `packages/deployment/topology-transcript.md` (deliverable 6, AC5):
- the five sections REQ-PLAT-324 and §13.4's "Topologies" name: installation, fault, recovery, erasure and restore;
- a cell per promised platform, each recording what L5 §8's live-executed step names (L5:400: the raw transcript, versions and digests, environment, N and timing variance);
- an unverified-cells list (REQ-PLAT-324; L5:401);
- reported `release-gate`, filled only at the first operator-approved release gate (REQ-ARCH-1210; §3.6's Release list names REQ-PLAT-324), with no cell filled.

AC5 keeps T85's tag, *(agentic · layer: engineered)*, which is REQ-PLAT-324's layer. Its release row goes to `DEFERRALS.md` at close in D-T1-3's form (AC7).

**Point (minor).** The template's path, and its being kept out of `files`, are the drafter's choice. `docs/` is the alternative, if the coordinator wants it beside the other published docs for DOC.3.

### 5. Host safety

**Rule** (deliverable 7, AC6):
- no module of the kit's closure, the adopter, the example, the packed loop's script or T85a's tests calls `homedir()` or `userInfo()`, reads `HOME`, `USERPROFILE` or `XDG_*`, or uses a `~` path;
- the layout comes from T85's injected home, a fixed literal, and its injected platform;
- the packed loop runs with `HOME` and `XDG_*` inside its box (T72's and T74's env);
- a test holds it: a source scan, plus the fake filesystem's census (T85 AC3's) showing only paths under the injected home, and a `homedir()` mutant in the adopter fails it.

**Evidence:**
- S2's plain-library check traps `process.env` reads only while the construction runs (`adoption.ts:1–16`), and does not see `node:os`'s `homedir()`. So a static scan is needed.
- R9's compile has no Node types (`example-run.mjs:24–35`), so the example cannot reach `node:os` at all.
- Chain notes, T69: the host-safety incident, a `cd` to the home directory and an `npx` install there. The contract's hints carry the rules that followed it.

## Notes for later contracts and DEFERRALS

See `ledger-lines.md` §6 and §7:
- no later contract names T85 as the source of the kit, the docs page, the template or REQ-PLAT-324, so only T85 needs a note;
- no DEFERRALS row needs a note at insert.

The one later contract touched in substance is T106's AC2, by question 1's point, and only under option (b).

## Validator run

`check-build-memory.sh` ran over a fresh `mktemp -d` copy under the scratch directory, built from `git archive d57f0ea`, with `TMPDIR` and `--json` inside the scratch directory. No `git init`, so the history-mode checks did not run.
- **Baseline** (d57f0ea as is): 0 violations, 29 warnings, exactly `accepted-warnings.txt`'s 29 lines.
- **With the drafts** (the contract, the chain row, the Plan extensions line and T85's note, with the dates filled from the clock): 0 violations, 31 warnings. The two new warnings are exactly the lines in `ledger-lines.md` §8.
- **Plus the PHASE LOG line and the CURRENT STATE edit:** 0 violations, and one more warning, `ledger: LEDGER nextTicket 'T85a' is not the lowest chain row that has not landed ('T85'; …)`. That is expected in a d57f0ea tree, where T85 has not landed. It does not arise at T85's landing, where T85's `done` entry precedes this line. The PHASE LOG entry measured 1,622 bytes with sample values, under the 2 KiB entry limit.

The copy was deleted afterwards, with the rest of the scratch directory.

## Points for the coordinator, in order

1. **S4 for `platform`** (question 1): option (a) is recommended, with its exact text above; (b) is drafted.
2. **The example** (question 3): kept, as recommended. Dropping it is a one-paragraph change, described in the contract's Notes.
3. **The template's path** (question 4): `packages/deployment/topology-transcript.md`, outside `files`.
4. **The review directory's date and `<review outcome>`** in the Plan extensions and PHASE LOG lines are the coordinator's to fill.

## Revision 2 (review round 1; T85a rulings 0 and 1)

Revised on T85a ruling 1 (`2026-11-27-T85a-ruling-1.txt`, SHA256 `a7924fd98aad43e3797f23935b72375ea16471b4868dc6e64bc6fb902131171f`), with ruling 0 (`2026-11-27-T85a-ruling-0.txt`, SHA256 `4345a188e4766dcc129dab862f7de2ab289871e5c43de43c79c47e2b06f18f0b`) and the review (`review-1.md`, SHA256 `ef4290a0371d2e3b54bbaf15fb6b793600f217f0efaf9326e352aceb0220c309`), all re-hashed before reading. T85 has landed at a09ec62 (PR #103). The contract now cites a09ec62.
- Outside `packages/deployment/`, T85 changed only its ADR and records, `pnpm-lock.yaml`, `tooling/release-age/lock-times.json` and `tooling/test/deployment-graph.test.mjs`. So every other code line cited is unchanged from d57f0ea.
- The contract was rewritten in place. The sections above this one describe revision 1, and where they differ, this section governs.

**Ruling 0's line changes,** as the reviewer listed them:
- **The budget.** It is 600, set by ruling 1's decision 4, which supersedes ruling 0's "450 plus S4". See finding 8 below.
- **The stages.** "S0–S2" becomes "S0–S4" in the Goal, deliverable 1, AC1, the Notes' Kit line and the ledger lines. The Goal and AC9 say that T85's contract named S0–S2, and that S4 is added so that the part can read passed.
- **Load** cites T85a rulings 0 and 1 by path and SHA256.
- **S4** is in deliverable 1, as finding 1 sets it out. Deliverable 9's S4 row, the S4 item in Out of scope, AC7's S4 clause and AC9's S4-absence bullets are dropped.
- **The example** is kept (point 2). The drop paragraph stays in Notes only as the size fallback.
- **The template's path** cites point 3.
- **AC9** cites ruling 0 and records the change from S0–S2 to S0–S4.
- **ledger-lines.md:**
  - the Plan extensions and PHASE LOG lines carry S4 and drop the S4 deferral;
  - the PHASE LOG line was re-measured at 1,571 bytes;
  - T85's note reads "(S0–S2, with `construct` for S2's plain-library check; S0–S4 in T85a, by its ruling 0)".

**T85's landed names** replace the placeholders. Deliverable 1, its construction:
- `construct` is `createDeploymentSupervisor`, over `DeploymentConfig` `{ deployment }` and `fakeDeployment(...).deps`. The deps' members are host, custody, store, engine and the stepped clock, all at the top level;
- T85 throws its own typed refusals, `config_invalid` at `["config"]` and `seam_missing` at `["deps", <seam>]` (`supervisor.test.ts:262–283`). So revision 1's wrapper for a refusal returned as a value is gone;
- `required` is `config: ["deployment"]` and `seams: ["host", "custody", "store", "engine"]`. `clock` is optional and is listed in the ADR.

The other names:
- **The adopter** and the packed loop use `fakeDeployment`, `LOCAL_PROFILE` and the `log`, `ready` and `live` members.
- **The census** is `fsCensus`, and the optional preload is `test/fixtures/deny-ambient.mjs`.
- **What T85 did not write.** It wrote no README, so the docs page is created here. It has no `no-network` module, so that hint now says so.

**The findings:**
1. **S4 (blocking).** The reviewer's text is applied word for word as deliverable 1's S4 bullet, and the stop-rule case is added. Two readings of T85 as landed are added after it, for the worker to re-confirm and the ADR to record:
   - `DeploymentConfig`'s one key is `deployment`, which `validate`'s report carries, so there is one knob case;
   - `activeRuns` and `gcBatch` are profile members, admitted and handed to the engine (`EngineStart.limits`), and the gate trips no load against them. So no `limits.<key>` case is expected.

   AC1 now reads S0 to S4 passed, `platform` passed, and each case failing `knob-inert` against an ignoring construction.
2. **The host-safety scan (blocking).**
   - The reviewer's two sentences are applied word for word in deliverable 7's test bullets and in AC6.
   - His environment clause is applied in deliverable 3's packing bullet ("in a fresh environment of `PATH`, `HOME`, the four `XDG_*` variables and `npm_config_update_notifier` only, never a copy of `process.env` (T72's `packed.test.ts:26–34`)").
   - AC6 also says the loop runs in that fresh environment.
   - The census check is now `fsCensus` rooted at `/`, which records no path outside the injected home.
3. **The kit test's summary.** The reviewer's clause is applied in deliverable 1's kit-test bullet and in AC1. The summary reads `passed`, now that S4 is in the kit.
4. **AC1's krn-221 wording.** Applied word for word.
5. **R9's word.** AC3, AC10 and deliverable 4 read "`platform` `pass`" (`example-run.mjs:260`). The example is now `examples/platform/local.ts` (ruling 1, decision 3; `examples/index.csv` lines 4 and 9), with row part `platform`, everywhere in the contract and the ledger lines.
6. **The TypeScript fakes in the packed box.**
   - The reviewer's sentences are applied, with one change the landed code forces: "imports only `@heniochos/*` entries and `node:` built-ins". At a09ec62, `fakes.ts` imports `node:fs` and `node:module` for `fsCensus`, as well as `@heniochos/*` names. Both copied modules are otherwise erasable TypeScript with no relative import.
   - `fakes.ts` imports testkit's `steppedClock`, so the box installs `contracts`, `deployment` and `testkit`, and `node_modules/@heniochos` holds exactly those three (deliverable 3, AC2). testkit adds no third-party runtime: its only dependency is the `contracts` peer.
   - The matching stop-rule case is added.
7. **The template.** "and none of the docs test's refused phrases" is added to the template's test, and AC5 holds it.
8. **The budget** is 600, read at up to 1.75 times as about 1,050 (ruling 1, decision 4).
   - The Size note gives this contract's own figures, about 565 to 760, as a floor. It cites T81a's and T82c's landed per-file counts (`docs/build/pr/T81a.md:146–157`, `docs/build/pr/T82c.md:97–104`), which I verified at a09ec62.
   - The plan check sizes each file against those counts, and the example stays the first cut.
9. **The real-home binding** cites D-T85-3, opened at T85's close, in place of the plan check's line. It appears in Load, deliverables 5 and 7, Out of scope, AC9, the Notes' ADR consumers, and the Plan extensions line.

**Validator run** (revision 2). It ran on a fresh `mktemp -d` copy under the scratch directory, built from `git archive a09ec62`, with `TMPDIR` and `--json` inside the scratch directory. The copy was deleted afterwards.
- **Baseline at a09ec62:** 0 violations and 29 warnings, identical to `accepted-warnings.txt`.
- **With the drafts:** the contract, the chain row, the Plan extensions line, T85's note and the PHASE LOG line (1,602 bytes with sample fills), with the CURRENT STATE edit left out. 0 violations and 32 warnings:
  - the 29;
  - exactly T85a's two drafted `reqindex` lines, word for word;
  - `ledger: LEDGER nextTicket 'T86' is not the lowest chain row that has not landed ('T85a'; …)`, which the omitted CURRENT STATE edit clears.
- **With the CURRENT STATE edit as well,** as a check: 0 violations and 31 warnings, the 29 plus exactly the two `reqindex` lines.

**Points for the coordinator:** none required.
- The `limits.<key>` reading (no case expected) is settled from T85's code. The worker re-confirms it, and the ADR records it.
- Installing `testkit` in the box follows from `fakes.ts`, as landed.

## Revision 3 (review round 2; T85a ruling 2)

Applied on T85a ruling 2 (`2026-11-27-T85a-ruling-2.txt`, SHA256 `d0a8240449da5624c0a3c9ec490e0ad5884c9fb679c2f035cdc3084ed504e5f1`), with `review-2.md` (SHA256 `0f86e3457a682ce7947d753ec03b84426f7c2199de8d4b8d589a5fd8a0e9680c`). Both were re-hashed before reading. Each edit uses the reviewer's exact text, applied as single-match string replacements, and nothing else changed. Line numbers are those of revision 2, which matched the review's.

1. **Finding 1 (blocking): T85's AC6 has no REQ-PLAT-324 row.**
   - Contract L393 (AC7's lead) now reads "AC7 — T85 AC6 (moved), its row for REQ-PLAT-325's CI-11a kit stage, and T85 AC5 (moved), its `release-gate` report of REQ-PLAT-324. These are …". The rest of the line is unchanged.
   - Contract L322 (deliverable 9's move record) now reads "T85's deliverable 4, AC4, AC5 (with REQ-PLAT-324's `release-gate` report), and AC6's row for REQ-PLAT-325's CI-11a kit stage, with REQ-PLAT-324 whole …".
   - `ledger-lines.md` L20, the Plan extensions line: "T85a takes T85's deliverable 4, AC4, AC5 (with REQ-PLAT-324's `release-gate` report), and AC6's row for REQ-PLAT-325's CI-11a kit stage:".
   - `ledger-lines.md` L28, the PHASE LOG line: "T85's deliverable 4, AC4, AC5 (REQ-PLAT-324's release-gate report) and AC6's REQ-PLAT-325 CI-11a row move with it".
   - `ledger-lines.md` L45, T85's note: "AC4 and AC5, with REQ-PLAT-324 reported `release-gate`; and AC6's row for REQ-PLAT-325 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1)."
2. **Finding 2: the host-safety scan.**
   - Contract L288 (deliverable 7) and L386 (AC6) now read "no `homedir` or `userInfo` identifier, no `process.env` reference, and no string or template literal that starts with `~`". L386's former wording was "starting `~`", and the reviewer's full phrase replaces it.
   - **Placement.** The review gives no line for "Every child the test starts (`pnpm pack`, `tar` and the loop) is given that fresh environment as its `env` option, as T82c's are." It is placed:
     - in deliverable 3, as a new sub-bullet directly after the fresh-environment packing sub-bullet (now L205);
     - in AC6, as a new bullet directly after "The packed loop runs in that fresh environment, never a copy of `process.env`." (now L390).
   - L291, the `deny-ambient.mjs` bullet in deliverable 7, is deleted. Load's line naming the preload as something T85 landed (L51) is not L291, so it stays.
3. **Finding 3: the size precedent and the example cut.**
   - At the end of L507, appended: "T85 ran about 77% over: about 1,830 against its plan check's 1,035 after the cut (`docs/build/pr/T85.md:107`)."
   - At the end of L509, appended: "A ruling that cuts deliverable 4 also restates AC1's plan clause (`plan-without-example`), AC3 and AC4's example clause."
4. **Finding 4: the template's promised platforms.** L274 now reads "… each with a cell per promised platform (for the local topology, macOS and Linux: L5:126's AC-A1 and T85's `C0_PLATFORMS`)."
5. **Finding 5: three accuracy fixes.**
   - L147: "T45" becomes "T35 (its `model-aisdk` entry, T45)".
   - L198: "Every port it supplies is a member of the public `DeploymentDeps`, and the docs page lists them."
   - L170: the second sentence becomes "An event of X1's `deployment.*` kinds would fail S3 `event-outside-namespace`."

**One stale figure, left as the ruling requires.** `ledger-lines.md` §3's prose still says the PHASE LOG line is "1,571 bytes". With finding 1's text it now measures 1,590 bytes as written, and 1,636 with sample fills, still under 2,048. Ruling 2 allows only the reviewer's edits, so the coordinator may correct the figure at commit.

**Validator run** (revision 3). It ran on a fresh `mktemp -d` copy under the scratch directory, built from `git archive a09ec62`, with `TMPDIR` and `--json` inside the scratch directory. The copy was deleted afterwards.
- **Baseline at a09ec62:** 0 violations and 29 warnings, identical to `accepted-warnings.txt`.
- **With the final drafts:** the contract, the chain row, the Plan extensions line, T85's note, the PHASE LOG line (1,636 bytes with sample fills) and the CURRENT STATE edit. 0 violations and 31 warnings: the 29, plus exactly T85a's two `reqindex` lines, word for word, by diff.
