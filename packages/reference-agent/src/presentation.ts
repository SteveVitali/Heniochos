/**
 * The `presentation@1` destination (SD-167; REQ-DX-316's C0 slice; U2:204; ADR-378). The reference
 * engine's one configured export destination, joined to its composition as `LiveCoreDeps.exports`
 * through `createReferenceEngine`'s `createComposition` binding. It fills memory and writes nothing:
 * plaintext reaches stdout only through the headless client's gate (`headless-gate.ts`), once the
 * export's committed answer is in hand.
 * - **One export at a time.** `deliver` names no export, so `buffered` opens one buffer at a time, each
 *   call waiting for the one before it to close; a chunk delivered while no buffer is open is dropped.
 * - **A copy of each chunk.** T70 zero-fills a chunk once `deliver` settles, so `deliver` copies it
 *   into memory of its own: a chunk may be a view of the item's bytes (a Node `Buffer`'s `slice` is),
 *   so its own `slice` would share them.
 * - **The bound.** A buffer holds at most `limit` bytes. Past it, every byte the buffer held is
 *   zero-filled and dropped, the buffer answers no bytes, and `deliver` still settles, so the export
 *   ends and frees its run's slot.
 */
import type { ExportDestination } from "@heniochos/sdk";

/** The destination's id, an `id("destination")`, which admits no `@`: its kind is `presentation@1`. */
export const PRESENTATION_DESTINATION = "presentation-1";
/** The most plaintext bytes one export's buffer holds (ADR-378): 64 content chunks of 64 KiB. */
export const PRESENTATION_LIMIT_BYTES = 4_194_304;

/** The engine's `presentation@1` destination, and the one export its buffer is open for. */
export interface Presentation {
  /** The destination the composition is given, as `LiveCoreDeps.exports`' one entry. */
  readonly destination: ExportDestination;
  /**
   * Opens a buffer, awaits `exporting` (the export call whose chunks fill it), closes the buffer, and
   * answers the call's answer with a copy of the bytes delivered meanwhile, in order, or with none once
   * they passed the bound. The caller zero-fills the bytes it is given.
   */
  buffered<T>(
    exporting: () => Promise<T>,
  ): Promise<{ readonly answer: T; readonly bytes?: Uint8Array }>;
}

interface Held {
  readonly chunks: Uint8Array[];
  size: number;
  isPastBound: boolean;
}
/** Zero-fills and drops every chunk `b` holds. */
function dropped(b: Held): void {
  for (const chunk of b.chunks) {
    chunk.fill(0);
  }
  b.chunks.length = 0;
}

/** A `presentation@1` destination whose buffer holds at most `limit` bytes per export. */
export function createPresentation(limit = PRESENTATION_LIMIT_BYTES): Presentation {
  let open: Held | undefined;
  let turn: Promise<void> = Promise.resolve();
  const destination: ExportDestination = Object.freeze({
    id: PRESENTATION_DESTINATION,
    async deliver(chunk: Uint8Array) {
      const b = open;
      if (b === undefined || b.isPastBound) {
        return;
      }
      if (b.size + chunk.byteLength > limit) {
        b.isPastBound = true;
        dropped(b);
        return;
      }
      b.chunks.push(new Uint8Array(chunk));
      b.size += chunk.byteLength;
    },
  });
  async function buffered<T>(exporting: () => Promise<T>) {
    const before = turn;
    let release = () => undefined as void;
    turn = new Promise<void>((r) => (release = r));
    await before;
    const b: Held = { chunks: [], size: 0, isPastBound: false };
    open = b;
    try {
      const answer = await exporting();
      if (b.isPastBound) {
        return { answer };
      }
      const bytes = new Uint8Array(b.size);
      let at = 0;
      for (const chunk of b.chunks) {
        bytes.set(chunk, at);
        at += chunk.byteLength;
      }
      return { answer, bytes };
    } finally {
      open = undefined;
      dropped(b);
      release();
    }
  }
  return Object.freeze({ destination, buffered });
}
