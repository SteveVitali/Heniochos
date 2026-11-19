// The TypeBox definitions the schema pipeline picks up (U1 C2; ADR-013, ADR-023): each is a valid
// 2020-12 schema with a first-party schema id, accepts what the API produces, and is bound to its
// public type (since T3 the public type is derived from the source by the pipeline).
import type { Static } from "typebox";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type Diagnostic,
  type Issue,
  type JsonSchema,
  RefusedError,
  type Refusal,
  checkIJson,
  isIdentifier,
  isSchema2020,
  refusal,
  validator as engine,
} from "../src/index.js";
import {
  DiagnosticSchema,
  ErrorJsonSchema,
  IssueSchema,
  RefusalSchema,
  declaredSchemaSources,
  schemaSources,
} from "../src/schemas.js";

const all: object[] = [...Object.values(schemaSources), ...declaredSchemaSources];

/** The sources are TypeBox values; the engine takes them as the plain JSON Schema they are. */
const validator = (s: object) => engine(s as unknown as JsonSchema);
const idOf = (s: object) => (s as { $id?: unknown }).$id;
type DeepMutable<T> = T extends readonly (infer U)[]
  ? DeepMutable<U>[]
  : T extends object
    ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
    : T;

describe("schema sources", () => {
  it("bind to the public types", () => {
    expectTypeOf<DeepMutable<Refusal>>().toEqualTypeOf<Static<typeof RefusalSchema>>();
    expectTypeOf<DeepMutable<Issue>>().toEqualTypeOf<Static<typeof IssueSchema>>();
    expectTypeOf<DeepMutable<Diagnostic>>().toExtend<Static<typeof DiagnosticSchema>>();
    expectTypeOf<keyof Diagnostic>().toEqualTypeOf<keyof Static<typeof DiagnosticSchema>>();
  });

  // 120 s: it walks every committed schema in memory, which T11's records enlarged; outside load slowed it past 30 s (ADR-214).
  it("are valid 2020-12 schemas, each with a first-party schema id", () => {
    for (const s of all) {
      expect(isSchema2020(s)).toBe(true);
      expect(isIdentifier("schemaId", idOf(s), "first-party")).toBe(true);
    }
    expect(new Set(all.map(idOf)).size).toBe(all.length);
  }, 120_000);

  it("accept the values the API produces", () => {
    const issues = checkIJson({ n: 1n });
    const error = new RefusedError(
      "ledger",
      refusal("store_missing", "the store seam is required", ["deps", "store"]),
      { cause: new TypeError("x") },
    );
    expect(validator(RefusalSchema)(error.refusal).ok).toBe(true);
    expect(validator(ErrorJsonSchema)(JSON.parse(JSON.stringify(error))).ok).toBe(true);
    expect(validator(IssueSchema)(issues.ok ? null : issues.error[0]).ok).toBe(true);
    expect(
      validator(DiagnosticSchema)({
        code: "ledger/slow_append",
        part: "ledger",
        level: "warn",
        message: "m",
      }).ok,
    ).toBe(true);
    expect(
      validator(DiagnosticSchema)({
        code: "ledger/slow_append",
        part: "ledger",
        level: "loud",
        message: "m",
      }).ok,
    ).toBe(false);
  });
});
