// AC7 (REQ-DX-129, REQ-DX-124): an API-report fixture over the built public declarations of
// contracts shows no effect-system, TypeBox, zod, Effect or Node-stream type in a public signature,
// and decisions and folds as synchronous functions. This is REQ-DX-129's property evidence at
// fixture layer; it is re-read on LV-11 over the composed build and is listed as not live-verified.
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { apiReport } from "./support/api-report.js";
import { DIST, fixture } from "./support/node.js";

/** The only promise-returning exports, and why: each waits on the caller's work. */
const ASYNC_ALLOWED = ["abortable", "settleOnAbort"];

describe("the public API report of contracts (REQ-DX-129, REQ-DX-124)", () => {
  const report = apiReport(fileURLToPath(DIST.replace(/\.js$/, ".d.ts")));

  it("covers the whole export map entry", () => {
    expect(report.exports).toEqual(
      expect.arrayContaining([
        "HeniochosError",
        "RefusedError",
        "normalizeSchema",
        "validator",
        "checkIJson",
        "validateIdentifier",
        "emitDeprecation",
        "closable",
        "StandardJSONSchemaV1",
      ]),
    );
  });

  it("has no TypeBox, zod, Effect, effect-system or Node-stream type in a public signature", () => {
    expect(report.leaks).toEqual([]);
  });

  it("keeps decisions and folds synchronous: only the listed waiting helpers return promises", () => {
    expect(report.asyncs).toEqual(ASYNC_ALLOWED);
  });

  it("the report catches each kind of leak, and an asynchronous decision, in a leaky fixture", () => {
    const leaky = apiReport(fixture("api-leaky.d.ts"));
    expect(new Set(leaky.leaks.map((l) => l.export))).toEqual(
      new Set(["toolSchema", "body", "Bus", "parse", "run"]),
    );
    expect(leaky.asyncs).toEqual(["decide"]);
  });
});
