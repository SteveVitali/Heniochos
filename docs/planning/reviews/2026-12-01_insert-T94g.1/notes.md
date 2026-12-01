# T94g.1 drafter notes

The T94g.1 insert drafter (Claude Code, claude-opus-5-5, xhigh) wrote these at 2026-12-01, reading at ac6d098 (T94g's insert commit, whose code is T94f's close, e07b6a6). The coordinator's START for this drafter is `docs/planning/work/_coordinator/2026-12-01-T94g.1-drafter-start.txt` (SHA256 `86a2242276432b82c3ae0b9d28ce4682dcefa11253bc1f07c322a4591366e13e`, matched).

## 1. Inputs

Every work file START lists was re-hashed before it was read, and each matched:
- `_coordinator/2026-12-01-T94g-worker-ruling-1.txt` `d095fb57…4e36`; `BUILD/returns/T94g-plan-check.md` `1853164b…35bf`;
- `BUILD/inserts/T94g/review-1.md` `e96962c4…7b0b` and `review-2.md` `2a2cea91…2e67`;
- `BUILD/inserts/T94g/ledger-lines.md` `b69db9ae…f725` and `notes.md` `c1846403…c5c0`, read after the design view below was formed;
- `_coordinator/2026-12-01-T94g-review-2-start.txt` `01705f23…dfadb`, with every file its § Inputs lists re-hashed equal: T94g's rulings 0 to 3, T94d's worker ruling 6, T94f's worker rulings 1 to 3, ruling 0 for T94o, ruling 1 for T94l, T94g's drafter returns 2 to 5, the four other reviews, and the seven later drafts (T94h to T94n);
- `_coordinator/2026-11-30-T94h-ruling-0.txt` `8729dbf5…a8e`; `BUILD/chain-notes.md` `b2fdfbf6…f38e`.

At ac6d098, read one file at a time with `git show`: T94g's committed contract (`a35ba7f2…6d2e`, matching START), T94e's and T94f's run ledgers, ADR-302 (in full; the others through T94g's contract and the chain notes), every in-scope DEFERRALS row, the manifest's invariants, operating rules, chain rows 95 to 96, REQ-DX-110's index row and § Plan extensions, the LEDGER's CURRENT STATE and PHASE LOG, the notes T94g's insert added, and the code § 3 cites. `git diff --stat e07b6a6 ac6d098` shows ac6d098 changed only docs, so every code line at e07b6a6 holds at ac6d098.

## 2. Choices

- **The numbering stays T94g's.** Deliverables 2 to 6 and AC2 to AC6 keep their numbers, so a later contract's "T94g's deliverable 6" reads as "T94g.1's deliverable 6" with no renumbering. Deliverable 1 and AC1 are pointers to T94g. Deliverable 7 (T94g's moved D-T54-4 and D-T53-3) and deliverable 8 (T94g's moved spill revision) were T94g's history, so their numbers are reused: 7 is the AC2 fix, and 8 is the stand-ins' removal, which T94g carried inside deliverable 10.
- **Cite, don't copy.** T94g's committed text for deliverables 2 to 6, with review round 2 applied, is the reviewed base. This contract cites it ("as its contract states it") and states only what changes: where the projection goes in the absence of a T94g stand-in, the member read from ADR-309, the summariser's request on the composed backend, and deliverable 7's form in every case that reads a request. This keeps the contract near half of T94g's length, and keeps one source for the shared text.
- **T94g's names are never guessed.** Every T94g item is "the member T94g's deliverable 1 names, as ADR-309 gives it", or ADR-309's section on what the composition owes the kernel's projection (worker ruling 1, point 3).
- **Two ADRs.** The first carries ADR-310's content. The second records deliverable 7, because it amends three landed ADRs in three parts (ADR-302 decision 7 in `sdk`, ADR-196 and ADR-232 in `context`) and records a form the coordinator rules.
- **The reading point is ac6d098,** the commit START fixes. The `kernel` lines move at T94g's close; the contract says so where it cites them.
- **The amendment notes** cover T94g's own contract and T95, T100 and T103 (START), and, as recommended, T94 and T94b to T94f, which name T94g for items now T94g.1's (ledger lines § 5).

## 3. The design question: AC2's first case

### 3.1 The facts at ac6d098

T94g's review round 2 (finding 1) and T94g's plan check named three gaps. Re-read from the code, each holds, and two more facts change their weight.

1. **Text and tool calls.**
   - The recorder's `ended` stores `canonicalize(terminalOf(end))` as the response (`sdk/src/defaults/run-model.ts:253–273`). The terminal (`:280–287`) has `type`, `stop`, `rawStop`, `responseModel`, `reasoningBlocks` and `toolCalls`, and the last two are counts (`contracts/src/model/seams.ts:139–150`).
   - `CallRecorder.ended(request, end)` gets only the terminal (`kernel/src/kernel.ts:296, :1506`), though the kernel collects every event of the attempt (`:1415, :1473`) and keeps them in its in-memory history (`:1538`).
   - The fold's model item takes `response` as its content (`context/src/transcript.ts:154–180`).
   - So the next request carries each earlier step as one assistant text part holding that JSON, with no text and no tool call. ADR-302 decision 7 marks this for REC.2 ("no part hands the recorder the response bytes") and names it in its revisit trigger. K4 §8 (`K4_model_plane.md:912`) has `model.call.completed` carry the "response by reference".
2. **Tool results.**
   - `requestParts` renders every history chunk as one text part under its role (`context/src/assemble.ts:794–798`), so a tool result is `{ role: "tool", content: [{ type: "text" }] }`.
   - **New: on the composed run this is a refusal, not a silent drop.** The composed route is `createAiSdkBackend()` (`sdk/src/defaults/model-route.ts:90`). Its `check` is `checkAnthropicRequest` (`model-aisdk/src/index.ts:238`). That check refuses `tool_message_invalid` when a `tool` message holds any part but `tool_result` (`model/src/wire.ts:151–157`).
   - The client runs the check before dispatch and ends the call `error` with class `invalid_request`, not retryable (`model/src/client.ts:482–495`). The kernel ends the run on a non-retryable error (`kernel.ts:1567–1569`). `promptOf`'s filter (`index.ts:120–141`) is never reached.
   - So with the stand-in projection replaced and nothing else changed, every composed run that makes a tool call fails at its next request.
   - **New: the pairing has no key.** A `tool_result` part needs the provider's call id (`types.ts:2556–2566`). No effect record carries it (`contracts/src/sources/effects.ts:112–167`; the intent's `correlationId` is the effect's own `e<n>`, :43–45). Only a rejection's raw `call` content does (`run-tools.ts:248–255`).
3. **A rejected call's typed error.**
   - `tools.call.rejected` is not among the fold's sources (`transcript.ts:93–102`). Its `rejection` and `errors` are inline in the body (`tools.ts:82–95`).
   - REQ-KRN-414 (spec:2818) answers such a call "on the same provider call id with a typed rejection", and REQ-KRN-406 (spec:2809) makes `tools.call.rejected` the record of "every call that fails intake".
4. **New: a settled call with no content.** The fold makes a `tool` item only from `outcome.result.content` or `outcome.message` (`transcript.ts:181–187`). `denied`, `timeout`, `cancelled`, `unknown`, `abandoned` and the crash-loop `tool_error` carry neither (`effects.ts:59–94`). Each such call goes unanswered in the next request, which a provider refuses for a `tool_use` with no `tool_result`.
5. **New, outside this insert's seam: the kernel's own answers.**
   - The kernel answers three cases itself and appends nothing: a call outside a read-only or plan run's set (`unknown_tool`, `kernel.ts:1675–1677`), an unparseable call (`:1678–1681`), and every call of a `max_tokens` step (`truncated_arguments`, `:1526–1534`).
   - `observe` calls only the seam and the guard (`:1247–1250`).
   - No projection over the ledger can answer these calls (REQ-POS-204). A malformed call replayed as a `tool_call` part is also refused `tool_call_arguments_invalid` (`wire.ts:161–167`).
6. **Context already owns the pair.**
   - K2 §3.5's history tier holds "tool calls and results as pairs" (`K2_context_compaction.md:405`), and K2 §3.6's P-transcript item carries a `pairId?` (`:550`, REQ-KRN-513), which the landed `TranscriptItem` lacks (`transcript.ts:40–61`).
   - `context`'s compaction keeps each tool result with "the nearest earlier assistant item" and refuses a plan that splits a pair (`context/test/compaction.test.ts:56–93`).
   - The `summarize` view renders its span through the same history (`assemble.ts:526–543`), so the summariser's request has the same parts.

### 3.2 The forms weighed

The criteria START set: each mechanism in the part that owns it; REQ-POS-204's rebuild through `readRequest` and `requestParts`; the provider's pairing; red-first tests; and the gate's verdict on each package.

| form | what it touches | what it closes | the gate | verdict |
|---|---|---|---|---|
| (a) `sdk`-only wrap over the run's client stream, a new ADR amending ADR-302 decision 7 | `sdk` (`run-model.ts`, `composed-run.ts:933`) | the first gap's storage only: `requestParts` still renders the stored response as one text part, so no `tool_call` reaches the body, and the next request is still refused | `sdk` internal; no export changes | not enough alone; it is the recommended form's `sdk` piece |
| (b) narrow fix in `context` | `context` (`transcript.ts` fold and sources; `assemble.ts` history render and `requestParts`) | the second to fourth gaps, and the first's rendering, once a stored response exists | a `TranscriptItem` member sizes `signature-changed` (`semver.mjs:175–181`): `context` 0.7.0, a pre-1.0 major (`:37–58`), with `sdk`'s `^0.6.0` (`sdk/package.json:36`) and T94g's `kernel` peer following. A form with no exported-type change sizes none | recommended, with (a)'s wrap and one `model` export |
| (c) narrow fix in `model-aisdk` | `model` too: the refusal is `model/src/wire.ts:151–157`, which `model-aisdk` calls as `check` and whose `renderAnthropicRequest` its body must equal (`index.ts:238, :280–296`) | none of the pairing: results become user text and the model's calls JSON text, a lossy form every dialect must copy; the third and fourth gaps stay open | `model` and `model-aisdk` patch or minor | rejected: it loosens a check K4 states, in a part that does not own the fault |
| (d) `sdk` reshape of the assembler's parts | `sdk` | the body, but the stored record, estimate, `checkPrefixStability` and `lastRequest` describe a request not sent; every other reader needs `sdk`'s mapping; a rejection still has no chunk | `sdk` only | rejected: `sdk` mechanism (§12.6; REQ-DX-110), and REQ-POS-204's rebuild through `requestParts` breaks |
| (e) `kernel`: `CallRecorder.ended` given the events | `kernel` | the first gap's hand-over only | `CallRecorder` prints whole: `kernel` `signature-changed`, a second pre-1.0 major after T94g's | not taken: T94g's stop rule keeps `CallRecorder`, and (a)'s wrap is ADR-302 decision 7's landed observe-only pattern |

### 3.3 The recommendation

**(a) + (b), with one additive `model` export.** Each piece goes in the part that owns it:
- `model`, which writes model attempts (`records.ts:1–8`; ADR-103), builds the stored response from the attempt's normalized events, in `contracts`' existing `ModelRequest` message vocabulary. So `context`, whose only edge is `contracts` (`package-graph.csv:25`), reads it with no new edge. It is `export-added`, `model` 0.5.1, and no range moves.
- `sdk` hands those events over with an observe-only wrap of `env.model`, beside the landed meter wrap (`composed-run.ts:932–933`), keyed by call and attempt as `identify` is.
- `context`, which owns the P-transcript and the request's parts, folds every answer and renders each turn's calls with their paired results.

`readRequest` and `requestParts` stay the one rebuild, so REQ-POS-204 holds byte for byte, and the summariser's request gets the same fix. Every case is red first at T94g's close.

**The open points the ADR settles:**
- the stored response's exact form;
- the `tool` item's member, which is K2's `pairId` plus the typed answer, or a narrower form;
- whether `TRANSCRIPT`'s `schemaVersion` (`transcript.ts:321`) moves;
- the pairing rule's edges: a credential placeholder inside a stored response, a compaction head, a refreshed prefix;
- the rendering of a call the kernel answered with no record. Omitting it from the rendered turn keeps the request valid until the kernel records it.

**Why `context` must change in any complete form.** The refusal comes from `requestParts`' own output, a text part in a `tool` message, which the contract's `ModelRequest` vocabulary and K4's check both rule out. The fold drops two classes of answer. The pairing key a `tool_result` needs exists only where `context` can pair by turn order. Every form that leaves `context` unchanged either loosens `model`'s check (c) or rebuilds the body outside `requestParts` (d).

### 3.4 Points for the coordinator

1. **Ruling 0 for T94g.1:** deliverable 7's form, and `context`'s version if it is 0.7.0. No form needs a breaking `contracts` change, so nothing is the operator's.
2. **The kernel's own unrecorded answers** (§ 3.1, item 5): to T94g by a ruling (it is building), to T94n as a part-source item, or to REC.2. The record belongs where `tools.call.rejected`'s rule puts it (REQ-KRN-406). The kernel could pass malformed and truncated calls through the plane's intake, which already has `unparseable` and `truncated_arguments`.
3. **T94g's `allowedTools` form.** `checkAnthropicRequest` refuses any `toolChoice` but `auto` (`wire.ts:102–103`). So `toolChoice: 'none'`, the form T94g's contract names for a `summarize` request's `[]`, would refuse every composed summariser call. T94g's worker is building ADR-309 now, so this is worth passing to it before the form is fixed.
4. **The size** (§ 5): about 2,100 raw, over the read budget before any overrun.

## 4. The row-by-row binding table

Evidence at ac6d098. "Home" is this insert unless it says otherwise.

| row | what it asks (short) | the seam | evidence at ac6d098 |
|---|---|---|---|
| D-T66-5 (composition clauses) | `assemble` in the model step over the recorded surfaces, plan text, instruction set, host facts and `DialectLayout`; the chunks through the request-body manifest; revision 2 through `model`'s recorder; `checkPrefixStability` finds nothing | the projection built in `buildRun` (deliverable 2), awaited by T94g's kernel; the recorder (deliverable 3) | `composed-run.ts:889` (`project: seams.project`), :879–918; `assemble.ts:832`; `requests.ts:84–135, :183`; `records.ts:43–60, :170`; `bodies.ts:550–555`. The awaited projection is T94g's (worker ruling 1, point 5); the skills index is D-T81-5's, at T94k |
| D-T75-3 (composition clauses and its note of 2026-11-20) | the chain bound from the plan; the observation; the fallback window; `dormantKnobs`; the state port; the summariser's role, guard, call and charge | the member T94g's deliverable 1 names, built in `buildRun` (deliverable 4) | `compact.ts:226–237, :414–460, :622`; `values.ts:32–35`; `coding.ts:110–121`; `run-budget.ts:176`; ADR-251:59; ADR-254 decision 11. The kernel half is T94g's |
| D-T76-3 (the port) | `createStatePort` as `ChainDeps.state` | the chain's deps (deliverable 4) | `block.ts:193`; chain notes, T76 (`TASK_STATE_PORT` refused unless the carrier is off). INV-K2-1's and -2's call sites are T94g's; the reference agent's compile is T95's |
| D-T69-5 (the later request) | a later request prints a spilled handle only after its binding commits | `checkPrinted` in the projection (deliverable 2) | `handles.ts:128, :236`; `effects.effect.settled@2` (ADR-304 decisions 6 to 8). Its settle clause is T94e's (met); its re-executed edit and refold case are T94n's (D-T94f-2) |
| D-T78-4 (the refold) | the message projection's history refolded from the transcript after a resume | the projection over the ledger's transcript in `buildRun`; `resumeInstructions` on `buildRun`'s `resumption` (deliverable 6) | ADR-260 decision 9; ADR-307 decisions 1 and 3; `composed-run.ts:196–212, :821–845`; `composed-resume.ts:43, :116`; `binding.ts:221–240`. Home: here, or T94j by the first cut |
| D-T21-1 (REQ-RUN-216) | the composed binding for `compact` and `instructions` | T94c's producers with this ticket's records; A1's `{ part: "context" }` in `extra` (deliverable 5) | `ledger.ts:25, :592–601`; `kernel.ts:231–240`; `overlays.ts:26–31`; `composed-run.ts:369–374` |
| D-T44-8 (`adapter.kind`) | the request record's `adapter.kind` admits `model-aisdk`'s kind | revision 2's own pattern in `contracts` (deliverable 3) | `model-aisdk/src/index.ts:68`; `bodies.ts:227–237, :550–555`; `identifiers.ts:23`; ADR-302 decision 7. Home: here, or T94n by the second cut |
| the `instructions` filler | the run's set, with file reads through the host port | the compile where a refusal reaches the kernel after the header; the filler a value; `RunContext.instructions` (deliverable 5) | `assembly.ts:84–88, :181–196`; `composed-run.ts:159–160, :860–877`; `compile.ts:62–71, :248, :517–532`; `files.ts:61`; `host.ts:42, :71, :148`; ADR-299 decisions 6 and 12; ADR-305 decisions 9 and 10 |
| the stand-ins | `ComposedRunSeams.project` and `.fillers`, and their test stand-ins | removed (deliverable 8) | `composed-run.ts:151–160`; `test/composed-support.ts:321–351`; ADR-301 decision 12; ADR-302 decision 12 |
| AC2's first case (no row) | each earlier step's text, tool calls and results in the body sent | the stored response (`model`), the wrap (`sdk`), the fold and `requestParts` (`context`) (deliverable 7) | § 3.1 |
| D-T94-1 | the split's moved items, noted | a dated note at insert and at close | its row's notes of 2026-11-28 to 2026-12-01 |

For the boundary only, each over this insert's records (ledger lines § 6.9): D-T52-7, D-T53-3 and D-T54-4 (T94n's), D-T67-3 and D-T81-5 (T94k's).

## 5. The size by file

Raw estimates, formatted code with tests, before any margin. T94g's worker sized deliverables 2 to 6 and the rest at about 1,685 (its plan check): D2 495 (source 275, tests 220), D3 255, D4 430, D5 285, D6 140, the stand-ins about 50, the scan about 10, and versions about 20. Deliverable 7 adds about 415. The per-file split of D3 to D6 is this drafter's, within the worker's totals.

| file or area | lines |
|---|---|
| `sdk/src/defaults/`: the projection, storage, `checkPrinted` and the first surface ~275 (D2); the recorder at revision 2 ~40 (D3); the chain, port, observation builder, summariser request assembler, state check and dormant report ~200 (D4); the compile, host reader, A1 producer and `RunContext` ~95 (D5); the `resumeInstructions` branch ~25 (D6); the model-client wrap and the response ~35 (D7); the seam members removed ~15 (D8) | ~685 |
| `sdk/test/`: D2 ~220, D3 ~105, D4 ~230, D5 ~190, D6 ~115, D7 ~45, `composed-support.ts`'s stand-ins ~35, the scan ~10 | ~950 |
| `model/src` and tests: revision 2's builder ~35 + 45 (D3); the response builder ~40 + 50 (D7) | ~170 |
| `contracts`: revision 2's `adapter.kind` pattern ~5 and its test ~25 (D3) | ~30 |
| `context/src` and tests: the fold ~40 and the history render and `requestParts` ~65, tests ~130 (D7) | ~235 |
| versions, ranges and the lockfile's importers | ~30 |
| **total** | **~2,100 (about 1,850 to 2,400)** |

By deliverable: 2 about 495; 3 about 255; 4 about 430; 5 about 285; 6 about 140; 7 about 415; 8 about 50; 9 about 10; versions about 30.

- **Against the budget.** About 2,100 is over the read budget of about 1,750 before any overrun. T94c landed about 2,627 against about 1,690, T94d about 3,250 against 1,735, T94e about 2,750 against 1,888, and T94f about 2,190 against 1,830 (20–90% over).
- **The cuts, in order** (contract, Notes, "Size"). None touches deliverable 7.
  - First, deliverable 6 to T94j (about 140): about 1,960.
  - Second, deliverable 3 to T94n (about 255, with about 90 more that moves with it): about 1,610.
  - Third, proposed, deliverable 4's summarising case to T94n (about 90): about 1,520.

  Re-lettering is not available, and every later insert is at or over budget. So the cuts go to T94j and T94n, as T94g's did.
- **Why deliverable 7 cannot be cut.** Without it the request after any tool call is refused before dispatch (§ 3.1, item 2), so deliverables 2 and 4 cannot pass on the composed run. And deliverable 4 cannot go without deliverable 2 (T94g's plan check: INV-K2-1 needs the state block's chunk in the request).

## 6. The later drafts' seams

Ledger lines § 8 lists every line of T94h's to T94n's drafts, at the hashes T94g's review round 2 START lists, that names T94g for an item now T94g.1's. Three findings recur:
- **"At `opened`"** for the instruction compile: T94i :49, T94k :55, :92 and :138, and T94n :63 and :142. T94g's review round 2 (finding 2) moved the compile to where a refusal reaches the kernel.
- **"T94g's deliverable 6"** in T94j (:65, :109, :259 and :538). It is T94g.1's, kept at that number.
- **"T94g's ADR"** for the projection, the surface, the compile, `RunContext`, `AssemblerConfig` and the segments, throughout T94k, T94l and T94n. Those are T94g.1's ADRs; the member is T94g's ADR-309.

## 7. Lengths

At 2026-12-01T06:11:57Z, filled for the dry run (base `ac6d098`, chainTip `stevenvitali/heniochos-spec1-t94f`, rounds "two", T94g's PR "#127", and the recommended form's line):
- the PHASE LOG line is 1,702 bytes, under 2,048; at T94g's close its base and chainTip have the same lengths, and "ten contracts" is as long as "four contracts";
- the Plan extensions line is 3,233 bytes;
- D-T94-1's note (§ 6.5) is 1,125 bytes.

No § 6 note contains a `|` (the applier asserts it).

## 8. Writes

- This directory (the three files) and the scratch directory `/private/tmp/claude-501/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/scratchpad/T94g.1-draft/` only. The scratch directory held the applier script and the validator's copy, and is deleted at the end.
- The harness keeps the background validator run's one-line output under the session's `tasks/` directory, as it does for every background command.

## 9. The validator dry run

**The copy.** A fresh `mktemp -d` copy under the scratch directory, built from `git -C /Users/stevenvitali/Heniochos archive ac6d098`. The applier script (`apply.py`, in the scratch directory, outside the copy) applied, at 2026-12-01T06:11:57Z:
- the contract, and its chain row after T94g's;
- § 2's Plan extensions line, filled with the recommended form's line;
- § 3's PHASE LOG line;
- § 4's edit (`nextTicket` T94g to T94g.1, `updatedAt` from the clock);
- notes 5.1 to 5.10, in their ten contracts;
- notes 6.1 to 6.9, in their thirteen rows.

`<base>` was filled `ac6d098`, `<chainTip>` `stevenvitali/heniochos-spec1-t94f` and `<ruling-0>` a stand-in path.

**The run.** `TMPDIR` and `--json` were inside the copy, in the foreground of a background shell. `check-build-memory.sh <copy> --json <copy>/.tmp/report.json` gave exit 0, 0 violations and 57 warnings. Compared line for line with `accepted-warnings.txt`, all 55 accepted lines appear, plus two new ones:
- this insert's `reqindex` line, as ledger lines § 7 gives it;
- `~ ledger: LEDGER nextTicket 'T94g.1' is not the lowest chain row that has not landed ('T94g'; …)`. It comes only from T94g being unlanded at ac6d098, and goes once T94g's close is the base.

The contract's one later edit ("deliverable 8 sizes it", one word in deliverable 7) changes no structure the validator reads. The copy and the scratch directory were deleted after the run.

## 10. Revision 1 (rulings 0 and 1 for T94g.1, with review round 1)

Revised at 2026-12-01T06:40:10Z. Ruling 1 (`docs/planning/work/_coordinator/2026-12-01-T94g.1-ruling-1.txt`, SHA256 `e401d46b5a1c93abeb1bc834b6f7f65d121dc2433c714a0ea308a4d167029d40`) was re-hashed equal, and so were the files it cites: ruling 0 (`2026-12-01-T94g.1-ruling-0.txt`, `d87a3370e3192bcfda164f0f45d4d530ad5c9781367a44552ddbcc8d3fef6bc0`), review 1 (`BUILD/inserts/T94g.1/review-1.md`, `fc3735fa04134c7e25178fcb6a727ae6a08a010af80d8e6c2c2aeda14b025da4`) and the coordinator's worker ruling 2 for T94g (`2026-12-01-T94g-worker-ruling-2.txt`, `ac24e9d91a0f32c4f2634fe6535737874763e367a9e1ea0e2f788114983a835a`), which ruling 0 cites. The review's new anchors were re-read at ac6d098 and hold: `liveContent` (`transcript.ts:376–387`), `spanText` (`compact.ts:1151–1172`), `pendingSummary` (:577–600), the reply check (:795–814), the applied summary (:1007–1012), `missingHeadings` (`summary.ts:63–66`), `readRequest`'s chunks (`requests.ts:111–126`), `liveContent`'s other readers (`requests.ts:194`, `oracle.ts:241`), `ToolPlane` (`wiring.ts:100–106`) and `CALL_REJECTIONS` (`vocabulary.ts:9–14`).

**Ruling 1, point by point:**
1. **Ruling 0, in full,** at each line review finding 6 lists:
   - "recommended" reads "the ruled form" throughout, and the stop rule names (c), (d) and (e) as forms not taken, with why;
   - `context` 0.7.0 is approved (deliverable 7, AC7, the seam list);
   - no `contracts` change for deliverable 7: the format-tag allowance is gone, the seam list's `contracts` line says so, and a need is a stop-rule item;
   - the `'none'` point is settled: deliverable 4 states worker ruling 2's form (no tool definitions, no `toolChoice`), and its case asserts `checkAnthropicRequest` passes on the composed route;
   - the `sdk` half of the kernel's rejections is in deliverable 7: the composed plane implements "the member T94g's worker ruling 2 adds, as ADR-309 names it" and records each of the three as `tools.call.rejected@1` through `rejectedDraft`, with a red-first case each and a mutant;
   - `run-tools.ts` is in the seam list, and a missing member is a stop-rule item with ruling 0's fallback;
   - notes 5.5 to 5.10 keep one redirect each, with the standard closing. 5.5 now redirects exactly what T94's note of 2026-12-01 names (D-T66-5, D-T75-3, D-T76-3);
   - note 6.5 names the split: the kernel half, the `ToolPlane` member, is T94g's; the `sdk` half, the record, is T94g.1's.
2. **Finding 1, taken.** Deliverable 7's `context` bullets add the review's `liveContent` text. The seam list and the stop rule add "and `liveContent` or `prepareHistory` and `spanText`, as the ADR names". The `context` tests add a compaction over a span holding a rejected call or a `denied` settle, which applies, red first.
3. **Finding 2, taken in the ruled form.** Deliverable 7's gaps gain the summariser's response. The ruled form stores a `compaction`-purpose call's `response` as its text, keyed by the call's first attempt, and a main call's in the parts form. The ADR states both forms and how a reader tells them apart. Deliverable 4 adds the applied-summary case, and AC11's D-T75-3 flip rests on it. The stop rule fires if the chain cannot read the text with no `compact.ts` change.
4. **Findings 3, 4, 5 and 7, taken as given:**
   - the `summarize` span's rendering with no tool definitions, marked for the live leg, is a point left to the worker;
   - AC3 and deliverable 3 gain the summariser rebuild's `allowedTools` clause;
   - deliverable 7's `requestParts` bullet gains the review's bytes-and-segment sentences;
   - the three pairing edges are in the points left to the worker;
   - note 5.1 gains worker ruling 2's sentence.
5. **Finding 8, taken.** Ledger lines § 8 gains T94h :265, T94k :16 and :246, T94l :16 and :279, T94m :236 and T94n :228, each to its redirect.
6. **Finding 9, the size.** It is re-stated as about 2,300 raw, with the `sdk` half and findings 1 and 2. The three cuts are kept in order, with ruling 0's form of the third and the review's clause appended. Cut 2 is marked for re-checking against ADR-309's route for stored references at the pre-review revision.
7. **Finding 10, the records.** The PHASE LOG line is re-measured, and the validator is re-run (below).

**Points not applied:** none. One reading: review finding 6 asks 5.6's and 5.7's "last sentences" dropped. Each now ends at its redirect with the standard "Nothing else here changes.", as 5.8 and 5.9 do; the sentences dropped are the ones the review quotes.

**Choices this revision makes:**
- The text form is "the turn's text parts, in order", so `model`'s one export serves both forms and the recorder picks by purpose.
- The third cut moves only the usage half (the `compaction` record and `usageLines`' own line, about 60). That leaves the wire-check assertion and the applied summary here, as the review's clause asks.
- The contract cites rulings 0 and 1 by path and SHA256, so the `<ruling-0>` placeholder is gone from both files.

**The size by file, revised:**

| file or area | lines |
|---|---|
| `sdk/src/defaults/`: as § 5 (~685), with the two response forms ~10 and the plane's member for the kernel's rejections ~30 | ~725 |
| `sdk/test/`: as § 5 (~950), with the response forms' cases ~15, the three rejection cases ~70 and the summarising case's applied summary and wire check ~30 | ~1,065 |
| `model/src` and tests | ~170 |
| `contracts` (D3's pattern only) | ~30 |
| `context/src` and tests: the fold ~40, the history render and `requestParts` ~65, a content-less answer's bytes ~25, tests ~150 | ~280 |
| versions, ranges and the lockfile's importers | ~30 |
| **total** | **~2,300 (about 2,050 to 2,600)** |

By deliverable: 2 about 495; 3 about 255; 4 about 460; 5 about 285; 6 about 140; 7 about 575; 8 about 50; 9 about 10; versions about 30. The cuts leave about 2,160, then about 1,815, then about 1,755.

**Lengths,** filled for the dry run (base `ac6d098`, chainTip `stevenvitali/heniochos-spec1-t94g`, the lengths T94g's close will give; rounds "two"; T94g's PR "#127"), at 2026-12-01T06:43:22Z:
- the PHASE LOG line is 1,716 bytes, under 2,048;
- the Plan extensions line is 3,628 bytes;
- D-T94-1's note (6.5) is 1,460 bytes.

The applier asserts no § 6 note holds a `|` and no placeholder is left unfilled.

**The validator dry run (revision 1).** It ran on a fresh `mktemp -d` copy of `git -C /Users/stevenvitali/Heniochos archive ac6d098` in the scratch directory, with every revised draft applied and filled as above. The applier lives outside the copy, and `TMPDIR` and `--json` were inside it. It gave exit 0, 0 violations and 57 warnings (report time 2026-12-01T06:43:26Z). Compared line for line with `accepted-warnings.txt`:
- all 55 accepted lines appear, and nothing accepted is missing;
- one new line is this insert's `reqindex` line, verbatim as ledger lines § 7 gives it;
- the other new line, `~ ledger: LEDGER nextTicket 'T94g.1' is not the lowest chain row that has not landed ('T94g'; …)`, comes only from T94g being unlanded at ac6d098.

The copy and the scratch directory were deleted afterwards.

## 11. Revision 2, the pre-review revision at T94g's close (ruling 2 for T94g.1)

Revised at 2026-12-01T07:18:01Z. Ruling 2 (`docs/planning/work/_coordinator/2026-12-01-T94g.1-ruling-2.txt`, SHA256 `1f53b6e35c1875e7ede6a4bb0baf9904fb2fb376bfb7dc839ad5a6562e2cb5e0`) was re-hashed equal. The drafts it answers were re-hashed equal too (d8bb15ec…5dd4, 2cfe2461…2ef0, e5d4e4d3…a87d).

**The reading point is c3a4bdd** (PR #127, base t94f), read one file at a time with `git -C /Users/stevenvitali/Heniochos show c3a4bdd:<path>`.
- `git diff --stat ac6d098 c3a4bdd` shows T94g changed only `kernel` (`src`, tests, API reports, `package.json`), `sdk/package.json`'s kernel range, the lockfile's kernel link, `lock-times.json`, ADR-309 and the records. So every `context`, `model`, `contracts`, `tools`, `effects` and `sdk/src` line cited at ac6d098 holds at c3a4bdd.
- The `kernel` lines are re-pointed to c3a4bdd:
  - `KernelDeps.compaction` :387;
  - `MessageProjection` :296–304, called at :1594–1602;
  - `ProjectionView` :278–287;
  - `CallRecorder` :306–313, `ended` at :1473;
  - `attempted` :1368, its events at :1382 and :1440;
  - INV-K2-1's check :1611–1614;
  - the tool filtering :1604–1610;
  - the non-retryable end :1690–1696;
  - the three `rejected` hand-overs :1646–1659, :1748–1758 and :1814–1823;
  - the batch :2088–2103;
  - `KernelState.call` and `.calls` in `state.ts:51–54`;
  - `ToolPlane.rejected` in `wiring.ts:106–115`;
  - `CompactionInput` and `CompactionPlane` in `compaction.ts:34–61`.
- **Versions at c3a4bdd:** `kernel` 0.10.0 with `@heniochos/context ^0.6.0` (`kernel/package.json:33`); `sdk` 0.5.0 with `@heniochos/context ^0.6.0` and `@heniochos/kernel ^0.10.0` (`sdk/package.json:36, :44`).
- **Read in full:** ADR-309, T94g's run ledger and its PR body. T94g landed at about 1,393 changed lines, against its plan check's deliverable 1 of about 900 plus worker ruling 2's 100 to 120: some 37% over.

**Ruling 2, point by point:**
1. **The reading point** moved to c3a4bdd throughout the contract and the ledger lines. The ADR is one, ADR-310 ("yours is ADR-310"). The earlier revisions' second ADR becomes ADR-310's second part, so AC12, deliverables 10 and 11, the Notes, and notes 5.2 to 5.4 say ADR-310.
2. **ADR-309's names** replace every "as ADR-309 gives it":
   - `KernelDeps.compaction?: CompactionPlane` and its four members `chain`, `observe`, `summary` and `invariant` (decision 1);
   - decision 2's route (nothing through the kernel; the state check keyed by `(call, attempt)`; the recorder given nothing new);
   - the awaited `MessageProjection` (3) and `attempted` (4);
   - K1's points (5) and the summariser's request form (Context, point 1);
   - INV-K2-1's and INV-K2-2's sites (7, 8), and the member's faults, `failed/seam_fault` with `seam: 'compaction'` (9), now a deliverable 4 case;
   - `ToolPlane.rejected(call, outcome)` (11), which the composed plane implements;
   - decision 15 for the gaps.

   Ruling 0's fallback, for T94g landing without the member, is withdrawn, since the member landed. Its stop-rule item now reads "cannot implement `ToolPlane.rejected` with `tools`' `rejectedDraft`".
3. **Decision 6, the call ordinals.** Each key was checked:
   - **The fold's call map and model items** key on `p.call` (`transcript.ts:142–180`): already the ordinal.
   - **`pendingSummary`** keys purpose by `p.call` at the first `requested` (`compact.ts:584–587`): already the ordinal.
   - **The pairing** pairs a turn with the `tool` items after it. A summariser's call never enters the transcript (`TRANSCRIPT_PURPOSES`), so it cannot split a turn from its answers. The ordinal is the turn's key.
   - **The recorder's first-attempt purpose** must key on `request.call`. This is new text, with a step-number mutant case.
   - **The projection's holdings** for `invariant` and the recorder. This is the one real seam: `ProjectionView` names the step, not the call or the attempt (`kernel.ts:278–287`). So deliverable 2 states the rule: never the step's number. The ADR names how the projection learns the call, by decision 6's rule over the lineage, or as the attempt just assembled, since `invariant` follows the projection in the same attempt (:1594–1614). A summariser-between-steps case shows it, with a step-number mutant. If neither holds without a `ProjectionView` or `CompactionPlane` change, it is a stop-rule item, as ADR-309's revisit trigger names.
   - **The resumed refold** keys on the ordinal. Deliverable 6's case holds a summariser's call between two main steps.
   - The ADR states the rule (deliverable 7, "The call-ordinal rule").
4. **Decision 10, the producers.** At c3a4bdd, `buildRun`'s `extra` is `effects`, `tools` and `egress` plus T94c's instance producers (`composed-run.ts:369–374`), so a plan with a `compact` instance already carries its `context` producer there. Deliverable 5 now states it firmly: on such a plan that instance producer, and on A1 a part-only `{ part: "context" }` added to `extra`. The resumed-producers test covers the reference agent and A1.
5. **Decision 12, the `context` edge.** `kernel/package.json`'s `@heniochos/context` peer moves `^0.6.0` to `^0.7.0`, as a range-only `kernel` change, with any `kernel` version move the gate requires. It is in deliverable 10's list, with no `kernel` source change. AC10 and AC13 name `kernel` in the diff and the semver gate.
6. **Notes 6.6 to 6.8 are withdrawn** (point 5). T94g's close notes of 2026-12-01 on D-T66-5, D-T75-3 and D-T76-3 already name T94g.1 for every composition clause those notes routed. Note 6.5 on D-T94-1 is trimmed to what T94g's note does not say: rulings 0 to 2 for T94g.1, the four rows only this insert notes, the earlier-steps item, the split of the kernel's own rejections, and the cuts. It is now 1,078 bytes.
7. **Cut 2's re-check** (point 6). The cut still stands as written. Decision 2 keeps `invariant` on the chunks the projection holds and the overflow fact's `inputTokens` on the observation, so nothing `KernelDeps.compaction` or the kernel needs moves with it. `observe` falls back to the counter over stored bytes when no revision-2 request is recorded. What moves:
   - revision 2's builder, `adapter.kind` and the recorder's references;
   - deliverable 2's chunk and assembly storage, AC2's chunk-reuse case, AC3's summariser-rebuild clause and deliverable 7's byte-for-byte rebuild case;
   - D-T66-5's recorder clauses with `checkPrefixStability`, and D-T44-8.
8. **The records at c3a4bdd:**
   - CURRENT STATE reads `nextTicket: T95`, `lastCompleted: T94g`, `chainTip: stevenvitali/heniochos-spec1-t94g` and `updatedAt: 2026-12-01T07:05:26Z`; § 4's edit changes `nextTicket` to T94g.1, with `updatedAt`;
   - the placeholder notes fill `<base>` as `c3a4bdd` and `<chainTip>` as `stevenvitali/heniochos-spec1-t94g`, and the fenced lines keep the literals;
   - `<T94g PR>` is written out as PR #127, a landed fact.
9. **The size** (point 8): about 2,360 raw, re-stated below.

**One point for the coordinator.** At c3a4bdd, T94g's close names this insert "T94g.1 (95g.1)" in its four DEFERRALS notes, its run ledger and its PR body (the LEDGER, BUILD_INDEX and ADR-309 do not use the label). My drafter START gave the manifest row as `| 95g | …`, and these drafts follow START: the chain row reads `95g`, and the notes say "chain row 95g after T94g". Which label the manifest and the notes use is the coordinator's to settle at the insert commit; the appended records keep whatever T94g's close wrote.

**The size by file at c3a4bdd:**

| file or area | lines |
|---|---|
| `sdk/src/defaults/`: § 10's ~725, with the projection's and the recorder's call-ordinal keys ~10 | ~735 |
| `sdk/test/`: § 10's ~1,065, with deliverable 4's member-fault case ~10 and the summariser-between-steps cases in deliverables 2 and 6 ~30 | ~1,105 |
| `model/src` and tests | ~170 |
| `contracts` (D3's pattern only) | ~30 |
| `context/src` and tests: § 10's ~280, with the summariser-between-steps fold case ~10 | ~290 |
| versions, ranges and the lockfile's importers, `kernel`'s `context` range among them | ~30 |
| **total** | **~2,360 (about 2,100 to 2,700)** |

By deliverable: 2 about 520; 3 about 255; 4 about 470; 5 about 285; 6 about 150; 7 about 590; 8 about 50; 9 about 10; versions about 30.

The three cuts, in order, leave about 2,210, then about 1,865, then about 1,805. That is still about 55 over the read budget before any overrun, so the plan check may need a ruling beyond them. No fourth cut is proposed here: every remaining piece is either deliverable 7, which keeps the next request valid, or a piece a later insert (T94k, T94l) builds on before T94n.

**Lengths,** filled for the dry run (base `c3a4bdd`, chainTip `stevenvitali/heniochos-spec1-t94g`, rounds "two"), at 2026-12-01T07:20:41Z:
- the PHASE LOG line is 1,678 bytes, under 2,048;
- the Plan extensions line is 3,891 bytes;
- D-T94-1's note (6.5) is 1,078 bytes.

The applier asserts no § 6 note holds a `|` and no placeholder is left unfilled.

**The validator dry run (revision 2).** It ran on a fresh `mktemp -d` copy of `git -C /Users/stevenvitali/Heniochos archive c3a4bdd` in the scratch directory, with every revised draft applied and filled as above. The applier lives outside the copy, and `TMPDIR` and `--json` were inside it. It gave exit 0, 0 violations and 56 warnings (report time 2026-12-01T07:20:45Z). Compared line for line with `accepted-warnings.txt`:
- all 55 accepted lines appear, and nothing accepted is missing;
- the one new line is this insert's `reqindex` line, verbatim as ledger lines § 7 gives it;
- there is no `nextTicket` warning, since T94g has landed.

The copy and the scratch directory were deleted afterwards.
