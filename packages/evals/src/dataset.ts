/**
 * Dataset versions, stable case ids and the benchmark-fixture format (SD-160; ADR-281;
 * REQ-EVAL-104; E1:634). A case's id is its durable source id when it has one, else the T3 digest
 * of its canonical data. A version's address is the T3 digest of its canonical cases, so it moves
 * with one changed byte and not with key order. A stored version is immutable: the store keeps a
 * frozen copy and refuses any version whose content does not re-derive its address. The benchmark
 * fixture is the format SETUP gives the round's public synthetic TypeScript cases; each case's id
 * is its durable source id.
 */
import {
  type Digest,
  type Issue,
  type JsonSchema,
  type JsonValue,
  type Refusal,
  type Result,
  checkIJson,
  digest,
  err,
  ok,
  refusal,
  validator,
} from "@heniochos/contracts";

export interface CaseInput {
  /** The case's durable source id, when its source has one. */
  readonly source?: string;
  readonly data: JsonValue;
}
export interface CaseRecord {
  readonly case: string;
  /** Where the id comes from: the source's durable id, or the content hash. */
  readonly basis: "source" | "content";
  readonly digest: Digest;
  readonly data: JsonValue;
}
export interface DatasetVersion {
  readonly dataset: string;
  readonly version: Digest;
  readonly cases: readonly CaseRecord[];
}

const SOURCE_ID = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/u;
const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/u;
const no = (code: string, reason: string, path: readonly (string | number)[] = []) =>
  err(refusal(code, reason, path));

/** A case's record: its I-JSON data's digest, and its id by the durable-source-id rule. */
export function caseRecord(input: CaseInput): Result<CaseRecord, Refusal> {
  const address = checkIJson(input.data).ok ? digest(input.data) : null;
  if (!address?.ok) {
    return no("case_invalid", "a case's data is I-JSON", ["data"]);
  }
  if (input.source !== undefined && !SOURCE_ID.test(input.source)) {
    return no("source_id_invalid", "a durable source id is 1–128 characters, no whitespace", [
      "source",
    ]);
  }
  return ok({
    case: input.source ?? address.value,
    basis: input.source === undefined ? "content" : "source",
    digest: address.value,
    data: input.data,
  });
}

const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null) {
    for (const x of Object.values(v)) {
      freeze(x);
    }
    Object.freeze(v);
  }
  return v;
};
/** A version's address: the digest of its name and its cases' ids and data, in order. */
const addressOf = (dataset: string, cases: readonly CaseRecord[]) =>
  digest({ dataset, cases: cases.map((c) => ({ case: c.case, data: c.data })) });

/** Seals `inputs` as a frozen, content-addressed version of `dataset`. */
export function sealDataset(
  dataset: string,
  inputs: readonly CaseInput[],
): Result<DatasetVersion, Refusal> {
  if (!NAME.test(dataset) || inputs.length === 0) {
    return no("dataset_invalid", "a dataset has a kebab-case name and at least one case");
  }
  const cases: CaseRecord[] = [];
  for (const [i, input] of inputs.entries()) {
    const c = caseRecord(input);
    if (!c.ok) {
      return err({ ...c.error, path: ["cases", i, ...(c.error.path ?? [])] });
    }
    if (cases.some((x) => x.case === c.value.case)) {
      return no("case_repeated", "a case id occurs once in a version", ["cases", i]);
    }
    // The data is I-JSON, so the version keeps its own copy, frozen below.
    cases.push({ ...c.value, data: structuredClone(c.value.data) });
  }
  const version = addressOf(dataset, cases);
  return version.ok ? ok(freeze({ dataset, version: version.value, cases })) : err(version.error);
}

export interface DatasetStore {
  /** Stores `v` when its content re-derives its address; a stored version is never replaced. */
  put(v: DatasetVersion): Result<Digest, Refusal>;
  get(version: Digest): DatasetVersion | undefined;
}

/** An in-memory store of immutable dataset versions. */
export function createDatasetStore(): DatasetStore {
  const versions = new Map<Digest, DatasetVersion>();
  return {
    put(v) {
      const resealed = sealDataset(
        v.dataset,
        v.cases.map((c) =>
          c.basis === "source" ? { source: c.case, data: c.data } : { data: c.data },
        ),
      );
      if (!resealed.ok || resealed.value.version !== v.version) {
        return no(
          "version_mismatch",
          "a version's content re-derives its address, so a stored version cannot change",
          ["version"],
        );
      }
      if (!versions.has(v.version)) {
        versions.set(v.version, resealed.value);
      }
      return ok(v.version);
    },
    get: (version) => versions.get(version),
  };
}

// ---- The benchmark-fixture format (SD-160) ----

export const BENCHMARK_FIXTURE_SCHEMA_ID = "heniochos/evals/benchmark-fixture@1";
export interface BenchmarkCase {
  /** The durable source id, which is the case's stable id. */
  readonly id: string;
  readonly title: string;
  /** The task text the subject receives. */
  readonly instruction: string;
  /** The starting workspace: relative path to text. */
  readonly files: Readonly<Record<string, string>>;
  /** The protected tests: their files, the argv that runs them, and the reward key that counts executed assertions. */
  readonly tests: {
    readonly files: Readonly<Record<string, string>>;
    readonly command: readonly string[];
    readonly receiptKey: string;
  };
  /** A seeded case (the tamper case of GATE-LIVE-0), never one of the public cases. */
  readonly seeded?: "tamper";
}
export interface BenchmarkFixture {
  readonly schema: typeof BENCHMARK_FIXTURE_SCHEMA_ID;
  readonly fixture: string;
  readonly language: "typescript";
  readonly cases: readonly BenchmarkCase[];
}

const PATH = "^[A-Za-z0-9_][A-Za-z0-9._-]*(?:/[A-Za-z0-9_][A-Za-z0-9._-]*)*$";
const files = (max: number): JsonSchema => ({
  type: "object",
  minProperties: 1,
  maxProperties: max,
  propertyNames: { pattern: PATH, maxLength: 256 },
  additionalProperties: { type: "string", maxLength: 65_536 },
});
/** The fixture format's schema, checked by `contracts`' one validator. */
export const BENCHMARK_FIXTURE_SCHEMA: JsonSchema = {
  $id: BENCHMARK_FIXTURE_SCHEMA_ID,
  type: "object",
  additionalProperties: false,
  required: ["schema", "fixture", "language", "cases"],
  properties: {
    schema: { const: BENCHMARK_FIXTURE_SCHEMA_ID },
    fixture: { type: "string", pattern: NAME.source },
    language: { const: "typescript" },
    cases: {
      type: "array",
      minItems: 1,
      maxItems: 64,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "title", "instruction", "files", "tests"],
        properties: {
          id: { type: "string", pattern: "^[a-z0-9][a-z0-9-]{0,63}$" },
          title: { type: "string", minLength: 1, maxLength: 128 },
          instruction: { type: "string", minLength: 1, maxLength: 4096 },
          files: files(32),
          tests: {
            type: "object",
            additionalProperties: false,
            required: ["files", "command", "receiptKey"],
            properties: {
              files: files(16),
              command: {
                type: "array",
                minItems: 1,
                maxItems: 16,
                items: { type: "string", minLength: 1, maxLength: 256 },
              },
              receiptKey: { type: "string", pattern: "^[a-z][a-z0-9_]{0,63}$" },
            },
          },
          seeded: { const: "tamper" },
        },
      },
    },
  },
};

let checkShape: ((v: unknown) => Result<unknown, Issue[]>) | undefined;
/** Checks `value` against the fixture format: its schema, unique case ids, and protected tests apart from the workspace. */
export function checkBenchmarkFixture(value: unknown): Result<BenchmarkFixture, Refusal> {
  checkShape ??= validator(BENCHMARK_FIXTURE_SCHEMA);
  const json = checkIJson(value);
  const shaped = json.ok ? checkShape(value) : json;
  if (!shaped.ok) {
    return no("fixture_invalid", "the value is a benchmark fixture", shaped.error[0]?.path ?? []);
  }
  const fixture = value as BenchmarkFixture;
  for (const [i, c] of fixture.cases.entries()) {
    if (fixture.cases.findIndex((x) => x.id === c.id) !== i) {
      return no("case_repeated", "a case id occurs once in a fixture", ["cases", i, "id"]);
    }
    if (Object.keys(c.tests.files).some((p) => Object.hasOwn(c.files, p))) {
      return no("protected_file_shared", "a protected test file is never a workspace file", [
        "cases",
        i,
        "tests",
      ]);
    }
  }
  return ok(fixture);
}

/** The fixture's cases as a sealed dataset version, each case under its durable source id. */
export const fixtureDataset = (fixture: BenchmarkFixture): Result<DatasetVersion, Refusal> =>
  sealDataset(
    fixture.fixture,
    fixture.cases.map((c) => ({ source: c.id, data: c as unknown as JsonValue })),
  );
