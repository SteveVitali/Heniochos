// T28 AC1 and AC3: the class vocabulary equals the registered `effect.class@1` domain and its schema;
// no API report, committed schema or generated type of any package carries an exactly-once claim; and
// the part's manifest and docs page keep the package graph's edges and the neutral phrase.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DELIVERY_MODES, EFFECT_CLASSES } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const files = (dir: string): string[] => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)]));

describe("the class vocabulary (AC1)", () => {
  it("equals the registered effect.class@1 domain and the committed schema, unchanged", () => {
    const domain = read("docs/design/X1_artifacts/reserved-values.csv").split("\n").filter((l) => l.startsWith("effect.class@1,")).map((l) => l.split(",")[1]);
    expect([...EFFECT_CLASSES].sort()).toEqual([...domain].sort());
    const schema = JSON.parse(read("packages/contracts/schemas/effect-class.1.json")) as { $id: string; anyOf: { const: string }[] };
    expect([schema.$id, schema.anyOf.map((m) => m.const).sort()]).toEqual(["heniochos/effect-class@1", [...EFFECT_CLASSES].sort()]);
  });
});

describe("no exactly-once claim (AC3)", () => {
  it("is carried by no API report, committed schema or generated type, and by no delivery mode", () => {
    const claim = /exactly[-_ ]?once/iu;
    const surfaces = [...readdirSync(join(ROOT, "packages")).flatMap((p) => { try { return files(`packages/${p}/api`); } catch { return []; } }), ...files("packages/contracts/schemas"), "packages/contracts/src/generated/types.ts"];
    expect(surfaces.length).toBeGreaterThan(10);
    expect(surfaces.filter((f) => claim.test(read(f)))).toEqual([]);
    expect(DELIVERY_MODES.filter((m) => claim.test(m))).toEqual([]);
    expect(files("packages/effects/api").length).toBeGreaterThan(0);
  });
});

describe("the effects manifest and docs page", () => {
  it("depends on contracts only, with SD-080's ledger store and testkit as devDependencies", () => {
    const m = JSON.parse(read("packages/effects/package.json")) as Record<string, Record<string, string> | undefined>;
    expect([m["dependencies"], Object.keys(m["peerDependencies"] ?? {}), Object.keys(m["devDependencies"] ?? {}).sort()]).toEqual([undefined, ["@heniochos/contracts"], ["@heniochos/contracts", "@heniochos/ledger", "@heniochos/testkit"]]);
    expect(read("docs/2_canonical_spec_artifacts/package-graph.csv").split("\n").find((l) => l.startsWith("effects,"))).toContain(",C0,contracts,,R3,");
    for (const f of files("packages/effects/src")) expect(read(f).match(/from "(@heniochos\/[a-z-]+)/gu)?.every((i) => i.endsWith("@heniochos/contracts")) ?? true, f).toBe(true);
  });

  it("names its surface and uses the neutral phrase", () => {
    const page = read("packages/effects/README.md");
    for (const name of ["DELIVERY", "EFFECT_CLASS_VOCABULARY", "checkEffectSpec", "keyForwarding", "derivePlan", "effectDelivery", "resumePlan", "mergePlans", "planPolicy", "effectKey", "bindKey", "checkKeyBinding", "classifyFailure", "FAILURE_CLASSES", "attemptCount", "nextAttempt", "admitAttempt", "idempotency_mode_required", "key_input_excluded", "key_args_mismatch"]) expect(page, name).toContain(`\`${name}`);
    expect(page).toContain("This package contains no third-party proprietary material.");
    expect(page).not.toMatch(/prior project|predecessor|earlier codebase/iu);
  });
});
