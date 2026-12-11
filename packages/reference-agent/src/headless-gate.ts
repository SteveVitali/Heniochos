/**
 * The headless client's presentation gate (SD-167; REQ-DX-316's C0 slice; U2 §5.2's `content` kind
 * and presentation receipt; ADR-378). Under `content: "plaintext"` and `--format jsonl`, after the
 * run's terminal record and before its result and the drain, the client exports the result's content
 * references to the `presentation@1` destination with `plaintext: true`, and writes their bytes as
 * `content` records only once the export has answered:
 * - **After a committed decision.** The answer is a `success`, whose receipt names T70's recorded
 *   decision and delivers plaintext for the whole selection, and the buffer holds exactly the bytes
 *   the references' `byteLength`s sum to. The receipt is kept in the presentation cache under each
 *   reference, and a reference's bytes are written only while the cache holds its receipt. The
 *   decision is on the principal's authority journal, so it is read from the answer, never the run.
 * - **Whole or not at all.** A refused, unknown or stopped export, a buffer past its bound, an answer
 *   or a count that does not account for the selection, or bytes that are not UTF-8 write no `content`
 *   record: the buffer is discarded, the output keeps the references, and stderr takes one stable code.
 * - **Cut by a stop.** Nothing is exported once the dispatcher has a stop, and `Dispatch.stop` is read
 *   before each record: once it is set no later record of the export is written, and the cut makes the
 *   result say `outputComplete: false`.
 * Under `--format json`, which writes only the result, no export is made and no decision recorded: the
 * result keeps its references, and stderr takes `PRESENTATION_CODES.referencesOnly`.
 */
import type { contracts, contractsEngine } from "@heniochos/sdk";
import type { Dispatch } from "./headless-dispatch.js";
import { type CliOutput, type CliRecordBody, contentChunks } from "./headless-output.js";
import type { Presentation } from "./presentation.js";

/** The gate's own stable stderr codes (ADR-378); a refused or stopped export's code is its own. */
export const PRESENTATION_CODES = Object.freeze({
  /** A `content: "plaintext"` request under `--format json`: the result keeps references only. */
  referencesOnly: "presentation/references-only",
  /** The buffer passed its bound, and is discarded whole. */
  pastBound: "presentation/bound-exceeded",
  /** The answer or the buffer does not account for the selection, which is discarded whole. */
  mismatch: "presentation/count-mismatch",
});
/** The shared scope of a composed run's plan document, which no principal owns (T94n.9). */
const PLANS = "plans";

type Content = Extract<CliRecordBody, { readonly kind: "content" }>;
type Reply = contractsEngine.EngineReply<contractsEngine.EngineMutationResult>;
/** What a plaintext export's receipt answers (`content/export`'s result). */
interface Exported {
  readonly decision?: object;
  readonly delivery?: string;
  readonly items?: number;
  readonly stopped?: string;
}

/** The presentation cache's key of `ref`: its erasure scope, epoch and keyed digest, in that order. */
const presentationKey = (ref: contracts.ContentRef): string =>
  `${ref.erasureScope}#${String(ref.epoch)}#${ref.digest}`;

/** The receipt of `reply` if it accounts for `selection` and `bytes`, else the code it is refused with. */
function admitted(
  reply: Reply,
  selection: readonly contracts.ContentRef[],
  bytes: Uint8Array | undefined,
): { readonly receipt: object } | { readonly code: string } {
  if (reply.kind === "error") {
    return { code: reply.error.data.code };
  }
  const answer = reply.value;
  if (answer.class !== "success") {
    return { code: answer.refusal.code };
  }
  const sent = answer.receipt.result as Exported;
  if (sent.stopped !== undefined) {
    return { code: sent.stopped };
  }
  if (bytes === undefined) {
    return { code: PRESENTATION_CODES.pastBound };
  }
  const total = selection.reduce((n, ref) => n + ref.byteLength, 0);
  const isWhole =
    sent.decision !== undefined &&
    sent.delivery === "plaintext" &&
    sent.items === selection.length &&
    bytes.byteLength === total;
  return isWhole ? { receipt: answer.receipt } : { code: PRESENTATION_CODES.mismatch };
}

/**
 * Exports `refs`, less the plan document, to `presentation` through `client` and writes their bytes
 * through `out` once the answer admits them, reading `d`'s stop before the export and each record.
 * Answers true when a stop cut the writing, so the output is incomplete.
 */
export async function presented(
  presentation: Presentation,
  client: contractsEngine.EngineClient,
  refs: readonly contracts.ContentRef[],
  out: CliOutput,
  d: Pick<Dispatch, "stop">,
): Promise<boolean> {
  const selection = refs.filter((ref) => ref.erasureScope !== PLANS);
  if (selection.length === 0 || d.stop !== undefined) {
    return false;
  }
  const { answer, bytes } = await presentation.buffered(() =>
    client.content.export({
      operationId: `op-${crypto.randomUUID()}`,
      selection,
      destination: presentation.destination.id,
      plaintext: true,
    }),
  );
  try {
    const checked = admitted(answer, selection, bytes);
    if ("code" in checked || bytes === undefined) {
      await out.diagnose("code" in checked ? checked.code : PRESENTATION_CODES.pastBound);
      return false;
    }
    // Every reference's records are built before any is written: bytes not UTF-8 write none.
    const byRef: { readonly ref: contracts.ContentRef; readonly records: readonly Content[] }[] =
      [];
    let at = 0;
    for (const ref of selection) {
      const chunks = contentChunks(ref, bytes.subarray(at, at + ref.byteLength));
      at += ref.byteLength;
      if (!chunks.ok) {
        await out.diagnose(chunks.error.code);
        return false;
      }
      byRef.push({ ref, records: chunks.value as readonly Content[] });
    }
    for (const { ref, records } of byRef) {
      const key = presentationKey(ref);
      out.presentations.set(key, checked.receipt);
      for (const record of records) {
        if (d.stop !== undefined || out.presentations.get(key) !== checked.receipt) {
          return true;
        }
        await out.record(record);
      }
    }
    return false;
  } finally {
    bytes?.fill(0);
  }
}
