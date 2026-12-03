import "./no-network.js";
// T94m.3 (ADR-334): a restored store on the composed build, held until a recorded release. Each case runs
// over the restored-store world (`restored-support.ts`): T94h's engine world, its store backed up and
// restored into a new StoreId under a per-test temporary root, with T94a's sidecar and custody's
// `kek-file` provider there. The held store's lane admits a restore's custody fact only (deliverable 1),
// and governance's restore ports reach custody's restore through the recorder (deliverable 3). The hold
// and release are proven under T94l's test-only identity; production refuses both. One stand-in: the
// custody stream's commit, refused once while a case asks it to be (T94m.1's form).
import { type RunRef, digest } from "@heniochos/contracts";
import type * as LedgerPart from "@heniochos/ledger";
import { systemStream } from "@heniochos/ledger";
import { describe, expect, it, vi } from "vitest";
import { backend, depsOf, requestOf, seamsFor } from "./composed-support.js";
import { startRun } from "../src/defaults/composed-run.js";
import { custodyState, ordered, started } from "./custody-support.js";
import { CODING, type EngineWorld } from "./engine-support.js";
import { erasingIdentity } from "./erasure-support.js";
import { codeOf, streamOf } from "./governance-support.js";
import { SCOPE } from "./live-support.js";
import { RESTORED, restoredFacts, restoredWorld, sources } from "./restored-support.js";

const t = vi.hoisted(() => ({ refuse: 0 }));
vi.mock("@heniochos/ledger", async (original) => {
  const m = await original<typeof LedgerPart>();
  const scopeJournal: typeof m.scopeJournal = (ledger, context) => {
    const j = m.scopeJournal(ledger, context);
    return context.conversation !== "keystore-custody"
      ? j
      : {
          ...j,
          commit: async (groups, options) =>
            t.refuse > 0
              ? ((t.refuse -= 1),
                { ok: false, error: { at: 0, error: { code: "unavailable", cause: "test" } } })
              : j.commit(groups, options),
        };
  };
  return { ...m, scopeJournal };
});

/** A composed coding run stopped `evicted` at once (`engine-resume.test.ts`'s form), so the backup holds it open. */
async function evicted(e: EngineWorld): Promise<RunRef> {
  const definitionDigest = digest(CODING);
  const r = requestOf(e.k.w, 1, CODING);
  const run = await startRun(r, depsOf(e.k, seamsFor({ history: [] }), backend()), {
    ...(definitionDigest.ok ? { definitionDigest: definitionDigest.value } : {}),
  });
  if (!run.ok) {
    throw new Error(JSON.stringify(run.error));
  }
  run.value.run.handle.stop("evicted");
  await run.value.run.handle.exit;
  return r.run;
}
/** The policy changes on the restored store's own system stream, by kind. */
const changesOf = async (e: EngineWorld) =>
  (await streamOf(e.k, systemStream(RESTORED))).map(
    (x) => (x.payload as { change: { kind: string } }).change.kind,
  );
const refusalOf = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);
/** `run`'s resume through the engine, read in the restored store's scope (T84's view of a recovered run). */
async function resume(e: EngineWorld, recovered: RunRef, operationId: string) {
  const run = { scope: RESTORED, run: recovered.run } as RunRef;
  const expectedHead = await started(e.k).store.ledger.reader.head(run);
  return e.call("runs/resume", { operationId, run, expectedHead });
}

describe("the held store's lane on the composed build (AC1)", () => {
  it("restores through the keystore() port on a held store, its fact committed first, and refuses a ratchet before custody", async () => {
    const r = await restoredWorld("rs-lane");
    const e = await r.start();
    const { keystore, store } = started(e.k);
    expect(store.store.describe().recoveryHold).toBe(true);
    const before = await custodyState(keystore);
    expect((await keystore.ratchet()) as { code?: string }).toMatchObject({
      code: "recovery_hold",
    });
    expect((await custodyState(keystore)).epoch).toBe(before.epoch);
    const { answer, order } = await ordered(e.k, () => keystore.backup.restore(r.keys));
    expect(answer).toMatchObject({ kind: "restored", epoch: before.epoch });
    expect(order).toEqual(["commit", "answer"]);
    const generation = (answer as { generation?: number }).generation;
    expect((await restoredFacts(e.k)).map((f) => [f.kind, f.payload])).toEqual([
      [
        "keystore.restore.applied",
        {
          profile: "no-escrow",
          epoch: before.epoch,
          source: "local-file",
          generation,
          masters: "regenerated",
        },
      ],
    ]);
    expect([(generation ?? 0) > before.generation, store.store.describe().recoveryHold]).toEqual([
      true,
      true,
    ]);
  });
});

describe("the restore ports (AC3)", () => {
  it("holds a restored store under the test-only identity after its restore's fact, in fresh generations, and refuses a restored run's resume before and after the release", async () => {
    let run: RunRef | undefined;
    const r = await restoredWorld("rs-hold", {
      prepare: async (s) => void (run = await evicted(s)),
    });
    const ids = erasingIdentity();
    const e = await r.start({ identity: ids.wrap, restore: sources(r) });
    const { keystore, store, governance } = started(e.k);
    const before = await custodyState(keystore);
    const minted = await keystore.mac.mint("grant-token", "subject-1", new Uint8Array([1]));
    const held = await resume(e, run as RunRef, "op-r1");
    expect([held.result?.class, codeOf(held)]).toEqual([
      "refused-before-mutation",
      "recovery_hold",
    ]);
    const order: string[] = [];
    const off = store.ledger.onCommit((w) =>
      order.push((w.stream.ref as { stream?: string }).stream ?? w.stream.kind),
    );
    const hold = await governance.holdRestored({ session: ids.session() });
    off();
    expect(order).toEqual(["keystore-custody", "maintenance"]);
    const facts = await restoredFacts(e.k);
    const change = hold.ok ? hold.value.change : undefined;
    expect([facts.length, change]).toMatchObject([
      1,
      {
        kind: "recovery_hold",
        restoredFrom: [SCOPE.store],
        credentials: (facts[0]?.payload as { generation: number }).generation,
        source: { state: "fenced" },
        journal: { state: "checked" },
      },
    ]);
    expect([typeof change?.installation, (change?.credentials ?? 0) > before.generation]).toEqual([
      "string",
      true,
    ]);
    // A token minted before the restore no longer verifies: custody regenerated the masters (ADR-190).
    const verified =
      minted.kind === "minted"
        ? await keystore.mac.verify(minted.token, new Uint8Array([1]))
        : minted;
    expect(verified).toMatchObject({ code: "master_rotated" });
    const released = await governance.releaseHold({
      session: ids.session(),
      reason: "operator_reconciled",
    });
    expect([refusalOf(released), store.store.describe().recoveryHold]).toEqual(["ok", false]);
    const after = await resume(e, run as RunRef, "op-r2");
    expect([after.result?.class, codeOf(after)]).toEqual([
      "refused-before-mutation",
      "restored_run",
    ]);
  });

  it("records no hold when the restore's fact is refused, and a retry restores again with its own fact", async () => {
    const r = await restoredWorld("rs-refused");
    const ids = erasingIdentity();
    const e = await r.start({ identity: ids.wrap, restore: sources(r) });
    const { governance } = started(e.k);
    t.refuse = 1;
    const refused = await governance.holdRestored({ session: ids.session() });
    expect([refusalOf(refused), await changesOf(e), await restoredFacts(e.k)]).toEqual([
      "custody_unrecorded",
      [],
      [],
    ]);
    const again = await governance.holdRestored({ session: ids.session() });
    const facts = await restoredFacts(e.k);
    expect([facts.length, again.ok && again.value.change.credentials]).toEqual([
      1,
      (facts[0]?.payload as { generation: number }).generation,
    ]);
  });

  it("refuses the release while the source is unproven or the journal unavailable, and the store stays held", async () => {
    const codes = [];
    for (const [label, over] of [
      ["rs-unproven", { source: async () => ({ kind: "unproven" }) as const }],
      ["rs-nojournal", { journal: async () => "unavailable" as const }],
    ] as const) {
      const r = await restoredWorld(label);
      const ids = erasingIdentity();
      const e = await r.start({ identity: ids.wrap, restore: sources(r, over) });
      const { governance, store } = started(e.k);
      expect(refusalOf(await governance.holdRestored({ session: ids.session() }))).toBe("ok");
      const released = await governance.releaseHold({
        session: ids.session(),
        reason: "operator_reconciled",
      });
      codes.push(refusalOf(released), store.store.describe().recoveryHold);
    }
    expect(codes).toEqual(["source_unfenced", true, "journal_unavailable", true]);
  });

  it("in production, with the sources given, refuses the hold method_not_found before any restore, record or fact, and the release hold_missing", async () => {
    const r = await restoredWorld("rs-prod");
    const e = await r.start({ restore: sources(r) });
    const { keystore, store, governance } = started(e.k);
    const before = await custodyState(keystore);
    const opened = e.identity.openAuthSession();
    if (!opened.ok) {
      throw new Error(opened.error.code);
    }
    const session = opened.value;
    const hold = await governance.holdRestored({ session });
    const release = await governance.releaseHold({ session, reason: "operator_reconciled" });
    expect([refusalOf(hold), refusalOf(release)]).toEqual(["method_not_found", "hold_missing"]);
    expect([
      await custodyState(keystore),
      await changesOf(e),
      await restoredFacts(e.k),
      store.store.describe().recoveryHold,
    ]).toEqual([before, [], [], true]);
  });
});
