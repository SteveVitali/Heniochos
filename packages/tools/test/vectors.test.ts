import "./no-network.js";
// testkit's shared vectors, run on the tools side (ADR-201, ADR-202). `effects` runs the effect-class sets
// against `classRank`, `effectiveClass` and its `checkEffectSpec`, and `authority` runs the capability set
// against `contains`; neither part has an edge to `tools`, so each agreement is held by one data set.
import {
  CAPABILITY_VECTORS,
  CLASS_READING_VECTORS,
  EFFECT_CLASS_VECTORS,
  EFFECT_SPEC_VECTORS,
} from "@heniochos/testkit";
import type { EffectClass } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import {
  checkEffectSpec,
  clampClass,
  consumerClass,
  fsRead,
  fsWrite,
  mcpCall,
  netFetch,
} from "../src/index.js";

describe("one reading with effects and authority, by testkit's shared vectors", () => {
  it("clamps a classifier's answer lower-only within the declared class, as effects' classRank orders it", () => {
    expect(EFFECT_CLASS_VECTORS.length).toBeGreaterThan(8);
    for (const v of EFFECT_CLASS_VECTORS) {
      expect(
        clampClass(v.declared as EffectClass, v.returned).class,
        `${v.declared} ⊇ ${v.returned}`,
      ).toBe(v.effective);
    }
  });

  it("reads an unregistered recorded class as irreversible, as effects' effectiveClass does", () => {
    for (const v of CLASS_READING_VECTORS) {
      expect(consumerClass(v.value), v.value).toBe(v.reads);
    }
  });

  it("rules on an effect spec under effects' registry rule and codes", () => {
    for (const v of EFFECT_SPEC_VECTORS) {
      const r = checkEffectSpec(v.spec);
      expect(r.ok ? "ok" : r.error.code, JSON.stringify(v.spec)).toBe(v.verdict);
    }
  });

  it("states each shared requirement exactly as authority's normal form reads it", () => {
    expect(CAPABILITY_VECTORS.length).toBeGreaterThan(10);
    for (const { derive: d, requirement } of CAPABILITY_VECTORS) {
      let built: ReturnType<typeof fsRead>;
      if (d.kind === "fs.read") {
        built = fsRead(d.root, d.paths);
      } else if (d.kind === "fs.write") {
        built = fsWrite(d.root, d.paths, d.mode);
      } else {
        built = d.kind === "net.fetch" ? netFetch(d.hosts, d.methods) : mcpCall(d.server, d.tool);
      }
      expect(built, JSON.stringify(d)).toEqual(requirement);
    }
  });
});
