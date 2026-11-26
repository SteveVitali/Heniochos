/**
 * The `instructions` part's ledger kinds, body schemas and refusals (T53; ADR-198; K5 §3.3). It writes
 * five of the six registered `instruction.*` kinds (owner `instructions`), each a bounded body stated
 * through the registry's kind fields. `instruction.refused` stays unstated: refusals are returned typed.
 * At C0 it is also the writer of five `trust.*` kinds, which `trust` owns (T80; Amendment 1, A-13;
 * ADR-264), appended under the `trust` producer.
 */
import { type Refusal, type SchemaRef, digest, refusal } from "@heniochos/contracts";
import type {
  InstructionChangeObservedBody,
  InstructionDiscoveredBody,
  InstructionRevealedBody,
  InstructionSelectedBody,
  InstructionSuppressedBody,
} from "@heniochos/contracts/harness";
import type {
  AdmittedSubject,
  TrustAdmissionProposed,
  TrustAdmissionStatus,
  TrustLoadRefused,
  TrustLoadVerified,
} from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";

export const PART = "instructions";
export const INSTRUCTION_KINDS = Object.freeze([
  "instruction.discovered",
  "instruction.selected",
  "instruction.revealed",
  "instruction.change_observed",
  "instruction.suppressed",
] as const);
export type InstructionKind = (typeof INSTRUCTION_KINDS)[number];

const schema = (id: string, hex: string): SchemaRef =>
  Object.freeze({ id, digest: `sha256:${hex}` }) as SchemaRef;
/** The committed body schema of each kind the part writes, and of the set and item records, by digest (a test holds each equal to its committed file). */
export const INSTRUCTION_SCHEMAS = Object.freeze({
  "instruction.discovered": schema(
    "heniochos/instruction/discovered@1",
    "6f94ff5618a93447f6d651b9f49797a5ac89fc3a48c13d97875bd137eea9ec7e",
  ),
  "instruction.selected": schema(
    "heniochos/instruction/selected@1",
    "c6dad0595e6f19f3a10f03bf77e5d316e0044c0d96e6be8a7ea15d5addc8f057",
  ),
  "instruction.revealed": schema(
    "heniochos/instruction/revealed@1",
    "558d8b137c4310b7833c8edc4719da5c5c73d8f5db51cbb4e3e1091e26751bbe",
  ),
  "instruction.change_observed": schema(
    "heniochos/instruction/change-observed@1",
    "9a166981c3dba4585a3500fac825ff801f4360813c87868f242570444c83e182",
  ),
  "instruction.suppressed": schema(
    "heniochos/instruction/suppressed@1",
    "de5775d5d44037188eea733c6e57e28a749c783222197654ee8637160fbb837e",
  ),
  set: schema(
    "heniochos/instruction-set@1",
    "b03c0e84dda23f4ed6422d10138e671d67d9c9ef0d5efbb7b2df0dba0a3017be",
  ),
  item: schema(
    "heniochos/instruction-item@1",
    "00a9bb5c9d8d41483ff71550e42d28941638e98d5a154b921a258241e912a844",
  ),
});
type Bodies = {
  "instruction.discovered": InstructionDiscoveredBody;
  "instruction.selected": InstructionSelectedBody;
  "instruction.revealed": InstructionRevealedBody;
  "instruction.change_observed": InstructionChangeObservedBody;
  "instruction.suppressed": InstructionSuppressedBody;
};
export const draft = <K extends InstructionKind>(kind: K, payload: Bodies[K]): EventDraft =>
  ({ kind, schema: INSTRUCTION_SCHEMAS[kind], payload }) as EventDraft;

/**
 * The `trust.*` kinds the loader writes at C0 (REQ-SEC-342's C0 slice and spec §8.3 as amended): the
 * three admission facts on the principal's authority stream and the two load facts on the run's.
 * `trust.verification.performed` and `trust.workspace.evaluated` are C1 and stay unstated.
 */
export const TRUST_KINDS = Object.freeze([
  "trust.admission.proposed",
  "trust.admission.recorded",
  "trust.admission.status",
  "trust.load.verified",
  "trust.load.refused",
] as const);
export type TrustKind = (typeof TRUST_KINDS)[number];
/** The producer part each `trust.*` draft is appended under: its owner's (ADR-103), not the writer's. */
export const TRUST_PRODUCER = "trust";
/** The committed body schema of each `trust.*` kind the loader writes, by digest (a test holds each equal to its committed file). */
export const TRUST_SCHEMAS = Object.freeze({
  "trust.admission.proposed": schema(
    "heniochos/trust/admission-proposed@1",
    "55fa86f854814c5592a87e2c3397fc3a5e2afb99f43d5c9d9909984236dc8f73",
  ),
  "trust.admission.recorded": schema(
    "heniochos/admission@1",
    "21c1ce7bef21872d7b4bb706721f260d81dd13048eb86b197f1a00d5499176a8",
  ),
  "trust.admission.status": schema(
    "heniochos/trust/admission-status@1",
    "0e2dacee9b0548fa26c9d55a9da7f6d0ed7d715a0a809e3180874f4331b4d548",
  ),
  "trust.load.verified": schema(
    "heniochos/trust/load-verified@1",
    "d9110784a58242494a2e44674577035ac8d225a82ab61784a2d9e2023013cb27",
  ),
  "trust.load.refused": schema(
    "heniochos/trust/load-refused@1",
    "b4d348b559c9045c41ebc8f8d4198ced4a749cf9111c1028982b37087a1eb64a",
  ),
});
type TrustBodies = {
  "trust.admission.proposed": TrustAdmissionProposed;
  "trust.admission.recorded": AdmittedSubject;
  "trust.admission.status": TrustAdmissionStatus;
  "trust.load.verified": TrustLoadVerified;
  "trust.load.refused": TrustLoadRefused;
};
export const trustDraft = <K extends TrustKind>(kind: K, payload: TrustBodies[K]): EventDraft =>
  ({ kind, schema: TRUST_SCHEMAS[kind], payload }) as EventDraft;

/** The part's refusal codes and what each refuses. Most reuse other parts' codes (sandbox, budget, context, effects, kernel, the `trust/*` code parts and the C0 refusals). */
export const INSTRUCTION_REFUSALS = Object.freeze({
  path_escape:
    "a path leaves its root: an absolute path, an empty, `.` or `..` segment, or a link whose target is outside the root",
  path_ambiguous:
    "one spelling could name two files: a case or normalization alias, or a link inside the root",
  root_ambiguous:
    "roots repeat an id or overlap, a root is not a directory, or a target names no selected root",
  source_changed: "the file read is not the file selected: it changed between selection and read",
  instruction_scope_unknown:
    "an opaque operation with no bounded scope cannot claim complete rule coverage",
  instruction_not_bound: "only a source the run's set bound and has not suppressed is revealed",
  required_instruction_unavailable:
    "a required source was suppressed, or its bound bytes cannot be read",
  required_over_budget: "required instructions exceed a byte or token cap; nothing is truncated",
  static_asset_over_budget:
    "a static instruction asset counts more tokens than its declared budget",
  bounds_exceeded:
    "a fixed C0 cap (roots, files, depth, entries, targets, principal sources or version bindings) is exceeded",
  token_count_unknown: "a count the check needs is unknown, and a count is never guessed",
  estimate_not_hard: "a hard token limit needs an exact or conservative full-request bound",
  budget_insufficient:
    "the step or call ceiling times the static prefix exceeds the input-token ceiling",
  content_ref_invalid: "captured instruction content is a keyed content reference",
  digest_mismatch:
    "the stored set, or an extension's tree or executable, does not match the digest recorded for it",
  seam_missing: "a dependency the operation needs was not supplied",
  feature_unavailable:
    "C0 refuses an HTTP MCP server (Amendment 1, A-16); its identity clause is C1",
  extension_invalid: "an extension names one resolution form, and a stdio server its executable",
  install_script:
    "an extension's install step, packaged or declared, is refused at C0 and never executed (T15's code)",
  not_admitted: "a load or a status change needs an active, recorded admission",
  revoked: "the admission is revoked or quarantined",
  scope: "in-process placement needs a machine-scope admission carrying the tcb statement",
  summary_changed:
    "an update that changes its capability summary or provenance expectations needs full re-consent",
  admission_rewrite: "an admission is recorded once, and its status history is only appended",
  admission_not_recorded: "the admission group was not committed to the principal's stream",
  admission_store_exposed:
    "the admission store lies inside a repository or a root a compiled sandbox profile reaches",
});
export type InstructionRefusalCode = keyof typeof INSTRUCTION_REFUSALS;
/** The reason an optional source is excluded: it does not fit the budget left after the sources before it. */
export const EXCLUSION_REASON = "optional_over_budget";
/** The schema of the reason codes an exclusion names (`heniochos/instructions/reason-codes@1`). */
export const INSTRUCTION_REASONS: SchemaRef = Object.freeze({
  id: "heniochos/instructions/reason-codes@1",
  digest: (
    digest([...Object.keys(INSTRUCTION_REFUSALS), EXCLUSION_REASON]) as {
      readonly value: SchemaRef["digest"];
    }
  ).value,
}) as SchemaRef;
export const refuse = (
  code: InstructionRefusalCode,
  reason: string,
  path?: readonly (string | number)[],
): Refusal => refusal(code, reason, path);

/**
 * The skills loader's refusal codes (T81) and what each refuses. A YAML refusal from the parse seam
 * keeps its own code (`YAML_REFUSAL_CODES`), and a load check keeps T80's (`digest_mismatch`,
 * `not_admitted`, `revoked`). A skill refused here is returned typed, with its input bytes as content:
 * no ledger kind records it at C0.
 */
export const SKILL_REFUSALS = Object.freeze({
  frontmatter_invalid:
    "a SKILL.md is strict UTF-8 that opens and closes YAML frontmatter with `---` lines around a mapping",
  field_missing: "a required field (`name`, `description`) is absent",
  field_invalid:
    "a field's value is out of its constraint; nothing is coerced, trimmed or repaired",
  field_unknown: "the frontmatter holds a key the pinned format does not define",
  unsupported_name_profile:
    "a Unicode name the prose admits but the native profile, ASCII only, refuses",
  unsupported_field_profile:
    "a value the pinned prose admits but a native cap refuses: a length or count past it, or all whitespace",
  name_mismatch: "the name differs from its parent directory's name",
  skill_file_missing: "a skill directory holds no SKILL.md at its root",
  skill_source_invalid: "a selected skill is a source namespace and the digest of an admitted tree",
  skill_ambiguous:
    "two skills in reach share a logical name, and no compiled mapping tells them apart",
  skill_unavailable:
    "the skill or activation is not in this catalogue, and no substitute is chosen",
  invocation_not_explicit:
    "only an authenticated explicit invocation activates a skill; a model proposal or a mention does not",
  not_authenticated: "the invocation's auth session did not verify",
  path_escape: "a resource path leaves the skill's immutable root, or names something outside it",
  path_ambiguous: "two entries differ only by case or normalization, or a path names one by alias",
  resource_missing: "the skill's verified tree holds no such file",
  resource_cyclic: "a read returns to the body or to a resource on its own reference chain",
  resource_unreached: "a read names as its referrer a resource this activation has not delivered",
  bounds_exceeded:
    "a skills cap (sources, entries, index, tree, body, read, depth or count) is exceeded; nothing is cut",
  digest_mismatch:
    "the resumed catalogue differs from the version the run recorded, or a tree from its digest",
  not_admitted: "a disclosure or script needs an active admission of the skill's tree, read now",
  sandbox_unavailable: "a script runs only in a placement that enforces a sandbox",
  script_invalid:
    "a script call names a contained file, an absolute interpreter and a bounded timeout, and its proposal is that call",
  script_denied: "the decision point denied this script call",
  seam_missing: "a dependency the skills loader needs was not supplied",
  config_invalid: "a configured cap is a positive integer no larger than its C0 cap",
  content_ref_invalid: "delivered skill content is captured as keyed content",
});
export type SkillRefusalCode = keyof typeof SKILL_REFUSALS;
export const refuseSkill = (
  code: SkillRefusalCode,
  reason: string,
  path?: readonly (string | number)[],
): Refusal => refusal(code, reason, path);
