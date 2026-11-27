// T87 deliverable 6 and the package template (ADR-282): every kit case's checks hold by name; the
// records the validator and its scorer face emit round-trip through T86's committed score-record
// schema, whose referenced schema digests the package pins; every decision's verdict drafts validate
// against their committed body schemas, whose digests the package pins (T87a AC2); and importing the
// package does nothing.
import { readFileSync, readdirSync } from "node:fs";
import { type JsonSchema, digest, validator } from "@heniochos/contracts";
import { createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it, vi } from "vitest";
import { ORACLE_CONTROLS, RECORD_SCHEMAS, VERDICT_SCHEMAS } from "../src/index.js";
import { VERIFY_CASES } from "./cases.js";
import { H, HEAD, RUN, type Script, everyDecision, receipt, taskOf, world } from "./support.js";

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
      const r = await w.judge(requirement, { run: RUN, head: HEAD, snapshot: H("1") });
      const copy: unknown = JSON.parse(JSON.stringify(r.record));
      expect(check(copy).ok, r.record?.outcome.kind).toBe(true);
      kinds.push(r.record?.outcome.kind ?? "none");
    }
    expect(kinds).toEqual(["scored", "not-scorable", "errored"]);
  });
});

describe("the verdict drafts against their committed schemas (T87a AC2)", () => {
  it("pins each body schema's digest equal to its committed file", () => {
    for (const ref of Object.values(VERDICT_SCHEMAS)) {
      expect(digest(committed(fileOf(ref.id))), ref.id).toEqual({ ok: true, value: ref.digest });
    }
  });

  it("validates every draft of every decision value against its body schema, the token on allow only", async () => {
    const all = await everyDecision();
    const checks = Object.fromEntries(
      Object.values(VERDICT_SCHEMAS).map((r) => [
        r.id,
        validator(committed(fileOf(r.id)) as JsonSchema),
      ]),
    );
    for (const [name, d] of Object.entries(all)) {
      expect(d.drafts.length, name).toBeGreaterThan(0);
      for (const draft of d.drafts) {
        const v = checks[draft.schema.id];
        expect(v?.(JSON.parse(JSON.stringify(draft.payload))).ok, `${name} ${draft.kind}`).toBe(
          true,
        );
      }
      const token = (d.drafts.at(-1)?.payload as { token?: unknown }).token;
      expect(token !== undefined, name).toBe(d.kind === "allow");
    }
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

describe("no critic or validator satisfies a principal action (T89 AC5; REQ-KRN-630)", () => {
  it("verify's source answers no approval, resolves no effect, and imports no part that could", () => {
    const src = new URL("../src/", import.meta.url);
    for (const f of readdirSync(src).filter((n) => n.endsWith(".ts"))) {
      const text = readFileSync(new URL(f, src), "utf8");
      expect(text, f).not.toMatch(/\.(?:answer|recover|approved)\(|(?<!Promise)\.resolve\(/u);
      expect(text, f).not.toMatch(/@heniochos\/(?:authority|effects|kernel|sandbox)\b/u);
    }
  });
});

describe("the oracle controls (T89 AC6; REQ-KRN-632, T89's part)", () => {
  it("hold T89's five among uniquely named controls, each staging its subject with an expectation", () => {
    const ids = ORACLE_CONTROLS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining([
        "positive",
        "negative",
        "stale",
        "semantic-output",
        "finite-recovery",
        "tampered-evidence",
        "outside-the-executor",
      ]),
    );
    for (const c of ORACLE_CONTROLS) {
      expect(c.subject.length, c.id).toBeGreaterThan(0);
      expect(c.expect.length, c.id).toBeGreaterThan(0);
    }
  });
});
