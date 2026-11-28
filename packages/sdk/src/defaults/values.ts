/**
 * The values the reference coding definition binds, resolved from the parts that define them (SD-165;
 * REQ-DX-305; U2 §3.2): `budget`'s `default@1` execution envelope, the compaction component's knobs at
 * `context`'s defaults with U2's two provisional values, and the repair rounds at `verify-retry`'s
 * `maxRounds` default. Only U2's two values are typed here, each cited to U2:169.
 */
import { type Digest, type JsonObject, digest, unwrap } from "@heniochos/contracts";
import { type KnobSpec, readKnobs } from "@heniochos/contracts/compose";
import type { ControlStrategy } from "@heniochos/contracts/harness";
import type { ExecutionEnvelopePolicy } from "@heniochos/contracts/run";
import { DEFAULT_EXECUTION_ENVELOPE } from "@heniochos/budget";
import {
  COMPACTION_CHAIN_KNOBS,
  STATE_BLOCK_KNOBS,
  SUMMARIZE_OLDEST_KNOBS,
} from "@heniochos/context";
import { knobRegistration, verifyRetry } from "@heniochos/strategies";

const PART = "sdk";
/** A deep-frozen `v`. */
export const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    Object.values(v).forEach(freeze);
    Object.freeze(v);
  }
  return v;
};
/** T3's digest of `v`'s canonical form. */
export const digestOf = (v: unknown): Digest => unwrap(digest(v), PART);

/** U2 §3.2's two provisional compaction values (U2:169), not measurements: the only values typed in the definition. */
export const U2_COMPACTION_VALUES = freeze({
  stateBlockBudgetTokens: 4096,
  minSavingsTokens: 1024,
});
const REGISTRATIONS = [SUMMARIZE_OLDEST_KNOBS, COMPACTION_CHAIN_KNOBS, STATE_BLOCK_KNOBS] as const;
/** The compaction component's knobs: `summarize-oldest`'s, the compaction runner's and the state block's (T76's composition reading). */
export const COMPACTION_KNOBS: readonly KnobSpec[] = freeze(
  structuredClone(REGISTRATIONS.flatMap((r) => r.knobs)),
);

/** The values the definition binds: the execution envelope, the compaction component's knobs and the repair rounds. */
export interface CodingValues {
  readonly envelope: ExecutionEnvelopePolicy;
  readonly compaction: JsonObject;
  readonly repair: { readonly maxRounds: number };
}
/** The definition's values, resolved through each part's own registered readers, as copies the parts never share. */
export const CODING_VALUES: CodingValues = freeze({
  envelope: structuredClone(DEFAULT_EXECUTION_ENVELOPE),
  compaction: structuredClone(
    Object.assign({}, ...REGISTRATIONS.map((r) => readKnobs(r, { ...U2_COMPACTION_VALUES }))),
  ) as JsonObject,
  repair: {
    maxRounds: readKnobs(knobRegistration(verifyRetry as ControlStrategy<unknown>), {})
      .maxRounds as number,
  },
});
