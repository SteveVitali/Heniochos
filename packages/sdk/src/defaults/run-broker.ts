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
 */
import {
  type Issue,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  err,
  keyedDigest,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { RunCustodyReport, SecretRef } from "@heniochos/contracts/compute";
import type { CredentialHandle, ModelClient } from "@heniochos/contracts/model";
import type { EventDraft, RunWriter } from "@heniochos/contracts/run";
import type { RunAuthority } from "@heniochos/authority";
import {
  type EgressBrokerHandle,
  type SecretUseGrant,
  compileBindings,
  fingerprintCheck,
} from "@heniochos/egress";
import { CONTENT_EPOCH, type LedgerWriter, type RunLedger } from "@heniochos/ledger";
import type { LiveCoreComposition } from "./live.js";
import { type ModelRoute, type ModelRouteRequest, modelRoutePolicy } from "./model-route.js";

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
  /** A resumed run's restart (T94f; ADR-307; D-T59-5, ADR-305 decision 13), read from its committed egress records. */
  readonly restart?: BrokerRestart;
}
/** What a resumed run's broker starts from: the restarts so far, its counter and the last appended one. */
export interface BrokerRestart {
  readonly restarts: number;
  readonly counter: number;
  readonly appended: number;
}
const OBSERVED = ["egress.request.decided", "egress.reflection.scrubbed"];
/**
 * The restart a resumed run's broker takes, from the run's committed egress records alone: `appended` is
 * the last counter a committed record names, and `restarts` counts the broker's recorded starts. After a
 * clean `stopped` the counter continues at `appended`. Otherwise the previous broker's tail is unknown,
 * so the counter starts one past it: its next batch records `egress.journal.gap` first, from the first
 * unappended position (a lower bound of the loss, for REC.2).
 */
export async function brokerRestartOf(
  reader: Pick<RunLedger["reader"], "events">,
  run: RunRef,
): Promise<BrokerRestart> {
  let [appended, restarts, clean] = [0, 0, true];
  for await (const e of reader.events(run, {
    kinds: [...OBSERVED, "egress.journal.gap", "egress.broker.lifecycle"],
  })) {
    const p = e.payload as { seq?: number; toSeq?: number; state?: string };
    if (e.kind === "egress.broker.lifecycle") {
      restarts += p.state === "started" || p.state === "restarted" ? 1 : 0;
      clean = p.state === "stopped";
    } else {
      appended = Math.max(appended, p.seq ?? p.toSeq ?? 0);
    }
  }
  return { restarts, counter: clean ? appended : appended + 1, appended };
}
/** One run's connected broker: its compile-time check, the kernel's handle and client, and the admission step. */
export interface RunBroker {
  /** The keyed fingerprints of the granted secrets, as compose's `credentialChecks`. */
  readonly checks: readonly ReturnType<typeof fingerprintCheck>[];
  /** The kernel's `credentials`, made before the kernel: each field resolves to the route's brokered handle. */
  readonly handle: CredentialHandle;
  /** The run's model client, which delegates to the route's client once it is built. */
  readonly client: ModelClient;
  /** The route base, once the route is built. */
  base(): string;
  /** The scope's MAC key, for the run's request key, once `admit` has read it. */
  key(): Uint8Array | undefined;
  /** After the header: the grants, the model placement's bindings, `load`, `bind` and `mint`, then the route. */
  admit(
    writer: RunWriter,
    authority: () => Promise<RunAuthority | undefined>,
    settle: (bound: Result<RecordRef, Refusal>) => void,
  ): Promise<Result<void, Refusal>>;
  /** The header was refused, or the start failed: nothing the client queued commits. */
  abandon(): void;
  close(): Promise<void>;
}

/** Connects run `run`'s broker over the composition's sidecar and fingerprints the granted secrets. */
export async function connectRunBroker(
  inputs: RunBrokerInputs,
): Promise<Result<RunBroker, Refusal | readonly Issue[]>> {
  const { run, composition } = inputs;
  const placement = `model-${run.run}`;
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
  const connected = await composition.egress(
    restart ? { restarts: restart.restarts, counter: restart.counter } : {},
    {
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
  const registered = await broker.fingerprints(inputs.secrets);
  if (!registered.ok) {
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
  const handle = {
    get kind() {
      return route().credentials.kind;
    },
    get route() {
      return route().credentials.route;
    },
    get baseUrl() {
      return route().credentials.baseUrl;
    },
    get headers() {
      return route().credentials.headers;
    },
  } as unknown as CredentialHandle;
  const client: ModelClient = {
    capabilities: (model, options) => route().client.capabilities(model, options),
    estimate: (request) => route().client.estimate(request),
    stream: (request, call, options) => route().client.stream(request, call, options),
  };
  const refused = (r: Refusal): Result<void, Refusal> => err(r);
  return ok({
    checks: [fingerprintCheck(registered.value)],
    handle,
    client,
    base: () => built?.credentials.baseUrl ?? "",
    key: () => mac,
    async admit(w, authority, settle) {
      // The grants: authority's header promise settles with the committed record, read back as the kernel reads it.
      let bound: RecordRef | undefined;
      for await (const e of inputs.reader.events(run, { kinds: [GRANTS_BOUND] })) {
        bound ??= { stream: { kind: "run", ref: run }, seq: e.seq, hash: e.hash } as RecordRef;
      }
      settle(
        bound
          ? ok(bound)
          : err(refusal("ledger_unavailable", "the committed grants record was not read back")),
      );
      const granted = await authority();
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
      const policy = modelRoutePolicy(placement, view.digest);
      const compiled = policy.ok ? compileBindings(grants, policy.value) : policy;
      if (!compiled.ok) {
        return refused(compiled.error);
      }
      const loaded = await broker.load({ id: placement }, compiled.value.policy);
      if (!loaded.ok) {
        return refused(loaded.error);
      }
      const bind = await broker.bind(compiled.value.bindings);
      if (!bind.ok) {
        return refused(bind.error);
      }
      const minted = await broker.mint({
        id: placement,
        run,
        expiresAt: new Date(inputs.now() + MINT_TTL_MS).toISOString(),
      });
      if (!minted.ok) {
        return refused(minted.error);
      }
      const made = composition.model({ ...inputs.route, credentials: minted.value });
      if (!made.ok) {
        return refused(made.error);
      }
      built = made.value;
      return ok(undefined);
    },
    abandon: () => shut(new RangeError("the run's header was not admitted")),
    async close() {
      shut(new RangeError("the run's broker is closed"));
      await broker.close();
    },
  });
}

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
