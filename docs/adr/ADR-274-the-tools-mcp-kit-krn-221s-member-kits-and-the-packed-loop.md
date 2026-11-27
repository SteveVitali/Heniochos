# ADR-274: The tools-mcp kit, krn-221's member kits and the offline packed-tarball loop

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T82c
- **Requirement ids:** REQ-KRN-405
- **Spec:** §9.3 (REQ-KRN-405; "Standalone adoption", satellite `tools-mcp`; the Tiers paragraph as amended) and §2.3 (the kit rule, the next adoption tier, "Live witnesses"); ADR-099, ADR-100, ADR-101, ADR-173, ADR-239, ADR-247, ADR-255, ADR-263, ADR-266, ADR-267, ADR-269, ADR-270, ADR-272, ADR-273

## Context

**Where these items come from.** T82's contract held them: deliverable 7 (the `tools-mcp` S2 stage), AC7 and AC8's CI row. T82a took them by the coordinator's ruling 1 for T82 (`2026-11-26-T82-ruling-1.txt`). They land here by the coordinator's worker ruling 1 for T82a of 2026-11-26, `docs/planning/work/_coordinator/2026-11-26-T82a-worker-ruling-1.txt` (a gitignored work file), SHA256 `d39fc5272b1599f4c021b22d992adb401b25c1d9b14bfa3e0a2ce85bcb23dc85`. They are T82a's deliverables 4 to 6 (the kit, krn-221's member kits and the packed install and loop), AC4 to AC6, AC8's kit, krn-221 and packed-test times, AC9's CI-11a row and AC10's kit, krn-221, offline-form and last points, with REQ-KRN-405 whole.

**The library reads that S2 cannot hold.** T82a's plan check (F1) found that `s2.plain-library` over `connectServer` fails. This ticket's probe, before any code, measured it on both Node lines with the library loaded first. After Node's ESM loader's `process.env.WATCH_REPORT_DEPENDENCIES` read (immediate caller `node:internal/modules/esm/loader`), two reads from the client library's own frames remain:
- `globalThis.__zod_globalConfig`, at zod 4.6.7 `v4/core/core.js:106` (`globalThis.__zod_globalConfig?.postProcessor`). That line runs in every schema constructor. The client builds schemas while it validates results: once through `buildSchemas2025`, and on every request through `Client.request`, `validateResult`, `codecResultValidator` and `triState$1` (`@modelcontextprotocol/client` 2.4.0 `dist/src-CeKsbNLO.mjs`). So it is read in every `protocol` mode, whatever is preloaded. The global is the library's own state: zod's module evaluation creates it (`core.js:135`).
- `globalThis.window` (absent), from the library's `detectProbeEnvironment` (`dist/public-CvV4ZHkX.mjs`), under `_connectNegotiated`. It is read under `protocol: auto` only.

No exception narrow enough to keep S2 honest covers either read. On this ticket's blocked return, the coordinator's worker ruling 1 for T82c, `docs/planning/work/_coordinator/2026-11-27-T82c-worker-ruling-1.txt`, SHA256 `583127dfa61e698c17a1bde8c5a6b3d5de04af4df55166593a2ecd27ee7f6be1`, took option (a). This follows T45's precedent: ADR-173 decision 6 ("No import-time effect") loads `@ai-sdk/anthropic` at the first attempt through `import()`, so the model kit's construction never loads it. ADR-270 decision 9 already loads the MCP library only at the first connect. The ruling supersedes T82c ruling 0 point 1, the contract's deliverable 2 (testkit's loader exception) and its preload clause. The coordinator appends the contract's amendment note at landing.

## Decision

1. **The kit** (`packages/tools-mcp/test/kit.ts`, the `tools-mcp` module of the `tools` part's kit, at C0) lives in the satellite, as the model part's kit lives in `model-aisdk`. No `tools` → `tools-mcp` edge is added.
   - **Its construction** (`test/construct.ts`) is T82's client for one configured server, not yet connected.
     - The seams are flat at the top of the kit's deps: `exec` (the `InteractiveExec` session), `cache`, `content`, `record`, `now` and the optional `admissions`.
     - `construct` checks the configuration through `checkConfig`, and the session seam by the client's own rule (`!placement.exec`, `connectServer`).
     - It assembles `McpPlacement` itself from `exec` and the kit's placement data: a fictitious fence, a hard stop, a 60 s lifetime and two fake protected roots.
     - It returns `{ server, connect() }`, and `connect()` calls `connectServer`. It never connects, so it never loads the library.
   - **Refusals.** `construct` throws each refusal as a `RefusedError` with the code and reason unchanged, at a path:
     - a missing `id` gives `config_invalid` at `["id"]`, and a missing `transport` gives `config_invalid` at `["transport"]` (`checkConfig`);
     - a missing `exec` gives T82's `seam_missing`, with `TOOLS_MCP_REFUSALS.seam_missing` as its reason, at `["deps", "exec"]` (requireSeams' form). T82's own refusal carries no path.
   - **`required`** is `{ config: ["id", "transport"], seams: ["exec"] }`: each key and seam whose absence T82's client refuses with a typed refusal. Each seam left out, with its reason (for REC.2):
     - `cache`, `content`, `record` and `now`: the client reads them only at the connect and when it records, and refuses none of them by type. An absent one is a `TypeError` at first use.
     - `admissions`: optional by design. Absent, every server is unadmitted (REQ-KRN-440).
     - `tap`: an optional observer.
   - **S2.**
     - `s2.plain-library` covers the construction, as for every other kit. It passes in CI-11a's child, where the library is not yet loaded, so the construction makes no ambient read.
     - **A C0 reading, for REC.2.** The contract's "S2's plain-library check runs over `connectServer`'s whole construction" reads as "S2 over the construction; the connect at adoption and in S3". The library's own global reads (zod's global configuration, and the `window` probe under `auto`) happen outside S2's construction window.
     - `s2.bare-loop` adopts the client through `test/adopter.ts`. The built-ins run over the loop's own `ExecHandle`, as T69's adopter runs them: the fixture model's `exec` is the built-in `shell`.
     - On the first model request, the adopter's hook connects an in-memory server. It compiles one surface holding the built-ins and the server's one tool, and makes one call through intake and `dispatch`. The connection's `execute` is the executor.
     - **Its own decision port.** The fixture's decision point permits only `exec`, and an MCP tool's requirement is `mcp.call`. So the adopter decides its call with its own port, testkit's `createFakeDecisionPoint` permitting `mcp.call`, restricted to its one tool. This is the instructions adopter's pattern of keeping its own ledger. The loop's own decision point is never asked to permit `mcp.call`.
     - A denied call still ends the loop `completed`. So `onEnd` fails the adoption unless the call's outcome is `ok` with the server's answer, read back from the adopter's content store. The model kit's adopter does the same.
   - **The session stand-in.** It is the kit's own `test/memory.ts`: an in-memory MCP server behind an in-memory `InteractiveExec`. It speaks T82's newline-delimited framing over the session's byte streams, so T82's transport runs unchanged and no process starts. It matches T82's `stub-server.mjs` behaviour for behaviour. Its code reads no environment variable, global or symbol registry.
   - **Recording.** The kit's `record` seam commits each `tools.mcp.*` draft to the fixture's sink, so S3's namespace and envelope scan covers `tools.mcp.connected` and `tools.mcp.refused`.
   - **S3's own cases** (`test/kit-cases.ts`, `MCP_CASES`), each by its id, over the in-memory session and server. Each re-checks in memory a behaviour of the T82 test file named:
     - `tools-mcp/negotiates-the-modern-era`, `tools-mcp/falls-back-and-pins-legacy` and `tools-mcp/no-common-revision`: `negotiation.test.ts` (T82 AC1);
     - `tools-mcp/list-change-appends-the-summary`, `tools-mcp/cache-per-credential-identity` and `tools-mcp/broken-stream`: `lists.test.ts` (AC2);
     - `tools-mcp/input-requests`: `input.test.ts` (AC3);
     - `tools-mcp/trust-defaults-and-the-admitted-mapping`: `trust.test.ts` (AC4);
     - `tools-mcp/in-client-placement` and `tools-mcp/header-annotations`: `isolation.test.ts` (AC5's in-client clauses);
     - `tools-mcp/http-refused-before-anything-starts`: `negotiation.test.ts` (AC6).

     No T82 test file is moved or changed, and none exports a case list. Each needs a process (a child per server through `support.ts`'s `childExec`, or `boundary.test.ts`'s `spawnSync`), and `support.ts` registers vitest's `afterEach`. These T82 behaviours need a process or a read outside `test/`, and stay in the package suite only:
     - the server child's real environment names (`isolation.test.ts`);
     - the fresh-Node load order: the library at the first connect, after the HTTP refusal, without `jose`, `./stdio` or a socket module (`boundary.test.ts`);
     - `boundary.test.ts`'s scans of the package's own `src`;
     - the library's default-constant test, which imports the library directly (`negotiation.test.ts`);
     - the code-generation trap over AJV (`trust.test.ts`, SD-154).
   - **S4.** `kit.config` is every key of T82's client configuration. Knobs: `id`, `transport`, `protocol`, `required`, `roots`, `credentialIdentity`, `timeouts` and `mapping`. Limits: `listTtlMs` (the list cache against an injected clock) and `timeouts.callMs` (intake cuts a longer ask to the bound).
     - **Left out: `timeouts.connectMs`'s own limit case** (for REC.2). Its effect is a wall-clock bound on the handshake, so a limit case would wait on the clock. T34a's rule and this build's no-sleep rule keep such waits out of tests that are not about the deadline. The `timeouts` knob covers the key, and observes `callMs` through the tool definition's bound.
   - **"With only an `ExecHandle`"** (REQ-KRN-405). By the operator's answer of 2026-11-26 (addendum 14, item 21, received 2026-11-26T09:54:22.346Z, "Read it as the compute seams (Recommended)"), `ExecHandle` plus the additive `InteractiveExec` meets it: both are `contracts` compute seams, and no kernel or `compose` loads. This is a C0 reading, for REC.2.
2. **Deliverable 2 and the preload are dropped** by worker ruling 1. testkit does not move: `KIT_VERSION` stays 0.10.0, and no testkit file changes.
   - **Ruling 0's option (b) was dropped** because no frame-identified exception for Node's loader can cover the two library reads above. Widening S2 over a third-party library's own frames was not taken.
   - Option (a)'s cost is that the client's real connect is checked by S2's bare loop and S3's cases, never by the plain-library traps. That is the cost T45 accepted for the model kit.
3. **krn-221's member kits** (`tooling/kits/standalone.mjs`, `partKits`).
   - `conformanceKitsCheck` runs every member's `test/kit.ts` of a part, in the members' order. Each runs through `runKit` in its landed (async) form, one after another: the next starts only once the previous call has returned. So the most children at once stays T82b's bound for one kit.
   - Each member kit has its own kit deadline. A member that declares shards runs sharded, and its merged report is that kit's report. No `cap` and no test-only switch is passed (ADR-255's guard). `runKit`, its children, their bound, their deadline and their cause form are unchanged.
   - **A part with one kit** keeps its details entry exactly as before.
   - **A part with two kits or more** gets `{ status, kits, plan }`:
     - `status` is `passed` only when every member kit passed. Otherwise it is `failed` if any member failed, or the first member's not-run status.
     - `kits` maps each member kit's path to its one-kit entry: its failed cases (ADR-263), or a crashed child's reason and cause (ADR-266, with `child` for a sharded kit).
     - `plan` is the core member's report's, or the only kit's.
   - A failed or crashed member kit's finding keeps its shape, at that kit's own path. krn-221's whole-tree message names the member kit's path before its cases and cause.
4. **The offline form is (a)** (`tooling/test/mcp-packed.test.mjs`).
   - `contracts`, `tools` and `tools-mcp` are packed with packAll's verified pnpm under a temporary HOME and extracted into a fresh box with the system `tar`, under `COPYFILE_DISABLE=1` (ADR-259).
   - Each third-party closure root is linked by its realpath from the worktree's install: `typebox` from `packages/contracts`, and `@modelcontextprotocol/client` from `packages/tools-mcp`. Node then resolves the rest of each closure from the worktree's `.pnpm` tree.
   - No installer runs, so nothing can be fetched, no store or cache is written, and no lockfile key or licence is added. The test holds each closure member's `name@version` to a key of the lock's `packages`.
   - The npm installer's cell is not applicable: form (a) runs no installer.
   - T1's `packAll`, `emptyCacheInstall` and `installMatrix` are unchanged, so `pack.test.mjs` and LV-09's online run (D-T1-2) are too.
   - **The loop's session stand-in** is in memory: the kit's `memory.ts`, copied into the consumer and run by Node's type stripping. It imports types only. T82's `stub-server.mjs` would need a process.
5. **This ticket lands the `tools-mcp` S2 stage** that T69's contract (Out of scope; Notes' Kit line) names as T82's, and that T82's first dated note gives to T82a. It also stamps REQ-KRN-405, which ADR-270's Consequences name as T82a's. Both moved here by T82a's worker ruling 1, recorded in T82a's dated note of this insert.

## Consequences

- krn-221 reads `tools` with both kits passed. Every other part reads as it did at T82b's close.
- The `tools-mcp` kit child takes under 2 s through `runKit` at low load. The run ledger records each gate's times.
- REQ-KRN-405's CI-11a leg (LV-11 at GATE-LIVE-1, T121) is owed, by D-T82c-1.
- **For REC.2:**
  - the S2 construction-window reading and the library's global reads outside it (decision 1);
  - each seam left out of `required` (decision 1);
  - `timeouts.connectMs` without a limit case (decision 1);
  - the "only an `ExecHandle`" reading (decision 1);
  - the details form for a part with two kits (decision 3).

## Alternatives considered

- **Option (b): a testkit exception for Node's ESM loader's frames, with a preload.** Dropped by worker ruling 1: it covers the loader's read but not zod's global or the `window` probe.
- **A second exception for a third-party library's own frames.** It widens S2 over code the part ships, and was not taken.
- **A preload that completes a full connect.** It was probed: zod's global is read on every request, so it does not help.
- **An installer fallback (form (b)).** It is not needed, because form (a) loads the whole closure with nothing fetched.

## Revisit trigger

Reopen when:
- the client library gains a construction path that reads no global, or a `Client`-only entry;
- REC.2 rules on any reading above;
- a part with two kits declares an example whose plan should be the satellite's;
- krn-221 runs different parts' kits at once;
- the packed set gains a third-party closure root that the worktree's install does not hold.
