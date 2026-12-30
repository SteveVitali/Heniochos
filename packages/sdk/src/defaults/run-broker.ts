/**
 * The composed run's broker at admission (D-T59-5's admission clauses; D-T32-5; ruling 3 for T94e,
 * point 2; ADR-305). Each run connects its own broker client over the composition's one sidecar,
 * before its plan is compiled, and binds the client's deps:
 * - `append` commits each client group on the run's own stream, through the writer the header group's
 *   `createRun` returns, so nothing commits before the header and nothing at all for a refused one;
 * - `keyed` is the conversation scope's keyed digest, over its MAC key, which the keystore port
 *   releases to the run's content writer; `content` is that content writer;
 * - `custody` is the keystore port's `custody()` over the sidecar, so `bind` states revision 2.
 * Before the compile, `fingerprints` covers the secrets the host's policy layers grant as
 * `secret.use`, and compose's `toPlan` runs its `fingerprintCheck`. After the header, inside the run's
 * `createRun`, `admit` settles authority's header promise with the committed `authority.grants.bound`,
 * awaits the run's authority, compiles the model placement's bindings from its `secret.use` grants,
 * then `load`, `bind` and the model placement's `mint` record before they push, and the model route is
 * built over `mint`'s credentials. The handle and client the kernel holds resolve to that route.
 * T94j.1 (ADR-318) adds the broker's run-time gates: the client's decider is bound late, once `buildRun`
 * has built the run's point; the admission compiles each grant's binding over the placement whose
 * routes declare its destination (`bindingTiers`), and binds them in its one record; and each dispatch
 * in the `exec` placement loads the current compiled version under its gate ordinal and mints, and is
 * revoked at its settle. A version that carries a grant stage B minted since is pushed to the dispatch
 * holding the placement, or reaches the next dispatch's `load`.
 * T94k.1 (ADR-321) adds an `mcp-stdio` placement's form: `load` and `mint` at its server's start, under
 * the start's effect, and `revoke` at its close. T94n.5b (ADR-354) gives it its bound presets'
 * credentialed routes: a grant binds over the first configured server's placement that declares it,
 * when neither the model's nor the `exec` placement's routes do; the server's `load` keeps only the
 * routes its own bindings bind; and a networked server's placement is pushed each turn from its open.
 * T94m (ADR-328) adds the lease gate: the child's estimate inputs go ahead of the model placement's
 * `load`, each renewal the broker asks is the run's leases' (`run-leases`), an `exec` dispatch's leases
 * close at its settle, before its `revoke`, and what a drive left open closes with the broker.
 * T94n.8a (ADR-362) admits a caller's named `direct` route: on one frozen copy of the member, only when
 * the operator layer on the run's grants record names it, with no model-placement binding beside it and
 * at an origin the model placement's policy declares; the route is built on that copy, and the model
 * placement is still loaded, bound and minted, with no binding of its own.
 */
import {
  type Issue,
  type RecordRef,
  type Refusal,
  type RegisteredFingerprints,
  type Result,
  type RunRef,
  err,
  keyedDigest,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { EgressPolicy } from "@heniochos/contracts/authority";
import type {
  PlacementCredentials,
  RunCustodyReport,
  SecretRef,
} from "@heniochos/contracts/compute";
import type { CredentialHandle, ModelClient } from "@heniochos/contracts/model";
import type { EventDraft, RunWriter } from "@heniochos/contracts/run";
import type { RunAuthority } from "@heniochos/authority";
import {
  EGRESS_PRESET_IDS,
  type EgressBrokerHandle,
  admitCredentialHandle,
  type EgressDecider,
  type EgressRequestFacts,
  type SecretUseGrant,
  compileBindings,
  fingerprintCheck,
} from "@heniochos/egress";
import { CONTENT_EPOCH, type LedgerWriter, type RunLedger } from "@heniochos/ledger";
import { leaseFrames } from "./lease-frames.js";
import type { LiveCoreComposition } from "./live.js";
import {
  type DirectModelRoute,
  type ModelRoute,
  type ModelRouteRequest,
  modelRoutePolicy,
} from "./model-route.js";
import { type RecordedLease, type RunLeases, runLeases } from "./run-leases.js";

const GRANTS_BOUND = "authority.grants.bound";
const utf8 = (s: string) => new TextEncoder().encode(s);
/** How long a model placement's credentials last: one day from admission (ADR-305; REC.2). */
const MINT_TTL_MS = 86_400_000;

/** What one run's broker is connected and admitted over. */
export interface RunBrokerInputs {
  readonly run: RunRef;
  readonly composition: Pick<LiveCoreComposition, "egress" | "keystore" | "model">;
  /** The store's reader: the run's erasure scope and its committed records. */
  readonly reader: Pick<RunLedger["reader"], "erasureScope" | "events">;
  /** The secrets the host's policy layers grant as `secret.use`, fingerprinted before the compile. */
  readonly secrets: readonly SecretRef[];
  /** The model route's request less its credentials, which the model placement's `mint` gives. */
  readonly route: Omit<ModelRouteRequest, "credentials">;
  readonly now: () => number;
  /** The run's `exec` placement, whose dispatches load and mint its compiled egress (T94j.1). */
  readonly exec?: string;
  /** A test's model placement policy (`BuildOptions.modelPolicy`; ADR-328). */
  readonly modelPolicy?: ModelPolicyOption;
  /** A resumed run's restart (T94f; ADR-307; D-T59-5, ADR-305 decision 13), read from its committed egress records. */
  readonly restart?: BrokerRestart;
}
/** The model placement's routes, addresses and presets in a test; production's are `modelRoutePolicy`'s. */
export type ModelPolicyOption = Pick<EgressPolicy, "routes" | "addresses" | "presets">;
/** The presets whose routes the broker's lease gate meters. */
const MODEL_PRESETS = EGRESS_PRESET_IDS.anthropicMessages.replace(/[^/]+$/u, "");
/** What a resumed run's broker starts from: the restarts so far, its counter and the last appended one. */
export interface BrokerRestart {
  readonly restarts: number;
  readonly counter: number;
  readonly appended: number;
  /** The leases the run's committed decided records name, which the hand-over settles (T94n.9a; ADR-364). */
  readonly leases: readonly RecordedLease[];
}
const OBSERVED = ["egress.request.decided", "egress.reflection.scrubbed"];
/**
 * The restart a resumed run's broker takes, from the run's committed egress records alone: `appended` is
 * the last counter a committed record names, and `restarts` counts the broker's recorded starts. After a
 * clean `stopped` the counter continues at `appended`. Otherwise the previous broker's tail is unknown,
 * so the counter starts one past it: its next batch records `egress.journal.gap` first, from the first
 * unappended position (a lower bound of the loss, for REC.2). The same read collects each decided
 * record's lease and placement.
 */
export async function brokerRestartOf(
  reader: Pick<RunLedger["reader"], "events">,
  run: RunRef,
): Promise<BrokerRestart> {
  let [appended, restarts, clean] = [0, 0, true];
  const leases: RecordedLease[] = [];
  for await (const e of reader.events(run, {
    kinds: [...OBSERVED, "egress.journal.gap", "egress.broker.lifecycle"],
  })) {
    const p = e.payload as { seq?: number; toSeq?: number; state?: string } & {
      placement?: string;
      lease?: { id: string };
    };
    if (e.kind === "egress.request.decided" && p.lease) {
      leases.push({ lease: p.lease.id, placement: p.placement });
    }
    if (e.kind === "egress.broker.lifecycle") {
      restarts += p.state === "started" || p.state === "restarted" ? 1 : 0;
      clean = p.state === "stopped";
    } else {
      appended = Math.max(appended, p.seq ?? p.toSeq ?? 0);
    }
  }
  return { restarts, counter: clean ? appended : appended + 1, appended, leases };
}
/**
 * The model placement's credentialed route (T94n.4c; ADR-351): its placement, the route's credential
 * binding, and that binding's `secret.use` scope, its secret at the route's upstream host and port.
 */
export interface ModelRouteCredential {
  readonly placement: string;
  readonly binding: string;
  readonly scope: {
    readonly name: string;
    readonly destination: readonly string[];
    readonly exposure: "header";
  };
}
/** One run's connected broker: its compile-time check, the kernel's handle and client, and the admission step. */
export interface RunBroker {
  /** The run's broker listener (T94j.1): the endpoint the run's `exec` placement reaches its routes at. */
  readonly endpoint: EgressBrokerHandle["endpoint"];
  /** The keyed fingerprints of the granted secrets, as compose's `credentialChecks`. */
  readonly checks: readonly ReturnType<typeof fingerprintCheck>[];
  /** The registered fingerprints themselves, which every sandbox request of the run carries (T94n.3). */
  readonly fingerprints: RegisteredFingerprints;
  /** The model placement's credentialed route, once `admit` has loaded it and bound its secret (T94n.4c; ADR-351). */
  modelRoute(): ModelRouteCredential | undefined;
  /** The kernel's `credentials`, made before the kernel: each field resolves to the route's handle, whichever its kind. */
  readonly handle: CredentialHandle;
  /** The run's model client, which delegates to the route's client once it is built. */
  readonly client: ModelClient;
  /** The route's base once it is built: the broker's route base, or a named `direct` route's provider base. */
  base(): string;
  /** The scope's MAC key, for the run's request key, once `admit` has read it. */
  key(): Uint8Array | undefined;
  /** After the header: the grants, the model placement's bindings, `load`, `bind` and `mint`, then the route. */
  admit(
    writer: RunWriter,
    authority: () => Promise<RunAuthority | undefined>,
    settle: (bound: Result<RecordRef, Refusal>) => void,
  ): Promise<Result<void, Refusal>>;
  /** The run's broker leases (T94m; ADR-328). */
  readonly leases: RunLeases;
  /** Binds the client's decider (T94j.1; ADR-318): every miss from now on is decided; one before denies. */
  decide(decider: EgressDecider): void;
  /**
   * Pushes turn `turn` for the model placement (T94m.2; ADR-331) and each open networked server's
   * placement (ADR-354): sent at once and never awaited here, so their refusals count in that turn. A
   * refused push ends nothing and is not retried. The turn is the run's current one, which each `exec`
   * dispatch (ADR-337) and each networked server's open push too.
   */
  turn(turn: number): void;
  /** The answer to every push of the last turn: the turn's first model request is recorded only after it. */
  turned(): Promise<void>;
  /** Binds the broker's third-refusal event to `interrupt`, for a turn of a placement this run pushed it for. */
  interrupts(interrupt: (turn: number) => void): void;
  /** The credential binding the placement's loaded policy pairs with a permitted route destination. */
  binding(facts: EgressRequestFacts): string | undefined;
  /** The `secret.use` scope a binding bound at admission names, at the miss's destination (T94l.1; ADR-326). */
  secretUse(
    binding: string,
    facts: EgressRequestFacts,
  ):
    | {
        readonly name: string;
        readonly destination: readonly string[];
        readonly exposure: "header";
      }
    | undefined;
  /**
   * At a dispatch in the `exec` placement, after its marker: `load` its current version under
   * `effect`, push the run's current turn and await its answer (ADR-337), then `mint`.
   */
  dispatch(effect: number, timeoutMs?: number): Promise<Result<PlacementCredentials, Refusal>>;
  /** After that dispatch's settle: `revoke`, so the next dispatch loads and mints again. */
  settled(effect: number): Promise<Result<void, Refusal>>;
  /** Ahead of the run's terminal: `revoke`, cause `run-closed`, for a dispatch that has not settled (ADR-458). */
  closeDispatch(): Promise<Result<void, Refusal>>;
  /**
   * At an MCP server's start, after its marker: `load` its `mcp-stdio` placement's bound policy under
   * `effect` (T94k.1; ADR-354), push a networked placement's current turn and await its answer, then `mint`.
   */
  openPlacement(id: string, effect: number): Promise<Result<PlacementCredentials, Refusal>>;
  /** At that server's close, or at once for a dropped one: `revoke` its placement (T94k.1). */
  closePlacement(
    id: string,
    cause: "settled" | "run-closed",
    effect?: number,
  ): Promise<Result<void, Refusal>>;
  /** Pushes a version that rose since to the dispatch holding the placement; none holds it, nothing to push. */
  push(): Promise<Result<void, Refusal>>;
  /** The header was refused, or the start failed: nothing the client queued commits. */
  abandon(): void;
  /** Stops the broker, then closes the leases the drive left; a `suspended` exit's are left as they are. */
  close(exit?: "suspended"): Promise<void>;
}

/** Connects run `run`'s broker over the composition's sidecar and fingerprints the granted secrets. */
export async function connectRunBroker(
  inputs: RunBrokerInputs,
): Promise<Result<RunBroker, Refusal | readonly Issue[]>> {
  const { run, composition, modelPolicy } = inputs;
  const placement = `model-${run.run}`;
  // A route from no model-provider preset would pass the lease gate (`egress`'s `metered`), so it is refused.
  if (modelPolicy?.routes.some((r) => r.from.preset?.startsWith(MODEL_PRESETS) !== true)) {
    return err(
      refusal("config_invalid", "a model route comes from a model-provider preset", [
        "modelPolicy",
      ]),
    );
  }
  // The run's writer, once its header group commits; a refused header rejects it, so no client group commits.
  let open: (w: RunWriter) => void = () => undefined;
  let shut: (e: Error) => void = () => undefined;
  const writer = new Promise<RunWriter>((resolve, reject) => {
    [open, shut] = [resolve, reject];
  });
  writer.catch(() => undefined);
  let mac: Uint8Array | undefined;
  const capture = async (bytes: Uint8Array, mediaType: string) => {
    const r = await ((await writer) as LedgerWriter).content.capture({ bytes, mediaType });
    if (!r.ok) {
      throw new RangeError(r.error.reason);
    }
    return r.value.ref;
  };
  const restart = inputs.restart;
  let holding: { readonly effect: number; version: number } | undefined;
  // The run's decider, bound late by `buildRun`: the client reads it at each miss (`client.ts:410–418`).
  let decider: EgressDecider | undefined;
  // The turns pushed per placement, the last turn's pushes' answer, and the kernel's turn interrupt, bound
  // late by `startRun` (ADR-331): an event that names no pushed turn, or comes unbound, interrupts nothing.
  const pushed = new Set<string>();
  let answered: Promise<unknown> = Promise.resolve();
  let interrupt: ((turn: number) => void) | undefined;
  // The run's current turn, the last one pushed: each `exec` dispatch (ADR-337) and each networked
  // server's open count under it, and the open networked servers' placements are pushed with it (ADR-354).
  let current: number | undefined;
  const networked = new Set<string>();
  const connected = await composition.egress(
    restart ? { restarts: restart.restarts, counter: restart.counter } : {},
    {
      get decider() {
        return decider as EgressDecider;
      },
      renew: (p) => leases.renew(p),
      interrupt: (e) => {
        if (e.turn !== null && pushed.has(`${e.placement}\u0000${e.turn}`)) {
          interrupt?.(Number(e.turn));
        }
      },
      ...(restart ? { appended: restart.appended } : {}),
      append: async (drafts: readonly EventDraft[]) => void (await (await writer).append(drafts)),
      keyed: async (text) => {
        await writer;
        const d = mac ? keyedDigest(mac, { target: text }) : undefined;
        if (!d?.ok) {
          throw new RangeError("the conversation scope's key is not released");
        }
        return d.value;
      },
      content: (value) => capture(utf8(JSON.stringify(value)), "application/json") as never,
      custody: async (): Promise<Result<RunCustodyReport, Refusal>> => {
        const port = composition.keystore();
        if (!port.ok) {
          return port;
        }
        const r = await port.value.custody();
        return "code" in r ? err(r) : ok(r as RunCustodyReport);
      },
    },
  );
  if (!connected.ok) {
    return connected;
  }
  const broker: EgressBrokerHandle = connected.value;
  const leases = runLeases({
    run,
    frames: leaseFrames(broker.endpoint),
    model: placement,
    exec: inputs.exec,
    holds: () => holding !== undefined,
    flush: () => broker.flush(),
    ...(inputs.restart ? { recorded: inputs.restart.leases } : {}),
  });
  const registered = await broker.fingerprints(inputs.secrets);
  if (!registered.ok) {
    // The close awaits every group the client queued, the broker's lifecycle among them, and each waits
    // on the run's writer: shut first, so none commits and the refusal is answered (T94n.3, O1).
    shut(new RangeError("the run's secrets were not fingerprinted"));
    await broker.close();
    return registered;
  }
  let built: ModelRoute | undefined;
  const route = (): ModelRoute => {
    if (!built) {
      throw new RangeError(
        "the run's model route is built inside its createRun, and no model call precedes it",
      );
    }
    return built;
  };
  const field = (name: string): unknown =>
    (route().credentials as unknown as Readonly<Record<string, unknown>>)[name];
  const handle = {
    get kind() {
      return route().credentials.kind;
    },
    get route() {
      return field("route");
    },
    get baseUrl() {
      return field("baseUrl");
    },
    get headers() {
      return field("headers");
    },
    get mode() {
      return field("mode");
    },
    get source() {
      return field("source");
    },
  } as unknown as CredentialHandle;
  const client: ModelClient = {
    capabilities: (model, options) => route().client.capabilities(model, options),
    estimate: (request) => route().client.estimate(request),
    stream: (request, call, options) => route().client.stream(request, call, options),
  };
  const refused = (r: Refusal): Result<void, Refusal> => err(r);
  // The run's authority once admitted, the `secret.use` grants bound on each other placement than the
  // model's, each placement's loaded policy, and the dispatch holding the `exec` placement with its version.
  let granted: RunAuthority | undefined;
  let tiers: ReadonlyMap<string, readonly SecretUseGrant[]> = new Map();
  const loaded = new Map<string, EgressPolicy>();
  // Each binding the admission bound, by id: its secret, read before a miss is decided (ADR-326).
  const credentialed = new Map<string, string>();
  // The caller's named `direct` route as admitted: `admit`'s frozen copy, the route's base (ADR-362).
  let named: DirectModelRoute | undefined;
  /** The `exec` placement's compiled egress at the run's current version, its bindings applied. */
  const execPolicy = (): Result<EgressPolicy, Refusal> => {
    const compiled = granted
      ?.compile()
      .placements.find((p) => p.placement === inputs.exec && p.kind === "exec")?.egress;
    if (!compiled) {
      return err(refusal("not_admitted", "the run's exec placement is not compiled", ["exec"]));
    }
    const bound = compileBindings(tiers.get(inputs.exec as string) ?? [], compiled);
    return bound.ok ? ok(bound.value.policy) : bound;
  };
  return ok({
    endpoint: broker.endpoint,
    checks: [fingerprintCheck(registered.value)],
    fingerprints: registered.value,
    handle,
    client,
    base: () =>
      named?.baseUrl ?? (built?.credentials.kind === "brokered" ? built.credentials.baseUrl : ""),
    key: () => mac,
    async admit(w, authority, settle) {
      // The grants: authority's header promise settles with the committed record, read back as the kernel reads it.
      let bound: RecordRef | undefined;
      // The operator layer's `direct` names, as the record binds them: never the host's (ADR-362).
      let operatorDirect: unknown;
      for await (const e of inputs.reader.events(run, { kinds: [GRANTS_BOUND] })) {
        if (!bound) {
          const set = (e.payload as { set?: { operator?: { direct?: unknown } } }).set;
          operatorDirect = set?.operator?.direct;
        }
        bound ??= { stream: { kind: "run", ref: run }, seq: e.seq, hash: e.hash } as RecordRef;
      }
      settle(
        bound
          ? ok(bound)
          : err(refusal("ledger_unavailable", "the committed grants record was not read back")),
      );
      granted = await authority();
      const keys = composition.keystore();
      const released = keys.ok
        ? await keys.value.scopeKeys({
            scope: await inputs.reader.erasureScope(run),
            epoch: CONTENT_EPOCH,
          })
        : keys.error;
      if ("code" in released) {
        return refused(released);
      }
      mac = new Uint8Array(released.keys.mac);
      await released.keys.close();
      // The client's queued groups commit on the run's stream from here, the lifecycle record first.
      open(w);
      if (!granted) {
        return refused(refusal("not_admitted", "the run's authority was not taken", ["authority"]));
      }
      const view = granted.view();
      const grants: SecretUseGrant[] = view.grants({ kind: "secret.use" }).map((g) => {
        const s = g.scope as { name: string; destination: string[]; exposure: "header" };
        return {
          id: (g.id as unknown as { readonly id: string }).id,
          secret: { name: s.name, class: "provider-key" },
          destination: s.destination,
          exposure: s.exposure,
        };
      });
      const own = modelRoutePolicy(placement, view.digest);
      const policy = own.ok && modelPolicy ? ok({ ...own.value, ...modelPolicy }) : own;
      // Each grant's binding is compiled over the one placement its tier names (ADR-354): the model
      // placement's, the `exec` placement's or a server's; one none declares stays `secret_unbound`.
      const placements = granted.compile().placements;
      const others = [
        ...placements.filter((p) => p.placement === inputs.exec && p.kind === "exec"),
        ...placements.filter((p) => p.kind === "mcp-stdio"),
      ];
      tiers = bindingTiers(grants, [
        { id: placement, policy: policy.ok ? policy.value : undefined },
        ...others.map((p) => ({ id: p.placement, policy: p.egress })),
      ]);
      const compiled = policy.ok
        ? compileBindings(tiers.get(placement) ?? [], policy.value)
        : policy;
      if (!compiled.ok) {
        return refused(compiled.error);
      }
      const bindings = [...compiled.value.bindings];
      for (const p of others) {
        const bound = compileBindings(tiers.get(p.placement) ?? [], p.egress);
        if (!bound.ok) {
          return refused(bound.error);
        }
        bindings.push(...bound.value.bindings);
      }
      if (inputs.route.direct !== undefined) {
        const admitted = admitNamed(
          inputs.route.direct,
          Array.isArray(operatorDirect) ? (operatorDirect as unknown[]) : [],
          compiled.value.bindings.length,
          compiled.value.policy,
        );
        if (!admitted.ok) {
          return refused(admitted.error);
        }
        named = admitted.value;
      }
      // The child estimates from here on; a request before its inputs has no estimate and is refused.
      await leases.admit();
      const load = await broker.load({ id: placement }, compiled.value.policy);
      if (!load.ok) {
        return refused(load.error);
      }
      loaded.set(placement, compiled.value.policy);
      const bind = await broker.bind(bindings);
      if (!bind.ok) {
        return refused(bind.error);
      }
      for (const b of bindings) {
        credentialed.set(b.id, b.secret.name);
      }
      const minted = await broker.mint({
        id: placement,
        run,
        expiresAt: new Date(inputs.now() + MINT_TTL_MS).toISOString(),
      });
      if (!minted.ok) {
        return refused(minted.error);
      }
      const made = composition.model({
        ...inputs.route,
        ...(named ? { direct: named } : {}),
        credentials: minted.value,
      });
      if (!made.ok) {
        return refused(made.error);
      }
      built = made.value;
      return ok(undefined);
    },
    leases,
    decide: (d) => void (decider = d),
    turn(turn) {
      current = turn;
      const ids = [placement, ...networked];
      for (const id of ids) {
        pushed.add(`${id}\u0000${String(turn)}`);
      }
      answered = Promise.all(ids.map((id) => broker.turn(id, String(turn)).catch(() => undefined)));
    },
    turned: () => answered.then(() => undefined),
    interrupts: (i) => void (interrupt = i),
    modelRoute() {
      const route = loaded.get(placement)?.routes.find((r) => r.credential?.binding !== undefined);
      const binding = route?.credential?.binding;
      const name = binding === undefined ? undefined : credentialed.get(binding);
      return route && binding !== undefined && name !== undefined
        ? {
            placement,
            binding,
            scope: { name, destination: [hostPort(route.upstream.origin)], exposure: "header" },
          }
        : undefined;
    },
    binding(facts) {
      const p = facts.mode === "route" ? loaded.get(facts.placement) : undefined;
      return p?.routes.find(
        (r) =>
          r.credential?.binding !== undefined &&
          hostPort(r.upstream.origin) === `${facts.host}:${String(facts.port)}`,
      )?.credential?.binding;
    },
    secretUse(binding, facts) {
      const name = credentialed.get(binding);
      return name === undefined
        ? undefined
        : { name, destination: [`${facts.host}:${String(facts.port)}`], exposure: "header" };
    },
    async dispatch(effect, timeoutMs) {
      const id = inputs.exec;
      const policy = execPolicy();
      if (id === undefined || !policy.ok) {
        return policy.ok ? err(refusal("not_admitted", "the run has no exec placement")) : policy;
      }
      const l = await broker.load({ id, origin: effect }, policy.value);
      if (!l.ok) {
        return l;
      }
      holding = { effect, version: policy.value.version };
      loaded.set(id, policy.value);
      // The dispatch's refusals count under the turn pushed at it, answered before any credential
      // is minted; a refused push is ignored, as the model placement's is.
      if (current !== undefined) {
        pushed.add(`${id}\u0000${String(current)}`);
        await broker.turn(id, String(current)).catch(() => undefined);
      }
      return broker.mint({
        id,
        run,
        origin: effect,
        expiresAt: new Date(inputs.now() + (timeoutMs ?? MINT_TTL_MS)).toISOString(),
      });
    },
    async settled(effect) {
      const id = inputs.exec;
      if (id === undefined || holding?.effect !== effect) {
        return ok(undefined);
      }
      holding = undefined;
      loaded.delete(id);
      await leases.settled();
      return broker.revoke(id, "settled", effect);
    },
    async closeDispatch() {
      const id = inputs.exec;
      const held = holding;
      if (id === undefined || held === undefined) {
        return ok(undefined);
      }
      holding = undefined;
      loaded.delete(id);
      await leases.settled();
      return broker.revoke(id, "run-closed", held.effect);
    },
    async openPlacement(id, effect) {
      const compiled = granted
        ?.compile()
        .placements.find((p) => p.placement === id && p.kind === "mcp-stdio")?.egress;
      if (!compiled) {
        return err(
          refusal("not_admitted", "the server's mcp-stdio placement is not compiled", [id]),
        );
      }
      // The server's bound policy keeps a route only when it names one of its own bindings (ADR-354).
      const bound = compileBindings(tiers.get(id) ?? [], compiled);
      if (!bound.ok) {
        return bound;
      }
      const own = new Set(bound.value.bindings.map((b) => b.id));
      const policy = {
        ...bound.value.policy,
        routes: bound.value.policy.routes.filter(
          (r) => r.credential?.binding !== undefined && own.has(r.credential.binding),
        ),
      };
      const l = await broker.load({ id, origin: effect }, policy);
      if (!l.ok) {
        return l;
      }
      loaded.set(id, policy);
      // A networked server's placement, one whose compiled egress holds a route, counts its refusals under
      // the run's current turn, answered before its mint, and is pushed at each later opening (ADR-354).
      if (compiled.routes.length > 0) {
        networked.add(id);
        if (current !== undefined) {
          pushed.add(`${id}\u0000${String(current)}`);
          await broker.turn(id, String(current)).catch(() => undefined);
        }
      }
      return broker.mint({
        id,
        run,
        origin: effect,
        expiresAt: new Date(inputs.now() + MINT_TTL_MS).toISOString(),
      });
    },
    async closePlacement(id, cause, effect) {
      loaded.delete(id);
      networked.delete(id);
      return broker.revoke(id, cause, effect);
    },
    async push() {
      const [id, h] = [inputs.exec, holding];
      const policy = execPolicy();
      if (id === undefined || !h || !policy.ok || policy.value.version <= h.version) {
        return policy.ok ? ok(undefined) : policy;
      }
      // A `load` on a placement the dispatch holds keeps its origin and token; its version only rises.
      const l = await broker.load({ id, origin: h.effect }, policy.value);
      if (!l.ok) {
        return l;
      }
      h.version = policy.value.version;
      loaded.set(id, policy.value);
      return ok(undefined);
    },
    abandon: () => shut(new RangeError("the run's header was not admitted")),
    async close(exit) {
      shut(new RangeError("the run's broker is closed"));
      await broker.close();
      await leases.close(exit === "suspended");
    },
  });
}

/**
 * A caller's named `direct` route, checked on one frozen copy of it, read once (ADR-362): its handle is
 * admitted by `admitCredentialHandle` only when the run's recorded operator layer names it, and one
 * answering the brokered kind is refused; one mode per route, so the model placement binds nothing
 * beside it; and its base is an origin some route of the model placement's policy declares.
 */
function admitNamed(
  member: DirectModelRoute,
  names: readonly unknown[],
  bindings: number,
  policy: EgressPolicy,
): Result<DirectModelRoute, Refusal> {
  const once = { ...member };
  const copy = Object.freeze({ ...once, handle: Object.freeze({ ...once.handle }) });
  const mode = admitCredentialHandle(copy.handle, {
    adopter: "composition",
    operatorDirect: names.includes(copy.name),
  });
  if (!mode.ok) {
    return mode;
  }
  if (mode.value === "brokered") {
    return err(
      refusal("credential_mode_refused", "a named route's handle is never the brokered kind", [
        "credentials",
      ]),
    );
  }
  if (bindings > 0) {
    return err(
      refusal("credential_mode_refused", "a named route's run binds no model credential", [
        "credentials",
      ]),
    );
  }
  const origin = originOf(copy.baseUrl);
  if (origin === undefined || !policy.routes.some((r) => originOf(r.upstream.origin) === origin)) {
    return err(
      refusal("destination_mismatch", "a named route's base is a route the model policy declares", [
        "baseUrl",
      ]),
    );
  }
  return ok(copy);
}
/** A URL's origin, or undefined for one that does not parse or has no origin of its own. */
const originOf = (url: unknown): string | undefined => {
  try {
    const origin = new URL(String(url)).origin;
    return origin === "null" ? undefined : origin;
  } catch {
    return undefined;
  }
};
/** An upstream origin's `host:port`, with its scheme's port when the origin names none. */
const hostPort = (origin: string): string => {
  const u = new URL(origin);
  return `${u.hostname}:${u.port || (u.protocol === "https:" ? "443" : "80")}`;
};
/** One placement a `secret.use` grant may bind over: its id and the egress its routes are read from. */
export interface BindingTier {
  readonly id: string;
  readonly policy: EgressPolicy | undefined;
}
/**
 * The narrow form's tiers (T94n.5b; ADR-354): each grant binds over exactly one placement, the first of
 * `tiers` whose routes declare its destination, in their order (the model placement's, the `exec`
 * placement's, then each configured server's), else the first's, whose compile refuses it
 * `secret_unbound`. The grants each placement binds, by placement id.
 */
export function bindingTiers(
  grants: readonly SecretUseGrant[],
  tiers: readonly [BindingTier, ...BindingTier[]],
): ReadonlyMap<string, readonly SecretUseGrant[]> {
  const out = new Map<string, SecretUseGrant[]>(tiers.map((t) => [t.id, []]));
  for (const g of grants) {
    const at = tiers.find((t) => t.policy !== undefined && declares(t.policy, g)) ?? tiers[0];
    out.get(at.id)?.push(g);
  }
  return out;
}
/** Whether `policy` has a credentialed route to the grant's destination. */
const declares = (policy: EgressPolicy, g: SecretUseGrant): boolean =>
  policy.routes.some(
    (r) => r.credential !== undefined && g.destination.includes(hostPort(r.upstream.origin)),
  );

/** The secrets the host's operator and user policy layers grant as `secret.use`, each a provider key (ADR-305). */
export function grantedSecrets(policies: readonly unknown[] | undefined): readonly SecretRef[] {
  const names = new Set<string>();
  for (const p of policies ?? []) {
    const grants = (p as { document?: { grants?: unknown[] } }).document?.grants ?? [];
    for (const g of grants as { kind?: string; scope?: { name?: unknown } }[]) {
      if (g.kind === "secret.use" && typeof g.scope?.name === "string") {
        names.add(g.scope.name);
      }
    }
  }
  return [...names].map((name) => ({ name, class: "provider-key" }) as SecretRef);
}
