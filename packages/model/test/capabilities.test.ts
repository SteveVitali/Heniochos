// T35 AC4, AC6 and the capability branch of AC8 (REQ-KRN-328, -332, REQ-DX-152; HOST-01i; SD-083):
// capability checks over a TEST-ONLY declared record, and the run's bound snapshots.
import "./no-network.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check } from "@heniochos/contracts";
import type { ModelCapabilities } from "@heniochos/contracts/model";
import {
  bindSnapshots,
  capabilitySnapshotDigest,
  checkNeeds,
  checkRequest,
  estimate,
  priceTableDigest,
} from "@heniochos/model";
import { describe, expect, it } from "vitest";
import { ALPHA, AT, CAPS, MODEL, PRICES, d, request, table } from "./fixtures/model.fixture.js";

const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
const jsonTool = (strict: boolean) => ({
  surfaceName: "lookup",
  description: "test tool",
  input: { form: "json" as const, schema: { type: "object" }, strict },
});
type Mutable = Record<"tools" | "cache" | "limits", Record<string, unknown>>;
const caps = (over: (c: Mutable) => void): ModelCapabilities => {
  const c = structuredClone(CAPS) as unknown as Mutable;
  over(c);
  return c as unknown as ModelCapabilities;
};

describe("capability checks (AC4, REQ-KRN-328)", () => {
  it("carries the per-model facts REQ-DX-152 lists, sourced, in a record the committed schema admits", () => {
    expect(check(schema("model-capabilities.1.json"), CAPS).ok).toBe(true);
    expect([
      CAPS.cache.maxBreakpoints,
      CAPS.cache.automaticOptIn,
      CAPS.context.nativeCompaction,
      CAPS.prompt.midConversationSystem,
      CAPS.tools.deferral,
      CAPS.tools.freeform,
      CAPS.tools.providerTools,
    ]).toEqual([4, false, "unknown", "unknown", "unknown", false, "unknown"]);
    expect(Object.keys(ALPHA.rates.cacheWrite ?? {})).toEqual(["5m", "1h"]);
    expect(CAPS.source).toEqual({ declared: true });
  });
  it("refuses a request needing an unsupported capability, naming it, and never downgrades it", () => {
    const refusals: [object, string][] = [
      [{ tools: [jsonTool(true)] }, "tools.strictSchemas"],
      [
        { tools: [{ surfaceName: "edit", description: "test", input: { form: "text" } }] },
        "tools.freeform",
      ],
      [{ reasoning: { mode: "effort", effort: "high" } }, "reasoning:effort"],
      [
        { cache: Array.from({ length: 5 }, () => ({ at: "system", ttl: "5m" })) },
        "cache.maxBreakpoints",
      ],
      [{ cache: [{ at: "system", ttl: "provider" }] }, "cache.ttls:provider"],
      [{ output: { maxTokens: 5000 } }, "limits.maxOutputTokens"],
    ];
    const strictOff = caps((c) => (c.tools.strictSchemas = false));
    for (const [over, capability] of refusals) {
      const r = checkRequest(
        request(over as never),
        capability === "tools.strictSchemas" ? strictOff : CAPS,
      );
      expect(r.ok, capability).toBe(false);
      expect(!r.ok && [r.error.code, r.error.reason.includes(capability)], capability).toEqual([
        "capability_unsupported",
        true,
      ]);
    }
    expect(
      checkRequest(
        request({ cache: [{ at: "system", ttl: "5m" }] }),
        caps((c) => (c.cache.mode = "none")),
      ),
    ).toMatchObject({ ok: false, error: { path: ["cache"] } });
    expect(
      checkRequest(
        request({ toolChoice: "required", tools: [jsonTool(false)] }),
        caps((c) => (c.tools.forcedChoice = false)),
      ),
    ).toMatchObject({ ok: false, error: { code: "capability_unsupported" } });
    expect(
      checkRequest(request({ model: { endpoint: "anthropic", model: "test-model-other" } }), CAPS),
    ).toMatchObject({ ok: false, error: { code: "capabilities_mismatch" } });
  });
  it("keeps an unknown capability unknown: listed, not refused and not assumed", () => {
    const r = checkRequest(
      request({ tools: [{ ...jsonTool(false), defer: true }] }),
      caps((c) => (c.limits.maxOutputTokens = "unknown")),
    );
    expect(r.ok && r.value.unknown).toEqual(["tools.deferral", "limits.maxOutputTokens"]);
    expect(
      checkNeeds(CAPS, ["sampling.temperature", "sampling.topP", "context.nativeCompaction"]),
    ).toEqual({ ok: true, value: ["sampling.topP", "context.nativeCompaction"] });
    expect(checkNeeds(CAPS, ["tools.freeform"])).toMatchObject({
      ok: false,
      error: { code: "capability_unsupported", path: ["tools", "freeform"] },
    });
  });
  it("records the strict mode requested and applied per call", () => {
    expect(checkRequest(request({ tools: [jsonTool(true)] }), CAPS)).toMatchObject({
      ok: true,
      value: { strict: { requested: true, applied: true } },
    });
    expect(
      checkRequest(
        request({ tools: [jsonTool(true)] }),
        caps((c) => (c.tools.strictSchemas = "unknown")),
      ),
    ).toMatchObject({ ok: true, value: { strict: { requested: true, applied: "unknown" } } });
    expect(checkRequest(request({ tools: [jsonTool(false)] }), CAPS)).toMatchObject({
      ok: true,
      value: { strict: { requested: false, applied: false } },
    });
  });
});

describe("the run's snapshots (AC6, REQ-KRN-332)", () => {
  it("records both digests before the first call and keeps them, and the prices, unchanged when the tables change mid-run", () => {
    const sourcePrices = structuredClone(PRICES);
    const sourceCaps = [structuredClone(CAPS)];
    const bound = bindSnapshots(sourcePrices, sourceCaps);
    if (!bound.ok) {
      throw new Error(bound.error.code);
    }
    const s = bound.value;
    const log: { kind: string; body: unknown }[] = [
      { kind: "compose.plan.bound", body: { bindings: { ...s.bindings } } },
    ];
    const call = (n: number) => {
      const e = estimate(request({ call: n as never }), s.prices, {
        at: AT,
        inputTokens: { value: "10", method: "provider_count", errorBound: "0" } as never,
      });
      log.push({ kind: "model.call.requested", body: { call: n, estimate: e } });
      return e;
    };
    const first = call(1);
    (sourcePrices.entries[1] as { rates: unknown }).rates = { input: d("100"), output: d("100") };
    (sourcePrices as { digest: string }).digest = priceTableDigest(sourcePrices.entries);
    (sourceCaps[0] as { limits: unknown }).limits = { contextTokens: 1, maxOutputTokens: 1 };
    const second = call(2);
    expect(second.cost).toEqual(first.cost);
    expect(log.findIndex((r) => r.kind === "compose.plan.bound")).toBeLessThan(
      log.findIndex((r) => r.kind === "model.call.requested"),
    );
    expect((log[0]?.body as { bindings: unknown }).bindings).toEqual({
      priceTable: priceTableDigest(s.prices.entries),
      capabilities: capabilitySnapshotDigest(s.capabilities),
    });
    expect(s.bindings).toEqual({
      priceTable: PRICES.digest,
      capabilities: capabilitySnapshotDigest([CAPS]),
    });
    expect(Object.isFrozen(s.prices.entries[1]?.rates)).toBe(true);
    expect(s.capabilitiesOf(MODEL)?.limits.maxOutputTokens).toBe(4096);
    expect(
      check(schema("plan-binding.1.json"), {
        planDigest: PRICES.digest,
        definitionDigest: "sdk-built",
        identified: false,
        plan: {
          origin: { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 },
          erasureScope: "conversation:conv-1",
          epoch: 1,
          digest: `hmac-sha256:${"a".repeat(64)}`,
          digestDomain: "keyed-content@1",
          byteLength: 1,
        },
        bindings: s.bindings,
      }).ok,
    ).toBe(true);
  });
  it("refuses a table whose digest is not its entries', or an ambiguous snapshot", () => {
    expect(bindSnapshots({ ...PRICES, digest: `sha256:${"1".repeat(64)}` }, [CAPS])).toMatchObject({
      ok: false,
      error: { code: "price_table_digest_mismatch" },
    });
    expect(bindSnapshots(table([ALPHA]), [CAPS, CAPS])).toMatchObject({
      ok: false,
      error: { code: "capability_snapshot_ambiguous" },
    });
  });
});
