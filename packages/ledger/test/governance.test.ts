// T71 AC1–AC7 (REQ-RUN-214, -222, -225, -227, -487, REQ-ARCH-928, -929, REQ-PLAT-306; SD-071): each
// governance kit case on the memory and SQLite stores, the census that finds one freeze/quiesce
// primitive, and the governance kinds' committed bodies. The sandbox half of AC2's static check is
// authority's: every compiled profile denies the custody roots (packages/authority/test/compile.test.ts).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { digest } from "@heniochos/contracts";
import { GOVERNANCE_SCHEMAS, loadKindRegistry } from "@heniochos/ledger";
import { describe, expect, it } from "vitest";
import { GOVERNANCE_CASES } from "./governance-cases.js";

describe("the governance kit cases (AC1–AC7)", () => {
  it.each(GOVERNANCE_CASES.map((c) => [c.id, c] as const))("%s", async (_id, c) => {
    const checks = await c.run(undefined as never);
    expect(checks.length).toBeGreaterThan(0);
    expect(checks.filter((x) => !x.holds).map((x) => x.name)).toEqual([]);
  });
});

describe("the scope freeze/quiesce primitive (AC3) and the governance bodies", () => {
  it("is the only one: the freeze kind is appended from the governance module alone", () => {
    const root = new URL("../../", import.meta.url).pathname;
    const files = readdirSync(root).flatMap((p) => {
      const src = join(root, p, "src");
      try {
        return (
          readdirSync(src, { recursive: true, encoding: "utf8" })
            // The generated kind table names every registered kind; it appends nothing.
            .filter((f) => f.endsWith(".ts") && !f.startsWith("generated/"))
            .map((f) => join(p, "src", f))
        );
      } catch {
        return [];
      }
    });
    const naming = files.filter((f) =>
      readFileSync(join(root, f), "utf8").includes('"data.erase.frozen"'),
    );
    expect(naming.sort()).toEqual(["ledger/src/governance.ts", "ledger/src/system.ts"]);
    const module = readFileSync(join(root, "ledger/src/governance.ts"), "utf8");
    expect(module.match(/append\([^)]*"data\.erase\.frozen"/gu)?.length).toBe(1);
  });

  it("names each kind's committed body, and each loads stated with audit retention", () => {
    const registry = loadKindRegistry();
    for (const [kind, ref] of Object.entries(GOVERNANCE_SCHEMAS)) {
      const path = `../../contracts/schemas/${ref.id.slice("heniochos/".length).replace("@", ".")}.json`;
      const body: unknown = JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
      expect(digest(body), kind).toEqual({ ok: true, value: ref.digest });
      expect([registry.get(kind)?.retention, registry.get(kind)?.ownerPart], kind).toEqual([
        "audit",
        "ledger",
      ]);
    }
  });
});
