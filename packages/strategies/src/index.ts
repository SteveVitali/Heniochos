/**
 * `@heniochos/strategies`, T88's slice (SD-042, SD-053; spec §9.5; K1 §4): the control strategies,
 * each an implementation of `contracts`' `ControlStrategy` with pure `init`, `decide` and `reduce`
 * over a serialisable state rebuilt from ledger facts, emitting only typed directives and never
 * calling a model, tool, sandbox or store. C0 ships `toolLoop` and `verifyRetry`, the latter
 * `withVerification` around `toolLoop`; each declares a stable id, a semver version, a family, its
 * requirements and its knobs, read through registered readers. `selectStrategy` selects one from a
 * definition's `StrategyBinding`, as data. `contracts` is its only dependency, nothing imports the
 * kernel, and importing it does nothing.
 */
export { STRATEGIES, type SelectedStrategy, selectStrategy } from "./catalogue.js";
export { PART, knobIssue, knobRegistration, readStrategyKnobs } from "./knobs.js";
export { TOOL_LOOP_ID, type ToolLoopState, toolLoop } from "./tool-loop.js";
export {
  TASK_VALIDATORS,
  VERIFY_RETRY_ID,
  type VerificationOptions,
  type VerificationState,
  verifyRetry,
  withVerification,
} from "./verify-retry.js";
