// T33 (SD-062, SD-063, SD-064; REQ-RUN-108, -208, -210, -218, -220, -221, -224, -226, -229,
// REQ-SCOPE-320): the content store over the memory store and over a SQLite store in a temporary
// directory this file removes. Keys come from the test-only keystore (ADR-145), generated at run time
// and held in memory only. Credential-shaped values are built at run time with `fakeCredential`
// (SD-175's convention); every other value is a labelled fixture.
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type ContentRef,
  type StoreScope,
  digest,
  fakeCredential,
  unwrap,
} from "@heniochos/contracts";
import type { EventDraft, RunHeader, StructuralRef } from "@heniochos/contracts/run";
import {
  DEFAULT_INLINE_CAP,
  REQUEST_MANIFEST_MEDIA_TYPE,
  PERSISTENCE_POLICY,
  type StoreAdapter,
  conversationScope,
  createLedger,
  createMemoryStore,
  credentialRedactor,
  decodeBlob,
  encodeForDigest,
  erasureScopeId,
  loadKindRegistry,
  structuralDigest,
  testKeystore,
} from "@heniochos/ledger";
import { type SqliteStore, openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { CONVERSATION, H, STATED_DRAFTS, extension } from "./fixtures/drafts.fixture.js";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t33",
  storeEpoch: 0,
} as StoreScope;
const HEADER = {
  conversation: CONVERSATION,
  principal: "unknown",
  participantClass: "native",
  start: "started",
} as RunHeader;
const PRODUCERS = [{ part: "_t33" }, { part: "model" }];
const KIND = "_t33.content.attached";
const DELTA = "_t33.call.delta";
const registry = loadKindRegistry({
  extensions: [
    extension(KIND, { contentSlots: ["content"], maxBodyBytes: 4096 }),
    extension(DELTA, { durability: "ephemeral", retention: "none" }),
  ],
});
const attach = (ref: unknown, extra: Record<string, unknown> = {}) =>
  ({
    kind: KIND,
    schema: { id: "heniochos/t33/attached@1", digest: H("a") },
    payload: { content: ref, ...extra },
  }) as EventDraft;
const utf8 = (t: string) => new TextEncoder().encode(t);
const text = (b: Uint8Array) => new TextDecoder().decode(b);
const dir = mkdtempSync(join(tmpdir(), "heniochos-t33-content-"));
const opened: SqliteStore[] = [];
afterAll(() => {
  for (const s of opened) {
    s.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
function rig(store: StoreAdapter = createMemoryStore({ scope: SCOPE })) {
  const keystore = testKeystore();
  return { store, keystore, ledger: createLedger({}, { store, registry, keystore }) };
}
async function run(r: ReturnType<typeof rig>, header: Partial<RunHeader> = {}) {
  const w = await r.ledger.createRun({ ...HEADER, ...header }, PRODUCERS);
  if (!w.ok) {
    throw new Error(`createRun refused: ${w.error.code}`);
  }
  return w.value;
}
/** Every file of the SQLite store (the database, its WAL and shared memory), read whole. */
const storeBytes = (prefix: string) =>
  readdirSync(dir)
    .filter((f) => f.startsWith(prefix))
    .map((f) => readFileSync(join(dir, f)).toString("latin1"))
    .join("");

describe("the content model (AC1, AC2)", () => {
  it("addresses classes and scopes: structural sha256 unencrypted, captured hmac-sha256, unknown as captured, a child in its parent's scope, an export copy in its own", async () => {
    const r = rig();
    const parent = await run(r);
    const child = await run(r, {
      conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a6c",
      parent: { run: parent.run.run },
    } as Partial<RunHeader>);
    const grandchild = await run(r, {
      conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a6d",
      parent: { run: child.run.run },
    } as Partial<RunHeader>);
    expect(child.content.scope).toEqual(parent.content.scope);
    expect(grandchild.content.scope).toEqual(conversationScope(SCOPE, CONVERSATION));
    const bytes = utf8('{"plan":"t33 structural fixture"}');
    const st = await parent.content.capture({
      bytes,
      mediaType: "application/json",
      class: "structural",
    });
    const captured = await parent.content.capture({
      bytes: utf8("t33 fixture captured reply"),
      mediaType: "text/plain",
    });
    const unknown = await parent.content.capture({
      bytes: utf8("t33 fixture of no stated class"),
      mediaType: "text/plain",
      class: "other" as never,
    });
    expect(st.ok && st.value.ref.digest).toBe(
      unwrap(digest({ plan: "t33 structural fixture" }), "t33"),
    );
    expect(
      captured.ok &&
        /^hmac-sha256:[0-9a-f]{64}$/u.test(captured.value.ref.digest) &&
        unknown.ok &&
        unknown.value.ref.digestDomain === "keyed-content@1",
    ).toBe(true);
    const ref = (captured.ok ? captured.value.ref : undefined) as ContentRef;
    expect(
      (await parent.tryAppend([attach(ref, { plan: st.ok ? st.value.ref : undefined })])).ok,
    ).toBe(true);
    expect(
      decodeBlob(
        (await r.store.blob(
          (st as { value: { ref: StructuralRef } }).value.ref.digest,
        )) as Uint8Array,
      )?.body,
    ).toEqual(bytes);
    const copy = await parent.content.copy(ref, { kind: "export", id: "export-1" });
    expect(copy.ok).toBe(true);
    if (!copy.ok) {
      return;
    }
    expect(copy.value.ref.erasureScope).toBe(erasureScopeId({ kind: "export", id: "export-1" }));
    expect(copy.value.provenance).toEqual({
      scope: { scope: SCOPE, erasureScope: "export:export-1" },
      source: parent.content.scope,
      from: ref.digest,
      to: copy.value.ref.digest,
    });
    expect(copy.value.ref.digest).not.toBe(ref.digest);
    expect((await parent.tryAppend([attach(copy.value.ref)])).ok).toBe(true);
    const read = await r.ledger.reader.content(copy.value.ref);
    expect(read.state === "ok" && text(read.bytes)).toBe("t33 fixture captured reply");
    expect((await parent.content.copy(ref, { kind: "conversation", id: "c-2" })).ok).toBe(false);
  });

  it("encodes large integers and non-finite numbers as strings, then hashes with T3's digest", () => {
    const value = {
      big: 2n ** 60n,
      unsafe: 2 ** 60,
      negative: -(2 ** 55),
      nan: Number.NaN,
      inf: Number.POSITIVE_INFINITY,
      ninf: Number.NEGATIVE_INFINITY,
      safe: 42,
      list: [2n ** 64n, 1.5],
    };
    const encoded = {
      big: "1152921504606846976",
      unsafe: "1152921504606846976",
      negative: "-36028797018963968",
      nan: "NaN",
      inf: "Infinity",
      ninf: "-Infinity",
      safe: 42,
      list: ["18446744073709551616", 1.5],
    };
    expect(encodeForDigest(value)).toEqual(encoded);
    const d = structuralDigest(value);
    expect(d.ok && d.value).toBe(
      digest(encoded).ok && (digest(encoded) as { value: string }).value,
    );
    expect(d.ok && /^sha256:[0-9a-f]{64}$/u.test(d.value)).toBe(true);
    expect(digest(value).ok).toBe(false);
  });
});

describe("the inline cap and the persistence policy (AC3, AC4)", () => {
  it("stores a payload above the cap by content address, records a truncation's original size and digest, and refuses captured content inline at any size", async () => {
    const r = rig();
    const w = await run(r);
    const small = await w.content.place({ rows: [1, 2, 3] });
    const large = await w.content.place({ rows: "t33 fixture row ".repeat(2000) });
    expect(small.ok && "inline" in small.value).toBe(true);
    expect(
      large.ok && "ref" in large.value && large.value.ref.digestDomain === "keyed-content@1",
    ).toBe(true);
    const structural = await w.content.place(
      { table: "t33 fixture price row ".repeat(1200) },
      { class: "structural" },
    );
    expect(structural.ok && "ref" in structural.value && structural.value.ref.digestDomain).toBe(
      "structural@1",
    );
    const long = utf8("t33 fixture tool output line\n".repeat(400));
    const cut = await w.content.capture(
      { bytes: long, mediaType: "text/plain" },
      { maxBytes: 256 },
    );
    expect(
      cut.ok &&
        cut.value.ref.byteLength === 256 &&
        cut.value.truncated?.byteLength === long.byteLength,
    ).toBe(true);
    const whole = await w.content.capture({ bytes: long, mediaType: "text/plain" });
    expect(cut.ok && whole.ok && cut.value.truncated?.digest === whole.value.ref.digest).toBe(true);
    expect(PERSISTENCE_POLICY.inlineCapBytes).toBe(DEFAULT_INLINE_CAP);
    for (const inline of ["x", "t33 fixture inline ".repeat(150)]) {
      const refused = await w.tryAppend([attach(inline)]);
      expect(!refused.ok && refused.error.code === "refused" && refused.error.reason).toBe(
        "content_inline",
      );
    }
  });

  it("refuses a secret value or a raw streaming delta, and stores a large payload by address", async () => {
    const r = rig();
    const w = await run(r);
    const before = w.head.seq;
    const secret = await w.tryAppend([
      { ...attach(undefined), payload: { note: `token ${fakeCredential("github-token", 3)}` } },
    ]);
    expect(
      !secret.ok &&
        secret.error.code === "refused" &&
        secret.error.reason === "content_inline" &&
        secret.error.detail.code,
    ).toBe("secret_value_inline");
    const delta = await w.tryAppend([
      {
        kind: DELTA,
        schema: { id: "heniochos/t33/call-delta@1", digest: H("b") },
        payload: { chunk: 1 },
      } as EventDraft,
    ]);
    expect(!delta.ok && delta.error.code === "refused" && delta.error.reason).toBe(
      "ephemeral_kind",
    );
    const modelDelta = await w.tryAppend([
      {
        kind: "model.call.delta",
        schema: { id: "heniochos/model/call-delta@1", digest: H("b") },
        payload: { call: 1 },
      } as EventDraft,
    ]);
    expect(modelDelta.ok).toBe(false);
    expect(w.head.seq).toBe(before);
    expect(PERSISTENCE_POLICY).toMatchObject({
      secretValues: "excluded",
      streamingDeltas: "excluded",
      largePayloads: "content-address",
    });
  });

  it("refuses a group whose blobs exceed the store's per-group content limit, and writes nothing", async () => {
    const r = rig(
      createMemoryStore({ scope: SCOPE, limits: { maxEncryptedContentBytesPerGroup: 256 } }),
    );
    const w = await run(r);
    const big = await w.content.capture({
      bytes: utf8("t33 fixture oversized content ".repeat(20)),
      mediaType: "text/plain",
    });
    expect(big.ok).toBe(true);
    if (!big.ok) {
      return;
    }
    const refused = await w.tryAppend([attach(big.value.ref)]);
    expect(!refused.ok && refused.error.code === "refused" && refused.error.detail.code).toBe(
      "group_over_limit",
    );
    expect(await r.store.blob(big.value.ref.digest)).toBe(undefined);
  });
});

describe("first-write encryption, the request manifest and the redactor over SQLite (AC5, AC6, AC8, AC9)", () => {
  it("leaves no plaintext in the store files, opens only through the scope's key, rebuilds a request byte for byte and redacts credentials", async () => {
    const store = openSqliteStore({
      scope: SCOPE,
      path: join(dir, "t33-a.db"),
      busyTimeoutMs: 1000,
    });
    opened.push(store);
    const r = rig(store);
    const task = "t33 fixture task: tally the widget ledger for the quarter";
    const created = await r.ledger.createRun(HEADER, PRODUCERS, undefined, {
      task: { bytes: utf8(task), mediaType: "text/plain" },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) {
      return;
    }
    const w = created.value;
    const credential = fakeCredential("anthropic-api-key", 5);
    const reply = `t33 fixture reply, key ${credential} and again ${credential}.`;
    const captured = await w.content.capture({ bytes: utf8(reply), mediaType: "text/plain" });
    expect(captured.ok && captured.value.losses.length).toBe(2);
    const segments = [
      '{"role":"system","content":"t33 fixture system prompt"}',
      '{"role":"user","content":"t33 fixture user question"}',
    ];
    const request = await w.content.request(segments.map(utf8));
    expect(captured.ok && request.ok).toBe(true);
    if (!captured.ok || !request.ok) {
      return;
    }
    const requested = {
      ...STATED_DRAFTS["model.call.requested"],
      payload: { ...STATED_DRAFTS["model.call.requested"].payload, request: request.value.ref },
    } as unknown as EventDraft;
    const continuation = await w.content.capture(
      {
        bytes: utf8("t33 fixture opaque continuation data"),
        mediaType: "application/octet-stream",
      },
      { retention: "replay" },
    );
    expect(continuation.ok).toBe(true);
    if (!continuation.ok) {
      return;
    }
    expect(
      (await w.tryAppend([requested, attach(captured.value.ref), attach(continuation.value.ref)]))
        .ok,
    ).toBe(true);
    // AC6: the request digest is the manifest's, its chunks are in the conversation scope, and the body rebuilds exactly.
    const events = [];
    for await (const e of r.ledger.reader.events(w.run)) {
      events.push(e);
    }
    expect(
      (events.find((e) => e.kind === "model.call.requested")?.payload as { request: ContentRef })
        .request.digest,
    ).toBe(request.value.ref.digest);
    expect((events[0]?.payload as { task: ContentRef }).task.digestDomain).toBe("keyed-content@1");
    const rebuilt = await r.ledger.reader.request(request.value.ref as ContentRef);
    expect(rebuilt.ok && text(rebuilt.value)).toBe(segments.join(""));
    const manifest = await r.ledger.reader.content(request.value.ref);
    expect(manifest.state === "ok" && manifest.mediaType).toBe(REQUEST_MANIFEST_MEDIA_TYPE);
    expect((request.value.ref as ContentRef).erasureScope).toBe(
      conversationScope(SCOPE, CONVERSATION).erasureScope,
    );
    // AC8: the stored reply has replacements and no original; one loss entry per replacement.
    const read = await r.ledger.reader.content(captured.value.ref);
    expect(read.state === "ok" && text(read.bytes)).toBe(
      "t33 fixture reply, key [REDACTED:anthropic-api-key] and again [REDACTED:anthropic-api-key].",
    );
    expect(read.state === "ok" && read.losses).toEqual(captured.value.losses);
    // AC9: continuation data is captured content in the conversation scope, held under `replay` while the run can continue.
    const cblob = decodeBlob((await store.blob(continuation.value.ref.digest)) as Uint8Array);
    expect(cblob?.header).toMatchObject({ class: "content", retention: "replay" });
    expect((continuation.value.ref as ContentRef).erasureScope).toBe(
      conversationScope(SCOPE, CONVERSATION).erasureScope,
    );
    expect((await r.ledger.reader.content(continuation.value.ref)).state).toBe("ok");
    // AC5: no plaintext of any captured fixture content in the store's files; a ref under another scope does not open.
    store.close();
    opened.pop();
    const files = storeBytes("t33-a.db");
    for (const plain of [
      task,
      "t33 fixture reply",
      credential,
      "t33 fixture system prompt",
      "t33 fixture user question",
      "t33 fixture opaque continuation data",
    ]) {
      expect(files.includes(plain)).toBe(false);
    }
    const reopened = openSqliteStore({
      scope: SCOPE,
      path: join(dir, "t33-a.db"),
      busyTimeoutMs: 1000,
    });
    opened.push(reopened);
    const again = createLedger({}, { store: reopened, registry, keystore: r.keystore });
    expect((await again.reader.content(captured.value.ref)).state).toBe("ok");
    expect(
      (
        await again.reader.content({
          ...(captured.value.ref as ContentRef),
          erasureScope: "conversation:someone-else",
        } as ContentRef)
      ).state,
    ).not.toBe("ok");
    expect(
      (
        await createLedger(
          {},
          { store: reopened, registry, keystore: testKeystore() },
        ).reader.content(captured.value.ref)
      ).state,
    ).toBe("corrupt");
    expect(
      (await createLedger({}, { store: reopened, registry }).reader.content(captured.value.ref))
        .state,
    ).toBe("unavailable");
  });

  it("the default redactor replaces each credential-pattern match with one loss entry and keeps every other byte", () => {
    const binary = Uint8Array.from([
      0xff,
      0x00,
      0xc3,
      0xa9,
      ...utf8(` ${fakeCredential("npm-token", 1)} `),
      0x80,
      0x9f,
    ]);
    const out = credentialRedactor().redact(binary) as {
      bytes: Uint8Array;
      losses: readonly { pattern: string; at: number; length: number }[];
    };
    expect(out.losses).toEqual([
      {
        rule: "heniochos/credential-patterns@1",
        pattern: "npm-token",
        at: 5,
        length: "[REDACTED:npm-token]".length,
      },
    ]);
    expect(Array.from(out.bytes.subarray(0, 5))).toEqual([0xff, 0x00, 0xc3, 0xa9, 0x20]);
    expect(Array.from(out.bytes.subarray(-3))).toEqual([0x20, 0x80, 0x9f]);
    const clean = utf8("t33 fixture with nothing to replace");
    expect(credentialRedactor().redact(clean)).toEqual({ bytes: clean, losses: [] });
  });
});

// T99a (REQ-ARCH-911, NFT-6; ADR-389): the stores' group cap of 64, five times past it by a different amount.
describe("the group cap past its bound (T99a)", () => {
  it("refuses groups of 65 to 69 drafts envelope_invalid group_over_limit, storing none, and commits 64, on the memory and SQLite stores", async () => {
    const sqlite = openSqliteStore({
      scope: SCOPE,
      path: join(dir, "t99a.db"),
      busyTimeoutMs: 1000,
    });
    opened.push(sqlite);
    for (const store of [createMemoryStore({ scope: SCOPE }), sqlite]) {
      const r = rig(store);
      const w = await run(r);
      const captured = await w.content.capture({
        bytes: utf8("t99a group"),
        mediaType: "text/plain",
      });
      const group = (n: number) =>
        Array.from({ length: n }, () => attach(captured.ok && captured.value.ref));
      const stored = async () => {
        let n = 0;
        for await (const _ of r.ledger.reader.events(w.run)) {
          n += 1;
        }
        return n;
      };
      const before = await stored();
      for (const n of [65, 66, 67, 68, 69]) {
        const past = await w.tryAppend(group(n));
        const e = (past.ok ? {} : past.error) as {
          code?: string;
          reason?: string;
          index?: number;
          detail?: { code: string };
        };
        expect([n, e.code, e.reason, e.index, e.detail?.code]).toEqual([
          n,
          "refused",
          "envelope_invalid",
          64,
          "group_over_limit",
        ]);
      }
      expect(await stored()).toBe(before);
      expect((await w.tryAppend(group(64))).ok).toBe(true);
      expect(await stored()).toBe(before + 64);
    }
  });
});
