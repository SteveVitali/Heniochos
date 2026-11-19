// T24 AC6 and SD-059 (REQ-RUN-230): the chain link is sha256(prev ‖ JCS(record)) byte for byte, over
// the spec version's fields only, and the verifier is total: an empty stream verifies, an unreadable
// record breaks the chain at its position, and a malformed previous digest is refused, never hashed.
import { createHash } from "node:crypto";
import { type Digest, type EventEnvelope, canonicalize } from "@heniochos/contracts";
import { CHAIN_FIELDS, chainHash, chainRecord, verifyChain } from "@heniochos/ledger";
import { describe, expect, it } from "vitest";

const PREV = `sha256:${"0f".repeat(32)}` as Digest;
const RECORD = {
  schema: { id: "heniochos/acme/note@1", digest: `sha256:${"a".repeat(64)}` },
  kind: "_acme.note.recorded",
  stream: {
    kind: "run",
    ref: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "r" },
  },
  seq: 1,
  commit: "c",
  at: "2026-11-13T00:00:00.000Z",
  producer: { part: "_acme" },
  scope: { conversation: "c-1" },
  causes: [],
  evidence: { origin: "reported" },
  attrs: { resource: "unknown", provenance: "unknown", profile: "unknown" },
  payload: { n: 1 },
} as unknown as EventEnvelope;

describe("the chain link (SD-059)", () => {
  it("is SHA-256 over the previous digest's 32 bytes and the UTF-8 JCS of the record, written sha256:<hex>", async () => {
    const jcs = (canonicalize(RECORD) as { value: string }).value;
    const expected = `sha256:${createHash("sha256")
      .update(Buffer.from("0f".repeat(32), "hex"))
      .update(jcs, "utf8")
      .digest("hex")}`;
    expect(await chainHash(PREV, RECORD)).toEqual({ ok: true, value: expected });
  });

  it("covers only the spec version's fields: previous, hash and any other member stay out, and an absent field stays absent", async () => {
    const extra = { ...RECORD, previous: PREV, hash: PREV, extra: 1 } as unknown as EventEnvelope;
    expect(Object.keys(chainRecord(extra)).sort()).toEqual(
      CHAIN_FIELDS.filter((f) => f !== "correlate").sort(),
    );
    expect(await chainHash(PREV, extra)).toEqual(await chainHash(PREV, RECORD));
    expect(await chainHash(PREV, { ...RECORD, correlate: { trial: "t-1" } } as never)).not.toEqual(
      await chainHash(PREV, RECORD),
    );
  });

  it("refuses a previous value that is not a sha256 digest, and a record without a canonical form", async () => {
    expect(await chainHash("sha256:xyz" as Digest, RECORD)).toMatchObject({
      ok: false,
      error: { code: "chain_previous_invalid" },
    });
    expect((await chainHash(PREV, { ...RECORD, payload: { n: Number.NaN } } as never)).ok).toBe(
      false,
    );
  });

  it("verifies an empty stream at its genesis and breaks at the position of a record it cannot read", async () => {
    expect(await verifyChain([], { seq: 0, hash: PREV })).toEqual({
      kind: "verified",
      from: 0,
      head: { kind: "empty", seq: 0, hash: PREV },
      checked: 0,
    });
    const hash = (await chainHash(PREV, RECORD)) as { value: Digest };
    async function* unreadable() {
      yield { ...RECORD, previous: PREV, hash: hash.value } as EventEnvelope;
      throw new Error("row 2 does not decode");
    }
    expect(await verifyChain(unreadable(), { seq: 0, hash: PREV })).toEqual({
      kind: "broken",
      from: 0,
      firstBad: 2,
      reason: "record_unreadable",
      checked: 1,
    });
  });
});
