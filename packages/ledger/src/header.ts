/**
 * The run header (SD-058; ADR-112; REQ-RUN-202, REQ-RUN-201; R2 §3.3 `RunHeader`, §3.5). A run's
 * first commit group is its header, in this order and nothing else: `ledger.run.created` at seq 1;
 * `compose.plan.bound` whenever the run has a plan; `authority.grants.bound` whenever `authority`
 * admitted the run (REQ-ARCH-1008; S3:684 places it after the plan binding; ADR-186);
 * `kernel.strategy.bound` for a native kernel run; then `ledger.run.started`, or the terminal
 * `ledger.run.refused`. A run is a line: a branch is a fork
 * into a new run whose header records the source run and the exclusive source position. `RunHeader`
 * is `contracts/run`'s record; `headerGroup` builds its group and `headerOrderBreak` checks any group.
 */
import {
  type ContentRef,
  RUN_OUTCOMES,
  type RecordRef,
  type RunCreatedBody,
  type RunRef,
  type SchemaRef,
} from "@heniochos/contracts";
import type { EventDraft, RunHeader } from "@heniochos/contracts/run";

export const SPEC_VERSION = "heniochos/ledger@1";
export const CREATED = "ledger.run.created";
export const PLAN_BOUND = "compose.plan.bound";
export const GRANTS_BOUND = "authority.grants.bound";
export const STRATEGY_BOUND = "kernel.strategy.bound";
export const STARTED = "ledger.run.started";
export const REFUSED = "ledger.run.refused";
/** The run's terminal kinds, one per outcome: the last event of a run (R2 §3.5). */
export const TERMINAL_KINDS: readonly string[] = RUN_OUTCOMES.map((o) => `ledger.run.${o}`);
/** Kinds a run stream takes only in its header. */
export const HEADER_KINDS: readonly string[] = [
  CREATED,
  PLAN_BOUND,
  GRANTS_BOUND,
  STRATEGY_BOUND,
  STARTED,
];

/**
 * The digest of each header body's committed schema (`packages/contracts/schemas/…`), as canonical
 * JSON; a test holds each equal to the committed file, so a regenerated schema moves it.
 */
export const HEADER_SCHEMAS = {
  [CREATED]: {
    id: "heniochos/ledger/run-created@1",
    digest: "sha256:0e2d56d8d2781b9e9e8612ba96031dfd09809870864e0c586d7cd04f37a6445d",
  },
  [PLAN_BOUND]: {
    id: "heniochos/compose/plan-bound@1",
    digest: "sha256:fa1f837092aac1a072729ce50c045f608c26507bfdad0bfe54187efb33951a2e",
  },
  [STARTED]: {
    id: "heniochos/ledger/run-started@1",
    digest: "sha256:4c781a530c8614c443224893903ef302d0fb8f734d334125fdf342faa3754243",
  },
  terminal: {
    id: "heniochos/terminal-outcome@1",
    digest: "sha256:8fc73e879affd1d32c43c5c8a9689f74f36a5a134d66492db545da6d8087f9b4",
  },
} as const satisfies Record<string, SchemaRef>;

/**
 * The index of the first draft that breaks the header order in a run's first group, or -1 when the
 * group is a header. A later group holding a header kind breaks it too (`first` false).
 */
export function headerOrderBreak(kinds: readonly string[], first: boolean): number {
  if (!first) {
    return kinds.findIndex((k) => HEADER_KINDS.includes(k));
  }
  if (kinds[0] !== CREATED) {
    return 0;
  }
  let at = 1;
  if (kinds[at] === PLAN_BOUND) {
    at += 1;
  }
  if (kinds[at] === GRANTS_BOUND) {
    at += 1;
  }
  if (kinds[at] === STRATEGY_BOUND) {
    at += 1;
  }
  if (kinds[at] !== STARTED && kinds[at] !== REFUSED) {
    return at;
  }
  return at === kinds.length - 1 ? -1 : at + 1;
}

/**
 * The header group a `RunHeader` states, for `run`, at writer fence 1, with the run's captured task by
 * reference. `causes`, when given, is every header draft's envelope cause: a scoring run's header is
 * caused by its subject's terminal event (REQ-EVAL-306; SD-161; T91).
 */
export function headerGroup(
  header: RunHeader,
  run: RunRef,
  task?: ContentRef,
  causes: readonly RecordRef[] = [],
): readonly EventDraft[] {
  const created: RunCreatedBody = {
    specVersion: SPEC_VERSION,
    conversation: header.conversation,
    principal: header.principal,
    participantClass: header.participantClass,
    ...(header.correlate ? { correlate: header.correlate } : {}),
    ...(header.parent ? { parent: header.parent } : {}),
    ...(header.forkOf ? { forkOf: header.forkOf } : {}),
    ...(header.continues ? { continues: header.continues } : {}),
    ...(task ? { task } : {}),
    // The envelope a kernel run is admitted under, beside the plan's (SD-128; T64).
    ...(header.effectiveEnvelope ? { effectiveEnvelope: header.effectiveEnvelope } : {}),
  } as RunCreatedBody;
  const draft = (kind: string, schema: SchemaRef, payload: unknown): EventDraft =>
    ({ kind, schema, ...(causes.length ? { causes: [...causes] } : {}), payload }) as EventDraft;
  return [
    draft(CREATED, HEADER_SCHEMAS[CREATED], created),
    ...(header.plan
      ? [draft(PLAN_BOUND, HEADER_SCHEMAS[PLAN_BOUND], { run, binding: header.plan })]
      : []),
    ...(header.grantsBound
      ? [draft(GRANTS_BOUND, header.grantsBound.schema, header.grantsBound.payload)]
      : []),
    ...(header.strategy
      ? [draft(STRATEGY_BOUND, header.strategy.schema, header.strategy.payload)]
      : []),
    header.start === "started"
      ? draft(STARTED, HEADER_SCHEMAS[STARTED], { fence: 1 })
      : draft(REFUSED, HEADER_SCHEMAS.terminal, header.start.refused),
  ];
}
