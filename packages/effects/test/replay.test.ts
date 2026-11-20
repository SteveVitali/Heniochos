// T38 AC4, AC5, AC6 and AC8 (REQ-RUN-440, -441, -442, -447, REQ-POS-902, REQ-SCOPE-319; SD-070,
// SD-187): the replay-mode table and its C0 admission, `inspect` over a recorded and resumed run on
// the memory and SQLite stores, and the feed wrapper honouring the delivery table. The world, the
// model provider and the gate's executor are fakes that fail on any call, so a test fails if a
// replay invokes anything. Synthetic values only.
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type EventEnvelope, type RunRef, type StreamRef, check } from "@heniochos/contracts";
import {
  type ArtifactRef,
  type ContentResult,
  type EffectOutcome,
  type EventDraft,
  type Projection,
  REPLAY_MODES,
} from "@heniochos/contracts/run";
import {
  EFFECTS_PROJECTION,
  type InspectDeps,
  REPLAY_MODE_TABLE,
  admitReplay,
  inspect,
} from "@heniochos/effects/replay";
import {
  type RunLedger,
  type StoreAdapter,
  createLedger,
  ledgerFeed,
  loadKindRegistry,
  perturbFeed,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { PRODUCERS, cref, gateRig, gateTable, proposal, spec } from "./fixtures/gate.fixture.js";
import { SCOPE } from "./fixtures/ledger.fixture.js";

const dir = mkdtempSync(join(tmpdir(), "heniochos-t38-replay-"));
const closers: (() => void)[] = [];
afterAll(() => {
  for (const c of closers) {
    c();
  }
  rmSync(dir, { recursive: true, force: true });
});
let files = 0;
const STORES = [
  { name: "memory", store: (): StoreAdapter | undefined => undefined },
  {
    name: "SQLite",
    store: (): StoreAdapter => {
      const s = openSqliteStore({ scope: SCOPE, path: join(dir, `r-${(files += 1)}.db`) });
      closers.push(() => s.close());
      return s;
    },
  },
];
const utf8 = (t: string) => new TextEncoder().encode(t);
const REPLY = "recorded fixture reply";
const schemaOf = (id: string) => ({ id, digest: `sha256:${"a".repeat(64)}` });
const modelDraft = (kind: "requested" | "completed", ref: ArtifactRef): EventDraft =>
  ({
    kind: `model.call.${kind}`,
    schema: schemaOf(`heniochos/model/call-${kind}@1`),
    scope: { turn: 1, step: 1 },
    payload:
      kind === "requested"
        ? {
            call: 1,
            purpose: "main",
            model: { endpoint: "anthropic", model: "m-1" },
            params: { maxTokens: 64, stream: true },
            endpoint: { host: "api.example.com", port: 443 },
            request: ref,
          }
        : { call: 1, stop: "end_turn", timing: { firstChunkMs: 5 }, response: ref },
  }) as unknown as EventDraft;
/** A fake that fails on any use, and records what was asked of it. */
const tripwire = (used: string[]) =>
  new Proxy(
    {},
    {
      get: (_t, name) => (
        used.push(String(name)),
        () => {
          throw new Error(`replay invoked ${String(name)}`);
        }
      ),
    },
  );
const done = (tool: string) =>
  ({ kind: "ok", tool, result: { content: cref("7"), label: cref("8") } }) as EffectOutcome;

/** A recorded run: a model call with its captured request and response, an observe effect settled, an irreversible effect left in doubt, then taken over. */
async function recordedRun(store?: StoreAdapter) {
  const r = await gateRig({
    ...(store ? { store } : {}),
    producers: [...PRODUCERS, { part: "model" }],
  });
  const req = await r.writer.content.capture({
    bytes: utf8('{"messages":["fixture"]}'),
    mediaType: "application/json",
  });
  const res = await r.writer.content.capture({ bytes: utf8(REPLY), mediaType: "text/plain" });
  if (!req.ok || !res.ok) {
    throw new Error("capture refused");
  }
  for (const d of [
    modelDraft("requested", req.value.ref),
    modelDraft("completed", res.value.ref),
  ]) {
    if (!(await r.writer.tryAppend([d])).ok) {
      throw new Error("append refused");
    }
  }
  const gate = r.gate();
  const observed = await gate.run(
    proposal(
      spec({ class: "observe", idempotency: "natural", boundary: "workspace" }),
      cref("a"),
      "acme-read",
    ),
    r.context,
    async () => done("acme-read"),
  );
  const begun = await gate.begin(proposal(spec(), cref("b")), r.context);
  if (!observed.ok || !begun.ok || !(await gate.dispatch(begun.value)).ok) {
    throw new Error("gate refused");
  }
  const resumed = await r.takeOver(2);
  return { r, resumed, response: res.value.ref };
}
const depsOf = (ledger: RunLedger, over: Partial<InspectDeps> = {}): InspectDeps => ({
  reader: ledger.reader,
  verify: (run) => ledger.verify({ kind: "run", ref: run } as StreamRef),
  content: (ref) => ledger.reader.content(ref),
  ...over,
});
const snapshot = async (ledger: RunLedger, run: RunRef) => {
  const out: EventEnvelope[] = [];
  for await (const e of ledger.reader.events(run)) {
    out.push(e);
  }
  return JSON.stringify([await ledger.reader.head(run), out]);
};

describe("heniochos/replay-mode@1 and the C0 admission (AC4)", () => {
  it("publishes every REQ-RUN-440 column for the six modes of the committed schema and the hosted row", () => {
    const schema = JSON.parse(
      readFileSync(new URL("../../contracts/schemas/replay-mode.1.json", import.meta.url), "utf8"),
    ) as { $id: string };
    expect(schema.$id).toBe("heniochos/replay-mode@1");
    expect(REPLAY_MODE_TABLE.map((e) => e.mode)).toEqual([...REPLAY_MODES, "hosted"]);
    for (const m of REPLAY_MODES) {
      expect(check(schema, m).ok, m).toBe(true);
    }
    for (const e of REPLAY_MODE_TABLE) {
      for (const col of [
        "newRun",
        "served",
        "recomputed",
        "effectClasses",
        "identical",
        "divergence",
        "erased",
        "tier",
      ] as const) {
        expect(e[col].length, `${e.mode}.${col}`).toBeGreaterThan(1);
      }
      expect(e.refusals.length, e.mode).toBeGreaterThan(0);
      expect(e.refusals.every((c) => /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u.test(c))).toBe(true);
    }
    expect(REPLAY_MODE_TABLE.filter((e) => e.c0 === "served").map((e) => [e.mode, e.tier])).toEqual(
      [
        ["inspect", "C0"],
        ["resume", "C0"],
      ],
    );
  });

  it("admits inspect and resume, and refuses every other mode, restart-from-step and time travel with typed reasons", () => {
    const code = (r: ReturnType<typeof admitReplay>) => (r.ok ? r.value.mode : r.error.code);
    expect(REPLAY_MODES.map((mode) => code(admitReplay({ mode })))).toEqual([
      "inspect",
      "replay_mode_not_served",
      "resume",
      "replay_mode_not_served",
      "replay_mode_not_served",
      "replay_mode_not_served",
    ]);
    expect([
      code(admitReplay({ mode: "inspect", restartFromStep: 2 })),
      code(admitReplay({ mode: "resume", timeTravelTo: 3 })),
      code(admitReplay({ mode: "hosted" })),
      code(admitReplay({ mode: "rewind" })),
      code(admitReplay(undefined as never)),
    ]).toEqual([
      "restart_not_served",
      "time_travel_not_served",
      "replay_mode_unknown",
      "replay_mode_unknown",
      "replay_mode_unknown",
    ]);
  });
});

describe.each(STORES)(
  "inspect over a recorded, resumed run on the $name store (AC4, AC5, AC6)",
  ({ store }) => {
    it("serves the recorded model response and effect outcomes, invokes nothing, appends nothing, and reads the same on every call", async () => {
      const { r, resumed, response } = await recordedRun(store());
      const run = r.writer.run;
      const before = await snapshot(r.ledger, run);
      const used: string[] = [];
      const deps = {
        ...depsOf(r.ledger),
        model: tripwire(used),
        gate: tripwire(used),
        executor: tripwire(used),
        world: tripwire(used),
      } as InspectDeps;
      const decided = { ...r.decide.calls };
      const head = resumed.head.seq;
      const views = [];
      for (const at of [1, 3, 5, head - 1, head]) {
        const once = await inspect(deps, run, { at, content: true });
        expect(once).toEqual(await inspect(deps, run, { at, content: true }));
        views.push(once);
      }
      expect(views.every((v) => v.ok && v.value.chain.kind === "verified")).toBe(true);
      const last = views.at(-1);
      if (!last?.ok) {
        throw new Error("inspect refused");
      }
      const served = last.value.content.find((c) => c.ref.digest === response.digest);
      expect(served?.read.state === "ok" && new TextDecoder().decode(served.read.bytes)).toBe(
        REPLY,
      );
      expect(served?.path).toEqual(["payload", "response"]);
      expect(last.value.effects.map((e) => [e.effect.ordinal, e.state, e.outcome.kind])).toEqual([
        [1, "settled", "ok"],
        [2, "in_doubt", "unknown"],
      ]);
      const after = r.gate({}, { lease: resumed.lease }, resumed);
      expect(
        await Promise.all(
          [1, 2].map(async (n) => {
            const v = await after.view(n);
            return v.ok && v.value;
          }),
        ),
      ).toEqual(last.value.effects);
      for (const request of [
        ...REPLAY_MODES.map((mode) => ({ mode })),
        { restartFromStep: 1 },
        { timeTravelTo: 3 },
      ]) {
        admitReplay(request);
      }
      expect([
        used,
        r.decide.calls,
        await snapshot(r.ledger, run),
        (await r.events(["effects.effect.dispatched"])).length,
      ]).toEqual([[], decided, before, 2]);
    });

    it("refuses a broken chain at or after its first bad position, and an unknown run or position, with typed reasons", async () => {
      const { r } = await recordedRun(store());
      const run = r.writer.run;
      const head = (await r.ledger.reader.head(run)).seq;
      const bad = 4;
      const tampered: StoreAdapter = {
        ...r.store,
        read: (s, range) =>
          (async function* () {
            for await (const e of r.store.read(s, range)) {
              yield e.seq === bad ? ({ ...e, payload: { forged: true } } as EventEnvelope) : e;
            }
          })(),
      };
      const ledger = createLedger(
        {},
        { store: tampered, registry: loadKindRegistry({ table: gateTable() }) },
      );
      const code = async (at?: number, of: RunRef = run) => {
        const v = await inspect(depsOf(ledger), of, at === undefined ? {} : { at });
        return v.ok ? v.value.chain.kind : v.error.code;
      };
      expect([
        await code(bad - 1),
        await code(bad),
        await code(),
        await code(0),
        await code(head + 1),
        await code(undefined, { ...run, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4aff" } as RunRef),
      ]).toEqual([
        "broken",
        "chain_broken",
        "chain_broken",
        "position_unavailable",
        "position_unavailable",
        "run_unknown",
      ]);
    });

    it("renders erased, unavailable and missing content as typed placeholders, and stays metadata-only unless content is asked for", async () => {
      const { r, response } = await recordedRun(store());
      const run = r.writer.run;
      const keyless = createLedger(
        {},
        { store: r.store, registry: loadKindRegistry({ table: gateTable() }) },
      );
      const erased = (ref: ArtifactRef): Promise<ContentResult> =>
        ref.digest === response.digest
          ? Promise.resolve({
              state: "erased",
              scope: { scope: SCOPE, erasureScope: "conversation:c-1" },
              by: {
                stream: {
                  kind: "control",
                  ref: { scope: SCOPE, partition: "p-1", domain: "custody", stream: "e" },
                },
                seq: 1,
                hash: `sha256:${"9".repeat(64)}`,
              },
            } as unknown as ContentResult)
          : r.ledger.reader.content(ref);
      const states = async (deps: InspectDeps, content = true) => {
        const v = await inspect(deps, run, { content });
        if (!v.ok) {
          throw new Error(v.error.code);
        }
        return [
          v.value.contentState,
          v.value.content.find((c) => c.ref.digest === response.digest)?.read,
          [...new Set(v.value.content.map((c) => c.read.state))].sort(),
        ];
      };
      const [state, read, all] = await states(depsOf(r.ledger, { content: erased }));
      expect([state, (read as ContentResult).state, all]).toEqual([
        "partial",
        "erased",
        ["erased", "missing", "ok"],
      ]);
      const [, unavailable] = await states(depsOf(keyless));
      expect(unavailable).toMatchObject({
        state: "unavailable",
        refusal: { code: "keystore_unavailable" },
      });
      expect((await states(depsOf(r.ledger), false))[2]).toEqual(["not-read"]);
      expect((await states(depsOf(r.ledger), false))[0]).toBe("metadata-only");
    });
  },
);

describe("the folds inspect shows (AC6) and the feed wrapper's delivery table (AC8)", () => {
  it("folds each injected projection to the position, through the one projectEvent, and declares the effect fold in the committed record", async () => {
    const declaration = JSON.parse(
      readFileSync(
        new URL("../../contracts/schemas/projection-declaration.1.json", import.meta.url),
        "utf8",
      ),
    ) as unknown;
    expect(check(declaration, EFFECTS_PROJECTION.declaration).ok).toBe(true);
    const { r } = await recordedRun();
    const counting: Projection<number> = {
      declaration: { ...EFFECTS_PROJECTION.declaration, id: "P-count", sources: "all" },
      apply: (_e, n) => (n ?? 0) + 1,
    };
    const keyed: Projection<number> = {
      declaration: { ...counting.declaration, id: "P-steps", rows: "per-step" },
      key: (e) => String(e.scope.step ?? "none"),
      apply: (_e, n) => (n ?? 0) + 1,
    };
    const v = await inspect(
      depsOf(r.ledger, { projections: { state: counting, transcript: keyed, budget: counting } }),
      r.writer.run,
      { at: 4 },
    );
    expect(v.ok && [v.value.state, v.value.transcript, v.value.budget, v.value.handles]).toEqual([
      4,
      { "1": 2, none: 2 },
      4,
      undefined,
    ]);
  });

  it("redelivers and reorders a feed as asked, and never redelivers an at-most-once effect's events", async () => {
    const { r } = await recordedRun();
    const source: EventEnvelope[] = [];
    for await (const e of ledgerFeed(r.ledger.reader, [r.writer.run])) {
      source.push(e);
    }
    const out: EventEnvelope[] = [];
    for await (const e of perturbFeed(source, { redeliver: () => 1, reorderWindow: 3 })) {
      out.push(e);
    }
    const count = (e: EventEnvelope) => out.filter((x) => x.seq === e.seq).length;
    const effectOf = (e: EventEnvelope) => e.scope.effect;
    expect(source.filter((e) => effectOf(e) === 2).map(count)).toEqual(
      source.filter((e) => effectOf(e) === 2).map(() => 1),
    );
    expect(source.filter((e) => effectOf(e) !== 2).every((e) => count(e) === 2)).toBe(true);
    expect(out.map((e) => e.seq)).not.toEqual([...out.map((e) => e.seq)].sort((a, b) => a - b));
    expect(new Set(out.map((e) => e.seq))).toEqual(new Set(source.map((e) => e.seq)));
  });
});

describe("no replay mode stores plaintext (T71 AC6; REQ-RUN-487)", () => {
  it("leaves no captured plaintext in the store's files after each mode, and its folds and views hold none", async () => {
    const path = join(dir, "t71-scan.db");
    const s = openSqliteStore({ scope: SCOPE, path });
    closers.push(() => s.close());
    const { r } = await recordedRun(s);
    const run = r.writer.run;
    const plaintexts = [REPLY, '{"messages":["fixture"]}'];
    const scan = () =>
      readdirSync(dir)
        .filter((f) => f.startsWith("t71-scan.db"))
        .map((f) => readFileSync(join(dir, f)).toString("latin1"));
    const clean = () => scan().every((f) => plaintexts.every((p) => !f.includes(p)));
    const results: [string, boolean, boolean][] = [];
    for (const [i, entry] of REPLAY_MODE_TABLE.entries()) {
      let held: boolean;
      if (entry.c0 === "served" && entry.mode === "inspect") {
        const v = await inspect(
          depsOf(r.ledger, { projections: { state: EFFECTS_PROJECTION } }),
          run,
          {
            content: true,
          },
        );
        // The view serves the bytes in memory; its folds, the state a snapshot would hold, carry refs only.
        held =
          v.ok && plaintexts.every((p) => !JSON.stringify({ ...v.value, content: [] }).includes(p));
      } else if (entry.c0 === "served") {
        held = (await r.takeOver(10 + i)).fence.fence > 1;
      } else {
        held = !admitReplay({ mode: entry.mode }).ok;
      }
      results.push([entry.mode, held, clean()]);
    }
    expect(scan().length).toBeGreaterThan(0);
    expect(results.filter(([, held, ok]) => !held || !ok)).toEqual([]);
    expect(results.map(([mode]) => mode)).toEqual(REPLAY_MODE_TABLE.map((e) => e.mode));
  });
});
