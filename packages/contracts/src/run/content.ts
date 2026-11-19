/**
 * The content model's byte forms and the capture-time redactor seam (SD-062, SD-064; ADR-142,
 * ADR-144; spec §5.1; R2 §3.3 `ContentInput`, §4.3 `ContentResult`, §7.1). A JSON Schema cannot
 * carry bytes or a method, so these are declared here over the generated records (ADR-023): the
 * `ledger` part implements the content store and the default redactor, and every producer that
 * captures content (the model, tools, effects and governance parts) types against them.
 */
import type { CallOptions } from "../cancellation.js";
import type {
  ArtifactRef,
  ContentClass,
  ErasureScopeRef,
  LossEntry,
  RecordRef,
  Refusal,
} from "../generated/types.js";

/** Bytes to capture: their media type, and their class (absent or unknown reads as captured `content`). */
export interface ContentInput {
  readonly bytes: Uint8Array;
  readonly mediaType: string;
  readonly class?: ContentClass;
}
/**
 * A content read. Only `ok` carries bytes; `erased`, `redacted` and `expired` name the system-stream
 * record that removed them; `missing` is a reference with no committed blob (a defect, R2 F12);
 * `corrupt` is bytes that fail authentication or their digest; `unavailable` is a typed refusal of
 * the read, such as an unavailable keystore. A read never falls back to anything else.
 */
export type ContentResult =
  | {
      readonly state: "ok";
      readonly bytes: Uint8Array;
      readonly mediaType: string;
      readonly losses: readonly LossEntry[];
    }
  | { readonly state: "erased"; readonly scope: ErasureScopeRef; readonly by: RecordRef }
  | { readonly state: "redacted"; readonly by: RecordRef; readonly replacement?: ArtifactRef }
  | { readonly state: "expired"; readonly by: RecordRef }
  | { readonly state: "missing" }
  | { readonly state: "corrupt" }
  | { readonly state: "unavailable"; readonly refusal: Refusal };
/** A redaction's output: the bytes to store and one loss entry per replacement in them. */
export interface RedactionResult {
  readonly bytes: Uint8Array;
  readonly losses: readonly LossEntry[];
}
/**
 * The capture-time redactor seam (REQ-RUN-226): it runs over content before it is written and
 * returns the bytes to store, each replacement recorded as a loss entry without the original. C0's
 * default replaces the credential-pattern set's matches (SD-175); C1 adds configurable PII detectors.
 */
export interface Redactor {
  redact(bytes: Uint8Array, options?: CallOptions): RedactionResult | Promise<RedactionResult>;
}
/** What a run's creator hands the ledger with its header: the run's task, captured into the run's erasure scope and referenced from `ledger.run.created`. */
export interface RunContent {
  readonly task?: ContentInput;
}
