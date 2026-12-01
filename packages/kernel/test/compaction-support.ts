// T94g deliverable 1's test world (ADR-309): the kernel over the suite's test ledger with `context`'s
// real chain, `summarize-oldest` and the real state port, bound through `KernelDeps.compaction` as a
// composition binds it. The member's observation folds the run's lineage with `foldLineage` and counts
// each item's stored bytes; its state check is `checkStateInvariant` over a request carrying the last
// applied record's block. The test recorder stores each completed call's text as its response, the
// content the transcript folds. Every id, digest and byte is fictitious.
import { createHash } from "node:crypto";
import { type EventEnvelope, type JsonObject, type ProducerRef, ok } from "@heniochos/contracts";
import type { Directive, Observation } from "@heniochos/contracts/harness";
import type { ModelRequest } from "@heniochos/contracts/model";
import type { ArtifactRef, ContentInput, ContentResult } from "@heniochos/contracts/run";
import {
  type ChainConfig,
  type Chunk,
  type ChunkCounter,
  type CompactionChain,
  SUMMARY_TEMPLATE,
  checkStateInvariant,
  createCompactionChain,
  createStatePort,
  foldLineage,
  summarizeOldest,
} from "@heniochos/context";
import type { CompactionPlane, KernelDeps } from "../src/index.js";
import { DEFINITION, RUN, SCOPE, type Turn, rig, step, strategy } from "./support.js";

/** 400 tokens a response: 1,600 bytes at four bytes a token. */
export const RESPONSE = "r".repeat(1_600);
/** The tiers outside the history, in tokens. */
export const FIXED = 500;
/** A window the threshold crosses before the sixth step: 0.8 × (3,000 − 256) is 2,196, and five responses with the fixed tiers are 2,500. */
export const SMALL = 3_000;
/** A window no threshold of these runs reaches. */
export const LARGE = 12_000;
export const COUNTER: ChunkCounter = {
  method: "heuristic",
  errorBound: 0,
  count: (bytes) => Math.ceil(bytes.length / 4),
};
/** A reply with every heading of the default template, so the summary is applied (ADR-254). */
export const ON_TEMPLATE = SUMMARY_TEMPLATE.headings.map((h) => `## ${h}\nNone.`).join("\n");

/** An in-memory content store: what it captures it reads back. */
export function contentStore() {
  const blobs = new Map<string, ContentInput>();
  return {
    capture(input: ContentInput) {
      const digest = `hmac-sha256:${createHash("sha256")
        .update(`${blobs.size}:`)
        .update(input.bytes)
        .digest("hex")}`;
      blobs.set(digest, input);
      return Promise.resolve(
        ok({
          ref: {
            origin: SCOPE,
            erasureScope: "conv-1.content",
            epoch: 0,
            digest,
            digestDomain: "keyed-content@1",
            byteLength: input.bytes.length,
          } as unknown as ArtifactRef,
        }),
      );
    },
    content(ref: ArtifactRef): Promise<ContentResult> {
      const b = blobs.get(ref.digest);
      return Promise.resolve(
        b
          ? { state: "ok", bytes: b.bytes, mediaType: b.mediaType, losses: [] }
          : { state: "missing" },
      );
    },
    bytes: (ref: ArtifactRef | undefined) => (ref ? blobs.get(ref.digest)?.bytes : undefined),
  };
}
type Store = ReturnType<typeof contentStore>;

/** A strategy that takes `steps` model steps, with `extra` directives before the numbered steps, then finishes. */
export function stepping(
  steps: number,
  extra: Readonly<Record<number, readonly Directive[]>> = {},
) {
  const issued = new Map<number, number>();
  return strategy((o: Observation) => {
    const next = o.turn.step;
    const before = extra[next] ?? [];
    const n = issued.get(next) ?? 0;
    if (n < before.length) {
      issued.set(next, n + 1);
      return before[n] as Directive;
    }
    return next > steps ? ({ kind: "finish", reason: "answered" } as Directive) : step();
  });
}
export const manual = { kind: "compact", reason: "manual", implicit: false } as Directive;

export interface PlaneOptions {
  readonly window?: number;
  readonly limits?: JsonObject;
  readonly summariser?: ChainConfig["summariser"];
  /** Replaces the chain, as a mutant does. */
  readonly chain?: (c: CompactionChain) => CompactionChain;
  /** Replaces the state port's recorded digest, as a tampering mutant does. */
  readonly tamper?: boolean;
}
/** The context plane over `store`, as the composition builds it from `context`'s exports. */
export function planeOf(store: Store, o: PlaneOptions = {}): CompactionPlane {
  const window = o.window ?? SMALL;
  const port = createStatePort({}, { content: (r) => store.content(r), counter: COUNTER });
  if (!port.ok) {
    throw new Error(port.error.code);
  }
  const state = o.tamper
    ? {
        record: async (...a: Parameters<typeof port.value.record>) => {
          const r = await port.value.record(...a);
          return r.ok ? ok({ ...r.value, manifestDigest: `sha256:${"0".repeat(64)}` as never }) : r;
        },
      }
    : port.value;
  const built = createCompactionChain(
    {
      components: [summarizeOldest("compact-1")],
      window,
      lineage: "lineage-1",
      origin: RUN,
      ...(o.limits ? { limits: o.limits } : {}),
      ...(o.summariser ? { summariser: o.summariser } : {}),
    },
    { content: (r) => store.content(r), capture: (i) => store.capture(i), counter: COUNTER, state },
  );
  if (!built.ok) {
    throw new Error(built.error.code);
  }
  const tokens = (ref: ArtifactRef | undefined) =>
    COUNTER.count(store.bytes(ref) ?? new Uint8Array());
  return {
    chain: o.chain ? o.chain(built.value) : built.value,
    observe: ({ lineage, output }) => {
      const f = foldLineage(lineage);
      return Promise.resolve({
        view: f.transcript,
        handles: f.handles,
        tokens: (i) => tokens(i.replaced?.replacement ?? i.content),
        fixedTokens: FIXED,
        window,
        outputTokens: output,
        method: COUNTER.method,
      });
    },
    summary: (request) =>
      Promise.resolve(
        ok({
          system: [{ type: "text", text: "Summarise the span." }],
          messages: [
            { role: "user", content: [{ type: "text", text: request.assembly.summary.text }] },
          ],
          // The run's tools, restricted to none (ADR-254 decision 1): the request carries none.
          tools: [
            {
              surfaceName: "read",
              description: "Reads a file.",
              input: { form: "json", schema: { type: "object" }, strict: false },
            },
          ],
          allowedTools: [],
        }),
      ),
    invariant: ({ lineage }) => checkStateInvariant(lineage, { chunks: carried(lineage) }),
  };
}
/** The chunks of a request that carries the last applied record's state block in its history tier. */
function carried(lineage: readonly EventEnvelope[]): Chunk[] {
  const at = lineage.findLast(
    (e) =>
      e.kind === "context.compaction.recorded" &&
      (e.payload as { outcome?: string }).outcome === "applied",
  );
  const block = (
    at?.payload as { replacement?: { kind: string; ref: ArtifactRef }[] } | undefined
  )?.replacement?.find((r) => r.kind === "state");
  return block
    ? [{ segment: { tier: "history", chunk: block.ref.digest } } as unknown as Chunk]
    : [];
}

/** The test recorder over `store`: each completed call's streamed text is stored as its response. */
function recorderOver(r: Awaited<ReturnType<typeof rig>>, store: Store): KernelDeps["calls"] {
  return {
    requested: (...a) => r.calls.requested(...a),
    async ended(request: ModelRequest, end) {
      const drafted = await r.calls.ended(request, end);
      if (!drafted.ok || end.type !== "finish") {
        return drafted;
      }
      const events = r.model.recorded[r.model.requests.lastIndexOf(request)] ?? [];
      const text = events.map((e) => (e.type === "text_delta" ? e.delta : "")).join("");
      const captured = await store.capture({
        bytes: new TextEncoder().encode(text),
        mediaType: "text/plain",
      });
      if (!captured.ok) {
        return captured;
      }
      const payload = { ...(drafted.value.payload as object), response: captured.value.ref };
      return ok({ ...drafted.value, payload });
    },
  };
}

/** The kernel rig with the context plane bound, a `context` producer on the header, and `turns` scripting the model. */
export async function compactionRig(
  turns: readonly Turn[],
  o: PlaneOptions & {
    readonly strategy?: ReturnType<typeof strategy>;
    readonly over?: Partial<KernelDeps>;
    readonly plane?: false;
    /** Refuses the summariser's reservation, as a guard whose budget is spent does. */
    readonly refuse?: true;
  } = {},
) {
  const store = contentStore();
  const r = await rig(turns, { ...(o.strategy ? { strategy: o.strategy } : {}), ...o.over });
  const producers: ProducerRef[] = [{ part: "context" }];
  const ledger: KernelDeps["ledger"] = {
    ...r.ledger,
    reader: r.ledger.reader,
    describe: () => r.ledger.describe(),
    createRun: (header, given, ...rest) =>
      r.ledger.createRun(header, [...given, ...producers], ...rest),
  };
  const made = r.deps.guard;
  // A stop for every `compaction` reservation; every other call the guard's own.
  const guard: KernelDeps["guard"] = (run, seams) =>
    new Proxy(made(run, seams), {
      get: (g, k) =>
        k === "beforeModelCall"
          ? (b: { purpose: string }) =>
              b.purpose === "compaction"
                ? Promise.resolve({ verdict: "stop", outcome: SPENT })
                : g.beforeModelCall(b as never)
          : (Reflect.get(g, k, g) as unknown),
    });
  const deps: KernelDeps = {
    ...r.deps,
    ...(o.refuse ? { guard } : {}),
    ledger,
    calls: recorderOver(r, store),
    ...(o.plane === false ? {} : { compaction: planeOf(store, o) }),
  };
  return { ...r, deps, store, definition: DEFINITION };
}
/** The guard's stop when a reservation would pass the run's model calls. */
const SPENT = {
  kind: "budget_exhausted",
  dimension: "model_calls",
  cause: "subject",
  limit: 1,
  observed: 1,
  overshoot: "unknown",
} as const;
/** `n` scripted responses of 400 tokens. */
export const responses = (n: number): Turn[] =>
  Array.from({ length: n }, () => ({ text: RESPONSE }));
