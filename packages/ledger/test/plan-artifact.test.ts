// FIX.10 AC2 (a) to (d) (ADR-402; REQ-KRN-207, REQ-RUN-224, REQ-RUN-203, REQ-RUN-219): `createRun`'s
// `options.plan` commits the plan's canonical text as the structural blob `header.plan.plan` names, in
// the header group's own transaction, and refuses bytes the ref does not name. AC2 (e) is the checker's
// tenth invariant, in `invariants.test.ts` and T20's kit over `fixtures/checker.fixture.ts`. The ledger
// makes no network call; each SQLite file is in a temporary directory removed after. Synthetic values only.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { StoreScope } from "@heniochos/contracts";
import type { RunHeader } from "@heniochos/contracts/run";
import {
  type StoreAdapter,
  bytesDigest,
  createLedger,
  createMemoryStore,
  fixtureTime,
  readContent,
} from "@heniochos/ledger";
import { type SqliteStore, openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { CONVERSATION, H } from "./fixtures/drafts.fixture.js";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-fix10",
  storeEpoch: 0,
} as StoreScope;
const dir = mkdtempSync(join(tmpdir(), "heniochos-fix10-plan-"));
const opened: SqliteStore[] = [];
afterAll(() => {
  opened.forEach((s) => s.close());
  rmSync(dir, { recursive: true, force: true });
});
const utf8 = (t: string) => new TextEncoder().encode(t);
const TEXT = utf8('{"components":[],"plan":"FIX.10 fixture"}');
const PRODUCERS = [{ part: "compose" }];
const RUN = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4b10";
const structural = async (bytes: Uint8Array) => ({
  digest: await bytesDigest(bytes),
  digestDomain: "structural@1" as const,
  byteLength: bytes.byteLength,
});
const header = (plan: object | undefined, run = RUN) =>
  ({
    run,
    conversation: CONVERSATION,
    principal: "unknown",
    participantClass: "native",
    ...(plan
      ? {
          plan: {
            planDigest: H("2"),
            definitionDigest: "sdk-built",
            identified: false,
            plan,
            bindings: {},
          },
        }
      : {}),
    start: "started",
  }) as unknown as RunHeader;
const ledgerOver = (store: StoreAdapter) =>
  createLedger({}, { store, timers: fixtureTime().timers });
const kinds = async (store: StoreAdapter, run = RUN) => {
  const out: string[] = [];
  for await (const e of store.read({ kind: "run", ref: { scope: store.scope, run } } as never)) {
    out.push(e.kind);
  }
  return out;
};
const HEADER_KINDS = ["ledger.run.created", "compose.plan.bound", "ledger.run.started"];

describe("the plan committed with the header (FIX.10 AC2 (a))", () => {
  it("commits the structural blob in the header's transaction, and reads it back by its ref", async () => {
    const store = createMemoryStore({ scope: SCOPE });
    const ref = await structural(TEXT);
    const r = await ledgerOver(store).createRun(header(ref), PRODUCERS, undefined, undefined, {
      plan: TEXT,
    });
    expect(r.ok).toBe(true);
    expect(await kinds(store)).toEqual(HEADER_KINDS);
    expect(await store.blob(ref.digest)).toBeDefined();
    const read = await readContent(store, undefined, ref);
    expect(read).toMatchObject({ state: "ok", mediaType: "application/json" });
    expect(read.state === "ok" && new TextDecoder().decode(read.bytes)).toBe(
      new TextDecoder().decode(TEXT),
    );
  });

  it("writes neither the records nor the blob when the transaction faults, and commits both on the retry", async () => {
    const state = { armed: true, fired: false };
    // Point 0 is the plan's blob and 1 the first record: the blob is staged, then the group faults.
    const fault = (p: number) => {
      if (state.armed && p === 1) {
        state.fired = true;
        throw new Error("fixture fault");
      }
    };
    const store = createMemoryStore({ scope: SCOPE }, { fault });
    const ledger = ledgerOver(store);
    const ref = await structural(TEXT);
    const create = () =>
      ledger.createRun(header(ref), PRODUCERS, undefined, undefined, { plan: TEXT });
    const faulted = await create();
    expect([faulted.ok, state.fired]).toEqual([false, true]);
    expect(await kinds(store)).toEqual([]);
    expect(await store.blob(ref.digest)).toBeUndefined();
    state.armed = false;
    expect((await create()).ok).toBe(true);
    expect(await kinds(store)).toEqual(HEADER_KINDS);
    expect((await readContent(store, undefined, ref)).state).toBe("ok");
  });
});

describe("bytes the ref does not name (FIX.10 AC2 (b))", () => {
  it.each([
    ["other bytes", async () => header(await structural(TEXT)), utf8('{"plan":"another"}')],
    [
      "the named digest with another size",
      async () => header({ ...(await structural(TEXT)), byteLength: TEXT.byteLength + 1 }),
      TEXT,
    ],
    ["no plan on the header", async () => header(undefined), TEXT],
  ] as const)("refuses %s plan_artifact_mismatch, writing nothing", async (_name, h, bytes) => {
    const store = createMemoryStore({ scope: SCOPE });
    const r = await ledgerOver(store).createRun(await h(), PRODUCERS, undefined, undefined, {
      plan: bytes,
    });
    expect(r.ok ? undefined : r.error).toMatchObject({
      code: "refused",
      reason: "envelope_invalid",
      detail: { code: "plan_artifact_mismatch", path: ["plan"] },
    });
    expect(await kinds(store)).toEqual([]);
    expect(await store.blob(await bytesDigest(bytes))).toBeUndefined();
  });
});

describe("writers emit only the structural form (FIX.10 AC2 (c))", () => {
  it("refuses a header whose plan ref is keyed slot_undeclared at the plan member", async () => {
    const store = createMemoryStore({ scope: SCOPE });
    const keyed = {
      origin: SCOPE,
      erasureScope: "plans",
      epoch: 0,
      digest: `hmac-sha256:${"2".repeat(64)}`,
      digestDomain: "keyed-content@1",
      byteLength: TEXT.byteLength,
    };
    const r = await ledgerOver(store).createRun(header(keyed), PRODUCERS);
    expect(r.ok ? undefined : r.error).toMatchObject({
      code: "refused",
      detail: { code: "slot_undeclared", path: ["payload", "binding", "plan"] },
    });
    expect(await kinds(store)).toEqual([]);
  });
});

describe.each<[string, () => StoreAdapter]>([
  ["memory", () => createMemoryStore({ scope: SCOPE })],
  [
    "sqlite",
    () =>
      ((s) => (opened.push(s), s))(
        openSqliteStore({ scope: SCOPE, path: join(dir, `twice-${opened.length}.db`) }),
      ),
  ],
])("the same plan twice in one store, on the %s store (FIX.10 AC2 (d))", (_name, open) => {
  it("commits a second run of the plan, whose blob the store already holds", async () => {
    const store = open();
    const ledger = ledgerOver(store);
    const ref = await structural(TEXT);
    const runs = [RUN, "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4b11"];
    for (const run of runs) {
      const r = await ledger.createRun(header(ref, run), PRODUCERS, undefined, undefined, {
        plan: TEXT,
      });
      expect(r.ok, run).toBe(true);
      expect(await kinds(store, run)).toEqual(HEADER_KINDS);
    }
    expect((await readContent(store, undefined, ref)).state).toBe("ok");
  });
});
