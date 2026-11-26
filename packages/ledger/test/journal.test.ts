// T58 (SD-078; spec §2.6 D1, ADR-06; REQ-ARCH-903, REQ-HST-219; ADR-209): `scopeJournal`, `contracts`'
// `ScopeJournal` seam over the ledger's one transaction, which `authority`'s approval stages take injected.
// On the memory store and a SQLite store in a temporary directory: stage B's group commits on a run's
// authority control journal and reads back; a control-only kind is refused on the run stream; a run
// group and a control group commit as one transaction, and the store's fault hook between them leaves
// neither; a stale head conflicts and writes nothing. The drafts are the stated fixture bodies.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EventEnvelope, StoreScope, StreamRef } from "@heniochos/contracts";
import type { EventDraft, RunHeader, ScopeJournal } from "@heniochos/contracts/run";
import {
  type StoreAdapter,
  createLedger,
  createMemoryStore,
  loadKindRegistry,
  scopeJournal,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { CONVERSATION, STATED_DRAFTS } from "./fixtures/drafts.fixture.js";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-1",
  storeEpoch: 0,
} as StoreScope;
const HEADER = {
  conversation: CONVERSATION,
  principal: "p-1",
  participantClass: "native",
  start: "started",
} as unknown as RunHeader;
const dir = mkdtempSync(join(tmpdir(), "heniochos-t58-journal-"));
const opened: { close(): void }[] = [];
afterAll(() => {
  for (const s of opened) {
    s.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
const D = STATED_DRAFTS as unknown as Record<string, EventDraft>;
const B_GROUP = [
  D["authority.issuance.pending"],
  D["authority.issuance.issued"],
  D["authority.grant.issued"],
] as EventDraft[];
const STORES: readonly [string, (fault?: (point: number) => void) => StoreAdapter][] = [
  ["memory", (fault) => createMemoryStore({ scope: SCOPE }, fault ? { fault } : {})],
  [
    "sqlite",
    (fault) =>
      ((s) => (opened.push(s), s))(
        openSqliteStore(
          { scope: SCOPE, path: join(dir, `${opened.length}.db`), busyTimeoutMs: 1000 },
          fault ? { fault } : {},
        ),
      ),
  ],
];
const all = async (journal: ScopeJournal, s: StreamRef) => {
  const out: EventEnvelope[] = [];
  for await (const e of journal.read(s)) {
    out.push(e);
  }
  return out;
};

describe.each(STORES)("the scope journal on the %s store (T58; ADR-209)", (_name, open) => {
  const rig = async (fault?: (point: number) => void) => {
    const ledger = createLedger({}, { store: open(fault), registry: loadKindRegistry() });
    const w = await ledger.createRun(HEADER, [{ part: "authority" }]);
    if (!w.ok) {
      throw new Error(JSON.stringify(w.error));
    }
    const journal = scopeJournal(ledger, {
      producers: [{ part: "authority" }],
      conversation: CONVERSATION,
    });
    const stream = {
      kind: "control",
      ref: { scope: SCOPE, partition: "p-1", domain: "authority", stream: w.value.run.run },
    } as unknown as StreamRef;
    return { ledger, writer: w.value, journal, stream };
  };

  it("commits stage B's group on a run's authority journal, reads it back in order, and conflicts on a stale head", async () => {
    const { journal, stream, writer } = await rig();
    const empty = await journal.head(stream);
    const r = await journal.commit([{ to: { stream, expected: empty }, group: B_GROUP }]);
    expect(r.ok).toBe(true);
    const records = await all(journal, stream);
    expect([
      records.map((e) => e.kind),
      new Set(records.map((e) => e.commit)).size,
      records.every((e) => e.producer.part === "authority"),
    ]).toEqual([B_GROUP.map((d) => d.kind), 1, true]);
    expect(await journal.head(stream)).toMatchObject({
      kind: "committed",
      seq: 3,
      hash: records[2]?.hash,
    });
    expect((await all(journal, stream)).filter((e) => e.seq > 1).length).toBe(2);
    const stale = await journal.commit([
      { to: { stream, expected: empty }, group: [D["authority.issuance.refused"] as EventDraft] },
    ]);
    expect([
      stale.ok,
      !stale.ok && stale.error.error.code,
      (await all(journal, stream)).length,
    ]).toEqual([false, "conflict", 3]);
    await writer.lease.release();
  });

  it("refuses a control-only kind on the run stream, writing nothing", async () => {
    const { journal, writer } = await rig();
    const before = writer.head.seq;
    const r = await journal.commit([
      { to: writer, group: [D["authority.issuance.issued"] as EventDraft] },
    ]);
    expect(!r.ok && r.error.error.code === "refused" && r.error.error.detail.code).toBe(
      "stream_not_allowed",
    );
    expect(writer.head.seq).toBe(before);
    await writer.lease.release();
  });

  it("commits a run group and a control group as one transaction, and a store fault between them leaves neither", async () => {
    const armed = { point: -1 };
    const { journal, stream, writer, ledger } = await rig((p) => {
      if (p === armed.point) {
        throw new Error("store fault");
      }
    });
    const runEvents = async () => {
      const out: EventEnvelope[] = [];
      for await (const e of ledger.reader.events(writer.run)) {
        out.push(e);
      }
      return out;
    };
    const before = (await runEvents()).length;
    armed.point = 1;
    const torn = await journal.commit([
      { to: writer, group: [D["authority.decision.recorded"] as EventDraft] },
      {
        to: { stream, expected: await journal.head(stream) },
        group: [D["authority.authorization.use_refused"] as EventDraft],
      },
    ]);
    expect([torn.ok, (await runEvents()).length, (await all(journal, stream)).length]).toEqual([
      false,
      before,
      0,
    ]);
    armed.point = -1;
    const joint = await journal.commit([
      { to: writer, group: [D["authority.decision.recorded"] as EventDraft] },
      {
        to: { stream, expected: await journal.head(stream) },
        group: [D["authority.authorization.use_refused"] as EventDraft],
      },
    ]);
    expect(joint.ok).toBe(true);
    const run = (await runEvents()).at(-1);
    const control = (await all(journal, stream))[0];
    expect([run?.kind, control?.kind, run?.commit === control?.commit]).toEqual([
      "authority.decision.recorded",
      "authority.authorization.use_refused",
      true,
    ]);
    await writer.lease.release();
  });

  // T80 AC4 and AC6 (REQ-SEC-314, REQ-SEC-342; A-13; ADR-264): the instructions loader writes `trust`'s
  // C0 facts, its admissions to a principal's authority stream and its load checks to the run's, under
  // the `trust` producer; the store loads the five kinds at C0 and refuses each on the other stream.
  it("takes the loader's trust facts under producer trust, admissions on a principal's authority stream and loads on the run's", async () => {
    const { ledger } = await rig();
    // A run's writer appends under the producers its run was created with, so the composition adds `trust`.
    const created = await ledger.createRun(HEADER, [{ part: "kernel" }, { part: "trust" }]);
    if (!created.ok) {
      throw new Error(JSON.stringify(created.error));
    }
    const writer = created.value;
    const trust = scopeJournal(ledger, {
      producers: [{ part: "trust" }],
      conversation: CONVERSATION,
    });
    const admissions = {
      kind: "control",
      ref: { scope: SCOPE, partition: "p-1", domain: "authority", stream: "trust-admissions" },
    } as unknown as StreamRef;
    const facts = ["proposed", "recorded", "status"].map(
      (k) => D[`trust.admission.${k}`] as EventDraft,
    );
    const loads = [D["trust.load.verified"], D["trust.load.refused"]] as EventDraft[];
    const r = await trust.commit([
      { to: { stream: admissions, expected: await trust.head(admissions) }, group: facts },
      { to: writer, group: loads },
    ]);
    const control = await all(trust, admissions);
    const runLoads: string[] = [];
    for await (const e of ledger.reader.events(writer.run)) {
      if (e.kind.startsWith("trust.")) {
        runLoads.push(`${e.kind}:${e.producer.part}`);
      }
    }
    const wrong = await Promise.all([
      trust.commit([{ to: writer, group: [D["trust.admission.recorded"] as EventDraft] }]),
      trust.commit([
        {
          to: { stream: admissions, expected: await trust.head(admissions) },
          group: [D["trust.load.verified"] as EventDraft],
        },
      ]),
    ]);
    expect([
      r.ok,
      control.map((e) => e.kind),
      control.every((e) => e.producer.part === "trust"),
      runLoads,
      wrong.map((w) => !w.ok && w.error.error.code === "refused" && w.error.error.detail.code),
    ]).toEqual([
      true,
      ["trust.admission.proposed", "trust.admission.recorded", "trust.admission.status"],
      true,
      ["trust.load.verified:trust", "trust.load.refused:trust"],
      ["stream_not_allowed", "stream_not_allowed"],
    ]);
    expect(
      loadKindRegistry()
        .refused()
        .filter((x) => x.kind.startsWith("trust."))
        .map((x) => x.kind),
    ).toEqual(["trust.verification.performed", "trust.workspace.evaluated"]);
    await writer.lease.release();
  });
});
