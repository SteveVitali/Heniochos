// AC9 (REQ-DX-132): one grammar and validator per identifier kind, field casing and the `_` prefix.
import { describe, expect, it } from "vitest";
import {
  type IdentifierKind,
  identifierPatterns,
  isIdentifier,
  validateIdentifier,
} from "../src/index.js";

const TABLE: Record<IdentifierKind, { valid: string[]; invalid: string[] }> = {
  eventKind: {
    valid: [
      "ledger.store.created",
      "ledger.maintenance.fence_taken",
      "supply_chain.licence.classified",
      "instruction.refused",
      "improve.debt.owner.changed",
      "shared-state.entry.written",
      "_acme.widget.created",
    ],
    invalid: [
      "ledger",
      "Ledger.store.created",
      "ledger.Store.created",
      "ledger..created",
      "ledger.store.",
      ".store.created",
      "ledger.store-name.created",
      "ledger.store.created ",
      "ledger/store/created",
    ],
  },
  schemaId: {
    valid: [
      "heniochos/approval-continuation@4",
      "heniochos/otel-genai@2",
      "heniochos/preset/readonly-commands@1",
      "heniochos/refusal@1",
    ],
    invalid: [
      "heniochos/refusal",
      "heniochos/Refusal@1",
      "acme/refusal@1",
      "heniochos/refusal@01",
      "heniochos/refusal@v1",
      "heniochos//x@1",
      "_heniochos/x@1",
      "heniochos/under_score@1",
    ],
  },
  slotKey: {
    valid: ["kernel/model@1", "contracts/compose@2", "shared-state/store@1", "_acme/widget@1"],
    invalid: [
      "kernel/model",
      "kernel.model@1",
      "Kernel/model@1",
      "kernel/model@x",
      "kernel/a/b@1",
      "kernel/model_x@1",
    ],
  },
  componentKind: {
    valid: [
      "@heniochos/strategies#toolLoop",
      "@acme/tools#ReadFile",
      "left-pad#default",
      "@heniochos/tools-mcp#createMcpTools",
    ],
    invalid: [
      "@heniochos/strategies",
      "@heniochos/strategies#",
      "@Heniochos/strategies#toolLoop",
      "strategies#tool-loop",
      "#toolLoop",
      "@heniochos/strategies#1abc",
    ],
  },
  errorCode: {
    valid: [
      "ledger/closed",
      "sandbox/enforcement_unavailable",
      "contracts/version_mismatch",
      "engine-adapters/x",
      "_acme/quota_exceeded",
    ],
    invalid: [
      "ledger",
      "ledger/Closed",
      "ledger/closed-now",
      "Ledger/closed",
      "ledger/closed/now",
      "ledger.closed",
      "/closed",
      "ledger/",
    ],
  },
  deprecationCode: {
    valid: ["HENIOCHOS_DEP_0001", "HENIOCHOS_DEP_9999"],
    invalid: [
      "HENIOCHOS_DEP_1",
      "HENIOCHOS_DEP_00001",
      "henIOCHOS_DEP_0001",
      "HENIOCHOS_DEP_000a",
      "DEP_0001",
      "_HENIOCHOS_DEP_0001",
    ],
  },
  fieldName: {
    valid: ["runId", "timeoutMs", "costUsd", "a", "x2", "_acmeTag"],
    invalid: ["RunId", "run_id", "run-id", "2fast", "", "__proto__", "run id"],
  },
};

describe("identifier grammars (REQ-DX-132)", () => {
  it("has a table row for every kind", () => {
    expect(Object.keys(TABLE).sort()).toEqual(Object.keys(identifierPatterns).sort());
  });

  for (const [kind, { valid, invalid }] of Object.entries(TABLE) as [
    IdentifierKind,
    (typeof TABLE)[IdentifierKind],
  ][]) {
    it.each(valid)(`accepts the ${kind} %s`, (id) =>
      expect(validateIdentifier(kind, id)).toEqual({ ok: true, value: id }),
    );
    it.each(invalid)(`rejects the ${kind} %j`, (id) => {
      const r = validateIdentifier(kind, id);
      expect(r.ok === false && r.error[0]?.code).toBe("grammar_mismatch");
    });
  }

  it("reserves the _ prefix for third-party extensions", () => {
    expect(validateIdentifier("eventKind", "_acme.widget.created", "first-party")).toMatchObject({
      ok: false,
      error: [{ code: "reserved_prefix" }],
    });
    expect(validateIdentifier("fieldName", "acmeTag", "extension")).toMatchObject({
      ok: false,
      error: [{ code: "extension_prefix_missing" }],
    });
    expect(isIdentifier("fieldName", "_acmeTag", "extension")).toBe(true);
    expect(isIdentifier("errorCode", "ledger/closed", "first-party")).toBe(true);
    expect(isIdentifier("schemaId", "_heniochos/x@1", "extension")).toBe(false);
  });

  it("rejects a non-string and an unknown kind", () => {
    expect(validateIdentifier("errorCode", 42)).toMatchObject({
      ok: false,
      error: [{ code: "not_a_string" }],
    });
    expect(isIdentifier("toString" as IdentifierKind, "x")).toBe(false);
  });

  it("each grammar is also a valid JSON Schema pattern (ECMAScript, unicode mode)", () => {
    for (const p of Object.values(identifierPatterns)) {
      expect(() => new RegExp(p, "u")).not.toThrow();
    }
  });
});
