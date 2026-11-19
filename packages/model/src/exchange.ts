/**
 * The recorded-exchange fixture format, injected-fetch replay and the wire recorder (SD-088; ADR-170;
 * REQ-KRN-314, REQ-PLAT-412; K4 §3.8, §7). An exchange is one HTTP attempt as the transport saw it:
 * the request's method, path, declared headers and body digest (never its body, never a credential),
 * and the response's status, headers and body chunks exactly as received, with how the body ended.
 * Every exchange states its provenance: `synthetic` (constructed by hand from the dialect tables'
 * cited sources) or `recorded` (captured from a provider by the recorder, a test instrument at C0).
 * Only a recorded exchange is runtime-by-dialect evidence; replaying either is transport replay.
 */
import { createHash } from "node:crypto";
import { type Digest, type Refusal, findCredentials, refusal } from "@heniochos/contracts";
import type { DialectTable, ModelDialect } from "./dialects.js";

export const EXCHANGE_FORMAT = "heniochos/model/exchange@1";
/** Credential-bearing request headers (S4:358), never recorded and never kept by a replay. */
export const CREDENTIAL_HEADERS = Object.freeze([
  "authorization",
  "proxy-authorization",
  "x-api-key",
  "api-key",
  "cookie",
]);
/** The response headers an exchange keeps: the media type and `retry-after` (K4 spike sheet :36). */
export const RECORDED_RESPONSE_HEADERS = Object.freeze(["content-type", "retry-after"]);

export interface RecordedExchange {
  readonly format: typeof EXCHANGE_FORMAT;
  readonly dialect: ModelDialect;
  readonly provenance:
    | { readonly kind: "synthetic"; readonly basis: string }
    | { readonly kind: "recorded"; readonly recordedAt: string; readonly model: string };
  readonly request: {
    readonly method: string;
    readonly path: string;
    readonly headers: Readonly<Record<string, string>>;
    readonly bodyDigest?: Digest;
  };
  /** `end`: `complete` closes the body after the last chunk, `cut` fails it there (a cut connection), `stall` holds it open until the request is aborted. */
  readonly response: {
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
    readonly chunks: readonly string[];
    readonly end?: "complete" | "cut" | "stall";
  };
}

const sha256 = (bytes: Uint8Array): Digest =>
  `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
const bytesOf = (body: unknown): Uint8Array => {
  if (typeof body === "string") {
    return new TextEncoder().encode(body);
  }
  if (body instanceof Uint8Array) {
    return body;
  }
  return body instanceof ArrayBuffer ? new Uint8Array(body) : new Uint8Array();
};
/** A stalled body's rejection: the abort reason when it is an error, as fetch gives it, else an error that carries it. */
const abortError = (reason: unknown): Error =>
  reason instanceof Error ? reason : new Error("the request was aborted", { cause: reason });
const urlOf = (input: string | URL | Request) =>
  new URL(input instanceof Request ? input.url : String(input));
/** Text with every credential-pattern match replaced (SD-175's set), so no recorded text holds a credential shape. */
const scrub = (text: string): string => {
  let out = "";
  let at = 0;
  for (const s of findCredentials(text)) {
    if (s.start < at) {
      continue;
    }
    out += `${text.slice(at, s.start)}[credential]`;
    at = s.end;
  }
  return out + text.slice(at);
};
const keptHeaders = (
  headers: Headers,
  keep: (name: string, value: string) => boolean,
): Record<string, string> =>
  Object.fromEntries([...headers.entries()].filter(([k, v]) => keep(k, v)));
const noCredential = (name: string, value: string) =>
  !CREDENTIAL_HEADERS.includes(name) && findCredentials(value).length === 0;

/** Server-sent-event chunks for a synthetic exchange: one `event:`/`data:` block per event, as the dialect frames them (spike `run.mjs`:255–266). */
export function eventChunks(
  events: readonly { readonly event: string; readonly data: unknown }[],
): string[] {
  return events.map((e) => `event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`);
}

/** A structural check of one exchange: its format, provenance, status, and that it holds no credential header or credential-shaped text. */
export function checkExchange(x: RecordedExchange): Refusal | undefined {
  if (x?.format !== EXCHANGE_FORMAT) {
    return refusal("exchange_format_unknown", "an exchange names heniochos/model/exchange@1", [
      "format",
    ]);
  }
  if (x.provenance?.kind !== "synthetic" && x.provenance?.kind !== "recorded") {
    return refusal("exchange_provenance_missing", "an exchange is synthetic or recorded", [
      "provenance",
    ]);
  }
  if (!Number.isInteger(x.response?.status) || x.response.status < 200 || x.response.status > 599) {
    return refusal("exchange_status_invalid", "a response status is 200 to 599", [
      "response",
      "status",
    ]);
  }
  if (
    Object.keys(x.request?.headers ?? {}).some((h) => CREDENTIAL_HEADERS.includes(h.toLowerCase()))
  ) {
    return refusal("exchange_holds_credential", "an exchange records no credential header", [
      "request",
      "headers",
    ]);
  }
  if (findCredentials(JSON.stringify(x)).length > 0) {
    return refusal("exchange_holds_credential", "an exchange holds no credential-shaped text", []);
  }
  return undefined;
}

/** One request a replay received: the credential headers by name only, never their values, and the body as sent. */
export interface ReplayedRequest {
  readonly url: string;
  readonly method: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly credentialHeaders: readonly string[];
  readonly body: Uint8Array;
}
export interface ReplayFetch {
  /** Serves the exchanges in order, one per request, in-process: nothing reaches a network. */
  readonly fetch: typeof fetch;
  readonly received: readonly ReplayedRequest[];
  /** Each request that did not match its exchange's method, path or body digest, or had no exchange left. */
  readonly mismatches: readonly string[];
}

/** Injected-fetch replay of recorded exchanges (SD-088): each response's chunks are served as received, and its end as recorded. */
export function replayExchanges(exchanges: readonly RecordedExchange[]): ReplayFetch {
  const received: ReplayedRequest[] = [];
  const mismatches: string[] = [];
  const replay = async (
    input: string | URL | Request,
    init: RequestInit = {},
  ): Promise<Response> => {
    const url = urlOf(input);
    const body = bytesOf(init.body);
    const n = received.length;
    const sent = new Headers(init.headers);
    received.push({
      url: url.href,
      method: init.method ?? "GET",
      headers: keptHeaders(sent, (k) => !CREDENTIAL_HEADERS.includes(k)),
      credentialHeaders: [...sent.keys()].filter((k) => CREDENTIAL_HEADERS.includes(k)),
      body,
    });
    const x = exchanges[n];
    if (!x) {
      mismatches.push(`request ${n}: no exchange left`);
      throw new TypeError("replay: no recorded exchange left");
    }
    if ((init.method ?? "GET") !== x.request.method || url.pathname !== x.request.path) {
      mismatches.push(`request ${n}: method or path`);
    }
    if (x.request.bodyDigest !== undefined && sha256(body) !== x.request.bodyDigest) {
      mismatches.push(`request ${n}: body digest`);
    }
    const signal = init.signal ?? undefined;
    if (signal?.aborted) {
      throw signal.reason;
    }
    const encoder = new TextEncoder();
    let i = 0;
    let ctrl!: ReadableStreamDefaultController<Uint8Array>;
    const onAbort = () => {
      try {
        ctrl.error(signal?.reason);
      } catch {
        // already closed
      }
    };
    const stream = new ReadableStream<Uint8Array>({
      start: (c) => {
        ctrl = c;
        signal?.addEventListener("abort", onAbort, { once: true });
      },
      pull: (c) => {
        if (i < x.response.chunks.length) {
          return c.enqueue(encoder.encode(x.response.chunks[i++] as string));
        }
        signal?.removeEventListener("abort", onAbort);
        if (x.response.end === "cut") {
          return c.error(new TypeError("terminated"));
        }
        if (x.response.end === "stall") {
          return new Promise<void>((_, reject) =>
            signal?.addEventListener("abort", () => reject(abortError(signal.reason)), {
              once: true,
            }),
          );
        }
        return c.close();
      },
    });
    return new Response(stream, { status: x.response.status, headers: x.response.headers });
  };
  return { fetch: replay as typeof fetch, received, mismatches };
}

/**
 * The wire recorder (SD-088; REQ-KRN-314), a test instrument at C0: wraps a transport and records
 * each exchange as it passes, stamped by `now`. It keeps no credential header and no request body
 * (only its digest), keeps only the declared response headers, and replaces any credential-shaped
 * text in the response before it is stored. The response the caller reads is unchanged.
 */
export function recordExchanges(
  transport: typeof fetch,
  options: {
    readonly dialect: ModelDialect;
    readonly model: string;
    readonly now: () => string;
    readonly onExchange: (x: RecordedExchange) => void;
  },
): typeof fetch {
  const record = async (
    input: string | URL | Request,
    init: RequestInit = {},
  ): Promise<Response> => {
    const url = urlOf(input);
    const request = {
      method: init.method ?? "GET",
      path: url.pathname,
      headers: keptHeaders(new Headers(init.headers), noCredential),
      bodyDigest: sha256(bytesOf(init.body)),
    };
    const res = await transport(input, init);
    const headers = keptHeaders(res.headers, (k) => RECORDED_RESPONSE_HEADERS.includes(k));
    const done = (chunks: string[], end: "complete" | "cut") =>
      options.onExchange({
        format: EXCHANGE_FORMAT,
        dialect: options.dialect,
        provenance: { kind: "recorded", recordedAt: options.now(), model: options.model },
        request,
        response: { status: res.status, headers, chunks, end },
      });
    if (!res.body) {
      done([], "complete");
      return res;
    }
    const [mine, theirs] = res.body.tee();
    void (async () => {
      const reader = theirs.getReader();
      const decoder = new TextDecoder();
      const chunks: string[] = [];
      try {
        for (;;) {
          const r = await reader.read();
          if (r.done) {
            break;
          }
          // A response body's chunks are bytes.
          chunks.push(scrub(decoder.decode(r.value as Uint8Array, { stream: true })));
        }
        done(chunks, "complete");
      } catch {
        done(chunks, "cut");
      }
    })();
    return new Response(mine, {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
    });
  };
  return record as typeof fetch;
}

/** What a set of exchanges holds that a dialect table does not map: the oracle's cross-check (REQ-KRN-314; D-T35-2). */
export interface TableGaps {
  readonly stops: readonly string[];
  readonly errorTypes: readonly string[];
  readonly statuses: readonly number[];
  readonly usageFields: readonly string[];
  readonly events: readonly string[];
}
/**
 * Cross-checks a dialect table against exchanges: every raw stop value, provider error type, error
 * status, raw usage field and stream event the exchanges carry that the table (or the wire tables'
 * `events`) does not list. A live leg's recordings run through it; each gap is a table entry owed,
 * with the recording as its cited source.
 */
export function tableGaps(
  exchanges: readonly RecordedExchange[],
  table: DialectTable,
  events: readonly string[],
): TableGaps {
  const stops = new Set<string>();
  const types = new Set<string>();
  const statuses = new Set<number>();
  const fields = new Set<string>();
  const kinds = new Set<string>();
  const usageKnown = new Set<string>([
    table.usage.input,
    table.usage.output,
    table.usage.cacheRead,
    table.usage.cacheWrite,
    table.usage.iterations,
  ]);
  const obj = (v: unknown): Record<string, unknown> | undefined =>
    typeof v === "object" && v !== null && !Array.isArray(v)
      ? (v as Record<string, unknown>)
      : undefined;
  const usage = (u: unknown) =>
    Object.keys(obj(u) ?? {}).forEach((k) => usageKnown.has(k) || fields.add(k));
  for (const x of exchanges) {
    const errorType = (d: unknown): boolean => {
      const t = obj(obj(d)?.error)?.type;
      if (typeof t === "string" && !Object.hasOwn(table.errorTypes, t)) {
        types.add(t);
      }
      return typeof t === "string";
    };
    if (x.response.status >= 400) {
      let typed = false;
      try {
        typed = errorType(JSON.parse(x.response.chunks.join("")));
      } catch {
        // an error body that is not JSON carries no type
      }
      // The status decides only an answer with no type (classifyError), so only then is an unlisted status a gap.
      if (!typed && !Object.hasOwn(table.statuses, x.response.status)) {
        statuses.add(x.response.status);
      }
      continue;
    }
    for (const block of x.response.chunks.join("").split("\n\n")) {
      const data = block
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trimStart())
        .join("\n");
      if (!data) {
        continue;
      }
      let d: Record<string, unknown> | undefined;
      try {
        d = obj(JSON.parse(data));
      } catch {
        continue;
      }
      const kind = typeof d?.type === "string" ? (d.type as string) : "";
      if (!events.includes(kind)) {
        kinds.add(kind);
      }
      usage(obj(d?.message)?.usage);
      usage(d?.usage);
      const stop = obj(d?.delta)?.stop_reason;
      if (
        typeof stop === "string" &&
        !Object.hasOwn(table.stops, stop) &&
        !Object.hasOwn(table.gatedStops, stop)
      ) {
        stops.add(stop);
      }
      if (kind === "error") {
        errorType(d);
      }
    }
  }
  const sorted = <T>(s: Set<T>) => [...s].sort();
  return {
    stops: sorted(stops),
    errorTypes: sorted(types),
    statuses: [...statuses].sort((a, b) => a - b),
    usageFields: sorted(fields),
    events: sorted(kinds),
  };
}
