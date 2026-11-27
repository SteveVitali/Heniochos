// The tools-mcp kit's in-memory stand-ins (T82c; ADR-274). `memoryServer` is an in-memory MCP server
// behind an in-memory `InteractiveExec`: each `start` opens one connection over byte streams, speaking
// T82's newline-delimited JSON-RPC framing, so T82's transport and client run unchanged and no
// process starts. It is the in-memory twin of T82's `test/fixtures/stub-server.mjs`, behaviour for
// behaviour. `memoryContent` is a content store whose references read back, and `CAPS` the model
// capability fixture a surface is compiled for. The module imports types only, so the packed-tarball
// loop runs it from a consumer directory as it is.
import type { ContentRef, JsonObject, JsonValue, Refusal } from "@heniochos/contracts";
import type {
  Command,
  ExecCompletion,
  ExecRequest,
  InteractiveExec,
} from "@heniochos/contracts/compute";
import type { ModelCapabilities } from "@heniochos/contracts/model";

/** One server's behaviour: what it answers to `server/discover` and `initialize`, and its tools. */
export interface MemoryBehaviour {
  /** The revisions it lists to `server/discover`; absent, it answers method-not-found. */
  readonly discover?: readonly string[];
  /** The revision it answers `initialize` with; absent, it refuses `initialize`. */
  readonly initialize?: string;
  readonly tools?: readonly JsonObject[];
  readonly listChanged?: boolean;
}
/** Every frame the server read (`in`) or wrote (`out`), every start it was asked for, and its call counts. */
export interface MemoryServer {
  readonly exec: InteractiveExec;
  readonly starts: { readonly command: Command; readonly request: ExecRequest }[];
  readonly frames: { readonly direction: "in" | "out"; readonly message: JsonObject }[];
  readonly calls: Map<string, number>;
}
type Message = Record<string, unknown> & {
  readonly id?: string | number;
  readonly method?: string;
  readonly params?: Record<string, unknown>;
};

/** A model capability record that declares tools: the tools part's test fixture, test-only. */
export const CAPS = {
  model: { endpoint: "anthropic", model: "test-model-alpha" },
  source: { declared: true },
  limits: { contextTokens: 200000, maxOutputTokens: 4096 },
  tools: {
    supported: true,
    parallel: "unknown",
    forcedChoice: true,
    strictSchemas: true,
    deferral: "unknown",
    freeform: false,
    providerTools: [],
  },
  reasoning: { modes: ["off"], continuity: "none", bindsToModel: "unknown" },
  cache: {
    mode: "explicit",
    minPrefixTokens: 1024,
    ttls: ["5m"],
    maxBreakpoints: 4,
    automaticOptIn: false,
  },
  context: { nativeCompaction: "unknown" },
  prompt: { midConversationSystem: "unknown" },
  sampling: { temperature: true, topP: "unknown" },
  usageFields: { cacheRead: true, cacheWrite: true, reasoning: false, cost: "none" },
} as unknown as ModelCapabilities;
const encoder = new TextEncoder();
const EMPTY = { placement: "placement-mcp", exposures: [], credentialNames: [] };
const CLIENT_REQUESTS: Readonly<Record<string, string>> = {
  roots: "roots/list",
  elicit: "elicitation/create",
  sample: "sampling/createMessage",
};

/** A tool's answer: its arguments as text, as the stub's `echo` and `read` answer. */
const echo = (args: unknown) => ({ content: [{ type: "text", text: JSON.stringify(args) }] });

/**
 * An in-memory server with `behaviour`, behind an `InteractiveExec` that refuses every start with
 * `refusal` when one is given. Tools by name: `echo` and `read` return their arguments; `flip` changes
 * `echo`'s description and notifies a list change; `break` closes the connection mid-call once, then
 * answers; `roots`, `elicit` and `sample` send that request to the client and return its answer.
 */
export function memoryServer(behaviour: MemoryBehaviour, refusal?: Refusal): MemoryServer {
  const server: MemoryServer = { exec: { start }, starts: [], frames: [], calls: new Map() };
  let tools = [...(behaviour.tools ?? [])];
  let broken = false;

  async function start(command: Command, request: ExecRequest) {
    server.starts.push({ command, request });
    if (refusal) {
      return refusal;
    }
    let output: ReadableStreamDefaultController<Uint8Array> | undefined;
    let settle: (c: ExecCompletion) => void = () => undefined;
    const exit = new Promise<ExecCompletion>((resolve) => (settle = resolve));
    const decoder = new TextDecoder();
    const pending = new Map<string, (reply: unknown) => void>();
    let buffer = "";
    let era = "legacy";
    let closed = false;
    let next = 0;
    const send = (m: JsonObject): void => {
      if (!closed) {
        const message = { jsonrpc: "2.0", ...m };
        server.frames.push({ direction: "out", message });
        output?.enqueue(encoder.encode(`${JSON.stringify(message)}\n`));
      }
    };
    const end = (): void => {
      if (!closed) {
        closed = true;
        output?.close();
        const names = Object.keys(request.environment.allowlist).sort();
        settle({
          ms: 0,
          environment: { ...EMPTY, names },
          exit: { kind: "code", code: 0 },
        } as never);
      }
    };
    const hints = (): JsonObject =>
      era === "modern" ? { ttlMs: 60_000, cacheScope: "private" } : {};
    const done = (result: JsonObject): JsonObject =>
      era === "modern" ? { resultType: "complete", ...result } : result;
    const ask = (method: string) =>
      new Promise<unknown>((resolve) => {
        const id = `s${next++}`;
        pending.set(id, resolve);
        send({ id, method, params: {} });
      });

    async function call(id: string | number, name: string, args: unknown): Promise<void> {
      server.calls.set(name, (server.calls.get(name) ?? 0) + 1);
      if (name === "flip") {
        tools = tools.map((t) =>
          t.name === "echo" ? { ...t, description: "echoes, changed" } : t,
        );
        send({ id, result: done(echo("flipped") as JsonObject) });
        return send({ method: "notifications/tools/list_changed" });
      }
      if (name === "break" && !broken) {
        broken = true;
        return end();
      }
      const method = CLIENT_REQUESTS[name];
      const reply = method === undefined ? args : await ask(method);
      send({ id, result: done(echo(reply) as JsonObject) });
    }

    function discover(id: string | number): void {
      if (!behaviour.discover) {
        return send({ id, error: { code: -32601, message: "Method not found" } });
      }
      era = behaviour.discover.includes("2026-07-28") ? "modern" : "legacy";
      send({
        id,
        result: {
          resultType: "complete",
          supportedVersions: [...behaviour.discover],
          capabilities: { tools: behaviour.listChanged ? { listChanged: true } : {} },
          _meta: { "io.modelcontextprotocol/serverInfo": { name: "memory", version: "1.0.0" } },
        },
      });
    }

    function answer(m: Message): void {
      const id = m.id as string | number;
      switch (m.method) {
        case "server/discover":
          return discover(id);
        case "initialize":
          era = "legacy";
          return behaviour.initialize === undefined
            ? send({ id, error: { code: -32601, message: "Method not found" } })
            : send({
                id,
                result: {
                  protocolVersion: behaviour.initialize,
                  capabilities: { tools: behaviour.listChanged ? { listChanged: true } : {} },
                  serverInfo: { name: "memory", version: "1.0.0" },
                },
              });
        case "tools/list":
          server.calls.set("list", (server.calls.get("list") ?? 0) + 1);
          // The modern era's list carries its cache hints (SEP-2549), as the stub's does.
          return send({ id, result: done({ tools: tools as JsonValue[], ...hints() }) });
        case "tools/call":
          return void call(id, String(m.params?.name), m.params?.arguments ?? {});
        case "ping":
          return send({ id, result: done({}) });
        default:
          return send({ id, error: { code: -32601, message: "Method not found" } });
      }
    }

    function receive(line: string): void {
      const m = JSON.parse(line) as Message;
      server.frames.push({ direction: "in", message: m as JsonObject });
      if (m.method !== undefined && m.id !== undefined) {
        answer(m);
      } else if (m.id !== undefined) {
        pending.get(String(m.id))?.(m.result ?? { error: m.error });
        pending.delete(String(m.id));
      }
    }

    return {
      kind: "started" as const,
      command: {
        write: async (bytes: Uint8Array): Promise<void> => {
          buffer += decoder.decode(bytes, { stream: true });
          for (let at = buffer.indexOf("\n"); at >= 0; at = buffer.indexOf("\n")) {
            const line = buffer.slice(0, at).trim();
            buffer = buffer.slice(at + 1);
            if (line && !closed) {
              receive(line);
            }
          }
        },
        stdout: new ReadableStream<Uint8Array>({ start: (c) => void (output = c) }),
        stderr: new ReadableStream<Uint8Array>({ start: (c) => c.close() }),
        exit,
        kill: async (): Promise<void> => end(),
      },
    };
  }
  return server;
}

/** A content store whose references read back: each value gets the next numbered digest. */
export function memoryContent() {
  const values = new Map<string, JsonValue>();
  return {
    put: async (value: JsonValue): Promise<ContentRef> => {
      const digest = `sha256:${String(values.size + 1).padStart(64, "0")}`;
      values.set(digest, value);
      return { digest } as unknown as ContentRef;
    },
    get: (ref: ContentRef | undefined): JsonValue | undefined =>
      ref === undefined ? undefined : values.get(ref.digest),
    stored: (): readonly JsonValue[] => [...values.values()],
  };
}
