REVIEW REVISE. All 15 inputs and the 7 later drafts matched their hashes. I read code only at ac6d098, one file at a time with `git show`. There are 2 blocking findings, 7 advisory ones, and the list of lines ruling 0 changes.
1. **Blocking: an answer with no content never renders, and it breaks compaction.** `liveContent` skips an item with no content (`context/src/transcript.ts:376–387`), and `prepareHistory` reads only through it (`edits.ts:214`). The planner covers every uncovered item (`compact.ts:650–656`), but `spanText` refuses `content_unavailable` for a covered item with no live ref (`compact.ts:1151–1172`). `checkPrefixStability` and the oracle also read `liveContent` (`requests.ts:194`, `oracle.ts:241`). Deliverable 7's `context` list (draft :92–96, :124, :136) leaves this out. After :94 add «`liveContent` skips an item with no content (`transcript.ts:376–387`), and `prepareHistory`, the compaction's `spanText` and `checkPrefixStability` read through it (`edits.ts:214`; `compact.ts:1151–1172`; `requests.ts:194`). The ADR names where a content-less item's typed answer becomes bytes, and a compaction over a span holding a rejected call or a `denied` settle applies.» In :124 and :136 add «and `liveContent` or `prepareHistory` and `spanText`, as the ADR names». Add that compaction case to deliverable 7's `context` tests.
2. **Blocking: the chain reads a `compaction` call's `response` as the summary text.** `pendingSummary` takes that `response` (`compact.ts:577–600`), and the reply check decodes it and looks for `## <heading>` lines (`:795–814`; `summary.ts:63–66`). An uncapped reply's ref becomes the applied summary itself (`:1007–1012`). T94d's canonical JSON has no such lines, so at ac6d098 a composed summarising compaction always ends `fallback: 'evict'`. Ruling 0's message-parts JSON keeps it that way. T94g's summarising case (T94g :227) passes anyway. Add to deliverable 7's gaps «**The summariser's response.** The chain reads a `compaction` call's recorded `response` as the summary's text and reuses it as the applied summary (`context/src/compact.ts:577–600, :795–814, :1007–1012`; `summary.ts:63–66`). The ADR states that call's stored form so the summary applies. `ModelRequest.purpose` (`types.ts:2531`), keyed by the call's first attempt because a retry reads `retry`, lets the recorder store its text with no `compact.ts` change.» Add to deliverable 4's tests «the summarising case applies its summary with no `fallback`, and the next body holds the head's text». AC11's D-T75-3 flip rests on that case.
3. **Advisory: the summariser's request.** It takes the span's parts (ruling 0, point 1) with no tool definitions (worker ruling 2), and the span is cut by position (`assemble.ts:534–538`). No source in the tree states whether the provider accepts `tool_call`/`tool_result` parts with no tools defined, and `checkAnthropicRequest` does not test it (`wire.ts:85–181`), so AC4 passes offline either way. `requestParts` also still returns the stable tier's tools beside `allowedTools: []` (`:790–792, :810`). Add to :273 «how a `summarize` span's calls and results render with no tool definitions, marked for the live leg if unrecorded». Add to AC3 «a summariser call's rebuild applies ADR-309's `allowedTools` form to `requestParts`' output».
4. **Advisory: the rebuild sees only chunks.** `readRequest` hands `requestParts` each chunk's segment and bytes and nothing else (`requests.ts:111–126`; `assemble.ts:780–804`). `segment.source` is a closed `contracts` enum (`types.ts:7939`), and a `tool_error` with a message folds as plain bytes (`transcript.ts:183`). Append to :95 «Each part, its pairing and `isError` derive from the chunk's bytes and segment alone, so `readRequest` rebuilds them. The ADR states how a `tool_error` with a message is flagged.»
5. **Advisory: the pairing's edge cases.** Pairing by turn order is correct because the batch runs one call at a time (`kernel.ts:1947–1959`). Ruling 0's list of edge cases lacks three, which I would add to :273:
   - a turn with fewer answers than calls, from a batch cut short (`:1948–1950`) or a crash before resume;
   - a call omitted mid-turn under ruling 0's fallback, which shifts every later result by one;
   - a redacted reasoning block, refused `continuation_missing` (`wire.ts:168–177`).
6. **Ruling 0 changes these draft lines.**
   - **Contract:**
     - :17, :27, :39, :82, :89, :267–272 and :277: "recommended" becomes the ruled form, and the stop rule at :134 names (c), (d) and (e) as forms not taken.
     - :99: `context` 0.7.0 is approved.
     - :103 and :123: no `contracts` change; the worker stops and returns.
     - :76, :138 and :279: the `'none'` point is settled, and the summariser case asserts that `checkAnthropicRequest` passes.
     - :88, :97, :150, :158, :186, :212, :218, :273 and :278: the `sdk` half. The composed plane implements "the member T94g's worker ruling 2 adds, as ADR-309 names it" and records `tools.call.rejected@1`, with a red-first case for each rejection. A missing member is a stop-rule item, and :273 takes "how a malformed call renders".
     - :125: add `run-tools.ts`.
     - :280–290: restate the size with the `sdk` half, and mark the third cut as ruled.
   - **Ledger lines:**
     - § 2: the form slot, "routed by that ruling", the size and the conditional notes clause.
     - § 3: the form, the size and "ten contracts".
     - § 5: the intro.
     - 5.6 to 5.10 cut to one redirect each: drop 5.6's and 5.7's last sentences, 5.8's "T94g.1 also replaces…", 5.9's "The summariser's call…", and 5.10's "whose first plan-check cut…" clause and last sentence.
     - 6.5: name how the kernel's own rejections are split between T94g and T94g.1.
7. **Advisory: note 5.1 leaves out worker ruling 2.** T94g's text still reads "`[]` as `toolChoice: 'none'`" (T94g :142), and 5.1 is its only note (worker ruling 1, point 6). Append «By the coordinator's worker ruling 2 for T94g (`2026-12-01-T94g-worker-ruling-2.txt`, SHA256 `ac24e9d91a0f32c4f2634fe6535737874763e367a9e1ea0e2f788114983a835a`), deliverable 1's summariser request carries no tool definitions and no `toolChoice` (`model/src/wire.ts:102–103`), and `ToolPlane` gains one optional member for the calls the kernel rejects itself; ADR-309 records both.»
8. **Advisory: ledger-lines § 8 misses seven later-draft lines** that name T94g for T94g.1's items:
   - T94h :265 and T94l :279, "context and instructions (T94g)";
   - T94k :16 and T94l :16, which say T94g bound context and instructions;
   - T94k :246, "T94g's projection and compile", which should read T94g.1's;
   - T94m :236 and T94n :228, "the context plane (T94g)", which should read "T94g and T94g.1".
9. **Advisory: the size and the cuts.**
   - About 2,100, plus about 100 for the `sdk` half and about 100 for findings 1 and 2, is about 2,300 raw.
   - At T94c–T94f's 20–90% overrun that lands at 2,750–4,350. All three cuts (about 575) still leave about 1,725 raw before any overrun, so all three are likely.
   - Cut 3 would take away the summariser's wire-check assertion, which ruling 0 (point 3) and worker ruling 2 (point 1) place here, and finding 2's evidence. Append to :290 «; the summariser request's `checkAnthropicRequest` assertion and its applied summary stay here».
   - Re-check cut 2 against ADR-309's route for stored references (:64) at the pre-review revision.
10. **Records.**
    - check-build-memory ran once, on a fresh `git archive ac6d098` copy with every draft applied and filled as the drafter filled them. It exited 0 with 0 violations and 57 warnings: the 55 accepted lines, § 7's `reqindex` line verbatim, and the expected `~ ledger: LEDGER nextTicket 'T94g.1' is not the lowest chain row that has not landed ('T94g'; …)`, which comes only from T94g being unlanded.
    - The filled PHASE LOG line is 1,702 bytes. Ruling 0's form and size add about 150–250, so re-measure it against 2,048.
    - These all hold at ac6d098: the chain row's form, the Plan extensions line (3,230 bytes), the two CURRENT STATE lines, the phrases and owners in 6.1–6.9, and the lines 5.1–5.10 cite. § 5 and § 6 cover every committed file that names T94g.

**What holds:**
- All six of START's facts hold at ac6d098. One precision: the run ends `failed/model_error` with `errorClass: 'invalid_request'`, unless the envelope's retry policy lists that class (`table.ts:71, :158–165`).
- The cut is faithful: deliverables 2–6 with AC2–AC6, the stand-in removal, ADR-310's content and all eight rows. T94g's round-2 fixes carry over by reference, and host safety holds.
- The draft asks `kernel` for nothing beyond ADR-309's member, the awaited projection, the `ToolPlane` member and the summariser's request form.
- `rejectedDraft` takes a `PreparedRejected` the plane can build (`tools/src/intake.ts:406–423`), so the `sdk` half needs no `tools` change.
- `model` 0.5.1 and `context` 0.7.0 are sized right (`semver.mjs:16–18, :175–191`).

**Operator-only points:** none. The forms for findings 1–3 are the coordinator's to rule, and any `contracts` need goes back to the coordinator under ruling 0.

**Writes:** none despite the rules. The one allowed scratch copy (`mktemp -d` under `scratchpad/T94g1-review1/`, with TMPDIR and `--json` inside) is deleted. The harness also saved three oversized command outputs (`biuaytghn.txt`, `bzld3v09z.txt`, `b86i2109o.txt`) in `~/.claude-episteme-2/projects/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/tool-results/`.