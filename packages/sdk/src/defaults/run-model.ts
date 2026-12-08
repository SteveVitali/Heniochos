/**
 * The model client's per-run ports and the call recorder (D-T44-8, whole; ruling 0 for T94d, points 2
 * and 5; T94d worker ruling 1, point 1; ADR-302). Over one run:
 * - two observe-only wraps learn what the kernel and the guard committed: the run's ledger, whose
 *   writer keeps each committed `model.call.requested` record's reference and tells `opened` each
 *   committed `ledger.turn.opened` (T94m.2; ADR-331), never awaiting it, and the run's meter
 *   (`env.budget`), which keeps each reservation's accepted reply. Neither changes, adds or reorders
 *   anything the ledger or the meter does;
 * - `identify` names, when each terminal is built, the run, the committed request record as the usage
 *   observation, and the guard's reservation for that attempt as the charge (its id) and the
 *   enforcement (the reply's accepted record, on the run's control stream). A call refused before
 *   `start` has no request record: it names the run's committed head;
 * - `content` is the ledger's run content writer (`request`, `capture`) and the store's reader
 *   (`content`), late-bound to the writer the header hands over;
 * - the recorder is `model`'s `requestedDraft`, `completedDraft` and `failedDraft`, with each terminal
 *   record's structural artifacts stored through the run's content writer before the draft returns. Given
 *   `stored`, it records each request at revision 2 through `requestedAssemblyDraft` (T94n.6; ADR-355).
 *   Each request's `strict` is read from its tools, the bound capability record and the start's
 *   warnings (`strictOf`; T94n.6a; ADR-356);
 * - a third observe-only wrap, of the run's model client (`env.model`), keeps each attempt's events by
 *   call and attempt, passing every event through unchanged. A completed call's `response` is built from
 *   them by `model`'s `responseOf` (T94g.1; ADR-310, amending ADR-302 decision 7): a `compaction`-purpose
 *   call's is its text, every other call's is the stored response in `ModelRequest`'s message parts. The
 *   purpose is the call's first attempt's, since a retry reads `retry`.
 */
import {
  type ContentRef,
  type EventSeq,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  canonicalize,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  CallContent,
  ModelCapabilities,
  ModelClient,
  ModelEvent,
} from "@heniochos/contracts/model";
import { callMetadata, type ModelRequest, type CredentialHandle } from "@heniochos/contracts/model";
import type { BudgetMeter, EventDraft, RunWriter, StructuralRef } from "@heniochos/contracts/run";
import { type CallRecorder, type KernelDeps, attemptId } from "@heniochos/kernel";
import type { LedgerStreamReader, LedgerWriter } from "@heniochos/ledger";
import {
  type CallIdentity,
  type TerminalRecord,
  abortedError,
  checkNeeds,
  completedDraft,
  failedDraft,
  requestedAssemblyDraft,
  requestedDraft,
  responseOf,
} from "@heniochos/model";

const REQUESTED = "model.call.requested";
const OPENED = "ledger.turn.opened";
const utf8 = (s: string) => new TextEncoder().encode(s);
const keyOf = (call: number, attempt: number) => `${call}:${attempt}`;

/** What the composition learns of one run's model calls, and the ports and recorder built over it. */
export interface RunCalls {
  /** The run's ledger, observed: each committed request record's reference is kept. */
  readonly ledger: KernelDeps["ledger"];
  /**
   * A writer observed as `ledger`'s are: each request record's reference is kept, and each turn it
   * opens is told to `opened`. A resume applies it to the writer its takeover hands over (ADR-337).
   */
  readonly observe: (writer: RunWriter) => RunWriter;
  /** The run's meter, observed: each reservation's accepted reply is kept. */
  readonly meter: (meter: BudgetMeter) => BudgetMeter;
  readonly identify: (request: ModelRequest) => CallIdentity;
  readonly content: CallContent;
  readonly recorder: CallRecorder;
  /** The run's model client, observed: each attempt's events are kept for its response. */
  readonly client: (client: ModelClient) => ModelClient;
}
export interface RunCallsInputs {
  readonly run: RunRef;
  readonly ledger: KernelDeps["ledger"];
  /** The store's reader, whose `content` reads a stored item back. */
  readonly reader: Pick<LedgerStreamReader, "content">;
  /** The writer the header hands over, once it commits. */
  readonly writer: () => LedgerWriter | undefined;
  /** The run's model client (its pure estimate) and the route base its calls go to. */
  readonly client: () => Pick<ModelClient, "estimate">;
  readonly baseUrl: () => string;
  /** The observer the usage records name. */
  readonly observer: string;
  /**
   * Told the call, attempt and stored body of each request the recorder records, which names the assembly
   * built for it, and the sent body's plain `sha256` digest (T94n.4c; ADR-351), and awaited: its refusal
   * is the request's, so no `model.call.requested` follows (ADR-326).
   */
  readonly named?: (
    call: number,
    attempt: number,
    body: ContentRef,
    digest: string,
  ) => Promise<Result<void, Refusal>>;
  /** Told each turn whose `ledger.turn.opened` the run's writer committed, once it commits; never awaited (ADR-331). */
  readonly opened?: (turn: number) => void;
  /**
   * The chunk manifest and stored assembly staged for a call and attempt at `named` (ADR-355), read after
   * it. Given, each record is revision 2, and a call with none is refused `request_not_stored`; absent,
   * each record is revision 1.
   */
  readonly stored?: (
    call: number,
    attempt: number,
  ) => { readonly request: ContentRef; readonly assembly: StructuralRef } | undefined;
  /**
   * The run's bound capability record, the one its surface compiled against (ADR-356), read for each
   * request's strict value; absent or unbound, a requested strict is `"unknown"` unless the start warns
   * `strict_not_applied`.
   */
  readonly capabilities?: () => ModelCapabilities | undefined;
}

/**
 * A request's strict echo (ADR-356, amending ADR-302 decision 7): requested when one of its tools is a
 * strict JSON tool; applied as the bound record's `tools.strictSchemas` states it through `checkNeeds`
 * (never `checkRequest`, which reads facts the recorder does not need), and `false` whenever the start
 * warns `strict_not_applied`.
 */
function strictOf(
  request: ModelRequest,
  start: Extract<ModelEvent, { type: "start" }>,
  record: ModelCapabilities | undefined,
): { requested: boolean; applied: boolean | "unknown" } {
  if (!(request.tools ?? []).some((t) => t.input.form === "json" && t.input.strict)) {
    return { requested: false, applied: false };
  }
  if (start.warnings.some((w) => w.code === "strict_not_applied")) {
    return { requested: true, applied: false };
  }
  const needs = record ? checkNeeds(record, ["tools.strictSchemas"]) : undefined;
  if (needs && !needs.ok) {
    return { requested: true, applied: false };
  }
  // Stated supported: applied; stated `unknown`, or no record bound: unknown.
  return { requested: true, applied: needs?.value.length === 0 ? true : "unknown" };
}

/** The writer's references for `group`'s records, from its receipt: the last is the head; others are read back. */
async function refsOf(
  run: RunRef,
  group: readonly EventDraft[],
  head: { readonly seq: EventSeq; readonly hash: string },
  reader: KernelDeps["ledger"]["reader"],
): Promise<(RecordRef | undefined)[]> {
  const last = Number(head.seq);
  const out: (RecordRef | undefined)[] = [];
  for (const [i, d] of group.entries()) {
    if (d.kind !== REQUESTED) {
      out.push(undefined);
      continue;
    }
    const seq = last - (group.length - 1 - i);
    let hash: string | undefined = i === group.length - 1 ? head.hash : undefined;
    if (hash === undefined) {
      for await (const e of reader.events(run, {
        after: (seq - 1) as EventSeq,
        until: seq as EventSeq,
      })) {
        hash = (e as { hash?: string }).hash;
      }
    }
    out.push(
      hash === undefined
        ? undefined
        : ({ stream: { kind: "run", ref: run }, seq, hash } as unknown as RecordRef),
    );
  }
  return out;
}

/** The model ports and recorder of one run. */
export function runCalls(inputs: RunCallsInputs): RunCalls {
  const { run } = inputs;
  const requested = new Map<string, RecordRef>();
  const reservations = new Map<string, RecordRef>();
  // Each attempt's events, and each call's purpose at its first attempt (a retry reads `retry`).
  const streamed = new Map<string, ModelEvent[]>();
  const purposes = new Map<number, string>();
  const writer = () => {
    const w = inputs.writer();
    if (!w) {
      throw new RangeError("no run is open");
    }
    return w;
  };
  const observe = (w: RunWriter): RunWriter =>
    new Proxy(w, {
      get(t, k) {
        if (k !== "append") {
          const v: unknown = Reflect.get(t, k, t);
          return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
        }
        return async (
          group: readonly EventDraft[],
          options?: Parameters<RunWriter["append"]>[1],
        ) => {
          const receipt = await t.append(group, options);
          for (const d of group.filter((x) => x.kind === OPENED)) {
            inputs.opened?.((d.payload as { readonly turn: number }).turn);
          }
          const refs = await refsOf(run, group, receipt.head, inputs.ledger.reader);
          for (const [i, d] of group.entries()) {
            const ref = refs[i];
            const p = d.payload as { readonly call?: number; readonly attempt?: number };
            if (ref && p.call !== undefined && p.attempt !== undefined) {
              requested.set(keyOf(p.call, p.attempt), ref);
            }
          }
          return receipt;
        };
      },
    });
  const ledger: KernelDeps["ledger"] = {
    reader: inputs.ledger.reader,
    describe: () => inputs.ledger.describe(),
    async createRun(...a) {
      const r = await inputs.ledger.createRun(...a);
      return r.ok ? ok(observe(r.value)) : r;
    },
  };
  const meter = (m: BudgetMeter): BudgetMeter =>
    new Proxy(m, {
      get(t, k) {
        const v: unknown = Reflect.get(t, k, t);
        if (k !== "reserve") {
          return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
        }
        return async (...a: Parameters<BudgetMeter["reserve"]>) => {
          const r = await t.reserve(...a);
          if (r.kind === "accepted") {
            reservations.set(a[0].reservation, r.receipt.accepted);
          }
          return r;
        };
      },
    });
  const client = (c: ModelClient): ModelClient =>
    new Proxy(c, {
      get(t, k) {
        const v: unknown = Reflect.get(t, k, t);
        if (k !== "stream") {
          return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
        }
        return (request: ModelRequest, ...rest: unknown[]) => {
          const events: ModelEvent[] = [];
          streamed.set(keyOf(request.call, request.attempt), events);
          if (!purposes.has(request.call)) {
            purposes.set(request.call, request.purpose);
          }
          const source = (t.stream as (...a: unknown[]) => AsyncIterable<ModelEvent>)(
            request,
            ...rest,
          );
          return {
            async *[Symbol.asyncIterator]() {
              for await (const e of source) {
                events.push(e);
                yield e;
              }
            },
          };
        };
      },
    });
  const head = (): RecordRef => {
    const h = writer().head as unknown as { readonly seq: EventSeq; readonly hash: string };
    return { stream: { kind: "run", ref: run }, seq: h.seq, hash: h.hash } as unknown as RecordRef;
  };
  const identify = (request: ModelRequest): CallIdentity => {
    const attempt = attemptId(run, request.call, request.attempt);
    const held = [...reservations.entries()].find(([id]) => id.endsWith(attempt));
    const at = head();
    return {
      run,
      charge: { scope: run.scope, id: held?.[0] ?? attempt } as CallIdentity["charge"],
      observation: requested.get(keyOf(request.call, request.attempt)) ?? at,
      enforcement: held?.[1] ?? at,
      observer: inputs.observer,
    };
  };
  const content: CallContent = {
    request: async (segments, options) => {
      const r = await writer().content.request(segments, options);
      return r.ok ? ok({ ref: r.value.ref }) : r;
    },
    capture: async (input, options) => {
      const r = await writer().content.capture(input, options);
      return r.ok ? ok({ ref: r.value.ref }) : r;
    },
    content: (ref, options) => inputs.reader.content(ref, options),
  };
  const endpoint = () => {
    const base = new URL(inputs.baseUrl());
    return {
      host: base.hostname,
      port: Number(base.port) || (base.protocol === "https:" ? 443 : 80),
    };
  };
  /** Stores a terminal record's structural artifacts, then answers its draft. */
  const stored = async (
    t: Result<TerminalRecord, Refusal>,
  ): Promise<Result<EventDraft, Refusal>> => {
    if (!t.ok) {
      return t;
    }
    for (const a of t.value.artifacts) {
      const r = await writer().content.capture(a.input);
      if (!r.ok) {
        return r;
      }
    }
    return ok(t.value.draft);
  };
  const recorder: CallRecorder = {
    async requested(request, start, credentialMode?: CredentialHandle["kind"]) {
      const meta = callMetadata({
        maxTokens: request.output.maxTokens,
        stream: true,
        endpoint: endpoint(),
      });
      if (!meta.ok) {
        return meta;
      }
      if (!start.request.ref) {
        return err(
          refusal("request_not_stored", "the run's request body is stored with each call"),
        );
      }
      const covered = await inputs.named?.(
        request.call,
        request.attempt,
        start.request.ref as ContentRef,
        start.request.digest,
      );
      if (covered && !covered.ok) {
        return covered;
      }
      const input = {
        request,
        metadata: meta.value,
        route: { endpointClass: "provider" as const, dialect: start.dialect as never },
        adapter: start.adapter,
        estimate: inputs.client().estimate(request),
        strict: strictOf(request, start, inputs.capabilities?.()),
        requestRef: start.request.ref as ContentRef,
        ...(credentialMode ? { credentialMode } : {}),
      };
      if (!inputs.stored) {
        return requestedDraft(input);
      }
      // Revision 2 names the request's chunk manifest and its stored assembly; the body sent stays the flow fact's.
      const held = inputs.stored(request.call, request.attempt);
      if (!held) {
        return err(
          refusal("request_not_stored", "each request is stored with its chunks and its assembly"),
        );
      }
      return requestedAssemblyDraft({ ...input, requestRef: held.request }, held.assembly);
    },
    async ended(request, end) {
      const key = keyOf(request.call, request.attempt);
      const events = streamed.get(key) ?? [];
      streamed.delete(key);
      if (end.type !== "finish") {
        return stored(
          failedDraft({
            call: request.call,
            attempt: request.attempt,
            error: end.type === "error" ? end.error : abortedError(),
            ...(end.usage ? { usage: end.usage } : {}),
            ...(end.cost ? { cost: end.cost } : {}),
          }),
        );
      }
      // The response by reference (K4 §8): a `compaction` call's text, else the stored turn (ADR-310).
      const turn = responseOf(events);
      const isSummary = purposes.get(request.call) === "compaction";
      const text = isSummary
        ? ok(turn.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join(""))
        : canonicalize(turn);
      const response = text.ok
        ? await writer().content.capture({
            bytes: utf8(text.value),
            mediaType: isSummary ? "text/plain" : "application/json",
          })
        : text;
      if (!response.ok) {
        return response;
      }
      return stored(
        completedDraft({
          call: request.call,
          attempt: request.attempt,
          stop: { stop: end.stop, raw: end.rawStop },
          ...(end.responseModel ? { responseModel: end.responseModel } : {}),
          usage: end.usage,
          cost: end.cost,
          reasoningBlocks: end.reasoningBlocks,
          toolCalls: end.toolCalls,
          timing: { firstChunkMs: "unknown" },
          responseRef: response.value.ref as ContentRef,
        }),
      );
    },
  };
  return { ledger, observe, meter, identify, content, recorder, client };
}
