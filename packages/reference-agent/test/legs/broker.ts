// T100c's broker binding (A3; ADR-396): `testkit`'s `JobBroker` bound to T94a's custody and broker
// sidecar (SD-182; ADR-297) through its public surface.
// - `hold` starts the sidecar with the job's credentials imported, so they are held in the child, and
//   connects the broker client on the leg's listener. It compiles the job's grants over its policy,
//   binds them, loads the placement and mints its `PlacementCredentials`.
// - `openJobChildren` then merges the minted names after the job's allowlist and records them as
//   `credentialNames`, names only. FIX.5 mints `HENIOCHOS_ROUTE_<N>_BASE_URL` and
//   `HENIOCHOS_ROUTE_<N>_KEY`, and `HTTPS_PROXY` on a loopback listener (ADR-388).
// - `openLegChildren` refuses a plan whose `childEnvNames` names a minted name, `env_name_conflict`,
//   also where the environment object holds no value under it for `testkit`'s own merge to refuse.
import { contracts, type contractsAuthority, egress, startCustodySidecar } from "@heniochos/sdk";
import {
  type JobBroker,
  type JobChildren,
  type JobChildrenDeps,
  type JobPlan,
  openJobChildren,
} from "@heniochos/testkit";

/** What `hold` needs of a started sidecar: its channel, and how to stop it. */
export interface LegSidecar {
  readonly channel: egress.BrokerChannel;
  stop(): Promise<void>;
}
export interface LegBrokerDeps {
  /** Starts the sidecar holding `imported`: T94a's `startCustodySidecar` by default. */
  readonly start?: (o: {
    readonly imported: ReadonlyMap<string, string>;
  }) => Promise<contracts.Result<LegSidecar, contracts.Refusal>>;
  /** The broker's listener: a Unix socket at the path the leg names, or the loopback. */
  readonly listen: NonNullable<egress.BrokerStart["listen"]>;
  readonly client: egress.BrokerClientDeps;
  readonly grants: readonly egress.SecretUseGrant[];
  readonly policy: contractsAuthority.EgressPolicy;
  readonly placement: {
    readonly id: string;
    readonly run: contracts.RunRef;
    readonly expiresAt: string;
  };
}
export interface LegBroker extends JobBroker {
  /** The names the broker minted at `hold`, none before it. */
  minted(): readonly string[];
  /** Closes the broker client, then stops the sidecar. */
  close(): Promise<void>;
}

const valueOf = <T>(r: contracts.Result<T, contracts.Refusal>): T => {
  if (!r.ok) {
    throw new contracts.RefusedError("reference-agent", r.error);
  }
  return r.value;
};

/** The job's broker over the sidecar; a refusal on the way to `mint` is thrown as `RefusedError`. */
export function legBroker(deps: LegBrokerDeps): LegBroker {
  let minted: readonly string[] = [];
  const open: (() => Promise<void>)[] = [];
  return {
    minted: () => minted,
    async hold(credentials) {
      const start = deps.start ?? startCustodySidecar;
      const sidecar = valueOf(await start({ imported: credentials }));
      open.push(() => sidecar.stop());
      const listen = { listen: deps.listen };
      const handle = valueOf(await egress.connectBroker(sidecar.channel, listen, deps.client));
      open.unshift(() => handle.close());
      const compiled = valueOf(egress.compileBindings(deps.grants, deps.policy));
      valueOf(await handle.bind(compiled.bindings));
      const { id } = deps.placement;
      // The loaded policy names the placement it is loaded for, as egress's own cases load it.
      const placement = id as contractsAuthority.EgressPolicy["placement"];
      valueOf(await handle.load({ id }, { ...compiled.policy, placement }));
      const placed = valueOf(await handle.mint(deps.placement));
      minted = Object.keys(placed.env).sort();
      return placed;
    },
    async close() {
      for (const close of open.splice(0)) {
        await close();
      }
    },
  };
}

/** `openJobChildren` over the bound broker, refusing a plan that names a minted name. */
export async function openLegChildren(
  plan: JobPlan,
  deps: JobChildrenDeps & { readonly broker: LegBroker },
): Promise<JobChildren | contracts.Refusal> {
  try {
    const opened = await openJobChildren(plan, deps);
    const clash = plan.childEnvNames.find((name) => deps.broker.minted().includes(name));
    if ("code" in opened || clash === undefined) {
      return opened;
    }
    const why = `${clash} is a name the broker mints for the job's children`;
    return contracts.refusal("env_name_conflict", why, ["plan", "childEnvNames", clash]);
  } catch (e) {
    if (e instanceof contracts.RefusedError) {
      return e.refusal;
    }
    throw e;
  }
}
