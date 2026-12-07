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
 * which has no origin, it is answered by the `request` dependency.
 * T94n.4c (ADR-351): that dependency is the model route's request check. Each credentialed model request
 * is decided in the recorder's hook (`request`) and recorded on the run's writer before it is sent; a
 * permit is kept by the sent body's digest only once its record has committed, and deciding an attempt
 * retires every unused earlier attempt of its call. A consult takes the kept decision for its digest
 * before any wait, and is permitted only when `RunFlow`'s request check passes over its call's own fact,
 * consuming the authorization.
 */
import {
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type JsonValue,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
  RequestAuthorization,
  RevalidationRequest,
  Revalidator,
} from "@heniochos/contracts/authority";
import type { DecisionDrafts, EventDraft, LedgerReader, RunWriter } from "@heniochos/contracts/run";
import type { RequestDecisions, RequestSubject } from "@heniochos/authority";
import type { RunLedger } from "@heniochos/ledger";
import {
  type EgressDecider,
  type EgressRequestFacts,
  type SecretUseDeciderDeps,
  createSecretUseDecider,
  secretUseEffect,
} from "@heniochos/egress";
import type { ModelRouteCredential } from "./run-broker.js";
import type { RequestCheck } from "./run-flow.js";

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
  /**
   * The binding's `secret.use` scope and the run's secret-use check (ADR-326), and the model route's
   * request check's three members, each required (T94n.4c; ADR-351). Without `use` a credentialed consult
   * is denied and `request` refuses every model request.
   */
  readonly use?: Pick<SecretUseDeciderDeps, "secretUse" | "check"> & {
    /** The run's model-request decisions (`RunDecisions.requests`). */
    readonly requests: RequestDecisions;
    /** The model placement's credentialed route (`RunBroker.modelRoute()`). */
    readonly modelRoute: () => ModelRouteCredential | undefined;
    /** `RunFlow`'s request check, over the run's point and its request decisions. */
    readonly requestCheck: RequestCheck;
  };
}
/** The run's decider, its egress step of the index, and its watchers. */
export interface RunEgress {
  readonly decider: EgressDecider;
  /** The egress ask recorded latest at gate ordinal `effect`, its proposing step now. */
  presented(effect: number): ProposedEffect | undefined;
  /** Settles once every watcher of an egress approval has ended. */
  idle(): Promise<void>;
  /**
   * Decides call `call`'s attempt `attempt` on the credentialed model route, in the recorder's hook
   * (T94n.4c; ADR-351): the decision is recorded on the run's writer, and only a permit whose record
   * committed is kept, by `digest`, the sent body's plain `sha256`. A refusal is the request's, so it
   * is never sent. A run whose model route holds no binding decides nothing.
   */
  request(
    call: number,
    attempt: number,
    digest: string,
    body: ContentRef,
  ): Promise<Result<void, Refusal>>;
}
/** A kept model-request permit: the subject it was decided for and its authorization. */
interface Kept {
  readonly subject: RequestSubject;
  readonly authorization: RequestAuthorization;
}

const fail = (code: string, reason: string): never => {
  throw new RefusedError("sdk", refusal(code, reason));
};

export function runEgress(inputs: RunEgressInputs): RunEgress {
  const { run, use } = inputs;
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
  // The model route's kept permits, by the sent body's digest; the table dies with the run.
  const kept = new Map<string, Kept>();
  const retire = (k: Kept | undefined) => void (k && use?.requests.consume(k.authorization));
  /** A consult with no origin (T94n.4c; ADR-351): its digest's kept decision, checked over its call's own fact. */
  const request: NonNullable<SecretUseDeciderDeps["request"]> = async (consult) => {
    // Taken before any wait, so a second or concurrent consult of the digest finds nothing.
    const taken = kept.get(consult.digest);
    kept.delete(consult.digest);
    const isModelPlacement = use?.modelRoute()?.placement === consult.facts.placement;
    const secret = use?.secretUse(consult.binding, consult.facts)?.name;
    if (!use || !taken || !isModelPlacement || secret === undefined) {
      return { verdict: "deny" };
    }
    const destination = `${consult.facts.host}:${String(consult.facts.port)}`;
    const { call, attempt, requirement } = taken.subject;
    const checked = await use.requestCheck({
      authorization: taken.authorization,
      // The binding and digest are the consult's own; only the call, attempt and requirement are kept.
      subject: {
        call,
        attempt,
        requirement,
        binding: consult.binding,
        digest: consult.digest as Digest,
      },
      generation: consult.context.generation,
      at: consult.context.evaluatedAt,
      route: { secret, destination, recipient: destination },
    });
    return checked.verdict === "permit" && use.requests.consume(taken.authorization)
      ? { verdict: "permit", authorization: taken.authorization }
      : { verdict: "deny" };
  };
  const decider = EGRESS_BUILD.decider({
    point,
    context: inputs.context,
    content: inputs.content,
    record,
    binding: (facts) => inputs.binding(facts),
    secretUse: (binding, facts) => use?.secretUse(binding, facts),
    check: (u) => use?.check(u) ?? Promise.resolve({ verdict: "deny" }),
    ...(use ? { request } : {}),
  });
  return {
    decider,
    presented: (n) => asked.get(n),
    async idle() {
      while (watching.size > 0) {
        await Promise.all([...watching]);
      }
    },
    async request(call, attempt, digest, body) {
      if (!use) {
        return err(refusal("not_admitted", "the run's model route has no request check"));
      }
      const route = use.modelRoute();
      if (!route) {
        return ok(undefined);
      }
      try {
        // Deciding an attempt retires every unused earlier attempt of its call, whatever its digest.
        for (const [d, k] of kept) {
          if (k.subject.call === call && k.subject.attempt < attempt) {
            kept.delete(d);
            retire(k);
          }
        }
        const subject: RequestSubject = {
          call,
          attempt,
          digest: digest as Digest,
          body,
          binding: route.binding,
          requirement: { kind: "secret.use", scope: route.scope } as RequestSubject["requirement"],
        };
        const context = inputs.context();
        const decision = use.requests.decide(subject, context);
        const drafts = use.requests.drafts(decision, subject, context);
        if (drafts.length === 0) {
          return err(refusal("decision_unrecorded", "the point drafted no record for the request"));
        }
        const writer =
          inputs.writer() ??
          fail("not_admitted", "the run's writer is handed over before a request");
        await writer.append(drafts);
        if (decision.verdict !== "permit") {
          return err(refusal(decision.code, "the model request is denied"));
        }
        retire(kept.get(digest));
        kept.set(digest, { subject, authorization: decision.authorization });
        return ok(undefined);
      } catch (e) {
        return err(
          e instanceof RefusedError
            ? e.refusal
            : refusal("decision_unrecorded", "the request's decision did not commit"),
        );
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
