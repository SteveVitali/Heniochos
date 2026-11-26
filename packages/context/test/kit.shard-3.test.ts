import "./no-network.js";
// T82b (ADR-273): the context kit's S3 shard 3 of 3, the cases of T75a, T76 and T76a, with the
// eviction grid. It runs alone through testkit's runShard, in its own vitest process. kit.test.ts
// runs the rest of the kit, and its partition test holds this file to the declaration in kit.ts.
import { runShard } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { kit } from "./kit.js";

describe("the context kit's S3 shard 3", () => {
  it("passes each of its owner scenarios, in kit order, with no namespace or envelope finding", async () => {
    const ids = new Set(kit.shards?.[2] ?? []);
    const result = await runShard(kit, 2);
    const { kit: digest, ...rest } = result;
    expect(result.scenarios.length).toBeGreaterThan(0);
    expect(digest).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(rest).toEqual({
      record: "testkit.shard-result",
      shard: 2,
      scenarios: (kit.scenarios ?? [])
        .filter((c) => ids.has(c.id))
        .map((c) => ({ assertion: { name: c.id, outcome: "passed" }, events: [] })),
    });
  }, 600_000); // ADR-271 (addendum 15): the split kit case's bound, kept (ADR-273)
});
