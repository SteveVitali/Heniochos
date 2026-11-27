// T87 deliverable 6 and the package template (ADR-282): every kit case's checks hold by name; the
// records the validator and its scorer face emit round-trip through T86's committed score-record
// schema, whose referenced schema digests the package pins; and importing the package does nothing.
import { readFileSync } from "node:fs";
import { type JsonSchema, digest, validator } from "@heniochos/contracts";
import { createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it, vi } from "vitest";
import { RECORD_SCHEMAS } from "../src/index.js";
import { VERIFY_CASES } from "./cases.js";
import { H, HEAD, RUN, type Script, receipt, taskOf, world } from "./support.js";

const SCHEMAS = new URL("../../contracts/schemas/", import.meta.url);
const committed = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, SCHEMAS), "utf8"));
const fileOf = (id: string) => `${id.slice("heniochos/".length).replace("@", ".")}.json`;

describe("the verify cases (T87 deliverable 6)", () => {
  it("are uniquely named", () => {
    expect(new Set(VERIFY_CASES.map((c) => c.id)).size).toBe(VERIFY_CASES.length);
  });
  for (const c of VERIFY_CASES) {
    it(`${c.id}: every check holds`, async () => {
      const checks = await c.run(createLoopFixture());
      expect(checks.length).toBeGreaterThan(0);
      expect(checks.filter((x) => !x.holds).map((x) => x.name)).toEqual([]);
    });
  }
});

describe("the shared record against T86's committed schemas (T87 AC1)", () => {
  it("pins each referenced schema's digest equal to its committed file", () => {
    for (const ref of Object.values(RECORD_SCHEMAS)) {
      expect(digest(committed(fileOf(ref.id))), ref.id).toEqual({ ok: true, value: ref.digest });
    }
  });

  it("round-trips a scored, a not-scorable and an errored record", async () => {
    const check = validator(committed("score-record.1.json") as JsonSchema);
    const scripts: Script[][] = [
      [{ code: 0, stdout: receipt(3, 0) }],
      [{ killed: "timeout" }],
      [{ code: 0, stdout: "no receipt\n" }],
    ];
    const kinds: string[] = [];
    for (const s of scripts) {
      const w = world({ scripts: s });
      const requirement = taskOf().requirements[0] as Parameters<typeof w.command.validate>[0];
      const r = await w.command.validate(requirement, { run: RUN, head: HEAD, snapshot: H("1") });
      const copy: unknown = JSON.parse(JSON.stringify(r.record));
      expect(check(copy).ok, r.record?.outcome.kind).toBe(true);
      kinds.push(r.record?.outcome.kind ?? "none");
    }
    expect(kinds).toEqual(["scored", "not-scorable", "errored"]);
  });
});

describe("the package (T21's template)", () => {
  it("does nothing on import", async () => {
    vi.resetModules();
    const now = vi.spyOn(Date, "now");
    const random = vi.spyOn(Math, "random");
    const fetch = vi.spyOn(globalThis, "fetch");
    const mod = await import("../src/index.js");
    expect(typeof mod.createCompletionGate).toBe("function");
    expect([now.mock.calls.length, random.mock.calls.length, fetch.mock.calls.length]).toEqual([
      0, 0, 0,
    ]);
    vi.restoreAllMocks();
  });
});
