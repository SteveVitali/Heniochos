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
 * outside `src/`) under the spawn-environment contract.
 */
import { fork } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { type ContentRef, type Digest, type JsonValue, type Refusal, type Result, digest, err, ok, refusal, unwrap } from "@heniochos/contracts";
import type { Decision, DecisionContext, DecisionPoint, EgressPolicy, ProposedEffect } from "@heniochos/contracts/authority";
import type { EgressEnforcementReport, EgressJournalGapBody, EgressRequestDecidedBody } from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import { BROKER_CHANNEL, type BrokerChannel, type BrokerEndpoint, type BrokerObservation, type BrokerRequest, type EgressRequestFacts, type EgressVerdict } from "./broker.js";
import { EGRESS_BASES, type EgressBasis, checkPolicy } from "./policy.js";
import { brokerLifecycleDraft, journalGapDraft, policyLoadedDraft, requestDecidedDraft } from "./records.js";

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
const MEDIATION = Object.freeze({ origin: "mediated", detectedBy: "host-observed", missing: [], placement: "workload", coverage: [], completeness: "complete" }) as unknown as ProposedEffect["mediation"];

/** The `EgressDecider` (REQ-SEC-421): `ProposedEffect{origin:'egress', requires:[net.connect{…}]}` from normalized fields only, recorded before the verdict; any fault denies. */
export function createEgressDecider(deps: EgressDeciderDeps): EgressDecider {
  return {
    async decide(facts) {
      if (facts.origin === undefined) return { verdict: "deny", basis: "default_deny" };
      try {
        const context = deps.context();
        const origin = { run: context.run, ordinal: facts.origin } as ProposedEffect["effect"];
        const scope = { host: facts.host, port: facts.port, protocol: facts.protocol, ...(facts.sni === undefined ? {} : { sni: facts.sni }), origin };
        const args = await deps.content({ kind: "net.connect", scope: { ...scope, origin: { ordinal: facts.origin } } } as JsonValue);
        const effect = { origin: "egress", effect: origin, args, argsDigest: args.digest, requirements: [{ kind: "net.connect", scope }], effectClass: "irreversible", preview: args, mediation: MEDIATION } as unknown as ProposedEffect;
        const decision = await deps.point.decide(effect, context);
        await deps.record(decision, effect);
        if (decision.verdict === "ask") return { verdict: "ask", approval: decision.approval };
        if (decision.verdict === "deny") return { verdict: "deny", basis: (EGRESS_BASES as readonly string[]).includes(decision.reason.code) ? (decision.reason.code as EgressBasis) : "default_deny" };
        const binding = deps.binding?.(facts);
        return { verdict: "permit", ...(binding ? { binding } : {}) };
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
  readonly interrupt?: (event: { readonly placement: string; readonly turn: string | null; readonly reason: EgressBasis; readonly count: number }) => void;
  /** The appended counter's last value, when a resumed run continues one. */
  readonly appended?: number;
}
export interface BrokerStart {
  readonly listen?: { readonly kind: "loopback" } | { readonly kind: "unix"; readonly path: string };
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
  load(placement: { readonly id: string; readonly origin?: number; readonly unmetered?: true }, policy: EgressPolicy): Promise<Result<{ readonly token: string; readonly version: number; readonly digest: Digest }, Refusal>>;
  /** An extension authorized for `effect`: it applies only to the placement that effect runs in. */
  extend(effect: number, policy: EgressPolicy): Promise<Result<{ readonly version: number; readonly digest: Digest }, Refusal>>;
  turn(placement: string, turn: string): Promise<Result<void, Refusal>>;
  /** The base URL a client of `route` uses for `placement`; never an upstream's own origin. */
  routeBase(placement: string, route: string): Result<string, Refusal>;
  /** Makes the broker hand over its batch now and waits for it to be appended. */
  flush(): Promise<void>;
  close(): Promise<void>;
}
type Frame = { readonly channel: string; readonly id?: string; readonly result?: unknown; readonly ask?: { readonly op: string; readonly facts?: EgressRequestFacts; readonly placement?: string }; readonly event?: string; readonly records?: readonly BrokerObservation[]; readonly body?: unknown; readonly placement?: string; readonly turn?: string | null; readonly reason?: EgressBasis; readonly count?: number };
const gone = () => refusal("egress_unavailable", "the egress broker is unavailable; placements have no network");
const unrecorded = () => refusal("egress_unavailable", "the policy version was not recorded, so it is not pushed to the broker");

/** Connects to the broker module at the other end of `channel` and starts the run's listener. */
export async function connectBroker(channel: BrokerChannel & { once?(event: "exit", listener: () => void): unknown }, start: BrokerStart, deps: BrokerClientDeps): Promise<Result<EgressBrokerHandle, Refusal>> {
  const pending = new Map<string, (result: unknown) => void>();
  const tokens = new Map<string, string>();
  let [state, closing, appended] = ["ready" as "ready" | "unavailable", false, deps.appended ?? start.counter ?? 0];
  let chain = Promise.resolve();
  /** Builds and appends one group after every earlier one; whether it committed. A lost batch leaves `appended` behind, so the next one records the gap. */
  const commit = (drafts: readonly EventDraft[] | (() => Promise<readonly EventDraft[]>), seqs: readonly number[] = []): Promise<boolean> => {
    const run = chain.then(async () => deps.append(typeof drafts === "function" ? await drafts() : drafts)).then(
      () => ((appended = Math.max(appended, ...seqs)), true),
      () => false,
    );
    chain = run.then(() => undefined);
    return run;
  };
  const send = (request: BrokerRequest): Promise<unknown> => {
    if (state === "unavailable") return Promise.resolve(gone());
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
    if (records.length === 0) return;
    const build = async () => {
      const [first, last] = [records[0]!.seq, records.at(-1)!.seq];
      const gap = first > appended + 1 ? [journalGapDraft({ fromSeq: appended + 1, toSeq: first - 1, brokerCounter: last } as EgressJournalGapBody)] : [];
      const decided = await Promise.all(records.map(async ({ target, ...o }) => requestDecidedDraft({ ...o, ...(target === undefined ? {} : { targetDigest: await deps.keyed(target) }) } as EgressRequestDecidedBody)));
      return [...gap, ...decided];
    };
    void commit(build, records.map((r) => r.seq));
  };
  const onMessage = (m: unknown) => {
    const f = m as Frame | null;
    if (f?.channel !== BROKER_CHANNEL) return;
    if (f.id !== undefined && Object.hasOwn(f, "result")) return void (pending.get(f.id)?.(f.result), pending.delete(f.id));
    if (f.id !== undefined && f.ask?.op === "decide" && f.ask.facts) {
      const decider = deps.decider;
      return void (decider ? decider.decide(f.ask.facts) : Promise.resolve<EgressVerdict>({ verdict: "deny", basis: "default_deny" })).then((v) => reply(f.id!, v));
    }
    if (f.id !== undefined && f.ask?.op === "renew") return void (deps.renew?.(String(f.ask.placement)) ?? Promise.resolve(null)).then((l) => reply(f.id!, l), () => reply(f.id!, null));
    if (f.event === "records") return drain(f.records ?? []);
    if (f.event === "lifecycle") return void commit([brokerLifecycleDraft(f.body as never)]);
    if (f.event === "interrupt") deps.interrupt?.({ placement: String(f.placement), turn: f.turn ?? null, reason: f.reason as EgressBasis, count: Number(f.count) });
  };
  let started: { readonly implementation: string; readonly version: string } | undefined;
  const lost = () => {
    if (state === "unavailable") return;
    state = "unavailable";
    channel.off("message", onMessage);
    channel.off("disconnect", lost);
    for (const settle of pending.values()) settle(gone());
    if (!closing && started) void commit([brokerLifecycleDraft({ state: "crashed", version: started.version, implementation: started.implementation, restarts: start.restarts ?? 0 } as never)]);
  };
  channel.on("message", onMessage);
  channel.on("disconnect", lost);
  channel.once?.("exit", lost);
  const s = (await send({ op: "start", listen: start.listen ?? { kind: "loopback" }, ...(start.restarts ? { restarts: start.restarts } : {}), ...(start.counter ? { counter: start.counter } : {}) })) as { kind?: string; endpoint: BrokerEndpoint; enforcement: EgressEnforcementReport; pid: number; version: string; implementation: string } | Refusal;
  if (s.kind !== "started") {
    lost();
    return err(s as Refusal);
  }
  started = s as { implementation: string; version: string };
  const { endpoint, enforcement, pid } = s as { endpoint: BrokerEndpoint; enforcement: EgressEnforcementReport; pid: number };
  const enforcementDigest = unwrap(digest(enforcement), "egress");
  const result = <T>(r: unknown, map: (v: never) => T): Result<T, Refusal> => ((r as { kind?: string })?.kind === "refused" ? err(r as Refusal) : ok(map(r as never)));
  return ok({
    endpoint,
    enforcement,
    pid,
    state: () => state,
    async load(placement, policy) {
      const checked = checkPolicy(policy);
      if (!checked.ok) return checked;
      const token = tokens.get(placement.id) ?? randomBytes(32).toString("base64url");
      const policyDigest = unwrap(digest(checked.value), "egress");
      if (!(await commit([policyLoadedDraft({ placement: placement.id, version: checked.value.version, grantSet: checked.value.grantSet, policy: policyDigest, presets: checked.value.presets, enforcement: enforcementDigest, ...(placement.unmetered ? { unmeteredModelRoutes: true } : {}) } as never)]))) return err(unrecorded());
      const r = await send({ op: "load", placement: placement.id, token, ...(placement.origin === undefined ? {} : { origin: placement.origin }), ...(placement.unmetered ? { unmetered: true } : {}), policy: checked.value });
      const out = result(r, (v: { version: number; digest: Digest }) => ({ token, version: v.version, digest: v.digest }));
      if (out.ok) tokens.set(placement.id, token);
      return out;
    },
    async extend(effect, policy) {
      const checked = checkPolicy(policy);
      if (!checked.ok) return checked;
      if (!(await commit([policyLoadedDraft({ placement: checked.value.placement, version: checked.value.version, grantSet: checked.value.grantSet, policy: unwrap(digest(checked.value), "egress"), presets: checked.value.presets, enforcement: enforcementDigest, extension: effect } as never)]))) return err(unrecorded());
      return result(await send({ op: "extend", effect, policy: checked.value }), (v: { version: number; digest: Digest }) => ({ version: v.version, digest: v.digest }));
    },
    async turn(placement, turn) {
      return result(await send({ op: "turn", placement, turn }), () => undefined);
    },
    routeBase(placement, route) {
      const token = tokens.get(placement);
      if (state === "unavailable") return err(gone());
      if (!token) return err(refusal("config_invalid", "the placement has no loaded policy", ["placement"]));
      const at = endpoint.kind === "loopback" ? `http://127.0.0.1:${endpoint.port}` : "http://localhost";
      // A route id is an ID_PATTERN string, every character of which a path segment spells as is.
      if (!/^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u.test(route)) return err(refusal("config_invalid", "a route id is an identifier", ["route"]));
      return ok(`${at}/${token}/${route}`);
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
export function startEgressBroker(start: BrokerStart, deps: BrokerClientDeps): Promise<Result<EgressBrokerHandle, Refusal>> {
  const child = fork(new URL("../child/broker-child.mjs", import.meta.url), [], { env: {}, execArgv: [], serialization: "advanced", stdio: ["ignore", "ignore", "ignore", "ipc"] });
  return connectBroker(child as unknown as BrokerChannel, start, deps).then((r) => {
    if (!r.ok) child.kill("SIGKILL");
    return r;
  });
}
