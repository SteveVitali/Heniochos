/**
 * The headless client's output, `heniochos/cli-output@1` (SD-167; REQ-DX-318, REQ-DX-333's C0 slice;
 * U2 §5.2; ADR-376). Machine stdout carries records only: no log, ANSI sequence, progress bar or
 * banner. Each record has `schema`, a client-local monotone `outputSeq` and one of eight kinds, and an
 * event's engine `cursor` is never its `outputSeq`.
 * - **The two framings.** JSONL writes every record as one complete JSON object and LF; JSON writes
 *   one final object, the result, and nothing else. Stderr takes bounded, content-free diagnostics,
 *   one stable code per line.
 * - **The five classes apart.** Receipts, committed events, provisional deltas, authorized content
 *   and the final result each have their own kind; a delta is never written in the final JSON.
 * - **The bounds** (`OUTPUT_BOUNDS`). A record is at most 1 MiB encoded, and a larger event is written
 *   as a reference to its committed identity, never truncated. A content chunk is at most 64 KiB of
 *   UTF-8 and never splits a code point. The queue holds at most 16 records and the writer waits for
 *   room, so a consumer that stops reading stops the client; a delta never waits: past its share of
 *   the queue it is dropped, and the next delta carries the count. The result's content references,
 *   and the presentation cache T96c's gate fills, are bounded too.
 * - **Never a false complete.** A stdout write that throws or rejects cuts the output: later records
 *   are not written. That, a record past its bound or a result past its attachments makes the result
 *   say `outputComplete: false`.
 */
import { contracts, type contractsAuthority, contractsEngine } from "@heniochos/sdk";
import { type CliResult, EXIT_TABLE, OBSERVED } from "./headless-exit.js";
import type { CliFormat } from "./headless-request.js";

/** The output's schema id (U2 §5.2). */
export const CLI_OUTPUT_SCHEMA = "heniochos/cli-output@1";
/** The eight record kinds, in U2 §5.2's order. */
export const OUTPUT_KINDS = Object.freeze([
  "hello",
  "receipt",
  "event",
  "delta",
  "approval",
  "resync",
  "content",
  "result",
] as const);
/** The client's bounds (U2 §5.2's proposed record and chunk bounds; the rest ADR-376's). */
export const OUTPUT_BOUNDS = Object.freeze({
  /** The most bytes one encoded record holds, its LF included. */
  recordBytes: 1_048_576,
  /** The most UTF-8 bytes one content chunk holds before escaping. */
  chunkBytes: 65_536,
  /** The most records waiting for stdout: 16 MiB at most. */
  queue: 16,
  /** The most provisional deltas among the waiting records. */
  deltas: 4,
  /** The most content references one result carries. */
  attachments: 64,
  /** The most presentation receipts the cache keeps. */
  presentations: 32,
});

type Cursor = { readonly run: contracts.RunRef; readonly seq: number };
/** A committed event too large for one record: its identity, kind and encoded size. */
export interface EventReference {
  readonly stream: contracts.EventEnvelope["stream"];
  readonly seq: number;
  readonly hash: string;
  readonly kind: string;
  readonly bytes: number;
}
type ResultBody = Omit<CliResult, "schema" | "kind" | "outputSeq">;
/** One record's own members, before the writer stamps its `schema` and `outputSeq`. */
export type CliRecordBody =
  | {
      readonly kind: "hello";
      readonly version: 1;
      readonly format: CliFormat;
      readonly content: "references" | "plaintext";
      readonly deltas: boolean;
      readonly features: readonly string[];
    }
  | {
      readonly kind: "receipt";
      readonly operationId: string;
      readonly status: "accepted" | "refused" | "unknown";
      readonly runId?: string;
      readonly replayed?: boolean;
      readonly refusal?: Pick<contracts.Refusal, "code" | "reason" | "path">;
    }
  | { readonly kind: "event"; readonly cursor: Cursor; readonly event: contracts.EventEnvelope }
  | { readonly kind: "event"; readonly cursor: Cursor; readonly reference: EventReference }
  | {
      readonly kind: "delta";
      readonly after: Cursor;
      readonly delta: object;
      readonly dropped: number;
    }
  | {
      readonly kind: "approval";
      readonly approval: string;
      readonly class: string;
      readonly deadline: string;
      readonly state: string;
      readonly preview?: contracts.ContentRef;
      /** T96b's members (ADR-377): the view's scope lines, verbatim, with their exclusions. */
      readonly scope?: readonly string[];
      /** Whether the preview the reference names is the whole of the effect's input. */
      readonly complete?: boolean;
      /** The controls, with the typed reason of one that is off. */
      readonly controls?: contractsAuthority.ApprovalView["controls"];
      readonly history?: contractsAuthority.ApprovalView["history"];
      /** The run's earliest bound on the wait, `ledger.longHitl`'s over its resolved envelope. */
      readonly earliest?: { readonly clock: string; readonly ms: number };
    }
  | {
      readonly kind: "resync";
      readonly reason: (typeof contractsEngine.RESYNC_REASONS)[number];
      readonly resumeFrom?: Cursor;
    }
  | {
      readonly kind: "content";
      readonly ref: contracts.ContentRef;
      readonly offset: number;
      readonly chunk: string;
      readonly final: boolean;
    }
  | ({ readonly kind: "result" } & ResultBody);
/** One `cli-output@1` record, as written. */
export type CliRecord = CliRecordBody & {
  readonly schema: typeof CLI_OUTPUT_SCHEMA;
  readonly outputSeq: number;
};

const OBJECT = { type: "object" };
const STRING = { type: "string", minLength: 1 };
const BOOLEAN = { type: "boolean" };
const COUNT = { type: "integer", minimum: 0 };
const CURSOR = {
  type: "object",
  required: ["run", "seq"],
  properties: { run: OBJECT, seq: COUNT },
};
const record = (kind: string, required: string[], properties: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  required: ["schema", "kind", "outputSeq", ...required],
  properties: {
    schema: { const: CLI_OUTPUT_SCHEMA },
    kind: { const: kind },
    outputSeq: { type: "integer", minimum: 1 },
    ...properties,
  },
});
const IDENTITY = ["seq", "hash", "kind"];
/** The JSON Schema of one `cli-output@1` record, checked with `contracts.check`. */
export const CLI_OUTPUT_RECORD = Object.freeze({
  oneOf: [
    record("hello", ["version", "format", "content", "deltas", "features"], {
      version: { const: 1 },
      format: { enum: ["json", "jsonl"] },
      content: { enum: ["references", "plaintext"] },
      deltas: BOOLEAN,
      features: { type: "array", items: STRING },
    }),
    record("receipt", ["operationId", "status"], {
      operationId: STRING,
      status: { enum: ["accepted", "refused", "unknown"] },
      runId: STRING,
      replayed: BOOLEAN,
      refusal: { type: "object", required: ["code", "reason"] },
    }),
    {
      ...record("event", ["cursor"], {
        cursor: CURSOR,
        event: { type: "object", required: IDENTITY },
        reference: { type: "object", required: ["stream", ...IDENTITY, "bytes"] },
      }),
      oneOf: [{ required: ["event"] }, { required: ["reference"] }],
    },
    record("delta", ["after", "delta", "dropped"], {
      after: CURSOR,
      delta: OBJECT,
      dropped: COUNT,
    }),
    record("approval", ["approval", "class", "deadline", "state"], {
      approval: STRING,
      class: STRING,
      deadline: STRING,
      state: STRING,
      preview: OBJECT,
      scope: { type: "array", items: { type: "string" } },
      complete: BOOLEAN,
      controls: OBJECT,
      history: { type: "array", items: OBJECT },
      earliest: {
        type: "object",
        additionalProperties: false,
        required: ["clock", "ms"],
        properties: { clock: STRING, ms: COUNT },
      },
    }),
    record("resync", ["reason"], {
      reason: { enum: [...contractsEngine.RESYNC_REASONS] },
      resumeFrom: CURSOR,
    }),
    record("content", ["ref", "offset", "chunk", "final"], {
      ref: OBJECT,
      offset: COUNT,
      chunk: { type: "string" },
      final: BOOLEAN,
    }),
    record(
      "result",
      ["operation", "observed", "verification", "usage", "content", "outputComplete", "exitCode"],
      {
        runId: STRING,
        cursor: CURSOR,
        operation: { type: "object", required: ["status"] },
        observed: { enum: [...OBSERVED] },
        terminal: { type: "object", required: ["kind"] },
        verification: { type: "object", required: ["required", "status"] },
        usage: { type: "object", required: ["provenance"] },
        content: { type: "array", items: OBJECT, maxItems: OUTPUT_BOUNDS.attachments },
        outputComplete: BOOLEAN,
        exitCode: { enum: EXIT_TABLE.map((row) => row.code) },
        view: OBJECT,
      },
    ),
  ],
});

/** The bounded cache of presentation receipts T96c's gate fills: the oldest entry leaves first. */
export interface PresentationCache {
  get(key: string): object | undefined;
  set(key: string, receipt: object): void;
  readonly size: number;
}
/** The writer of one invocation's output. */
export interface CliOutput {
  /** Writes one record, waiting while the queue is full; the JSON framing keeps only the result. */
  record(
    body: Exclude<CliRecordBody, { readonly kind: "result" | "event" | "delta" }>,
  ): Promise<void>;
  /** Writes one committed event, or its reference when the record would pass the bound. */
  event(cursor: Cursor, event: contracts.EventEnvelope): Promise<void>;
  /** Offers one provisional delta: queued while it has room, else dropped and counted. */
  delta(after: Cursor, delta: object): void;
  /** Ends a wait for the queue's room (T96b): the record waiting is not written, and the output is incomplete. */
  interrupt(): void;
  /** Writes one content-free diagnostic on stderr: a stable code, never a message. */
  diagnose(code: string): Promise<void>;
  /** Writes the one result `build` gives for the output's completeness, then waits for stdout. */
  end(build: (complete: boolean) => ResultBody): Promise<CliResult>;
  readonly presentations: PresentationCache;
}
/** The embedder's two writers. */
export interface OutputWriters {
  /** Machine stdout, one call per record in order, awaited; a throw or rejection cuts the output. */
  stdout(text: string): void | Promise<void>;
  /** Diagnostics, one line per call. */
  stderr(text: string): void | Promise<void>;
}

const encoder = new TextEncoder();
const CODE = /^[a-z][a-z0-9_./-]{0,63}$/u;

/** A bounded cache of `limit` entries, the least recently set leaving first. */
export function presentationCache(limit = OUTPUT_BOUNDS.presentations): PresentationCache {
  const entries = new Map<string, object>();
  return {
    get: (key) => entries.get(key),
    set(key, receipt) {
      entries.delete(key);
      entries.set(key, receipt);
      for (const oldest of entries.keys()) {
        if (entries.size <= limit) {
          break;
        }
        entries.delete(oldest);
      }
    },
    get size() {
      return entries.size;
    },
  };
}

/**
 * `bytes`, authorized plaintext of `ref`, as `content` records: each chunk at most 64 KiB of UTF-8,
 * cut only between code points, the last one `final`. Bytes that are not UTF-8 are refused.
 */
export function contentChunks(
  ref: contracts.ContentRef,
  bytes: Uint8Array,
): contracts.Result<readonly CliRecordBody[], contracts.Refusal> {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const chunks: CliRecordBody[] = [];
  let offset = 0;
  do {
    let end = Math.min(offset + OUTPUT_BOUNDS.chunkBytes, bytes.byteLength);
    // A continuation byte (10xxxxxx) at the cut means a code point would split: cut before it.
    while (end > offset && end < bytes.byteLength && ((bytes[end] ?? 0) & 0xc0) === 0x80) {
      end -= 1;
    }
    const isStuck = end === offset && offset < bytes.byteLength;
    let chunk: string | undefined;
    try {
      chunk = isStuck ? undefined : decoder.decode(bytes.subarray(offset, end));
    } catch {
      chunk = undefined;
    }
    if (chunk === undefined) {
      return contracts.err(contracts.refusal("engine/parse", "the content is not UTF-8", ["ref"]));
    }
    chunks.push({ kind: "content", ref, offset, chunk, final: end === bytes.byteLength });
    offset = end;
  } while (offset < bytes.byteLength);
  return contracts.ok(chunks);
}

/** The writer of one invocation's output to `io`, framed as `format`, with deltas when `deltas`. */
export function createOutput(format: CliFormat, io: OutputWriters, deltas: boolean): CliOutput {
  const queue: { readonly line: string; readonly delta: boolean }[] = [];
  let outputSeq = 0;
  /** Stdout failed: nothing more is written. */
  let isBroken = false;
  /** A record was not written whole: the result says the output is incomplete. */
  let isIncomplete = false;
  let dropped = 0;
  let lastAfter: Cursor | undefined;
  let pumping: Promise<void> | undefined;
  let room: ((cut: boolean) => void) | undefined;

  async function pump() {
    for (let next = queue[0]; next !== undefined; next = queue[0]) {
      try {
        if (!isBroken) {
          await io.stdout(next.line);
        }
      } catch {
        isBroken = true;
        isIncomplete = true;
      }
      queue.shift();
      room?.(false);
    }
    pumping = undefined;
  }
  /**
   * Queues `body` as the next record once the queue has room; false, writing nothing, past the bound.
   * A wait for room that `interrupt` ends writes nothing, and the output is incomplete.
   */
  async function enqueue(body: CliRecordBody, delta = false): Promise<boolean> {
    while (queue.length >= OUTPUT_BOUNDS.queue) {
      if (await new Promise<boolean>((resolve) => (room = resolve))) {
        isIncomplete = true;
        return true;
      }
    }
    const { kind, ...members } = body;
    const record = { schema: CLI_OUTPUT_SCHEMA, kind, outputSeq: outputSeq + 1, ...members };
    const line = `${JSON.stringify(record)}\n`;
    if (encoder.encode(line).byteLength > OUTPUT_BOUNDS.recordBytes) {
      return false;
    }
    outputSeq += 1;
    queue.push({ line, delta });
    pumping ??= pump();
    return true;
  }
  /** Writes `body`; a record past the bound is never written in part, and the output is incomplete. */
  async function written(body: CliRecordBody) {
    if (format === "jsonl" && !(await enqueue(body))) {
      isIncomplete = true;
    }
  }

  return {
    record: written,
    async event(cursor, event) {
      if (format === "json" || (await enqueue({ kind: "event", cursor, event }))) {
        return;
      }
      const { stream, seq, hash, kind } = event;
      const bytes = encoder.encode(JSON.stringify(event)).byteLength;
      await written({ kind: "event", cursor, reference: { stream, seq, hash, kind, bytes } });
    },
    delta(after, delta) {
      if (!deltas || format === "json") {
        return;
      }
      const waiting = queue.filter((q) => q.delta).length;
      if (queue.length >= OUTPUT_BOUNDS.queue || waiting >= OUTPUT_BOUNDS.deltas) {
        dropped += 1;
        return;
      }
      lastAfter = after;
      // With room, the record is queued before `enqueue` first awaits.
      void enqueue({ kind: "delta", after, delta, dropped }, true);
      dropped = 0;
    },
    interrupt: () => room?.(true),
    async diagnose(code) {
      try {
        await io.stderr(`heniochos-cli: ${CODE.test(code) ? code : "error"}\n`);
      } catch {
        // A diagnostic that cannot be written changes nothing on stdout.
      }
    },
    async end(build) {
      if (dropped > 0 && lastAfter !== undefined) {
        // The drop count outlives the last delta: one count-only delta carries it.
        await enqueue({ kind: "delta", after: lastAfter, delta: {}, dropped }, true);
      }
      await pumping;
      let body = build(!isIncomplete);
      if (body.content.length > OUTPUT_BOUNDS.attachments) {
        isIncomplete = true;
        body = { ...build(false), content: body.content.slice(0, OUTPUT_BOUNDS.attachments) };
      }
      isIncomplete = !(await enqueue({ kind: "result", ...body })) || isIncomplete;
      await pumping;
      const final = isIncomplete ? { ...build(false), content: body.content } : body;
      return Object.freeze({ schema: CLI_OUTPUT_SCHEMA, kind: "result", outputSeq, ...final });
    },
    presentations: presentationCache(),
  };
}
