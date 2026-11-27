/**
 * `@heniochos/context` (spec §9.1; K2; U1 §5.6): the context part, its C0 event-sourced core (T52; SD-131,
 * SD-132; ADR-194 to ADR-196). R1 family 9's three kinds with numbered epochs; one handle grammar with
 * lineage-monotonic ordinals and the handle table; the C0 edits `replace` and `refresh_prefix`; typed
 * placeholders for credential-pattern segments and for erased, redacted or expired content; and the
 * P-transcript projection on the `contracts/run` contract, re-folded with the rest on resume. It imports
 * `contracts` only. The assembler (T66; SD-133; ADR-232) renders the stable, context, history and
 * volatile tiers as provenance-tagged chunks with the `AssemblyRecord`, keeps each epoch's prefix stable,
 * reuses recorded chunks by reference on resume and rebuilds a request from the ledger alone. T67
 * (ADR-233, ADR-234) adds `ContextNeed`'s four views, the static-tier budgets and the static-prefix
 * refusal at admission through SD-198's injected helper, and the `budget` notice. T75 (SD-144; ADR-251)
 * adds the compaction chain on the model-free path: pure planners applied as overlays, `summarize-oldest`
 * with its eviction mode, window resolution with provenance, the reactive overflow path, the
 * directives, the per-turn cap and thrash guard, declared knobs with `dormant` reporting, and one
 * `context.compaction.recorded` per directive. T75a (SD-143; ADR-252) adds the task-state fold over
 * K2's classes S1 to S9 with its digest, the real state port behind the chain, and STATE-PRES-1's
 * recorded-run oracle. T76 (ADR-253) adds the code-rendered state block behind the real state port,
 * its token budget with overflow moved to bound handles, the research-only state carrier, and the
 * INV-K2-1 and INV-K2-2 checks; the summariser role is T76a's.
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
export {
  ASSEMBLY_ARTIFACT,
  type Assembled,
  type AssemblerConfig,
  type AssemblerDeps,
  type AssemblyArtifact,
  type AssemblyInput,
  type SummaryInstruction,
  CONTEXT_KNOBS,
  type Chunk,
  type ChunkCounter,
  type DialectLayout,
  type NoticeProvider,
  type RecordedRequest,
  type RecordedSurface,
  type RequestParts,
  type RunContext,
  type HostSnapshot,
  type StablePlan,
  type StaticBudgets,
  type StepView,
  assemble,
  requestParts,
} from "./assemble.js";
export {
  type AdmissionDeps,
  type BudgetWarning,
  type BudgetWarnings,
  type ContextAdmission,
  type StaticPrefixCheck,
  admitContext,
  budgetNotice,
} from "./budgets.js";
export {
  type PrefixFinding,
  REQUESTED_WITH_ASSEMBLY,
  type RequestReader,
  checkPrefixStability,
  lastRequest,
  readRequest,
  toolSetChange,
} from "./requests.js";
export {
  COMPACTION_CHAIN_KNOBS,
  type ChainConfig,
  type ChainDeps,
  type CompactionChain,
  type CompactionNeed,
  type CompactionObservation,
  type CompactionPlan,
  type CompactionStrategy,
  type DormantKnob,
  type Finished,
  KEPT_PIN_LIMIT,
  type OverflowFact,
  type PlannerItem,
  type PlannerView,
  REACH_TRIGGER,
  type FinishInput,
  type RecordedSummary,
  type ResolvedWindow,
  SUMMARIZE_OLDEST,
  SUMMARIZE_OLDEST_KNOBS,
  type StatePort,
  type StateRecord,
  type StrategyPlan,
  type SummaryParams,
  type SummaryRequest,
  THRESHOLD_KNOBS,
  checkCompactionBindings,
  createCompactionChain,
  dormantKnobs,
  pendingSummary,
  resolveWindow,
  summarizeOldest,
} from "./compact.js";
export {
  SUMMARY_TEMPLATE,
  SUMMARY_TEMPLATE_DOCUMENT,
  type SummaryTemplate,
  missingHeadings,
  templateRef,
  templateText,
} from "./summary.js";
export { type CallUsage, type UsageLine, usageLines } from "./usage.js";
export {
  STATE_CLASSES,
  type StateClass,
  type StateItem,
  TASK_STATE_FORMAT,
  TASK_STATE_PORT,
  type TaskState,
  type UnfilledState,
  foldTaskState,
  stateLines,
} from "./state.js";
export {
  type RenderOptions,
  STATE_BLOCK_KNOBS,
  STATE_INVARIANT_VIOLATED,
  type StateBlock,
  type StateOverflow,
  type StatePortDeps,
  checkStateInvariant,
  createStatePort,
  renderStateBlock,
} from "./block.js";
export {
  type CompactionChecks,
  type RequestRenderer,
  STATE_CHECKS,
  type StateCheck,
  type StateCheckId,
  type StateOracleDeps,
  checkStatePreservation,
} from "./oracle.js";
export { type AssembledContext, type ContextAssembler, contextFromAssembly } from "./assembly.js";
