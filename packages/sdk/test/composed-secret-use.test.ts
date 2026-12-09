import "./loopback.js";
// T94l.1 deliverable 3 (D-T70-8's decider-path clause; REQ-SEC-712, REQ-SEC-447; ADR-326), over the real
// SQLite store, T94a's sidecar and the broker's listener, as T94j.1's decider cases reach it: the stub's
// credentialed route narrowed to `ask`, so each miss on it reaches the decider. A credentialed miss's
// effect requires its binding's `secret.use` beside `net.connect`; on a permit the run's secret-use check
// runs before the binding returns, and a failed check denies the miss, so no part of it leaves. Every
// grant here is test-only policy in the user layer: the stub's `secret.use`, an origin-scoped
// `net.connect`, the loopback literal. Fake credentials only.
// T94n.9a deliverable 3 (REQ-SEC-712's distinctness; ADR-364): the check's flow predicate takes T70's
// `covers` through the internal `release` input, so only a decision bound to the route's own destination
// and route passes it.
import http from "node:http";
import type { ContentReleaseAuthority } from "@heniochos/authority";
import { type ContentRef, digest, unwrap } from "@heniochos/contracts";
import type { EgressPreset, ProposedEffect } from "@heniochos/contracts/authority";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import { type BrokerClientDeps, type EgressDecider, credentialCensus } from "@heniochos/egress";
import { describe, expect, it } from "vitest";
import { engineRelease } from "../src/defaults/engine-content.js";
import { foldPresented } from "../src/defaults/run-egress.js";
import type { FlowProbe, RunFlow } from "../src/defaults/run-flow.js";
import { answerPending, kindsOf, startAsking } from "./approval-support.js";
import {
  CALLER,
  STUB_PATH,
  STUB_ROUTE,
  TOOL_KEY,
  TOOL_KEY_NAME,
  brokerWorld,
  credentialsOf,
  stub,
  stubGrants,
  stubPreset,
} from "./broker-support.js";
import { type Composed, eventsOf, runOf } from "./composed-support.js";
import { SCOPE, localIdentity } from "./live-support.js";

const shell = { tool: "shell", id: "toolu_1", input: { argv: [CALLER] } };
/** The stub's preset, its credentialed route narrowed to `ask`, so a miss on it reaches the decider. */
function askingPreset(port: number): EgressPreset {
  const { digest: _d, ...body } = stubPreset(port) as unknown as {
    readonly digest: string;
    readonly routes: readonly object[];
  };
  const narrowed = { ...body, routes: body.routes.map((r) => ({ ...r, verdict: "ask" })) };
  return { ...narrowed, digest: unwrap(digest(narrowed), "sdk-test") } as unknown as EgressPreset;
}
/** The user layer's `net.connect` grant for the route's miss from run `n`'s first effect (test-only policy). */
const connect = (n: number, port: number, mode: "permit" | "ask") => ({
  kind: "net.connect",
  scope: { host: "127.0.0.1", port, protocol: "http", origin: { run: runOf(n), ordinal: 1 } },
  mode,
});
/** A POST to the stub's route under `credentials`, presenting its placeholder or none. */
function post(
  credentials: PlacementCredentials | undefined,
  placeholder: boolean,
): Promise<{ readonly status: number; readonly refusal?: string }> {
  const route = credentials?.routes[STUB_ROUTE];
  const [slot, value] = Object.entries(route?.placeholderHeaders ?? {})[0] ?? ["", ""];
  return new Promise((resolve, reject) => {
    const req = http.request(
      `${route?.baseUrl ?? ""}${STUB_PATH}`,
      { method: "POST", headers: placeholder ? { [slot]: value } : {} },
      (res) => {
        res.resume().on("end", () =>
          resolve({
            status: res.statusCode ?? 0,
            ...(res.headers["heniochos-refusal"]
              ? { refusal: String(res.headers["heniochos-refusal"]) }
              : {}),
          }),
        );
      },
    );
    req.on("error", reject);
    req.end("{}");
  });
}

/** The broker client's deps, with each of its decider's answers timed into `ms`. */
const timed = (d: BrokerClientDeps, ms: number[]): BrokerClientDeps => ({
  ...d,
  get decider(): EgressDecider {
    return {
      decide: async (facts) => {
        const at = performance.now();
        const v = await (d.decider as EgressDecider).decide(facts);
        ms.push(performance.now() - at);
        return v;
      },
    };
  },
});
/** Run `n` whose `CALLER` runs `act` with its dispatch's credentials, over the narrowed route, with `grants` beside the stub's. */
async function credentialed(
  label: string,
  n: number,
  o: {
    readonly grants: (port: number) => readonly object[];
    readonly probe?: FlowProbe;
    readonly act: (credentials: PlacementCredentials | undefined, r: Run) => Promise<unknown>;
    /** The run's internal `release` input, built over the world's store and the route's destination. */
    readonly release?: (
      k: Composed,
      destination: string,
    ) => Pick<ContentReleaseAuthority, "covers">;
  },
) {
  const { k, time } = await brokerWorld(label);
  const s = await stub();
  const release = o.release?.(k, `127.0.0.1:${String(s.port)}`);
  let flow: RunFlow | undefined;
  const seen: unknown[] = [];
  const ms: number[] = [];
  const holder: { r?: Run } = {};
  const r = await startAsking(k, n, [[shell]], {
    time,
    host: { programs: [CALLER], grants: [...stubGrants(s.port), ...o.grants(s.port)] },
    backend: {
      brokerHop: true,
      programs: {
        [CALLER]: async (_o, request, echo) => {
          seen.push(await o.act(credentialsOf(request), holder.r as Run));
          await k.brokers.at(-1)?.flush();
          return echo?.("called");
        },
      },
    },
    edit: (request, deps) => [
      { ...request, placement: { ...request.placement, presets: [askingPreset(s.port)] } },
      {
        ...deps,
        composition: {
          ...deps.composition,
          egress: (start, d) => deps.composition.egress(start, timed(d, ms)),
        },
      },
    ],
    build: {
      flow: {
        ...o.probe,
        observe: (f) => {
          flow = f;
          o.probe?.observe?.(f);
        },
      },
      ...(release ? { release } : {}),
    },
  });
  holder.r = r;
  await r.exit();
  // Each answer, its secret-use check included, inside the broker's 2 s decider deadline.
  expect(ms.length).toBeGreaterThan(0);
  expect(Math.max(...ms)).toBeLessThan(2000);
  const events = await eventsOf(k, r.run);
  const decisions = kindsOf(events, "authority.decision.recorded")
    .filter((e) => (e.payload as { origin?: string }).origin === "egress")
    .map((e) => e.payload as { verdict: string; kinds: readonly string[] });
  const decided = kindsOf(events, "egress.request.decided").map(
    (e) => e.payload as { verdict: string; basis?: string; binding?: string },
  );
  return { k, r, s, seen, events, decisions, decided, flow: flow as RunFlow };
}
type Run = Awaited<ReturnType<typeof startAsking>>;

describe("secret use on the decider's path (AC4)", () => {
  it("permits a covered credentialed miss with its binding: the credential reaches the upstream, the decision requires its secret.use, and the census finds nothing", async () => {
    const c = await credentialed("use-permit", 70, {
      grants: (port) => [connect(70, port, "permit")],
      act: (cred) => post(cred, true),
    });
    expect(c.seen).toEqual([{ status: 200 }]);
    expect(c.s.seen).toEqual([TOOL_KEY]);
    expect(c.decisions.map((d) => [d.verdict, d.kinds])).toEqual([
      ["permit", ["net.connect", "secret.use"]],
    ]);
    expect(c.flow.checked()).toEqual([{ effect: 1, verdict: "permit", failed: [] }]);
    // REQ-SEC-447's census: the injected request's binding traces to the run's secret.use grant.
    const grants = (
      c.r.started.approvals()?.authority.view().grants({ kind: "secret.use" }) ?? []
    ).map((g) => ({ id: (g.id as unknown as { id: string }).id, kind: "secret.use" }));
    const bound = kindsOf(c.events, "secrets.bindings.bound").map((e) => e.payload) as never[];
    expect(c.decided.some((d) => d.binding !== undefined)).toBe(true);
    expect(credentialCensus({ grants, bound, decided: c.decided as never[] })).toEqual([]);
  });

  it("with the secret.use grant revoked before the miss, denies or asks it, recorded, and injects nothing", async () => {
    const c = await credentialed("use-no-grant", 71, {
      grants: (port) => [connect(71, port, "permit")],
      act: async (cred, r) => {
        const authority = r.started.approvals()?.authority;
        const use = authority
          ?.view()
          .grants({ kind: "secret.use" })
          .find((g) => (g.scope as { name?: string }).name === TOOL_KEY_NAME);
        const revoked = await authority?.revoke(
          (use?.id as unknown as { id: string }).id,
          "operator",
        );
        expect(revoked).toMatchObject({ ok: true });
        return post(cred, true);
      },
    });
    expect((c.seen[0] as { status: number }).status).toBe(403);
    expect(c.s.seen).toEqual([]);
    expect(c.decisions).toHaveLength(1);
    expect(["deny", "ask"]).toContain(c.decisions[0]?.verdict);
    expect(c.decisions[0]?.kinds).toEqual(["net.connect", "secret.use"]);
    expect(c.flow.checked()).toEqual([]);
  });

  it("denies a miss whose request fact is forged or stale default_deny: the bare request reaches nothing, and the check names its failed predicate", async () => {
    const forged: FlowProbe = { request: (f) => ({ ...f }) };
    const stale: FlowProbe = {
      generations: (g) => ({
        current: () => g.current(),
        edge: (s) => {
          const e = g.edge(s);
          return e === "erased" ? e : { ...e, storeEpoch: e.storeEpoch + 1 };
        },
      }),
    };
    for (const [n, probe] of [
      [72, forged],
      [73, stale],
    ] as const) {
      const c = await credentialed(`use-integrity-${String(n)}`, n, {
        grants: (port) => [connect(n, port, "permit")],
        probe,
        act: (cred) => post(cred, false),
      });
      // A withheld binding would strip the request's credential headers and dial it; a deny sends none of it.
      expect(c.seen).toEqual([{ status: 403, refusal: "default_deny" }]);
      expect(c.s.seen).toEqual([]);
      expect(c.decisions.map((d) => d.verdict)).toEqual(["permit"]);
      expect(c.decided.map((d) => [d.verdict, d.basis])).toEqual([["deny", "default_deny"]]);
      expect(c.flow.checked()).toEqual([
        { effect: 1, verdict: "deny", failed: ["integrity"], code: "flow_fact_unauthenticated" },
      ]);
    }
  });

  it("denies a miss whose request carries an item with no current export decision, and the upstream receives nothing", async () => {
    let flow: RunFlow | undefined;
    const items: unknown[] = [];
    const c = await credentialed("use-flow", 74, {
      grants: (port) => [connect(74, port, "permit")],
      probe: {
        exports: () => {
          items.push(flow?.requests()[0]?.fact.labeled.content);
          return items as never[];
        },
        observe: (f) => (flow = f),
      },
      act: (cred) => post(cred, false),
    });
    expect(c.seen).toEqual([{ status: 403, refusal: "default_deny" }]);
    expect(c.s.seen).toEqual([]);
    // The item is a captured reference with no export decision, never an absent one.
    expect(items).toEqual([expect.objectContaining({ digestDomain: "keyed-content@1" })]);
    expect(c.flow.checked()).toEqual([
      { effect: 1, verdict: "deny", failed: ["flow"], code: "export_undecided" },
    ]);
  });

  it("passes an approved credentialed ask through stage B: its rebuilt effect equals the decided one, and the retry carries the credential", async () => {
    const answers: Record<string, unknown> = {};
    const c = await credentialed("use-ask", 75, {
      grants: (port) => [connect(75, port, "ask")],
      act: async (cred, r) => {
        answers.asked = await post(cred, true);
        answers.answer = await answerPending(r, { scope: "run", operation: "op-2" });
        await r.started.egress?.idle();
        answers.retry = await post(cred, true);
        const reader = r.k.c.store();
        answers.decided = r.started.egress?.presented(1);
        answers.rebuilt =
          reader.ok && (await foldPresented(reader.value.ledger.reader, r.run, undefined)).get(1);
        return answers.retry;
      },
    });
    expect(answers.asked).toMatchObject({ status: 403, refusal: "approval_required" });
    expect(answers.retry).toEqual({ status: 200 });
    expect(c.s.seen).toEqual([TOOL_KEY]);
    const decided = answers.decided as ProposedEffect;
    expect(decided.requirements.map((q) => q.kind)).toEqual(["net.connect", "secret.use"]);
    expect(answers.rebuilt).toEqual(decided);
    expect(c.decisions.map((d) => d.verdict)).toEqual(["ask", "permit"]);
  });
});

/**
 * T70's authority as the engine builds it (`engineRelease`) over the world's store, its one destination
 * the route's `127.0.0.1:<port>`, and a decision of a current plaintext export of `item` to that
 * destination on `route`, under the host owner's credential.
 */
function released(k: Composed, destination: string) {
  const store = k.c.store();
  if (!store.ok) {
    throw new Error(store.error.code);
  }
  const identity = localIdentity();
  const credential = identity.openAuthSession();
  if (!credential.ok) {
    throw new Error(credential.error.code);
  }
  let n = 0;
  const { authority } = engineRelease({
    scope: SCOPE,
    ledger: store.value.ledger,
    identity,
    owner: identity.owner.principal,
    exports: [{ id: destination, deliver: async () => undefined }],
    retire: async () => undefined,
    ids: () => `disclosure-${String((n += 1))}`,
    // Only T70's `decide` and `covers` are used: no plaintext export opens here.
    disclosures: {} as never,
  });
  const decide = (item: ContentRef, route: string) =>
    authority.decide(credential.value, {
      operation: "content.export",
      selection: [{ ref: item, mediaType: "text/plain" }],
      recipient: { id: destination, route, accepts: ["text/plain"] },
      purpose: "share_review",
      limits: { bytes: 4096, items: 1, chunks: 4 },
      expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
      plaintext: true,
    });
  return { authority, decide };
}

describe("T70's release on the secret-use check (T94n.9a AC4)", () => {
  /** Run `n`, its first request item exported, and T70 deciding that export on `route` before the miss. */
  async function exported(label: string, n: number, route: (destination: string) => string) {
    let flow: RunFlow | undefined;
    let t70: ReturnType<typeof released> | undefined;
    let to = "";
    const items: ContentRef[] = [];
    const decisions: (Awaited<ReturnType<ReturnType<typeof released>["decide"]>> | undefined)[] =
      [];
    const c = await credentialed(label, n, {
      grants: (port) => [connect(n, port, "permit")],
      release: (k, destination) => ((to = destination), (t70 = released(k, destination)).authority),
      probe: { exports: () => items, observe: (f) => (flow = f) },
      act: async (cred) => {
        const item = flow?.requests()[0]?.fact.labeled.content as ContentRef;
        items.push(item);
        decisions.push(await t70?.decide(item, route(to)));
        return post(cred, true);
      },
    });
    return { ...c, to, decisions, items };
  }

  it("denies a miss whose item T70 decided for the destination on the export route: export_undecided, and the upstream receives nothing", async () => {
    const c = await exported("use-distinct", 76, () => "content.export");
    // A current plaintext decision for the destination, on the export route.
    const [d] = c.decisions;
    expect([
      c.decisions.length,
      d?.ok && [d.value.body.delivery, d.value.release?.recipient],
    ]).toEqual([1, ["plaintext", c.to]]);
    expect(c.items).toEqual([expect.objectContaining({ digestDomain: "keyed-content@1" })]);
    expect(c.seen).toEqual([{ status: 403, refusal: "default_deny" }]);
    expect(c.s.seen).toEqual([]);
    expect(c.flow.checked()).toEqual([
      { effect: 1, verdict: "deny", failed: ["flow"], code: "export_undecided" },
    ]);
  });

  it("permits a miss whose item T70 decided for the route's own destination and route: the flow predicate passes, and the credential reaches the upstream", async () => {
    const c = await exported("use-bound", 77, (destination) => destination);
    const [d] = c.decisions;
    expect([
      c.decisions.length,
      d?.ok && [d.value.body.delivery, d.value.release?.recipient],
    ]).toEqual([1, ["plaintext", c.to]]);
    expect(c.seen).toEqual([{ status: 200 }]);
    expect(c.s.seen).toEqual([TOOL_KEY]);
    expect(c.flow.checked()).toEqual([{ effect: 1, verdict: "permit", failed: [] }]);
  });
});
