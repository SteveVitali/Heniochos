// AC3, AC5 (REQ-RUN-104, REQ-POS-606, REQ-RUN-200; ADR-106): a reader decodes fixtures of every
// older schema version of a kind permanently and never rewrites them, refuses a newer version with a
// typed error, loads persisted schemas only from an explicit accept-list, and admits a resumable
// state blob only as a projection; run and conversation ids are UUIDv7 from the injected source.
import { type EventEnvelope, kindTable } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import {
  SPEC_VERSIONS,
  admitPersisted,
  admitStateBlob,
  decodeEvent,
  isUuidV7,
  loadKindRegistry,
  runIds,
  uuidv7,
} from "../src/index.js";
import { CONVERSATION, EXTENSIONS, H, STATED_DRAFTS } from "./fixtures/drafts.fixture.js";

const registry = loadKindRegistry({ extensions: EXTENSIONS });
const stored = (kind: string, id: string, payload: unknown): EventEnvelope =>
  Object.freeze({
    schema: { id, digest: H("a") },
    kind,
    stream: {
      kind: "run",
      ref: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "r" },
    },
    seq: 1,
    previous: H("1"),
    hash: H("2"),
    commit: "c-1",
    at: "2026-11-13T09:00:00Z",
    producer: { part: "_com.example" },
    scope: { conversation: CONVERSATION },
    causes: [],
    evidence: {
      origin: "reported",
      placement: "offline",
      missing: [],
      coverage: [],
      completeness: "unknown",
    },
    attrs: { resource: "unknown", provenance: "unknown", profile: "unknown" },
    payload: Object.freeze(payload),
  }) as unknown as EventEnvelope;

describe("decoding stored events (AC5, REQ-RUN-104)", () => {
  it("decodes every registered older version permanently and hands back the stored event itself", () => {
    for (const v of [1, 2, 3]) {
      const e = stored("_com.example.plan.noted", `heniochos/acme/plan-noted@${v}`, {
        v,
        legacyField: v === 1 ? "kept" : undefined,
      });
      const before = JSON.stringify(e);
      const r = decodeEvent(e, registry);
      expect(r.ok && [r.value.version, r.value.envelope === e]).toEqual([v, true]);
      expect(JSON.stringify(e)).toBe(before);
    }
  });

  it("refuses a newer version with a typed error, and an event with no version or of an unloaded kind", () => {
    const code = (e: EventEnvelope) =>
      ((r) => (r.ok ? "ok" : r.error.code))(decodeEvent(e, registry));
    expect(code(stored("_com.example.plan.noted", "heniochos/acme/plan-noted@4", {}))).toBe(
      "version_newer",
    );
    expect(code(stored("_com.example.plan.noted", "plan-noted", {}))).toBe("version_missing");
    expect(code(stored("_acme.plan.noted", "heniochos/acme/plan-noted@2", {}))).toBe(
      "version_newer",
    );
    // Every ledger kind its owner has not stated yet, read from the table rather than pinned (BM-TEST-01).
    for (const k of kindTable.filter((x) => x.owner === "ledger" && x.versions === "unknown")) {
      expect(code(stored(k.kind, `heniochos/${k.kind.replaceAll(".", "-")}@1`, {})), k.kind).toBe(
        "kind_undecodable",
      );
    }
  });

  it("ledger.run.created records the spec version, and a reader refuses a newer spec version", () => {
    const created = STATED_DRAFTS["ledger.run.created"];
    const at = (spec: unknown) =>
      ((r) => (r.ok ? "ok" : r.error.code))(
        decodeEvent(
          stored("ledger.run.created", created.schema.id, {
            ...created.payload,
            specVersion: spec,
          }),
          registry,
        ),
      );
    expect(SPEC_VERSIONS).toContain(created.payload.specVersion);
    expect(at("heniochos/ledger@1")).toBe("ok");
    expect(at("heniochos/ledger@2")).toBe("spec_version_newer");
    expect(at(undefined)).toBe("spec_version_missing");
    expect(at("ledger@1")).toBe("spec_version_missing");
  });
});

describe("persisted schemas and state blobs (AC5, REQ-POS-606)", () => {
  const accept = ["heniochos/checkpoint/state@1", "heniochos/checkpoint/state@2"];
  it("loads a persisted schema only from the accept-list", () => {
    expect(admitPersisted("heniochos/checkpoint/state@1", accept)).toEqual({
      ok: true,
      value: { name: "heniochos/checkpoint/state", version: 1 },
    });
    const code = (id: unknown) => ((r) => (r.ok ? "ok" : r.error.code))(admitPersisted(id, accept));
    expect([
      code("heniochos/checkpoint/state@3"),
      code("heniochos/checkpoint/state@0"),
      code("heniochos/checkpoint/state"),
      code("heniochos/other@1"),
      code(7),
    ]).toEqual([
      "version_newer",
      "not_accepted",
      "version_missing",
      "not_accepted",
      "version_missing",
    ]);
    expect(admitPersisted("heniochos/checkpoint/state@1", []).ok).toBe(false);
  });

  it("admits a resumable state blob only as a projection naming the committed ledger head it was folded from", () => {
    expect(
      admitStateBlob({ schema: accept[0], projects: { run: "r-1", seq: 12, hash: H("4") } }, accept)
        .ok,
    ).toBe(true);
    for (const blob of [
      { schema: accept[0] },
      { schema: accept[0], projects: { run: "r-1", seq: 0, hash: H("4") } },
      { schema: accept[0], projects: { run: "r-1", seq: 3 } },
    ]) {
      expect(((r) => (r.ok ? "ok" : r.error.code))(admitStateBlob(blob, accept))).toBe(
        "state_not_a_projection",
      );
    }
    expect(
      ((r) => (r.ok ? "ok" : r.error.code))(
        admitStateBlob(
          { schema: "heniochos/checkpoint/state@9", projects: { run: "r", seq: 1, hash: H("4") } },
          accept,
        ),
      ),
    ).toBe("version_newer");
  });
});

describe("run and conversation ids (AC3, REQ-RUN-200)", () => {
  it("mints UUIDv7 ids from the injected clock and randomness, deterministically", () => {
    const source = () => {
      let i = 0;
      return uuidv7({
        clock: { now: () => 1_762_000_000_000 },
        random: { next: () => ((i += 1) * 0.0731) % 1 },
      });
    };
    const [a, b] = [source(), source()];
    const ids = [a.next(), a.next()];
    expect(ids).toEqual([b.next(), b.next()]);
    for (const id of ids) {
      expect(isUuidV7(id), id).toBe(true);
    }
    expect(ids[0]?.slice(0, 13)).toBe(
      `${(1_762_000_000_000).toString(16).padStart(12, "0").slice(0, 8)}-${(1_762_000_000_000).toString(16).padStart(12, "0").slice(8)}`,
    );
    expect(ids[0]).not.toBe(ids[1]);
  });

  it("runs and conversations take their ids from the injected source, which must yield UUIDv7", () => {
    const minted = runIds(uuidv7());
    expect([isUuidV7(minted.run()), isUuidV7(minted.conversation())]).toEqual([true, true]);
    expect(() => runIds({ next: () => crypto.randomUUID() }).run()).toThrow(/UUIDv7/);
    expect(() => uuidv7({ clock: { now: () => -1 } }).next()).toThrow();
    expect(() => uuidv7({ random: { next: () => 1 } }).next()).toThrow();
    for (const bad of [
      "0190a1b2-c3d4-4e5f-8a9b-0c1d2e3f4a5b",
      "0190A1B2-C3D4-7E5F-8A9B-0C1D2E3F4A5B",
      "0190a1b2-c3d4-7e5f-ca9b-0c1d2e3f4a5b",
      42,
    ]) {
      expect(isUuidV7(bad), String(bad)).toBe(false);
    }
  });
});
