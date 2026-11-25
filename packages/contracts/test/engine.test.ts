// The engine registry (T77; SD-141; REQ-DX-244, -250, REQ-ARCH-221): one declaration of the protocol's
// methods, frames, errors, feature tags and actions, each spelled as an exact registered entry. The
// invariants hold over the registry and the generated contract registry, never over a living count.
import { describe, expect, it } from "vitest";
import { admitAction, admitFeature, admitValue, valueEntries } from "../src/index.js";
import { PRINCIPAL_METHODS } from "../src/authority/index.js";
import {
  ENGINE_ERRORS,
  ENGINE_FEATURES,
  ENGINE_METHODS,
  EXEMPT_METHODS,
  FRAME_TYPES,
  methodSpec,
  replayTranscript,
} from "../src/engine/index.js";
import { defineMethod } from "../src/engine/registry.js";
import { EngineFrameSchema, EngineMutationResultSchema } from "../src/sources/engine.js";

type Json = { required?: string[]; properties?: Record<string, unknown>; anyOf?: Json[] };

describe("the engine registry", () => {
  it("names each method once, exactly, with an action its namespace registers", () => {
    const names = ENGINE_METHODS.map((m) => m.name);
    expect(new Set(names).size).toBe(names.length);
    for (const m of ENGINE_METHODS) {
      expect(m.name).toMatch(/^[a-z]+\/[a-z]+$/);
      expect(m.client).toBe(m.name.replace("/", "."));
      expect(methodSpec(m.name)).toBe(m);
      if ((EXEMPT_METHODS as readonly string[]).includes(m.name)) {
        expect(m.action).toBe("none");
        continue;
      }
      expect(admitAction(m.action).ok, m.name).toBe(true);
      const ns = m.name.split("/")[0] as keyof typeof PRINCIPAL_METHODS;
      expect(PRINCIPAL_METHODS[ns] as readonly string[], m.name).toContain(m.action);
    }
    for (const near of ["runs.start", "runs/start/", "runs/*", "runs", " runs/start", 7]) {
      expect(methodSpec(near)).toBeUndefined();
    }
  });
  it("gives a mutating method an operationId and the four result classes, and no read one", () => {
    for (const m of ENGINE_METHODS) {
      const params = m.params as Json;
      expect(params.required?.includes("operationId") ?? false, m.name).toBe(m.mutating);
      expect(m.result === (EngineMutationResultSchema as unknown), m.name).toBe(m.mutating);
      expect(m.stream ? m.mutating : false).toBe(false);
    }
  });
  it("spells the error table, the frames and the feature tags as their registered domains", () => {
    const domain = valueEntries
      .filter((v) => v.domain === "engine.rpc-error@1")
      .map((v) => v.value);
    expect(ENGINE_ERRORS.map((e) => e.code).sort()).toEqual([...domain].sort());
    expect(ENGINE_ERRORS.every((e) => admitValue("engine.rpc-error@1", e.code).ok)).toBe(true);
    expect(new Set(ENGINE_ERRORS.map((e) => e.rpc)).size).toBe(ENGINE_ERRORS.length);
    expect(ENGINE_FEATURES.every((f) => admitFeature(f).ok)).toBe(true);
    const frames = (EngineFrameSchema as unknown as Json).anyOf?.map(
      (f) => (f.properties?.type as { const: string }).const,
    );
    expect(frames).toEqual([...FRAME_TYPES]);
    for (const m of ENGINE_METHODS) {
      expect(m.errors.every((c) => ENGINE_ERRORS.some((e) => e.code === c))).toBe(true);
    }
  });
  it("does not compile a method other than the two discovery methods with no action", () => {
    const declare = () =>
      defineMethod("runs/get", {
        summary: "x",
        // @ts-expect-error REQ-DX-244: only session/hello and server/discover may declare no action.
        action: "none",
        mutating: false,
        stream: false,
        presentation: "metadata",
        http: "rpc-only",
        stability: "stable",
        tier: "C0",
      });
    expect(typeof declare).toBe("function");
  });
  it("fails an empty transcript: a replay over nothing proves nothing", async () => {
    const report = await replayTranscript(() => Promise.reject(new Error("unused")), {
      protocol: "heniochos/engine@1",
      exchanges: [],
    });
    expect(report.passed).toBe(false);
  });
});
