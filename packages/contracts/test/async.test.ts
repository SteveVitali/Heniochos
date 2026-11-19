// AC5 (REQ-DX-128): abort settles with the cancelled variant or rejects with the caller's reason.
// AC6 (REQ-DX-130, REQ-DX-129): one terminal event, early-exit release, web byte streams, idempotent close.
import { describe, expect, it } from "vitest";
import { HeniochosError, abortable, callSignal, closable, settleOnAbort } from "../src/index.js";
import {
  type KvEvent,
  type KvStore,
  countEntries,
  createKv,
  memoryStore,
} from "./fixtures/reference-part.js";

/** A store whose calls wait until their signal aborts. */
const hangingStore = (): KvStore => {
  const wait = (signal?: AbortSignal) =>
    new Promise<never>((_, reject) =>
      signal?.addEventListener("abort", () => reject(new Error("store saw the abort"))),
    );
  return { read: (_k, signal) => wait(signal), write: (_k, _v, signal) => wait(signal) };
};

describe("cancellation (REQ-DX-128)", () => {
  it("an operation with an outcome type settles with its cancelled variant, carrying the caller's reason", async () => {
    const kv = createKv({ capacity: 1 }, { store: hangingStore() });
    const controller = new AbortController();
    const reason = new Error("user stopped");
    const pending = kv.get("k", { signal: controller.signal });
    controller.abort(reason);
    await expect(pending).resolves.toEqual({ kind: "cancelled", reason });
    const already = AbortSignal.abort();
    await expect(kv.get("k", { signal: already })).resolves.toMatchObject({
      kind: "cancelled",
      reason: already.reason as unknown,
    });
  });

  it("an operation without one rejects with the caller's signal.reason unchanged, never a HeniochosError", async () => {
    const kv = createKv({ capacity: 1 }, { store: hangingStore() });
    const controller = new AbortController();
    const pending = kv.put("k", "v", { signal: controller.signal });
    controller.abort();
    const thrown = await pending.then(
      () => null,
      (e: unknown) => e,
    );
    expect(thrown).toBe(controller.signal.reason);
    expect((thrown as DOMException).name).toBe("AbortError");
    expect(HeniochosError.is(thrown)).toBe(false);
  });

  it("combines the caller's signal with timeoutMs, and settles normally when nothing aborts", async () => {
    const timed = callSignal({ timeoutMs: 5 });
    const never = new Promise(() => {
      // It never settles, so only the signal ends the wait.
    });
    await expect(abortable(never, timed)).rejects.toMatchObject({
      name: "TimeoutError",
    });
    const caller = new AbortController();
    const both = callSignal({ signal: caller.signal, timeoutMs: 60_000 });
    caller.abort("mine");
    expect(both?.reason).toBe("mine");
    expect(callSignal()).toBeUndefined();
    await expect(
      settleOnAbort(Promise.resolve(1), new AbortController().signal, () => "cancelled"),
    ).resolves.toBe(1);
    await expect(abortable(Promise.reject(new Error("own failure")), undefined)).rejects.toThrow(
      "own failure",
    );
  });
});

describe("streams and handles (REQ-DX-130, REQ-DX-129)", () => {
  const kv = createKv({ capacity: 1 }, { store: memoryStore() });

  it("an event stream is AsyncIterable and emits exactly one terminal event, last", async () => {
    const events: KvEvent[] = [];
    const stream = kv.entries(["a", "b"]);
    expect(typeof stream[Symbol.asyncIterator]).toBe("function");
    for await (const e of stream) {
      events.push(e);
    }
    expect(events.filter((e) => e.kind === "end")).toEqual([{ kind: "end", count: 2 }]);
    expect(events.at(-1)?.kind).toBe("end");
    expect(events.reduce(countEntries, 0)).toBe(2);
  });

  it("ending iteration early releases what the stream owns", async () => {
    for await (const e of kv.entries(["a", "b", "c"])) {
      expect(kv.held()).toBe(1);
      if (e.kind === "entry") {
        break;
      }
    }
    expect(kv.held()).toBe(0);
    const it = kv.entries(["a"])[Symbol.asyncIterator]();
    await it.next();
    await it.return?.();
    expect(kv.held()).toBe(0);
  });

  it("a byte stream is a web ReadableStream of Uint8Array", async () => {
    const bytes = kv.bytes("héllo");
    expect(bytes).toBeInstanceOf(ReadableStream);
    const chunks: Uint8Array[] = [];
    for await (const chunk of bytes) {
      chunks.push(chunk);
    }
    expect(chunks.every((c) => c instanceof Uint8Array)).toBe(true);
    expect(new TextDecoder().decode(Buffer.concat(chunks))).toBe("héllo");
  });

  it("close() is idempotent: the release runs once and every call returns the same promise", async () => {
    let released = 0;
    const handle = closable(() => void (released += 1));
    const first = handle.close();
    expect(handle.close()).toBe(first);
    await Promise.all([first, handle.close()]);
    expect(released).toBe(1);
    await (handle as unknown as { [Symbol.asyncDispose]: () => Promise<void> })[
      Symbol.asyncDispose
    ]();
    expect(released).toBe(1);
    await expect(kv.close()).resolves.toBeUndefined();
    await expect(kv.close()).resolves.toBeUndefined();
  });

  it("decisions and folds are synchronous and pure", () => {
    const events: KvEvent[] = [
      { kind: "entry", key: "a" },
      { kind: "end", count: 1 },
    ];
    const once = events.reduce(countEntries, 0);
    expect(once).toBe(1);
    expect(events.reduce(countEntries, 0)).toBe(once);
    expect(countEntries(0, events[0] as KvEvent)).not.toBeInstanceOf(Promise);
  });
});
