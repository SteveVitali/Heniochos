/**
 * The broker's decider and the egress ask on the composed run (T94j.1 deliverables 1 and 2; D-T59-5's
 * decider clause; REQ-SEC-420, REQ-SEC-421; ADR-318). Built in `buildRun`, so a start and a resume
 * both bind it, late, on the run's broker connection:
 * - the decider is `egress`' `createSecretUseDecider` over `runDecisions`' point (its requirements capture),
 *   the run-only decision context, the run's content port, and a `record` that commits the point's
 *   drafts for the decision on the run's writer, scoped to the origin's gate ordinal, before the verdict
 *   returns; the context each decision was made under is kept by the point's wrapping `decide`;
 * - an ask's effect becomes its ordinal's latest proposing step (the egress step of the run's index),
 *   and is rebuilt from the record through the same builder the decider is built with;
 * - with no approval route, the run's revalidator settles the ask's typed system denial at once; with
 *   one, the approved answer is read on the store's commit notifications, stage B is called through the
 *   run's one continuation, and the version that carries B's grant is pushed to the broker.
 * T94l.1 (ADR-326) replaces both builders in `EGRESS_BUILD`: a credentialed miss's effect requires its
 * binding's `secret.use` beside `net.connect`, and its permit passes the run's secret-use check first.
 * T94n.4 (ADR-346): a permitted route's credential consult reaches the same decider. From the `exec`
 * placement it is decided and checked as a `secret.use` effect for its origin; from the model placement,
 * which has no origin, it is answered by the `request` dependency, `modelRouteStandIn` until T94n.4b.
 */
import {
  type ContentRef,
  type EventEnvelope,
  type JsonValue,
  RefusedError,
  type RunRef,
  refusal,
} from "@heniochos/contracts";
import type {
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
  RevalidationRequest,
  Revalidator,
} from "@heniochos/contracts/authority";
import type { DecisionDrafts, EventDraft, LedgerReader, RunWriter } from "@heniochos/contracts/run";
import type { RunLedger } from "@heniochos/ledger";
import {
  type EgressDecider,
  type EgressRequestFacts,
  type SecretUseDeciderDeps,
  createSecretUseDecider,
  secretUseEffect,
} from "@heniochos/egress";

const RESOLVED = "authority.approval.resolved";
/** The egress builder, one value beside the decider it is built with: the rebuild calls it, so a later insert replaces both in one place. */
export const EGRESS_BUILD = Object.freeze({
  decider: createSecretUseDecider,
  effect: secretUseEffect,
});

/** What one run's decider and egress asks read, each current at the call. */
export interface RunEgressInputs {
  readonly run: RunRef;
  /** `runDecisions`' point, whose wrapping `decide` captures an asked effect's requirements (ADR-316). */
  readonly point: DecisionPoint;
  readonly drafts: DecisionDrafts;
  /** The run-only decision context (`runContext`), read on the host clock at each miss. */
  readonly context: () => DecisionContext;
  /** The run's content port: stores the miss's normalized arguments in its erasure scope. */
  readonly content: (value: JsonValue) => Promise<ContentRef>;
  readonly writer: () => RunWriter | undefined;
  readonly reader: Pick<LedgerReader, "events">;
  /** Whether an approval route serves the run now. */
  readonly channel: () => boolean;
  readonly revalidator: () => Revalidator | undefined;
  /** Stage B for an approved egress approval, through the run's one continuation (no use follows it). */
  readonly issue: (approval: string) => Promise<void>;
  /** Pushes the run's current compiled version to the dispatch holding the placement, if one does. */
  readonly push: () => Promise<unknown>;
  /** The store's next commit notification for the run's stream. */
  readonly wake: (o?: { readonly signal?: AbortSignal }) => Promise<void>;
  /** The credential binding the placement's loaded policy pairs with a permitted destination. */
  readonly binding: (facts: EgressRequestFacts) => string | undefined;
  /** The binding's `secret.use` scope, the run's secret-use check (ADR-326) and the model route's request answer (ADR-346); without them a credentialed consult is denied. */
  readonly use?: Pick<SecretUseDeciderDeps, "secretUse" | "check" | "request">;
}
/** The run's decider, its egress step of the index, and its watchers. */
export interface RunEgress {
  readonly decider: EgressDecider;
  /** The egress ask recorded latest at gate ordinal `effect`, its proposing step now. */
  presented(effect: number): ProposedEffect | undefined;
  /** Settles once every watcher of an egress approval has ended. */
  idle(): Promise<void>;
}

/**
 * A listed interim stand-in (T94n.4 worker ruling 1, point 5; ADR-346), removed by T94n.4b: the decider's
 * `request` dependency, which permits a credential consult with no origin only when its binding is
 * `model`'s, the model placement's route binding, and denies any other. It records and mints nothing:
 * the model route's injection stays unchecked, as it landed (ADR-326 decision 10; D-T94l.1-1 reading
 * (5)), now reached through the consult, and no route that injected nothing before injects now.
 */
export function modelRouteStandIn(
  model: () => string | undefined,
): NonNullable<SecretUseDeciderDeps["request"]> {
  return async ({ binding }) => ({ verdict: binding === model() ? "permit" : "deny" });
}

const fail = (code: string, reason: string): never => {
  throw new RefusedError("sdk", refusal(code, reason));
};

export function runEgress(inputs: RunEgressInputs): RunEgress {
  const { run } = inputs;
  const contexts = new WeakMap<ProposedEffect, DecisionContext>();
  const asked = new Map<number, ProposedEffect>();
  const watching = new Set<Promise<void>>();
  const point: DecisionPoint = {
    ...inputs.point,
    decide: (effect, context, options) => (
      contexts.set(effect, context),
      inputs.point.decide(effect, context, options)
    ),
  };
  /** The approval's committed resolution, if any. */
  const resolutionOf = async (approval: string): Promise<string | undefined> => {
    for await (const e of inputs.reader.events(run, { kinds: [RESOLVED] })) {
      const p = e.payload as { approval?: unknown; resolution?: string } | null;
      if (p?.approval === approval) {
        return p.resolution ?? "denied";
      }
    }
    return undefined;
  };
  /** Waits for the approval's resolution; an approved one is issued by stage B, then its version pushed. */
  async function watch(approval: string): Promise<void> {
    for (;;) {
      const stop = new AbortController();
      const woke = inputs.wake({ signal: stop.signal });
      const resolution = await resolutionOf(approval);
      if (resolution !== undefined) {
        stop.abort();
        if (resolution === "approved") {
          await inputs.issue(approval);
          await inputs.push();
        }
        return;
      }
      await woke;
    }
  }
  const track = (p: Promise<void>) => {
    const t = p.catch(() => undefined).finally(() => watching.delete(t));
    watching.add(t);
  };
  /** S3's decision record for the miss, on the run's writer, scoped to its origin's gate ordinal. */
  async function record(decision: Decision, effect: ProposedEffect): Promise<void> {
    const writer =
      inputs.writer() ?? fail("not_admitted", "the run's writer is handed over before any miss");
    const n = effect.effect.ordinal;
    const drafts = inputs
      .drafts(decision, effect, contexts.get(effect) ?? inputs.context())
      .map((d) => ({ ...d, scope: { ...d.scope, effect: n } }) as EventDraft);
    if (drafts.length === 0) {
      fail("decision_unrecorded", "the point drafted no record for the miss");
    }
    await writer.append(drafts);
    if (decision.verdict !== "ask") {
      return;
    }
    asked.set(n, effect);
    if (inputs.channel()) {
      return track(watch(decision.approval));
    }
    // No approval route serves the run, so nothing can answer the ask: the revalidator settles its
    // typed system denial now, as for a tool's ask (ADR-316). The origin's effect has dispatched, so
    // no gate answer follows, and the broker still answers 403 with the approval's id.
    const revalidator =
      inputs.revalidator() ?? fail("not_admitted", "the run's approvals are not built");
    await revalidator.revalidate(
      {
        purpose: "resume",
        effect: effect.effect,
        recorded: {
          kind: "pending-approval",
          approval: decision.approval,
          binding: decision.binding,
          deadline: decision.deadline,
        },
      } as RevalidationRequest,
      effect,
      inputs.context(),
    );
  }
  const decider = EGRESS_BUILD.decider({
    point,
    context: inputs.context,
    content: inputs.content,
    record,
    binding: (facts) => inputs.binding(facts),
    secretUse: (binding, facts) => inputs.use?.secretUse(binding, facts),
    check: (use) => inputs.use?.check(use) ?? Promise.resolve({ verdict: "deny" }),
    ...(inputs.use?.request ? { request: inputs.use.request } : {}),
  });
  return {
    decider,
    presented: (n) => asked.get(n),
    async idle() {
      while (watching.size > 0) {
        await Promise.all([...watching]);
      }
    },
  };
}

/** An egress ask's effect, rebuilt from its approval request through the builder: its `preview` is the miss's stored arguments. */
async function egressAskOf(
  reader: Pick<RunLedger["reader"], "content">,
  run: RunRef,
  request: { readonly effect: { readonly ordinal: number }; readonly preview: ContentRef },
): Promise<ProposedEffect | undefined> {
  const read = await reader.content(request.preview);
  const bytes = (read as { bytes?: Uint8Array }).bytes;
  if (!bytes) {
    return undefined;
  }
  const value = JSON.parse(new TextDecoder().decode(bytes)) as JsonValue;
  const origin = { run, ordinal: request.effect.ordinal } as unknown as ProposedEffect["effect"];
  return EGRESS_BUILD.effect(origin, request.preview, value);
}

/**
 * The begun calls a resume presents (T94j's resume fold; ADR-317, ADR-318), from the run's record alone,
 * keyed on the gate's ordinal: each asked call's proposing step, folded from its committed intent and
 * approval request (its arguments, preview and captured requirements), or, where the request's decision
 * is an egress one, the egress ask rebuilt through the decider's builder. In record order, so an
 * ordinal's latest proposing step wins. A permitted route's credential consult asks with no
 * `net.connect` among its decision's kinds: it is never rebuilt, so a resume leaves it unpresented
 * (T94n.4). A decision with no effect scope is passed by.
 */
export async function foldPresented(
  reader: Pick<RunLedger["reader"], "events" | "content">,
  run: RunRef,
  mediation: unknown,
): Promise<Map<number, ProposedEffect>> {
  const folded = new Map<number, ProposedEffect>();
  const intents = new Map<number, EventEnvelope>();
  // Each request with its decision's origin and kinds: the decision commits just before it in the same group.
  type Decided = { readonly origin?: unknown; readonly kinds?: unknown } | undefined;
  const asks: { readonly e: EventEnvelope; readonly decided: Decided }[] = [];
  const origins = new Map<number, Decided>();
  for await (const e of reader.events(run, {
    kinds: [
      "effects.effect.intended",
      "authority.decision.recorded",
      "authority.approval.requested",
    ],
  })) {
    const n = (e.scope as { effect?: number } | undefined)?.effect;
    if (e.kind === "effects.effect.intended" && n !== undefined) {
      intents.set(n, e as EventEnvelope);
    } else if (e.kind === "authority.decision.recorded" && n !== undefined) {
      origins.set(n, e.payload as Decided);
    } else if (e.kind === "authority.approval.requested") {
      const at = (e.payload as { effect: { ordinal: number } }).effect.ordinal;
      asks.push({ e: e as EventEnvelope, decided: origins.get(at) });
    }
  }
  for (const { e: q, decided } of asks) {
    const origin = decided?.origin;
    if (origin === "egress") {
      const kinds = Array.isArray(decided?.kinds) ? (decided.kinds as unknown[]) : [];
      if (!kinds.includes("net.connect")) {
        continue;
      }
      const rebuilt = await egressAskOf(reader, run, q.payload as never);
      if (rebuilt) {
        folded.set(rebuilt.effect.ordinal, rebuilt);
      }
      continue;
    }
    const p = q.payload as {
      readonly effect: { readonly ordinal: number };
      readonly preview: ContentRef;
      readonly requirements: ContentRef;
    };
    const n = p.effect.ordinal;
    const intent = intents.get(n)?.payload as
      | { readonly args: ContentRef; readonly delivery: { argsDigest: string; class: string } }
      | undefined;
    const read = await reader.content(p.requirements);
    const bytes = (read as { state?: string; bytes?: Uint8Array }).bytes;
    if (!intent || !bytes) {
      continue;
    }
    folded.set(n, {
      origin: origin ?? "model",
      effect: { run, ordinal: n },
      args: intent.args,
      argsDigest: intent.delivery.argsDigest,
      requirements: JSON.parse(new TextDecoder().decode(bytes)) as unknown,
      effectClass: intent.delivery.class,
      preview: p.preview,
      mediation,
    } as unknown as ProposedEffect);
  }
  return folded;
}
