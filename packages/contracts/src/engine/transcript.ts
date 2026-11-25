/**
 * The binding conformance suite (REQ-DX-220, REQ-SCOPE-313): one recorded transcript, replayed request
 * by request through a binding, each response compared with the recorded one in canonical form. The
 * in-process binding passes it at C0, and every later wire binding must pass the same transcript.
 */
import type { CallOptions } from "../cancellation.js";
import { canonicalize } from "../canonical.js";
import type { EngineBinding, EngineTranscript, TranscriptReport } from "./seams.js";

const canon = (v: unknown): string | null => {
  const r = canonicalize(v);
  return r.ok ? r.value : null;
};

/** Replays `transcript` through `binding` in order; a response that differs from the recorded one is a mismatch. */
export async function replayTranscript(
  binding: EngineBinding,
  transcript: EngineTranscript,
  options?: CallOptions,
): Promise<TranscriptReport> {
  const mismatches: { index: number; method: string }[] = [];
  for (const [index, x] of transcript.exchanges.entries()) {
    const got = canon(await binding(x.request, options));
    if (got === null || got !== canon(x.response)) {
      mismatches.push({ index, method: x.request.method });
    }
  }
  return Object.freeze({
    passed: mismatches.length === 0 && transcript.exchanges.length > 0,
    exchanges: transcript.exchanges.length,
    mismatches: Object.freeze(mismatches),
  });
}
