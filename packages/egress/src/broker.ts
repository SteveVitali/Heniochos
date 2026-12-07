/**
 * The egress broker module of the custody+broker sidecar (SD-100; ADR-210; REQ-SEC-105, -106, -413,
 * -418, -420, -423, -424; S4 §4.4–§4.10). `serveBroker` runs inside the one sidecar child process,
 * never on the orchestrator's event loop, and answers the `heniochos/egress-broker@1` frames on its IPC
 * channel. The channel is its lifeline: when it goes, the broker closes its listener and every
 * connection, so no placement has network, and nothing falls back to a direct connection.
 * - **Attribution.** One listener per run (a loopback port or a Unix socket). Each placement has its own
 *   route token (in a route's path, or a tunnel's `Proxy-Authorization`); a request without a known
 *   token is a 407. An extension authorized for an effect applies only to the placement it runs in.
 * - **Decide before dial.** A request is decided on the placement's checked policy by `decide`. A
 *   tunnel miss, or an `ask`, goes to the orchestrator's `EgressDecider` under a 2 s deadline (no
 *   verdict: `decider_unavailable`); an `ask` is answered at once with 403 `approval_required` and the
 *   approval id, and no connection is held. A permit passes the lease gate on a model route (unless the
 *   orchestrator loaded the placement unmetered, which it records). On a route whose credential binding
 *   is held it then consults the decider with the binding and the body's digest, before any credential
 *   is injected (T94n.4), and a lease taken before a refusal is settled unused. It then resolves, has
 *   every resolved address re-checked by `checkAddresses` with the host's own addresses, and only then
 *   is dialled; a route verifies its upstream's TLS, and a tunnel's ClientHello server
 *   name must equal its CONNECT host.
 * - **Records.** Every handled request is one observation, batched to the orchestrator (at most 32, or
 *   100 ms); none carries a header value, a body, a secret or a route token, and an unmatched target is
 *   handed over only for the orchestrator to digest under its keyed MAC.
 * - **Credentials (T60; SD-101, SD-102; REQ-SEC-400, -403–-407).** `bind` resolves each binding's secret
 *   from the injected `SecretSource` into a buffer the broker zero-fills at close; no frame returns it.
 *   On every route request the client's credential headers are stripped, and the value goes into the
 *   binding's slot only when the placement's own placeholder is presented there over a verified
 *   upstream (a decider's permit must pair with the route's binding). The response is scrubbed while it
 *   streams, and a binding's third reflecting response in the run revokes it.
 */
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import http from "node:http";
import type net from "node:net";
import { networkInterfaces } from "node:os";
import { type Duplex, Transform } from "node:stream";
import tls from "node:tls";
import { fileURLToPath } from "node:url";
import {
  type Refusal,
  type Result,
  credentialFingerprint,
  digest,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { EgressPolicy, EgressRouteRule } from "@heniochos/contracts/authority";
import {
  type CredentialBinding,
  type EgressEnforcementReport,
  SECRET_LIMITS,
  type SecretRef,
} from "@heniochos/contracts/compute";
import type { AccountVector } from "@heniochos/contracts/run";
import { canonicalHost } from "./hosts.js";
import { type BrokerNetwork, clientHelloServerName, systemNetwork } from "./network.js";
import {
  type EgressBasis,
  checkAddresses,
  checkPolicy,
  decide,
  serverNamePinned,
} from "./policy.js";
import { deepFreeze } from "./refusals.js";
import {
  type HeldBinding,
  PLACEHOLDER_PATTERN,
  type SecretSource,
  createScrubber,
  credentialPlan,
  scrubHeaders,
} from "./secrets.js";

export const BROKER_CHANNEL = "heniochos/egress-broker@1";
export const BROKER_VERSION = "0.3.0";
/** C0 bounds (ADR-210): a batch fits half the stores' 64-event group; S4 §4.5's 100 ms and 2 s; REQ-SEC-413's 2 s renewal and third refusal. */
export const BROKER_LIMITS = Object.freeze({
  batch: 32,
  batchMs: 100,
  decideMs: 2000,
  renewalMs: 2000,
  refusalLoop: 3,
  bodyBytes: 16 * 1024 * 1024,
  helloBytes: 16_389,
});
const mode = (
  on: Partial<Record<"methods" | "paths" | "query" | "injection" | "serverNamePinned", boolean>>,
  available = true,
) => ({
  available,
  methods: false,
  paths: false,
  query: false,
  injection: false,
  serverNamePinned: false,
  ...on,
});
/** What the C0 broker holds per mode (S4 §4.3): route rules and injection into a bound slot on routes (T60), the server-name pin and never an injection on tunnels, and no inspect (C1). */
export const BROKER_ENFORCEMENT: EgressEnforcementReport = deepFreeze({
  enforcer: `heniochos/egress-broker@${BROKER_VERSION}`,
  setter: "broker-hop",
  modes: {
    route: mode({ methods: true, paths: true, query: true, injection: true }),
    tunnel: mode({ serverNamePinned: true }),
    inspect: mode({}, false),
  },
});
const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const;
const MODEL_PRESETS = "heniochos/egress-preset/model-provider/";
const STATUS: Partial<Record<EgressBasis, number>> = {
  proxy_auth_required: 407,
  misdirected: 421,
  body_too_large: 413,
  decider_unavailable: 503,
  tls_verification_failed: 502,
  upstream_unreachable: 502,
};
const HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);
const TIMEOUT = Symbol("timeout");

/** An IPC endpoint with `serialization: 'advanced'`: the orchestrator's `ChildProcess`, or the child's own `process`. */
export interface BrokerChannel {
  send(message: unknown, callback?: (error: Error | null) => void): unknown;
  on(event: "message", listener: (message: unknown) => void): unknown;
  on(event: "disconnect", listener: () => void): unknown;
  off(event: "message", listener: (message: unknown) => void): unknown;
  off(event: "disconnect", listener: () => void): unknown;
}
/** The synchronous attempt half of `budget`'s `LeaseBroker` (T43, SD-075), taken structurally over the broker's own lease log. */
export interface BrokerLeases {
  reserve(
    lease: string,
    attempt: string,
    amount: AccountVector,
  ): Result<{ readonly available: AccountVector }, Refusal>;
  settle(lease: string, attempt: string, consumed: AccountVector): Result<unknown, Refusal>;
  hold(lease: string, attempt: string): Result<unknown, Refusal>;
}
export interface BrokerDeps {
  /** How names resolve and addresses are dialled (SD-190's seam); the host's own by default. */
  readonly network?: BrokerNetwork;
  /** Trust anchors (PEM) for verified upstream TLS; Node's bundled roots by default. */
  readonly trust?: readonly string[];
  /** The host's own addresses, refused as `own`; its interface addresses by default. */
  readonly own?: readonly string[];
  readonly leases?: BrokerLeases;
  /** A metered call's pre-call estimate from its body (the dialect's `estimate`, K4), or null when it has none. */
  readonly estimate?: (route: string, body: Uint8Array) => AccountVector | null;
  /** Settles after `ms`: the decider deadline and the renewal wait. */
  readonly wait?: (ms: number) => Promise<void>;
  readonly now?: () => number;
  /** Custody's read of a bound secret in this process (T94 binds the keystore); without it nothing resolves. */
  readonly secrets?: SecretSource;
}
export type BrokerEndpoint =
  | { readonly kind: "loopback"; readonly host: "127.0.0.1"; readonly port: number }
  | { readonly kind: "unix"; readonly path: string };
export type BrokerRequest =
  | {
      readonly op: "start";
      readonly listen:
        { readonly kind: "loopback" } | { readonly kind: "unix"; readonly path: string };
      readonly restarts?: number;
      readonly counter?: number;
    }
  | {
      readonly op: "load";
      readonly placement: string;
      readonly token: string;
      readonly origin?: number;
      readonly unmetered?: true;
      readonly policy: EgressPolicy;
    }
  | { readonly op: "extend"; readonly effect: number; readonly policy: EgressPolicy }
  | { readonly op: "turn"; readonly placement: string; readonly turn: string }
  | { readonly op: "lease"; readonly placement: string; readonly lease: string }
  | { readonly op: "bind"; readonly bindings: readonly CredentialBinding[] }
  | { readonly op: "fingerprint"; readonly key: Uint8Array; readonly secrets: readonly SecretRef[] }
  | {
      readonly op: "mint";
      readonly placement: string;
      readonly placeholders: Readonly<Record<string, string>>;
    }
  | { readonly op: "revoke"; readonly placement: string }
  | { readonly op: "flush" }
  | { readonly op: "stop" };
/** The normalized facts of a miss or an `ask`, all the decider sees: never a header value, a body or a path. */
export interface EgressRequestFacts {
  readonly placement: string;
  readonly origin?: number;
  readonly mode: "route" | "tunnel";
  readonly host: string;
  readonly port: number;
  readonly protocol: "https" | "http";
  readonly sni?: string;
  /** A permitted route's held binding and the `sha256:` digest of the request's body (T94n.4): the consult before it is injected. */
  readonly credential?: { readonly binding: string; readonly request: string };
}
export type EgressVerdict =
  | { readonly verdict: "permit"; readonly binding?: string }
  | { readonly verdict: "deny"; readonly basis: EgressBasis }
  | { readonly verdict: "ask"; readonly approval: string };
/** One handled request as the broker saw it; the orchestrator's drain digests `target` and records the rest as `egress.request.decided`. */
export interface BrokerObservation {
  readonly seq: number;
  readonly placement?: string;
  readonly origin?: number;
  readonly mode: "route" | "tunnel";
  readonly rule?: string;
  readonly verdict: "permit" | "ask" | "deny";
  readonly basis: EgressBasis;
  readonly method?: (typeof METHODS)[number] | "CONNECT";
  readonly status: number;
  readonly bytes: { readonly request: number; readonly response: number };
  readonly durationMs: number;
  readonly binding?: string;
  readonly scrubbed: number;
  readonly policyVersion?: number;
  readonly approval?: string;
  readonly target?: string;
  readonly lease?: { readonly id: string; readonly amount: AccountVector };
  readonly refusals?: number;
  readonly turnInterrupted?: true;
  /** A response that reflected the injected value: occurrences by location, the binding's reflection ordinal in the run, and whether it revoked the binding. */
  readonly reflection?: {
    readonly headers: number;
    readonly body: number;
    readonly ordinal: number;
    readonly revoked?: true;
  };
}
export interface BrokerServer {
  readonly closed: Promise<void>;
  close(): void;
}
interface Placement {
  readonly id: string;
  readonly token: string;
  readonly origin?: number;
  readonly unmetered?: true;
  policy: EgressPolicy;
  turn?: string;
  lease?: string;
  next?: string;
  renewing?: boolean;
  readonly refusals: Map<string, number>;
  /** Binding id to this placement's placeholder for its secret. */
  readonly placeholders: Map<string, string>;
}
type Outcome = Omit<
  BrokerObservation,
  | "seq"
  | "mode"
  | "durationMs"
  | "bytes"
  | "scrubbed"
  | "placement"
  | "origin"
  | "policyVersion"
  | "method"
  | "status"
> & { readonly scrubbed?: number };
const fits = (available: AccountVector, amount: AccountVector) =>
  Object.entries(amount).every(([k, n]) => BigInt(available[k] ?? "0") >= BigInt(n));
const noop = () => undefined;
const settled = (e: Duplex, event: string) =>
  new Promise<boolean>(
    (resolve) => (e.once(event, () => resolve(true)), e.once("error", () => resolve(false))),
  );
let implementation: string | undefined;
/** The digest of this module's own code, recorded in `egress.broker.lifecycle`. */
const implementationDigest = () =>
  (implementation ??= `sha256:${createHash("sha256")
    .update(readFileSync(fileURLToPath(import.meta.url)))
    .digest("hex")}`);

/** Serves the broker module on `channel`: `start` opens the run's listener, `load` and `extend` set placement policies, and the rest steer turns, leases and records. */
export function serveBroker(channel: BrokerChannel, deps: BrokerDeps = {}): BrokerServer {
  const network = deps.network ?? systemNetwork;
  const wait =
    deps.wait ??
    ((ms: number) => new Promise<void>((resolve) => void setTimeout(resolve, ms).unref()));
  const now = deps.now ?? Date.now;
  const own =
    deps.own ??
    Object.values(networkInterfaces()).flatMap((list) => (list ?? []).map((i) => i.address));
  const placements = new Map<string, Placement>();
  const byToken = new Map<string, Placement>();
  const extensions = new Map<number, EgressPolicy[]>();
  const sockets = new Set<Duplex>();
  const asks = new Map<string, (answer: unknown) => void>();
  const held = new Map<string, HeldBinding>();
  let server: http.Server | undefined;
  let [counter, restarts, stopped] = [0, 0, false];
  const batch: BrokerObservation[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let done!: () => void;
  const closed = new Promise<void>((resolve) => (done = resolve));
  const post = (m: Record<string, unknown>) => {
    try {
      channel.send({ channel: BROKER_CHANNEL, ...m }, noop);
    } catch {
      // the channel is gone; close() follows its disconnect
    }
  };
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    if (batch.length > 0) {
      post({ event: "records", records: batch.splice(0) });
    }
  };
  const observe = (o: Omit<BrokerObservation, "seq">) => {
    batch.push(Object.freeze({ seq: ++counter, ...o }));
    if (batch.length >= BROKER_LIMITS.batch) {
      flush();
    } else {
      timer ??= setTimeout(flush, BROKER_LIMITS.batchMs).unref();
    }
  };
  const lifecycle = (state: "started" | "ready" | "restarted") =>
    post({
      event: "lifecycle",
      body: { state, version: BROKER_VERSION, implementation: implementationDigest(), restarts },
    });
  /** Asks the orchestrator, bounded by `ms`; a missing answer is TIMEOUT. */
  const ask = (body: Record<string, unknown>, ms: number): Promise<unknown> => {
    const id = randomUUID();
    return Promise.race([
      new Promise((resolve) => (asks.set(id, resolve), post({ id, ask: body }))),
      wait(ms).then(() => TIMEOUT),
    ]).finally(() => asks.delete(id));
  };
  const track = <T extends Duplex>(s: T): T => (
    sockets.add(s),
    s.on("error", noop).on("close", () => sockets.delete(s))
  );
  const policyOf = (p: Placement): EgressPolicy => {
    const ext = p.origin === undefined ? [] : (extensions.get(p.origin) ?? []);
    if (ext.length === 0) {
      return p.policy;
    }
    const all = [p.policy, ...ext];
    return {
      ...p.policy,
      destinations: all.flatMap((e) => e.destinations),
      routes: all.flatMap((e) => e.routes),
      addresses: { literals: [...new Set(all.flatMap((e) => e.addresses.literals))] },
    };
  };
  /** Counts a refusal per placement, turn and reason; the third same-reason refusal in a turn asks the host to interrupt it. */
  const counted = (
    p: Placement,
    basis: EgressBasis,
  ): Pick<BrokerObservation, "refusals" | "turnInterrupted"> => {
    const key = `${p.turn ?? ""}\u0000${basis}`;
    const n = (p.refusals.get(key) ?? 0) + 1;
    p.refusals.set(key, n);
    if (n !== BROKER_LIMITS.refusalLoop) {
      return { refusals: n };
    }
    post({ event: "interrupt", placement: p.id, turn: p.turn ?? null, reason: basis, count: n });
    return { refusals: n, turnInterrupted: true };
  };
  const consult = async (facts: EgressRequestFacts): Promise<EgressVerdict> => {
    const a = (await ask({ op: "decide", facts }, BROKER_LIMITS.decideMs)) as
      EgressVerdict | typeof TIMEOUT | undefined;
    return a === TIMEOUT || !a || !["permit", "deny", "ask"].includes(a.verdict)
      ? { verdict: "deny", basis: "decider_unavailable" }
      : a;
  };
  /** Resolves, re-checks every address, dials, and for TLS verifies the upstream; a refusal is its basis. */
  const dial = async (
    policy: EgressPolicy,
    host: string,
    port: number,
    secure: boolean,
  ): Promise<Duplex | EgressBasis> => {
    const literal = canonicalHost(host)?.kind === "ip";
    const bare = host.replace(/^\[|\]$/gu, "");
    const addresses = literal ? [bare] : await network.resolve(host).catch(() => []);
    const checked = checkAddresses(policy, addresses, own);
    // `checkAddresses` refuses an empty list, so a permitted one has a first address.
    const first = addresses[0];
    if (checked.verdict !== "permit" || first === undefined) {
      return checked.basis;
    }
    const raw = track(network.connect(first, port) as Duplex);
    if (!(await settled(raw, "connect"))) {
      return "upstream_unreachable";
    }
    if (!secure) {
      return raw;
    }
    const t = track(
      tls.connect({
        socket: raw as net.Socket,
        host: bare,
        ...(literal ? {} : { servername: host }),
        ...(deps.trust ? { ca: [...deps.trust] } : {}),
        rejectUnauthorized: true,
        ALPNProtocols: ["http/1.1"],
      }),
    );
    return (await settled(t, "secureConnect")) ? t : (raw.destroy(), "tls_verification_failed");
  };
  /** The lease gate (REQ-SEC-413): reserve the estimate on the current lease, else wait at most 2 s for a renewal. */
  const gate = async (
    p: Placement,
    route: EgressRouteRule,
    body: Uint8Array,
  ): Promise<
    { readonly id: string; readonly attempt: string; readonly amount: AccountVector } | EgressBasis
  > => {
    const amount = deps.estimate?.(route.id, body);
    const leases = deps.leases;
    if (!leases || !amount) {
      return "budget_unavailable";
    }
    const attempt = randomUUID();
    const reserve = (lease: string | undefined) =>
      lease === undefined ? undefined : leases.reserve(lease, attempt, amount);
    let r = reserve(p.lease);
    if (!r?.ok && p.next !== undefined) {
      p.lease = p.next;
      delete p.next;
      r = reserve(p.lease);
    }
    if (!r?.ok) {
      const renewed = await ask({ op: "renew", placement: p.id }, BROKER_LIMITS.renewalMs);
      if (typeof renewed === "string") {
        r = reserve((p.lease = renewed));
      }
      // No answer in time and no lease ever: the guard is unavailable; a declined or short renewal: exhausted.
      if (!r?.ok) {
        return renewed === TIMEOUT && p.lease === undefined
          ? "budget_unavailable"
          : "budget_exhausted";
      }
    } else if (!fits(r.value.available, amount) && !p.renewing) {
      p.renewing = true;
      void ask({ op: "renew", placement: p.id }, BROKER_LIMITS.renewalMs).then(
        (l) => ((p.renewing = false), typeof l === "string" && (p.next = l)),
      );
    }
    // A reservation held, so the placement has a lease; without one the guard's answer is unavailable.
    const id = p.lease;
    if (id === undefined) {
      return "budget_unavailable";
    }
    return { id, attempt, amount };
  };
  const placementFields = (p: Placement | undefined) =>
    p
      ? {
          placement: p.id,
          ...(p.origin === undefined ? {} : { origin: p.origin }),
          policyVersion: p.policy.version,
        }
      : {};

  /** Route mode: `<method> /<token>/<route id><path>?<query>`. */
  const onRequest = async (req: http.IncomingMessage, res: http.ServerResponse) => {
    const started = now();
    const chunks: Buffer[] = [];
    let [inBytes, outBytes] = [0, 0];
    req.on(
      "data",
      (d: Buffer) => ((inBytes += d.length), inBytes <= BROKER_LIMITS.bodyBytes && chunks.push(d)),
    );
    const ended = new Promise<void>(
      (resolve) => (req.on("end", resolve), req.on("close", resolve)),
    );
    const m = /^\/([^/?#]+)\/([^/?#]+)(\/[^?#]*)?(?:\?([^#]*))?$/u.exec(req.url ?? "");
    const token = m?.[1];
    const p = token === undefined ? undefined : byToken.get(token);
    const method = (METHODS as readonly string[]).includes(req.method ?? "")
      ? (req.method as (typeof METHODS)[number])
      : undefined;
    const record = (status: number, o: Outcome) =>
      observe({
        ...placementFields(p),
        mode: "route",
        ...(method ? { method } : {}),
        status,
        bytes: { request: inBytes, response: outBytes },
        durationMs: now() - started,
        scrubbed: 0,
        ...o,
      });
    const [routeId, path, query] = [m?.[2] ?? "", m?.[3] ?? "/", m?.[4] ?? ""];
    const target = { target: `${routeId}${path}${query ? `?${query}` : ""}` };
    const policy = p && policyOf(p);
    const route = policy?.routes.find((r) => r.id === routeId);
    const metered = route?.from.preset?.startsWith(MODEL_PRESETS) === true && p?.unmetered !== true;
    const refuse = (basis: EgressBasis, o: Partial<Outcome> = {}) => {
      const status = basis === "approval_required" ? 403 : (STATUS[basis] ?? 403);
      const body = Buffer.from(
        JSON.stringify(
          metered
            ? { type: "error", error: { type: "permission_error", message: `heniochos: ${basis}` } }
            : { error: basis },
        ),
      );
      outBytes = body.length;
      res
        .writeHead(status, {
          "content-type": "application/json",
          "heniochos-refusal": basis,
          ...(o.approval ? { "heniochos-approval": o.approval } : {}),
          connection: "close",
        })
        .end(body);
      record(status, {
        verdict: o.verdict ?? "deny",
        basis,
        ...(o.rule ? {} : target),
        ...o,
        ...(p ? counted(p, basis) : {}),
      });
    };
    if (!p || !policy) {
      return refuse("proxy_auth_required");
    }
    const keys = query === "" ? [] : query.split("&").map((kv) => kv.split("=")[0] ?? "");
    const d = decide(policy, {
      mode: "route",
      route: routeId,
      method: req.method ?? "",
      path,
      query: keys,
    });
    const rule = d.rule ? { rule: d.rule } : {};
    const origin = route ? new URL(route.upstream.origin) : undefined;
    /** What the decider sees of the route's upstream: never the route id, a header value, the body or the path. */
    const facts = (o: URL): EgressRequestFacts => {
      const secure = o.protocol === "https:";
      return {
        placement: p.id,
        ...(p.origin === undefined ? {} : { origin: p.origin }),
        mode: "route",
        host: o.hostname,
        port: Number(o.port || (secure ? 443 : 80)),
        protocol: secure ? "https" : "http",
        ...(secure && canonicalHost(o.hostname)?.kind === "name" ? { sni: o.hostname } : {}),
      };
    };
    let paired = true;
    if (d.verdict === "ask" && origin) {
      const v = await consult(facts(origin));
      if (v.verdict === "ask") {
        return refuse("approval_required", { verdict: "ask", approval: v.approval, ...rule });
      }
      if (v.verdict === "deny") {
        return refuse(v.basis, rule);
      }
      // A decider's permit carries the credential binding it permits; the route's own binding injects only when they pair.
      paired = v.binding !== undefined && v.binding === route?.credential?.binding;
    } else if (d.verdict !== "permit") {
      return refuse(d.basis, rule);
    }
    if (!route || !origin) {
      return refuse("default_deny");
    }
    await ended;
    if (inBytes > BROKER_LIMITS.bodyBytes) {
      return refuse("body_too_large", rule);
    }
    const body = Buffer.concat(chunks);
    // The lease gate runs first, so a request it refuses consults nothing and no authorization is used.
    const lease = metered ? await gate(p, route, body) : undefined;
    if (typeof lease === "string") {
      return refuse(lease, rule);
    }
    /** A refusal after the gate: its lease, if one was taken, is settled unused. */
    const unused = (basis: EgressBasis, o: Partial<Outcome> = rule) => {
      if (lease) {
        deps.leases?.settle(lease.id, lease.attempt, {});
      }
      return refuse(basis, o);
    };
    const bound = route.credential?.binding;
    const live = bound === undefined ? undefined : held.get(bound);
    // A permitted route's held binding is injected only on the decider's permit for this request (D-T70-3; ADR-346).
    if (d.verdict === "permit" && bound !== undefined && live && !live.revoked) {
      const request = `sha256:${createHash("sha256").update(body).digest("hex")}`;
      const v = await consult({ ...facts(origin), credential: { binding: bound, request } });
      if (v.verdict === "ask") {
        return unused("approval_required", { verdict: "ask", approval: v.approval, ...rule });
      }
      if (v.verdict === "deny") {
        return unused(v.basis);
      }
      paired = v.binding === bound;
    }
    const plan = credentialPlan(
      { method: req.method ?? "", path, query, headers: req.headers, body },
      route,
      bound !== undefined && paired ? live : undefined,
      bound === undefined ? undefined : p.placeholders.get(bound),
    );
    if ("refused" in plan) {
      return unused(plan.refused);
    }
    const inj = plan.injected;
    const leased = lease ? { lease: { id: lease.id, amount: lease.amount } } : {};
    const port = Number(origin.port || (origin.protocol === "https:" ? 443 : 80));
    const socket = await dial(policy, origin.hostname, port, origin.protocol === "https:");
    if (typeof socket === "string") {
      return unused(socket);
    }
    const headers = Object.fromEntries(Object.entries(plan.headers).filter(([k]) => !HOP.has(k)));
    const up = http.request({
      createConnection: () => socket as net.Socket,
      method: req.method,
      path: `${path}${query ? `?${query}` : ""}`,
      headers: { ...headers, host: origin.host, "content-length": String(body.length) },
    });
    up.on("error", () => {
      if (res.headersSent) {
        return;
      }
      if (lease) {
        deps.leases?.hold(lease.id, lease.attempt);
      }
      refuse("upstream_unreachable", rule);
    });
    up.on("response", (r) => {
      // An encoded body cannot be scrubbed, so a credentialed response that ignored `accept-encoding: identity` is not delivered.
      if (inj && (r.headers["content-encoding"] ?? "identity") !== "identity") {
        return void (r.destroy(),
        lease && deps.leases?.hold(lease.id, lease.attempt),
        refuse("upstream_unreachable", rule));
      }
      const scrubbed = inj ? scrubHeaders(r.headers, inj.value) : { headers: r.headers, count: 0 };
      res.writeHead(
        r.statusCode ?? 502,
        Object.fromEntries(
          Object.entries(scrubbed.headers).filter(
            ([k]) => !HOP.has(k) || (k === "content-length" && !inj),
          ),
        ) as http.OutgoingHttpHeaders,
      );
      const s = inj ? createScrubber(inj.value) : undefined;
      const t = s
        ? new Transform({
            transform: (c: Buffer, _e, cb) => cb(null, s.push(c)),
            flush: (cb) => cb(null, s.end()),
          })
        : undefined;
      r.on("data", (c: Buffer) => (outBytes += c.length));
      (t ? r.pipe(t) : r).pipe(res);
      let once = false;
      // A scrubbed response is recorded once the scrubber has seen every byte, or when the response is cut.
      const settle = () => {
        if (once) {
          return;
        }
        once = true;
        if (lease) {
          void (r.complete
            ? deps.leases?.settle(lease.id, lease.attempt, lease.amount)
            : deps.leases?.hold(lease.id, lease.attempt));
        }
        const n = scrubbed.count + (s?.count ?? 0);
        if (inj && n > 0) {
          [inj.reflections, inj.revoked] = [
            inj.reflections + 1,
            inj.revoked || inj.reflections + 1 >= SECRET_LIMITS.reflections,
          ];
        }
        // `s` is the body scrubber, made exactly when `inj` is.
        const reflection =
          inj && s && n > 0
            ? {
                reflection: {
                  headers: scrubbed.count,
                  body: s.count,
                  ordinal: Math.min(inj.reflections, SECRET_LIMITS.reflections),
                  ...(inj.revoked ? { revoked: true as const } : {}),
                },
              }
            : {};
        record(r.statusCode ?? 502, {
          verdict: "permit",
          basis: "grant",
          ...rule,
          ...leased,
          ...(inj ? { binding: inj.binding.id, scrubbed: n } : {}),
          ...reflection,
        });
      };
      t?.on("finish", settle);
      r.on(
        "close",
        () => (r.complete ? undefined : res.destroy(), !t || !r.complete ? settle() : undefined),
      );
    });
    up.end(body);
  };

  /** Tunnel mode: `CONNECT host:port` with the placement's token as `Proxy-Authorization`. */
  const onConnect = async (req: http.IncomingMessage, client: Duplex, head: Buffer) => {
    const started = now();
    track(client);
    let [inBytes, outBytes] = [head.length, 0];
    const auth = /^(?:Bearer (\S+)|Basic (\S+))$/u.exec(
      String(req.headers["proxy-authorization"] ?? ""),
    );
    const token =
      auth?.[1] ??
      Buffer.from(auth?.[2] ?? "", "base64")
        .toString()
        .split(":")
        .slice(1)
        .join(":");
    const p = byToken.get(token);
    const t = /^(\[[0-9a-f:.]+\]|[^:[\]]+):([0-9]{1,5})$/u.exec(req.url ?? "");
    const [host, port] = [t?.[1] ?? req.url ?? "", Number(t?.[2] ?? 0)];
    const record = (status: number, o: Outcome) =>
      observe({
        ...placementFields(p),
        mode: "tunnel",
        method: "CONNECT",
        status,
        bytes: { request: inBytes, response: outBytes },
        durationMs: now() - started,
        scrubbed: 0,
        ...o,
      });
    const refuse = (basis: EgressBasis, o: Partial<Outcome> = {}) => {
      const status = STATUS[basis] ?? 403;
      client.end(
        `HTTP/1.1 ${status} ${http.STATUS_CODES[status]}\r\nheniochos-refusal: ${basis}\r\n${o.approval ? `heniochos-approval: ${o.approval}\r\n` : ""}connection: close\r\ncontent-length: 0\r\n\r\n`,
      );
      record(status, {
        verdict: o.verdict ?? "deny",
        basis,
        ...(o.rule ? {} : { target: `${host}:${port}` }),
        ...o,
        ...(p ? counted(p, basis) : {}),
      });
    };
    if (!p) {
      return refuse("proxy_auth_required");
    }
    const policy = policyOf(p);
    const d = decide(policy, { mode: "tunnel", host, port, serverName: host });
    const rule = d.rule ? { rule: d.rule } : {};
    if (d.verdict === "ask" || d.basis === "default_deny") {
      const v = await consult({
        placement: p.id,
        ...(p.origin === undefined ? {} : { origin: p.origin }),
        mode: "tunnel",
        host,
        port,
        protocol: "https",
        sni: host,
      });
      if (v.verdict === "ask") {
        return refuse("approval_required", { verdict: "ask", approval: v.approval, ...rule });
      }
      if (v.verdict === "deny") {
        return refuse(v.basis, rule);
      }
    } else if (d.verdict !== "permit") {
      return refuse(d.basis, rule);
    }
    const upstream = await dial(policy, host, port, false);
    if (typeof upstream === "string") {
      return refuse(upstream, rule);
    }
    client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
    const hello = await new Promise<Buffer>((resolve) => {
      let buf = head;
      const stop = () => (
        client.off("data", more),
        client.off("end", stop),
        client.pause(),
        resolve(buf)
      );
      const more = (c: Buffer) => (
        (buf = Buffer.concat([buf, c])),
        (inBytes += c.length),
        (clientHelloServerName(buf) !== undefined || buf.length > BROKER_LIMITS.helloBytes) &&
          stop()
      );
      if (clientHelloServerName(buf) !== undefined) {
        return resolve(buf);
      }
      client.on("data", more).on("end", stop);
    });
    const sni = clientHelloServerName(hello);
    if (!serverNamePinned({ host, serverName: sni ?? undefined })) {
      [client, upstream].forEach((s) => s.destroy());
      return record(421, {
        verdict: "deny",
        basis: "misdirected",
        ...rule,
        ...(d.rule ? {} : { target: `${host}:${port}` }),
        ...counted(p, "misdirected"),
      });
    }
    client.on("data", (c: Buffer) => (inBytes += c.length));
    upstream.on("data", (c: Buffer) => (outBytes += c.length));
    upstream.write(hello);
    client.pipe(upstream).on("close", () => client.destroy());
    upstream.pipe(client);
    let once = false;
    const end = () =>
      once
        ? undefined
        : ((once = true),
          [client, upstream].forEach((s) => s.destroy()),
          record(200, { verdict: "permit", basis: "grant", ...rule }));
    client.on("close", end);
    upstream.on("close", end);
  };

  const answer = async (r: BrokerRequest): Promise<unknown> => {
    if (stopped) {
      return refusal("egress_unavailable", "the broker is stopped");
    }
    switch (r.op) {
      case "start": {
        if (server) {
          return refusal("config_invalid", "a broker serves one run's listener");
        }
        [restarts, counter] = [r.restarts ?? 0, r.counter ?? 0];
        lifecycle(restarts > 0 ? "restarted" : "started");
        const s = http.createServer((q, a) => void onRequest(q, a).catch(() => a.destroy()));
        s.on(
          "connect",
          (q, c: Duplex, h: Buffer) => void onConnect(q, c, h).catch(() => c.destroy()),
        );
        s.on("connection", (c: net.Socket) => void track(c));
        server = s;
        const listening = await new Promise<boolean>(
          (resolve) => (
            s.once("listening", () => resolve(true)),
            s.once("error", () => resolve(false)),
            r.listen.kind === "unix" ? s.listen(r.listen.path) : s.listen(0, "127.0.0.1")
          ),
        );
        if (!listening) {
          return refusal("egress_unavailable", "the broker's listener could not be opened");
        }
        const a = s.address();
        // A listening server has an address; without one the listener is not open.
        if (a === null) {
          return refusal("egress_unavailable", "the broker's listener could not be opened");
        }
        lifecycle("ready");
        const endpoint: BrokerEndpoint =
          typeof a === "string"
            ? { kind: "unix", path: a }
            : { kind: "loopback", host: "127.0.0.1", port: a.port };
        return {
          kind: "started",
          endpoint,
          enforcement: BROKER_ENFORCEMENT,
          pid: process.pid,
          version: BROKER_VERSION,
          implementation: implementationDigest(),
        };
      }
      case "load": {
        const checked = checkPolicy(r.policy);
        if (!checked.ok) {
          return checked.error;
        }
        const cur = placements.get(r.placement);
        if (![r.placement, "base"].includes(checked.value.placement)) {
          return refusal(
            "policy_invalid",
            "a placement's policy names that placement or the base",
            ["policy", "placement"],
          );
        }
        if (cur && checked.value.version <= cur.policy.version) {
          return refusal("policy_invalid", "a placement's policy versions only rise", [
            "policy",
            "version",
          ]);
        }
        if (
          cur
            ? cur.token !== r.token
            : byToken.has(r.token) || !/^[A-Za-z0-9_-]{43,128}$/u.test(r.token)
        ) {
          return refusal(
            "config_invalid",
            "each placement keeps its own route token of at least 256 bits",
            ["token"],
          );
        }
        const p: Placement = cur ?? {
          id: r.placement,
          token: r.token,
          ...(r.origin === undefined ? {} : { origin: r.origin }),
          ...(r.unmetered ? { unmetered: true } : {}),
          policy: checked.value,
          refusals: new Map(),
          placeholders: new Map(),
        };
        p.policy = checked.value;
        placements.set(p.id, p);
        byToken.set(p.token, p);
        return {
          kind: "loaded",
          version: p.policy.version,
          digest: unwrap(digest(p.policy), "egress"),
        };
      }
      case "extend": {
        const checked = checkPolicy(r.policy);
        if (!checked.ok) {
          return checked.error;
        }
        extensions.set(r.effect, [...(extensions.get(r.effect) ?? []), checked.value]);
        return {
          kind: "loaded",
          version: checked.value.version,
          digest: unwrap(digest(checked.value), "egress"),
        };
      }
      case "turn":
      case "lease": {
        const p = placements.get(r.placement);
        if (!p) {
          return refusal("config_invalid", "no such placement", ["placement"]);
        }
        if (r.op === "lease") {
          p.next = r.lease;
        } else {
          p.turn = r.turn;
          p.refusals.clear();
        }
        return { kind: "ok" };
      }
      case "bind": {
        const resolved: {
          readonly id: string;
          readonly custody?: string;
          readonly outcome: string;
        }[] = [];
        for (const b of r.bindings) {
          const got =
            b.exposure === "header"
              ? await deps.secrets?.resolve(b.secret).catch(() => undefined)
              : undefined;
          if (got && "value" in got && got.value.byteLength > 0) {
            held.get(b.id)?.value.fill(0);
            held.set(b.id, { binding: b, value: got.value, reflections: 0, revoked: false });
            resolved.push({ id: b.id, custody: got.custody, outcome: "resolved" });
          } else {
            resolved.push({
              id: b.id,
              outcome:
                got && "code" in got && got.code === "custody_locked"
                  ? "custody_locked"
                  : "secret_unavailable",
            });
          }
        }
        return { kind: "bound", resolved };
      }
      case "fingerprint": {
        // The run's fingerprint key is the orchestrator's: this copy and each value read for it are zero-filled before the answer.
        const fingerprints: string[] = [];
        try {
          for (const ref of r.secrets) {
            const got = await deps.secrets?.resolve(ref).catch(() => undefined);
            if (!got || !("value" in got)) {
              return refusal(
                got && "code" in got && got.code === "custody_locked"
                  ? "custody_locked"
                  : "secret_unavailable",
                "a named secret could not be resolved",
                ["secrets"],
              );
            }
            const f = credentialFingerprint(
              r.key,
              Buffer.from(got.value.buffer, got.value.byteOffset, got.value.byteLength).toString(
                "utf8",
              ),
            );
            got.value.fill(0);
            if (!f.ok) {
              return f.error;
            }
            fingerprints.push(f.value);
          }
        } finally {
          r.key.fill(0);
        }
        return { kind: "fingerprinted", fingerprints };
      }
      case "mint": {
        const p = placements.get(r.placement);
        const entries = Object.entries(r.placeholders);
        if (
          !p ||
          entries.some(
            ([b, ph]) =>
              !held.has(b) || !new RegExp(`^${PLACEHOLDER_PATTERN.source}$`, "u").test(ph),
          )
        ) {
          return refusal(
            "config_invalid",
            "a placement's placeholders name its bound bindings, in the placeholder format",
            ["placeholders"],
          );
        }
        for (const [b, ph] of entries) {
          p.placeholders.set(b, ph);
        }
        return { kind: "ok" };
      }
      case "revoke": {
        const p = placements.get(r.placement);
        if (p) {
          placements.delete(p.id);
          byToken.delete(p.token);
        }
        return { kind: "ok" };
      }
      case "flush":
        flush();
        return { kind: "ok" };
      case "stop":
        return { kind: "stopped" };
    }
  };
  /** Stops: hands over the batch, records `stopped`, sends `last`, and settles `closed` once those frames are written. */
  const close = (last?: Record<string, unknown>) => {
    if (stopped) {
      return;
    }
    stopped = true;
    flush();
    channel.off("message", onMessage);
    channel.off("disconnect", close);
    for (const s of sockets) {
      s.destroy();
    }
    server?.close();
    for (const settle of asks.values()) {
      settle(TIMEOUT);
    }
    for (const h of held.values()) {
      h.value.fill(0);
    }
    held.clear();
    const frames = [
      {
        event: "lifecycle",
        body: {
          state: "stopped",
          version: BROKER_VERSION,
          implementation: implementationDigest(),
          restarts,
        },
      },
      ...(last ? [last] : []),
    ];
    let left = frames.length;
    const sent = () => --left === 0 && done();
    for (const f of frames) {
      try {
        channel.send({ channel: BROKER_CHANNEL, ...f }, sent);
      } catch {
        sent();
      }
    }
  };
  const onMessage = (m: unknown) => {
    const f = m as {
      channel?: unknown;
      id?: unknown;
      request?: BrokerRequest;
      answer?: unknown;
    } | null;
    if (f?.channel !== BROKER_CHANNEL || typeof f.id !== "string") {
      return;
    }
    if (Object.hasOwn(f, "answer")) {
      return void asks.get(f.id)?.(f.answer);
    }
    const request = f.request;
    if (request === undefined) {
      return;
    }
    void answer(request).then((result) =>
      request.op === "stop" ? close({ id: f.id, result }) : post({ id: f.id, result }),
    );
  };
  channel.on("message", onMessage);
  channel.on("disconnect", close);
  return { closed, close };
}
