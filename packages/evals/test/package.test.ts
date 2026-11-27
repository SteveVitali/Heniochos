// T86 AC1, AC4 and the package template (ADR-281): every kit case's checks hold by name; each score
// value, declaration, record and event body round-trips through its committed, generated schema,
// whose digest the package pins; no `run.cause@1` value is declared in `evals`; and importing the
// package does nothing.
import { readFileSync, readdirSync } from "node:fs";
import { type JsonSchema, digest, validator } from "@heniochos/contracts";
import { NOT_SCORABLE_REASONS, type ScoreValue } from "@heniochos/contracts/measurement";
import { RUN_CAUSES } from "@heniochos/contracts/run";
import { createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it, vi } from "vitest";
import {
  MEASUREMENT_SCHEMAS,
  declarationDigest,
  scoreRecord,
  scoreRecordedBody,
} from "../src/index.js";
import { BINARY, DECLARATIONS, EVALS_CASES } from "./cases.js";

const SCHEMAS = new URL("../../contracts/schemas/", import.meta.url);
const committed = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, SCHEMAS), "utf8"));
const fileOf = (id: string) => `${id.slice("heniochos/".length).replace("@", ".")}.json`;
const roundTrips = (path: string, value: unknown) => {
  const copy: unknown = JSON.parse(JSON.stringify(value));
  return (
    validator(committed(path) as JsonSchema)(copy).ok &&
    JSON.stringify(copy) === JSON.stringify(value)
  );
};
const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const REASON = {
  origin: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 },
  erasureScope: "e",
  epoch: 1,
  digest: `hmac-sha256:${"e".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 12,
};

describe("the kit cases (T86 deliverable 7)", () => {
  for (const c of EVALS_CASES) {
    it(`${c.id}: every check holds`, async () => {
      const checks = await c.run(createLoopFixture());
      expect(checks.length).toBeGreaterThan(0);
      expect(checks.filter((x) => !x.holds).map((x) => x.name)).toEqual([]);
    });
  }
});

describe("the committed schemas (T86 AC1)", () => {
  it("pins each referenced schema's digest equal to its committed file", () => {
    for (const ref of Object.values(MEASUREMENT_SCHEMAS)) {
      expect(digest(committed(fileOf(ref.id))), ref.id).toEqual({ ok: true, value: ref.digest });
    }
  });

  it("round-trips each score-value variant and a named mapping, with their reasons", () => {
    const values: ScoreValue[] = [
      { kind: "assertion", value: true, reason: REASON as never },
      { kind: "number", value: 0.75, reason: REASON as never },
      { kind: "label", value: "good" },
      {
        kind: "mapping",
        values: {
          unit: { kind: "number", value: 1, reason: REASON as never },
          lint: { kind: "assertion", value: false },
        },
      },
    ];
    for (const v of values) {
      expect(roundTrips("score-value.1.json", v), v.kind).toBe(true);
    }
    expect(roundTrips("score-value.1.json", { kind: "mapping", values: {} })).toBe(false);
    expect(roundTrips("score-value.1.json", { kind: "label", value: "" })).toBe(false);
  });

  it("round-trips every declaration, a score record and its event body", () => {
    for (const d of DECLARATIONS) {
      expect(roundTrips("scorer-declaration.1.json", d), d.scorer.id).toBe(true);
    }
    const address = declarationDigest(BINARY);
    expect(address.ok).toBe(true);
    const outcome = {
      kind: "scored" as const,
      target: { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("1") },
      scale: {
        schema: MEASUREMENT_SCHEMAS.declaration,
        digest: address.ok ? address.value : H("0"),
      },
      raw: { kind: "assertion", value: true },
      evidence: [],
    };
    const r = scoreRecord(BINARY, address.ok ? address.value : H("0"), outcome);
    expect(roundTrips("score-record.1.json", r)).toBe(true);
    const target = { run: { scope: REASON.origin, run: "run-1" }, seq: 3, hash: H("3") };
    const body = scoreRecordedBody(r as never, target as never);
    expect(body.ok && roundTrips("evals/score-recorded.1.json", body.value)).toBe(true);
    for (const e of NOT_SCORABLE_REASONS) {
      expect(
        roundTrips("not-scorable-reason.1.json", { value: e.value, qualifier: e.qualifier }),
      ).toBe(true);
    }
  });
});

describe("the package (T86 AC4; T21's template)", () => {
  it("declares no run.cause@1 value: no list or union of two cause values in its source", () => {
    const values = RUN_CAUSES.join("|");
    const pair = new RegExp(`(["'])(?:${values})\\1\\s*[,|]\\s*(["'])(?:${values})\\2`, "u");
    const dir = new URL("../src/", import.meta.url);
    const files = readdirSync(dir).filter((f) => f.endsWith(".ts"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(pair.test(readFileSync(new URL(f, dir), "utf8")), f).toBe(false);
    }
    // The check itself fires on a declared list.
    expect(pair.test(`const CAUSES = ["subject", "instrument"];`)).toBe(true);
  });

  it("does nothing on import", async () => {
    vi.resetModules();
    const now = vi.spyOn(Date, "now");
    const random = vi.spyOn(Math, "random");
    const fetch = vi.spyOn(globalThis, "fetch");
    const mod = await import("../src/index.js");
    expect(typeof mod.createMeasurement).toBe("function");
    expect([now.mock.calls.length, random.mock.calls.length, fetch.mock.calls.length]).toEqual([
      0, 0, 0,
    ]);
    vi.restoreAllMocks();
  });
});
