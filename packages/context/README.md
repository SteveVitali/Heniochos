# @heniochos/context

The context part owns a run's context items, their epochs and the handles that keep off-context artifacts addressable. Every view it gives is folded from the run's ledger events, so a resume or a replay rebuilds it, and the part keeps no state of its own. It imports `@heniochos/contracts` only.

This is the C0 event-sourced core (T52; ADR-194 to ADR-196):

- **Events.** R1 family 9's three kinds, `context.message.appended`, `context.compaction.recorded` and `context.edit.recorded`, each durable with `replay` retention. Every edit starts the next epoch and only appends: nothing earlier is removed.
- **Handles.** One grammar, `<kind>:<n>`, over kinds registered to an owning part (`out` and `proc` to tools, `hist` and `in` to context, and `_`-prefixed extensions). A position is never an address. An ordinal is one more than its kind's maximum over the run's lineage, folded from the binding events, so no counter exists outside the fold.
- **The handle table** (`HANDLE_TABLE`) resolves a handle to `available` or to a typed `erased`, `redacted`, `expired`, `missing`, `unknown` or `ended` state. `readHandle` is the C0 dereference path for `out` and `hist`, and it never returns empty bytes for missing content. `checkPrinted` refuses a request that prints a handle before its binding committed.
- **Edits.** `editDrafts` drafts `replace` and `refresh_prefix` on a step boundary; `rewind` and `omit` are refused at C0.
- **Placeholders.** `prepareHistory` replaces credential-pattern segments and erased, redacted or expired items with typed placeholders, and drafts the edit that records each one before the next request. A missing, corrupt or unreadable blob refuses assembly.
- **P-transcript** (`TRANSCRIPT`) folds the lineage and applies overlays and edits in seq order. It declares its sources, has no drops and synchronous lag, and never includes a judge call. `resumeContext` re-folds the transcript, the handle table, the epoch and the state record from the ledger alone.

The assembler (T66; ADR-232):

- **Tiers.** `assemble` renders four tiers in provider order. The stable tier holds the plan's tool declarations in the surface's order, its system prompt and then framework text, as structural chunks identical across runs of one plan. The context tier holds the instruction files in K5's order, each tagged with path, scope and digest, the metadata-only skills index and the host snapshot, rendered once at run start and placed by K2's default for the dialect. History is the live items' recorded bytes. Volatile notices come after the last history chunk, and a step's time appears only under the `stepTime` knob, as its recorded time.
- **Records.** Every chunk is one segment with its tier, source, reference, class, trust, role, digest and token count. The `AssemblyRecord` gives the tier ranges, the three tier-end boundaries and, on a dialect with a bounded lookback, the lookback guard. Both are stored as a structural artifact that `model.call.requested` revision 2 references, and the chunks are the request's request-body chunks, so `readRequest` and `requestParts` rebuild a request from the ledger alone.
- **Prefix stability.** Within an epoch each request's non-volatile chunks extend the last one's, or the assembler refuses `prefix_unstable`. `checkPrefixStability` is the conformance check over a recorded run. A tool-set change is appended, with an allowed-tools restriction for a removal, where the dialect allows it; otherwise `toolSetChange` drafts the `refresh_prefix` edit that opens a new epoch.
- **Resume.** The lineage's last recorded request (`lastRequest`) supplies the stable and context chunks by reference. A re-render is only a check, and a mismatch is recorded.

The assembly budgets and notices are T67's, tool-output offloading T68's and compaction T75's. The summariser, the state block, the conformance kit and the docs page are T76's; T66's kit cases wait in `test/assembly.ts`.
