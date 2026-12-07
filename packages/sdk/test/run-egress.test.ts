import "./no-network.js";
// T94j.1 deliverable 1 (REQ-SEC-421; ADR-318): the run's decider answers the broker only once the miss's
// decision has committed on the run's writer, inside the broker's deadline: its verdict waits on the
// record's append, so a decider that answered first would let a 403 precede its decision.
import { readFileSync, readdirSync } from "node:fs";
import { type ContentRef, type RunRef, type StoreScope, ok } from "@heniochos/contracts";
import type {
  Decision,
  DecisionContext,
  ProtectedRoot,
  RequestAuthorization,
} from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import { POLICY_SCHEMA, type RequestDecisions, createAuthority } from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { runDecisions } from "../src/defaults/run-decide.js";
import { type RunEgressInputs, foldPresented, runEgress } from "../src/defaults/run-egress.js";
import { type FlowProbe, runFlow } from "../src/defaults/run-flow.js";

const RUN = { scope: { store: "st-1", storeEpoch: 0 }, run: "run-1" } as unknown as RunRef;
const turns = async (n: number) => {
  for (let i = 0; i < n; i += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
};

describe("the run's decider (AC1)", () => {
  it("answers the verdict only after its decision's record commits, scoped to the origin's ordinal", async () => {
    let release = () => undefined as void;
    const held = new Promise<void>((resolve) => (release = resolve));
    const appended: EventDraft[][] = [];
    const deny = { verdict: "deny", reason: { code: "default_deny" } } as unknown as Decision;
    const egress = runEgress({
      run: RUN,
      point: { decide: async () => deny } as never,
      drafts: () => [{ kind: "authority.decision.recorded", payload: {} } as unknown as EventDraft],
      context: () => ({ run: RUN }) as unknown as DecisionContext,
      content: async () => ({ digest: `hmac-sha256:${"1".repeat(64)}` }) as unknown as ContentRef,
      writer: () =>
        ({
          append: async (drafts: readonly EventDraft[]) => {
            await held;
            appended.push([...drafts]);
          },
        }) as never,
      // The record path reads nothing; a resolution is never read here.
      reader: { events: () => [][Symbol.iterator]() } as never,
      channel: () => true,
      revalidator: () => undefined,
      issue: async () => undefined,
      push: async () => undefined,
      wake: async () => undefined,
      binding: () => undefined,
    });
    let answered = false;
    const verdict = egress.decider
      .decide({
        placement: "exec-1",
        origin: 4,
        mode: "tunnel",
        host: "127.0.0.1",
        port: 9,
        protocol: "https",
      } as never)
      .then((v) => ((answered = true), v));
    await turns(20);
    expect([answered, appended]).toEqual([false, []]);
    release();
    expect(await verdict).toEqual({ verdict: "deny", basis: "default_deny" });
    expect(appended.map((g) => g.map((d) => (d.scope as { effect?: number }).effect))).toEqual([
      [4],
    ]);
  });
});

// T94n.4 (deliverable 2; ADR-346): a resume folds no proposing step from a credential consult's ask,
// whose decision's kinds hold no `net.connect`, nor from a decision with no effect scope (a weakening
// refusal's): only a `net.connect` egress ask is rebuilt.
describe("the resume fold's pass-by (T94n.4)", () => {
  it("rebuilds a net.connect egress ask and passes by a credential consult's ask and an unscoped decision", async () => {
    const value = { kind: "net.connect", scope: { host: "127.0.0.1", port: 9, protocol: "http" } };
    const preview = { digest: `hmac-sha256:${"2".repeat(64)}` } as unknown as ContentRef;
    const decided = (ordinal: number | undefined, payload: object) => ({
      kind: "authority.decision.recorded",
      scope: ordinal === undefined ? {} : { effect: ordinal },
      payload,
    });
    const asked = (ordinal: number) => ({
      kind: "authority.approval.requested",
      scope: { effect: ordinal },
      payload: { effect: { ordinal }, preview },
    });
    const events = [
      decided(1, { origin: "egress", kinds: ["net.connect", "secret.use"] }),
      asked(1),
      decided(undefined, { subject: "weakening", verdict: "deny" }),
      decided(2, { origin: "egress", kinds: ["secret.use"] }),
      asked(2),
    ];
    const reader = {
      async *events() {
        yield* events;
      },
      content: async () => ({ bytes: new TextEncoder().encode(JSON.stringify(value)) }),
    };
    const folded = await foldPresented(reader as never, RUN, undefined);
    expect([...folded.keys()]).toEqual([1]);
    expect(folded.get(1)?.origin).toBe("egress");
  });
});

// T94n.4c AC5 (deliverables 4 and 5; rulings 1 and 2 for T94n.4c; ADR-351): the model route's request
// check at the unit layer, over `runEgress`, `RunFlow` and the run's decision point, admitted under the
// route key's `secret.use` grant. Each request is decided and recorded before a permit is kept by its
// digest; a consult takes its digest's kept decision before any wait, and is permitted once, only when
// the request check passes over its own call's flow fact. Deciding an attempt retires every unused
// earlier attempt of its call, whatever its digest. Without `use`, nothing is decided and every consult
// is denied. Fictitious ids, digests and instants; nothing is dialled.
const STORE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t94n4c",
  storeEpoch: 0,
} as StoreScope;
const KEY = { name: "MODEL_KEY", destination: ["127.0.0.1:9"], exposure: "header" } as const;
const ROOTS = (["custody", "keystore"] as const).map((purpose) => ({
  root: `/fixture/${purpose}`,
  purpose,
  backup: { excluded: true, exclusion: { kind: "unobserved" } },
})) as unknown as ProtectedRoot[];
const H = (c: string) => `sha256:${c.repeat(64)}`;
const DENIED = { verdict: "deny", basis: "default_deny" };
/** A keyed, scoped, epoch-bound content reference, `n` its digest. */
const cref = (n: number) =>
  ({
    origin: STORE,
    erasureScope: "conv-1",
    epoch: 0,
    digest: `hmac-sha256:${n.toString(16).padStart(64, "0")}`,
    digestDomain: "keyed-content@1",
    byteLength: 1,
  }) as unknown as ContentRef;
/** Run `id`'s authority, admitted under the route key's `secret.use` grant. */
async function admitted(id: string) {
  const ref = { stream: { kind: "run" }, seq: 1, hash: H("a") } as never;
  const grant = { kind: "secret.use", scope: KEY, mode: "permit" };
  const document = { schema: POLICY_SCHEMA, grants: [grant], forbid: [] };
  const authority = createAuthority(
    { policies: [{ layer: "operator", document }], roots: ROOTS } as never,
    { store: STORE, ids: () => "g-1", header: async () => ref },
  );
  const run = authority.ok
    ? await authority.value.admit({
        runId: id,
        facts: { mode: "interactive", channel: true, principal: "p-1", writableRoots: [] },
      })
    : authority;
  if (!run.ok) {
    throw new Error(`the run is not admitted: ${JSON.stringify(run.error)}`);
  }
  return run.value;
}
interface WorldOptions {
  readonly run?: string;
  readonly probe?: FlowProbe;
  /** Wraps the run's request decisions (the decided subject's attempt). */
  readonly requests?: (real: RequestDecisions) => RequestDecisions;
  /** Builds the run's egress without `use`. */
  readonly bare?: boolean;
}
/**
 * One run's egress over its real decision point and flow facts. The writer keeps each appended group,
 * failing while `failing`; the route's binding is `binding`, the model placement `model-1`.
 */
async function world(o: WorldOptions = {}) {
  const run = { scope: STORE, run: o.run ?? "run-1" } as unknown as RunRef;
  const authority = await admitted(o.run ?? "run-1");
  const decisions = runDecisions(() => authority, {
    approvalDeadlineMs: 900_000,
    permitTtlMs: 60_000,
  });
  const generation = {
    storeEpoch: 0,
    session: 1,
    placement: 1,
    principalPolicy: 1,
    grants: 1,
    writer: 1,
    scopeFreeze: 0,
  };
  const context = {
    run,
    principal: "p-1",
    residency: "attached",
    approverEligibility: "human",
    generation,
    evaluatedAt: "1970-01-01T00:00:00.000Z",
    policy: { schema: { id: "heniochos/policy@1", digest: H("2") }, digest: H("3") },
    budgetAccount: { scope: STORE, account: "acct-1" },
    taintFacts: [],
  } as unknown as DecisionContext;
  const state = { binding: "b-model", failing: false, captured: 0 };
  const appended: EventDraft[][] = [];
  const writer = {
    content: { capture: async () => ok({ ref: cref((state.captured += 1)) }) },
    append: async (group: readonly EventDraft[]) => {
      if (state.failing) {
        throw new RangeError("the store refused the group");
      }
      appended.push([...group]);
      return {};
    },
  };
  const flow = runFlow({
    run,
    scope: STORE,
    // An empty system stream: no instruction file's label to recover.
    reader: { stream: () => [], content: async () => undefined } as never,
    writer: () => writer as never,
    generation: () => generation as never,
    instructions: () => undefined,
    ...(o.probe ? { probe: o.probe } : {}),
  });
  const requests = o.requests?.(decisions.requests) ?? decisions.requests;
  const inputs: RunEgressInputs = {
    run,
    point: decisions.point,
    drafts: decisions.drafts,
    context: () => context,
    content: () => Promise.reject(new RangeError("never stored")),
    writer: () => writer as never,
    reader: { events: () => [][Symbol.iterator]() } as never,
    channel: () => false,
    revalidator: () => undefined,
    issue: async () => undefined,
    push: async () => undefined,
    wake: async () => undefined,
    binding: () => state.binding,
  };
  const egress = runEgress(
    o.bare
      ? inputs
      : {
          ...inputs,
          use: {
            secretUse: () => KEY,
            check: async () => ({ verdict: "deny" }),
            requests,
            modelRoute: () => ({ placement: "model-1", binding: state.binding, scope: KEY }),
            requestCheck: flow.requestCheck(
              (a, c) => decisions.point.verify(a, c),
              (a, exact) => decisions.requests.verify(a, exact),
            ),
          },
        },
  );
  return {
    state,
    appended,
    flow,
    decisions,
    egress,
    /**
     * The hook's order for call `call`'s attempt: its flow fact over one chunk from `source`, then its
     * decision, whose record's append fails when `failing`.
     */
    async request(
      call: number,
      attempt: number,
      digest: string,
      source = "principal",
      failing = false,
    ) {
      const segment = {
        source,
        trust: "endorsed",
        ref: cref(1000 + call),
        chunk: H("c"),
        tier: "stable",
      };
      const chunk = { segment: segment as never, bytes: new TextEncoder().encode(source) };
      const bound = await flow.request(call, [chunk], cref(2000 + call * 10 + attempt), []);
      expect(bound.ok).toBe(true);
      state.failing = failing;
      const decided = await egress.request(call, attempt, digest, cref(2000 + call * 10 + attempt));
      state.failing = false;
      return decided;
    },
    /** A no-origin credential consult of `digest`, from the model placement under the route's binding by default. */
    consult: (digest: string, placement = "model-1", binding = state.binding) =>
      egress.decider.decide({
        placement,
        mode: "route",
        host: "127.0.0.1",
        port: 9,
        protocol: "http",
        credential: { binding, request: digest },
      }),
  };
}
/** Each request decision `requests` made, in order, through it. */
function minting(made: RequestAuthorization[]) {
  return (real: RequestDecisions): RequestDecisions => ({
    ...real,
    decide: (subject, context) => {
      const d = real.decide(subject, context);
      if (d.verdict === "permit") {
        made.push(d.authorization);
      }
      return d;
    },
  });
}

describe("the model route's request check (T94n.4c AC5)", () => {
  it("permits a kept decision's digest once, and denies a second, a concurrent duplicate, an undecided digest, another run's and another placement's", async () => {
    const w = await world();
    expect(await w.request(1, 1, H("1"))).toEqual({ ok: true, value: undefined });
    // The decision is recorded on the run's writer, under its own subject, before the permit is kept.
    expect(w.appended.at(-1)?.map((d) => (d.payload as { subject?: string }).subject)).toEqual([
      "model-request",
    ]);
    expect(await w.consult(H("1"))).toEqual({ verdict: "permit", binding: "b-model" });
    expect(await w.consult(H("1"))).toEqual(DENIED);
    expect((await w.request(2, 1, H("2"))).ok).toBe(true);
    const twice = await Promise.all([w.consult(H("2")), w.consult(H("2"))]);
    expect(twice.map((v) => v.verdict).sort()).toEqual(["deny", "permit"]);
    expect(await w.consult(H("9"))).toEqual(DENIED);
    const other = await world({ run: "run-2" });
    expect((await other.request(1, 1, H("3"))).ok).toBe(true);
    expect(await w.consult(H("3"))).toEqual(DENIED);
    expect((await w.request(3, 1, H("4"))).ok).toBe(true);
    expect(await w.consult(H("4"), "mcp-1")).toEqual(DENIED);
    expect(await w.consult(H("4"))).toEqual(DENIED);
    expect(w.flow.checked()).toEqual([
      { call: 1, attempt: 1, verdict: "permit", failed: [] },
      { call: 2, attempt: 1, verdict: "permit", failed: [] },
    ]);
  });

  it("deciding an attempt retires every unused earlier attempt of its call, whatever its digest, permitted or denied", async () => {
    const made: RequestAuthorization[] = [];
    const w = await world({ requests: minting(made) });
    // The same digest: one consult is permitted, under the later attempt; the earlier never verifies.
    expect((await w.request(1, 1, H("1"))).ok).toBe(true);
    expect((await w.request(1, 2, H("1"))).ok).toBe(true);
    expect(await w.consult(H("1"))).toEqual({ verdict: "permit", binding: "b-model" });
    expect(w.flow.checked().at(-1)).toMatchObject({ call: 1, attempt: 2, verdict: "permit" });
    expect(w.decisions.requests.consume(made[0] as RequestAuthorization)).toBe(false);
    // Another digest: the earlier body's consult is denied, the later body's permitted once.
    expect((await w.request(2, 1, H("2"))).ok).toBe(true);
    expect((await w.request(2, 2, H("3"))).ok).toBe(true);
    expect(await w.consult(H("2"))).toEqual(DENIED);
    expect(await w.consult(H("3"))).toEqual({ verdict: "permit", binding: "b-model" });
    expect(await w.consult(H("3"))).toEqual(DENIED);
    // A later attempt denied, the generation unmoved: its requirement is outside the grant, so the
    // unmatched default's ask is recorded as a deny (`no_approver`).
    const elsewhere = { ...KEY, destination: ["127.0.0.1:10"] };
    const denying = await world({
      requests: (real) => ({
        ...real,
        decide: (s, c) =>
          real.decide(
            s.attempt === 2
              ? { ...s, requirement: { kind: "secret.use", scope: elsewhere } as never }
              : s,
            c,
          ),
      }),
    });
    expect((await denying.request(1, 1, H("1"))).ok).toBe(true);
    expect(await denying.request(1, 2, H("2"))).toMatchObject({
      ok: false,
      error: { code: "no_approver" },
    });
    expect(
      denying.appended.at(-1)?.map((d) => (d.payload as { verdict?: string }).verdict),
    ).toEqual(["deny"]);
    expect(await denying.consult(H("1"))).toEqual(DENIED);
    expect(denying.flow.checked()).toEqual([]);
  });

  it("keeps nothing without use or when its record's append fails, and every such consult is denied", async () => {
    const bare = await world({ bare: true });
    expect(await bare.request(1, 1, H("1"))).toMatchObject({
      ok: false,
      error: { code: "not_admitted" },
    });
    expect(await bare.consult(H("1"))).toEqual(DENIED);
    const w = await world();
    expect(await w.request(1, 1, H("1"), "principal", true)).toMatchObject({
      ok: false,
      error: { code: "decision_unrecorded" },
    });
    expect(await w.consult(H("1"))).toEqual(DENIED);
    expect(w.flow.checked()).toEqual([]);
  });

  // Review 1's two cases (T94n.4's review record; ruling 4 for T94n.4).
  it("checks a request against its own call's fact, not a later call's tainted one", async () => {
    const tainted = new Set<string>();
    const w = await world({
      probe: {
        generations: (g) => ({
          current: () => g.current(),
          edge: (s) => (tainted.has(s.provenance.digest) ? "erased" : g.edge(s)),
        }),
      },
    });
    expect((await w.request(1, 1, H("1"))).ok).toBe(true);
    expect((await w.request(2, 1, H("2"), "tool")).ok).toBe(true);
    const later = w.flow.requests().find((r) => r.call === 2)?.segments[0]?.fact;
    const source = later ? w.flow.facts.label(later)?.sources[0] : undefined;
    tainted.add(source?.provenance.digest ?? "");
    expect(await w.consult(H("1"))).toEqual({ verdict: "permit", binding: "b-model" });
    expect(await w.consult(H("2"))).toEqual(DENIED);
    expect(w.flow.checked()).toEqual([
      { call: 1, attempt: 1, verdict: "permit", failed: [] },
      {
        call: 2,
        attempt: 1,
        verdict: "deny",
        failed: ["integrity"],
        code: "flow_fact_unauthenticated",
      },
    ]);
  });

  it("checks a consult under its own binding: a kept decision for another binding is denied", async () => {
    const w = await world();
    expect((await w.request(1, 1, H("1"))).ok).toBe(true);
    w.state.binding = "b-other";
    expect(await w.consult(H("1"))).toEqual(DENIED);
    expect(w.flow.checked()).toEqual([
      {
        call: 1,
        attempt: 1,
        verdict: "deny",
        failed: ["authority"],
        code: "secret_use_unauthorized",
      },
    ]);
  });

  it("leaves no stand-in: no modelRouteStandIn, no modelBinding and no use.request in src", () => {
    const dir = new URL("../src/defaults/", import.meta.url);
    const sources = readdirSync(dir)
      .filter((f) => f.endsWith(".ts"))
      .map((f) => readFileSync(new URL(f, dir), "utf8"));
    expect(sources.filter((t) => /modelRouteStandIn|modelBinding/u.test(t))).toEqual([]);
    // Whitespace ignored, so a reformat neither passes nor fails it: `use` picks no `request`.
    const egress = readFileSync(new URL("run-egress.ts", dir), "utf8").replace(/\s+/gu, "");
    expect(egress).toContain('readonlyuse?:Pick<SecretUseDeciderDeps,"secretUse"|"check">&{');
  });
});
