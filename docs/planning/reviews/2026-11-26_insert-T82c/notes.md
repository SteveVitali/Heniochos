# T82c insert: drafter's notes

Written 2026-11-26T21:10:24Z by the T82c insert drafter (Claude Code, claude-opus-5-5, xhigh), under the coordinator's START (`2026-11-26-T82c-drafter-start.txt`, SHA256 `4d4b3206…a3f9`, matched before reading).

**The run was interrupted and resumed.** It stopped at about 2026-11-26T20:21Z on a transient API connection error (DNS, ENOTFOUND), not on anything the run did. The coordinator's note resumed it at about 20:48Z. Before going on, I checked both output paths: nothing had been written in `inserts/T82c/` beyond the plan check, and the scratch directory was empty. Every hashed input was re-hashed after the resume, and each matched.

## Inputs and hashes

Everything was read-only. The repository was read at 2ac506f through `git show`, `ls-tree`, `grep`, `diff --stat` and `archive`. The build worktree was never read, and no git command ran in it.

Each of these matched its stated SHA256 before reading:
- the plan check, `283aa84e…bc9`;
- worker ruling 1, `d39fc527…85`;
- T82 ruling 1, `a6fd158e…cc`.

Others, hashed as read:
- the operator decisions file, `149bfa86…7363750`, now with addendum 16;
- T82b ruling 0, `839d7e90…cb10b`.

**T82b's draft changed while I worked.** I read it at about 20:15Z, re-read its seam lines at `54af3b88…dc83` (about 20:58Z), and validated against `1addfc25…700e` (21:10Z). Every seam point this contract relies on is the same in the last two:
- deliverable 2: the shard run and testkit 0.10.0;
- deliverable 3: "`runKit` keeps no per-part state … so T82c can run each member kit of a part through it, one kit after another, each possibly sharded", the cap of 3, one deadline per kit, and the crash cause with `child` only for a sharding kit;
- § Out of scope, "Other kits and checks": krn-221 runs its kits one after another, the member kits of one part included.

## Choices

- **ID, file and slug.** `T82c`, sequence `83c`, file `083c_T82c__tools-mcp-kit-and-packed-loop.md`. The validator accepted the file name and the chain row with T82a's and T82b's in place (Checks run).
- **Phase** `1a · harness`, as T82, T82a and T82b (T82b ruling 0, point 6).
- **Depends on** T82a and T82b, by chain order.
- **ADR** expected ADR-274: ADR-271 is the last landed, and ADR-272 and ADR-273 are expected for T82a and T82b.
- **Budget: 700, read at up to 1.75× (about 1,225).** The estimate is about 860 to 1,000 raw:
  - the plan check's D4 to D6, about 860;
  - deliverable 2's exception, tests, version and README sentence, about 65;
  - the adopter's own dispatch seams and its completion check, about 40;
  - the sharded-satellite fixture case, about 30.

  700 rather than 650 because the kit's own S3 cases over an in-memory server are new code with no T82 case list to reuse (F2), and the last two splits overran their estimates (T81a about 1,419 against 1,050; T82 about 2,718 against 1,925). A third-level cut would be costly. The weakest seam left is deliverable 4, the packed loop. If you prefer T82b's 650 (about 1,140), the estimate's top still fits.
- **Cite, don't copy.** Every moved item is cited from T82a's contract as `T82a … (moved)`. The contract states only F1 to F3's settled points and the T82b seam. T82a's § Load anchors for D4 to D6 are cited as a set: `git diff --stat 3afea01 2ac506f` shows no change under `tooling/kits`, `tooling/pack`, `tooling/graph`, `tooling/test` or `packages/testkit`.

## F1, S2's plain-library trap: recommend (b)

**What the trap does** (testkit `src/adoption.ts` at 2ac506f):
- `trapAmbient` replaces `process.env` with a proxy whose `get`, `has` and `ownKeys` record a read from any caller (:134–150). It also redefines every enumerable global value as a recording getter (:92–111), proxies the global prototype for absent names (:112–124), and wraps `Symbol.for` (:125–133).
- `checkPlainLibrary` installs the traps, then awaits the whole construction (:225–237). Anything the process runs during that await is inside it.
- S2 calls it first, with `construct`, `config` and `deps(fresh().seams)` (testkit `kit.ts:509–521`), before the adoption and before S3.

**Why `connectServer` trips it.** The library loads by `await import("@modelcontextprotocol/client")` inside construction (`tools-mcp/src/client.ts:326`; ADR-270 decision 9, the ruled import claim). The plan check's probe found what that does under the trap:
- Node's loader reads `process.env.WATCH_REPORT_DEPENDENCIES` on every dynamic `import()`;
- the library's first load reads zod's globals and six `Symbol.for` names.

**A third trap source, found by reading.** If the kit passes `McpClientDeps` as its deps unchanged, the membrane records `context-object deps.placement.exec`:
- `connectServer` reads `deps.placement`, then `p.exec` (`client.ts:299–300`);
- the view wraps each dep (`adoption.ts:219–222`);
- reading a collaborator from a member of a wrapped dep records `context-object` (:166–170). `InteractiveExec` has a function member, so it is a collaborator (:62–82).

The cure needs no `src` change. The kit's deps are the client's seams at the top level (session, cache, content, record, clock), and the kit's construction builds `McpPlacement` itself. Reading `deps.exec` from the plain view object records nothing, and calling `start` through the proxy records nothing, because its result is a promise (:62–71, :174–186). Contract deliverable 1, "Construction". The worker should confirm it with the probe.

**Option (a)**, `construct` = `checkConfig` plus the seam check, connecting only at adoption:
- `s2.plain-library` would trap only `checkConfig` and the kit's own code, never `connectServer`. That is the part's real constructor, and its seams are what REQ-KRN-200 is about.
- `s3.refusal deps.<session>` would be refused by the kit's own presence check, not by T82's client, so S3 would test the kit.
- It contradicts T82a deliverable 4 (moved), "S3. `construct` builds T82's client by the name T82's ADR gives".
- So (a) needs a REC.2 reading that S2's evidence for this satellite does not cover the connect, and a ruling against the moved clause.

**Option (b)**, recommended. testkit's environment trap ignores a read whose immediate caller is a `node:internal/modules/` frame, and the kit loads the library before S2.
- **Narrow.** Only the environment trap is excepted. Node's internals reach globals and `Symbol.for` through primordials, not through `globalThis`, so the plan check's probe found only the environment read from the loader. A read from `node:os`, from a module's own top level or from the part's code is still recorded (contract deliverable 2's tests).
- **Fail-closed.** A caller's frame that cannot be read is recorded.
- **Faithful.** A dynamic `import()` is not one of REQ-KRN-200's five lookups. A loader reading its own setting is not the part reading the environment. ADR-270's lazy load is a ruled design (T82 ruling 1, the import claim's four points), and without the exception REQ-KRN-200's instrument would refuse it.
- **The preload.** It moves the library's module evaluation outside construction, where every other part's statically imported dependencies already load. The kit can load the library only by one completed connect at its module's evaluation:
  - it may name the library only through `@heniochos/tools-mcp` (T82a deliverable 4, "Imports");
  - the child's transpiled copy has no `node_modules`, and the child maps only `@heniochos/*` entries (`standalone.mjs:296–313`; `example-run.mjs` `entryUrls`);
  - `deps()` is synchronous and runs outside the trap, but cannot await.
- **Cost.** About 65 lines. testkit moves to the next minor after T82b's 0.10.0, which is 0.11.0, because the `KIT_VERSION` literal sizes every bump as breaking (chain notes, T19). Every testkit edge stays `workspace:*`. No kit's outcome changes except the one the exception lets pass. Every landed kit passes krn-221 today, so none relies on the loader's read being recorded.
- **What (b) still cannot cure.** If, after the preload and the exception, the library's runtime reads a global or `Symbol.for` during the connect, (b) fails too. That is the contract's stop case, and the exception is never widened. The plan check's wording ("the library's first load also reads …") points to load-time reads only, but only the worker's probe can confirm it.

**The operator.** Neither option strictly needs the operator under the build's rules: testkit is a build part, and either reading is ADR-recorded for REC.2. But (b) changes the instrument behind every kit's `s2.plain-library` assertion. Whether to ask is your decision. I would not ask, because it narrows the instrument to the requirement's own subject, and it is test-held both ways.

**If you rule (a) instead,** the contract changes in these places:
- drop deliverable 2, AC2, and the "after T82b" testkit move;
- deliverable 1's construction becomes "`construct` validates through `checkConfig` and the kit's session seam, and connects only at adoption";
- AC1's first clause becomes "`s2.plain-library` passes over that construction";
- the ADR records, for REC.2, that S2's check does not cover the connect, and that `s3.refusal deps.<session>` is the kit's own refusal;
- the Goal's second bullet goes, and the size falls by about 65.

## F2, the kit's S3 cases and the refusal path

- **Why the kit writes its own cases.** No T82 test file exports a case list. Their only exports are in `no-network.ts`, `support.ts` and the release gate. Every server starts through `childExec`, which spawns a child process (`support.ts:52–110`), and `support.ts` registers vitest's `afterEach` at import (:31–44). So no T82 module can load in the kit's child, and T82a deliverable 4's clause about moving T82 case modules has nothing to move. The kit's `scenarios` are its own, over the in-memory session and server. The contract asks for at least one per T82 AC1, AC2, AC3, AC4 and AC6, with the ADR mapping each to the T82 test it re-checks. No T82 test file changes.
- **The rethrow.**
  - S3 awaits `construct` (testkit `kit.ts:254`) and takes a refusal only when it is a `HeniochosError` whose refusal has a non-empty `path` (:171–183). `checkPlainLibrary` also awaits it (:228). So `construct` can be async, call `connectServer`, and throw on `{ kind: "refused" }`.
  - `checkConfig`'s refusals for the two top-level keys S3 omits carry paths: `["id"]` (`config.ts:95–96`) and `["transport"]` (:109–110).
  - `seam_missing` carries none (`client.ts:300–301`). The kit supplies `["deps", <seam>]`, the form `contracts`' `requireSeams` uses (`factory.ts:59`).
  - S3's `omit` drops only top-level keys (`kit.ts:165–166`, :260–265), so `required` names top-level config keys and the kit's own dep names.
- **No src change, and no kit-made refusal.** T82's client checks only the placement seam (`client.ts:299–302`). A missing `cache`, `content`, `record` or `now` is a `TypeError` at first use, never a typed refusal. So the contract lists in `required` only the seams the client refuses, the session seam, and has the ADR list the other four with their reason, for REC.2 against REQ-KRN-222. The kit adds no presence check of its own, because that would make S3 test the kit. `required` stays non-empty (`kit.ts:242–249`), so `refusal-case-missing` cannot fire.
- **Recording.** `connectServer`'s `refused` records a `tools.mcp.refused` draft through `deps.record` when the id is valid (`client.ts:277–292`). Both T82 kinds are `tools.` kinds (`tools/src/kinds.ts:20–21`). If the kit's record seam commits to the fixture's sink, S3's namespace-and-envelope scan covers them (`kit.ts:366–387`). That is a hint in the contract, not a rule: whether the fake ledger's envelope passes for those drafts is for the worker to see.

## F3, the adopter's own decision port: confirmed

- **The fixture permits only `exec`.** Its decision point is `createFakeDecisionPoint({ permit: options.permit ?? ["exec"] })` (testkit `fixture.ts:101`), and it permits only when every requirement kind is listed (`fakes.ts:680`). `runStandalone` uses `options.fixture` or `createLoopFixture()` (`kit.ts:494`), and CI-11a's child passes no fixture (`standalone.mjs:259`).
- **So the MCP call is denied.** An MCP tool's requirement is `mcp.call` (`tools/src/requirements.ts:87–88`). Through the loop's decision point, the MCP call is denied (`loop.ts:231–244`).
- **A trap in the loop.** A denied call returns `{ decision: "deny" }` as an error result, and the loop still ends `completed` on the next text-only turn (`loop.ts:242–244`, :350–351). So `s2.bare-loop` would pass with no MCP call made. The adopter must fail its adoption unless its call completed, as the model kit's adopter does from `onEnd` (`model-aisdk/test/kit.ts:102–106`). The contract requires it, and AC1 has a case that fails when the call goes through the loop's own decision point.
- **The port.** `tools`' `dispatch` takes the caller's `decide` (`dispatch.ts:69–72`, :232), so the adopter can pass its own. testkit exports `createFakeDecisionPoint` (`index.ts:133`).
- **The precedent holds.** The instructions adopter does its part's work inside `adopt` with its own ports and its own `createFakeLedger` (`instructions/test/adopter.ts:122–130`, :218–228), and T81a's review accepted it.
- **The cost.** The adopter supplies `dispatch`'s other seams itself: `context`, `refs`, `approve`, `reject`, `effects`, `execute` and `content` (`dispatch.ts:69–103`). That is the about 40 lines added to the estimate.

## The seam with T82b

- **Both touch `tooling/kits/standalone.mjs`.**
  - T82b changes `runKit`, and maybe its callers' call form.
  - T82c changes only `conformanceKitsCheck`'s loop over a part's member kits, and the details entry. At 2ac506f that is the loop body at :413–444, whose `kitFile` (:414) is the first member's.
  - The contract makes T82c call `runKit` in its landed form, one member kit after another. Each kit gets its own deadline, and a kit that declares shards runs sharded. T82c passes no `cap` and no comparison switch (ADR-255's guard).
  - T82c never changes `runKit`'s shard run, bound, deadline or cause form. If it would need to, the worker stops.
- **Peak children** stay T82b's bound for one kit (3), since no two kits run at once.
- **A new fixture case**, a two-kit part whose satellite kit declares two shards, ties T82a's per-member loop to T82b's mechanism (contract deliverable 3, AC3). T82b's own mismatch rule ("another kit's result (two member kits of one part share `part`)") already guards against crossed shard results.
- **testkit.** T82b moves it to 0.10.0 in `src/kit.ts`. T82c's exception is in `src/adoption.ts` and moves it to 0.11.0. Different files, in chain order.
- **The worker re-confirms at build time:** T82b's ADR, `runKit`'s landed form (sync or async), the declaration's name, and testkit's version.

## The seam with T82 and T82a

- **The rule.** The contract's deliverable 5 writes it, with a stop rule: no `contracts` surface; no `tools`, `tools-mcp` or `sandbox` change (src, tests or `package.json`); no body, schema or kind table; nothing of T82a's session or core pass-through; no lockfile change.
- **The lockfile.** `tools-mcp/package.json` already has `@heniochos/testkit` `workspace:*` (verified at 2ac506f), so no importer entry is needed.
- **T82a's own rule.** T82a must name in its ADR what T82c may rely on (worker ruling 1, rule 3), and the contract cites it.

## The requirement index and the accepted warnings

- **The validator reads only the `## Requirement IDs` section.** `check-build-memory.sh`'s reqindex block reads each Round-1 ticket's ids between `## Requirement IDs` and the next `## ` heading. It warns for each id the generated index assigns elsewhere.
- **T82a's warning stays.** T82a's contract is frozen, and its section lists REQ-KRN-405. Its dated note goes at the file's end, outside the section.
- **T82c adds one.** T82c's section lists only REQ-KRN-405, with no other id in its prose.
- **Result:** add one line and remove none (ledger-lines.md, section 8). The scratch run confirmed it: T82a's four lines still fire, and exactly one new line appears.

## Later contracts, deferrals and markers

I listed every tracked file naming T82a at 2ac506f (`git grep -l T82a 2ac506f`) and read each hit:
- **T82's contract** (its note of 2026-11-26) names T82a as the source of the S2 stage, krn-221's satellite run, the packed install, AC8's CI row and REQ-KRN-405. A second note is drafted (ledger-lines.md, section 6). T82 is landed, so the note is optional, but a reader of T82 would otherwise be sent to T82a.
- **T82a's own contract**: the note is drafted (section 5). Its title, file name and chain row still name "the tools-mcp kit stage". They cannot change (BM-COMPAT-05), so the note says to read T82c.
- **T108's note** (drafted by T82a's insert, landed at 2ac506f) names T82a only for the backend session, the core's pass-through and REQ-SEC-300 and REQ-KRN-441. T82a keeps all of those. No note.
- **T121** names no T82 or T82a. Its AC2, CI-11a's "every C0 conformance kit … runs … and passes", stays true. No note.
- **T106** names no T82 or T82a. Its Load still calls T81 "the last kit-owning ticket before this one", which T81a's note already reads as T81a. T82c now lands a kit module before T106 too, but by T82a ruling 0, point 6, a note goes only where T106 names T82 or T82a. So none is drafted. Flagged for your judgement.
- **T69's contract** names T82 as the source of the `tools-mcp` S2 stage. T82a's AC10 handled that in its ADR, and T82c's AC8 now does. No note.
- **ADR-270's Consequences** say "REQ-KRN-405 itself stays T82a's to stamp (ruling 1)". A landed ADR takes no dated note (BM-ADR-01; chain notes, T81a), so T82c's ADR records the move (AC8).
- **DEFERRALS:**
  - D-T82-5 names T82a for D7 and AC7 and the CI row. A note is drafted (section 7): T82a's close sets the row PARTIAL, and T82c's sets it DONE.
  - D-T82-1 and D-T82-3 name T82a only for the real-sandbox clauses, which T82a keeps. No note.
  - D-T19-2 and D-T1-2 stay true. No note.
- **HUMAN and GATE markers:** none names T82a.
- **T82b's draft** names T82c for the per-member loop already (its lines 57, 120, 182 and 269 in the version validated). No correction.
- **History records**, which are not edited: the BUILD_INDEX row, the LEDGER lines, `pr/T82.md`, `runs/T82.md` and the T82a review records.
- **Coordinator-owned:** the chain notes' T82 section says "T82a takes … the S2 stage, with krn-221's satellite kits and the packed install". It is a gitignored coordinator file, and you may update it.

## Checks run

- **The validator** ran on a fresh `mktemp -d` copy under the scratch directory, built from `git -C /Users/stevenvitali/Heniochos archive 2ac506f`. The copy added:
  - T82b's draft contract (`1addfc25…`) and this draft;
  - T82b's and T82c's chain rows after row 83a;
  - their `## Plan extensions` lines and their PHASE LOG lines, with sample values for the placeholders;
  - T82a's dated note, T82's second note, and the D-T82-5 note in its status cell.
- **The run.** TMPDIR and `--json` pointed inside the copy: `check-build-memory.sh <copy> --json <copy>/report.json`.
- **The result:** exit 0, no violations, 29 warnings. 28 are the accepted list, every one still emitted. The one new warning is exactly:
  `~ reqindex: ticket 083c_T82c__tools-mcp-kit-and-packed-loop.md stamps REQ-KRN-405 but the manifest index assigns it to 'T82'`.
  No `ledger` warning appeared. The chain rows 83b and 83c and the file names passed the round-banner and filename checks (167 rows evaluated).
- **The filled PHASE LOG lines** measured 1,584 bytes (T82b's) and 1,645 bytes (T82c's) in UTF-8 with the sample values.
- **No code** was run, built, tested or installed. Python ran as `python3 -I -B` only, to edit drafts and assemble the copy. The copy and the scratch directory are deleted after this run.

## Points for the coordinator

1. **F1:** (b), recommended, or (a). The "If you rule (a) instead" list above gives the contract changes for (a). Also, whether to ask the operator about (b), which I would not.
2. **The budget:** 700 (about 1,225), or 650 (about 1,140).
3. **Optional notes:** whether to add T82's second amendment note (section 6), and whether T106 should carry a note (none drafted, by T82a ruling 0, point 6).
4. **D-T82-5:** its flips cannot fall on its own opening date, 2026-11-26 (chain notes, "Records"). If T82a closes on that date, its PARTIAL flip waits for you.
5. **Commit order:** if T82c is committed before T82b, T82b's lines change "before T83" to "before T82c" (T82b's ledger lines, section 1), and this insert's lines are unchanged.

## Revision 2 (review round 1; T82c ruling 1, with ruling 0)

Written 2026-11-26T21:46:16Z. Ruling 1 (`2026-11-26-T82c-ruling-1.txt`, SHA256 `9e7cdcbf…638b`), ruling 0 (`ef9af411…4b2b`), review 1 (`6740963c…0468`) and T82b's final draft (`796f330e…7e62`) each matched before reading. Only 2ac506f, the insert directories and the coordinator's files were read. The build worktree was not touched. Each change uses the reviewer's text at the lines it names, line numbers as in the draft before this revision. Ruling 0 supersedes my sections above where they differ: (b) is accepted, budget 700, the T82 note is kept, no T106 note.

1. **Finding 1 (blocking), the loader exception.**
   - Contract :110 now uses the reviewer's text: a frame of Node's own ESM loader, a file under `node:internal/modules/esm/`, read from V8's structured call sites under the trap's own `Error.prepareStackTrace` and `Error.stackTraceLimit`. I added ruling 0's "identified by those frames alone, never by a variable's name or a list of names".
   - The tests gain "a read from a `node:internal/modules/` frame outside `esm/` is still recorded", so there are five tests, and AC2 says five.
   - AC8's exception point adds the reviewer's `vm` filename and `sourceURL` clause.
   - "module loader" is "ESM loader" at :16 and :244, and in ledger §2 and §3.
   - This supersedes the "F1" section above, which excepted any `node:internal/modules/` frame. The reviewer found `module.enableCompileCache()` in `node:internal/modules/helpers` reading `NODE_COMPILE_CACHE`, which that wider form would have let through.
2. **Finding 2 (blocking), the preload.** Contract :94–95 are replaced by the reviewer's text: the kit module awaits one `connectServer` whose in-memory session refuses its start. The library loads at `client.ts:326`, before `open()` starts the session (verified: `transport.ts:52–55` throws `McpStartRefused` on a refused start). So only the library's module evaluation and one `Client` construction come before S2. AC8's "the preload" becomes "the preload's form and what runs before S2". My earlier claim that a completed connect was the only way was wrong.
3. **Finding 3, AC10's split.** Ledger §2's "T82a keeps" reads "AC10 for its own points and AC11". Ledger §2, ledger §3 and contract :151 add "AC10's kit, krn-221, offline-form and last points" after "AC9's CI-11a row". The coordinator confirmed this reading (ruling 1, point 3).
4. **Finding 4, the adopter's call.** :98 adds "The call is made during the bare loop's run, from the adopter's tool or a hook, never in `adopt` before the run." The fixture model calls only `exec` (`fixture.ts:49–55`, verified).
5. **Finding 5, S3's floor.**
   - :104 adds ", and AC5's in-client clauses".
   - :102 now reads: each T82 test file needs a process, five through `support.ts`'s `world` and `stub` over `childExec`, and `boundary.test.ts` through `spawnSync` (verified at its :10 and :63).
6. **Finding 6, the packed loop's stand-in.**
   - :128 uses the reviewer's first form: the stand-in is the test's own, in memory or over T82's `test/fixtures/stub-server.mjs`, and the ADR says which. AC4 now refers to deliverable 4 for it. The estimate is kept (ruling 1, point 5).
   - Ledger §2 and §3 add "or T82a's installer fallback".
7. **Finding 7, AC3 and AC2.** AC3's ordering clause adds "as the call-site guard or each fixture kit's recorded start and end shows". AC2's last bullet, krn-221 reading every landed part as before except `tools`, moves to AC3.
8. **Finding 8.** No change. Its two REC.2 gaps stay for the ADR, as F2 above says: the client refuses no missing cache, content, record or clock seam, and it returns refusals as values.
9. **Finding 9, ruling 0's line changes.**
   - **Point 1:** :16, :110, :111 (adds "the library's" to the frames still recorded) and :244. AC8 :213 adds that option (a) was declined, with its reason. Ledger §2 and §3 change too.
   - **Point 5:** ledger §6 drops "The coordinator may drop it, since T82 is landed."
   - **Point 6:**
     - contract :150 is the reviewer's text: DONE by a dated note only on a UTC date later than every date in the row, otherwise the coordinator flips it at landing;
     - ledger §7's note puts both flips under "each by a dated note on a later UTC date than the row's own, otherwise by the coordinator at landing", and its lead-in says the same.
   - **Point 8:**
     - ledger §1 drops the "If T82c is committed before T82b" sentence;
     - ledger §4 reads: committed with T82b's at T82a's landing, no edit; committed on T82b's close, `nextTicket: T82c` in place of T83, with `updatedAt`. This is per ruling 1, point 6.
   - **§ Load:** it adds ruling 0 for T82c, `ef9af411…4b2b`, points 1, 3, 6 and 8.
   - Points 2, 3, 4 and 7 change nothing.
10. **Other updates.** Ledger §3's PHASE LOG line is now 1,694 bytes with its placeholders, about 1,805 filled. The ledger header names T82b's final draft.

**Validator (revision 2).** A fresh `mktemp -d` copy under the scratch directory was built from `git -C /Users/stevenvitali/Heniochos archive 2ac506f`, with:
- T82b's final draft (`796f330e…7e62`) and its row 83b, Plan extensions line and PHASE LOG line, taken from T82b's ledger lines as they stood;
- this revision's contract, row 83c, Plan extensions line and PHASE LOG line;
- T82a's and T82's notes, and the D-T82-5 note.

The CURRENT STATE edit was left out. TMPDIR and `--json` pointed inside the copy, and the copy was deleted afterwards. The result is in the return.

## Revision 3 (review round 2; T82c ruling 2)

Written 2026-11-26T22:19:31Z. Ruling 2 (`d7ccfb79…94bc`) and review 2 (`1291eae9…3226`) matched before reading. Findings 1 to 6 and 8 are applied word for word, and nothing else changed except the T82b-case words ruling 2 names (item 7). Line numbers are the contract's as review 2 gives them. Every quoted text was found at the line named, except where a placement is noted.

1. **Finding 1**, contract :128 (deliverable 3's fixture case): after "It passes with both kits passed." the reviewer's sentence on a w of at least 2 and the satellite's kit running in shard children.
2. **Finding 2**, contract :48 (§ Load, the `tools-mcp` package suite): "every test file starts its servers through `childExec` (`support.ts:52–110`)" is replaced by the reviewer's text.
3. **Finding 3**, contract :196 (AC5's first bullet): after "or `packages/sandbox/`" the reviewer's clause on the two `package.json` files, `packages/tools/test/` and the landed `packages/tools-mcp/test/` files.
4. **Finding 4**, contract :98 (deliverable 1, S2's adoption): "from the adopter's tool or a hook" is replaced by the reviewer's text.
5. **Finding 5**, the Notes hint. **Placement:** the reviewer names no line, so it is a new bullet in § Notes, "Hints from earlier gates", at :272, after the hint on S2's traps, which it qualifies.
6. **Finding 6**, ledger §5 (T82a's note): after "Goal, " the reviewer's insert, `deliverable 7's "This ticket adds" list, `.
7. **Finding 7** is the coordinator's (ruling 2, point 2). Ledger §1, §2 and §3 already say "after T82b and before T83", and the row goes after 83b and before 84, so they were not changed. In ledger §4 I corrected only the T82b-case words. "T82b's insert is committed at T82a's landing. Committed with T82b's at T82a's landing: no edit. Committed on T82b's close:" now reads "T82b's insert was committed on its own, at 735856d on T82a's close, and T82c's is committed on T82b's close:". The rest of the sentence and its citation of rulings 0 and 1 are unchanged.
8. **Finding 8:**
   - contract :73: `:212–266` becomes `:212–261`;
   - contract :217: "Both move by T82a's dated note of this insert" becomes "Both move by worker ruling 1, recorded in T82a's dated note of this insert";
   - contract :214: after "a `vm` filename or `sourceURL`", "or a part that replaces the global `Error` or its stack hooks".

**For the coordinator, not edited (ruling 2, point 3).**
- **D-T82-5 at 735856d.** T82a's close did not leave the row PARTIAL. It appended its own note, "OPEN — note 2026-11-26 (T82a; ADR-272): … so the row stays OPEN for T82c".
- **So ledger §7 is now stale in two places:**
  - its lead-in says the note is appended to a cell that reads `OPEN`;
  - its note says "T82a's close sets this row PARTIAL … and T82c's close sets it DONE".
- **What is left is the coordinator's:** whether to keep §7's note, which would now read after T82a's own, or to shorten it to the move and T82c's DONE.
- **In the validator copy** I appended §7's text after T82a's note in the same cell, with one `OPEN`.

**Validator (revision 3).** A fresh `mktemp -d` copy under the scratch directory was built from `git -C /Users/stevenvitali/Heniochos archive 735856d`. That tree holds T82a's landed code, ADR-272, T82b's contract and row 83b, and T82b's Plan extensions and PHASE LOG lines. I added:
- this contract and row 83c, after 83b and before 84;
- T82c's Plan extensions and PHASE LOG lines;
- T82a's and T82's notes;
- the D-T82-5 note, placed as above.

The CURRENT STATE edit was left out. TMPDIR and `--json` pointed inside the copy. The result: exit 0, no violations, 29 warnings. They are the 28 accepted lines, all still emitted, plus exactly `~ reqindex: ticket 083c_T82c__tools-mcp-kit-and-packed-loop.md stamps REQ-KRN-405 but the manifest index assigns it to 'T82'`. The copy and the scratch directory `T82c-draft` are deleted. `coord-T82c` in the scratchpad is the coordinator's, not mine.
