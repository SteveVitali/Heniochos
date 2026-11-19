// AC8 (REQ-DX-134): parts never write to stdout or stderr; diagnostics reach the injected callback;
// a deprecation code is emitted once per process however often it fires.
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { ContractViolation, type Diagnostic, emitDeprecation, report } from "../src/index.js";
import { createKv, memoryStore } from "./fixtures/reference-part.js";
import { PACKAGE_DIR, runNode } from "./support/node.js";
import { withoutStdio } from "./support/stdio.js";

const copies = mkdtempSync(join(tmpdir(), "heniochos-contracts-dep-"));
afterAll(() => rmSync(copies, { recursive: true, force: true }));
afterEach(() => void vi.restoreAllMocks());

describe("output channels (REQ-DX-134)", () => {
  it("a part fixture that writes to stdout or stderr fails the guard", async () => {
    await expect(withoutStdio(() => process.stdout.write("hello\n"))).rejects.toThrow("stdout");
    await expect(withoutStdio(() => console.error("oops"))).rejects.toThrow("console.error");
    await expect(withoutStdio(() => void process.stderr.write("x"))).rejects.toThrow("stderr");
  });

  it("the reference part runs under the guard, and its diagnostics reach the injected callback", async () => {
    vi.spyOn(process, "emitWarning").mockImplementation(() => {
      // Silenced: the diagnostics reach the injected callback instead.
    });
    const seen: Diagnostic[] = [];
    await withoutStdio(async () => {
      const kv = createKv(
        { capacity: 1 },
        { store: memoryStore(), diagnostics: (d) => seen.push(d) },
      );
      await kv.put("a", "1");
      await kv.put("b", "2");
      await kv.get("a");
      await kv.legacyGet("a");
      for await (const _ of kv.entries(["a"])) {
        // Drained for its diagnostics only.
      }
      await kv.close();
    });
    expect(seen).toEqual([
      {
        code: "ref-kv/capacity_reached",
        part: "ref-kv",
        level: "warn",
        message: "the store is at capacity",
      },
    ]);
  });

  it("a throwing diagnostics callback never changes the reporting operation", () => {
    expect(() =>
      report(
        () => {
          throw new Error("observer fault");
        },
        { code: "ref-kv/x", part: "ref-kv", level: "info", message: "m" },
      ),
    ).not.toThrow();
    expect(() =>
      report(undefined, { code: "ref-kv/x", part: "ref-kv", level: "info", message: "m" }),
    ).not.toThrow();
  });

  it("a deprecation code is emitted once per process, as a DeprecationWarning with its code, however often it fires", () => {
    const emit = vi.spyOn(process, "emitWarning").mockImplementation(() => {
      // Counted, not printed.
    });
    const fired = [1, 2, 3].map(() =>
      emitDeprecation("HENIOCHOS_DEP_9001", "old api; use the new one"),
    );
    expect(fired).toEqual([true, false, false]);
    expect(emit.mock.calls).toEqual([
      ["old api; use the new one", { type: "DeprecationWarning", code: "HENIOCHOS_DEP_9001" }],
    ]);
    expect(emitDeprecation("HENIOCHOS_DEP_9002", "another")).toBe(true);
    expect(() => emitDeprecation("HENIOCHOS_DEP_12" as never, "bad code")).toThrow(
      ContractViolation,
    );
  });

  it("the once-per-process record holds across two loaded copies of the module", () => {
    for (const c of ["a", "b"]) {
      for (const f of ["diagnostics.js", "errors.js", "identifiers.js", "result.js"]) {
        cpSync(join(PACKAGE_DIR, "dist", f), join(copies, c, f));
      }
    }
    const [a, b] = ["a", "b"].map((c) =>
      JSON.stringify(new URL(`file://${join(copies, c, "diagnostics.js")}`).href),
    );
    const r = runNode(`const A = await import(${a}); const B = await import(${b}); const codes = [];
      process.on("warning", (w) => codes.push(w.code));
      const fired = [A.emitDeprecation("HENIOCHOS_DEP_9003", "m"), B.emitDeprecation("HENIOCHOS_DEP_9003", "m")];
      setImmediate(() => console.log(JSON.stringify({ fired, codes })));`);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({ fired: [true, false], codes: ["HENIOCHOS_DEP_9003"] });
  });
});
