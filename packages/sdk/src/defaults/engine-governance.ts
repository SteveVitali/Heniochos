/**
 * The composed engine's data governance and erasure (T94l; ADR-325; D-T71-6, D-T83-3, D-T50-4's
 * `erasureBody` clause; REQ-DX-110 as a part). The engine plane builds both once, at the engine role's
 * start, over the started store:
 * - T71's `createGovernance`, destroying each scope's keys through custody's port for that scope, the
 *   one its writer and reads hold (ADR-311 decision 4); `ledger.erasure.applied` built by keystore's
 *   `erasureAppliedBody`; `stop`, the held handle's cancel, a run this engine does not drive being left
 *   to its lease; `release`'s `covers` answering false, so a content-bearing export stays refused
 *   `release_required` (form (a), T94n.9; ADR-363); and `authorize` for `data.policy` (T94m.3; ADR-334).
 *   Each call that reads, copies or destroys a scope's content retires the ports of the scopes it opened
 *   afterwards, unless a driven run holds them. An erase first stops every plaintext export naming its
 *   scope, outside the engine's order, and waits for any handoff in flight (T94n.9);
 * - T83's `createEraseCoordinator` over it: `authorize` for `data.erase`; `compute`, the run's sandbox
 *   fence over its recorded placements, `none` only for a run that placed none; and `destinations`, the
 *   configured export destinations.
 * Both ask one `authorize` over the engine's guarded identity: the action as its method, the session
 * current in the host's identity records, and the principal owning every scope by the owner index.
 * A restored store in recovery hold, given its restore sources, binds governance's restore ports:
 * custody's restore through the recorder's port, so its fact commits before the generation answers,
 * and the host's fence and journal answers. The hold and its release join the engine's one order.
 * At C0 no principal session carries `data.erase` or `data.policy`, which the closed method registry
 * does not register (worker ruling 1 for T94l), so the host's identity refuses every erase and policy
 * change, a restored store's recovery hold and its release among them, before any record.
 */
import {
  type CallOptions,
  type Clock,
  type IdSource,
  type Refusal,
  type Result,
  type RunRef,
  type StoreScope,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ErasureScopeRef, PrincipalAuthSession } from "@heniochos/contracts/authority";
import type { ComputeFence, HolderGeneration } from "@heniochos/contracts/compute";
import type { LocalIdentity } from "@heniochos/authority";
import type { KernelRunHandle } from "@heniochos/kernel";
import { erasureAppliedBody } from "@heniochos/keystore";
import {
  type ComputeStop,
  type EraseCoordinator,
  type Governance,
  type RestorePorts,
  type RunLedger,
  createEraseCoordinator,
  createGovernance,
  erasureScopeId,
} from "@heniochos/ledger";
import { SANDBOX_REASONS } from "@heniochos/sandbox";
import { type ExportDestination, scopesOf } from "./engine-content.js";
import type { CustodyStart } from "./roles.js";
import type { EngineDisclosures } from "./run-disclosure.js";

/** A fence's deadline for one holder's compute stop. */
const STOP_MS = 30_000;
/**
 * A restored store's restore sources (T94m.3; ADR-334; D-T84-5): what governance's restore ports read
 * when the started store is a restored one in recovery hold. A production host leaves them unset.
 */
export interface RestoreSources extends Pick<RestorePorts, "source" | "journal"> {
  /** The keystore backup custody's restore reads, as an absolute path; it is never recorded. */
  readonly keys: string;
}
/** What the engine plane builds governance and erasure over. */
export interface GovernanceInputs {
  readonly scope: StoreScope;
  readonly ledger: RunLedger;
  /** Custody's per-scope ports, and its start's port, through which a restore is recorded (ADR-329). */
  readonly custody: Pick<CustodyStart, "scoped" | "keystore">;
  /** The engine's guarded identity: a closed session is refused before the host's identity is asked. */
  readonly identity: Pick<LocalIdentity, "authorize" | "records">;
  /** The owner index: each run's erasure scope to its principal. */
  readonly owners: ReadonlyMap<string, string>;
  /** The run host's handle of a run this engine drives. */
  held(run: RunRef): KernelRunHandle | undefined;
  /** A run's sandbox fence, kept from its start by the engine (`StartedRun.fence`). */
  fence(run: RunRef): ComputeFence | undefined;
  /** The engine's live disclosures, which an erase stops before anything is destroyed (T94n.9). */
  readonly disclosures: Pick<EngineDisclosures, "erase">;
  readonly exports: readonly ExportDestination[];
  /** Retires each scope's content port, but one a driven run holds; called inside `serially`. */
  retire(scopes: readonly ErasureScopeRef[]): Promise<void>;
  /** The engine's one order of governance calls and port retirements. */
  serially<T>(call: () => Promise<T>): Promise<T>;
  readonly clock?: Clock;
  readonly ids?: IdSource;
  /** A restored store's restore sources; none by default, so `holdRestored` answers `seam_missing`. */
  readonly restore?: RestoreSources;
}
/** The governance module and the erase coordinator the composition exposes (deliverable 6). */
export interface EngineGovernance {
  readonly governance: Governance;
  readonly erasure: EraseCoordinator;
}

/** A run's recorded placements and the holder generation its first one was created at. */
async function placementsOf(ledger: RunLedger, run: RunRef) {
  const placements: string[] = [];
  let previous: HolderGeneration | undefined;
  for await (const e of ledger.reader.events(run, { kinds: ["sandbox.session.created"] })) {
    const p = e.payload as { reference?: { placement: string; fence: HolderGeneration } };
    const r = (p.reference ?? p) as { placement: string; fence: HolderGeneration };
    placements.push(r.placement);
    previous ??= r.fence;
  }
  return { placements, previous };
}

/** Builds the engine's governance module and erase coordinator over the started store (deliverables 4 and 5). */
export function engineGovernance(i: GovernanceInputs): EngineGovernance {
  const { ledger, scope } = i;
  /** Current authority for the erase coordinator (T94l) or a policy change (T94m.3), its action asked as the method. */
  const authorize = async (q: {
    readonly session: PrincipalAuthSession;
    readonly action: "content.export" | "data.erase" | "data.policy";
    readonly scopes: readonly ErasureScopeRef[];
  }): Promise<Result<{ readonly principal: string }, Refusal>> => {
    const { session, action, scopes } = q;
    const asked = i.identity.authorize(session, { method: action, action });
    if (!asked.ok) {
      return asked;
    }
    const principal = asked.value.subject.principal as string;
    const current = i.identity.records().some((x) => {
      const r = x as { kind: string; id: string; status: string; generation?: number };
      return (
        r.kind === "session" &&
        r.id === asked.value.session &&
        r.status === "active" &&
        r.generation === session.generation
      );
    });
    if (!current) {
      return err(refusal("forbidden", "the auth session is not current", ["session"]));
    }
    const owned = scopes.every(
      (s) =>
        s.scope.store === scope.store &&
        s.scope.storeEpoch === scope.storeEpoch &&
        i.owners.get(s.erasureScope) === principal,
    );
    return owned
      ? ok({ principal })
      : err(refusal("forbidden", "the principal owns every scope it acts on", ["scopes"]));
  };
  // Bound only on a restored store in hold given its sources, so a fresh store's governance is unchanged.
  const sources = i.restore;
  const restore: RestorePorts | undefined =
    sources && ledger.describe().recoveryHold
      ? {
          // Custody's restore, which regenerates the masters, through the recorder: fact, then answer.
          credentials: async (_installation, options) => {
            const r = await i.custody.keystore.backup.restore(sources.keys, options);
            return r.kind === "restored" ? ok({ generation: r.generation }) : err(r);
          },
          source: (options) => sources.source(options),
          journal: (options) => sources.journal(options),
        }
      : undefined;
  const base = createGovernance(ledger, {
    keystore: (s) => i.custody.scoped(s),
    erasureBody: erasureAppliedBody,
    stop: (run) =>
      void i
        .held(run)
        ?.cancel("erasure requested", "operator")
        .catch(() => undefined),
    // Form (a) (T94n.9; ADR-363): the bundle would carry plaintext with no disclosure reservation.
    release: { covers: () => false },
    authorize,
    ...(restore ? { restore } : {}),
    ...(i.clock ? { clock: i.clock } : {}),
    ...(i.ids ? { ids: i.ids } : {}),
  });
  /** Runs `call` in the engine's order, then retires the ports of the scopes `opened` names, whatever it answered. */
  const retiring = <T>(
    call: () => Promise<T>,
    opened: (r: T | undefined) => Promise<readonly ErasureScopeRef[]> | readonly ErasureScopeRef[],
  ): Promise<T> =>
    i.serially(async () => {
      let answer: T | undefined;
      try {
        answer = await call();
        return answer;
      } finally {
        await i.retire(await opened(answer));
      }
    });
  const governance: Governance = {
    ...base,
    holdRestored: (q, o) => i.serially(() => base.holdRestored(q, o)),
    releaseHold: (q, o) => i.serially(() => base.releaseHold(q, o)),
    quiesce: (q, o) =>
      retiring(
        () => base.quiesce(q, o),
        () => [q.scope],
      ),
    async erase(q, o) {
      // Outside the order: a release's decrypt retires inside it, so a revoke awaited there could wait for good.
      await i.disclosures.erase([q.scope]);
      return retiring(
        () => base.erase(q, o),
        (r) => [
          q.scope,
          ...(r?.ok && r.value.kind === "erased" ? r.value.erased.map((x) => x.scope) : []),
        ],
      );
    },
    redact: (q) =>
      retiring(
        () => base.redact(q),
        () => scopesOf([q.ref]),
      ),
    copy: (refs, to, record) =>
      retiring(
        () => base.copy(refs, to, record),
        () => [...scopesOf(refs), { scope, erasureScope: erasureScopeId(to) } as ErasureScopeRef],
      ),
    exportRuns: (q) =>
      retiring(
        () => base.exportRuns(q),
        async (r) => [
          ...(await Promise.all(q.runs.map((run) => ledger.reader.erasureScope(run)))),
          ...(r?.ok ? scopesOf(r.value.content.map((c) => c.ref)) : []),
        ],
      ),
  };

  const compute: ComputeStop = async ({ run, holder }, options?: CallOptions) => {
    const { placements, previous } = await placementsOf(ledger, run);
    if (placements.length === 0) {
      return { kind: "none" };
    }
    const fence = i.fence(run);
    // A run this engine never drove has no fence here: its stop is unobserved (ADR-325, REC.2).
    if (!fence) {
      return {
        kind: "unsupported",
        reason: { schema: { ...SANDBOX_REASONS }, code: "backend_unreachable" },
      };
    }
    const deadline = new Date((i.clock?.now() ?? Date.now()) + STOP_MS).toISOString();
    const target = { run, placements, deadline } as unknown as Parameters<ComputeFence["stop"]>[1];
    return fence.stop(previous ?? ({ holder, generation: 0 } as HolderGeneration), target, options);
  };
  const erasure = createEraseCoordinator(ledger, governance, {
    authorize,
    compute,
    destinations: i.exports.map((d) => ({
      kind: "destination",
      id: d.id,
      erase: d.erase ?? (() => Promise.resolve({ outcome: "unsupported" })),
    })),
  });
  return { governance, erasure };
}
