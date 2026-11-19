// Fixtures for T62's mediator, revision and view tests and kit cases: the C0 local identity bootstrapped
// through a fictitious trusted host (its owner is the run's route principal, `p-1`), a mediator over
// T57's stage rig, and a "patched store copy": a reader over the same record whose approval-family
// envelopes for one approval name a prior contract revision's body schema, as HOST-04k's patched store
// does. Every id, digest, path and principal is fictitious.
import type { EventEnvelope, RecordRef, StreamRef } from "@heniochos/contracts";
import type { ProposedEffect } from "@heniochos/contracts/authority";
import type { EventSink, LedgerReader, ScopeJournal } from "@heniochos/contracts/run";
import {
  type ApprovalMediator,
  type ApprovalMediatorDeps,
  type LocalIdentity,
  bootstrapLocalIdentity,
  createApprovalMediator,
} from "@heniochos/authority";
import { effect } from "./decide-support.js";
import { type StageWorld, STAGE_DEPS, rig } from "./stage-support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
/** The prior revision's body schema a patched record names: an approval written under the v3 contract. */
export const PRIOR_SCHEMA = Object.freeze({
  id: "heniochos/approval-continuation/approval-v3@1",
  digest: H("3"),
});

/** The local identity whose owner is `p-1`; `session` is its owner's authenticated auth session. */
export function localIdentity(): { readonly identity: LocalIdentity; readonly session: unknown } {
  const ids = ["dep-m", "ten-m", "p-1", "dev-m", "s-1", "s-2", "s-3", "s-4"];
  const made = bootstrapLocalIdentity(
    {
      channel: "in-process",
      installation: H("1"),
      operator: "op-m",
      ids: () => ids.shift() ?? "none",
    },
    {
      stores: [{ store: "store-t49", storeEpoch: 0 }],
      reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
    },
  );
  if (!made.ok) {
    throw new Error(made.error.code);
  }
  const s = made.value.openAuthSession();
  if (!s.ok) {
    throw new Error(s.error.code);
  }
  return { identity: made.value, session: s.value };
}

/** Whether an envelope belongs to `approval`'s records: its request, decision or resolution. */
const ofApproval = (e: EventEnvelope, approval: string) => {
  const p = e.payload as { approval?: unknown } | null;
  return (
    p?.approval === approval ||
    (typeof p?.approval === "object" && (p.approval as { id?: unknown } | null)?.id === approval)
  );
};
/** A reader over `ledger` whose records of `approval` (of the given kinds) name `PRIOR_SCHEMA`. */
export function patchedReader(
  ledger: LedgerReader,
  approval: string,
  kinds: readonly string[] = [
    "authority.approval.requested",
    "authority.decision.recorded",
    "authority.approval.resolved",
  ],
): LedgerReader {
  return {
    scope: ledger.scope,
    head: (run, o) => ledger.head(run, o),
    get: (ref, o) => ledger.get(ref, o),
    async *events(run, o) {
      for await (const e of ledger.events(run, o)) {
        yield kinds.includes(e.kind) && ofApproval(e, approval)
          ? ({ ...e, schema: PRIOR_SCHEMA } as EventEnvelope)
          : e;
      }
    },
  };
}
/** A journal whose records of `kinds` name `PRIOR_SCHEMA`, as a patched store copy's control stream would. */
export function patchedJournal(journal: ScopeJournal, kinds: readonly string[]): ScopeJournal {
  return {
    ...journal,
    commit: (groups, o) => journal.commit(groups, o),
    head: (s: StreamRef, o) => journal.head(s, o),
    async *read(s, o) {
      for await (const e of journal.read(s, o)) {
        yield kinds.includes(e.kind) ? ({ ...e, schema: PRIOR_SCHEMA } as EventEnvelope) : e;
      }
    },
  };
}

export interface MediatorRig {
  readonly world: StageWorld;
  readonly mediator: ApprovalMediator;
  readonly identity: LocalIdentity;
  readonly session: unknown;
  readonly proposals: Map<number, ProposedEffect>;
  /** Decides `e`, records its proposing step and commits its decide group. */
  ask(e?: ProposedEffect): ReturnType<StageWorld["ask"]>;
  /** A second mediator over the same record: the state after a process loss. */
  restart(over?: Partial<ApprovalMediatorDeps>): ApprovalMediator;
}
/** A mediator over a fresh stage rig; `over` replaces any of its deps (a sink, a reader or a hold). */
export async function mediatorRig(
  over: Partial<ApprovalMediatorDeps> & { readonly wrapSink?: (s: EventSink) => EventSink } = {},
): Promise<MediatorRig> {
  const world = await rig();
  const { approver: _approver, ...stage } = STAGE_DEPS(world);
  const { identity, session } = localIdentity();
  const proposals = new Map<number, ProposedEffect>();
  const { wrapSink, ...rest } = over;
  const build = (more: Partial<ApprovalMediatorDeps> = {}) => {
    const m = createApprovalMediator({
      ...stage,
      ...(wrapSink ? { sink: wrapSink(stage.sink) } : {}),
      identity,
      proposed: (n) => proposals.get(n),
      ...rest,
      ...more,
    });
    if (!m.ok) {
      throw new Error(m.error.code);
    }
    return m.value;
  };
  let n = 0;
  return {
    world,
    mediator: build(),
    identity,
    session,
    proposals,
    async ask(e = readAt((n += 1))) {
      proposals.set(e.effect.ordinal, e);
      return world.ask(e);
    },
    restart: build,
  };
}
/** An observe read of `/fixture/data/a.txt` as effect `n`, which run-1's ask grant over `/fixture/data/**` asks for. */
export const readAt = (n: number, path = "/fixture/data/a.txt") =>
  effect(
    [{ kind: "fs.read", scope: { paths: { include: [path], except: [] } } } as never],
    "observe",
    n,
  );
/** A record reference's sequence number, for asserting order. */
export const seqOf = (r: RecordRef) => (r as unknown as { seq: number }).seq;
