/**
 * The client's one transport (REQ-SEC-300, REQ-KRN-441; ADR-270): newline-delimited JSON-RPC over a
 * long-lived command the placement's `InteractiveExec` seam starts, so the server runs inside the run's
 * sandbox and nothing here starts a process or opens a socket. The library's own stdio transport,
 * which spawns through `cross-spawn`, is never built. The transport has the stdio shape the library
 * recognises (`pid` and `stderr`), so a probe timeout reads as a legacy server, as on stdio. A start
 * the sandbox refuses throws `McpStartRefused` with the sandbox's refusal. Standard error is drained
 * and dropped, never logged. Each frame passes the optional tap, which the client reads for the
 * server's offered revisions and tests read as the protocol transcript.
 */
import { HeniochosError, type Refusal } from "@heniochos/contracts";
import type {
  Command,
  ExecRequest,
  InteractiveCommand,
  InteractiveExec,
} from "@heniochos/contracts/compute";
import type { JSONRPCMessage, Transport } from "@modelcontextprotocol/client";

/** The longest frame the transport reads; a longer one ends the connection. */
export const FRAME_LIMIT = 4 * 1024 * 1024;

/** The sandbox refused to start the server: nothing ran. */
export class McpStartRefused extends HeniochosError {
  constructor(readonly refusal: Refusal) {
    super("tools-mcp/start_refused", refusal.reason);
  }
}

export type FrameTap = (direction: "in" | "out", message: JSONRPCMessage) => void;

const isMessage = (v: unknown): v is JSONRPCMessage =>
  typeof v === "object" && v !== null && (v as { jsonrpc?: unknown }).jsonrpc === "2.0";

export class InteractiveTransport implements Transport {
  onclose?: () => void;
  onerror?: (error: Error) => void;
  onmessage?: <T extends JSONRPCMessage>(message: T) => void;
  /** The stdio shape the library's probe classifier looks for; the process id stays the sandbox's. */
  readonly pid: undefined = undefined;
  readonly stderr: null = null;
  #command: InteractiveCommand | undefined;
  #closed = false;

  constructor(
    private readonly exec: InteractiveExec,
    private readonly argv: Command,
    private readonly request: ExecRequest,
    private readonly tap?: FrameTap,
  ) {}

  async start(): Promise<void> {
    const started = await this.exec.start(this.argv, this.request);
    if (started.kind !== "started") {
      throw new McpStartRefused(started);
    }
    this.#command = started.command;
    // The connection ends when the output closes, which the seam does at exit, after every frame is read.
    void this.#read(started.command.stdout).then(() => this.#finish());
    void started.command.stderr.pipeTo(new WritableStream()).catch(() => undefined);
  }

  async send(message: JSONRPCMessage): Promise<void> {
    if (!this.#command || this.#closed) {
      throw new Error("the MCP server is not running");
    }
    this.tap?.("out", message);
    await this.#command.write(new TextEncoder().encode(`${JSON.stringify(message)}\n`));
  }

  async close(): Promise<void> {
    if (this.#closed) {
      return;
    }
    await this.#command?.kill();
    this.#finish();
  }

  async #read(stdout: ReadableStream<Uint8Array>): Promise<void> {
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      for await (const chunk of stdout) {
        buffer += decoder.decode(chunk, { stream: true });
        let at = buffer.indexOf("\n");
        while (at >= 0) {
          this.#frame(buffer.slice(0, at));
          buffer = buffer.slice(at + 1);
          at = buffer.indexOf("\n");
        }
        if (buffer.length > FRAME_LIMIT) {
          this.onerror?.(new Error("an MCP frame passed the frame limit"));
          await this.close();
          return;
        }
      }
    } catch {
      // A broken output stream ends the connection.
    }
  }

  #frame(line: string): void {
    const text = line.trim();
    if (text.length === 0) {
      return;
    }
    let message: unknown;
    try {
      message = JSON.parse(text);
    } catch {
      this.onerror?.(new Error("the MCP server wrote a line that is not JSON"));
      return;
    }
    if (!isMessage(message)) {
      this.onerror?.(new Error("the MCP server wrote a frame that is not JSON-RPC 2.0"));
      return;
    }
    this.tap?.("in", message);
    this.onmessage?.(message);
  }

  #finish(): void {
    if (this.#closed) {
      return;
    }
    this.#closed = true;
    this.onclose?.();
  }
}
