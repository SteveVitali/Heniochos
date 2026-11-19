// T30 AC6 (REQ-SEC-223; SD-109, SD-059): an authority event's argument-derived scope and preview are
// captured content held by reference, so erasing them leaves the run's hash chain verifying (T24's
// `verify` over the SQLite store). The stated `authority.approval.requested` and
// `authority.grant.revoked` kinds append under the `authority` producer; an inline scope in a declared
// slot is refused at append. The content writer is a stub keyed map; erasure deletes its entry.
import { createHmac } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ContentRef, EventEnvelope, StoreScope, StreamRef } from "@heniochos/contracts";
import type { EventDraft, RunHeader } from "@heniochos/contracts/run";
import { createLedger, loadKindRegistry } from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t30",
  storeEpoch: 0,
} as StoreScope;
const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  principal: "p-1",
  participantClass: "native",
  start: "started",
} as RunHeader;
const PRODUCERS = [{ part: "_t30" }, { part: "authority" }];
const dir = mkdtempSync(join(tmpdir(), "heniochos-t30-erasure-"));
const opened: { close(): void }[] = [];
afterAll(() => {
  for (const s of opened) {
    s.close();
  }
  rmSync(dir, { recursive: true, force: true });
});

/** A stub content writer: plaintext kept apart from the ledger under a keyed digest; erasure deletes it. */
function contentWriter() {
  const key = Buffer.alloc(32, 7);
  const kept = new Map<string, string>();
  return {
    capture(text: string): ContentRef {
      const d = `hmac-sha256:${createHmac("sha256", key).update(text).digest("hex")}`;
      kept.set(d, text);
      return {
        origin: SCOPE,
        erasureScope: "conv-1",
        epoch: 1,
        digest: d,
        digestDomain: "keyed-content@1",
        byteLength: Buffer.byteLength(text),
      } as ContentRef;
    },
    read: (r: ContentRef) => kept.get(r.digest),
    erase: (r: ContentRef) => kept.delete(r.digest),
  };
}

describe("authority events over the chain (AC6, REQ-SEC-223)", () => {
  it("keeps the chain verifying after the captured scope and preview are erased, and refuses them inline", async () => {
    const store = openSqliteStore({ scope: SCOPE, path: join(dir, "t30.db"), busyTimeoutMs: 1000 });
    opened.push(store);
    const ledger = createLedger({}, { store, registry: loadKindRegistry() });
    const created = await ledger.createRun(HEADER, PRODUCERS);
    if (!created.ok) {
      throw new Error(created.error.code);
    }
    const w = created.value;
    const content = contentWriter();
    const scopeText = JSON.stringify({
      kind: "fs.write",
      scope: { paths: { include: ["/work/secret-plan.md"], except: [] }, mode: "modify" },
    });
    const previewText = "write /work/secret-plan.md (12 lines)";
    const requirements = content.capture(scopeText);
    const preview = content.capture(previewText);
    const body = {
      approval: "ap-1",
      effect: { run: w.run, ordinal: 1 },
      approvalClass: "principal",
      deadline: "2026-11-13T21:00:00.000Z",
      preview,
      requirements,
      requirementDigest: `sha256:${"c".repeat(64)}`,
      argsDigest: `hmac-sha256:${"d".repeat(64)}`,
      offeredScopes: ["once", "run"],
    };
    const requested = (payload: unknown): EventDraft =>
      ({
        kind: "authority.approval.requested",
        schema: {
          id: "heniochos/authority/approval-requested@1",
          digest: `sha256:${"0".repeat(64)}`,
        },
        scope: { effect: 1 },
        payload,
      }) as unknown as EventDraft;
    const revoked = {
      kind: "authority.grant.revoked",
      schema: { id: "heniochos/authority/grant-revoked@1", digest: `sha256:${"0".repeat(64)}` },
      payload: {
        store: SCOPE,
        grant: "g-1",
        cause: "operator",
        cascade: ["g-2"],
        version: 2,
        grantSetDigest: `sha256:${"e".repeat(64)}`,
      },
    } as unknown as EventDraft;

    const inline = await w.tryAppend([
      requested({ ...body, requirements: JSON.parse(scopeText) as unknown }),
    ]);
    expect(inline).toMatchObject({
      ok: false,
      error: { code: "refused", reason: "content_inline", detail: { code: "slot_inline" } },
    });
    expect((await w.tryAppend([requested(body)])).ok).toBe(true);
    expect((await w.tryAppend([revoked])).ok).toBe(true);

    const stream: StreamRef = { kind: "run", ref: w.run } as StreamRef;
    const events: EventEnvelope[] = [];
    for await (const e of ledger.reader.events(w.run, {
      kinds: ["authority.approval.requested", "authority.grant.revoked"],
    })) {
      events.push(e);
    }
    expect(events.map((e) => e.kind)).toEqual([
      "authority.approval.requested",
      "authority.grant.revoked",
    ]);
    const stored = JSON.stringify(events);
    expect(stored).not.toContain("secret-plan");
    expect(content.read(requirements)).toBe(scopeText);

    const before = await ledger.verify(stream);
    expect([content.erase(requirements), content.erase(preview)]).toEqual([true, true]);
    expect(content.read(requirements)).toBeUndefined();
    const after = await ledger.verify(stream);
    expect(before.kind).toBe("verified");
    expect(after).toEqual(before);
  }, 30_000);
});
