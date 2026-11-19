/**
 * The broker's network seam and SD-190's public resolver stub and scripted upstream hop (T59;
 * ADR-211; INJ-05a, INJ-10f). The broker resolves a name and opens a TCP connection only through a
 * `BrokerNetwork`; the system network uses `node:dns` and `node:net`. Both seams sit after the
 * broker's decision and its resolved-address re-check: `resolverStub` answers names from a table and
 * never calls DNS, so a stubbed answer in a refused range is refused exactly as a real one, and
 * `upstreamFaultHop` connects every dialled address to its own loopback upstream, which serves the
 * scripts a test or leg arms (INJ-10f's 529 with `retry-after`, a stream cut mid-body) over plain
 * HTTP or over TLS with the certificate it is given. The hop's upstream is also an explicit local
 * test endpoint a standalone adopter can route to by its loopback literal grant.
 */
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";

/** A TCP connection to a resolved address: a `node:net` socket, opaque in the public signature (REQ-DX-129). */
export interface BrokerSocket {
  readonly destroyed: boolean;
  destroy(): unknown;
}
export interface BrokerNetwork {
  /** Every address a name resolves to; none when it resolves to nothing. */
  resolve(host: string): Promise<readonly string[]>;
  /** A TCP connection (a `node:net` socket) to one resolved address, connecting or failed. */
  connect(address: string, port: number): BrokerSocket;
}
/** The host's own resolver and sockets. */
export const systemNetwork: BrokerNetwork = {
  resolve: async (host) =>
    (await dns.promises.lookup(host, { all: true, order: "verbatim" })).map((a) => a.address),
  connect: (address, port) => net.connect({ host: address, port }),
};
/** SD-190's resolver stub: each name's addresses from `table`, an unknown name resolving to none; it never calls DNS. */
export const resolverStub =
  (table: Readonly<Record<string, readonly string[]>>): BrokerNetwork["resolve"] =>
  async (host) => [...(Object.hasOwn(table, host) ? (table[host] ?? []) : [])];

/** One scripted upstream answer: a status (529 with `retry-after`, say), headers and a body, optionally cut after `cut` body bytes. */
export interface UpstreamScript {
  readonly status: number;
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string;
  readonly cut?: number;
}
/** What the hop's upstream received: method, path and header names only. */
export interface UpstreamSeen {
  readonly method: string;
  readonly path: string;
  readonly headers: readonly string[];
  readonly body: number;
}
export interface UpstreamFaultHop {
  /** The broker's connector: every address connects to the hop's upstream. */
  readonly connect: BrokerNetwork["connect"];
  /** The hop's upstream as an explicit local test endpoint. */
  readonly endpoint: { readonly host: "127.0.0.1"; readonly port: number };
  /** Queues scripts, served one per request in order; with none queued the upstream answers `fallback`. */
  arm(...scripts: readonly UpstreamScript[]): void;
  /** Every `address:port` the broker dialled, and every request the upstream received. */
  readonly dialled: readonly string[];
  readonly received: readonly UpstreamSeen[];
  close(): Promise<void>;
}
const DEFAULT: UpstreamScript = {
  status: 200,
  headers: { "content-type": "application/json" },
  body: "{}",
};

/** Starts SD-190's scripted upstream hop on loopback, over TLS when given a key and certificate (never committed: a test makes them). */
export async function upstreamFaultHop(
  options: {
    readonly tls?: { readonly key: string; readonly cert: string };
    readonly fallback?: UpstreamScript;
  } = {},
): Promise<UpstreamFaultHop> {
  const scripts: UpstreamScript[] = [];
  const dialled: string[] = [];
  const received: UpstreamSeen[] = [];
  const sockets = new Set<net.Socket>();
  const answer = (req: http.IncomingMessage, res: http.ServerResponse) => {
    let body = 0;
    req.on("data", (d: Buffer) => (body += d.length));
    req.on("end", () => {
      received.push(
        Object.freeze({
          method: req.method ?? "",
          path: req.url ?? "",
          headers: Object.keys(req.headers).sort(),
          body,
        }),
      );
      const s = scripts.shift() ?? options.fallback ?? DEFAULT;
      const bytes = Buffer.from(s.body ?? "");
      res.writeHead(s.status, { ...s.headers, "content-length": String(bytes.length) });
      if (s.cut === undefined) {
        return void res.end(bytes);
      }
      res.write(bytes.subarray(0, s.cut), () => res.socket?.destroy());
    });
  };
  const server = options.tls
    ? https.createServer({ key: options.tls.key, cert: options.tls.cert }, answer)
    : http.createServer(answer);
  server.on(
    "connection",
    (s: net.Socket) => (sockets.add(s), s.on("close", () => sockets.delete(s))),
  );
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as net.AddressInfo).port;
  return {
    connect: (address, at) => (dialled.push(`${address}:${at}`), net.connect(port, "127.0.0.1")),
    endpoint: Object.freeze({ host: "127.0.0.1" as const, port }),
    arm: (...s) => void scripts.push(...s),
    dialled,
    received,
    close: () =>
      new Promise<void>(
        (resolve) => (sockets.forEach((s) => s.destroy()), server.close(() => resolve())),
      ),
  };
}

/** The server name of a TLS ClientHello at the start of `b`: the name, `null` when the bytes are not a ClientHello with one, or `undefined` while incomplete. */
export function clientHelloServerName(b: Buffer): string | null | undefined {
  if (b.length < 5) {
    return undefined;
  }
  if (b[0] !== 0x16) {
    return null;
  }
  const end = 5 + b.readUInt16BE(3);
  if (b.length < end) {
    return end > 16_389 ? null : undefined;
  }
  try {
    let p = 5 + 4 + 2 + 32;
    if (b[5] !== 0x01) {
      return null;
    }
    p += 1 + b.readUInt8(p);
    p += 2 + b.readUInt16BE(p);
    p += 1 + b.readUInt8(p);
    const last = p + 2 + b.readUInt16BE(p);
    for (p += 2; p + 4 <= Math.min(last, end); p += 4 + b.readUInt16BE(p + 2)) {
      if (b.readUInt16BE(p) !== 0) {
        continue;
      }
      const len = b.readUInt16BE(p + 7);
      return b[p + 6] === 0 && p + 9 + len <= end
        ? b.subarray(p + 9, p + 9 + len).toString("latin1")
        : null;
    }
  } catch {
    // a short or malformed record is not a ClientHello with a server name
  }
  return null;
}
