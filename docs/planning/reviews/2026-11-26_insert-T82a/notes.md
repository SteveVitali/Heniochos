# T82a insert: drafter's notes

- **Drafter:** the T82a insert drafter, Claude Code `general-purpose` subagent, model `claude-opus-5-5`, effort `xhigh`, in a fresh context. Started 2026-11-26T08:29:12Z; these notes were written at 2026-11-26T08:52Z (from `date -u`).
- **Fixed commit:** 3afea01 (T81a's close). Every repository read was `git -C /Users/stevenvitali/Heniochos show 3afea01:<path>`, `ls-tree` or `grep` at that commit. Nothing in the build worktree was read or run.
- **Inputs, hashes checked before reading:**
  - START `2026-11-26-T82a-drafter-start.txt`: `ce11e8ac4da6166b6fc5518d7a5e2f257a0c86074ea37af2a30964e370a4a0d5`;
  - `T82-plan-check.md`: `7a9c12f99717e8bd374a1ed66c490f036e7f8d2cfbf6f5445e18c778234b3ffe`;
  - `2026-11-26-T82-ruling-1.txt`: `a6fd158e6540a05cc6e1971ff3f38aca1c242a3f56ca82ed2021b61175a915cc`;
  - all three matched. The spec at 3afea01 hashed `116c9cc4…fb36`, the manifest's Identity pin.

## 1. Choices

- **ID, file and slug.** `T82a`, chain sequence `83a`, file `083a_T82a__macos-sessions-and-tools-mcp-kit.md`. The validator's grammar accepts it (`check-build-memory.sh:379–380`: `^[0-9]{2,3}[a-z]?_<ID>__[a-z0-9-]+\.md$`, with `T82a` matching `[A-Z]+[0-9]*[A-Z]*[a-z]?`), and the scratch run raised no filename or manifest violation.
- **Phase:** `1a · harness`, as T82's.
- **Budget:** 800 changed lines excluding generated files and fixtures, read at up to 1.75 times (about 1,400). See section 4.
- **Deliverables:**
  1. the backend session;
  2. the core's pass-through;
  3. the real-sandbox test (T82 AC5's real-sandbox clauses);
  4. the `tools-mcp` kit (T82 D7, AC7's kit clause);
  5. krn-221's satellite kits;
  6. the packed-tarball install and loop (AC7's "from packed tarballs");
  7. the seam and the stop rule;
  8. records.
- **ACs:** AC1 to AC11, plus the universal phase-gate AC. Their layers follow T81a's and T78a's: the deliverable ACs `fixture-verified`, the leg closures and the ADR `engineered`, and the style-gate clause in AC11 in T81a's words.
- **Cite, don't copy.** Each moved item is cited as `T82 deliverable n (moved)` or `T82 ACn (moved)`. T82's design (the seam's shape, the transport, the refusal codes) is never restated, and every name of it is deferred to T82's ADR, re-confirmed at build time (START, "The seam").
- **The seam rule** is written into deliverable 7 and AC7: no `contracts` surface, no `tools` or `tools-mcp` `src` behaviour, and no body, schema or kind table. A need for any of them is a stop.

## 2. The four questions

### Q1. The backend session

**Rule.** The macOS backend's handle serves T82's seam (start, stdin write, streamed stdout and stderr, exit, kill) through `spawn.ts`'s one start path:
- `SANDBOX_EXEC` by its fixed path, `-p <rendered profile> -- <argv>`, no shell, with stdin `pipe`;
- the same checks, in the same order and with the same codes, as `exec`, factored so they cannot drift;
- the handle's own rendered profile;
- the fence registry's `starting`, `started` and `exited` rows, so a takeover's fence kills a live session;
- bounded streaming;
- teardown by group kill at the leader's exit, on kill, abort, time bound, `close()` and fence stop.

The static test is extended in its own commit, never loosened. The session also passes through the sandbox core's handle behind every check `exec` passes there (deliverable 2).

**Evidence (3afea01):**
- `packages/sandbox/src/macos/spawn.ts:57–127`: `runSandboxed` spawns with `stdio: ["ignore", "pipe", "pipe"]` (:65) and buffers each stream to `OUTPUT_LIMIT` until `close` (:67–76, :109–125). So no current path can host a stdio server, which is the plan check's finding 1.
- Group kill and drain at the leader's exit: :100–108.
- `packages/sandbox/test/macos/static.test.ts`:
  - :35–120 hold `spawn.ts` as the only `node:child_process` importer, with only `spawn` and `execFile`, only `SANDBOX_EXEC` and `PROCESS_TABLE` by fixed path, and `shell: false`;
  - :172–178 assert exactly two `runSandboxed(` calls in `backend.ts` and the spawn form. So a session's start site must be named there, which is why the extension is its own commit (BM-TEST-01);
  - :186–226 hold the mutation cases.
- `backend.ts:385–460` (the checks), :462–481 (the registry rows around the spawn), :719–756 (`setup` and `resume` render the profile and return the handle).
- `fence.ts:3–17`: the registry's three rows, and the stop that kills a previous generation's live groups. A session that writes the same rows is fenced like a command.
- The core's checks:
  - `packages/sandbox/src/sandbox.ts:413–501`: `authorized`, `guarded`, `secretFree` and `exec`'s pre-checks;
  - `sandbox.ts` header: "every command needs the caller's `Authorization`";
  - `SandboxHandle.start` is refused, and `FEATURES.start` is "background processes are a later slice" (:182–188, :536);
  - `provider.ts:64–65` and `contracts/src/compute/seams.ts:43` both keep background processes a later slice;
  - REQ-SEC-500 lists "background start" among the seam's operations, with later slices at C1.

  So the session is held distinct from REQ-SEC-500's background start, and a reading that merges them is a stop.
- The macOS `src` import rule (`test/macos/surface.test.ts:38–44`) limits a `src/macos/` module to `@heniochos/contracts` entries, `node:` built-ins, `./x.js` and four core modules. It shapes where shared code can live.

**Point for the coordinator:** see section 6, points 1 and 2.

### Q2. The S2 stage's home, and krn-221

**Rule.** The S2 stage lives in `packages/tools-mcp/test/kit.ts`, a `StandaloneKit` with `part: "tools"`. It is the satellite member's module of the `tools` part's kit, with its own S2 to S4: S3 holds construction refusals and the T82 cases that run in memory, and S4 one knob per configuration key. The adopter is in `test/adopter.ts`, and an in-memory session stand-in keeps the kit's child process-free. krn-221 runs every member's `test/kit.ts` of a part. A part passes only when every member kit passes. A one-kit part's details entry is unchanged. No `tools` → `tools-mcp` edge is added.

**Evidence (3afea01):**
- REQ-KRN-405 (spec line 2808): "the `tools` part depends on `contracts` only … the part's conformance kit runs that loop without the kernel or `compose`", fixture-verified, LV-11 CI · G1 · CI-11a (kit stage S2). Its Appendix A row (line 5905) is G-LIVE-1, CI-11a.
- §9.3 "Standalone adoption": satellites `tools-mcp` (DOC-026). §2.3 "Live witnesses": a part LV-09 never loads closes its standalone-adoption rows on LV-11 through its kit's S2.
- `package-graph.csv` row 26 (`tools`: deps `contracts`) and row 27 (`tools-mcp`: part `tools`, satellite, deps `tools;contracts`, third-party `@modelcontextprotocol/client`). So `tools` can never import its satellite.
- `tooling/kits/standalone.mjs`:
  - `partsOf` (:65–74) groups members by their graph row's `part`, so `tools-mcp` is a member of `tools`;
  - krn-221's `kitFile` (:414) takes the first member's `test/kit.ts`, so with `packages/tools/test/kit.ts` present, a `packages/tools-mcp/test/kit.ts` would never run. That is the plan check's finding 3;
  - `runKit` (:270–324) already runs S0 over all members, and `allowedPackages` (:184–200) already admits every member, so a satellite kit's S2 probe admits `tools` and `tools-mcp`;
  - `subjectOf` (:231–244) gives every member kit the core member's version and one digest over all members' `dist`.
- Precedent: `packages/model-aisdk/test/kit.ts:1–2`, "The model part's conformance kit … lives in the satellite because only `model-aisdk` reaches both C0 backends (`model` cannot depend on its satellite)". Today it is the only `model` kit, so `:414`'s first-found rule is enough there. `documents-yaml` is the same case for `documents` (`examples/index.csv` line 4).
- `tools`' plan is `kit()`, S0–S4 (`packages/testkit/src/conformance.ts`, `STAGE_TABLE`). `runStandalone` passes a report only when every required stage passed (`kit.ts:478–560`). So a satellite kit with S2 alone would report S3 and S4 not-run and turn krn-221 `kit-not-run`. Hence S3 and S4 in the satellite kit.
- testkit's `knobStage` fails a `kit.config` key with no case (`kit.ts:408–411`).
- arch-901's `standaloneSetCheck` reads only `STANDALONE_REQUIRED` C0 parts (`standalone.mjs:483`), and `tools` is `NEXT_ADOPTION_TIER`. R9 (`tooling/graph/examples.mjs:126–129`) reads the planned `tools` row (`examples/index.csv` line 15) as `example-not-landed`. Neither treats a satellite separately; both are unchanged.
- The readers of krn-221's details shape: `tooling/test/standalone.test.mjs:79–132`, and the docs tests of `compose`, `documents-yaml` and `testkit`, which name `krn-221.conformance-kits` (`git grep` at 3afea01). Hence the rule that a one-kit part's entry is unchanged.
- T69's `tools` kit (`packages/tools/test/kit.ts`) adopts over the bare loop's `ExecHandle` (`adopter.ts`). The loop's seams have no session seam, so the S2 stage needs a session source: an in-memory stand-in beside the loop's handle.

**Points for the coordinator:** section 6, point 4.

### Q3. The packed-tarball install

**Rule.** T1's harness has no offline form for a third-party closure. This ticket adds a seeded offline install, as a new function or an option that defaults to today's behaviour, under these rules:
- the closure is exactly the lock's resolutions;
- it is seeded only from the worktree's own install (installed copies or `.pnpm-store` entries), never fetched;
- it runs with `--offline`, lifecycle scripts off by explicit flag, and the registry at a closed loopback port;
- it never writes to the worktree's store, cache or `node_modules`;
- it adds no package, version, lockfile key or licence.

`emptyCacheInstall`, `installMatrix`, `packAll` and `pack.test.mjs` are unchanged. If no offline form works, the worker stops.

**Evidence (3afea01):**
- `tooling/pack/harness.mjs`:
  - `emptyCacheInstall` (:113–179) makes a fresh `store`, `cache`, `config` and HOME (:115–123), lists each artifact as `file:` (:125–132), and runs `install` with `--store-dir=<empty store>` (:150) and `--offline` by default (:114, :151). A third-party dependency therefore has nothing to resolve from;
  - it passes no lifecycle-script flag of its own (:147–151);
  - the CLI's `--online` switch (:234) is the only networked form.
- `tooling/test/pack.test.mjs:18–48`: the harness is tested only on two template packages with no dependency.
- `packages/contracts/package.json` at 3afea01: `"dependencies": {"typebox": "1.4.4"}`. So the gap already covers `contracts`, not only the satellite.
- `pnpm-workspace.yaml`:
  - `ignoreScripts: true` (SD-174), which a box installed with `--ignore-workspace` and empty config does not inherit;
  - `minimumReleaseAge: 10080` with an empty exclude list;
  - `storeDir: .pnpm-store` and `cacheDir: .pnpm-cache`, inside the checkout. So a seed exists locally, with no fetch.
- Chain notes:
  - T14: "never fetch to make a fixture";
  - T15: workspace install isolation (ADR-088);
  - T16: licences;
  - T27: "Adopt only the exact version `package-graph.csv` pins … re-record `lock-times.json` and classify the licence with T16's tooling";
  - T64a: a worker that changes the lockfile stops for `record-lock-times.mjs`.

  The seeded install uses only versions T82 already admitted (plan check: client 2.4.0, published 2026-10-23, Apache-2.0, five lock keys, with `lock-times` and the licence classification T82's to finish).
- D-T1-2: LV-09 (T118) runs the harness online on the operator's runner, so the empty-cache and online forms must keep their meaning.

**What is not settled from the code:**
- whether pnpm 10.32.1 and the Node lines' npm install a third-party closure offline from `file:` tarballs with overrides, or from a seeded store copy with a pinned resolution. That needs a run, which this drafter may not do;
- the npm installer's `overrides` with `file:` specs in particular.

So the contract names both forms, makes the npm cell not-run-with-reason if the no-fetch rules cannot hold for it, and puts "no offline form" on the stop rule. Point 5 in section 6.

### Q4. Host safety

**Rule.** The real-sandbox test follows T61's cases:
- per-test temp roots of fake files, with `world()`'s fake home, credential stores, Heniochos stores, keystore and admission records;
- loopback listeners the test opens itself;
- a fake keystore path, and `fakeKey` for credentials;
- `/usr/bin/sandbox-exec` at its fixed path, and binaries by absolute path, with no `npx` or package-manager exec;
- signals only to the process groups its own fence registry recorded, never by name, and a teardown that asserts each gone.

**Evidence (3afea01):**
- `packages/sandbox/test/macos/support.ts:1–5` (the rule in its header), `world()` (:70–117), `listeners` and `socketAt` (:226–253), `fakeKey` (:255).
- Chain notes, T61: "45 backend tests run the real `sandbox-exec` … per-test temp roots of fake files, loopback listeners the test opens, `fakeCredential`, … Teardown asserts every process group gone."
- `spawn.ts`'s `signalGroup` (:47–54) signals by group id only.
- Chain notes, T69: the `npx` incident, and the rules on absolute binaries, `pwd`, and no `cd` in env scripts.
- Every macOS test file imports `./no-network.js` first (`surface.test.ts` header).

## 3. The requirement-index form and its warnings

**Form A**, as T75a's, T76a's, T78a's and T81a's inserts used it:
- the generated index keeps REQ-KRN-405, REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441 at T82 (`00_MANIFEST.md` lines 1398, 1434, 2620 and 2658 at 3afea01);
- T82a stamps REQ-KRN-405 whole and the other three as parts, and T82 stamps the in-client parts.

The index is generated by a frozen, gitignored generator, so re-owning a row there would be a hand edit of a generated file (AGENTS.md rule 6). Form A needs no index change.

T82's own file keeps all four ids in its `## Requirement IDs` section, which the index assigns to T82, so it raises no warning. Its amendment note sits after `## Notes`, outside the section the check reads (`check-build-memory.sh:1209–1218`).

**The warnings.** The scratch run printed exactly these four new lines, and they go into `accepted-warnings.txt`, 24 → 28:

```
~ reqindex: ticket 083a_T82a__macos-sessions-and-tools-mcp-kit.md stamps REQ-KRN-405 but the manifest index assigns it to 'T82'
~ reqindex: ticket 083a_T82a__macos-sessions-and-tools-mcp-kit.md stamps REQ-KRN-441 but the manifest index assigns it to 'T82'
~ reqindex: ticket 083a_T82a__macos-sessions-and-tools-mcp-kit.md stamps REQ-SEC-300 but the manifest index assigns it to 'T82'
~ reqindex: ticket 083a_T82a__macos-sessions-and-tools-mcp-kit.md stamps REQ-SEC-338 but the manifest index assigns it to 'T82'
```

The contract's `## Requirement IDs` section names no other id, because the check greps every id in that section (`check-build-memory.sh:1214–1215`).

## 4. The size

- **The plan check's figures** (raw, tests included): about 230 for the backend session and about 150 for the AC5 tooling test, both inside D5's 540, and about 380 for D7's kit stage.
- **Added by this contract, or left out of the plan check:**
  - the core's pass-through and its tests (about 80);
  - the static test's extension and `LOCAL_CASES` entries (about 40);
  - krn-221's per-member run and fixture tests (about 130);
  - the seeded install (about 120) and the packed-tarball loop test (about 150);
  - the real-sandbox test's compiled profile, unenforceable case and teardown, beyond the plan check's 150 (about 80);
  - the kit's in-memory session stand-in (about 40).
- **Estimate:** about 1,100 to 1,400 raw.
- **Budget:** 800, read at 1.75 times as about 1,400, so the estimate's top is at it. This follows ruling 1's test: raw against the read budget.

  The plan check also quotes "about 4,400 with the 60% margin" against "the 2,310 limit". Earlier inserts' lines used a 40% margin. I used ruling 1's raw-against-read comparison and left the margin out of the drafted lines.
- **Fallback cut:** between deliverables 1 to 3 (the process placement) and 4 to 6 (the S2 stage), each about 600 to 700 raw.

## 5. Later contracts and deferrals

Checked at 3afea01: every ticket file from `084_T83` to `148_DOC.2`, the tail included (CAP.1 to CAP.3, GATE-ACCEPT, REC.1 to REC.3, DOC.1 to DOC.4), the HUMAN and GATE markers, and `DEFERRALS.md`. I grepped for `T82`, `tools-mcp`, the four ids and `stdio`, and read each hit's context.

| Contract or row | Names T82 or a moved item? | Note? |
|---|---|---|
| T90 (`091`) | Depends on T82; "The `tools-mcp` client: T82"; its AC4 is a fixture run "under the sandbox fake" with one stdio MCP test server | No. It names T82 for the client, which T82 keeps, and uses the sandbox fake, not the real backend's session. Chain order already puts T82a before it. |
| T106 (`110`) | Does not name T82. Its CI-11a run (deliverable 2, AC2) covers every C0 kit through krn-221, which T82a changes | Optional note drafted (ledger-lines 6a), mirroring T81a's note on the same ticket. |
| T108 (`113`, skeleton 1b) | Depends on T61, whose backend gains the session at T82a. The Linux backend must serve the same seam, or tools-mcp refuses on Linux | Note drafted (ledger-lines 6b), so the round-1b extend does not leave the seam orphaned. |
| T117 (`125`, skeleton) | "one pinned stdio MCP server"; depends on GATE-G1, after all of 1a; names no ticket for it | No. T82a's DEFERRALS rows name T117 for its parts' LV-07 legs. T81a added no T117 note for its parts either. |
| T121 (`129`, skeleton) | No T82 or moved-item text | No. T82a's DEFERRALS row names T121 for REQ-KRN-405's CI-11a leg, as D-T81a-2 does for REQ-KRN-700. |
| T83–T89, T91–T93, T95, T96, T98–T105, T107, T109–T116, T118–T120, HUMAN-H2 to -H16, GATE-G1, GATE-G2, CAP, REC, DOC | No hit | No. |
| T94 (`095`) | Names neither T82 nor `tools-mcp` | No contract note. The binding is an orphan risk, so deliverable 8 has T82a open a T94 row, or note T82's row. |
| T97 (`098`) | Runs "the local backend's five S1 probes" and the compute kit; D-T46-8 hands it the backend-run S3 cases | No contract note. T82a's session cases join `LOCAL_CASES`, and its worker notes D-T46-8 (deliverable 8). |
| D-T61-4 | The macOS backend's wiring for T64 and T94 | No change: a session uses the same recorder, guard and roots. |
| D-T61-5 | Where the backend lives once `sandbox-local` exists (T108) | T82a's worker adds a dated note: the session moves with the backend. |
| D-T69-1 to D-T69-6 | No MCP item. D-T69-2 is about the built-ins and `node:child_process` | No. |
| D-T60-2, D-T68-4, D-T80-5 (the only rows that name T82) and D-T54-2 (MCP fixture records) | Name T82 for an LV-07 condition, the MCP bridge or the admission reader's binding, all T82's; D-T54-2 names no ticket for MCP | No. |
| T61 and T69 (executed, frozen) | T61 names T82 as SD-095's consumer. T69's Out of scope and Kit line give "the `tools-mcp` … S2 kit stage" to T82 | No amendment to executed contracts, the practice at T81a. T82a's AC10 records that it lands the stage T69 names. |

## 6. Points for the coordinator

1. **Tell T82's worker now** (it is building), if the ruling allows. The session's start request must carry what `exec`'s checks read: the `Authorization`, the spawn environment, the holder generation, the working directory and a time bound, an `ExecRequest`-shaped request. Otherwise T82a cannot run the core's or the backend's checks without a `contracts` change, and its stop rule fires (deliverables 2 and 7). The same applies if T82's ADR reads the session as REQ-SEC-500's background start.
2. **The core's pass-through** (deliverable 2) goes beyond ruling 1's words, "the macOS backend's implementation". I put it in scope because without it the composition (T94) can reach a sandboxed session only through the backend's raw handle, which skips the core's authorization and guards. That would be an orphan seam the cut creates. Confirm, or route it to T94 by a `DEFERRALS.md` row and drop deliverable 2 and AC2 (about 80 lines).
3. **The LV-07 legs.** Ruling 1 keeps "AC8's LV-07 rows" at T82, and the START gives T82a "those moved rows' LV-07 legs". The draft has T82a open its own row for its parts of REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441 on LV-07 (T117), naming T82's row for the in-client parts, both closed by the same composed runs (AC9). The alternative is a dated note on T82's row only. Confirm.
4. **The kit's session source.** The draft uses a kit-local in-memory stand-in beside the loop's `ExecHandle`, so the kit's child starts no process. It records the reading against REQ-KRN-405's "with only an `ExecHandle`" in the ADR, for REC.2. The alternative is a session fake in testkit's bare loop, which is a testkit bump (breaking-sized by `KIT_VERSION`, chain notes T18). Confirm. Also, S3 may hold only the construction refusals, if every T82 case module needs the child-process stand-in.
5. **The seeded install is unproven offline.** The draft names two forms and requires the ADR to state the chosen one. It adds "no offline form" to the stop rule. If it fires, the choice is the coordinator's: the packed-tarball clause of T82's AC7 is that contract's own wording. REQ-KRN-405's row and CI-11a run the kit over the built packages, not from tarballs. Moving the clause to LV-09 or LV-13 would be a ruling.
6. **The notes.** T106's is optional, because T106 does not name T82. T108's is recommended. No other later contract needs one (section 5).
7. **The budget**, 800 read at 1.75, and the margin wording (section 4).
8. **Placeholders** in ledger-lines.md: `<date>`, `<T82 close>`, `<review outcome>` and `<day>`.

## 7. Checks run

- **`check-build-memory.sh`** on a scratch copy built with `git archive 3afea01` under `…/scratchpad/T82a-draft/check.*/repo`, with `TMPDIR` and `--json` inside that directory, in tree mode:
  - **baseline** (unchanged copy): no violations, 24 warnings, exactly the 24 lines in `accepted-warnings.txt`;
  - **with the drafts applied** (the contract file, the chain row, the Plan extensions line, the three amendment notes, the PHASE LOG line and `nextTicket: T82a`, with sample values for the placeholders): no violations, 29 warnings:
    - the four reqindex lines in section 3;
    - one `ledger` warning, "LEDGER nextTicket 'T82a' is not the lowest chain row that has not landed ('T82' …)". It arises only because T82 has not landed at 3afea01. On T82's close, where the coordinator commits the insert, T82 is landed and the warning does not arise.

  The scratch directory was deleted afterwards.
- **Byte lengths** (UTF-8, with placeholders): PHASE LOG line 1,663, about 1,760 filled, under 2 KiB; chain row 180; Plan extensions line 2,877; T82 note 3,150; T106 note 864; T108 note 1,001.
- No build, test, install or network command was run.

## 8. One process incident, recorded

At 2026-11-26T08:29:27Z, my first `git show 3afea01:docs/tickets/00_MANIFEST.md > …` wrote `manifest.md` into the scratchpad's root, `/private/tmp/claude-501/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/scratchpad/manifest.md`, not into my own `T82a-draft/` directory. Its birth time equalled its write time, so the file was new and nothing was overwritten. I moved it into `T82a-draft/` about ten seconds later, and it was deleted with that directory. No other path outside the two allowed directories was written.

## Revision 2 (review round 1)

Revised on 2026-11-26 from 09:56Z, under T82a ruling 1 (`2026-11-26-T82a-ruling-1.txt`, SHA256 `c30aaf2190d3d5c7d1739e0b7c01a77ab06f64afd76d70d5747353aaa48eec9b`) and ruling 0 (`05eba5c1f07a13018ed58aa2bb8e3323802a1531ac18ec8b0a0fec24cca04066`), on `review-1.md` (SHA256 `2ad3cf43c88feb27a10550ab4ec0fef40f9bb8272931d1d91bdb08d543fcbf87`), read in full. T82's ruling 2 (`61efaa93a71859ee42b34fd95a84ac2766bd332745848d8f82755bf7cffb0a9e`) was read for its point 5. Every cited line was re-read at 3afea01: `sandbox.ts:137`, :288–294; `provider.ts:75–80`, :200–214; `backend.ts:127–128`, :651–672; `surface.test.ts:36–37`; `semver.mjs:175–182`; `standalone.mjs:251`; `packages/ledger/test/packed.test.ts:1–58` and `packages/authority/test/packed.test.ts:1–8`; the testkit devDependency in the `package.json` of `tools`, `model-aisdk` and `documents-yaml`; and `leg-amendments-r1.csv` line 5. The earlier sections of these notes are the round-1 record and are left as they were. Where they differ from this section, this section governs.

| Finding or ruling item | What changed |
|---|---|
| Finding 1 (blocking): the unenforceable profile | Deliverable 3's "unenforceable profile" bullet takes the reviewer's text, word for word. The case is refused at `createSandbox`'s admission by the real backend's probe (a protected root inside a reachable root, then `checkProbe`'s `enforcement_unavailable`), with no handle, no `starting` row and no process. A weaker-mode extension is named as the core's refusal, not this case. The helper re-check's refusal goes through T82's client. AC3's fourth bullet takes the reviewer's text. Load adds `sandbox.ts:288–294`, `provider.ts:200–214` and the probe's `backend.ts:637–709` (:651–672). |
| Finding 2 (blocking): the core's form | Deliverable 2 gains the reviewer's "**Its form.**" bullet, word for word: `start` keeps its refusal; one new `SandboxHandle` member or exported function, named in the ADR; a typed provider return; `sandbox` 0.5.0 if the gate sizes it major, with no range moving, and the two version constants following. The stop rule gains the reviewer's sentence on T82's client taking the session on its `ExecHandle`'s object. The "changes none" list's `MACOS_CAPABILITIES` item gains ", and `backend.version`, which follows `sandbox`'s version". AC2 names the member or function. AC7's version clause and the stop rule's last item now read 0.5.0 with no range moving. AC10 records the form. Load adds `semver.mjs:175–182` and `provider.ts:75–80`. |
| Finding 3 (blocking): the offline form | "The gap" bullet gains the reviewer's sentence on T72's and T74's packed tests. Candidate (a) is now that landed form, with each third-party closure root linked by realpath from the worktree's install and no installer run, in the reviewer's words. The two installer forms are (b), a fallback only. The `--offline` and scripts-off rule applies to an installer form only. The npm cell applies under an installer form only. AC6's first bullet takes the reviewer's text. Its third bullet now reads for the linked form. AC10 and the size line follow (the form about 40 lines in the landed form, up to about 120 for a fallback). The stop on no offline form is kept (ruling 0, point 7), now "before it writes any harness change". |
| Finding 4: the testkit devDependency | The "changes none" list's `package.json` item allows a `@heniochos/testkit` `workspace:*` devDependency the kit needs, if T82 added none, with only that importer's lock entry, in the reviewer's words. The worker refreshes `lockfileSha256` as its START's lockfile rule says, and the coordinator regenerates (ruling 1, point 4). The `pnpm-lock.yaml` item and the lockfile stop case are narrowed to "beyond the testkit importer's entry". |
| Finding 5: ambient context | The reviewer's hint is added to Notes word for word. The stop rule gains the case, citing `standalone.mjs:251`, with "the probe is never changed". |
| Finding 6: the request wording | The teardown bullet now says "`request.timeoutMs`, which `ExecRequest` requires, bounds the session's whole life". The write-set bullet takes the reviewer's text. |
| Finding 7: the fake secret | The "No key material" bullet's last sentence takes the reviewer's text (bound through `deps.fingerprints`, `backend.ts:127–128`; its `secret.use` route is T82's). AC3's third bullet follows. REQ-SEC-338's part line adds "and no keystore path in the compiled profile's allow rules". |
| Finding 8: consumers | Notes' consumer list adds T90 (AC4) and T101 (INJ-01k at GATE-LIVE-0). No note for either. |
| Finding 9: corrections | `surface.test.ts:36–37` in Load and in Notes' hint. The stub's binary bullet now reads "with the toolchain's own Node directory, never the worktree root, declared as a read root in the placement input". Load's split records add T82's ruling 2 (point 5), and T82a's rulings 0 and 1. |
| Ruling 1, point 6: the operator's answer | The kit's session bullet's deferral is replaced. The adopter supplies an `ExecHandle` and an `InteractiveExec`, with no kernel and no `compose`. The bullet cites addendum 14, item 21, received 2026-11-26T09:54:22.346Z, "Read it as the compute seams (Recommended)", with the option text verbatim as the ruling quotes it, backslash-escaped quotes included, which render as quotes. The S2 bullet and AC10 follow. Beyond the listed lines, I added one sentence on the same answer to the Plan extensions line and to T82's amendment note, since T82's ADR records it too. The coordinator may drop either. |
| Ruling 0, point 1 / ruling 1, point 7: the names | The Goal, the "inserted at run time" paragraph, Load's T82 bullets and the `seams.ts` line, deliverable 1's first bullet, the Linux-backend note and the anchors line name `InteractiveExec`, `InteractiveCommand` and `InteractiveStart` in `contracts/compute/seams.ts`, `contracts` 0.32.1, re-confirmed against ADR-270. Deliverable 2's request bullet and the stop rule's first case are now re-confirm checks, since `ExecRequest` carries the authorization, environment, fence, cwd and time bound. T82's amendment note and the T108 note name `InteractiveExec`. |
| Ruling 0, point 6: the T106 note | §6a is dropped from ledger-lines.md. §6's text now says one note is proposed. The Plan extensions line and the PHASE LOG line name only T108's note. The T108 note stays §6b, so round 1's references hold. |
| Ruling 0, points 2 to 5 and 7 | Already reflected. Point 3 is AC9's own rows; point 5 the budget of 800, read at 1.75, with the fallback cut. No other line changed. |

**Byte lengths after revision** (UTF-8, with placeholders): PHASE LOG line 1,657, under 2 KiB; Plan extensions line 3,357; T82 note 3,467; T108 note 1,021; chain row 180.

**Validator, revision 2.** Ran `check-build-memory.sh` in tree mode on a fresh scratch copy built from `git -C /Users/stevenvitali/Heniochos archive 3afea01` plus the revised drafts. The copy took the contract, the chain row, the Plan extensions line, T82's note, the T108 note (no T106 note), the PHASE LOG line and `nextTicket: T82a`, with sample values for the placeholders. `TMPDIR` and `--json` were inside it.
- Exit 0, no violations, 29 warnings.
- Against `accepted-warnings.txt`, the new lines are exactly the four reqindex lines of section 3, plus the expected `ledger` warning, "LEDGER nextTicket 'T82a' is not the lowest chain row that has not landed ('T82' …)". That warning arises only because T82 has not landed at 3afea01.
- The scratch directory was deleted afterwards.

## Revision 3 (review round 2)

Revised on 2026-11-26 from 10:24Z, under T82a ruling 2 (`2026-11-26-T82a-ruling-2.txt`, SHA256 `0ccabe8a6f2591a191f9150e0bbba08bedde453e8dae2460d1e172d1f594a028`), on `review-2.md` (SHA256 `633aa209545ab855653bae15a2e6d370848c99e6a52f0711c9cee8b7e935b03a`), read in full. Findings 1 to 6 are applied word for word, at the lines the reviewer names. Nothing else is changed. The line numbers below are the contract's, after the edits; none moved, because every edit stays inside its line.

| Finding | Line and change | Placement |
|---|---|---|
| 1 (blocking) | L288: "`pnpm-lock.yaml`, or the three bounds;" → "`pnpm-lock.yaml` beyond the testkit importer's entry (deliverable 7), or the three bounds;". L289: "other than `static.test.ts`'s extension;" → "other than `static.test.ts`'s extension and the new session cases and helpers in `cases.ts` and `support.ts`, with no existing case changed;". | As named. |
| 2 | L301 (AC8): after "fires ADR-267's revisit trigger, and the run ledger records it." added "A kit child or krn-221 past its cap is a timeout, rerun once and load-attributed, as at T81a; no bound is raised here." | The reviewer named no line; the quoted sentence is on L301. |
| 3 | L155 (D5's second bullet): appended "The whole-tree case's message (`failedCases`, `standalone.test.mjs:49–55`) names a member kit's failed cases and its cause too." | As named. |
| 4 | L140: appended "The test's own process dials nothing: before its other imports it replaces the connecting entry points as `packages/sandbox/test/macos/no-network.ts` does, keeping `net.createServer` for its listeners." L121: after "teardown that asserts every process group gone" added ", signalling only the groups its fence registry recorded". | Both as named; L140's sentence is at the end of the Host safety bullet. |
| 5 | L338, L339 and L340: each reviewer clause appended before the closing ")", after the existing AC list ("; T82 holds …"). | As named. The clauses add no requirement id, so the reqindex check is unchanged. |
| 6 | L103: "T1 (SD-006, SD-174; ADR-006, ADR-010: …)" and "T15 (SD-013; ADR-087, ADR-088: …)", with each description kept. "SD-001, SD-004, SD-006, SD-174 (T1)" and "SD-013 (T15)". "SD-176 (T10)" added to L362, after T3's entry. L85: `whole-tree.mjs` ":9" → ":10". L126: after "no credential in the argv or the environment" added ", no name in both the allowlist and the credential environment". In ledger-lines.md, L43 (T82's note): "and its LV-11 closure is T82a's row" → "and § Out of scope's LV-11 closure (T121) is T82a's row". | One placement: the reviewer put "SD-001, SD-004, SD-006, SD-174 (T1)" on L363, but T1's entry is on L362 (L363 holds T15's), so the T1 edit is on L362 and the T15 edit on L363. |

- **Unchanged, by ruling 2, point 3:** the CURRENT STATE edit (ledger-lines §4). Its extra `ledger` warning comes only from T82 not having landed in the copy.
- **One stray write, recorded.** At about 10:25Z, a leftover no-op line in my edit command created an empty file, `/tmp/claude-501-rev3.py`, outside the two allowed directories. The same command deleted it at once, and a check found it gone. Nothing else was written outside the insert directory and my scratch directory.

**Validator, revision 3.** Ran `check-build-memory.sh` in tree mode on a fresh scratch copy built from `git -C /Users/stevenvitali/Heniochos archive 3afea01` plus the final drafts. The copy took the contract, the chain row, the Plan extensions line, T82's note, the T108 note and the PHASE LOG line, with sample values for the placeholders, and no CURRENT STATE edit (ruling 2, point 4). `TMPDIR` and `--json` were inside it.
- Exit 0, no violations, 28 warnings.
- Against `accepted-warnings.txt`, the new lines are exactly the four reqindex lines of section 3. No accepted line is missing, and no `ledger` warning appears without the CURRENT STATE edit.
- The scratch copy was deleted afterwards.
