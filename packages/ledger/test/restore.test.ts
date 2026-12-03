// T84 AC3 (REQ-PLAT-514; L6 §4.4; D-T71-7), on SQLite, the C0 store that restores: a backup taken
// before an erasure and a redaction is restored under a new StoreId (T71), and the governance module
// records its recovery hold. The hold names a fresh installation and custody's new credential
// generation, the source's fence, and the latest deletion journal it carried in, so erased and
// redacted content stays removed. It confers no recovered authority, and a recovered open run is never
// resumed, so no missing effect is read as absent. The operator's recorded release is the one exempt
// write, after which the store's own streams never share a recovered one's key. The custody, fence and
// authority ports are stand-ins; each test removes its temporary directory. Synthetic values only.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  type ContentRef,
  type EventEnvelope,
  type RunRef,
  type StoreScope,
  type StreamRef,
  ok,
} from "@heniochos/contracts";
import type { ErasureScopeRef, PrincipalAuthSession } from "@heniochos/contracts/authority";
import {
  type CommitRequest,
  type RestorePorts,
  type RunLedger,
  type StreamWrite,
  createGenerationGate,
  createGovernance,
  createLedger,
  createSweeper,
  emptyHead,
  suspendedDraft,
  systemStream,
} from "@heniochos/ledger";
import { openSqliteStore, restoreSqliteStore } from "@heniochos/ledger/sqlite";
import { afterEach, describe, expect, it } from "vitest";
import {
  ROOTS,
  type Rig,
  SCOPE,
  cancelRun,
  erasureBody,
  header,
  modelCall,
  recordsOf,
  rig,
  utf8,
} from "./fixtures/governance.fixture.js";

const [C1, C2, C3, C4] = ["1", "2", "3", "4"].map(
  (n) => `0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4b0${n}`,
) as [string, string, string, string];
const SESSION = { session: "s-1", principal: "p-operator" } as unknown as PrincipalAuthSession;
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
const scopeOf = (c: string) =>
  ({ scope: SCOPE, erasureScope: `conversation:${c}` }) as ErasureScopeRef;
const authorize = async () => ok({ principal: "p-operator" });
const dirs: string[] = [];
const closers: (() => void)[] = [];
afterEach(() => {
  closers.splice(0).forEach((c) => c());
  dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true }));
});
const read = async (ledger: RunLedger, ref: { kind: string; ref: object }) => {
  const out: EventEnvelope[] = [];
  for await (const e of ledger.reader.stream(ref as never)) {
    out.push(e);
  }
  return out;
};
const taskOf = async (ledger: RunLedger, run: RunRef) =>
  ((await recordsOf(ledger, run))[0]?.payload as { task: ContentRef }).task;

/** The source store, its backup taken before an erasure and a redaction, and the latest deletion journal after both. */
async function source() {
  const dir = mkdtempSync(join(tmpdir(), "heniochos-t84-restore-"));
  dirs.push(dir);
  const r: Rig = rig("sqlite", dir, "a", closers);
  const gov = r.governance({ authorize });
  const kept = await r.run(1, C1, "a run still open at the backup");
  await modelCall(kept, "request", "reply");
  const d = suspendedDraft(
    { waits: [], counters: { activeMs: 1 } as never },
    { clock: r.time.clock },
  );
  await kept.tryAppend([d.ok ? d.value : (undefined as never)]);
  await kept.lease.release();
  const gone = await r.run(2, C2, "a task erased after the backup");
  await cancelRun(gone);
  const named = await r.run(3, C3, "a task naming a person, redacted after the backup");
  await cancelRun(named);
  // A scope erased before the backup: the backup's own journal keeps it erased.
  const early = await r.run(4, C4, "a task erased before the backup");
  await cancelRun(early);
  const before = await gov.erase({
    scope: scopeOf(C4),
    reason: "user_request",
    by: "p-1",
    cancelRuns: true,
    rootExclusion: ROOTS,
  });
  if (!before.ok) {
    throw new Error(before.error.code);
  }
  const base = (await gov.policy()).version;
  await gov.override({
    class: "content",
    days: 60,
    purpose: "incident_review",
    base,
    session: SESSION,
  });
  const backup = join(dir, "backup.db");
  const copy = new DatabaseSync(join(dir, "a.db"), { readOnly: true });
  copy.prepare("VACUUM INTO ?").run(backup);
  copy.close();
  const erased = await gov.erase({
    scope: scopeOf(C2),
    reason: "user_request",
    by: "p-1",
    cancelRuns: true,
    rootExclusion: ROOTS,
  });
  const created = (await recordsOf(r.gov, named.run))[0] as EventEnvelope;
  const task = (created.payload as { task: ContentRef }).task;
  const redacted = await gov.redact({
    target: { run: named.run, seq: created.seq, hash: created.hash },
    ref: task,
    rule: "fixture/pii@1",
    by: "p-1",
    redactor: {
      redact: (b) => ({
        bytes: utf8(new TextDecoder().decode(b).replace("person", "[PII]")),
        losses: [],
      }),
    },
  });
  if (!erased.ok || !redacted.ok) {
    throw new Error("the source's erasure or redaction was refused");
  }
  const journal = await read(r.gov, systemStream(SCOPE));
  return {
    dir,
    r,
    backup,
    journal,
    kept: kept.run,
    gone: gone.run,
    named: named.run,
    early: early.run,
  };
}
/** Restores the backup under a new StoreId and opens its ledger and governance over the stand-in ports. */
function restore(
  s: Awaited<ReturnType<typeof source>>,
  name: string,
  over: Partial<RestorePorts> = {},
) {
  const scope = { ...SCOPE, store: `store-t84-${name}` } as StoreScope;
  const path = join(s.dir, `${name}.db`);
  restoreSqliteStore({ backup: s.backup, path, scope });
  const open = () => {
    const store = openSqliteStore({ scope, path }, { clock: s.r.time.clock });
    closers.push(() => store.close());
    return {
      store,
      ledger: createLedger({}, { store, keystore: s.r.keys, clock: s.r.time.clock }),
    };
  };
  const { store, ledger } = open();
  const minted: string[] = [];
  const ports: RestorePorts = {
    credentials: async (installation) => (minted.push(installation), ok({ generation: 2 })),
    source: async () => ({ kind: "fenced", evidence: `sha256:${"f".repeat(64)}` }),
    journal: async () => s.journal,
    ...over,
  };
  const gov = createGovernance(ledger, {
    keystore: s.r.keys,
    erasureBody,
    clock: s.r.time.clock,
    authorize,
    restore: ports,
  });
  const view = (run: RunRef) => ({ scope, run: run.run }) as RunRef;
  return { scope, store, ledger, gov, minted, view, reopen: open };
}

describe("restore under recovery hold (AC3)", () => {
  it("lands in fresh installation and credential generations, held, with the latest deletion journal carried in", async () => {
    const s = await source();
    const b = restore(s, "b");
    const erasedTask = await taskOf(b.ledger, b.view(s.gone));
    const namedTask = await taskOf(b.ledger, b.view(s.named));
    // Before the journal check, the backup would serve the content the source redacted after it;
    // the scope erased before the backup reads erased through the recovered journal.
    expect((await b.ledger.reader.content(namedTask)).state).toBe("ok");
    expect((await b.ledger.reader.content(await taskOf(b.ledger, b.view(s.early)))).state).toBe(
      "erased",
    );
    expect(b.store.describe().recoveryHold).toBe(true);
    const held = await b.gov.holdRestored({ session: SESSION });
    if (!held.ok) {
      throw new Error(held.error.code);
    }
    expect(held.value.change).toEqual({
      kind: "recovery_hold",
      restoredFrom: [SCOPE.store],
      installation: b.minted[0],
      credentials: 2,
      source: { state: "fenced", evidence: `sha256:${"f".repeat(64)}` },
      journal: {
        state: "checked",
        head: s.journal.at(-1)?.hash,
        erased: [{ scope: scopeOf(C2), epoch: erasedTask.epoch }],
        redacted: [namedTask.digest],
      },
      open: 1,
    });
    expect(b.minted).toHaveLength(1);
    expect(b.minted[0]).toMatch(UUID_V7);
    expect((await b.ledger.reader.content(erasedTask)).state).toBe("erased");
    expect((await b.ledger.reader.content(namedTask)).state).toBe("redacted");
    expect([await b.store.blob(erasedTask.digest), await b.store.blob(namedTask.digest)]).toEqual([
      undefined,
      undefined,
    ]);
    const again = await b.gov.holdRestored({ session: SESSION });
    expect([again.ok && again.value.record.seq, b.minted.length]).toEqual([
      held.value.record.seq,
      1,
    ]);
    // Held: every write but the hold's own records is refused, and the gate refuses every run.
    const created = await b.ledger.createRun(header(C1), [{ part: "model" }]);
    expect(
      created.ok ? "created" : [created.error.code, (created.error as { cause?: string }).cause],
    ).toEqual(["unavailable", "recovery_hold"]);
    const gate = createGenerationGate(b.ledger, { clock: s.r.time.clock });
    const last = (await recordsOf(b.ledger, b.view(s.kept))).at(-1) as EventEnvelope;
    const verdict = await gate.check({
      run: b.view(s.kept),
      moment: "start-up",
      head: { kind: "committed", seq: last.seq, hash: last.hash },
    } as never);
    expect(verdict.verdict === "refuse" && verdict.reason.code).toBe("recovery_hold");
    // A second restore of the same backup mints another installation.
    const c = restore(s, "c");
    expect((await c.gov.holdRestored({ session: SESSION })).ok).toBe(true);
    expect(c.minted[0]).not.toBe(b.minted[0]);
  });

  it("is released only by the operator's recorded release, after which no recovered record confers authority or resumes", async () => {
    const s = await source();
    const b = restore(s, "b");
    expect((await b.gov.releaseHold({ session: SESSION, reason: "reconciled" })).ok).toBe(false);
    expect((await b.gov.holdRestored({ session: SESSION })).ok).toBe(true);
    const released = await b.gov.releaseHold({ session: SESSION, reason: "operator_reconciled" });
    if (!released.ok) {
      throw new Error(released.error.code);
    }
    expect(b.store.describe().recoveryHold).toBe(false);
    // The source's lengthening override is history here: the restored policy is the defaults.
    expect((await b.gov.policy()).retention.content.days).toBe(30);
    const gate = createGenerationGate(b.ledger, { clock: s.r.time.clock });
    const fresh = await b.ledger.createRun(header(C1), [{ part: "model" }]);
    if (!fresh.ok) {
      throw new Error(fresh.error.code);
    }
    const resumed: string[] = [];
    const sweeper = createSweeper({
      ledger: b.ledger,
      gate,
      clock: s.r.time.clock,
      resume: async (run) => (resumed.push(run.run), { kind: "parked" }),
    });
    const standing = new Map((await sweeper.list()).map((x) => [x.run.run, x.standing]));
    expect(standing.get(s.kept.run)).toBe("gate_refused");
    const last = (await recordsOf(b.ledger, b.view(s.kept))).at(-1) as EventEnvelope;
    const recovered = await gate.check({
      run: b.view(s.kept),
      moment: "resume",
      head: { kind: "committed", seq: last.seq, hash: last.hash },
    } as never);
    expect(recovered.verdict === "refuse" && recovered.reason.code).toBe("restored_run");
    await sweeper.sweep({ limit: 5 });
    expect(resumed).not.toContain(s.kept.run);
    // The store's own control streams are new: its system stream holds only its own records and verifies.
    const base = (await b.gov.policy()).version;
    expect(
      (
        await b.gov.override({
          class: "metadata",
          days: 120,
          purpose: "audit",
          base,
          session: SESSION,
        })
      ).ok,
    ).toBe(true);
    const own = await read(b.ledger, systemStream(b.scope));
    expect(own.map((e) => [e.kind, e.stream.ref.scope.store])).toEqual([
      ["data.policy.changed", b.scope.store],
      ["data.policy.changed", b.scope.store],
      ["data.policy.changed", b.scope.store],
    ]);
    expect((await b.ledger.verify(systemStream(b.scope))).kind).toBe("verified");
    const recoveredRows: EventEnvelope[] = [];
    for await (const e of b.store.read(systemStream(SCOPE))) {
      recoveredRows.push(e);
    }
    expect(recoveredRows.every((e) => e.stream.ref.scope.store === SCOPE.store)).toBe(true);
    expect(recoveredRows.length).toBeGreaterThan(0);
    // Another connection reads the release back from the records, never from a flag.
    expect(b.reopen().store.describe().recoveryHold).toBe(false);
  });

  it("refuses the release while the journal was unavailable or the source unfenced, and stays held", async () => {
    const s = await source();
    const noJournal = restore(s, "j", { journal: async () => "unavailable" });
    const held = await noJournal.gov.holdRestored({ session: SESSION });
    expect(held.ok && held.value.change.journal).toEqual({ state: "unavailable" });
    const r1 = await noJournal.gov.releaseHold({ session: SESSION, reason: "operator_reconciled" });
    expect(r1.ok ? "released" : r1.error.code).toBe("journal_unavailable");
    const unfenced = restore(s, "u", { source: async () => ({ kind: "unproven" }) });
    expect((await unfenced.gov.holdRestored({ session: SESSION })).ok).toBe(true);
    const r2 = await unfenced.gov.releaseHold({ session: SESSION, reason: "operator_reconciled" });
    expect(r2.ok ? "released" : r2.error.code).toBe("source_unfenced");
    expect([
      noJournal.store.describe().recoveryHold,
      unfenced.store.describe().recoveryHold,
    ]).toEqual([true, true]);
    const foreign = restore(s, "f", { journal: async () => await recordsOf(s.r.gov, s.kept) });
    const mismatch = await foreign.gov.holdRestored({ session: SESSION });
    expect(mismatch.ok ? "held" : mismatch.error.code).toBe("journal_mismatch");
  });
});

// T94m.3 deliverable 1 (ADR-334, amending ADR-278's one exempt lane): a held store also admits a
// restore's `keystore.restore.applied`, alone, on one of its own control streams other than its system
// stream, as the composition's custody recorder commits it. Each request goes to the store itself,
// since the ledger refuses some of them before the store.
describe("the held store's lane for a restore's fact (T94m.3)", () => {
  it("admits the fact alone on its own control stream, refuses every other write, and never reads it as a release", async () => {
    const s = await source();
    const b = restore(s, "lane");
    const base = s.journal[0] as EventEnvelope;
    const custody = (scope: StoreScope) =>
      ({
        kind: "control",
        ref: { scope, partition: "keystore", domain: "custody", stream: "keystore-custody" },
      }) as StreamRef;
    const own = custody(b.scope);
    const body = { profile: "no-escrow", epoch: 0, source: "local-file", generation: 3 };
    const record = (stream: StreamRef, kind: string, payload: object = body, seq = 1) =>
      ({
        ...base,
        stream,
        seq,
        kind,
        payload,
        previous: emptyHead(stream).hash,
        hash: `sha256:${String(seq).padStart(64, "0")}`,
      }) as EventEnvelope;
    const fact = (stream = own, payload?: object, seq?: number) =>
      record(stream, "keystore.restore.applied", payload, seq);
    const write = (stream: StreamRef, records: EventEnvelope[], more: object = {}): StreamWrite =>
      ({ stream, fence: 1, expected: emptyHead(stream), records, intents: [], ...more }) as never;
    const commit = (writes: StreamWrite[], more: object = {}) =>
      b.store.commit({ commit: "c-lane", writes, blobs: [], ...more } as CommitRequest);
    const run = { kind: "run", ref: { scope: b.scope, run: C1 } } as StreamRef;
    const recovery = {
      kind: "recovery",
      ref: { scope: b.scope, subject: C1, terminal: { run: C1, seq: 2 }, stream: "r-1" },
    } as unknown as StreamRef;
    const hold = record(systemStream(b.scope), "data.policy.changed", {
      change: { kind: "recovery_hold" },
    });
    const lease = { holder: "h-1", leaseMs: 1000, from: 1, expected: null, force: true };
    const refused = await Promise.all([
      commit([write(own, [record(own, "keystore.kek.rotated")])]),
      commit([write(own, [fact(), record(own, "ledger.note", body, 2)])]),
      commit([write(own, [fact()]), write(systemStream(b.scope), [hold])]),
      commit([write(systemStream(b.scope), [fact(systemStream(b.scope))])]),
      commit([write(custody(SCOPE), [fact(custody(SCOPE))])]),
      commit([write(run, [fact(run)])]),
      commit([write(recovery, [fact(recovery)])]),
      commit([write(own, [fact()])], { maintenance: { generation: 1, fenced: false } }),
      commit([write(own, [fact()])], {
        migration: { version: 2, change: "", minWriter: 1, minReader: 1 },
      }),
      commit([write(own, [fact()])], { erase: [base.hash] }),
      commit([write(own, [fact()])], {
        blobs: [{ digest: `sha256:${"b".repeat(64)}`, bytes: new Uint8Array([1]) }],
      }),
      commit([write(own, [fact()], { lease })]),
      commit([write(own, [fact()], { closes: true })]),
      commit([write(own, [])]),
    ]);
    expect(refused).toEqual(Array(14).fill({ kind: "refused", code: "recovery_hold" }));
    expect((await commit([write(own, [fact()])])).kind).toBe("committed");
    // A fact whose body names a release is no release: the store stays held, in memory and on disk.
    const head = { kind: "committed", seq: 1, hash: fact().hash };
    const named = fact(own, { ...body, change: { kind: "recovery_release" } }, 2);
    const second = await commit([write(own, [named], { expected: head })]);
    expect(second.kind).toBe("committed");
    expect([b.store.describe().recoveryHold, b.reopen().store.describe().recoveryHold]).toEqual([
      true,
      true,
    ]);
    const created = await b.ledger.createRun(header(C2), [{ part: "model" }]);
    expect(created.ok ? "created" : (created.error as { cause?: string }).cause).toBe(
      "recovery_hold",
    );
  });
});
