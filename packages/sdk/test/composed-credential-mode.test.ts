import "./no-network.js";
// T94n.8a AC1, AC2 and AC7 (deliverables 1 to 3; REQ-SEC-440's conditions (a), (c), (d), (e) and (f);
// ADR-362), on composed runs over the scope's SQLite store and T94a's sidecar. A caller names a `direct`
// route (`ModelRouteRequest.direct`) on the model seam; the host's operator layer names handles `direct`
// by name, and grants no model-route credential (`secret: null`), so no model binding compiles. The
// transport replays a request at the production preset's upstream origin at its own path, with no
// dial, and the fake `DirectSecret` answers a fake key's bytes built at run time:
// - AC1: a member the bound operator layer does not name is refused after the header, at the start and,
//   on a run that started `direct`, at the resume's hand-over; a brokered-kind cast is refused too;
// - AC2: a named run records `direct` on each call at the preset upstream, binds and mints nothing for
//   the model placement and completes; an undeclared or unparseable base is refused before any call,
//   and a base read through a getter is read once; a model binding beside a member is refused; the
//   guard's pre-call check holds;
// - AC7: the `direct` key is in no record, store file or body, only in the request's credential header.
// Fake credentials only; every root is temporary.
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import { type DirectModelRoute, referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  CAPABILITIES,
  CHECK,
  type Composed,
  DIRECT_KEY,
  type HostOptions,
  KEY,
  MODEL,
  type Scripted,
  UPSTREAM,
  composed,
  directHandle,
  eventsOf,
  install,
  ofKind,
  runScripted,
} from "./composed-support.js";
import { crashedAt, resumedBy, settleOf } from "./recovery-support.js";
import { CLEAN, scanKeys } from "./scan-support.js";

const HANDLE = "FIXTURE_DIRECT_HANDLE";
const OTHER = "FIXTURE_OTHER_HANDLE";
const coding = () => referenceCodingDefinition({ model: MODEL });
const KINDS = coding().plan.components.map((c) => c.declaration.kind);
const shell = { tool: "shell", id: "toolu_1", input: { argv: [CHECK] } };
/** A member named `HANDLE` at the preset's upstream, over the fake `DirectSecret`. */
const member = (o: Partial<DirectModelRoute> = {}): DirectModelRoute => ({
  name: HANDLE,
  baseUrl: UPSTREAM,
  handle: directHandle(),
  ...o,
});
/** The model seam with `direct` named on it. */
const named = (direct: DirectModelRoute) => ({
  model: { endpoint: MODEL.endpoint, capabilities: [CAPABILITIES], direct },
});
/** A host granting no model-route credential, whose operator layer names `names` `direct`. */
const host = (names: readonly string[] = [HANDLE]): HostOptions => ({
  secret: null,
  direct: names,
});
const payloadsOf = (events: readonly EventEnvelope[], kind: string) =>
  ofKind(events, kind).map((e) => e.payload as Record<string, unknown>);
const ADMITTED = ["egress.policy.loaded", "secrets.bindings.bound", "secrets.placement.minted"];
const DONE = { kind: "ended", outcome: { kind: "completed" } };

/** One run `n` with `direct` named on its model seam, under `o.host` (default `host()`). */
async function directRun(
  label: string,
  n: number,
  direct: DirectModelRoute,
  o: {
    readonly host?: HostOptions;
    readonly turns?: Parameters<typeof runScripted>[2];
    readonly definition?: ReturnType<typeof coding>;
  } = {},
): Promise<{ readonly k: Composed; readonly r: Scripted; readonly events: EventEnvelope[] }> {
  const k = await composed(label);
  install(k.w, KINDS);
  const r = await runScripted(k, n, o.turns ?? [[shell]], {
    seams: named(direct),
    host: o.host ?? host(),
    ...(o.definition ? { definition: o.definition } : {}),
  });
  return { k, r, events: [...(r.events ?? [])] };
}
/** A run refused `code` after its header, before any model call: nothing sent, loaded, bound or minted. */
function refusedBefore(
  x: Awaited<ReturnType<typeof directRun>>,
  code: string,
  path?: readonly string[],
) {
  expect(x.r.exit).toMatchObject({
    kind: "suspended",
    error: { code, ...(path ? { path } : {}) },
  });
  expect(x.events.map((e) => e.kind)).toContain("ledger.run.created");
  expect(x.k.sent).toEqual([]);
  expect(x.events.filter((e) => [...ADMITTED, "model.call.requested"].includes(e.kind))).toEqual(
    [],
  );
}
/** Where the `direct` key shows in `x`'s world, as booleans, so no value is printed. */
function keyIn(x: { readonly k: Composed; readonly events: readonly EventEnvelope[] }) {
  const header = (h: Record<string, string>) => Object.values(h).includes(DIRECT_KEY);
  return {
    records: JSON.stringify(x.events).includes(DIRECT_KEY),
    bodies: x.k.bodies.some((b) => new TextDecoder().decode(b).includes(DIRECT_KEY)),
    headers: x.k.heads.map(header),
    elsewhere: x.k.heads.some((h) => JSON.stringify(h).includes(DIRECT_KEY) && !header(h)),
  };
}

describe("a direct handle only when the run's recorded operator layer names it (AC1)", () => {
  it("refuses at the start a member the bound operator layer does not name, after the header, with nothing sent", async () => {
    const x = await directRun("direct-unnamed", 81, member(), { host: host([OTHER]) });
    refusedBefore(x, "credential_mode_refused", ["credentials"]);
  });

  it("refuses at the resume's hand-over a member named only by the resuming host, on a run that started direct", async () => {
    const s = await crashedAt("direct-resume", 82, [[shell]], settleOf("shell"), {
      host: host(),
      edit: (q, d) => [q, { ...d, seams: { ...d.seams, ...named(member()) } }],
    });
    // Started `direct`: its one call recorded so, and its command dispatched with its probe recorded.
    const before = await eventsOf(s.k, s.request.run as RunRef);
    expect(ofKind(before, "sandbox.probe.recorded").length).toBeGreaterThan(0);
    expect(payloadsOf(before, "model.call.requested").map((p) => p.credentialMode)).toEqual([
      "direct",
    ]);
    const r = await resumedBy(s, [], {
      host: host([OTHER]),
      deps: (d) => ({ ...d, seams: { ...d.seams, ...named(member({ name: OTHER })) } }),
    });
    expect(r.exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "credential_mode_refused" },
    });
    // Nothing acted on after the takeover: no call, effect or credential record, and nothing sent.
    const since = r.events.slice(before.length).map((e) => e.kind);
    expect(since.filter((kind) => /^(model|effects|secrets)\./u.test(kind))).toEqual([]);
    expect(r.k.sent).toEqual([]);
  });

  it("refuses a member whose handle answers the brokered kind, with nothing sent", async () => {
    const brokered = {
      kind: "brokered",
      route: "anthropic-messages",
      baseUrl: "http://127.0.0.1:9/elsewhere/anthropic-messages",
      headers: {},
    } as unknown as DirectModelRoute["handle"];
    const x = await directRun("direct-cast", 83, member({ handle: brokered }));
    refusedBefore(x, "credential_mode_refused", ["credentials"]);
  });
});

describe("the named direct run (AC2, AC7)", () => {
  it("records direct on every call at the preset upstream, binds and mints nothing for the model, and completes", async () => {
    const x = await directRun("direct-named", 84, member());
    expect(x.r.exit).toMatchObject(DONE);
    const requested = ofKind(x.events, "model.call.requested");
    expect(requested.length).toBeGreaterThan(1);
    for (const e of requested) {
      expect((e.schema as { id?: string } | undefined)?.id).toMatch(/@2$/u);
      expect(e.payload).toMatchObject({
        credentialMode: "direct",
        endpoint: { host: "api.anthropic.com", port: 443 },
      });
    }
    // Every request at the member's origin; none at the broker's listener.
    expect(x.k.sent.length).toBe(requested.length);
    expect(x.k.sent.every((u) => new URL(u).origin === UPSTREAM)).toBe(true);
    // The grants record carries the operator layer, its digest among the policies'.
    const [grants] = payloadsOf(x.events, "authority.grants.bound") as {
      set: { operator: { direct: string[]; digest: string } };
      policyDigests: string[];
    }[];
    expect(grants?.set.operator.direct).toEqual([HANDLE]);
    expect(grants?.policyDigests).toContain(grants?.set.operator.digest);
    // Relaxation 5: loaded, bound and minted, with no binding and no route minted.
    expect(payloadsOf(x.events, "secrets.bindings.bound")).toMatchObject([{ bindings: [] }]);
    expect(ofKind(x.events, "secrets.bindings.bound")[0]?.schema).toMatchObject({
      id: expect.stringMatching(/@2$/u) as unknown,
    });
    const model = (p: { placement?: unknown }) => String(p.placement).startsWith("model-");
    expect(payloadsOf(x.events, "secrets.placement.minted").filter(model)).toMatchObject([
      { bindings: [] },
    ]);
    const [credentials] = x.k.minted as unknown as { placement?: string; routes?: object }[];
    expect([model(credentials ?? {}), Object.keys(credentials?.routes ?? { none: 1 })]).toEqual([
      true,
      [],
    ]);
    // AC7: the key only in each request's credential header.
    expect(keyIn(x)).toEqual({
      records: false,
      bodies: false,
      headers: requested.map(() => true),
      elsewhere: false,
    });
    expect(scanKeys(x.k.w.home, [DIRECT_KEY, KEY])).toMatchObject(CLEAN);
  });

  it("refuses an undeclared base origin, and a base that does not parse, destination_mismatch before any call", async () => {
    const off = await directRun("direct-origin", 85, member({ baseUrl: "https://elsewhere.test" }));
    refusedBefore(off, "destination_mismatch");
    const bad = await directRun("direct-unparsed", 86, member({ baseUrl: "not a url" }));
    refusedBefore(bad, "destination_mismatch");
  });

  it("reads a getter base once: checked and dialled at the declared origin only, every call direct", async () => {
    let reads = 0;
    const getter = Object.defineProperty({ name: HANDLE, handle: directHandle() }, "baseUrl", {
      enumerable: true,
      get: () => ((reads += 1), reads === 1 ? UPSTREAM : "https://elsewhere.test"),
    }) as unknown as DirectModelRoute;
    const x = await directRun("direct-once", 87, getter);
    expect(x.k.sent.length).toBeGreaterThan(1);
    expect(x.k.sent.map((u) => new URL(u).origin)).toEqual(x.k.sent.map(() => UPSTREAM));
    expect(x.r.exit).toMatchObject(DONE);
    expect(reads).toBe(1);
    expect(payloadsOf(x.events, "model.call.requested").map((p) => p.credentialMode)).toEqual(
      x.k.sent.map(() => "direct"),
    );
  });

  it("refuses a member on a run whose host grants the model route's credential, with nothing loaded or bound", async () => {
    // The host's default model-route grant: the model placement compiles a `secret.use` binding.
    const x = await directRun("direct-both", 88, member(), { host: { direct: [HANDLE] } });
    refusedBefore(x, "credential_mode_refused");
  });

  it("holds the guard's pre-call check: a model_calls ceiling of 1 sends one request", async () => {
    const d = coding();
    const envelope = { profile: "default@1", set: { budget: { model_calls: 1 } } };
    const definition = { ...d, plan: { ...d.plan, bindings: { ...d.plan.bindings, envelope } } };
    const x = await directRun("direct-ceiling", 89, member(), {
      definition: definition as typeof d,
    });
    expect(x.k.sent).toHaveLength(1);
    expect(ofKind(x.events, "model.call.requested")).toHaveLength(1);
    expect(x.r.exit).toMatchObject({ kind: "ended", outcome: { kind: "budget_exhausted" } });
  });
});
