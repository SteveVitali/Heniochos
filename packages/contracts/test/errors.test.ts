// AC2 (REQ-DX-127) and AC3 (REQ-DX-126): the error family, its JSON form and brand, content-free
// errors, and expected failures as values on the reference part.
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inspect } from "node:util";
import { afterAll, describe, expect, it } from "vitest";
import {
  ContractViolation,
  HeniochosError,
  type HeniochosErrorJson,
  RefusedError,
  refusal,
  unwrap,
} from "../src/index.js";
import { createKv, memoryStore } from "./fixtures/reference-part.js";
import { PACKAGE_DIR, runNode } from "./support/node.js";

const CAPTURED = "CAPTURED-CONTENT-7f3a91";
const copies = mkdtempSync(join(tmpdir(), "heniochos-contracts-copies-"));
afterAll(() => rmSync(copies, { recursive: true, force: true }));

describe("HeniochosError (REQ-DX-127)", () => {
  it("round-trips through JSON with code, part, retryable and cause", () => {
    const root = new TypeError(`bad input ${CAPTURED}`);
    const inner = new HeniochosError("ledger/closed", "the ledger is closed", {
      retryable: true,
      cause: root,
    });
    const outer = new RefusedError(
      "ledger",
      refusal("store_missing", "the store seam is required", ["deps", "store"]),
      { cause: inner },
    );
    const violation = new ContractViolation(
      "tools/bad_call",
      "args-are-json",
      "tool arguments are JSON",
    );
    for (const e of [inner, outer, violation]) {
      const json = JSON.parse(JSON.stringify(e)) as HeniochosErrorJson;
      const back = HeniochosError.fromJSON(json);
      expect(back.toJSON()).toEqual(json);
      expect([back.code, back.part, back.retryable, back.name]).toEqual([
        e.code,
        e.part,
        e.retryable,
        e.name,
      ]);
    }
    expect(JSON.parse(JSON.stringify(outer))).toEqual({
      name: "RefusedError",
      code: "ledger/store_missing",
      part: "ledger",
      message: "the store seam is required",
      retryable: false,
      refusal: {
        kind: "refused",
        code: "store_missing",
        reason: "the store seam is required",
        path: ["deps", "store"],
      },
      cause: {
        name: "HeniochosError",
        code: "ledger/closed",
        part: "ledger",
        message: "the ledger is closed",
        retryable: true,
        cause: { name: "TypeError" },
      },
    });
    const back = HeniochosError.fromJSON(JSON.parse(JSON.stringify(outer)) as HeniochosErrorJson);
    expect(back).toBeInstanceOf(RefusedError);
    expect(HeniochosError.is(back.cause) && back.cause.code).toBe("ledger/closed");
  });

  it("refuses an error code outside the <part>/<code> grammar, and survives a cause cycle", () => {
    expect(() => new HeniochosError("Ledger.Closed" as never, "x")).toThrow(ContractViolation);
    const a = new HeniochosError("ledger/a", "a");
    const b = new HeniochosError("ledger/b", "b", { cause: a });
    Object.defineProperty(a, "cause", { value: b });
    expect(a.toJSON()).toEqual({
      name: "HeniochosError",
      code: "ledger/a",
      part: "ledger",
      message: "a",
      retryable: false,
      cause: {
        name: "HeniochosError",
        code: "ledger/b",
        part: "ledger",
        message: "b",
        retryable: false,
      },
    });
  });

  it("is recognised by its brand across two loaded copies of the module, where instanceof is not", () => {
    for (const c of ["a", "b"]) {
      for (const f of ["errors.js", "identifiers.js", "result.js"]) {
        cpSync(join(PACKAGE_DIR, "dist", f), join(copies, c, f));
      }
    }
    const [a, b] = ["a", "b"].map((c) =>
      JSON.stringify(new URL(`file://${join(copies, c, "errors.js")}`).href),
    );
    const r =
      runNode(`const A = await import(${a}); const B = await import(${b}); const e = new B.RefusedError("ledger", B.refusal("x", "y"));
      console.log(JSON.stringify([A.HeniochosError === B.HeniochosError, e instanceof A.HeniochosError, A.HeniochosError.is(e), A.HeniochosError.is(new Error("z")), A.HeniochosError.is({})]));`);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual([false, false, true, false, false]);
  });

  it("keeps captured content seeded into a failing call out of its message, JSON form, string and console rendering", async () => {
    const kv = createKv(
      { capacity: 4 },
      { store: memoryStore((_k, value) => new Error(`write failed for ${value}`)) },
    );
    const thrown = await kv.put("note", `the user's secret is ${CAPTURED}`).then(
      () => null,
      (e: unknown) => e,
    );
    expect(HeniochosError.is(thrown)).toBe(true);
    const e = thrown as HeniochosError;
    expect([e.code, e.part, e.retryable]).toEqual(["ref-kv/store_unavailable", "ref-kv", true]);
    for (const text of [
      e.message,
      JSON.stringify(e),
      String(e),
      inspect(e),
      inspect(e, { depth: 10, showHidden: true }),
      e.stack ?? "",
    ]) {
      expect(text).not.toContain(CAPTURED);
    }
    expect(String((e.cause as Error).message)).toContain(CAPTURED); // the in-memory cause is kept, for the process only
  });
});

describe("expected failures are values (REQ-DX-126)", () => {
  const kv = createKv({ capacity: 4 }, { store: memoryStore() });

  it("an expected failure is a value of the operation's outcome type, or a Result", async () => {
    await expect(kv.get("absent")).resolves.toEqual({ kind: "missing" });
    expect(kv.parseKey("")).toEqual({ ok: false, error: "empty" });
    expect(kv.parseKey("k")).toEqual({ ok: true, value: "k" });
  });

  it("a construction refusal throws RefusedError", () => {
    expect(() => createKv({ capacity: 0 }, { store: memoryStore() })).toThrow(RefusedError);
    expect(() =>
      unwrap({ ok: false, error: refusal("schema_unconvertible", "no converter") }),
    ).toThrow(expect.objectContaining({ code: "contracts/schema_unconvertible" }));
  });

  it("a broken documented precondition throws ContractViolation", async () => {
    await expect(kv.get(42 as never)).rejects.toThrow(
      expect.objectContaining({
        name: "ContractViolation",
        code: "ref-kv/key_not_string",
        rule: "get-takes-a-string-key",
      }),
    );
  });

  it("an infrastructure fault in an operation without an outcome type throws HeniochosError", async () => {
    const broken = createKv({ capacity: 4 }, { store: memoryStore(() => new Error("disk full")) });
    await expect(broken.put("k", "v")).rejects.toSatisfy(
      (e: unknown) =>
        HeniochosError.is(e) &&
        !(e instanceof RefusedError) &&
        !(e instanceof ContractViolation) &&
        e.retryable,
    );
  });
});
