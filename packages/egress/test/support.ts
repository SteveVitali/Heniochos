// T59's test support: per-test temporary directories with a test CA, an in-memory IPC channel pair, a
// manual wait, stand-ins with the producers' exact signatures (`DecisionPoint` from contracts, and the
// attempt half of budget's `LeaseBroker`, T43), and loopback clients for the broker's route and tunnel
// modes. Keys and certificates are made per test by the system `openssl` (LibreSSL) inside the
// temporary directory and deleted with it; none is committed and none is printed. T60 adds a stand-in
// custody (fresh bytes per read, as the `SecretSource` seam requires) and a loopback upstream that checks
// the slot it receives and may reflect it back, the mock upstream AC-S4-1 names.
import { EventEmitter } from "node:events";
import { execFileSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import tls from "node:tls";
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";
import type {
  Decision,
  DecisionPoint,
  EgressPolicy,
  EgressRouteRule,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { AccountVector, EventDraft } from "@heniochos/contracts/run";
import type { SecretRef } from "@heniochos/contracts/compute";
import {
  type BrokerChannel,
  type BrokerClientDeps,
  type BrokerDeps,
  type BrokerLeases,
  type EgressBrokerHandle,
  type SecretSource,
  connectBroker,
  serveBroker,
} from "@heniochos/egress";
import { allowSocketDir } from "./no-network.js";

/** The stand-in conversation scope's MAC key for unmatched targets (REQ-RUN-208), random per run. */
const KEY = randomBytes(32);
/** The stand-in keyed digest of an unmatched target under that key. */
export const keyed = (t: string): `hmac-sha256:${string}` =>
  `hmac-sha256:${createHmac("sha256", KEY).update(t).digest("hex")}`;
const cleanups: (() => unknown)[] = [];
/** Runs every registered teardown: listeners closed, sockets destroyed, temporary directories removed. */
export const teardown = async () => {
  for (const c of cleanups.splice(0).reverse()) {
    await c();
  }
};
export const onTeardown = (c: () => unknown) => void cleanups.push(c);
export function tempDir(label: string): string {
  const dir = mkdtempSync(join(tmpdir(), `egress-${label}-`));
  allowSocketDir(dir);
  onTeardown(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** A test CA and a leaf for `names`, made in a fresh temporary directory; `rogue` is a second CA's leaf for the same names. */
export function testCa(names: readonly string[] = ["api.example.com"]): {
  readonly ca: string;
  readonly key: string;
  readonly cert: string;
  readonly rogue: { readonly key: string; readonly cert: string };
} {
  const dir = tempDir("ca");
  const cnf = join(dir, "x.cnf");
  writeFileSync(
    cnf,
    `[req]\ndistinguished_name=dn\n[dn]\n[ca]\nbasicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign\n[leaf]\nbasicConstraints=CA:FALSE\nextendedKeyUsage=serverAuth\nsubjectAltName=${names.map((n) => `DNS:${n}`).join(",")}\n`,
  );
  const ssl = (...args: string[]) =>
    execFileSync("openssl", args, { cwd: dir, stdio: ["ignore", "ignore", "ignore"] });
  const issue = (ca: string) => {
    ssl("ecparam", "-name", "prime256v1", "-genkey", "-noout", "-out", `${ca}.key`);
    ssl(
      "req",
      "-x509",
      "-new",
      "-sha256",
      "-key",
      `${ca}.key`,
      "-subj",
      `/CN=${ca}`,
      "-days",
      "1",
      "-config",
      cnf,
      "-extensions",
      "ca",
      "-out",
      `${ca}.pem`,
    );
    ssl("ecparam", "-name", "prime256v1", "-genkey", "-noout", "-out", `${ca}-leaf.key`);
    ssl(
      "req",
      "-new",
      "-key",
      `${ca}-leaf.key`,
      "-subj",
      `/CN=${names[0]}`,
      "-config",
      cnf,
      "-out",
      `${ca}-leaf.csr`,
    );
    ssl(
      "x509",
      "-req",
      "-sha256",
      "-in",
      `${ca}-leaf.csr`,
      "-CA",
      `${ca}.pem`,
      "-CAkey",
      `${ca}.key`,
      "-CAcreateserial",
      "-days",
      "1",
      "-extfile",
      cnf,
      "-extensions",
      "leaf",
      "-out",
      `${ca}-leaf.pem`,
    );
    const read = (f: string) => readFileSync(join(dir, f), "utf8");
    return { ca: read(`${ca}.pem`), key: read(`${ca}-leaf.key`), cert: read(`${ca}-leaf.pem`) };
  };
  const good = issue("heniochos-test-ca");
  const rogue = issue("heniochos-rogue-ca");
  return { ...good, rogue: { key: rogue.key, cert: rogue.cert } };
}

/** Two connected in-memory IPC endpoints, each frame structured-cloned as `advanced` serialization does. */
export function channelPair(): readonly [
  BrokerChannel & { disconnect(): void },
  BrokerChannel & { disconnect(): void },
] {
  const [a, b] = [new EventEmitter(), new EventEmitter()];
  let open = true;
  const end = (self: EventEmitter, other: EventEmitter) =>
    Object.assign(self, {
      send: (m: unknown, cb?: (e: Error | null) => void) => {
        if (!open) {
          throw new Error("channel closed");
        }
        const copy = structuredClone(m);
        setImmediate(() => other.emit("message", copy));
        cb?.(null);
        return true;
      },
      disconnect: () =>
        (open &&
          ((open = false), setImmediate(() => (a.emit("disconnect"), b.emit("disconnect"))))) ||
        undefined,
    }) as unknown as BrokerChannel & { disconnect(): void };
  return [end(a, b), end(b, a)];
}

/** A wait the test settles: each call is pending until `elapse`; `next` settles once a wait is pending. */
export function manualWaits() {
  const pending: (() => void)[] = [];
  const watchers: (() => void)[] = [];
  return {
    wait: (_ms: number) =>
      new Promise<void>(
        (resolve) => (pending.push(resolve), watchers.splice(0).forEach((w) => w())),
      ),
    next: () =>
      pending.length > 0
        ? Promise.resolve()
        : new Promise<void>((resolve) => watchers.push(resolve)),
    elapse: () => pending.splice(0).forEach((r) => r()),
    get pending() {
      return pending.length;
    },
  };
}

/** A stand-in `DecisionPoint` (contracts' seam): `answer` decides each effect, and every proposed effect is kept. */
export function standInPoint(
  answer: (effect: ProposedEffect) => Decision["verdict"],
): DecisionPoint & { readonly proposed: ProposedEffect[] } {
  const proposed: ProposedEffect[] = [];
  const record = { stream: { kind: "run" }, seq: 1, hash: `sha256:${"1".repeat(64)}` };
  return {
    proposed,
    async decide(effect) {
      proposed.push(effect);
      const v = answer(effect);
      if (v === "ask") {
        return {
          verdict: "ask",
          approval: "ap-0001",
          binding: `sha256:${"2".repeat(64)}`,
          class: "principal",
          deadline: "2030-01-01T00:00:00.000Z",
        } as unknown as Decision;
      }
      if (v === "deny") {
        return { verdict: "deny", reason: { code: "default_deny" }, record } as unknown as Decision;
      }
      return { verdict: "permit", authorization: {} } as unknown as Decision;
    },
    revalidate: async () =>
      ({ verdict: "deny", reason: { code: "default_deny" }, record }) as unknown as Decision,
    verify: () => false,
  };
}

/** A stand-in with the exact signature of `reserve`, `settle` and `hold` on budget's `LeaseBroker` (T43): leases by id, each a vector less its attempts. */
export function standInLeases(grants: Record<string, AccountVector>): BrokerLeases & {
  readonly log: { lease: string; attempt: string; kind: string; amount: AccountVector }[];
} {
  const log: { lease: string; attempt: string; kind: string; amount: AccountVector }[] = [];
  const calls = (v: AccountVector) => BigInt(v.model_calls ?? "0");
  /** A lease's vector less each attempt's reservation, or its settled consumption. */
  const avail = (lease: string): AccountVector => {
    const by = new Map<string, bigint>();
    for (const e of log) {
      if (e.lease === lease && e.kind !== "held") {
        by.set(e.attempt, calls(e.amount));
      }
    }
    return {
      model_calls: String(
        calls(grants[lease] ?? {}) - [...by.values()].reduce((a, b) => a + b, 0n),
      ),
    };
  };
  return {
    log,
    reserve(lease, attempt, amount): Result<{ readonly available: AccountVector }, Refusal> {
      if (!grants[lease]) {
        return err(refusal("lease_unknown", "the lease is not in this broker's log", ["lease"]));
      }
      if (calls(amount) > calls(avail(lease))) {
        return err(
          refusal("lease_exhausted", "the attempt's declared bound does not fit the lease", [
            "amount",
          ]),
        );
      }
      log.push({ lease, attempt, kind: "reserved", amount });
      return ok({ available: avail(lease) });
    },
    settle: (lease, attempt, consumed) => (
      log.push({ lease, attempt, kind: "settled", amount: consumed }),
      ok(undefined)
    ),
    hold: (lease, attempt) => (
      log.push({ lease, attempt, kind: "held", amount: {} }),
      ok(undefined)
    ),
  };
}

export const policy = (
  p: Partial<Omit<EgressPolicy, "placement">> & { readonly placement?: string } = {},
): EgressPolicy =>
  ({
    schema: "heniochos/egress-policy@1",
    placement: "base",
    grantSet: `sha256:${"0".repeat(64)}`,
    version: 1,
    default: "deny",
    destinations: [],
    routes: [],
    addresses: { literals: [] },
    presets: [],
    ...p,
  }) as EgressPolicy;
export const httpRoute = (
  id: string,
  origin: string,
  extra: Partial<EgressRouteRule> = {},
): EgressRouteRule =>
  ({
    id,
    from: { grant: `grant-${id}` },
    upstream: { origin, tls: origin.startsWith("https:") ? "verify" : "loopback-plain" },
    verdict: "permit",
    http: [{ methods: ["GET", "POST"], paths: { prefix: ["/v1"] }, query: { keys: ["beta"] } }],
    ...extra,
  }) as EgressRouteRule;

/** A broker served in this process over a channel pair, with its client: every appended group is kept in `groups`. */
export async function inProcess(
  deps: BrokerDeps = {},
  client: Partial<BrokerClientDeps> = {},
  before?: (drafts: readonly EventDraft[]) => Promise<void>,
  spy?: (frame: unknown) => void,
  listen?: { readonly kind: "unix"; readonly path: string },
) {
  const [child, parent] = channelPair();
  const send = parent.send.bind(parent);
  parent.send = (m: unknown, cb?: (e: Error | null) => void) => (spy?.(m), send(m, cb));
  const server = serveBroker(child, deps);
  const groups: EventDraft[][] = [];
  const append = async (d: readonly EventDraft[]) => (await before?.(d), void groups.push([...d]));
  const r = await connectBroker(
    parent,
    { listen: listen ?? { kind: "loopback" } },
    { append, keyed: async (t) => keyed(t), ...client },
  );
  if (!r.ok) {
    throw new Error(r.error.reason);
  }
  onTeardown(() => (r.value.close(), server.close()));
  const drafts = () => groups.flat();
  return {
    handle: r.value,
    server,
    groups,
    drafts,
    decided: () =>
      drafts()
        .filter((d) => d.kind === "egress.request.decided")
        .map((d) => (d as unknown as { payload: Record<string, unknown> }).payload),
  };
}

export interface Answer {
  readonly status: number;
  readonly headers: http.IncomingHttpHeaders;
  readonly body: string;
}
/** One route-mode request to the broker at `base` (`http://127.0.0.1:<port>/<token>/<route>`). */
export function route(
  base: string,
  path: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      `${base}${path}`,
      { method: init.method ?? "GET", headers: init.headers ?? {} },
      (res) => {
        let body = "";
        res
          .on("data", (d) => (body += d))
          .on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body }))
          .on("error", reject);
      },
    );
    req.on("error", reject).end(init.body);
  });
}
/** A tunnel through the broker: CONNECT, then TLS to `serverName` trusting `ca`, then one GET; its CONNECT status and, after a 200, the TLS answer or error. */
export function tunnel(
  port: number,
  token: string | null,
  target: string,
  opts: { readonly ca?: string; readonly serverName?: string } = {},
): Promise<{
  readonly status: number;
  readonly refusal?: string;
  readonly approval?: string;
  readonly answer?: string;
  readonly error?: string;
}> {
  return new Promise((resolve) => {
    const socket = net.connect(port, "127.0.0.1");
    socket.on("error", () => undefined);
    socket.write(
      `CONNECT ${target} HTTP/1.1\r\nhost: ${target}\r\n${token ? `proxy-authorization: Bearer ${token}\r\n` : ""}\r\n`,
    );
    let head = "";
    const onData = (d: Buffer) => {
      head += d.toString("latin1");
      if (!head.includes("\r\n\r\n")) {
        return;
      }
      socket.off("data", onData);
      const status = Number(/^HTTP\/1\.1 (\d{3})/u.exec(head)?.[1] ?? 0);
      const header = (n: string) => new RegExp(`\r\n${n}: ([^\r]*)`, "u").exec(head)?.[1];
      const refusal = header("heniochos-refusal");
      const approval = header("heniochos-approval");
      if (status !== 200 || !opts.ca) {
        return (
          resolve({ status, ...(refusal ? { refusal } : {}), ...(approval ? { approval } : {}) }),
          socket.destroy()
        );
      }
      const t = tls.connect({
        socket,
        ca: opts.ca,
        servername: opts.serverName ?? target.split(":")[0]!,
      });
      t.on("error", (e) => (resolve({ status, error: e.message }), socket.destroy()));
      t.on("secureConnect", () =>
        t.write(`GET /tunnelled HTTP/1.1\r\nhost: ${target}\r\nconnection: close\r\n\r\n`),
      );
      let answer = "";
      t.on("data", (c) => (answer += c)).on(
        "end",
        () => (resolve({ status, answer }), t.destroy()),
      );
      t.on("close", () => resolve({ status, answer }));
    };
    socket.on("data", onData).on("close", () => resolve({ status: 0, error: "closed" }));
  });
}

/** A stand-in custody: each read returns fresh bytes, every one of which `issued` keeps so a test can see it zero-filled. */
export function standInCustody(
  values: Readonly<Record<string, string>>,
): SecretSource & { readonly issued: Uint8Array[]; readonly reads: SecretRef[] } {
  const [issued, reads]: [Uint8Array[], SecretRef[]] = [[], []];
  return {
    issued,
    reads,
    async resolve(ref) {
      reads.push(ref);
      if (!Object.hasOwn(values, ref.name)) {
        return refusal(
          ref.name === "LOCKED" ? "custody_locked" : "secret_unavailable",
          "no such secret in the stand-in custody",
        );
      }
      const value = new Uint8Array(Buffer.from(values[ref.name]!, "latin1"));
      issued.push(value);
      return { value, custody: "keystore" };
    },
  };
}
export interface UpstreamAnswer {
  readonly status: number;
  readonly headers?: Readonly<Record<string, string>>;
  /** Body chunks, each written once the previous one is flushed. */
  readonly chunks?: readonly string[];
}
/** A loopback upstream (TLS with `tls`) that hands each request to `answer` and keeps what it saw; every dial reaches it. */
export async function credentialUpstream(
  answer: (seen: {
    readonly method: string;
    readonly path: string;
    readonly headers: http.IncomingHttpHeaders;
  }) => UpstreamAnswer,
  tls?: { readonly key: string; readonly cert: string },
) {
  const seen: {
    readonly method: string;
    readonly path: string;
    readonly headers: http.IncomingHttpHeaders;
  }[] = [];
  const sockets = new Set<net.Socket>();
  const handle = (req: http.IncomingMessage, res: http.ServerResponse) => {
    req.resume().on("end", () => {
      const r = { method: req.method ?? "", path: req.url ?? "", headers: req.headers };
      seen.push(r);
      const a = answer(r);
      res.writeHead(a.status, { ...a.headers });
      const chunks = [...(a.chunks ?? [])];
      const next = (): void =>
        void (chunks.length === 0
          ? res.end()
          : res.write(chunks.shift()!, () => setImmediate(next)));
      next();
    });
  };
  const server = tls
    ? https.createServer({ key: tls.key, cert: tls.cert }, handle)
    : http.createServer(handle);
  server.on(
    "connection",
    (c: net.Socket) => (sockets.add(c), c.on("close", () => sockets.delete(c))),
  );
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as net.AddressInfo).port;
  onTeardown(
    () =>
      new Promise<void>(
        (resolve) => (sockets.forEach((c) => c.destroy()), server.close(() => resolve())),
      ),
  );
  return {
    port,
    seen,
    connect: (_address: string, _port: number) => net.connect(port, "127.0.0.1"),
  };
}
