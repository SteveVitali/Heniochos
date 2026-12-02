/**
 * The composed engine's data governance and erasure (T94l; ADR-325; D-T71-6, D-T83-3, D-T50-4's
 * `erasureBody` clause; REQ-DX-110 as a part). The engine plane builds both once, at the engine role's
 * start, over the started store:
 * - T71's `createGovernance`, destroying each scope's keys through custody's port for that scope, the
 *   one its writer and reads hold (ADR-311 decision 4); `ledger.erasure.applied` built by keystore's
 *   `erasureAppliedBody`; `stop`, the held handle's cancel, a run this engine does not drive being left
 *   to its lease; `release`, the engine's one release authority's `covers`; and no `authorize`, which is
 *   T94m's, so every policy change is refused. Each call that reads, copies or destroys a scope's content
 *   retires the ports of the scopes it opened afterwards, unless a driven run holds them;
 * - T83's `createEraseCoordinator` over it: `authorize` over the engine's guarded identity, the session
 *   current in the host's identity records and the principal owning every scope by the owner index;
 *   `compute`, the run's sandbox fence over its recorded placements, `none` only for a run that placed
 *   none; and `destinations`, the configured export destinations.
 * At C0 no principal session carries `data.erase`, which the closed method registry does not register
 * (worker ruling 1 for T94l), so the host's identity refuses every erase before any record.
 */
import {
  type CallOptions,
  type Clock,
  type IdSource,
  type RunRef,
  type StoreScope,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";
import type { ComputeFence, HolderGeneration } from "@heniochos/contracts/compute";
import type { ContentReleaseAuthority, LocalIdentity } from "@heniochos/authority";
import type { KernelRunHandle } from "@heniochos/kernel";
import { erasureAppliedBody } from "@heniochos/keystore";
import {
  type ComputeStop,
  type EraseAuthorize,
  type EraseCoordinator,
  type Governance,
  type RunLedger,
  createEraseCoordinator,
  createGovernance,
  erasureScopeId,
} from "@heniochos/ledger";
import { SANDBOX_REASONS } from "@heniochos/sandbox";
import { type ExportDestination, scopesOf } from "./engine-content.js";
import type { CustodyStart } from "./roles.js";

/** A fence's deadline for one holder's compute stop. */
const STOP_MS = 30_000;
/** What the engine plane builds governance and erasure over. */
export interface GovernanceInputs {
  readonly scope: StoreScope;
  readonly ledger: RunLedger;
  readonly custody: Pick<CustodyStart, "scoped">;
  /** The engine's guarded identity: a closed session is refused before the host's identity is asked. */
  readonly identity: Pick<LocalIdentity, "authorize" | "records">;
  /** The owner index: each run's erasure scope to its principal. */
  readonly owners: ReadonlyMap<string, string>;
  /** The run host's handle of a run this engine drives. */
  held(run: RunRef): KernelRunHandle | undefined;
  /** A run's sandbox fence, kept from its start by the engine (`StartedRun.fence`). */
  fence(run: RunRef): ComputeFence | undefined;
  readonly release: Pick<ContentReleaseAuthority, "covers">;
  readonly exports: readonly ExportDestination[];
  /** Retires each scope's content port, but one a driven run holds; called inside `serially`. */
  retire(scopes: readonly ErasureScopeRef[]): Promise<void>;
  /** The engine's one order of governance calls and port retirements. */
  serially<T>(call: () => Promise<T>): Promise<T>;
  readonly clock?: Clock;
  readonly ids?: IdSource;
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
  const base = createGovernance(ledger, {
    keystore: (s) => i.custody.scoped(s),
    erasureBody: erasureAppliedBody,
    stop: (run) =>
      void i
        .held(run)
        ?.cancel("erasure requested", "operator")
        .catch(() => undefined),
    release: { covers: (ref, to) => i.release.covers(ref, to) },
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
    quiesce: (q, o) =>
      retiring(
        () => base.quiesce(q, o),
        () => [q.scope],
      ),
    erase: (q, o) =>
      retiring(
        () => base.erase(q, o),
        (r) => [
          q.scope,
          ...(r?.ok && r.value.kind === "erased" ? r.value.erased.map((x) => x.scope) : []),
        ],
      ),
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
  const authorize: EraseAuthorize = async ({ session, action, scopes }) => {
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
