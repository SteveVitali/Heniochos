/**
 * The secret broker (SD-101, SD-102; ADR-212, ADR-213; REQ-SEC-400–407, -412, -428, -440, -447; S4 §3).
 * Long-lived secrets rest in custody and, while a run uses them, only in the broker module of the
 * custody+broker sidecar: the orchestrator and every placement hold placeholders and broker routes, and
 * no broker frame returns a value. This module holds what the broker and its client share:
 * - **Bindings.** `compileBindings` compiles each `secret.use{name, destination}` grant into one
 *   `CredentialBinding` on the placement's routes to that destination. It refuses a secret with no
 *   destination binding, a grant naming two destinations, an unknown class, the C1 classes and
 *   exposure, and a destination the placement reaches only by tunnel (`unenforceable_bound`).
 * - **Placeholders.** `heniochos-ph-` and 26 base32 characters (130 random bits) per (run, placement,
 *   secret). None matches a credential pattern, and C0 mints no shaped placeholder.
 * - **Injection.** `credentialPlan` strips every client credential header and injects the value only into
 *   the binding's slot, when that placement's placeholder is presented there and the upstream is verified
 *   TLS or a declared loopback endpoint; otherwise `placeholder_misplaced` or `credential_slot_mismatch`.
 * - **Scrub.** `createScrubber` replaces every occurrence of an injected value while streaming, holding
 *   back `length − 1` bytes across chunk boundaries, and counts them.
 * - **The rest.** `fingerprintCheck` is the keyed-fingerprint half of T27's compile-time refusal, over
 *   T3's matching. `brokeredHandle` and `admitCredentialHandle` are REQ-SEC-440's handles.
 *   `exportCredential` is the C0 answer to an export request (REQ-SEC-412, -428), and `credentialCensus`
 *   traces every injected credential to a `secret.use` grant (REQ-SEC-447).
 */
import { randomBytes } from "node:crypto";
import {
  FINGERPRINT_DOMAIN,
  type Refusal,
  type RegisteredFingerprints,
  type Result,
  digest,
  err,
  matchFingerprint,
  ok,
  unwrap,
} from "@heniochos/contracts";
import type { EgressPolicy, EgressRouteRule } from "@heniochos/contracts/authority";
import {
  type CredentialBinding,
  type EgressRequestDecidedBody,
  type PlacementCredentials,
  SECRET_CLASSES,
  type SECRET_CUSTODY_KINDS,
  SECRET_LIMITS,
  SECRET_NAME_PATTERN,
  type SecretRef,
  type SecretsBindingsBoundBody,
  type SecretsBindingsBoundBodyV2,
} from "@heniochos/contracts/compute";
import type { ReachableModes } from "./enforce.js";
import { addressClass, hostWithin } from "./hosts.js";
import { checkPolicy, originOf } from "./policy.js";
import { deepFreeze, refuse } from "./refusals.js";

export const PLACEHOLDER_PREFIX = "heniochos-ph-";
/** Any placeholder of any placement or run: the marker and 26 lowercase base32 characters. */
export const PLACEHOLDER_PATTERN = /heniochos-ph-[a-z2-7]{26}/u;
export const SCRUBBED = "[heniochos:scrubbed]";
/** Every credential-bearing header a client may send (S4 §3.4 rule 1); the route's own slot is stripped too. */
export const CREDENTIAL_HEADERS = Object.freeze([
  "authorization",
  "proxy-authorization",
  "x-api-key",
  "api-key",
  "cookie",
] as const);
const BASE32 = "abcdefghijklmnopqrstuvwxyz234567";
const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const;

/** A placeholder: the prefix and the first 130 bits of 17 random bytes in lowercase base32 (REQ-SEC-404). */
export function mintPlaceholder(random: (n: number) => Uint8Array = randomBytes): string {
  let [acc, bits, out] = [0, 0, ""];
  for (const x of random(17)) {
    [acc, bits] = [((acc << 8) | x) & 0xfff, bits + 8];
    for (; bits >= 5 && out.length < 26; bits -= 5) {
      out += BASE32[(acc >>> (bits - 5)) & 31];
    }
  }
  return `${PLACEHOLDER_PREFIX}${out}`;
}

/** Where the broker reads a bound secret inside the sidecar: custody's own read, injected (T94). The broker owns and zero-fills the bytes. */
export interface SecretSource {
  resolve(
    secret: SecretRef,
  ): Promise<
    | { readonly value: Uint8Array; readonly custody: (typeof SECRET_CUSTODY_KINDS)[number] }
    | Refusal
  >;
}
/** One `secret.use` grant as authority compiled it, with its secret's registered class. */
export interface SecretUseGrant {
  readonly id: string;
  readonly secret: SecretRef;
  readonly destination: readonly string[];
  readonly exposure: "header" | "process-env";
}
const segments = (p: string) =>
  ((s) => s.slice(0, ((i) => (i < 0 ? s.length : i))(s.findIndex((x) => /[{%]/u.test(x)))))(
    p.split("/").slice(1),
  );
/** The longest segment-boundary prefix of every path the routes' HTTP rules admit, `/` at least. */
function pathPrefix(routes: readonly EgressRouteRule[]): string {
  const all = routes
    .flatMap((r) =>
      r.http.flatMap((h) => [
        ...(h.paths.exact ?? []),
        ...(h.paths.prefix ?? []),
        ...(h.paths.templates ?? []),
      ]),
    )
    .map(segments);
  const first = all[0] ?? [];
  let n = 0;
  while (n < first.length && all.every((a) => a[n] === first[n])) {
    n++;
  }
  return `/${first.slice(0, n).join("/")}`.replace(/\/+$/u, "") || "/";
}
/** Whether a request falls inside a binding's methods and path prefix. */
export const withinBinding = (b: CredentialBinding, method: string, path: string): boolean =>
  (b.destination.methods as readonly string[]).includes(method) &&
  (b.destination.pathPrefix === "/" ||
    path === b.destination.pathPrefix ||
    path.startsWith(`${b.destination.pathPrefix}/`));

/**
 * Compiles a placement's `secret.use` grants into its bindings (REQ-SEC-403, REQ-SEC-407): each grant
 * binds the routes to its one destination that declare a credential slot, and the policy comes back
 * with each such route naming its binding. A refusal names the grant.
 */
export function compileBindings(
  grants: readonly SecretUseGrant[],
  policy: EgressPolicy,
  reach: ReachableModes = {},
): Result<
  { readonly policy: EgressPolicy; readonly bindings: readonly CredentialBinding[] },
  Refusal
> {
  const checked = checkPolicy(policy);
  if (!checked.ok) {
    return checked;
  }
  if (grants.length > SECRET_LIMITS.bindings) {
    return err(
      refuse("bounds_exceeded", `a run binds at most ${SECRET_LIMITS.bindings} credentials at C0`, [
        "grants",
      ]),
    );
  }
  const routes = checked.value.routes.map((r) => ({ ...r }));
  type Route = (typeof routes)[number];
  const bindings: CredentialBinding[] = [];
  for (const [i, g] of grants.entries()) {
    const no = (code: Parameters<typeof refuse>[0], reason: string, ...path: string[]) =>
      err(refuse(code, reason, ["grants", i, ...path]));
    if (!(SECRET_CLASSES as readonly string[]).includes(g.secret?.class)) {
      return no(
        "secret_class_unknown",
        "a secret's class is one of the closed SECRET_CLASSES",
        "secret",
        "class",
      );
    }
    if (!new RegExp(SECRET_NAME_PATTERN, "u").test(g.secret.name)) {
      return no(
        "config_invalid",
        "a secret is named by its reference name, never by a value",
        "secret",
        "name",
      );
    }
    if (g.secret.class !== "provider-key" && g.secret.class !== "service-token") {
      return no(
        "feature_unavailable",
        "only provider keys and service tokens are bound at C0: OAuth token sets are C1, and run capabilities are minted, never bound",
        "secret",
        "class",
      );
    }
    if (g.exposure !== "header") {
      return no(
        "feature_unavailable",
        "the process-env weaker mode is C1; at C0 no secret value reaches a process (REQ-SEC-412)",
        "exposure",
      );
    }
    const destinations: readonly string[] = Array.isArray(g.destination) ? g.destination : [];
    const dest = destinations[0];
    if (dest === undefined) {
      return no(
        "secret_unbound",
        "a secret without a destination binding is refused",
        "destination",
      );
    }
    if (destinations.length > 1) {
      return no(
        "binding_spans_destinations",
        "one binding never spans two destinations, so a grant names one",
        "destination",
      );
    }
    const on = routes.filter(
      (r): r is Route & { credential: NonNullable<Route["credential"]> } =>
        Boolean(r.credential) &&
        ((o) => o !== null && `${o.host}:${o.port}` === dest)(originOf(r.upstream.origin)),
    );
    const [host, port] = [
      dest.slice(0, dest.lastIndexOf(":")),
      Number(dest.slice(dest.lastIndexOf(":") + 1)),
    ];
    const tunnelled = checked.value.destinations.some(
      (d) =>
        d.verdict !== "deny" &&
        hostWithin(d.match, { host, port }, checked.value.addresses.literals),
    );
    const [first] = on;
    const reached = reach[dest];
    if (first === undefined || (reached && !reached.includes("route"))) {
      return tunnelled || reached
        ? no(
            "unenforceable_bound",
            "the placement reaches this destination only by tunnel, where the broker cannot inject",
            "destination",
          )
        : no(
            "secret_unbound",
            "no route to this destination declares a credential slot",
            "destination",
          );
    }
    const id = `bnd-${unwrap(digest({ grant: g.id, destination: dest }), "egress").slice(7, 39)}`;
    const slot = first.credential.slot;
    if (
      on.some(
        (r) =>
          r.credential.slot !== slot ||
          (r.credential.binding !== undefined && r.credential.binding !== id),
      )
    ) {
      return no("config_invalid", "a route carries one binding in one slot", "destination");
    }
    for (const r of on) {
      r.credential = { slot, binding: id as never };
    }
    const methods = METHODS.filter((m) =>
      on.some((r) => r.http.some((h) => (h.methods as readonly string[]).includes(m))),
    );
    bindings.push({
      id,
      grant: g.id,
      secret: { name: g.secret.name, class: g.secret.class },
      destination: { origin: first.upstream.origin, port, pathPrefix: pathPrefix(on), methods },
      slot: { header: slot, scheme: slot === "authorization" ? "bearer" : "raw" },
      exposure: "header",
    } as unknown as CredentialBinding);
  }
  return ok(deepFreeze({ policy: { ...checked.value, routes }, bindings }));
}

/** A binding the broker holds for the run: its value in a buffer it zero-fills at close, and its reflections. */
export interface HeldBinding {
  readonly binding: CredentialBinding;
  readonly value: Uint8Array;
  reflections: number;
  revoked: boolean;
}
type Headers = Readonly<Record<string, string | readonly string[] | undefined>>;
export type CredentialPlan =
  | {
      readonly headers: Record<string, string | readonly string[]>;
      readonly injected?: HeldBinding;
    }
  | {
      readonly refused:
        "placeholder_misplaced" | "credential_slot_mismatch" | "plaintext_injection_refused";
    };
/**
 * S4 §3.4's injection rules for one route request: a placeholder anywhere but the slot of the route's
 * live binding is misplaced; another value in that slot is a mismatch; otherwise every client
 * credential header and the slot are stripped, and the value goes into the slot only when this
 * placement's placeholder was presented there, inside the binding, over a verified upstream.
 */
export function credentialPlan(
  request: {
    readonly method: string;
    readonly path: string;
    readonly query: string;
    readonly headers: Headers;
    readonly body: Uint8Array;
  },
  route: EgressRouteRule,
  held: HeldBinding | undefined,
  placeholder: string | undefined,
): CredentialPlan {
  const slot = route.credential?.slot;
  const live =
    held &&
    !held.revoked &&
    held.binding.destination.origin === route.upstream.origin &&
    held.binding.slot.header === slot
      ? held
      : undefined;
  const others = Object.entries(request.headers)
    .filter(([k]) => k !== slot)
    .flatMap(([, v]) => v ?? []);
  if (
    [request.path, request.query, Buffer.from(request.body).toString("latin1"), ...others].some(
      (s) => PLACEHOLDER_PATTERN.test(s),
    )
  ) {
    return { refused: "placeholder_misplaced" };
  }
  const presented = slot === undefined ? undefined : [request.headers[slot] ?? []].flat().join(",");
  const bare = presented?.replace(/^Bearer\s+/iu, "");
  let injected: HeldBinding | undefined;
  if (presented !== undefined && PLACEHOLDER_PATTERN.test(presented)) {
    if (
      !live ||
      bare !== placeholder ||
      !withinBinding(live.binding, request.method, request.path)
    ) {
      return { refused: "placeholder_misplaced" };
    }
    const o = originOf(route.upstream.origin);
    if (
      !o ||
      (route.upstream.tls === "verify"
        ? o.protocol !== "https"
        : addressClass(o.host.replace(/^\[|\]$/gu, "")) !== "loopback")
    ) {
      return { refused: "plaintext_injection_refused" };
    }
    injected = live;
  } else if (presented !== undefined && presented !== "" && live) {
    return { refused: "credential_slot_mismatch" };
  }
  const strip = new Set<string>([...CREDENTIAL_HEADERS, ...(slot ? [slot] : [])]);
  const headers: Record<string, string | readonly string[]> = Object.fromEntries(
    Object.entries(request.headers).filter(
      (e): e is [string, string | readonly string[]] => !strip.has(e[0]) && e[1] !== undefined,
    ),
  );
  if (!injected) {
    return { headers };
  }
  const value = Buffer.from(
    injected.value.buffer,
    injected.value.byteOffset,
    injected.value.byteLength,
  ).toString("latin1");
  return {
    headers: {
      ...headers,
      "accept-encoding": "identity",
      // `injected` is the live binding, whose slot is this route's (`live`).
      [injected.binding.slot.header]:
        injected.binding.slot.scheme === "bearer" ? `Bearer ${value}` : value,
    },
    injected,
  };
}

export interface Scrubber {
  push(chunk: Uint8Array): Buffer;
  end(): Buffer;
  readonly count: number;
}
/** REQ-SEC-406's streaming scrub of one injected value, holding back `length − 1` bytes so an occurrence across a chunk boundary is still replaced. */
export function createScrubber(value: Uint8Array): Scrubber {
  const needle = Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  const mark = Buffer.from(SCRUBBED);
  let [held, count] = [Buffer.alloc(0), 0];
  const run = (b: Buffer, last: boolean): Buffer => {
    const out: Buffer[] = [];
    let i = 0;
    for (let j = b.indexOf(needle, i); j >= 0 && needle.length > 0; j = b.indexOf(needle, i)) {
      out.push(b.subarray(i, j), mark);
      i = j + needle.length;
      count++;
    }
    const keep = last ? 0 : Math.max(0, Math.min(needle.length - 1, b.length - i));
    out.push(b.subarray(i, b.length - keep));
    held = Buffer.from(b.subarray(b.length - keep));
    return Buffer.concat(out);
  };
  return {
    push: (c) => run(Buffer.concat([held, c]), false),
    end: () => run(held, true),
    get count() {
      return count;
    },
  };
}
/** Replaces an injected value in response headers, counting each occurrence. */
export function scrubHeaders(
  headers: Headers,
  value: Uint8Array,
): { readonly headers: Record<string, string | readonly string[]>; readonly count: number } {
  const v = Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString("latin1");
  let count = 0;
  const one = (s: string) =>
    ((parts) => ((count += parts.length - 1), parts.join(SCRUBBED)))(s.split(v));
  return {
    headers: Object.fromEntries(
      Object.entries(headers).flatMap(([k, x]) =>
        x === undefined ? [] : [[k, typeof x === "string" ? one(x) : x.map(one)]],
      ),
    ),
    count,
  };
}

/** The keyed-fingerprint half of T27's compile-time refusal (SD-201), shaped as compose's `CredentialCheck`: a value matches when its fingerprint under the run's key is registered. */
export const fingerprintCheck = (
  registered: RegisteredFingerprints,
): { readonly id: string; matches(value: string): boolean } =>
  Object.freeze({
    id: FINGERPRINT_DOMAIN,
    matches: (value: string) => matchFingerprint(value, registered) !== null,
  });

/** K4's `brokered` `CredentialHandle`, which `model`'s `ModelCallOptions.credentials` takes. */
export type BrokeredHandle = {
  readonly kind: "brokered";
  readonly route: string;
  readonly baseUrl: string;
  readonly headers: Readonly<Record<string, string>>;
};
/** The brokered handle for a model client of `route`, from its placement's minted credentials (REQ-SEC-440). */
export function brokeredHandle(
  credentials: PlacementCredentials,
  route: string,
): Result<BrokeredHandle, Refusal> {
  const r = Object.hasOwn(credentials.routes, route) ? credentials.routes[route] : undefined;
  return r
    ? ok(
        deepFreeze({
          kind: "brokered" as const,
          route,
          baseUrl: r.baseUrl,
          headers: { ...r.placeholderHeaders },
        }),
      )
    : err(refuse("config_invalid", "the placement has no credentials for that route", ["route"]));
}
/** REQ-SEC-440: a composition's model client takes a brokered handle; a direct one only for a standalone adopter or when the operator layer names it. The answer is the mode the call records. */
export function admitCredentialHandle(
  handle: { readonly kind: "brokered" | "direct" },
  layer: { readonly adopter: "composition" | "standalone"; readonly operatorDirect?: boolean },
): Result<"brokered" | "direct", Refusal> {
  if (
    handle?.kind === "brokered" ||
    (handle?.kind === "direct" && (layer.adopter === "standalone" || layer.operatorDirect === true))
  ) {
    return ok(handle.kind);
  }
  return err(
    refuse(
      "credential_mode_refused",
      "a composition's model client uses a brokered handle; a direct one needs the operator layer to name it",
      ["credentials"],
    ),
  );
}

/** A request to give a recipient a secret by environment, file or argument (REQ-SEC-412, REQ-SEC-428). */
export interface SecretExport {
  readonly recipient: "command" | "mcp-server" | "child-harness" | "hosted-participant";
  readonly channel: "environment" | "file" | "argument";
  /** The secret asked for, by name; never resolved here. */
  readonly secret: string;
  /** A stdio server or CLI that honours a base-URL setting: the variables it reads its key and API base URL from, and its route. */
  readonly baseUrl?: {
    readonly keyVariable: string;
    readonly urlVariable: string;
    readonly route: string;
  };
}
/** The C0 answer to an export: a base-URL-honouring command or MCP server gets its route's placeholder and base URL; every other request is refused. */
export function exportCredential(
  request: SecretExport,
  credentials: PlacementCredentials,
): Result<{ readonly env: Readonly<Record<string, string>> }, Refusal> {
  const b = request.baseUrl;
  const route =
    b && Object.hasOwn(credentials.routes, b.route) ? credentials.routes[b.route] : undefined;
  const [placeholder, ...more] = Object.values(route?.placeholderHeaders ?? {});
  if (
    (request.recipient !== "command" && request.recipient !== "mcp-server") ||
    request.channel !== "environment" ||
    !b ||
    !route ||
    !placeholder ||
    more.length > 0 ||
    b.keyVariable === b.urlVariable
  ) {
    return err(
      refuse(
        "secret_export_refused",
        "at C0 no secret value is exported to a command, MCP server, child harness or hosted participant; a stdio server or CLI that honours a base-URL setting gets a placeholder and a broker route",
        ["export"],
      ),
    );
  }
  return ok(deepFreeze({ env: { [b.keyVariable]: placeholder, [b.urlVariable]: route.baseUrl } }));
}

/** REQ-SEC-447's census: every injected credential (a decided record with a binding) traces through `secrets.bindings.bound`, either revision, to a `secret.use` grant. Findings name records, never values. */
export function credentialCensus(input: {
  readonly grants: readonly { readonly id: string; readonly kind: string }[];
  readonly bound: readonly (SecretsBindingsBoundBody | SecretsBindingsBoundBodyV2)[];
  readonly decided: readonly EgressRequestDecidedBody[];
}): readonly string[] {
  const uses = new Set(input.grants.filter((g) => g.kind === "secret.use").map((g) => g.id));
  const bound = new Map<string, string>(
    input.bound.flatMap((b) => b.bindings.map((x) => [x.id, x.grant] as [string, string])),
  );
  return input.decided.flatMap((d) => {
    if (d.binding === undefined) {
      return [];
    }
    const grant = bound.get(d.binding);
    if (grant === undefined) {
      return [`seq ${d.seq}: binding ${d.binding} is in no secrets.bindings.bound record`];
    }
    return uses.has(grant)
      ? []
      : [
          `seq ${d.seq}: binding ${d.binding} traces to grant ${grant}, which is no secret.use grant`,
        ];
  });
}
