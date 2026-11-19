// T42 (SD-074, SD-199): the C0 persisted wait. Trigger admission (AC2), no private queue (AC2), the
// approval deadline as the target acceptance TTL and the held wait (AC3, Amendment 1 A-17), content
// encrypted from its first write with a byte scan of the SQLite file (AC6), the long-HITL refusal and
// counters across a reconstructed stop (AC7), and the suspension schema held equal to its file. Fixture
// time only; no test waits on a clock.
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type EventEnvelope, type RunRef, digest } from "@heniochos/contracts";
import type { ExecutionEnvelopePolicy, TriggerSpec, WaitRecord } from "@heniochos/contracts/run";
import {
  WAIT_SCHEMAS,
  admitTrigger,
  approvalWait,
  createLedger,
  longHitl,
  readWaits,
  recordStop,
  suspendedDraft,
  testKeystore,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import ts from "typescript";
import { afterAll, describe, expect, it } from "vitest";
import {
  COUNTERS,
  HEADER,
  PRODUCERS,
  SCOPE,
  approvalDraft,
  rig,
} from "./fixtures/waits.fixture.js";

const RUN = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c" } as RunRef;
const trigger = (source: unknown, tier = "wait", run: RunRef = RUN): TriggerSpec =>
  ({ source, target: { kind: "run", run }, tier }) as TriggerSpec;
const timer = (id: string, at: string): WaitRecord =>
  ({ id, source: { kind: "timer", at }, tier: "wait", ttl: { kind: "held" } }) as WaitRecord;
const input = (id: string): WaitRecord =>
  ({
    id,
    source: { kind: "input", operation: `op-${id}` },
    tier: "manual",
    ttl: { kind: "held" },
  }) as WaitRecord;
const lastOf = async (
  l: { reader: { events(r: RunRef): AsyncIterable<EventEnvelope> } },
  run: RunRef,
  kind: string,
) => {
  let e: EventEnvelope | undefined;
  for await (const x of l.reader.events(run)) {
    if (x.kind === kind) {
      e = x;
    }
  }
  return e as EventEnvelope;
};
const dirs: string[] = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

describe("C0 trigger admission (REQ-RUN-603, REQ-ARCH-220)", () => {
  it("admits the run-local sources on the wait and manual tiers, and refuses later kinds and tiers with a typed reason", () => {
    const c0 = [
      { kind: "timer", at: "2026-11-02T00:00:00.000Z" },
      {
        kind: "hitl_response",
        approval: "ap-1",
        effect: 1,
        request: { seq: 3, hash: `sha256:${"1".repeat(64)}` },
      },
      { kind: "input", operation: "op-1" },
    ];
    for (const s of c0) {
      for (const tier of ["wait", "manual"]) {
        expect(admitTrigger(trigger(s, tier), RUN).ok).toBe(true);
      }
    }
    for (const s of [
      { kind: "cron", expression: "*/5 * * * *" },
      { kind: "interval", everyMs: 60_000 },
      { kind: "source", source: "webhook-1" },
    ]) {
      expect(admitTrigger(trigger(s), RUN)).toMatchObject({
        ok: false,
        error: { code: "unsupported_source" },
      });
    }
    for (const tier of ["deadline", "scheduler"]) {
      expect(admitTrigger(trigger(c0[0], tier), RUN)).toMatchObject({
        ok: false,
        error: { code: "tier_unsupported" },
      });
    }
    expect(
      admitTrigger(
        trigger(c0[0], "wait", { ...RUN, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5d" } as RunRef),
        RUN,
      ),
    ).toMatchObject({ ok: false, error: { code: "target_unsupported" } });
  });

  it("keeps no private queue: the wait and sweep modules hold no timer and no module-level collection", () => {
    for (const f of ["waits.ts", "sweep.ts"]) {
      const src = readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
      expect(src, f).not.toMatch(/\b(setTimeout|setInterval|setImmediate|queueMicrotask)\b/);
      // Module-level declarations, read from the syntax tree so that a wrapped declaration still counts.
      const statements = ts
        .createSourceFile(f, src, ts.ScriptTarget.Latest, true)
        .statements.filter(ts.isVariableStatement);
      const bare = (e: ts.Expression): ts.Expression =>
        ts.isAsExpression(e) || ts.isSatisfiesExpression(e) || ts.isParenthesizedExpression(e)
          ? bare(e.expression)
          : e;
      const isCollection = (e: ts.Expression): boolean =>
        (ts.isNewExpression(e) &&
          ts.isIdentifier(e.expression) &&
          ["Map", "Set", "WeakMap", "Array"].includes(e.expression.text)) ||
        (ts.isArrayLiteralExpression(e) && e.elements.length === 0);
      const collections = statements
        .flatMap((s) => [...s.declarationList.declarations])
        .filter((d) => d.initializer !== undefined && isCollection(bare(d.initializer)));
      expect(
        collections.map((d) => d.name.getText()),
        f,
      ).toEqual([]);
      expect(
        statements.filter((s) => (s.declarationList.flags & ts.NodeFlags.Let) !== 0).length,
        f,
      ).toBe(0);
    }
  });
});

describe("the wait record and its TTL (REQ-RUN-601, REQ-ARCH-220; Amendment 1, A-17)", () => {
  it("takes the approval request's recorded deadline as the TTL; any other wait is held and no clock expires it", async () => {
    const r = rig();
    const w = await r.run(1);
    await w.append([approvalDraft(w.run, 1, "2026-11-01T01:00:00.000Z")]);
    const request = await lastOf(r.process(1), w.run, "authority.approval.requested");
    const approval = approvalWait(request, "w-approval");
    expect(approval).toMatchObject({
      ok: true,
      value: {
        ttl: { kind: "deadline", at: "2026-11-01T01:00:00.000Z" },
        source: {
          kind: "hitl_response",
          approval: "ap-1",
          effect: 1,
          request: { seq: request.seq, hash: request.hash },
        },
      },
    });
    if (!approval.ok) {
      return;
    }
    // A wait record cannot move its approval's deadline: a later TTL in the record is read as the request's.
    const forged = {
      ...approval.value,
      ttl: { kind: "deadline", at: "2099-01-01T00:00:00.000Z" },
    } as WaitRecord;
    const draft = suspendedDraft(
      {
        waits: [forged, timer("w-timer", "2026-11-01T00:30:00.000Z"), input("w-input")],
        counters: COUNTERS,
      },
      { clock: r.time.clock },
    );
    expect(draft.ok).toBe(true);
    if (draft.ok) {
      await w.append([draft.value]);
    }
    const at = (ms: number) =>
      readWaits(r.process(2).reader, w.run, Date.parse("2026-11-01T00:00:00.000Z") + ms);
    expect((await at(0)).waits.map((x) => x.state)).toEqual(["pending", "pending", "pending"]);
    expect((await at(0)).ready).toBe(false);
    expect((await at(30 * 60_000)).waits.map((x) => x.state)).toEqual([
      "pending",
      "due",
      "pending",
    ]);
    expect((await at(60 * 60_000)).waits.map((x) => [x.state, x.at])).toEqual([
      ["expired", "2026-11-01T01:00:00.000Z"],
      ["due", "2026-11-01T00:30:00.000Z"],
      ["pending", undefined],
    ]);
    // A hundred years on, the held input wait is still pending: only its input resolves it.
    expect((await at(100 * 365 * 86_400_000)).waits[2]?.state).toBe("pending");
  });

  it("refuses a TTL on a wait with no approval deadline, a held approval, duplicate identities and too many waits", () => {
    const ttl = {
      ...timer("t", "2026-11-02T00:00:00.000Z"),
      ttl: { kind: "deadline", at: "2026-11-03T00:00:00.000Z" },
    } as WaitRecord;
    expect(suspendedDraft({ waits: [ttl], counters: COUNTERS })).toMatchObject({
      ok: false,
      error: { code: "ttl_unsupported" },
    });
    const held = {
      id: "a",
      source: {
        kind: "hitl_response",
        approval: "ap-1",
        effect: 1,
        request: { seq: 2, hash: `sha256:${"1".repeat(64)}` },
      },
      tier: "wait",
      ttl: { kind: "held" },
    } as WaitRecord;
    expect(suspendedDraft({ waits: [held], counters: COUNTERS })).toMatchObject({
      ok: false,
      error: { code: "ttl_unsupported" },
    });
    expect(suspendedDraft({ waits: [input("x"), input("x")], counters: COUNTERS })).toMatchObject({
      ok: false,
      error: { code: "wait_duplicate" },
    });
    expect(
      suspendedDraft({
        waits: Array.from({ length: 17 }, (_, i) => input(`w${i}`)),
        counters: COUNTERS,
      }),
    ).toMatchObject({ ok: false, error: { code: "waits_over_limit" } });
    expect(
      suspendedDraft({
        waits: [{ ...input("y"), tier: "scheduler" } as WaitRecord],
        counters: COUNTERS,
      }),
    ).toMatchObject({ ok: false, error: { code: "tier_unsupported" } });
  });

  it("has a kernel-free adoption example: it imports the ledger alone, with no kernel, server, reference agent, sdk or channel adapter (REQ-RUN-633)", () => {
    const src = readFileSync(new URL("../../../examples/ledger/waits.ts", import.meta.url), "utf8");
    const imports = [...src.matchAll(/^import [^;]* from "([^"]+)";$/gm)].map((m) => m[1]);
    expect(imports).toEqual(["@heniochos/ledger"]);
    expect(
      readFileSync(new URL("../../../examples/ledger/registry.ts", import.meta.url), "utf8"),
    ).toContain('from "./waits.js"');
  });

  it("names the committed suspension schema", () => {
    const schema = JSON.parse(
      readFileSync(
        new URL("../../contracts/schemas/ledger/run-suspended.1.json", import.meta.url),
        "utf8",
      ),
    ) as unknown;
    expect((digest(schema) as { value: string }).value).toBe(
      WAIT_SCHEMAS["ledger.run.suspended"].digest,
    );
  });
});

describe("captured content in waits (REQ-RUN-615)", () => {
  it("seals approval and trigger content from its first write: a byte scan of the store finds no plaintext, and a wake carries none", async () => {
    const dir = mkdtempSync(join(tmpdir(), "heniochos-t42-waits-"));
    dirs.push(dir);
    const store = openSqliteStore({ scope: SCOPE, path: join(dir, "store.db") });
    const ledger = createLedger({}, { store, keystore: testKeystore() });
    const wakes: unknown[] = [];
    ledger.onCommit((w) => wakes.push(w));
    const PREVIEW = "PREVIEW-T42-plaintext-approve-transfer-to-acct-0042";
    const TRIGGER = "TRIGGER-T42-plaintext-resume-when-the-report-lands";
    const created = await ledger.createRun(HEADER, PRODUCERS);
    if (!created.ok) {
      throw new Error(created.error.code);
    }
    const w = created.value;
    const preview = await w.content.capture({
      bytes: new TextEncoder().encode(PREVIEW),
      mediaType: "text/plain",
    });
    const content = await w.content.capture({
      bytes: new TextEncoder().encode(TRIGGER),
      mediaType: "text/plain",
    });
    if (!preview.ok || !content.ok) {
      throw new Error("capture refused");
    }
    await w.append([
      approvalDraft(w.run, 1, "2026-11-20T00:00:00.000Z", preview.value.ref as never),
    ]);
    const draft = suspendedDraft({
      waits: [{ ...input("w-1"), content: content.value.ref } as unknown as WaitRecord],
      counters: COUNTERS,
    });
    if (!draft.ok) {
      throw new Error(draft.error.code);
    }
    await w.append([draft.value]);
    const waits = await readWaits(ledger.reader, w.run, Date.now());
    expect(waits.waits[0]?.record.content).toEqual(content.value.ref);
    expect(
      ((await ledger.reader.content(content.value.ref)) as { bytes?: Uint8Array }).bytes,
    ).toEqual(new TextEncoder().encode(TRIGGER));
    store.close();
    for (const f of readdirSync(dir)) {
      const bytes = readFileSync(join(dir, f)).toString("latin1");
      for (const p of [PREVIEW, TRIGGER, "PREVIEW-T42", "TRIGGER-T42"]) {
        expect(bytes.includes(p), `${f} ${p}`).toBe(false);
      }
    }
    expect(wakes.length).toBeGreaterThan(0);
    for (const k of wakes) {
      expect(Object.keys(k as object).sort()).toEqual(["head", "stream"]);
    }
    expect(JSON.stringify(wakes)).not.toMatch(/PREVIEW-T42|TRIGGER-T42/);
  }, 20_000);
});

describe("the long-HITL C0 slice (REQ-RUN-624; SD-199, OQ-12 A)", () => {
  /** K1's proposed ordinary profile (R5 §4.3): 15-minute approval and step timeouts, a 10-minute no-progress guard, a 30-minute turn wall. */
  const policy = Object.freeze({
    profile: "default@1",
    timeouts: Object.freeze({
      modelFirstChunkMs: 60_000,
      modelCallMs: 600_000,
      toolCallMs: 300_000,
      stepMs: 900_000,
      approvalDeadlineMs: 900_000,
    }),
    guards: Object.freeze({
      maxConsecutiveMalformed: 3,
      maxConsecutiveToolErrors: 5,
      maxIdenticalToolErrors: 3,
      noProgressMs: 600_000,
      maxParallelCalls: 4,
    }),
    budget: Object.freeze({ turn_wall_ms: 1_800_000, run_wall_ms: "not-enforced" }),
  }) as unknown as ExecutionEnvelopePolicy;
  const before = JSON.stringify(policy);

  it("refuses a long-HITL profile and a wait past the earliest bound with SD-199's value naming that bound; relaxes no default", () => {
    const earliest = { clock: "noProgressMs", ms: 600_000 };
    expect(longHitl(policy, { profile: "long-hitl@1" })).toEqual({
      ok: false,
      error: { code: "long_hitl_unsupported", earliest, requested: { profile: "long-hitl@1" } },
    });
    expect(longHitl(policy, { waitMs: 48 * 3_600_000 })).toEqual({
      ok: false,
      error: { code: "long_hitl_unsupported", earliest, requested: { waitMs: 172_800_000 } },
    });
    expect(longHitl(policy, { waitMs: 5 * 60_000 })).toEqual({ ok: true, value: { earliest } });
    expect(longHitl(policy, { waitMs: 600_000 }).ok).toBe(true);
    const longer = {
      ...policy,
      guards: { ...policy.guards, noProgressMs: 0 },
    } as ExecutionEnvelopePolicy;
    expect(longHitl(longer, { waitMs: 899_999 })).toEqual({
      ok: true,
      value: { earliest: { clock: "approvalDeadlineMs", ms: 900_000 } },
    });
    expect(JSON.stringify(policy)).toBe(before);
  });

  it("carries the counters unchanged across a crash and records the uncertain interval; a clean release records none", async () => {
    const r = rig();
    const w = await r.run(1);
    const draft = suspendedDraft(
      { waits: [input("w-1")], counters: COUNTERS },
      { clock: r.time.clock },
    );
    if (!draft.ok) {
      throw new Error(draft.error.code);
    }
    await w.append([draft.value]);
    r.time.advance(1_000);
    await w.append([approvalDraft(w.run, 1, "2026-11-02T00:00:00.000Z")]);
    const last = await lastOf(r.process(1), w.run, "authority.approval.requested");
    r.dead.add(1);
    r.time.advance(45_000);
    const taken = await r.process(2).acquire(w.run, PRODUCERS);
    if (!taken.ok) {
      throw new Error(taken.error.code);
    }
    const stop = await recordStop(taken.value.writer, r.process(2).reader);
    expect(stop.ok && stop.value?.seq).toBe(await r.head(w.run));
    const body = (await lastOf(r.process(2), w.run, "ledger.run.suspended")).payload;
    const resumedAt = (await lastOf(r.process(2), w.run, "ledger.run.resumed")).at;
    expect(body).toEqual({
      waits: [input("w-1")],
      counters: COUNTERS,
      clock: { confirmedAt: last.at, uncertain: { from: last.at, to: resumedAt } },
      driverStop: "crashed",
      reconstructed: true,
    });
    // A second takeover right after a recorded stop, and a clean release, reconstruct nothing.
    await taken.value.lease.release();
    const again = await r.process(3).acquire(w.run, PRODUCERS);
    if (!again.ok) {
      throw new Error(again.error.code);
    }
    const head = await r.head(w.run);
    expect(await recordStop(again.value.writer, r.process(3).reader)).toEqual({
      ok: true,
      value: undefined,
    });
    expect(await r.head(w.run)).toBe(head);
  });
});
