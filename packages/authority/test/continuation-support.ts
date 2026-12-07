// Fixtures for T58's approval stages B and C tests and kit cases. The run's record is testkit's fake
// ledger: its header group commits `authority.grants.bound` through the admission's header seam, before
// any intent. The scope journal is a stand-in of `contracts`' `ScopeJournal` over control streams held
// beside it, which refuses what a real store refuses: a kind on a stream its registry entry does not allow,
// a stale head, and a body its committed schema does not admit; its `fault` fails a transaction at a write
// point and leaves the store unchanged, as the ledger stores' fault hook does. The effect gate is a
// stand-in that commits the marker with stage C's drafts in one group (SD-196): `authority` has no
// `effects` or `ledger` edge, and the real gate, the real stores and these bodies first meet on T94's run.
// Every id, digest, path and principal is fictitious.
import {
  type EventEnvelope,
  type Head,
  type RecordRef,
  type Refusal,
  type Result,
  type StreamRef,
  check,
  digest,
  err,
  kindTable,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type {
  AnswerReceipt,
  Decision,
  DecisionContext,
  IssuanceKey,
  ProposedEffect,
  UseCommand,
} from "@heniochos/contracts/authority";
import type {
  EventDraft,
  EventSink,
  MarkerHook,
  OperationRef,
  ScopeJournal,
  StreamAt,
} from "@heniochos/contracts/run";
import {
  AUTHORITY_EVENT_SCHEMAS,
  type ApprovalContinuationStage,
  type ApprovalStage,
  type AuthorityDecisions,
  POLICY_SCHEMA,
  type RunAdmission,
  type RunAuthority,
  createApprovalContinuation,
  createApprovalStage,
  createAuthority,
  createDecisionPoint,
  normalizeRequirements,
} from "@heniochos/authority";
import { type FakeLedger, createFakeLedger } from "@heniochos/testkit";
import { BROKER, EXEC, FACTS, ROOTS, STORE, fakeBackend, ids } from "./admission-support.js";
import { CONFIG, R, RUN, context, cref, effect } from "./decide-support.js";
import {
  APPROVERS,
  ASKED,
  ROUTE,
  commitment,
  op,
  submission,
  waitStandIn,
} from "./stage-support.js";

const H = (c: string) => `sha256:${c.repeat(64)}`;
const OWN = new Set<string>(Object.values(AUTHORITY_EVENT_SCHEMAS).map((s) => s.id));
/** The ledger's captured-content member names (REQ-RUN-223), refused inline as a real store refuses them. */
const CONTENT_FIELDS = [
  "errorBody",
  "commandLine",
  "command",
  "argv",
  "args",
  "arguments",
  "path",
  "paths",
  "cwd",
  "output",
  "outputs",
  "stdout",
  "stderr",
];
const isContentRef = (v: unknown) =>
  typeof v === "object" &&
  v !== null &&
  (v as { digestDomain?: unknown }).digestDomain === "keyed-content@1";
/** A store's metadata check, simplified: a content slot holds a content reference, content sits only in a slot, and no content-field name is inline. */
function metadataFinding(body: unknown, slots: readonly string[]): string | undefined {
  if (typeof body !== "object" || body === null) {
    return undefined;
  }
  for (const [k, v] of Object.entries(body)) {
    if (isContentRef(v)) {
      if (!Array.isArray(body) && !slots.includes(k)) {
        return "slot_undeclared";
      }
    } else if (!Array.isArray(body) && slots.includes(k)) {
      return "slot_inline";
    } else if (!Array.isArray(body) && CONTENT_FIELDS.includes(k)) {
      return "content_field_inline";
    } else {
      const f = metadataFinding(v, slots);
      if (f) {
        return f;
      }
    }
  }
  return undefined;
}
export const STANDING_TTL = 3_600_000;
export const READ_ASK = {
  kind: "fs.read",
  scope: { paths: { include: ["/fixture/data/**"], except: [] } },
  mode: "ask",
  id: "read-ask",
} as const;
export const READ_FORBID = {
  kind: "fs.read",
  scope: { paths: { include: ["/fixture/data/**"], except: [] } },
  id: "no-data",
} as const;
export const DISPATCHED = "effects.effect.dispatched";

/** A stand-in `ScopeJournal`: control streams in memory, one transaction all or nothing, refused as a store refuses. */
export function journalStandIn(
  fault: { point: number } = { point: -1 },
  schema?: (id: string) => unknown,
): ScopeJournal & { records(stream?: StreamRef): readonly EventEnvelope[] } {
  const streams = new Map<string, EventEnvelope[]>();
  const keyOf = (s: StreamRef) => JSON.stringify(s);
  const headOf = (s: StreamRef): Head => {
    const last = streams.get(keyOf(s))?.at(-1);
    return (
      last
        ? { kind: "committed", seq: last.seq, hash: last.hash }
        : { kind: "empty", seq: 0, hash: unwrap(digest({ genesis: s }), "fixture") }
    ) as Head;
  };
  let commits = 0;
  return {
    scope: STORE,
    records: (s) => (s ? (streams.get(keyOf(s)) ?? []) : [...streams.values()].flat()),
    async commit(groups) {
      const staged = new Map<string, EventEnvelope[]>();
      const commit = `commit-${(commits += 1)}`;
      let point = 0;
      const heads: Head[] = [];
      for (const [at, g] of groups.entries()) {
        const to = g.to as StreamAt;
        if (!("stream" in to)) {
          return err({
            at,
            error: { code: "unavailable", cause: "store_capability_missing" },
          } as never);
        }
        const head = headOf(to.stream);
        if (head.seq !== to.expected.seq || head.hash !== to.expected.hash) {
          return err({
            at,
            error: { code: "conflict", expected: to.expected.seq, actual: head.seq },
          } as never);
        }
        const log = [...(streams.get(keyOf(to.stream)) ?? [])];
        for (const [index, d] of g.group.entries()) {
          const spec = kindTable.find((k) => k.kind === d.kind);
          const no = (code: string) =>
            err({
              at,
              error: {
                code: "refused",
                reason: "envelope_invalid",
                index,
                detail: refusal(code, `the stand-in store refuses this draft: ${code}`),
              },
            } as never);
          if (!spec || !(spec.streams as readonly string[]).includes(to.stream.kind)) {
            return no("stream_not_allowed");
          }
          if (schema && OWN.has(d.schema.id) && !check(schema(d.schema.id), d.payload).ok) {
            return no("schema_invalid");
          }
          const found = metadataFinding(
            d.payload,
            (spec.contentSlots as readonly string[] | "unknown") === "unknown"
              ? []
              : (spec.contentSlots as readonly string[]),
          );
          if (found) {
            return no(found);
          }
          if (fault.point === point++) {
            return err({ at, error: { code: "unavailable", cause: "store_error" } } as never);
          }
          const body = {
            kind: d.kind,
            schema: d.schema,
            at: "2026-11-16T12:00:00.000Z",
            stream: to.stream,
            seq: log.length + 1,
            previous: log.at(-1)?.hash ?? headOf(to.stream).hash,
            commit,
            producer: { part: "authority" },
            scope: { conversation: "fake-conversation", ...d.scope },
            causes: [],
            payload: d.payload,
          };
          log.push({ ...body, hash: unwrap(digest(body), "fixture") } as unknown as EventEnvelope);
        }
        staged.set(keyOf(to.stream), log);
        heads.push({
          kind: "committed",
          seq: (log.at(-1) as EventEnvelope).seq,
          hash: (log.at(-1) as EventEnvelope).hash,
        } as Head);
      }
      for (const [k, log] of staged) {
        streams.set(k, log);
      }
      return ok(heads.map((head) => ({ commit, first: 1, last: head.seq, head }) as never));
    },
    head: async (s) => headOf(s),
    async *read(s, o = {}) {
      for (const e of streams.get(keyOf(s)) ?? []) {
        if (e.seq > (o.after ?? 0)) {
          yield e;
        }
      }
    },
  };
}

/** Admits run-1 into `ledger`: its header group commits `authority.grants.bound` first, and the run's `bound` is that committed record. */
export async function admitInto(
  ledger: FakeLedger,
  grants: readonly object[],
  o: {
    readonly forbid?: readonly object[];
    readonly standing?: RunAdmission["standing"];
    readonly kill?: boolean;
    readonly unmatched?: "ask" | "deny";
    readonly placements?: RunAdmission["placements"];
  } = {},
) {
  const log: unknown[] = [];
  const header = async (g: { schema: unknown; payload: unknown }): Promise<RecordRef> => {
    log.push(g);
    // A kill during the header group: the group never commits, so nothing of it exists (INJ-04r).
    if (o.kill) {
      throw new Error("killed during the header group");
    }
    const r = await ledger.sink(RUN).append([
      {
        kind: "ledger.run.created",
        schema: { id: "heniochos/ledger/run-created@1", digest: H("1") },
        payload: {},
      } as unknown as EventDraft,
      { kind: "authority.grants.bound", ...g } as unknown as EventDraft,
    ]);
    return {
      stream: { kind: "run", ref: RUN },
      seq: r.last,
      hash: r.head.hash,
    } as unknown as RecordRef;
  };
  const document = {
    schema: POLICY_SCHEMA,
    grants,
    forbid: o.forbid ?? [],
    defaults: { unmatched: o.unmatched ?? "deny" },
  };
  const a = createAuthority(
    { policies: [{ layer: "operator", document }], roots: ROOTS, broker: BROKER },
    {
      store: STORE,
      ids: ids(),
      header,
      append: async () =>
        ({ stream: { kind: "run", ref: RUN }, seq: 99, hash: H("9") }) as unknown as RecordRef,
      egress: () => [],
    },
  );
  if (!a.ok) {
    throw new Error(a.error.code);
  }
  return {
    admitted: await a.value.admit({
      runId: "run-1",
      facts: FACTS,
      placements: o.placements ?? [EXEC],
      backend: fakeBackend(),
      ...(o.standing ? { standing: o.standing } : {}),
    } as RunAdmission),
    log,
  };
}

/** An intent of the gate's kind for effect `n`, its tool `tool` and its arguments by reference. */
export const intentDraft = (
  n: number,
  tool: object = { id: "read", version: "1.0.0" },
): EventDraft =>
  ({
    kind: "effects.effect.intended",
    schema: { id: "heniochos/effect-intended@1", digest: H("7") },
    scope: { effect: n },
    payload: { tool, args: cref("a") },
  }) as unknown as EventDraft;
export const readEffect = (
  n: number,
  path = "/fixture/data/a.txt",
  over: Partial<Record<keyof ProposedEffect, unknown>> = {},
) => effect([R.read(path)], "observe", n, over);

export interface World {
  readonly ledger: FakeLedger;
  readonly journal: ReturnType<typeof journalStandIn>;
  readonly fault: { point: number };
  readonly admitted: RunAuthority;
  readonly decisions: AuthorityDecisions;
  readonly stageA: ApprovalStage;
  readonly stage: ApprovalContinuationStage;
  readonly clock: { now: number };
  /** Principals whose current rights the mediator has withdrawn. */
  readonly revoked: Set<string>;
  /** The decision facts the point decides with (an exhausted budget, for one). */
  readonly facts: { budgetExhausted?: string };
  /** Overrides of the current decision context's generations and policy. */
  readonly now: {
    generation?: Partial<DecisionContext["generation"]>;
    policy?: DecisionContext["policy"];
  };
  /** The effects as their caller proposes them now. */
  readonly proposals: Map<number, ProposedEffect>;
  /** The run authority the point's grants, the floor and the stages read; `admitted` unless a test swaps it. */
  live: RunAuthority;
  /** A sink fault: the next stage-C group's append fails and writes nothing. */
  armSink(): void;
  ctx(): DecisionContext;
  ask(e: ProposedEffect, tool?: object): Promise<Extract<Decision, { readonly verdict: "ask" }>>;
  approve(
    e: ProposedEffect,
    scope: "once" | "run" | "standing",
    tool?: object,
  ): Promise<IssuanceKey>;
  command(
    key: IssuanceKey,
    e: ProposedEffect,
    o?: { readonly attempt?: number; readonly operation?: string; readonly request?: string },
  ): UseCommand;
  /** The stand-in gate's dispatch: stage C's drafts and the marker in one group, or nothing. */
  gate(command: UseCommand, hook?: MarkerHook): Promise<Result<void, Refusal>>;
  restart(): ApprovalContinuationStage;
  runEvents(kinds?: readonly string[]): Promise<readonly EventEnvelope[]>;
}

/** One run admitted with an ask grant over `/fixture/data/**` (unmatched requirements denied), its point, stage A and stages B and C. */
export async function world(
  o: {
    readonly grants?: readonly object[];
    readonly schema?: (id: string) => unknown;
    readonly before?: (ledger: FakeLedger) => Promise<unknown>;
    readonly unmatched?: "ask" | "deny";
    readonly placements?: RunAdmission["placements"];
  } = {},
): Promise<World> {
  const ledger = createFakeLedger({ scope: STORE });
  await o.before?.(ledger);
  const { admitted } = await admitInto(ledger, o.grants ?? [READ_ASK], {
    ...(o.unmatched ? { unmatched: o.unmatched } : {}),
    ...(o.placements ? { placements: o.placements } : {}),
  });
  if (!admitted.ok) {
    throw new Error(admitted.error.refusal.code);
  }
  const fault = { point: -1 };
  const journal = journalStandIn(fault, o.schema);
  const clock = { now: ASKED + 60_000 };
  const revoked = new Set<string>();
  const facts: { budgetExhausted?: string } = {};
  const now: World["now"] = {};
  const proposals = new Map<number, ProposedEffect>();
  let armed = false;
  const base = ledger.sink(RUN);
  const sink: EventSink = {
    append: async (group, options) => {
      if (armed) {
        throw ((armed = false), new Error("store fault"));
      }
      return base.append(group, options);
    },
  };
  const w = { live: admitted.value } as World;
  const ctx = () => {
    const c = context({ evaluatedAt: new Date(clock.now).toISOString() });
    return {
      ...c,
      generation: { ...c.generation, ...now.generation },
      ...(now.policy ? { policy: now.policy } : {}),
    } as DecisionContext;
  };
  const made = createDecisionPoint(CONFIG, {
    grants: () => w.live.view(),
    bound: admitted.value.bound,
    facts: () => ({ ...facts }),
    requirements: () => cref("9"),
    current: () => ctx(),
  });
  if (!made.ok) {
    throw new Error(made.error.code);
  }
  const approver = (x: OperationRef) =>
    revoked.has(x.principal) ? undefined : APPROVERS[x.principal];
  const stageA = createApprovalStage({
    run: RUN,
    sink: base,
    reader: ledger,
    route: ROUTE as never,
    approver,
    point: made.value.point,
    current: ctx,
    wait: waitStandIn,
    clock: { now: () => clock.now },
  });
  if (!stageA.ok) {
    throw new Error(stageA.error.code);
  }
  const build = () => {
    const s = createApprovalContinuation(
      { standingTtlMs: STANDING_TTL },
      {
        run: RUN,
        route: ROUTE as never,
        reader: ledger,
        journal,
        authority: () => w.live,
        decisions: made.value,
        approver,
        current: ctx,
        proposed: (n) => proposals.get(n),
        dispatch: (command, hook) => w.gate(command, hook),
        clock: { now: () => clock.now },
      },
    );
    if (!s.ok) {
      throw new Error(s.error.code);
    }
    return s.value;
  };
  let answers = 0;
  return Object.assign(w, {
    ledger,
    journal,
    fault,
    admitted: admitted.value,
    decisions: made.value,
    stageA: stageA.value,
    stage: build(),
    clock,
    revoked,
    facts,
    now,
    proposals,
    armSink: () => void (armed = true),
    ctx,
    async ask(e: ProposedEffect, tool?: object) {
      proposals.set(e.effect.ordinal, e);
      const c = ctx();
      const d = await made.value.point.decide(e, c);
      if (d.verdict !== "ask") {
        throw new Error(`not an ask: ${d.verdict}`);
      }
      await base.append([intentDraft(e.effect.ordinal, tool), ...made.value.drafts(d, e, c)]);
      return d;
    },
    async approve(e: ProposedEffect, scope: "once" | "run" | "standing", tool?: object) {
      const d = await w.ask(e, tool);
      const r = await stageA.value.answer(
        op(`o-${(answers += 1)}`),
        submission(d.approval, d.binding, { scope }),
      );
      if (r.kind !== "committed") {
        throw new Error(`not answered: ${r.kind}`);
      }
      return (r.receipt as Extract<AnswerReceipt, { readonly result: "approved" }>).issuance;
    },
    command(
      key: IssuanceKey,
      e: ProposedEffect,
      c: { readonly attempt?: number; readonly operation?: string; readonly request?: string } = {},
    ) {
      const attempt = c.attempt ?? 1;
      const reqs = normalizeRequirements(e.requirements) as { digest: string };
      const intent = {
        kind: "effects.effect.intended",
        record: { stream: { kind: "run", ref: RUN }, seq: 1, hash: H("6") },
      };
      const target = {
        effect: e.effect,
        intent,
        attempt,
        args: e.argsDigest,
        requirements: reqs.digest,
        requirementsRef: cref("9"),
        effectClass: e.effectClass,
        dispatchScope: { kind: "initial", round: 0 },
      };
      return {
        operation: op(c.operation ?? "u-1"),
        request: commitment(c.request ?? "2"),
        key,
        use: { issuance: key, effect: e.effect, intent, attempt, round: 0 },
        target,
      } as unknown as UseCommand;
    },
    async gate(command: UseCommand, hook: MarkerHook = w.stage.hook(command)) {
      const slot = {
        effect: command.target.effect.ordinal,
        attempt: command.use.attempt,
        fence: { stream: { kind: "run", ref: RUN }, fence: 1 },
        key: H("5"),
      } as never;
      const h = await hook.stageC(slot);
      if (!h.ok) {
        return h;
      }
      const marker = {
        kind: DISPATCHED,
        schema: { id: "heniochos/effect-dispatched@1", digest: H("8") },
        scope: { effect: command.target.effect.ordinal },
        payload: { attempt: command.use.attempt, round: 0 },
      } as unknown as EventDraft;
      try {
        await sink.append([
          marker,
          ...h.value.map((d) => ({
            ...d,
            scope: { ...d.scope, effect: command.target.effect.ordinal },
          })),
        ]);
        return ok(undefined);
      } catch {
        return err(
          refusal(
            "append_refused",
            "the marker group was not committed; neither the marker nor stage C's records were written",
          ),
        );
      }
    },
    restart: build,
    async runEvents(kinds?: readonly string[]) {
      const out: EventEnvelope[] = [];
      for await (const e of ledger.events(RUN, kinds ? { kinds } : {})) {
        out.push(e);
      }
      return out;
    },
  });
}
