import "./no-network.js";
// T94c AC1's sdk half, AC4's sdk half, AC6 and AC7's section clause (deliverables 1, 4, 6 and 7;
// ADR-300, ADR-301): the reference agent assembles through compose with its compaction strategy; the
// run's admission records `authority.grants.bound` in the header with the selected preset and the
// read-only command rules, and refuses an unparsed policy layer, a blanket mode and an off-macOS host;
// the sandbox's facts are committed as their kinds through the part sink, or the handed writer while
// the completion section is open; the workspace is materialised once before the first command; and a
// failing recorder places nothing.
import { mkdirSync, writeFileSync } from "node:fs";
import type { EventEnvelope, RecordRef, RunRef } from "@heniochos/contracts";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import type { EventDraft } from "@heniochos/contracts/run";
import { GRANT_PRESETS } from "@heniochos/authority";
import { assemble, createPlanBinder } from "@heniochos/compose";
import { contextFromAssembly } from "@heniochos/context";
import { SUMMARIZE_OLDEST } from "@heniochos/context";
import { loadWorkspaceManifest } from "@heniochos/sandbox";
import {
  ABLATE_VALIDATOR,
  type ComposedRunDeps,
  compileDefinition,
  definitionComponents,
  referenceCodingDefinition,
  referenceConversationDefinition,
  startComposedRun,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { producersOf } from "../src/defaults/run-parts.js";
import { runAdmission } from "../src/defaults/run-admission.js";
import { recordSink, runRecorder } from "../src/defaults/run-records.js";
import {
  type Composed,
  MODEL,
  backend,
  composed,
  depsOf,
  requestOf,
  runOf,
  seamsFor,
} from "./composed-support.js";
import { SCOPE, compose, world } from "./live-support.js";
import { H } from "./support.js";

const coding = () => referenceCodingDefinition({ model: MODEL });
const ROOTS = [
  {
    root: "/fixture/custody",
    purpose: "custody",
    backup: { excluded: true, exclusion: { kind: "unobserved" } },
  },
  {
    root: "/fixture/keystore",
    purpose: "keystore",
    backup: { excluded: true, exclusion: { kind: "unobserved" } },
  },
] as never;
const fillers = { tools: { source: {} } as never, instructions: { set: {} } as never };
const validator = {
  binding: {} as never,
  validate: async () => Promise.reject(new Error("unused")),
} as never;
async function events(k: Composed, run: RunRef): Promise<EventEnvelope[]> {
  const store = k.c.store();
  const out: EventEnvelope[] = [];
  if (store.ok) {
    for await (const e of store.value.ledger.reader.events(run)) {
      out.push(e);
    }
  }
  return out;
}
/** One composed run `n` over `k`, with the request and deps `edit` changes. */
async function run(
  k: Composed,
  n: number,
  edit: (
    r: ReturnType<typeof requestOf>,
    d: ComposedRunDeps,
  ) => [ReturnType<typeof requestOf>, ComposedRunDeps] = (r, d) => [r, d],
  b = backend(),
) {
  const placed = await k.modelPlacement();
  const path = `${new URL(placed.base).pathname}/v1/messages`;
  k.replay([path, path]);
  const store = k.c.store();
  const base = requestOf(k.w, n, coding());
  const seams = await seamsFor(
    base.run,
    (store.ok ? store.value.ledger.reader : undefined) as never,
    placed.credentials,
    { history: [] },
  );
  const [request, deps] = edit(base, depsOf(k, seams, b));
  const started = await startComposedRun(request, deps);
  if (!started.ok) {
    throw new Error(JSON.stringify(started.error));
  }
  const exit = (await started.value.handle.exit) as { outcome?: Record<string, unknown> };
  return { exit, events: await events(k, request.run), b };
}

describe("the compaction slot's strategy filler through compose (AC1, sdk half)", () => {
  it("assembles the reference agent, A3 and the conversation definition with definitionComponents, the compaction strategy read back", async () => {
    const run = runOf(90);
    for (const [definition, overlay] of [
      [coding(), undefined],
      [coding(), ABLATE_VALIDATOR],
      [referenceConversationDefinition({ model: MODEL }), undefined],
    ] as const) {
      const compiled = compileDefinition(definition, overlay ? { overlay } : {});
      if (!compiled.ok) {
        throw new Error("compile");
      }
      const texts = new Map<string, string>();
      const plans = {
        put: async (p: { planDigest: string; canonical: string }) =>
          (texts.set(p.planDigest, p.canonical),
          {
            origin: SCOPE,
            erasureScope: "plans",
            epoch: 0,
            digest: `hmac-sha256:${p.planDigest.slice(7)}`,
            digestDomain: "keyed-content@1",
            byteLength: 1,
          }) as never,
        get: async (d: string) => texts.get(d),
      };
      const bound = await createPlanBinder({}, { plans }).bind(run, compiled.value.resolution);
      const withValidator = compiled.value.components.some(
        (c) => c.slot === SLOT_KEYS.verifyValidator,
      );
      const a = await assemble(bound.ok ? bound.value : (undefined as never), {
        components: [
          ...definitionComponents(compiled.value, {
            ...fillers,
            ...(withValidator ? { validator } : {}),
          }),
        ],
        seams: {},
      });
      expect(a.ok ? "ok" : JSON.stringify(a.error)).toBe("ok");
      const compact = compiled.value.components.find((c) => c.kind === SUMMARIZE_OLDEST);
      const strategies = contextFromAssembly(a.ok ? a.value : (undefined as never)).compaction;
      expect(strategies.map((s) => s.instance)).toEqual([compact?.instance]);
      await (a.ok ? a.value.stop() : undefined);
    }
  });
});

describe("the composed run's admission (AC4, sdk half)", () => {
  it("records authority.grants.bound in the header group under authority, with the selected preset and the read-only command rules", async () => {
    const k = await composed("admit");
    const r = await run(k, 10);
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
    const kinds = r.events.map((e) => e.kind);
    const bound = r.events.find((e) => e.kind === "authority.grants.bound");
    expect(bound?.producer.part).toBe("authority");
    expect(kinds.indexOf("authority.grants.bound")).toBeLessThan(
      kinds.indexOf("ledger.run.started"),
    );
    const presets = JSON.stringify((bound?.payload as { presets: unknown }).presets);
    for (const id of ["heniochos/preset/coding@1", "heniochos/preset/readonly-commands@1"]) {
      expect(presets).toContain(GRANT_PRESETS[id]?.digest);
    }
  });

  it("answers within one bounded wait, and refuses an unparsed policy layer and a blanket mode with authority's codes, recording nothing", async () => {
    const headers: unknown[] = [];
    const sink = {
      append: async (g: readonly EventDraft[]) =>
        (headers.push(...g), { last: 1, head: { hash: "x" } }) as never,
    };
    const seam = (over: Partial<Parameters<typeof runAdmission>[0]> = {}) =>
      runAdmission({
        scope: SCOPE,
        config: { roots: ROOTS },
        ids: () => "id-1",
        facts: {
          mode: "interactive",
          channel: true,
          principal: "p-1",
          writableRoots: ["/fixture/w"],
        },
        placement: { id: "exec-1", kind: "exec", workspace: ["/fixture/w"] },
        selection: coding().mode,
        sandbox: () => ({
          ok: true,
          value: { sandbox: {} as never, provider: backend().provider },
        }),
        record: (s) => ({ record: async () => ({}) as RecordRef, sink: s }),
        authorizations: { use: () => null },
        writer: () => undefined,
        ...over,
      });
    const request = { run: runOf(11), spec: {} as never, sink };
    // Answered from inside authority's header seam: one bounded wait, never the header's commit.
    const timeout = new Promise((resolve) =>
      setImmediate(() => setImmediate(() => resolve("waited"))),
    );
    const answered = await Promise.race([seam().admit(request), timeout]);
    expect(answered).toMatchObject({ kind: "admitted" });
    const gb = (answered as { grantsBound?: { payload: { presets: unknown } } }).grantsBound;
    expect(Array.isArray(gb?.payload.presets)).toBe(true);
    expect((answered as { probes: unknown[] }).probes).toHaveLength(1);
    const unparsed = await seam({
      config: {
        roots: ROOTS,
        policies: [{ layer: "operator", document: { schema: "not-a-policy" } } as never],
      },
    }).admit(request);
    expect(unparsed).toMatchObject({ kind: "refused", refusal: { kind: "refused" } });
    expect(
      (unparsed as unknown as { refusal: { path?: unknown[] } }).refusal.path?.length,
    ).toBeGreaterThan(0);
    const blanket = await seam({
      selection: { ...coding().mode, mediation: "full" } as never,
    }).admit(request);
    expect(blanket).toMatchObject({
      kind: "refused",
      refusal: { code: "presence_verifier_not_admitted" },
    });
    expect(headers).toEqual([]);
  });

  it("refuses at admission off macOS through the real sandbox(request): no provider is built and no command runs", async () => {
    const k = await composed("linux");
    // The real `sandbox(request)` of a composition whose injected host facts are off macOS.
    const off = compose(
      world("linux-host", {
        macosFacts: () => ({ os: "linux", arch: "x64", kernel: "6.0" }) as never,
      }),
    );
    const b = backend();
    const r = await run(
      k,
      12,
      (req, d) => [
        req,
        { ...d, composition: { ...d.composition, sandbox: (q) => off.sandbox(q) } },
      ],
      b,
    );
    expect(r.exit.outcome).toMatchObject({ kind: "refused" });
    expect(b.calls).toEqual([]);
    expect(r.events.some((e) => e.kind.startsWith("effects."))).toBe(false);
  });
});

describe("the sandbox recorder and the materialise hook (AC6, AC7's section)", () => {
  it("commits each fact as its kind: the sandbox's through the part sink, or the handed writer while the section is open; a weakening as authority's deny", async () => {
    const run = runOf(20);
    const toSink: EventDraft[] = [];
    const toWriter: EventDraft[] = [];
    const receipt = { last: 1, head: { hash: "sha256:0" } } as never;
    let open = false;
    const route = {
      sink: { append: async (g: readonly EventDraft[]) => (toSink.push(...g), receipt) },
      writer: () =>
        ({
          run,
          append: async (g: readonly EventDraft[]) => (toWriter.push(...g), receipt),
        }) as never,
      completing: () => open,
    };
    const record = runRecorder(run, route);
    const enforced = { state: "enforced" } as const;
    const admission = {
      run,
      placement: "exec-1",
      backend: "macos",
      capabilities: H("1"),
      access: "execution-capable",
      profile: {},
      probe: {
        backend: "fixture-backend",
        capabilities: H("1"),
        profile: H("2"),
        at: "2026-01-01T00:00:00.000Z",
        level: "full",
        dimensions: {
          fsRead: enforced,
          fsWrite: enforced,
          net: enforced,
          proc: enforced,
          env: enforced,
        },
        facts: { fixture: "probe" },
      },
      enforcement: "full",
      digest: H("3"),
    } as never;
    await record({ kind: "admission", admission });
    await record({
      kind: "reference",
      reference: {
        backend: "fixture-backend",
        provider: "fixture-exec-1",
        run,
        placement: "exec-1",
        fence: { holder: "h-1", generation: 1 },
      } as never,
    });
    expect(toSink.map((d) => d.kind)).toEqual([
      "sandbox.probe.recorded",
      "sandbox.session.created",
    ]);
    await record({
      kind: "weakening-refused",
      mode: "none",
      acknowledged: false,
      refusal: { kind: "refused", code: "weaker_mode_refused", reason: "C0" },
    } as never);
    expect(toWriter.at(-1)).toMatchObject({
      kind: "authority.decision.recorded",
      payload: { verdict: "deny", code: "weaker_mode_refused" },
    });
    open = true;
    await recordSink(route).append([{ kind: "sandbox.fence.applied" } as never]);
    expect([toSink.length, toWriter.at(-1)?.kind]).toEqual([2, "sandbox.fence.applied"]);
  });

  it("materialises the workspace once before the placement's first command; a failing recorder places nothing", async () => {
    const k = await composed("materialize");
    const src = `${k.w.root}/src`;
    mkdirSync(src, { recursive: true });
    writeFileSync(`${src}/a.txt`, "a\n");
    const loaded = loadWorkspaceManifest({
      schema: "heniochos/workspace-manifest@1",
      entries: { app: { kind: "local", src, select: "all" } },
    });
    const root = `${k.w.root}/workspace`;
    const r = await run(k, 21, (req, d) => [
      { ...req, workspace: { manifest: loaded.ok ? loaded.value : (undefined as never), root } },
      d,
    ]);
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
    const kinds = r.events.map((e) => e.kind);
    expect(kinds.filter((x) => x === "sandbox.workspace.materialized")).toHaveLength(1);
    // The materialisation's own effect settles inside the test command's dispatch, before its command runs.
    expect(kinds.indexOf("sandbox.workspace.materialized")).toBeLessThan(
      kinds.lastIndexOf("effects.effect.settled"),
    );
    expect(r.exit.outcome).toMatchObject({ verification: { status: "passed" } });
    expect(r.b.calls.indexOf("exec")).toBeGreaterThan(r.b.calls.indexOf("setup"));

    const failing = backend();
    const f = await run(
      k,
      22,
      (req, d) => [
        req,
        {
          ...d,
          composition: {
            ...d.composition,
            sandbox: (q) =>
              d.composition.sandbox({
                ...q,
                record: async () => Promise.reject(new Error("store down")),
              }),
          },
        },
      ],
      failing,
    );
    expect(f.exit.outcome).not.toMatchObject({ verification: { status: "passed" } });
    expect(failing.calls.filter((c) => c === "create" || c === "exec")).toEqual([]);
  });

  it("refuses a plan with two non-silent instances of one part as producer_ambiguous", () => {
    const compiled = compileDefinition(coding());
    if (!compiled.ok) {
      throw new Error("compile");
    }
    const [one] = compiled.value.plan.instances.filter((i) => i.slot === SLOT_KEYS.verifyValidator);
    const doubled = {
      ...compiled.value,
      plan: {
        ...compiled.value.plan,
        instances: [...compiled.value.plan.instances, { ...one, id: `${one?.id}-2` }],
      },
    };
    expect(producersOf(doubled as never)).toMatchObject({
      ok: false,
      error: { code: "producer_ambiguous" },
    });
  });
});
