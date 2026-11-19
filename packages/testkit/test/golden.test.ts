// T20 AC2 (SD-049; REQ-PLAT-404): the golden comparator fails on an unreviewed difference, passes on
// one listed in an explicit reviewed record, and fails when authority, order, usage, a deadline or a
// digest differs even if the rest matches and even if a review lists it. The goldens here are T18's
// bare-loop transcript and small synthetic records; the review records are synthetic.
import { readFileSync } from "node:fs";
import { type JsonValue, digest, unwrap } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { type DifferenceRule, type ReviewedDifferences, compareGolden } from "../src/index.js";
import { transcript } from "./kit.js";

const h = (v: unknown) => unwrap(digest(v), "testkit");
const GOLDEN = JSON.parse(
  readFileSync(new URL("fixtures/bare-loop.golden.json", import.meta.url), "utf8"),
) as JsonValue;
type Doc = Record<string, unknown>;
/** The object at `path` inside a golden copy, for an edit in place. */
const node = (g: Doc, ...path: readonly (string | number)[]): Doc =>
  path.reduce<Doc>((o, k) => o[k] as Doc, g);
/** A copy of the golden with one edit applied. */
const edited = (edit: (g: Doc) => void): JsonValue =>
  ((g) => (edit(g), g as JsonValue))(structuredClone(GOLDEN) as Doc);
const review = (
  golden: JsonValue,
  rules: readonly DifferenceRule[],
  over: Partial<ReviewedDifferences> = {},
): ReviewedDifferences => ({
  record: "testkit.reviewed-differences",
  schemaVersion: 1,
  golden: h(golden),
  reviewer: "synthetic reviewer",
  reviewedAt: "1970-01-01T00:00:00Z",
  explanation: "the scorer now reports the run as not greeted",
  rules,
  ...over,
});
const change = (path: string, from: JsonValue, to: JsonValue): DifferenceRule => ({
  kind: "change",
  path,
  from: h(from),
  to: h(to),
});

describe("golden comparison (AC2)", () => {
  it("passes the standard task's real transcript against its golden with no difference", async () => {
    expect(compareGolden(GOLDEN, await transcript())).toEqual({
      outcome: "passed",
      differences: [],
    });
  });

  it("fails an unreviewed difference, naming its path and never its value", () => {
    const actual = edited((g) => (node(g, "result", "score", "raw").greeted = false));
    const r = compareGolden(GOLDEN, actual);
    expect(r).toEqual({
      outcome: "failed",
      reason: "golden-difference-unreviewed",
      differences: [{ path: "/result/score/raw/greeted", status: "unreviewed" }],
    });
    expect(
      compareGolden(
        GOLDEN,
        edited((g) => (g.requests = 3)),
      ).reason,
    ).toBe("golden-difference-unreviewed");
    expect(
      compareGolden(
        GOLDEN,
        edited((g) => delete g.exposure),
      ).differences.map((x) => x.path),
    ).toEqual(["/exposure"]);
  });

  it("passes a difference listed in an explicit reviewed record, and only that difference", () => {
    const actual = edited((g) => (node(g, "result", "score", "raw").greeted = false));
    const rules = [change("/result/score/raw/greeted", true, false)];
    expect(compareGolden(GOLDEN, actual, review(GOLDEN, rules))).toEqual({
      outcome: "passed",
      differences: [{ path: "/result/score/raw/greeted", status: "reviewed", rule: 0 }],
    });
    expect(
      compareGolden(
        GOLDEN,
        edited((g) => ((node(g, "result", "score", "raw").greeted = false), (g.requests = 3))),
        review(GOLDEN, rules),
      ).reason,
    ).toBe("golden-difference-unreviewed");
    expect(
      compareGolden(
        GOLDEN,
        edited((g) => (node(g, "result", "score", "raw").greeted = "maybe")),
        review(GOLDEN, rules),
      ).reason,
    ).toBe("golden-difference-unreviewed");
  });

  it("fails when authority, order, usage, a deadline or a digest differs, even when the rest matches and a review lists it", () => {
    const cases: readonly [string, string, (g: Doc) => void, string, JsonValue, JsonValue][] = [
      [
        "authority",
        "/decisions/0/verdict",
        (g) => (node(g, "decisions", 0).verdict = "ask"),
        "/decisions/0/verdict",
        "permit",
        "ask",
      ],
      ["order", "/events", (g) => (g.events as JsonValue[]).reverse(), "/events", null, null],
      [
        "usage",
        "/budget/committed/model_calls",
        (g) => (node(g, "budget", "committed").model_calls = "1"),
        "/budget/committed/model_calls",
        "2",
        "1",
      ],
      [
        "deadline",
        "/decisions/0/authorization/expiresAt",
        (g) => (node(g, "decisions", 0, "authorization").expiresAt = "1970-01-01T00:02:01.000Z"),
        "/decisions/0/authorization/expiresAt",
        "1970-01-01T00:01:01.000Z",
        "1970-01-01T00:02:01.000Z",
      ],
      [
        "digest",
        "/result/terminal/hash",
        (g) => (node(g, "result", "terminal").hash = `sha256:${"0".repeat(64)}`),
        "/result/terminal/hash",
        GOLDEN && (node(GOLDEN as Doc, "result", "terminal").hash as JsonValue),
        `sha256:${"0".repeat(64)}`,
      ],
    ];
    for (const [cls, path, edit, rulePath, from, to] of cases) {
      const actual = edited(edit);
      for (const r of [
        compareGolden(GOLDEN, actual),
        compareGolden(GOLDEN, actual, review(GOLDEN, [change(rulePath, from, to)])),
      ]) {
        expect(r.outcome, cls).toBe("failed");
        expect(r.reason, cls).toBe("golden-difference-protected");
        expect(
          r.differences.find((x) => x.path === path),
          cls,
        ).toEqual({ path, status: "protected", protected: cls });
      }
    }
    // A digest-shaped value is protected under any member name, and so are producer identity and an error cause.
    expect(
      compareGolden({ ref: `sha256:${"1".repeat(64)}` }, { ref: `sha256:${"2".repeat(64)}` })
        .differences,
    ).toEqual([{ path: "/ref", status: "protected", protected: "digest" }]);
    expect(
      compareGolden(
        { producer: "a", error: { cause: "x" } },
        { producer: "b", error: { cause: "y" } },
      ).differences.map((x) => x.protected),
    ).toEqual(["cause", "producer"]);
  });

  it("refuses a review for another golden, an incomplete review and a blanket rule: there is no accept-all", () => {
    const actual = edited((g) => (node(g, "result", "score", "raw").greeted = false));
    const rules = [change("/result/score/raw/greeted", true, false)];
    expect(compareGolden(GOLDEN, actual, review(actual, rules)).reason).toBe(
      "review-golden-mismatch",
    );
    expect(compareGolden(GOLDEN, actual, review(GOLDEN, rules, { reviewer: "" })).reason).toBe(
      "review-incomplete",
    );
    expect(compareGolden(GOLDEN, actual, review(GOLDEN, rules, { explanation: "" })).reason).toBe(
      "review-incomplete",
    );
    for (const path of ["", "/*", "/*/*"]) {
      expect(
        compareGolden(GOLDEN, actual, review(GOLDEN, [...rules, { kind: "remap", path }])).reason,
        path,
      ).toBe("review-blanket");
    }
  });

  it("remaps newly generated ids only one-to-one and through every reference, and bounds a duration only within its range", () => {
    const golden = {
      run: "run-1",
      events: [
        { run: "run-1", op: "op-1" },
        { run: "run-1", op: "op-2" },
      ],
    };
    const rules: DifferenceRule[] = [
      { kind: "remap", path: "/run" },
      { kind: "remap", path: "/events/*/run" },
      { kind: "remap", path: "/events/*/op" },
    ];
    const ok = {
      run: "run-9",
      events: [
        { run: "run-9", op: "op-7" },
        { run: "run-9", op: "op-8" },
      ],
    };
    expect(compareGolden(golden, ok, review(golden, rules)).outcome).toBe("passed");
    expect(
      compareGolden(
        golden,
        {
          ...ok,
          events: [
            { run: "run-9", op: "op-7" },
            { run: "run-9", op: "op-7" },
          ],
        },
        review(golden, rules),
      ).reason,
    ).toBe("golden-difference-unreviewed");
    // One reference left unmapped breaks the mapping, even where every listed difference is consistent.
    expect(
      compareGolden(
        golden,
        {
          ...ok,
          events: [
            { run: "run-1", op: "op-7" },
            { run: "run-9", op: "op-8" },
          ],
        },
        review(golden, rules),
      )
        .differences.filter((x) => x.status === "unreviewed")
        .map((x) => x.path),
    ).toEqual(["/events/1/run", "/run"]);
    const timed = { ms: 40 };
    const range = review(timed, [{ kind: "range", path: "/ms", min: 10, max: 50 }]);
    expect(compareGolden(timed, { ms: 45 }, range).outcome).toBe("passed");
    expect(compareGolden(timed, { ms: 51 }, range).reason).toBe("golden-difference-unreviewed");
  });
});
