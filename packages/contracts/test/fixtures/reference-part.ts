// A reference part (fixture only, never shipped) that follows every convention, so the tests can
// drive each rule through a real factory, operation, stream and handle. "ref-kv" is not a part id.
import {
  type AmbientDeps,
  type ByteStream,
  type CallOptions,
  ContractViolation,
  type DiagnosticsCallback,
  type EventStream,
  HeniochosError,
  type JsonSchema,
  type Result,
  abortable,
  ambient,
  callSignal,
  closable,
  emitDeprecation,
  err,
  ok,
  report,
  requireContractsMajor,
  requireSeams,
  settleOnAbort,
  validateConfig,
} from "../../src/index.js";

export const PART = "ref-kv";

export const configSchema: JsonSchema = {
  type: "object",
  properties: { capacity: { type: "integer", minimum: 1 }, prefix: { type: "string" } },
  required: ["capacity"],
  additionalProperties: false,
};

export interface KvConfig {
  readonly capacity: number;
  readonly prefix?: string;
}

/** The part's one required seam. */
export interface KvStore {
  read(key: string, signal?: AbortSignal): Promise<string | undefined>;
  write(key: string, value: string, signal?: AbortSignal): Promise<void>;
}

export interface KvDeps extends AmbientDeps {
  readonly store: KvStore;
  readonly diagnostics?: DiagnosticsCallback;
}

/** The outcome type of `get`: expected failures are its variants, never throws. */
export type GetOutcome =
  | { readonly kind: "found"; readonly value: string; readonly at: number; readonly id: string }
  | { readonly kind: "missing" }
  | { readonly kind: "cancelled"; readonly reason: unknown };

export type KvEvent =
  | { readonly kind: "entry"; readonly key: string }
  | { readonly kind: "end"; readonly count: number };

export interface Kv {
  get(key: string, options?: CallOptions): Promise<GetOutcome>;
  /** No outcome type: an infrastructure fault throws HeniochosError; abort rejects with signal.reason. */
  put(key: string, value: string, options?: CallOptions): Promise<void>;
  /** One `end` event, last; breaking out early releases the stream's hold. */
  entries(keys: readonly string[]): EventStream<KvEvent>;
  bytes(text: string): ByteStream;
  /** A Result where no domain outcome type exists. */
  parseKey(raw: string): Result<string, "empty">;
  sample(): number;
  legacyGet(key: string): Promise<GetOutcome>;
  readonly held: () => number;
  close(): Promise<void>;
}

/** The part's fold: synchronous, total and pure. */
export const countEntries = (count: number, event: KvEvent): number =>
  event.kind === "entry" ? count + 1 : count;

export function createKv(config: unknown, deps: KvDeps, builtAgainstContracts = "0.33"): Kv {
  requireContractsMajor(PART, builtAgainstContracts);
  const c = validateConfig<KvConfig>(PART, configSchema, config);
  requireSeams(PART, deps, ["store"]);
  const { clock, ids, random } = ambient(deps);
  let held = 0;
  let size = 0;
  const handle = closable(() => {
    held = 0;
  });

  const get = async (key: string, options: CallOptions = {}): Promise<GetOutcome> => {
    if (typeof key !== "string") {
      throw new ContractViolation(
        "ref-kv/key_not_string",
        "get-takes-a-string-key",
        "get takes a string key",
      );
    }
    const signal = callSignal(options);
    const read = deps.store
      .read(`${c.prefix ?? ""}${key}`, signal)
      .then((value): GetOutcome =>
        value === undefined
          ? { kind: "missing" }
          : { kind: "found", value, at: clock.now(), id: ids.next() },
      );
    return settleOnAbort(read, signal, (reason): GetOutcome => ({ kind: "cancelled", reason }));
  };

  return {
    get,
    async put(key, value, options = {}) {
      if (size >= c.capacity) {
        report(deps.diagnostics, {
          code: "ref-kv/capacity_reached",
          part: PART,
          level: "warn",
          message: "the store is at capacity",
        });
      }
      const signal = callSignal(options);
      try {
        await abortable(deps.store.write(key, value, signal), signal);
        size += 1;
      } catch (e) {
        if (signal?.aborted && e === signal.reason) {
          throw e;
        }
        throw new HeniochosError("ref-kv/store_unavailable", "the store write failed", {
          retryable: true,
          cause: e,
        });
      }
    },
    async *entries(keys) {
      held += 1;
      try {
        let count = 0;
        for (const key of keys) {
          count += 1;
          yield { kind: "entry", key };
        }
        yield { kind: "end", count };
      } finally {
        held -= 1;
      }
    },
    bytes(text) {
      const data = new TextEncoder().encode(text);
      return new ReadableStream<Uint8Array>({ pull: (ctl) => (ctl.enqueue(data), ctl.close()) });
    },
    parseKey: (raw) => (raw.length > 0 ? ok(raw) : err("empty")),
    sample: () => random.next(),
    legacyGet(key) {
      emitDeprecation("HENIOCHOS_DEP_9999", "ref-kv legacyGet is deprecated; use get");
      return get(key);
    },
    held: () => held,
    close: handle.close.bind(handle),
  };
}

/** A store over a Map, with an optional failure on write. */
export function memoryStore(
  failWrite?: (key: string, value: string) => Error,
): KvStore & { readonly data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    read: async (key) => data.get(key),
    async write(key, value) {
      if (failWrite) {
        throw failWrite(key, value);
      }
      data.set(key, value);
    },
  };
}
