/**
 * The orchestrator's side of the broker (SD-100; ADR-210; REQ-SEC-106, -418, -420, -421, -423, -424;
 * S4 §4.5–§4.10). `connectBroker` drives a broker module over its IPC channel: it starts the run's
 * listener, mints each placement's route token, records `egress.policy.loaded` before it pushes a
 * policy version to the broker (so a retry after an approval succeeds only once the new version is
 * recorded and held), answers the broker's misses through the `EgressDecider` and its renewals
 * through the injected guard, and drains the broker's batched observations into
 * `egress.request.decided` drafts: an unmatched target becomes a keyed digest, and a break in the
 * broker's counter is recorded as `egress.journal.gap` first. The lifeline is the channel: when the
 * broker goes, the handle is unavailable, `routeBase` refuses `egress_unavailable`, and an unexpected
 * exit is recorded as `crashed`. `createEgressDecider` is the adapter of S4 §4.5 over `DecisionPoint`.
 * `startEgressBroker` forks the standalone broker child (`child/broker-child.mjs`, an executable entry
 * outside `src/`) under the spawn-environment contract. T60 adds the secret broker's client side
 * (SD-101, SD-102): `bind` records `secrets.bindings.bound` once the broker has resolved each binding,
 * `fingerprints` provisions the run's `FingerprintKey` and returns the registered fingerprints, `mint`
 * records a placement's credentials before it pushes their placeholders, and `revoke` voids them; a
 * scrubbed response's reflections are recorded as `secrets.reflection.scrubbed` with its decided record.
 */
import { fork } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import {
  type ContentRef,
  type Digest,
  type JsonValue,
  type Refusal,
  type RegisteredFingerprints,
  type Result,
  type RunRef,
  digest,
  err,
  ok,
  refusal,
  requireSeams,
  unwrap,
} from "@heniochos/contracts";
import type {
  Authorization,
  Decision,
  DecisionContext,
  DecisionPoint,
  EgressPolicy,
  ProposedEffect,
  RequestAuthorization,
} from "@heniochos/contracts/authority";
import {
  type CredentialBinding,
  type EgressEnforcementReport,
  type EgressJournalGapBody,
  type EgressRequestDecidedBody,
  type PlacementCredentials,
  type RunCustodyReport,
  SECRET_LIMITS,
  type SecretRef,
  type SecretsBindingsBoundBody,
  type SecretsBindingsBoundBodyV2,
} from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  BROKER_CHANNEL,
  type BrokerChannel,
  type BrokerEndpoint,
  type BrokerObservation,
  type BrokerRequest,
  type EgressRequestFacts,
  type EgressVerdict,
} from "./broker.js";
import { EGRESS_BASES, type EgressBasis, checkPolicy, networkMode } from "./policy.js";
import {
  bindingsBoundDraft,
  brokerLifecycleDraft,
  custodyBoundDraft,
  journalGapDraft,
  placementMintedDraft,
  placementRevokedDraft,
  policyLoadedDraft,
  reflectionScrubbedDraft,
  requestDecidedDraft,
} from "./records.js";
import { deepFreeze } from "./refusals.js";
import { mintPlaceholder } from "./secrets.js";

export interface EgressDecider {
  decide(facts: EgressRequestFacts): Promise<EgressVerdict>;
}
export interface EgressDeciderDeps {
  readonly point: DecisionPoint;
  readonly context: () => DecisionContext;
  /** Stores the normalized requirement facts as captured content: the effect's arguments and preview. */
  readonly content: (value: JsonValue) => Promise<ContentRef>;
  /** Commits S3's decision record for this effect; the verdict returns only after it does. */
  readonly record: (decision: Decision, effect: ProposedEffect) => Promise<void>;
  /** The broker's credential binding for a permitted destination (T60's secret broker), if any. */
  readonly binding?: (facts: EgressRequestFacts) => string | undefined;
}
const MEDIATION = Object.freeze({
  origin: "mediated",
  detectedBy: "host-observed",
  missing: [],
  placement: "workload",
  coverage: [],
  completeness: "complete",
}) as unknown as ProposedEffect["mediation"];

/**
 * The egress effect the decider decides (REQ-SEC-421; T94j.1): `ProposedEffect{origin:'egress',
 * requires:[net.connect{…}]}` from its origin, the stored arguments' reference and their parsed value,
 * whose scope names the origin's ordinal; the requirement's scope names the origin itself. It stores
 * nothing, so a recorded ask's effect is rebuilt from the record with the `argsDigest` the ask recorded.
 */
export function egressEffect(
  origin: ProposedEffect["effect"],
  args: ContentRef,
  value: JsonValue,
): ProposedEffect {
  const { scope } = value as { readonly scope: Readonly<Record<string, unknown>> };
  return {
    origin: "egress",
    effect: origin,
    args,
    argsDigest: args.digest,
    requirements: [{ kind: "net.connect", scope: { ...scope, origin } }],
    effectClass: "irreversible",
    preview: args,
    mediation: MEDIATION,
  } as unknown as ProposedEffect;
}

/** The `EgressDecider` (REQ-SEC-421): `egressEffect` from normalized fields only, recorded before the verdict; any fault denies. */
export function createEgressDecider(deps: EgressDeciderDeps): EgressDecider {
  return {
    async decide(facts) {
      if (facts.origin === undefined) {
        return { verdict: "deny", basis: "default_deny" };
      }
      try {
        const context = deps.context();
        const origin = { run: context.run, ordinal: facts.origin } as ProposedEffect["effect"];
        const value = {
          kind: "net.connect",
          scope: {
            host: facts.host,
            port: facts.port,
            protocol: facts.protocol,
            ...(facts.sni === undefined ? {} : { sni: facts.sni }),
            origin: { ordinal: facts.origin },
          },
        } as JsonValue;
        const effect = egressEffect(origin, await deps.content(value), value);
        const decision = await deps.point.decide(effect, context);
        await deps.record(decision, effect);
        if (decision.verdict === "ask") {
          return { verdict: "ask", approval: decision.approval };
        }
        if (decision.verdict === "deny") {
          return {
            verdict: "deny",
            basis: (EGRESS_BASES as readonly string[]).includes(decision.reason.code)
              ? (decision.reason.code as EgressBasis)
              : "default_deny",
          };
        }
        const binding = deps.binding?.(facts);
        return { verdict: "permit", ...(binding ? { binding } : {}) };
      } catch {
        return { verdict: "deny", basis: "decider_unavailable" };
      }
    },
  };
}

/**
 * The decider's deps with the secret-use check injected (T94l.1; REQ-SEC-712, REQ-SEC-447; ADR-326):
 * `egress` peers only `contracts`, so the check is the caller's.
 */
export interface SecretUseDeciderDeps extends EgressDeciderDeps {
  /** The `secret.use` scope of the credential binding a miss names, read once before the decision; undefined when it cannot be read, which denies the miss. */
  readonly secretUse: (
    binding: string,
    facts: EgressRequestFacts,
  ) =>
    | {
        readonly name: string;
        readonly destination: readonly string[];
        readonly exposure: "header";
      }
    | undefined;
  /** The secret-use route's check over the permit's authorization and the decided effect, before the binding returns; anything but its permit denies the miss. */
  readonly check: (use: {
    readonly authorization: Authorization;
    readonly effect: ProposedEffect;
    readonly context: DecisionContext;
    readonly binding: string;
    readonly facts: EgressRequestFacts;
  }) => Promise<{ readonly verdict: "permit" | "deny" }>;
  /**
   * A credential consult with no origin, the model placement's (T94n.4; ADR-346): the composition's
   * answer for the binding and the body's digest. Only a permit whose request authorization binds that
   * binding and digest permits (T94n.4c; ADR-351); without it the consult is denied.
   */
  readonly request?: (use: {
    readonly binding: string;
    readonly digest: string;
    readonly facts: EgressRequestFacts;
    readonly context: DecisionContext;
  }) => Promise<
    | { readonly verdict: "permit"; readonly authorization: RequestAuthorization }
    | { readonly verdict: "deny" }
  >;
}

/**
 * `egressEffect` with a credential binding's secret use (T94l.1; ADR-326): a value whose `secretUse`
 * names the binding's `secret.use` scope requires it beside `net.connect`, so an ask's effect rebuilt
 * from its stored arguments carries it too. For any other value it is `egressEffect`'s effect.
 */
export function secretUseEffect(
  origin: ProposedEffect["effect"],
  args: ContentRef,
  value: JsonValue,
): ProposedEffect {
  const effect = egressEffect(origin, args, value);
  const use = (value as { readonly secretUse?: Readonly<Record<string, unknown>> }).secretUse;
  return use === undefined
    ? effect
    : ({
        ...effect,
        requirements: [
          ...effect.requirements,
          {
            kind: "secret.use",
            scope: { name: use.name, destination: use.destination, exposure: use.exposure },
          },
        ],
      } as unknown as ProposedEffect);
}

const DENIED = Object.freeze({ verdict: "deny", basis: "default_deny" } as const);

/**
 * A permitted route's credential consult (T94n.4; ADR-346), whose binding must be the loaded route's
 * own. With an origin, an effect requiring only the binding's `secret.use` is decided and recorded
 * before the verdict (the route's destination is the loaded policy's), and its permit returns the
 * binding only after the secret-use check passes; an ask is answered as a miss's. With no origin, only
 * `request`'s permit does, and only when its authorization binds the consult's binding and digest
 * (T94n.4c; ADR-351). Anything else denies `default_deny`, and any fault `decider_unavailable`.
 */
async function credentialConsult(
  deps: SecretUseDeciderDeps,
  facts: EgressRequestFacts,
  credential: NonNullable<EgressRequestFacts["credential"]>,
): Promise<EgressVerdict> {
  try {
    const { binding, request: digest } = credential;
    if (deps.binding?.(facts) !== binding) {
      return DENIED;
    }
    const context = deps.context();
    if (facts.origin === undefined) {
      const r = await deps.request?.({ binding, digest, facts, context });
      return r?.verdict === "permit" &&
        r.authorization.binding === binding &&
        r.authorization.request.digest === digest
        ? { verdict: "permit", binding }
        : DENIED;
    }
    const use = deps.secretUse(binding, facts);
    if (use === undefined) {
      return DENIED;
    }
    const origin = { run: context.run, ordinal: facts.origin } as ProposedEffect["effect"];
    const scope = { name: use.name, destination: use.destination, exposure: use.exposure };
    const value = { kind: "secret.use", scope, origin: { ordinal: facts.origin } } as JsonValue;
    const effect = {
      ...egressEffect(origin, await deps.content(value), value),
      requirements: [{ kind: "secret.use", scope }],
    } as unknown as ProposedEffect;
    const decision = await deps.point.decide(effect, context);
    await deps.record(decision, effect);
    if (decision.verdict === "ask") {
      return { verdict: "ask", approval: decision.approval };
    }
    if (decision.verdict === "deny") {
      return DENIED;
    }
    const checked = await deps.check({
      authorization: decision.authorization,
      effect,
      context,
      binding,
      facts,
    });
    return checked.verdict === "permit" ? { verdict: "permit", binding } : DENIED;
  } catch {
    return { verdict: "deny", basis: "decider_unavailable" };
  }
}

/**
 * The `EgressDecider` with the secret-use check (T94l.1; ADR-326). The miss's binding and its scope are
 * read once, before the decision, and the decided effect requires the secret's use with the request. A
 * permit returns that binding only after the check passes; a failed check denies the miss
 * `default_deny`, so the broker refuses it before any credential plan. A miss naming no binding decides
 * as `createEgressDecider` does; any fault denies `decider_unavailable`. A consult whose facts carry
 * `credential` is a permitted route's, decided in the credential mode (T94n.4).
 */
export function createSecretUseDecider(deps: SecretUseDeciderDeps): EgressDecider {
  return {
    async decide(facts) {
      if (facts.credential !== undefined) {
        return credentialConsult(deps, facts, facts.credential);
      }
      if (facts.origin === undefined) {
        return { verdict: "deny", basis: "default_deny" };
      }
      try {
        const context = deps.context();
        const binding = deps.binding?.(facts);
        const use = binding === undefined ? undefined : deps.secretUse(binding, facts);
        if (binding !== undefined && use === undefined) {
          return { verdict: "deny", basis: "default_deny" };
        }
        const origin = { run: context.run, ordinal: facts.origin } as ProposedEffect["effect"];
        const value = {
          kind: "net.connect",
          scope: {
            host: facts.host,
            port: facts.port,
            protocol: facts.protocol,
            ...(facts.sni === undefined ? {} : { sni: facts.sni }),
            origin: { ordinal: facts.origin },
          },
          ...(use ? { secretUse: use } : {}),
        } as JsonValue;
        const effect = secretUseEffect(origin, await deps.content(value), value);
        const decision = await deps.point.decide(effect, context);
        await deps.record(decision, effect);
        if (decision.verdict === "ask") {
          return { verdict: "ask", approval: decision.approval };
        }
        if (decision.verdict === "deny") {
          return {
            verdict: "deny",
            basis: (EGRESS_BASES as readonly string[]).includes(decision.reason.code)
              ? (decision.reason.code as EgressBasis)
              : "default_deny",
          };
        }
        if (binding === undefined) {
          return { verdict: "permit" };
        }
        const checked = await deps.check({
          authorization: decision.authorization,
          effect,
          context,
          binding,
          facts,
        });
        return checked.verdict === "permit"
          ? { verdict: "permit", binding }
          : { verdict: "deny", basis: "default_deny" };
      } catch {
        return { verdict: "deny", basis: "decider_unavailable" };
      }
    },
  };
}

export interface BrokerClientDeps {
  /** Commits one group of drafts; the composition chooses the group (the batch rides with the next commit group). */
  readonly append: (drafts: readonly EventDraft[]) => Promise<void>;
  /** The conversation scope's keyed digest of an unmatched target (REQ-RUN-208). */
  readonly keyed: (text: string) => Promise<`hmac-sha256:${string}`>;
  readonly decider?: EgressDecider;
  /** The execution guard's lease renewal for a placement, or null. */
  readonly renew?: (placement: string) => Promise<string | null>;
  /** Interrupts the placement's turn after its third same-reason refusal (REQ-SEC-413). */
  readonly interrupt?: (event: {
    readonly placement: string;
    readonly turn: string | null;
    readonly reason: EgressBasis;
    readonly count: number;
  }) => void;
  /** The appended counter's last value, when a resumed run continues one. */
  readonly appended?: number;
  /** Stores a binding's path prefix as captured content for `secrets.bindings.bound`; `bind` needs it. */
  readonly content?: (value: JsonValue) => Promise<ContentRef>;
  /**
   * The run's custody report (keystore's `custody()`, S4:1007; D-T32-5): given it, `bind` records
   * `secrets.bindings.bound` revision 2 with the report and accepts an empty list; without it, `bind`
   * records revision 1 and refuses an empty list as before (ADR-304).
   */
  readonly custody?: () => Promise<Result<RunCustodyReport, Refusal>>;
}
const ROOT_PATH_MAX = 512;
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
/** Whether `r` holds every member of `heniochos/run-custody-report@1`, with at most two capped roots; a report missing one is refused before any record. */
function checkReport(r: unknown): Result<RunCustodyReport, Refusal> {
  const roots = isObj(r) && Array.isArray(r.roots) ? (r.roots as unknown[]) : undefined;
  const fine =
    isObj(r) &&
    (r.placement === "sidecar" || r.placement === "in-process") &&
    isObj(r.providers) &&
    ["kek", "scope-key", "secret", "master"].every(
      (k) => (r.providers as Record<string, unknown>)[k] === "kek-file",
    ) &&
    r.escrow === "no-escrow" &&
    Number.isSafeInteger(r.epoch) &&
    roots !== undefined &&
    roots.length <= 2 &&
    roots.every(
      (x) =>
        isObj(x) &&
        typeof x.root === "string" &&
        x.root.startsWith("/") &&
        x.root.length <= ROOT_PATH_MAX &&
        (x.purpose === "keystore" || x.purpose === "custody") &&
        isObj(x.backup),
    ) &&
    isObj(r.ledgerBackup) &&
    typeof r.ledgerBackup.kind === "string";
  return fine
    ? ok(r as RunCustodyReport)
    : err(
        refusal(
          "custody_report_invalid",
          `the custody report names its placement, providers, escrow, epoch, ledger backup and at most two roots of at most ${ROOT_PATH_MAX} characters`,
          ["custody"],
        ),
      );
}
export interface BrokerStart {
  readonly listen?:
    { readonly kind: "loopback" } | { readonly kind: "unix"; readonly path: string };
  readonly restarts?: number;
  readonly counter?: number;
}
export interface EgressBrokerHandle {
  readonly endpoint: BrokerEndpoint;
  readonly enforcement: EgressEnforcementReport;
  readonly pid: number;
  state(): "ready" | "unavailable";
  /**
   * Records the version, then pushes it; the first load of a placement mints its route token. Model
   * routes pass the lease gate unless the placement is loaded `unmetered` (a standalone adopter with no
   * budget part), which its `egress.policy.loaded` records.
   */
  load(
    placement: { readonly id: string; readonly origin?: number; readonly unmetered?: true },
    policy: EgressPolicy,
  ): Promise<
    Result<{ readonly token: string; readonly version: number; readonly digest: Digest }, Refusal>
  >;
  /** An extension authorized for `effect`: it applies only to the placement that effect runs in. */
  extend(
    effect: number,
    policy: EgressPolicy,
  ): Promise<Result<{ readonly version: number; readonly digest: Digest }, Refusal>>;
  turn(placement: string, turn: string): Promise<Result<void, Refusal>>;
  /** The base URL a client of `route` uses for `placement`; never an upstream's own origin. */
  routeBase(placement: string, route: string): Result<string, Refusal>;
  /** Has the broker resolve each binding's secret, then records `secrets.bindings.bound`; an unresolved secret refuses with its outcome. */
  bind(bindings: readonly CredentialBinding[]): Promise<Result<void, Refusal>>;
  /** The run's `FingerprintKey` and the keyed fingerprints of `secrets` (SD-101), for `fingerprintCheck` at compile; no value comes back. */
  fingerprints(secrets: readonly SecretRef[]): Promise<Result<RegisteredFingerprints, Refusal>>;
  /**
   * Mints a loaded placement's placeholders for its bound routes, records
   * `secrets.placement.minted`, then pushes them. When its loaded policy permits or asks, `env`
   * holds run capabilities only: `HENIOCHOS_ROUTE_<N>_BASE_URL` for each permitted or asked route
   * that is bound or declares no credential, `HENIOCHOS_ROUTE_<N>_KEY` for each bound route's
   * placeholder, and `HTTPS_PROXY` with the route token on a loopback listener (`<N>` the route id
   * upper-cased, each other character `_`). Two routes with one `<N>`, or a name over 128
   * characters, are refused `config_invalid`, nothing recorded.
   */
  mint(placement: {
    readonly id: string;
    readonly run: RunRef;
    readonly origin?: number;
    readonly expiresAt: string;
  }): Promise<Result<PlacementCredentials, Refusal>>;
  /** Voids a placement's placeholders and route token, then records `secrets.placement.revoked`. */
  revoke(
    placement: string,
    cause: "settled" | "run-closed" | "revoked",
    effect?: number,
  ): Promise<Result<void, Refusal>>;
  /** Makes the broker hand over its batch now and waits for it to be appended. */
  flush(): Promise<void>;
  close(): Promise<void>;
}
type Frame = {
  readonly channel: string;
  readonly id?: string;
  readonly result?: unknown;
  readonly ask?: {
    readonly op: string;
    readonly facts?: EgressRequestFacts;
    readonly placement?: string;
  };
  readonly event?: string;
  readonly records?: readonly BrokerObservation[];
  readonly body?: unknown;
  readonly placement?: string;
  readonly turn?: string | null;
  readonly reason?: EgressBasis;
  readonly count?: number;
};
const gone = () =>
  refusal("egress_unavailable", "the egress broker is unavailable; placements have no network");
const unrecorded = () =>
  refusal(
    "egress_unavailable",
    "the policy version was not recorded, so it is not pushed to the broker",
  );
/**
 * The environment `mint` gives a placement (ADR-388): run capabilities only, and none unless its
 * loaded policy permits or asks (`networkMode`, the predicate its profile's network is compiled
 * by). Each permitted or asked route that is bound or declares no credential gets
 * `HENIOCHOS_ROUTE_<N>_BASE_URL`, a bound one also its placeholder as `HENIOCHOS_ROUTE_<N>_KEY`,
 * and a loopback listener `HTTPS_PROXY` with the route token; `<N>` is the route id upper-cased,
 * each other character `_`. Two named routes with one `<N>`, or a name over 128 characters, are
 * refused `config_invalid` at the route's id.
 */
function routeEnvironment(
  loaded: EgressPolicy,
  placeholders: ReadonlyMap<string, string>,
  base: (route: string) => string,
  proxy: string | undefined,
): Result<Record<string, string>, Refusal> {
  const env: Record<string, string> = {};
  if (networkMode(loaded) === "none") {
    return ok(env);
  }
  for (const [i, r] of loaded.routes.entries()) {
    const ph = placeholders.get(r.id);
    if ((r.verdict !== "permit" && r.verdict !== "ask") || (r.credential && ph === undefined)) {
      continue;
    }
    const url = `HENIOCHOS_ROUTE_${r.id.toUpperCase().replace(/[^A-Z0-9]/gu, "_")}_BASE_URL`;
    if (Object.hasOwn(env, url) || url.length > 128) {
      const reason = Object.hasOwn(env, url)
        ? "two routes' environment names coincide"
        : "a route's environment name is longer than 128 characters";
      return err(refusal("config_invalid", reason, ["routes", i, "id"]));
    }
    env[url] = base(r.id);
    if (ph !== undefined) {
      env[`${url.slice(0, -"_BASE_URL".length)}_KEY`] = ph;
    }
  }
  return ok(proxy === undefined ? env : { ...env, HTTPS_PROXY: proxy });
}

/** The client's seams that no default may replace: a missing one throws `RefusedError` (`seam_missing`) at construction. */
const REQUIRED_SEAMS = ["append", "keyed"] as const;

/** Connects to the broker module at the other end of `channel` and starts the run's listener. */
export async function connectBroker(
  channel: BrokerChannel & { once?(event: "exit", listener: () => void): unknown },
  start: BrokerStart,
  deps: BrokerClientDeps,
): Promise<Result<EgressBrokerHandle, Refusal>> {
  // A missing seam is refused before anything is sent.
  requireSeams("egress", deps, [...REQUIRED_SEAMS]);
  const pending = new Map<string, (result: unknown) => void>();
  const tokens = new Map<string, string>();
  const policies = new Map<string, EgressPolicy>();
  const bound = new Map<string, CredentialBinding>();
  let fingerprintKey: Uint8Array | undefined;
  let [state, closing, appended] = [
    "ready" as "ready" | "unavailable",
    false,
    deps.appended ?? start.counter ?? 0,
  ];
  let chain = Promise.resolve();
  /** Builds and appends one group after every earlier one; whether it committed. A lost batch leaves `appended` behind, so the next one records the gap. */
  const commit = (
    drafts: readonly EventDraft[] | (() => Promise<readonly EventDraft[]>),
    seqs: readonly number[] = [],
  ): Promise<boolean> => {
    const run = chain
      .then(async () => deps.append(typeof drafts === "function" ? await drafts() : drafts))
      .then(
        () => ((appended = Math.max(appended, ...seqs)), true),
        () => false,
      );
    chain = run.then(() => undefined);
    return run;
  };
  const send = (request: BrokerRequest): Promise<unknown> => {
    if (state === "unavailable") {
      return Promise.resolve(gone());
    }
    const id = randomUUID();
    return new Promise((resolve) => {
      pending.set(id, resolve);
      try {
        channel.send({ channel: BROKER_CHANNEL, id, request }, (e) => e && resolve(gone()));
      } catch {
        resolve(gone());
      }
    });
  };
  const reply = (id: string, answer: unknown) => {
    try {
      channel.send({ channel: BROKER_CHANNEL, id, answer }, () => undefined);
    } catch {
      // the broker is gone; its ask fails closed on its own deadline
    }
  };
  /** One batch as one group, after the earlier ones: a gap in the counter first, then each record with an unmatched target digested. */
  const drain = (records: readonly BrokerObservation[]) => {
    const [head, tail] = [records[0], records.at(-1)];
    if (head === undefined || tail === undefined) {
      return;
    }
    const build = async () => {
      const [first, last] = [head.seq, tail.seq];
      const gap =
        first > appended + 1
          ? [
              journalGapDraft({
                fromSeq: appended + 1,
                toSeq: first - 1,
                brokerCounter: last,
              } as EgressJournalGapBody),
            ]
          : [];
      const decided = await Promise.all(
        records.map(async ({ target, reflection: x, ...o }) => [
          requestDecidedDraft({
            ...o,
            ...(target === undefined ? {} : { targetDigest: await deps.keyed(target) }),
          } as EgressRequestDecidedBody),
          ...(x
            ? (
                [
                  ["response-header", x.headers],
                  ["response-body", x.body],
                ] as const
              )
                .filter(([, n]) => n > 0)
                .map(([location, count]) =>
                  reflectionScrubbedDraft(
                    {
                      seq: o.seq,
                      placement: o.placement,
                      binding: o.binding,
                      location,
                      count,
                      reflection: x.ordinal,
                      ...(x.revoked ? { bindingRevoked: true } : {}),
                    } as never,
                    o.origin,
                  ),
                )
            : []),
        ]),
      );
      return [...gap, ...decided.flat()];
    };
    void commit(
      build,
      records.map((r) => r.seq),
    );
  };
  const onMessage = (m: unknown) => {
    const f = m as Frame | null;
    if (f?.channel !== BROKER_CHANNEL) {
      return;
    }
    if (f.id !== undefined && Object.hasOwn(f, "result")) {
      return void (pending.get(f.id)?.(f.result), pending.delete(f.id));
    }
    if (f.id !== undefined && f.ask?.op === "decide" && f.ask.facts) {
      const id = f.id;
      const decider = deps.decider;
      return void (
        decider
          ? decider.decide(f.ask.facts)
          : Promise.resolve<EgressVerdict>({ verdict: "deny", basis: "default_deny" })
      ).then((v) => reply(id, v));
    }
    if (f.id !== undefined && f.ask?.op === "renew") {
      const id = f.id;
      return void (deps.renew?.(String(f.ask.placement)) ?? Promise.resolve(null)).then(
        (l) => reply(id, l),
        () => reply(id, null),
      );
    }
    if (f.event === "records") {
      return drain(f.records ?? []);
    }
    if (f.event === "lifecycle") {
      return void commit([brokerLifecycleDraft(f.body as never)]);
    }
    if (f.event === "interrupt") {
      deps.interrupt?.({
        placement: String(f.placement),
        turn: f.turn ?? null,
        reason: f.reason as EgressBasis,
        count: Number(f.count),
      });
    }
  };
  // `lost` reads it before the broker starts, so it starts undefined.
  let started: { readonly implementation: string; readonly version: string } | undefined =
    undefined;
  const lost = () => {
    if (state === "unavailable") {
      return;
    }
    state = "unavailable";
    channel.off("message", onMessage);
    channel.off("disconnect", lost);
    for (const settle of pending.values()) {
      settle(gone());
    }
    if (!closing && started) {
      void commit([
        brokerLifecycleDraft({
          state: "crashed",
          version: started.version,
          implementation: started.implementation,
          restarts: start.restarts ?? 0,
        } as never),
      ]);
    }
  };
  channel.on("message", onMessage);
  channel.on("disconnect", lost);
  channel.once?.("exit", lost);
  const s = (await send({
    op: "start",
    listen: start.listen ?? { kind: "loopback" },
    ...(start.restarts ? { restarts: start.restarts } : {}),
    ...(start.counter ? { counter: start.counter } : {}),
  })) as
    | {
        kind?: string;
        endpoint: BrokerEndpoint;
        enforcement: EgressEnforcementReport;
        pid: number;
        version: string;
        implementation: string;
      }
    | Refusal;
  if (s.kind !== "started") {
    lost();
    return err(s as Refusal);
  }
  started = s as { implementation: string; version: string };
  const { endpoint, enforcement, pid } = s as {
    endpoint: BrokerEndpoint;
    enforcement: EgressEnforcementReport;
    pid: number;
  };
  const enforcementDigest = unwrap(digest(enforcement), "egress");
  const result = <T>(r: unknown, map: (v: never) => T): Result<T, Refusal> =>
    (r as { kind?: string })?.kind === "refused" ? err(r as Refusal) : ok(map(r as never));
  const routeBase = (placement: string, route: string): Result<string, Refusal> => {
    const token = tokens.get(placement);
    if (state === "unavailable") {
      return err(gone());
    }
    if (!token) {
      return err(refusal("config_invalid", "the placement has no loaded policy", ["placement"]));
    }
    const at =
      endpoint.kind === "loopback" ? `http://127.0.0.1:${endpoint.port}` : "http://localhost";
    // A route id is an ID_PATTERN string, every character of which a path segment spells as is.
    if (!/^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u.test(route)) {
      return err(refusal("config_invalid", "a route id is an identifier", ["route"]));
    }
    return ok(`${at}/${token}/${route}`);
  };
  return ok({
    endpoint,
    enforcement,
    pid,
    state: () => state,
    async load(placement, policy) {
      const checked = checkPolicy(policy);
      if (!checked.ok) {
        return checked;
      }
      const token = tokens.get(placement.id) ?? randomBytes(32).toString("base64url");
      const policyDigest = unwrap(digest(checked.value), "egress");
      if (
        !(await commit([
          policyLoadedDraft({
            placement: placement.id,
            version: checked.value.version,
            grantSet: checked.value.grantSet,
            policy: policyDigest,
            presets: checked.value.presets,
            enforcement: enforcementDigest,
            ...(placement.unmetered ? { unmeteredModelRoutes: true } : {}),
          } as never),
        ]))
      ) {
        return err(unrecorded());
      }
      const r = await send({
        op: "load",
        placement: placement.id,
        token,
        ...(placement.origin === undefined ? {} : { origin: placement.origin }),
        ...(placement.unmetered ? { unmetered: true } : {}),
        policy: checked.value,
      });
      const out = result(r, (v: { version: number; digest: Digest }) => ({
        token,
        version: v.version,
        digest: v.digest,
      }));
      if (out.ok) {
        tokens.set(placement.id, token);
        policies.set(placement.id, checked.value);
      }
      return out;
    },
    async extend(effect, policy) {
      const checked = checkPolicy(policy);
      if (!checked.ok) {
        return checked;
      }
      if (
        !(await commit([
          policyLoadedDraft({
            placement: checked.value.placement,
            version: checked.value.version,
            grantSet: checked.value.grantSet,
            policy: unwrap(digest(checked.value), "egress"),
            presets: checked.value.presets,
            enforcement: enforcementDigest,
            extension: effect,
          } as never),
        ]))
      ) {
        return err(unrecorded());
      }
      return result(
        await send({ op: "extend", effect, policy: checked.value }),
        (v: { version: number; digest: Digest }) => ({ version: v.version, digest: v.digest }),
      );
    },
    async turn(placement, turn) {
      return result(await send({ op: "turn", placement, turn }), () => undefined);
    },
    routeBase,
    async bind(bindings) {
      const report = deps.custody;
      if ((bindings.length === 0 && !report) || bindings.length > SECRET_LIMITS.bindings) {
        return err(
          refusal(
            "bounds_exceeded",
            `a run binds from ${report ? 0 : 1} to ${SECRET_LIMITS.bindings} credentials at C0`,
            ["bindings"],
          ),
        );
      }
      const content = deps.content;
      if (!content) {
        return err(
          refusal(
            "config_invalid",
            "recording a binding's path prefix needs the run's content port",
            ["content"],
          ),
        );
      }
      // The report is read, and checked, before anything is resolved or recorded.
      const read = report ? await report() : undefined;
      const custody = read?.ok ? checkReport(read.value) : read;
      if (custody && !custody.ok) {
        return custody;
      }
      const r = (await send({ op: "bind", bindings })) as {
        kind?: string;
        resolved: readonly { id: string; custody?: string; outcome: string }[];
      };
      if (r.kind !== "bound") {
        return err(r as unknown as Refusal);
      }
      const entries = await Promise.all(
        bindings.map(async (b, i) => ({
          ...b,
          destination: {
            ...b.destination,
            pathPrefix: await content(b.destination.pathPrefix),
          },
          ...(r.resolved[i]?.custody ? { custody: r.resolved[i].custody } : {}),
          outcome: r.resolved[i]?.outcome ?? "secret_unavailable",
        })),
      );
      if (
        !(await commit([
          custody
            ? custodyBoundDraft({
                bindings: entries,
                custody: custody.value,
              } as unknown as SecretsBindingsBoundBodyV2)
            : bindingsBoundDraft({ bindings: entries } as unknown as SecretsBindingsBoundBody),
        ]))
      ) {
        return err(unrecorded());
      }
      const missing = entries.findIndex((e) => e.outcome !== "resolved");
      const [entry, binding] = [entries[missing], bindings[missing]];
      if (entry && binding) {
        return err(
          refusal(
            entry.outcome,
            `the bound secret ${binding.secret.name} could not be resolved, so the run is not admitted`,
            ["bindings", missing],
          ),
        );
      }
      for (const b of bindings) {
        bound.set(b.id, b);
      }
      return ok(undefined);
    },
    async fingerprints(secrets) {
      fingerprintKey ??= new Uint8Array(randomBytes(32));
      const r = (await send({ op: "fingerprint", key: fingerprintKey, secrets })) as {
        kind?: string;
        fingerprints: readonly string[];
      };
      return r.kind === "fingerprinted"
        ? ok(
            Object.freeze({
              key: fingerprintKey,
              fingerprints: Object.freeze([...r.fingerprints]),
            }),
          )
        : err(r as unknown as Refusal);
    },
    async mint(placement) {
      const [token, loaded] = [tokens.get(placement.id), policies.get(placement.id)];
      if (state === "unavailable") {
        return err(gone());
      }
      if (!token || !loaded) {
        return err(refusal("config_invalid", "the placement has no loaded policy", ["placement"]));
      }
      const bySecret = new Map<string, string>();
      const entries = loaded.routes.flatMap((r) => {
        const id = r.credential?.binding;
        const b = id === undefined ? undefined : bound.get(id);
        if (b === undefined) {
          return [];
        }
        const ph = bySecret.get(b.secret.name) ?? mintPlaceholder();
        bySecret.set(b.secret.name, ph);
        return [{ route: r, b, ph }];
      });
      // Built before the record, so a refused environment records and pushes nothing; the
      // environment itself is never recorded or pushed (ADR-388).
      const env = routeEnvironment(
        loaded,
        new Map(entries.map((e) => [e.route.id, e.ph])),
        (route) => (routeBase(placement.id, route) as { value: string }).value,
        endpoint.kind === "loopback"
          ? `http://heniochos:${token}@127.0.0.1:${endpoint.port}`
          : undefined,
      );
      if (!env.ok) {
        return env;
      }
      const origin = placement.origin === undefined ? {} : { origin: placement.origin };
      if (
        !(await commit([
          placementMintedDraft({
            placement: placement.id,
            ...origin,
            bindings: entries.map((e) => ({
              binding: e.b.id,
              secret: e.b.secret.name,
              route: e.route.id,
            })),
            expiresAt: placement.expiresAt,
          } as never),
        ]))
      ) {
        return err(unrecorded());
      }
      const pushed = await send({
        op: "mint",
        placement: placement.id,
        placeholders: Object.fromEntries(entries.map((e) => [e.b.id, e.ph])),
      });
      if ((pushed as { kind?: string }).kind !== "ok") {
        return err(pushed as Refusal);
      }
      const credentialed = Object.fromEntries(
        entries.map((e) => [
          e.route.id,
          {
            baseUrl: (routeBase(placement.id, e.route.id) as { value: string }).value,
            placeholderHeaders: { [e.b.slot.header]: e.ph },
          },
        ]),
      );
      return ok(
        deepFreeze({
          placement: placement.id,
          run: placement.run,
          ...origin,
          routeToken: token,
          routes: credentialed,
          env: env.value,
          expiresAt: placement.expiresAt,
        } as unknown as PlacementCredentials),
      );
    },
    async revoke(placement, cause, effect) {
      const r = await send({ op: "revoke", placement });
      if ((r as { kind?: string }).kind !== "ok") {
        return err(r as Refusal);
      }
      tokens.delete(placement);
      policies.delete(placement);
      return (await commit([placementRevokedDraft({ placement, cause } as never, effect)]))
        ? ok(undefined)
        : err(unrecorded());
    },
    async flush() {
      await send({ op: "flush" });
      await chain;
    },
    async close() {
      closing = true;
      await send({ op: "stop" });
      await chain;
      lost();
    },
  });
}

/** Forks the standalone broker child (S4 §4.6 story 1) under the spawn-environment contract: an empty environment, no argument, frames only. */
export function startEgressBroker(
  start: BrokerStart,
  deps: BrokerClientDeps,
): Promise<Result<EgressBrokerHandle, Refusal>> {
  // A missing seam throws before the fork, so no child is started.
  requireSeams("egress", deps, [...REQUIRED_SEAMS]);
  const child = fork(new URL("../child/broker-child.mjs", import.meta.url), [], {
    env: {},
    execArgv: [],
    serialization: "advanced",
    stdio: ["ignore", "ignore", "ignore", "ipc"],
  });
  return connectBroker(child as unknown as BrokerChannel, start, deps).then((r) => {
    if (!r.ok) {
      child.kill("SIGKILL");
    }
    return r;
  });
}
