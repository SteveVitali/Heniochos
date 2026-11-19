// T45 AC4 (REQ-KRN-329) at the fixture layer: every model-part knob has an effect test that fails when the
// knob is ignored (the kit's S4 cases over each configuration key, here run against a construction that
// drops each one), and a setting with no observable effect is not a knob: neither backend registers a
// `providerOptions` knob, so any such setting is refused before anything is sent, and a fixture setting
// whose two values show the same thing fails S4 as inert, so it could not be admitted to a registry.
import "./no-network.js";
import { readProviderOptions } from "@heniochos/model";
import { type KnobCase, runStandalone } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TEXT, request } from "./fixtures/kit.fixture.js";
import { type KitConfig, construct, kit, knobsFor } from "./kit.js";
import { BACKENDS, streamOn } from "./parity.js";

const OPTIONS = { subject: { version: "0.1.0", implDigest: `sha256:${"4".repeat(64)}` as const } };
const knobsOf = async (k: typeof kit) =>
  (await runStandalone(k, OPTIONS)).knobs
    .map((r) => `${r.name} ${r.outcome}${r.reason ? ` ${r.reason}` : ""}`)
    .sort();

describe("knob effect tests (AC4; REQ-KRN-329)", () => {
  it("fails each configuration key's effect test when the construction ignores that key", async () => {
    const pinned: Partial<KitConfig> = {
      endpoint: kit.config?.endpoint,
      backend: "aisdk",
      prices: kit.config?.prices,
      capabilities: kit.config?.capabilities,
    } as Partial<KitConfig>;
    for (const key of ["endpoint", "backend", "prices", "capabilities"] as const) {
      const ignoring: typeof construct = (c, d) =>
        construct({ ...c, [key]: pinned[key] } as KitConfig, d);
      expect(await knobsOf({ ...kit, knobs: knobsFor(ignoring) }), key).toContain(
        `${key} failed knob-inert`,
      );
    }
  }, 120_000);
  it("exposes no providerOptions knob on either backend, and refuses any such setting before sending", async () => {
    for (const [name, make] of Object.entries(BACKENDS)) {
      const b = make();
      expect(
        [b.knobs.knobs.length, readProviderOptions(b.knobs, { test_usage_include: true }).ok],
        name,
      ).toEqual([0, false]);
      const r = await streamOn(b, [TEXT], {
        request: request({ providerOptions: { test_usage_include: true } as never }),
      });
      expect(
        [r.events.flatMap((e) => (e.type === "warning" ? [e.warning.code] : []))[0], r.attempts],
        name,
      ).toEqual(["knob_undeclared", 0]);
    }
  });
  it("fails S4 for a fixture setting with no observable effect, so it is never registered as a knob", async () => {
    const inert: KnobCase = {
      name: "test_usage_include",
      values: [true, false],
      observe: async () => "the same answer either way",
    };
    expect(await knobsOf({ ...kit, knobs: [...(kit.knobs ?? []), inert] })).toContain(
      "test_usage_include failed knob-inert",
    );
  }, 120_000);
});
