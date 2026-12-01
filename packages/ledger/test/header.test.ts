// T49 AC1's ledger half (REQ-ARCH-1008, REQ-RUN-202; S3:684; ADR-186): `authority.grants.bound` takes
// its place in a run's header group after the plan binding and before the strategy binding, once; out
// of that place, or in a later group, it is `header_order`. T55 states its kind-table fields over the
// bounded v4 body (ADR-204), so this suite runs on the generated table, with no fixture entry: a real
// store admits the header group that carries it. Its definition-layer requests hold `fs.read` and
// `fs.write` scopes with `paths` and an `exec` scope with `cwd` inline, at the kind's structural
// positions (T56a AC1; ADR-207), on the memory store and on a SQLite store in a temporary directory.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type JsonSchema, type StoreScope, check, kindTable } from "@heniochos/contracts";
import type { RunHeader } from "@heniochos/contracts/run";
import {
  HEADER_KINDS,
  type StoreAdapter,
  createLedger,
  createMemoryStore,
  headerGroup,
  headerOrderBreak,
  loadKindRegistry,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { STATED_DRAFTS } from "./fixtures/drafts.fixture.js";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-1",
  storeEpoch: 0,
} as StoreScope;
const SCHEMA = {
  id: "heniochos/approval-continuation/grants-bound-body-v4@1",
  digest: `sha256:${"a".repeat(64)}`,
};
const BODY = STATED_DRAFTS["authority.grants.bound"].payload;
const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  principal: "p-1",
  participantClass: "native",
  start: "started",
  grantsBound: { schema: SCHEMA, payload: BODY },
} as unknown as RunHeader;
const dir = mkdtempSync(join(tmpdir(), "heniochos-t56a-header-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const registry = () => loadKindRegistry({ table: kindTable as never });
const [C, P, G, S, R] = [
  "ledger.run.created",
  "compose.plan.bound",
  "authority.grants.bound",
  "kernel.strategy.bound",
  "ledger.run.started",
];

describe("authority.grants.bound in the header group (T49 AC1; REQ-ARCH-1008)", () => {
  it("is stated in the generated table, so a real store loads it without a fixture entry (T55)", () => {
    const spec = kindTable.find((k) => k.kind === G);
    expect([
      spec?.retention,
      spec?.tier,
      typeof spec?.maxBodyBytes,
      registry().admit(G).ok,
    ]).toEqual(["audit", "C0", "number", true]);
  });

  it("is a header kind, placed after the plan binding and before the strategy binding", () => {
    expect(HEADER_KINDS).toContain(G);
    for (const ok of [
      [C, G, R],
      [C, P, G, R],
      [C, P, G, S, R],
      [C, G, S, R],
      [C, P, S, R],
    ]) {
      expect(headerOrderBreak(ok, true), ok.join()).toBe(-1);
    }
    expect(headerOrderBreak([C, G, P, R], true)).toBe(2);
    expect(headerOrderBreak([C, S, G, R], true)).toBe(2);
    expect(headerOrderBreak([C, G, G, R], true)).toBe(2);
    expect(headerOrderBreak(["_x.note.recorded", G], false)).toBe(1);
  });

  it("is emitted from RunHeader.grantsBound and committed in the run's first group under the authority producer", async () => {
    const group = headerGroup(
      {
        ...HEADER,
        strategy: {
          schema: { id: "heniochos/kernel/strategy-bound@1", digest: `sha256:${"b".repeat(64)}` },
          payload: {},
        },
      } as RunHeader,
      { scope: SCOPE, run: "run-1" } as never,
    );
    expect(group.map((d) => d.kind)).toEqual([C, G, S, R]);
    expect(group[1]).toMatchObject({ schema: SCHEMA, payload: BODY });
    const ledger = createLedger(
      {},
      { store: createMemoryStore({ scope: SCOPE }), registry: registry() },
    );
    const w = await ledger.createRun(HEADER, [{ part: "authority" }]);
    if (!w.ok) {
      throw new Error(JSON.stringify(w.error));
    }
    const events = [];
    for await (const e of ledger.reader.events(w.value.run)) {
      events.push(e);
    }
    expect(events.map((e) => [e.seq, e.kind])).toEqual([
      [1, C],
      [2, G],
      [3, R],
    ]);
    expect(events[1]?.producer.part).toBe("authority");
    await w.value.lease.release();
  });

  it("appends a definition requesting fs.read, fs.write and exec, its paths and cwd held at the declared positions, on the memory and SQLite stores (T56a AC1)", async () => {
    const v4 = JSON.parse(
      readFileSync(
        new URL(
          "../../contracts/schemas/approval-continuation/grants-bound-body-v4.1.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as JsonSchema;
    expect(check(v4, BODY).ok).toBe(true);
    expect(BODY.admissionOutcomes.map((o) => o.request.kind)).toEqual(
      expect.arrayContaining(["fs.read", "fs.write", "exec"]),
    );
    expect(registry().get(G)?.structuralPositions).toEqual([
      "/admissionOutcomes/*/request/scope/paths",
      "/admissionOutcomes/*/request/scope/cwd",
      // Revision 2's recorded set (T94f; ADR-306), resolving in @2 only.
      "/set/grants/*/scope/paths",
      "/set/grants/*/scope/cwd",
      "/set/forbids/*/capability/scope/paths",
      "/set/forbids/*/capability/scope/cwd",
      "/set/floor/protected/*/scope/paths",
    ]);
    const sqlite = openSqliteStore({
      scope: SCOPE,
      path: join(dir, "header.db"),
      busyTimeoutMs: 1000,
    });
    try {
      for (const store of [createMemoryStore({ scope: SCOPE }), sqlite] as StoreAdapter[]) {
        const ledger = createLedger({}, { store, registry: registry() });
        const w = await ledger.createRun(HEADER, [{ part: "authority" }]);
        if (!w.ok) {
          throw new Error(JSON.stringify(w.error));
        }
        const events = [];
        for await (const e of ledger.reader.events(w.value.run)) {
          events.push(e);
        }
        expect(events[1]?.kind).toBe(G);
        expect(events[1]?.payload).toEqual(BODY);
        await w.value.lease.release();
      }
    } finally {
      sqlite.close();
    }
    // A content field beside a declared member is still refused by the store's own validation, and nothing is written.
    const beside = {
      request: {
        kind: "fs.read",
        scope: { paths: { include: ["/work/**"], except: [] }, stdout: "x" },
        required: true,
      },
      outcome: "dropped",
    };
    const ledger = createLedger(
      {},
      { store: createMemoryStore({ scope: SCOPE }), registry: registry() },
    );
    const w = await ledger.createRun(
      {
        ...HEADER,
        grantsBound: { schema: SCHEMA, payload: { ...BODY, admissionOutcomes: [beside] } },
      } as unknown as RunHeader,
      [{ part: "authority" }],
    );
    expect(
      w.ok
        ? "committed"
        : w.error.code === "refused" && [w.error.reason, w.error.detail.code, w.error.detail.path],
    ).toEqual([
      "content_inline",
      "content_field_inline",
      ["payload", "admissionOutcomes", 0, "request", "scope", "stdout"],
    ]);
  });

  it("is refused under a producer that is not authority's", async () => {
    const ledger = createLedger(
      {},
      { store: createMemoryStore({ scope: SCOPE }), registry: registry() },
    );
    const w = await ledger.createRun(HEADER, [{ part: "kernel" }]);
    expect(w.ok ? "committed" : w.error.code === "refused" && w.error.reason).toBe(
      "owner_mismatch",
    );
  });
});

// T64 AC3 (SD-128; REQ-KRN-112, REQ-POS-1115; D-T23-5): a kernel run's effective execution envelope is
// recorded on `ledger.run.created`, beside the plan's binding, every dimension a value or `not-enforced`;
// a real store commits it, its body within the regenerated cap.
describe("effectiveEnvelope on ledger.run.created (T64 AC3)", () => {
  const budget = {
    steps: 100,
    model_calls: 150,
    input_tokens: "not-enforced",
    output_tokens: "not-enforced",
    total_tokens: 3_000_000,
    cost_usd: { coefficient: "20000", scale: 2 },
    turn_wall_ms: 1_800_000,
    run_wall_ms: "not-enforced",
    sandbox_ms: 1_200_000,
    tool_calls: 300,
    spawns: 0,
    recursion_depth: 0,
    ledger_events: "not-enforced",
  };
  const guards = {
    maxConsecutiveMalformed: 3,
    maxConsecutiveToolErrors: 5,
    maxIdenticalToolErrors: 3,
    noProgressMs: 600_000,
    maxParallelCalls: 4,
  };
  const toolBatch = Object.fromEntries(
    [...Object.keys(budget), ...Object.keys(guards)].map((k, i) => [
      k,
      (["before", "after", "both"] as const)[i % 3],
    ]),
  );
  const effectiveEnvelope = { profile: "default@1", budget, guards, toolBatch };

  it("is copied from the header into the created body and committed on the memory and SQLite stores", async () => {
    const schema = JSON.parse(
      readFileSync(
        new URL("../../contracts/schemas/ledger/run-created.1.json", import.meta.url),
        "utf8",
      ),
    ) as JsonSchema;
    const group = headerGroup(
      {
        conversation: HEADER.conversation,
        principal: "p-1",
        participantClass: "native",
        start: "started",
        effectiveEnvelope,
      } as unknown as RunHeader,
      { scope: SCOPE, run: "run-1" } as never,
    );
    expect(group[0]?.payload).toMatchObject({ effectiveEnvelope });
    expect(check(schema, group[0]?.payload).ok).toBe(true);
    expect(
      check(schema, {
        ...(group[0]?.payload as object),
        effectiveEnvelope: { ...effectiveEnvelope, budget: { ...budget, steps: undefined } },
      }).ok,
    ).toBe(false);
    const sqlite = openSqliteStore({
      scope: SCOPE,
      path: join(dir, "envelope.db"),
      busyTimeoutMs: 1000,
    });
    try {
      for (const store of [createMemoryStore({ scope: SCOPE }), sqlite] as StoreAdapter[]) {
        const ledger = createLedger({}, { store, registry: registry() });
        const w = await ledger.createRun(
          {
            conversation: HEADER.conversation,
            principal: "p-1",
            participantClass: "native",
            start: "started",
            effectiveEnvelope,
          } as unknown as RunHeader,
          [{ part: "ledger" }],
        );
        if (!w.ok) {
          throw new Error(JSON.stringify(w.error));
        }
        const events = [];
        for await (const e of ledger.reader.events(w.value.run)) {
          events.push(e);
        }
        expect(events.map((e) => e.kind)).toEqual([C, R]);
        expect((events[0]?.payload as { effectiveEnvelope?: unknown }).effectiveEnvelope).toEqual(
          effectiveEnvelope,
        );
        await w.value.lease.release();
      }
    } finally {
      sqlite.close();
    }
  });
});
