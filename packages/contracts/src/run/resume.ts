/**
 * The resumer's injected writer of a reconstructed model call (SD-079; T41; R4 §3.3 step 6;
 * REQ-RUN-403; ADR-103's owner enforcement): `model` is the sole writer of model attempts, so a
 * resumer that closes a call a driver stop cut off appends the draft `model`'s builder returns,
 * under `model`'s producer. `effects` and the kernel take the builder injected; neither imports
 * `model`. `model`'s `failedDraft` is one.
 */
import type { Result } from "../result.js";
import type { EventDraft, ModelError, Refusal, StructuralRef } from "../generated/types.js";
import type { ContentInput } from "./content.js";

/** What a reconstruction states about the cut-off call: its ordinal and attempt, the abort, the driver stop, and whether the provider may have executed tools. */
export interface ReconstructedCallInput {
  readonly call: number;
  readonly attempt: number;
  readonly error: ModelError;
  readonly reconstructed: "driver_stop";
  /** Set when the request's recorded effect ceiling is above `observe` (REQ-ARCH-918, REQ-RUN-318). */
  readonly providerEffects?: "may_have_run";
  readonly step?: number;
}
/** `model.call.failed`'s builder: the draft, and any structural artifacts its body references, or the refusal that builds nothing. */
export type ReconstructedCallBuilder = (
  input: ReconstructedCallInput,
) => Result<
  {
    readonly draft: EventDraft;
    readonly artifacts: readonly { readonly ref: StructuralRef; readonly input: ContentInput }[];
  },
  Refusal
>;
