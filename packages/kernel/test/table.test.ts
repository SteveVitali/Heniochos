import "./no-network.js";
import { RUN_OUTCOMES, check } from "@heniochos/contracts";
import { MODEL_ERROR_CLASSES, STOP_REASONS } from "@heniochos/contracts/model";
import { RUN_CAUSES } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import {
  FACT_CLASSES,
  HANDLING,
  TRANSITIONS,
  directiveFact,
  errorFact,
  handle,
  stopFact,
} from "../src/index.js";
import { POLICY, committedSchema } from "./support.js";

const TERMINAL = committedSchema("heniochos/terminal-outcome@1");
const DIRECTIVE_KINDS = [
  "model_step",
  "dispatch",
  "invoke",
  "validate",
  "compact",
  "await_input",
  "yield_turn",
  "finish",
  "give_up",
] as const;

describe("the handling table (SD-126; AC3)", () => {
  // Generated: one case per fact class, each asserting its mapped transition or terminal outcome.
  it.each(FACT_CLASSES.map((c) => [c, HANDLING[c]] as const))(
    "maps %s to its row's handling",
    (fact, row) => {
      expect(handle(fact)).toBe(row);
      expect(row.rows.every((n) => Number.isInteger(n) && n >= 1 && n <= 41)).toBe(true);
      if ("next" in row) {
        expect(TRANSITIONS).toContain(row.next);
      } else {
        expect(check(TERMINAL, row.end), fact).toMatchObject({ ok: true });
        expect(RUN_OUTCOMES).toContain(row.end.kind);
        expect(RUN_CAUSES).toContain(row.end.cause);
        expect(row.end.kind === "completed" && row.end.reason !== "closed_idle").toBe(false);
      }
    },
  );

  it("covers every row of K1 §6.3, 1 to 41", () => {
    const covered = new Set(FACT_CLASSES.flatMap((c) => HANDLING[c].rows));
    expect([...Array(41).keys()].map((i) => i + 1).filter((n) => !covered.has(n))).toEqual([]);
  });

  it("classifies every stop reason, model error class and directive kind into a mapped class", () => {
    for (const stop of STOP_REASONS) {
      expect(FACT_CLASSES, stop).toContain(stopFact(stop));
    }
    for (const c of MODEL_ERROR_CLASSES) {
      expect(FACT_CLASSES, c).toContain(errorFact({ class: c, retryable: false }, POLICY.retry));
    }
    for (const kind of DIRECTIVE_KINDS) {
      expect(FACT_CLASSES, kind).toContain(directiveFact({ kind } as never));
    }
    expect(errorFact({ class: "overloaded", retryable: true }, POLICY.retry)).toBe(
      "model.error.retryable",
    );
    expect(errorFact({ class: "auth", retryable: false }, POLICY.retry)).toBe(
      "model.error.non_retryable",
    );
  });

  it("ends an unmapped fact failed/internal with its class recorded, never completed", () => {
    for (const fact of ["fixture.unmapped", "model.stop.nonsense", ""]) {
      const h = handle(fact);
      expect(h).toMatchObject({
        rows: [],
        end: { kind: "failed", reason: "internal", cause: "unknown" },
      });
      if ("end" in h && h.end.kind === "failed") {
        expect(h.end.errorClass).toBe(fact || "unmapped");
      }
      expect(check(TERMINAL, "end" in h ? h.end : null)).toMatchObject({ ok: true });
    }
  });
});
