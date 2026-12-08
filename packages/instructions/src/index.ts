/**
 * `@heniochos/instructions` (spec §9.2; K5 Part A and §7): the instructions part, its C0 core (T53;
 * SD-134, SD-198; ADR-198 to ADR-200). The ordered instruction set a run binds, with every source's
 * exact version and content reference, scope, trust, byte count and inclusion state; scope selection by
 * explicit root, action and every target, refusing ambiguity; repository instructions captured as
 * labelled, encrypted, untrusted content; reveal of pre-bound bytes only, pending-next-run changes and
 * immediate suppression; compile-time version bindings re-folded on resume; and prompt accounting with
 * deterministic exclusions, static asset budgets and the one static-prefix consistency check. And the
 * C0 extension trust rules (T80; SD-142; ADR-264): digest identity, the load-time tree recheck, no
 * install path, content-addressed admissions on the principal's authority stream with their
 * append-only status, self-declared permissions as requests, inert repository resources, re-consent
 * on a changed update, and the C0 `trust.*` facts, which this loader writes for `trust` (A-13). And
 * the C0 skills loader (T81; ADR-265): frontmatter read against the pinned format without coercion, a
 * catalogue of qualified names bound to admitted trees, progressive labelled disclosure on an
 * authenticated invocation only, contained bounded resources, the recheck at every disclosure and
 * script call, and scripts as per-call sandboxed effects. It imports `contracts` only. The
 * instructions kit, the conformance matrix and the docs page are T81a's.
 */
export {
  ADMISSION_STREAM,
  type AdmissionDecision,
  type AdmissionEntry,
  type CodeBearing,
  type Consent,
  type DeclaredPermissions,
  admissionAddress,
  admissionReader,
  admissionStream,
  admit,
  checkAdmissionStore,
  checkUpdate,
  commitAdmission,
  currentRecord,
  declaredClaims,
  foldAdmissions,
  readAdmissions,
  reconcileAdmissions,
  selectLoadable,
  statusChange,
} from "./admission.js";
export {
  type InstructionFold,
  foldInstructions,
  observeChanges,
  resumeInstructions,
  revealInstruction,
  suppressInstruction,
} from "./binding.js";
export {
  C0_CAPS,
  type Candidate,
  INSTRUCTION_WRAPPER,
  type InstructionAccounting,
  type InstructionBudget,
  PENDING_NOTICE,
  STATIC_ASSETS,
  type SegmentAccount,
  type StaticAsset,
  type StaticPrefixReport,
  type TokenCounter,
  checkStaticAssets,
  checkStaticPrefix,
  selectWithinBudget,
  wrapInstruction,
} from "./budget.js";
export {
  type BoundInstructions,
  type BoundRoot,
  type BoundSource,
  type ChannelResolver,
  type CompileDeps,
  type ContentPort,
  INSTRUCTIONS_SLOT,
  type InstructionEntry,
  type InstructionSelection,
  NATIVE_PROFILE,
  type PrincipalInstruction,
  type VersionRequest,
  type VersionSubject,
  type WorkspaceRoot,
  compileInstructions,
  sourceConfiguration,
} from "./compile.js";
export {
  FIELD_LIMITS,
  SKILL_FIELDS,
  SKILLS_PIN,
  SKILLS_PROFILE,
  SKILLS_PROFILE_DIGEST,
  type SkillFile,
  readSkillFile,
} from "./frontmatter.js";
export {
  SCRIPT_TIMEOUT_MS,
  SKILL_SCRIPT_SPEC,
  SKILL_SCRIPT_TOOL,
  type ScriptBudget,
  type ScriptIntent,
  type ScriptOutcome,
  type ScriptRequest,
  type ScriptRun,
  scriptRequirement,
} from "./scripts.js";
export {
  type AuthSessionCheck,
  type ResourceRequest,
  SKILL_CATALOGUE_REQUEST,
  SKILL_LIMITS,
  SKILL_WRAPPER,
  type SkillActivation,
  type SkillAttribution,
  type SkillCatalogue,
  type SkillDelivery,
  type SkillEntry,
  type SkillIndex,
  type SkillInvocation,
  type SkillLimits,
  type SkillRefused,
  type SkillSource,
  type Skills,
  type SkillsConfig,
  type SkillsDeps,
  catalogueChannel,
  createSkills,
} from "./skills.js";
export {
  type EntryKind,
  type InstructionFiles,
  type ListedEntry,
  foldName,
  nodeFiles,
  segments,
} from "./files.js";
export {
  EXCLUSION_REASON,
  INSTRUCTION_KINDS,
  INSTRUCTION_REASONS,
  INSTRUCTION_REFUSALS,
  INSTRUCTION_SCHEMAS,
  type InstructionKind,
  type InstructionRefusalCode,
  SKILL_REFUSALS,
  type SkillRefusalCode,
  TRUST_KINDS,
  TRUST_PRODUCER,
  TRUST_SCHEMAS,
  type TrustKind,
  trustDraft,
} from "./kinds.js";
export { type Applicable, type InstructionAction, type Target, forAction } from "./scope.js";
export {
  EXTENSION_KINDS,
  type ExtensionIdentity,
  type ExtensionKind,
  type ExtensionRef,
  type ExtensionResolver,
  IDENTITY_DIGESTS,
  IDENTITY_SCHEME,
  INSTALL_HOOKS,
  INSTALL_REASONS,
  type IdentifyDeps,
  type InstalledExtension,
  type LoadRefused,
  type LoadVerified,
  RESOLUTION_FORMS,
  type ResolutionForm,
  TREE_LIMITS,
  type Tree,
  type TreeFile,
  identify,
  installSteps,
  offersInstall,
  subjectOf,
  treeDigest,
  verifyLoad,
} from "./trust.js";
export { instructionsFromAssembly } from "./assembly.js";
