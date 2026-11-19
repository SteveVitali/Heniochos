// T50 AC6, the chain half (REQ-SCOPE-108; SD-123; ADR-189): captured content is keyed apart from the
// envelopes, so destroying its scope's key leaves the content unreadable while the run's hash chain
// still verifies (T24's `verify` over the SQLite store). `ledger` has no `keystore` edge, not even a dev
// one (ADR-048), so the port here is a stand-in of the contracts `Keystore` seam: AES-256-GCM and
// HMAC-SHA-256 keys per scope epoch, generated at run time, which its `destroyKeys` zero-fills and drops
// and after which it answers `scope_destroyed`, as T50's keystore does. The keystore's own suite holds
// the real destroy to the same seam and code (`packages/keystore/test/cases.ts`, `keystore.destroy`); the
// two meet on the composed LV-08 run (D-T50-2).
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type ContentRef,
  type EventEnvelope,
  type StoreScope,
  type StreamRef,
  canonicalize,
  refusal,
} from "@heniochos/contracts";
import type {
  ErasureScopeRef,
  Keystore,
  OpenResult,
  SealResult,
} from "@heniochos/contracts/authority";
import type { RunHeader } from "@heniochos/contracts/run";
import { createLedger, loadKindRegistry } from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t50",
  storeEpoch: 0,
} as StoreScope;
const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a7e",
  principal: "p-1",
  participantClass: "native",
  start: "started",
} as RunHeader;
const dir = mkdtempSync(join(tmpdir(), "heniochos-t50-erasure-"));
const closers: { close(): void }[] = [];
afterAll(() => {
  for (const c of closers) {
    c.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
const canonical = (v: unknown) => Buffer.from((canonicalize(v) as { value: string }).value, "utf8");

/** The stand-in port: one data and MAC key per scope epoch; `destroyKeys` zero-fills and drops them for good. */
function destroyableKeystore(): Keystore & {
  destroyKeys(scope: ErasureScopeRef, epoch: number): void;
} {
  const keys = new Map<string, { readonly dek: Buffer; readonly mac: Buffer }>();
  const destroyed = new Set<string>();
  const at = (scope: ErasureScopeRef, epoch: number) =>
    canonical({ scope: scope.scope, erasureScope: scope.erasureScope, epoch }).toString("utf8");
  const aad = (ref: ContentRef) => canonical({ domain: "heniochos/keystore/content@1", ref });
  return {
    async seal(scope, epoch, plaintext): Promise<SealResult> {
      const id = at(scope, epoch);
      if (destroyed.has(id)) {
        return refusal("scope_destroyed", "the scope epoch's key is destroyed");
      }
      if (!keys.has(id)) {
        keys.set(id, { dek: randomBytes(32), mac: randomBytes(32) });
      }
      const k = keys.get(id) as { dek: Buffer; mac: Buffer };
      const ref = {
        origin: scope.scope,
        erasureScope: scope.erasureScope,
        epoch,
        digest: `hmac-sha256:${createHmac("sha256", k.mac).update(plaintext).digest("hex")}`,
        digestDomain: "keyed-content@1",
        byteLength: plaintext.byteLength,
      } as ContentRef;
      const nonce = randomBytes(12);
      const c = createCipheriv("aes-256-gcm", k.dek, nonce).setAAD(aad(ref));
      return {
        kind: "sealed",
        ref,
        ciphertext: Buffer.concat([
          Buffer.of(1),
          nonce,
          c.update(plaintext),
          c.final(),
          c.getAuthTag(),
        ]),
      };
    },
    async open(ref, ciphertext): Promise<OpenResult> {
      const id = at(
        { scope: ref.origin, erasureScope: ref.erasureScope } as ErasureScopeRef,
        ref.epoch,
      );
      const k = keys.get(id);
      if (!k) {
        return refusal(
          destroyed.has(id) ? "scope_destroyed" : "content_open_failed",
          "no key opens this scope epoch",
        );
      }
      const b = Buffer.from(ciphertext);
      const d = createDecipheriv("aes-256-gcm", k.dek, b.subarray(1, 13)).setAAD(aad(ref));
      d.setAuthTag(b.subarray(b.byteLength - 16));
      return {
        kind: "opened",
        plaintext: Buffer.concat([d.update(b.subarray(13, b.byteLength - 16)), d.final()]),
      };
    },
    destroy: async () =>
      refusal("destruction_evidence_required", "the stand-in destroys through destroyKeys"),
    destroyKeys(scope, epoch) {
      const id = at(scope, epoch);
      const k = keys.get(id);
      if (k) {
        [k.dek, k.mac].forEach((b) => b.fill(0));
      }
      keys.delete(id);
      destroyed.add(id);
    },
    close: async () => undefined,
  };
}

describe("crypto-erasure keyed apart from the envelopes (T50 AC6; REQ-SCOPE-108)", () => {
  it("leaves a destroyed scope's content unreadable and the run's chain verifying, unchanged", async () => {
    const store = openSqliteStore({ scope: SCOPE, path: join(dir, "t50.db"), busyTimeoutMs: 1000 });
    closers.push(store);
    const keystore = destroyableKeystore();
    const ledger = createLedger({}, { store, registry: loadKindRegistry(), keystore });
    const task = "t50 fixture task: summarise the erasable notes";
    const created = await ledger.createRun(HEADER, [{ part: "_t50" }], undefined, {
      task: { bytes: new TextEncoder().encode(task), mediaType: "text/plain" },
    });
    if (!created.ok) {
      throw new Error(created.error.code);
    }
    const w = created.value;
    const events: EventEnvelope[] = [];
    for await (const e of ledger.reader.events(w.run)) {
      events.push(e);
    }
    const ref = (events[0]?.payload as { task: ContentRef }).task;
    const stream = { kind: "run", ref: w.run } as StreamRef;
    expect([ref.digestDomain, JSON.stringify(events).includes(task)]).toEqual([
      "keyed-content@1",
      false,
    ]);
    const before = await ledger.verify(stream);
    const read = await ledger.reader.content(ref);
    expect([before.kind, read.state === "ok" && new TextDecoder().decode(read.bytes)]).toEqual([
      "verified",
      task,
    ]);

    keystore.destroyKeys(w.content.scope, ref.epoch);

    expect(await ledger.reader.content(ref)).toMatchObject({
      state: "unavailable",
      refusal: { code: "scope_destroyed" },
    });
    expect(await ledger.verify(stream)).toEqual(before);
    const after: EventEnvelope[] = [];
    for await (const e of ledger.reader.events(w.run)) {
      after.push(e);
    }
    expect(after.map((e) => e.hash)).toEqual(events.map((e) => e.hash));
    const files = readdirSync(dir)
      .map((f) => readFileSync(join(dir, f)).toString("latin1"))
      .join("");
    expect(files.includes(task)).toBe(false);
  }, 30_000);
});
