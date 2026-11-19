/**
 * The C0 local identity (SD-110; REQ-PLAT-500, -502, -505, -508, REQ-HST-231, REQ-SEC-209; L6 §3.1–§3.3,
 * §4.1; ADR-136, ADR-138). C0 has one local deployment with one tenant and its owner, bootstrapped
 * through the trusted local host: in process, or over an explicitly trusted stdio composition. No
 * network "first caller becomes the owner" path exists, and pairing other devices is C1.
 *
 * - `bootstrapLocalIdentity` creates the deployment, the tenant, the owner principal and the local host's
 *   device from the host's opaque ids and installation binding, and admits the tenant's stores. It reads
 *   no account name, path or host name. Only the trusted host holds the `LocalIdentity` it returns.
 * - `openAuthSession` gives the owner's auth session, within a ceiling of the registered actions. Only a
 *   session this identity opened authenticates: a client-built copy, an ordinary run credential and the
 *   operator-scope holder do not.
 * - `scope` is the one way to a public resource lookup: an authenticated auth session and one admitted
 *   store of its tenant, both checked before the `ScopedPrincipalPort` exists. A reference to another
 *   scope, another principal's receipt and an absent resource all answer the same `not-visible`, and a
 *   reference to another scope is never looked up, so a foreign store's existence is never revealed.
 * - `authorize` checks a principal method against the closed `PRINCIPAL_METHODS` registry and gives the
 *   principal subject that `authority` decides the action for. An ordinary run credential is refused
 *   for every principal-control namespace and for the receipt path, so an adapter acting with one gains
 *   no principal control, approval answer, grant, generic proxy or child-run start.
 *
 * Refusal codes are the code parts of the reserved `engine.rpc-error@1` values (`IDENTITY_REFUSALS`), so
 * the Engine relays each as `engine/<code>`.
 */
import {
  type CallOptions,
  type Digest,
  type Id,
  type Refusal,
  type Result,
  type RunRef,
  type StoreScope,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  type IdentityRecord,
  PRINCIPAL_ACTIONS,
  PRINCIPAL_METHODS,
  type PrincipalAuthSession,
  type PrincipalRef,
  type ScopedLookup,
  type ScopedPrincipalPort,
  type TenantRef,
} from "@heniochos/contracts/authority";
import type { OperationRef } from "@heniochos/contracts/run";
import type { BoundFloor } from "./floor.js";
import {
  type OperatorLayer,
  type OperatorScopeHolder,
  type OperatorSettings,
  bindOperatorLayer,
} from "./operator.js";

/** The principal boundary's refusal codes: the code parts of `engine.rpc-error@1`'s `engine/not_authenticated`, `/forbidden`, `/method_not_found`, `/not_found`, `/invalid_params` and `/feature_unavailable`. A host's malformed configuration is `config_invalid`. */
export const IDENTITY_REFUSALS = [
  "not_authenticated",
  "forbidden",
  "method_not_found",
  "not_found",
  "invalid_params",
  "feature_unavailable",
] as const;
export type PrincipalAction = (typeof PRINCIPAL_ACTIONS)[number];

/** The trusted local host C0 bootstraps through. It supplies opaque ids, its installation binding and the machine operator's designation; it reads them from host configuration, never from a workspace. */
export interface TrustedLocalHost {
  readonly channel: "in-process" | "trusted-stdio";
  /** An integrity-protected binding to the OS account and installation, as a digest the host computes: never the account name, a path or the host name. */
  readonly installation: Digest;
  /** The machine operator's opaque designation, outside every principal's ids. */
  readonly operator: string;
  /** A fresh, content-free identifier per call. */
  readonly ids: () => string;
}
/** A store's resource reader, given only an admitted store and only references the port has checked; `undefined` means absent. */
export interface ResourceReader {
  run(ref: RunRef, options?: CallOptions): Promise<unknown>;
  receipt(operation: OperationRef, options?: CallOptions): Promise<unknown>;
}
export interface LocalIdentityOptions {
  /** The tenant's stores, by id and epoch; each becomes a `StoreScope` of the local deployment and tenant. */
  readonly stores: readonly { readonly store: string; readonly storeEpoch: number }[];
  readonly reader: (store: StoreScope) => ResourceReader;
}
/** What a run, its participant or an adapter acting for it presents: its run identity. It is never a principal credential. */
export interface RunCredential {
  readonly kind: "run";
  readonly run: RunRef;
}
/** A principal method call: its client or wire name (`runs.start`, `runs/start`) and the principal action it declares. */
export interface PrincipalCall {
  readonly method: string;
  readonly action: string;
}
/** The principal subject `authority` decides a principal method's action for. It is no decision. */
export interface PrincipalSubject {
  readonly subject: PrincipalRef;
  readonly session: Id<"auth-session">;
  readonly generation: number;
  readonly method: string;
  readonly action: PrincipalAction;
}
export interface LocalIdentity {
  readonly tenant: TenantRef;
  readonly owner: PrincipalRef;
  readonly operator: OperatorScopeHolder;
  readonly stores: readonly StoreScope[];
  /** The identity records: the deployment, the tenant, the owner, the local device and each auth session opened. */
  records(): readonly IdentityRecord[];
  /** The owner's auth session, within `ceiling` (default: every action `PRINCIPAL_METHODS` registers). */
  openAuthSession(ceiling?: readonly string[]): Result<PrincipalAuthSession, Refusal>;
  scope(credential: unknown, store: unknown): Result<ScopedPrincipalPort, Refusal>;
  authorize(credential: unknown, call: PrincipalCall): Result<PrincipalSubject, Refusal>;
  /** Pairing a device beyond the local host: C1, so refused `feature_unavailable`. */
  pair(request: unknown): Result<never, Refusal>;
  /** Binds the operator layer at admission over the admission's bound floor (OQ-07 #3). */
  bindOperatorLayer(floor: BoundFloor, settings?: OperatorSettings): Result<OperatorLayer, Refusal>;
}

const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const METHOD = /^([a-z][a-z0-9-]*)[./][A-Za-z][A-Za-z0-9-]*$/u;
const REGISTERED: readonly PrincipalAction[] = PRINCIPAL_ACTIONS.filter((a) =>
  Object.values(PRINCIPAL_METHODS).some((as: readonly string[]) => as.includes(a)),
);
const NOT_VISIBLE: ScopedLookup<never> = Object.freeze({ kind: "not-visible" });
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const sameScope = (a: unknown, b: StoreScope): boolean =>
  isObject(a) &&
  a.deployment === b.deployment &&
  a.tenant === b.tenant &&
  a.store === b.store &&
  a.storeEpoch === b.storeEpoch;
const config = (reason: string, path: readonly (string | number)[]) =>
  err(refusal("config_invalid", reason, path));

/** Bootstraps the C0 local identity through the trusted local host. */
export function bootstrapLocalIdentity(
  host: TrustedLocalHost,
  options: LocalIdentityOptions,
): Result<LocalIdentity, Refusal> {
  if (!isObject(host) || (host.channel !== "in-process" && host.channel !== "trusted-stdio")) {
    return err(
      refusal(
        "not_authenticated",
        "C0 bootstraps only through the trusted local host, in process or over a trusted stdio composition; no network caller becomes the owner",
        ["host", "channel"],
      ),
    );
  }
  if (
    typeof host.ids !== "function" ||
    !DIGEST.test(host.installation) ||
    !ID.test(host.operator)
  ) {
    return config(
      "the host supplies an id source, its installation binding and the operator's designation",
      ["host"],
    );
  }
  if (
    !isObject(options) ||
    !Array.isArray(options.stores) ||
    options.stores.length === 0 ||
    typeof options.reader !== "function"
  ) {
    return config("the identity takes the tenant's stores and a store reader", ["options"]);
  }
  const minted = new Set<string>([host.operator]);
  const fresh = (): string | null => {
    const v = host.ids();
    if (typeof v !== "string" || !ID.test(v) || minted.has(v)) {
      return null;
    }
    minted.add(v);
    return v;
  };
  const [d, t, p, dev] = [fresh(), fresh(), fresh(), fresh()];
  if (!d || !t || !p || !dev) {
    return config(
      "the id source gives a fresh, content-free identifier for each identity, none the operator's",
      ["host", "ids"],
    );
  }
  const tenant: TenantRef = Object.freeze({ deployment: d, tenant: t } as TenantRef);
  const owner: PrincipalRef = Object.freeze({ ...tenant, principal: p } as PrincipalRef);
  const stores: StoreScope[] = [];
  for (const [i, s] of (options.stores as readonly unknown[]).entries()) {
    const store = isObject(s) ? s.store : undefined;
    const epoch = isObject(s) ? s.storeEpoch : undefined;
    if (
      typeof store !== "string" ||
      !ID.test(store) ||
      typeof epoch !== "number" ||
      !Number.isSafeInteger(epoch) ||
      epoch < 0 ||
      stores.some((x) => x.store === store)
    ) {
      return config("each store is a distinct id with a non-negative epoch", [
        "options",
        "stores",
        i,
      ]);
    }
    stores.push(Object.freeze({ ...tenant, store, storeEpoch: epoch } as StoreScope));
  }
  const records: IdentityRecord[] = [
    { kind: "deployment", id: d, status: "active" },
    { kind: "tenant", id: t, deployment: d, status: "active" },
    { kind: "principal", id: p, tenant, generation: 1, status: "active" },
    { kind: "device", id: dev, principal: owner, binding: host.installation, status: "active" },
  ].map((r) => Object.freeze(r) as IdentityRecord);
  const operator: OperatorScopeHolder = Object.freeze({
    kind: "machine-operator",
    id: host.operator,
  });
  const opened = new WeakSet<object>();

  const authenticated = (c: unknown): Result<PrincipalAuthSession, Refusal> => {
    if (isObject(c) && c.kind === "run") {
      return err(
        refusal(
          "forbidden",
          "an ordinary run credential is refused for every principal-control namespace and the receipt path",
          ["credential"],
        ),
      );
    }
    return isObject(c) && opened.has(c)
      ? ok(c as unknown as PrincipalAuthSession)
      : err(
          refusal(
            "not_authenticated",
            "only an auth session this identity opened authenticates; a client-built copy does not",
            ["credential"],
          ),
        );
  };
  const port = (session: PrincipalAuthSession, store: StoreScope): ScopedPrincipalPort => {
    const reader = options.reader(store);
    const look = async <T>(
      visible: boolean,
      read: () => Promise<unknown>,
    ): Promise<ScopedLookup<T>> => {
      if (!visible) {
        return NOT_VISIBLE;
      }
      const v = await read();
      return v === undefined ? NOT_VISIBLE : Object.freeze({ kind: "visible", value: v as T });
    };
    return Object.freeze({
      session,
      store,
      run: <T>(ref: RunRef, o?: CallOptions) =>
        look<T>(isObject(ref) && sameScope(ref.scope, store), () => reader.run(ref, o)),
      receipt: <T>(op: OperationRef, o?: CallOptions) =>
        look<T>(
          isObject(op) && sameScope(op.scope, store) && op.principal === session.subject.principal,
          () => reader.receipt(op, o),
        ),
    });
  };

  const identity: LocalIdentity = {
    tenant,
    owner,
    operator,
    stores: Object.freeze(stores),
    records: () => Object.freeze([...records]),
    openAuthSession: (ceiling) => {
      const want =
        ceiling === undefined
          ? REGISTERED
          : Array.isArray(ceiling) &&
              ceiling.every((a) => (REGISTERED as readonly unknown[]).includes(a))
            ? REGISTERED.filter((a) => ceiling.includes(a))
            : null;
      if (!want) {
        return err(
          refusal(
            "invalid_params",
            "an auth session's ceiling lies within the registered principal actions",
            ["ceiling"],
          ),
        );
      }
      const id = fresh();
      if (!id) {
        return config("the id source gives a fresh identifier for the auth session", [
          "host",
          "ids",
        ]);
      }
      const session = Object.freeze({
        subject: owner,
        session: id,
        device: dev,
        kind: "human",
        generation: 1,
        ceiling: Object.freeze([...want]),
      } as PrincipalAuthSession);
      records.push(
        Object.freeze({
          kind: "session",
          id,
          principal: owner,
          device: dev,
          generation: 1,
          status: "active",
        } as IdentityRecord),
      );
      opened.add(session);
      return ok(session);
    },
    scope: (credential, store) => {
      const s = authenticated(credential);
      if (!s.ok) {
        return s;
      }
      if (typeof store !== "string") {
        return err(
          refusal(
            "invalid_params",
            "a public lookup first chooses one admitted store of the principal's tenant",
            ["store"],
          ),
        );
      }
      const chosen = stores.find((x) => x.store === store);
      return chosen
        ? ok(port(s.value, chosen))
        : err(refusal("not_found", "no such store is visible", ["store"]));
    },
    authorize: (credential, call) => {
      const s = authenticated(credential);
      if (!s.ok) {
        return s;
      }
      const m = isObject(call) && typeof call.method === "string" ? METHOD.exec(call.method) : null;
      const actions: readonly string[] | undefined =
        m && Object.hasOwn(PRINCIPAL_METHODS, m[1] as string)
          ? PRINCIPAL_METHODS[m[1] as keyof typeof PRINCIPAL_METHODS]
          : undefined;
      if (!m || !actions?.includes(call.action)) {
        return err(
          refusal(
            "method_not_found",
            "the closed principal-method registry has no such method and action",
            ["method"],
          ),
        );
      }
      if (!(s.value.ceiling as readonly string[]).includes(call.action)) {
        return err(
          refusal("forbidden", "the auth session's ceiling does not reach this action", ["action"]),
        );
      }
      return ok(
        Object.freeze({
          subject: s.value.subject,
          session: s.value.session,
          generation: s.value.generation,
          method: call.method,
          action: call.action as PrincipalAction,
        }),
      );
    },
    pair: () =>
      err(
        refusal("feature_unavailable", "pairing a device beyond the local host is C1", ["request"]),
      ),
    bindOperatorLayer: (floor, settings) => bindOperatorLayer(operator, floor, settings),
  };
  return ok(Object.freeze(identity));
}
