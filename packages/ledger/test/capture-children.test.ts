// T94k deliverable 2's ledger half (REQ-RUN-219; ADR-319): `CaptureOptions.children` names content
// this writer captured, staged or already committed, which commits with the first append that
// references the capture, as a request manifest's chunks do. A child this writer never captured is
// refused `content_child_unresolved` and nothing is staged; a capture no append references commits
// nothing; a refused group commits neither, and both are sent again with the next group that
// references the capture. On the memory store and on a SQLite store in a temporary directory this
// file removes. Keys come from the test-only keystore, generated at run time; every value is a
// labelled fixture.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { StoreScope } from "@heniochos/contracts";
import type { ArtifactRef, EventDraft, RunHeader } from "@heniochos/contracts/run";
import {
  type StoreAdapter,
  createLedger,
  createMemoryStore,
  loadKindRegistry,
  testKeystore,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { CONVERSATION, H, extension } from "./fixtures/drafts.fixture.js";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t94k",
  storeEpoch: 0,
} as StoreScope;
const HEADER = {
  conversation: CONVERSATION,
  principal: "unknown",
  participantClass: "native",
  start: "started",
} as RunHeader;
const KIND = "_t94k.set.attached";
const registry = loadKindRegistry({
  extensions: [extension(KIND, { contentSlots: ["content"], maxBodyBytes: 4096 })],
});
const attach = (ref: unknown): EventDraft =>
  ({
    kind: KIND,
    schema: { id: "heniochos/t94k/attached@1", digest: H("a") },
    payload: { content: ref },
  }) as EventDraft;
const utf8 = (t: string) => new TextEncoder().encode(t);
const dir = mkdtempSync(join(tmpdir(), "heniochos-t94k-children-"));
const opened: { close(): void }[] = [];
afterAll(() => {
  for (const s of opened) {
    s.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
let files = 0;
const stores: [string, () => StoreAdapter][] = [
  ["memory", () => createMemoryStore({ scope: SCOPE })],
  [
    "sqlite",
    () => {
      const s = openSqliteStore({
        scope: SCOPE,
        path: join(dir, `children-${(files += 1)}.db`),
        busyTimeoutMs: 1000,
      });
      opened.push(s);
      return s;
    },
  ],
];

describe.each(stores)("a capture's children on the %s store (REQ-RUN-219)", (_, open) => {
  async function rig() {
    const store = open();
    const keystore = testKeystore();
    const ledger = createLedger({}, { store, registry, keystore });
    const w = await ledger.createRun(HEADER, [{ part: "_t94k" }]);
    if (!w.ok) {
      throw new Error(`createRun refused: ${w.error.code}`);
    }
    const capture = async (text: string, children?: readonly ArtifactRef[]) => {
      const c = await w.value.content.capture(
        { bytes: utf8(text), mediaType: "text/plain" },
        children ? { children } : {},
      );
      if (!c.ok) {
        throw new Error(c.error.code);
      }
      return c.value.ref;
    };
    return { store, keystore, w: w.value, capture };
  }

  it("commits each child with the first append that references its parent, and a later reader reads each", async () => {
    const r = await rig();
    const kids = [await r.capture("t94k fixture body"), await r.capture("t94k fixture path")];
    const loose = await r.capture("t94k fixture never named");
    const parent = await r.capture("t94k fixture stored set", kids);
    expect((await r.w.tryAppend([attach(parent)])).ok).toBe(true);
    for (const ref of [parent, ...kids]) {
      expect(await r.store.blob(ref.digest)).toBeDefined();
    }
    expect(await r.store.blob(loose.digest)).toBe(undefined);
    const reader = createLedger({}, { store: r.store, registry, keystore: r.keystore }).reader;
    const read = await Promise.all(kids.map((k) => reader.content(k)));
    expect(read.map((x) => x.state === "ok" && new TextDecoder().decode(x.bytes))).toEqual([
      "t94k fixture body",
      "t94k fixture path",
    ]);
    // A child already committed is named again: nothing is sent twice, and the new parent commits.
    const again = await r.capture("t94k fixture second set", [kids[0] as ArtifactRef]);
    expect((await r.w.tryAppend([attach(again)])).ok).toBe(true);
    expect(await r.store.blob(again.digest)).toBeDefined();
    // The same bytes captured again, staged and naming a child they did not: the child is sent too.
    const late = await r.capture("t94k fixture late body");
    const same = await r.capture("t94k fixture recaptured set");
    expect(await r.capture("t94k fixture recaptured set", [late])).toEqual(same);
    expect((await r.w.tryAppend([attach(same)])).ok).toBe(true);
    expect(await r.store.blob(late.digest)).toBeDefined();
  });

  it("refuses a child this writer never captured content_child_unresolved, staging nothing", async () => {
    const r = await rig();
    const other = await rig();
    const foreign = await other.capture("t94k fixture of another writer");
    const refused = await r.w.content.capture(
      { bytes: utf8("t94k fixture orphaned set"), mediaType: "text/plain" },
      { children: [foreign] },
    );
    expect(refused.ok ? "captured" : refused.error.code).toBe("content_child_unresolved");
    expect(refused.ok ? undefined : refused.error.path).toEqual(["children", 0]);
  });

  it("commits neither a parent nor its child when no append references the parent", async () => {
    const r = await rig();
    const kid = await r.capture("t94k fixture unreferenced body");
    const parent = await r.capture("t94k fixture unreferenced set", [kid]);
    const other = await r.capture("t94k fixture other content");
    expect((await r.w.tryAppend([attach(other)])).ok).toBe(true);
    expect([await r.store.blob(parent.digest), await r.store.blob(kid.digest)]).toEqual([
      undefined,
      undefined,
    ]);
  });

  it("discards both with a refused group, and sends both with the next group that references the parent", async () => {
    const r = await rig();
    const kid = await r.capture("t94k fixture refused body");
    const parent = await r.capture("t94k fixture refused set", [kid]);
    const unknown = { ...attach(parent), kind: "_t94k.unregistered" } as EventDraft;
    expect((await r.w.tryAppend([attach(parent), unknown])).ok).toBe(false);
    expect([await r.store.blob(parent.digest), await r.store.blob(kid.digest)]).toEqual([
      undefined,
      undefined,
    ]);
    expect((await r.w.tryAppend([attach(parent)])).ok).toBe(true);
    expect(await r.store.blob(kid.digest)).toBeDefined();
  });
});
