/**
 * `@heniochos/context` (spec §9.1; K2; U1 §5.6): the context part, its C0 event-sourced core (T52; SD-131,
 * SD-132; ADR-194 to ADR-196). R1 family 9's three kinds with numbered epochs; one handle grammar with
 * lineage-monotonic ordinals and the handle table; the C0 edits `replace` and `refresh_prefix`; typed
 * placeholders for credential-pattern segments and for erased, redacted or expired content; and the
 * P-transcript projection on the `contracts/run` contract, re-folded with the rest on resume. It imports
 * `contracts` only. The assembler (T66), the assembly budgets and notices (T67), tool-output offloading
 * (T68), compaction (T75) and the summariser, state block and kit (T76) build on it.
 */
export {
  CONTEXT_KINDS,
  CONTEXT_REASONS,
  CONTEXT_REFUSALS,
  CONTEXT_SCHEMAS,
  type ContextKind,
  type ContextRefusalCode,
} from "./kinds.js";
export {
  BINDING_SITES,
  type BindingSpec,
  type BoundHandle,
  EMPTY_TABLE,
  HANDLE_KIND_OWNERS,
  HANDLE_TABLE,
  type HandleKinds,
  type HandleRead,
  type HandleTable,
  type LiveResolution,
  type ResolveDeps,
  bindHandles,
  bindingsOf,
  checkBindings,
  checkPrinted,
  handleKinds,
  nextHandle,
  parseHandle,
  printHandle,
  readHandle,
  resolveHandle,
} from "./handles.js";
export {
  type ContextFold,
  type ContextState,
  EMPTY_VIEW,
  TRANSCRIPT,
  TRANSCRIPT_PURPOSES,
  type TranscriptItem,
  type TranscriptRole,
  type TranscriptSource,
  type TranscriptView,
  foldLineage,
  liveContent,
  resumeContext,
} from "./transcript.js";
export {
  type EditRequest,
  type Placeholder,
  type PrepareDeps,
  type RenderedItem,
  editDrafts,
  messageDraft,
  placeholderText,
  prepareHistory,
} from "./edits.js";
