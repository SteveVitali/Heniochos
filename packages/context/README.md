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

Views, budgets and notices (T67; ADR-233, ADR-234):

- **Views.** `assemble` takes K1's `ContextNeed`. `full` renders all four tiers. `fresh` keeps the stable and context tiers and puts one prompt in place of history. `metadata_only` puts one descriptor there instead: every live history span with its handle (or its item), kind and size, and a preview cut at `previewBytes` on a character boundary, never the span's content. `summarize` is the summariser's request: the stable tier with tools disabled by an empty allowed-tools restriction, and the covered span, with no context tier and no notice. The record names the view, and the prefix rule holds between `full` requests.
- **Accounting and budgets.** Every `AssemblyRecord` counts tokens per tier and per source with the counter's method and error bound. `admitContext` counts the static prefix (the stable and context tiers as the first request renders them), refuses a static tier over its declared budget (`AssemblerConfig.budgets`) with `static_budget_exceeded`, and then calls the injected `checkStaticPrefix`, SD-198's one helper from `@heniochos/instructions`, which admits or refuses. Admission never warns (Amendment 1, A-09).
- **The budget notice.** `budgetNotice` renders the budget part's warning as one deterministic line in the volatile tier, the dimension's consumed and remaining figures. It is the only fact of the execution envelope that the model sees.

Tool-output offloading is T68's and compaction T75's. The summariser, the state block, the conformance kit and the docs page are T76's; the kit cases of T66 and T67 wait in `test/assembly.ts` and `test/budgets.ts`.
