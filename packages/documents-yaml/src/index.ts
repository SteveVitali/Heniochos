/**
 * `@heniochos/documents-yaml`, the C0 slice of the `documents` part (spec §4.3; REQ-KRN-209,
 * REQ-PLAT-227, REQ-DX-106; SD-053; ADR-125). It implements the YAML parse seam `contracts` types
 * (`YamlParser`) over the pinned parser `yaml@2.9.1`, and checks untrusted schemas, each unit of work in
 * a terminable worker under its size, nesting, node and time bounds. A composition injects it (into
 * `instructions` at C0); no core part imports it. Its four bounds are declared knobs, read only
 * through their registered readers. It depends on `contracts` and the parser alone, and nothing runs at
 * import.
 */
import {
  type CallOptions,
  type CheckFailure,
  type JsonObject,
  type JsonSchema,
  type JsonValue,
  type Refusal,
  type Result,
  err,
  refusal,
  validateConfig,
} from "@heniochos/contracts";
import {
  type KnobRegistration,
  type KnobSpec,
  type YamlParser,
  readKnobs,
} from "@heniochos/contracts/compose";
import { runBounded } from "./bounded.js";

/** The parser's configuration: each bound of the work, every one stated (a parser of untrusted input never takes an unbounded default). */
export interface YamlParserConfig {
  /** Most UTF-8 bytes of a YAML input; for a schema check, the longest string or member name. */
  readonly maxBytes: number;
  /** Deepest nesting of sequences and mappings (or arrays and objects), the root at depth 0. */
  readonly maxDepth: number;
  /** Most nodes in one input. */
  readonly maxNodes: number;
  /** Most wall-clock milliseconds one unit of work may run, from its start in its worker, before the worker is terminated. */
  readonly deadlineMs: number;
}

/** The YAML parse seam with the untrusted schema check beside it. */
export interface BoundedYamlParser extends YamlParser {
  /** Checks untrusted `value` against untrusted `schema` in the bounded worker: local references and the trusted 2020-12 registry only. */
  check(
    schema: unknown,
    value: unknown,
    options?: CallOptions,
  ): Promise<Result<JsonValue, Refusal | CheckFailure>>;
}

/** A bound's knob. Its observable is the model request: a bound decides which documents (an Agent Skill's frontmatter, at C0) reach it. */
const knob = (name: keyof YamlParserConfig, maximum: number, value: number): KnobSpec => ({
  name,
  schema: { type: "integer", minimum: 1, maximum },
  default: value,
  effect: [{ observable: "model-request" }],
  effectTest: `documents.yaml.${name}`,
});
const KNOBS: readonly KnobSpec[] = [
  knob("maxBytes", 16_777_216, 65_536),
  knob("maxDepth", 256, 32),
  knob("maxNodes", 1_000_000, 10_000),
  knob("deadlineMs", 60_000, 1_000),
];
const reader = (name: string) => (config: JsonObject) =>
  typeof config[name] === "number" ? config[name] : undefined;

/**
 * The parser's knob registration (SD-053): each bound declared as a `KnobSpec`, the reader the parser
 * reads it through, and the effect tests the `documents` kit runs. A composition that holds the parser
 * as a component configures it through these knobs.
 */
export const YAML_PARSER_KNOBS: KnobRegistration = Object.freeze({
  knobs: Object.freeze(KNOBS.map((k) => Object.freeze(k))),
  readers: Object.freeze(Object.fromEntries(KNOBS.map((k) => [k.name, reader(k.name)]))),
  effectTests: Object.freeze(KNOBS.map((k) => k.effectTest)),
});
/** Each knob's declared default: the bounds a frontmatter parser runs under. */
export const YAML_DEFAULTS: YamlParserConfig = Object.freeze(
  Object.fromEntries(KNOBS.map((k) => [k.name, k.default])) as unknown as YamlParserConfig,
);

const CONFIG_SCHEMA = {
  type: "object",
  required: KNOBS.map((k) => k.name),
  properties: Object.fromEntries(KNOBS.map((k) => [k.name, k.schema])),
  additionalProperties: false,
} as unknown as JsonSchema;

/**
 * The YAML parse seam over its bounds. Refuses at construction, `config_invalid`, a bound that is
 * missing or out of range. Each `parse` and `check` runs in a fresh terminable worker.
 */
export function createYamlParser(config: YamlParserConfig): BoundedYamlParser {
  const valid = validateConfig<YamlParserConfig>("documents", CONFIG_SCHEMA, config);
  const read = readKnobs(
    YAML_PARSER_KNOBS,
    valid as unknown as JsonObject,
  ) as unknown as YamlParserConfig;
  const { maxBytes, maxDepth, maxNodes, deadlineMs } = read;
  return Object.freeze({
    // Text longer than the cap in UTF-16 units is over it in bytes too: refused before it is copied to a worker.
    parse: (text: string, options?: CallOptions) =>
      typeof text === "string" && text.length > maxBytes
        ? Promise.resolve(err(refusal("yaml_too_large", "the input is larger than the size cap")))
        : (runBounded(
            { op: "yaml", text, limits: { maxBytes, maxDepth, maxNodes } },
            deadlineMs,
            options,
          ) as Promise<Result<JsonValue, Refusal>>),
    check: (schema: unknown, value: unknown, options?: CallOptions) =>
      runBounded<CheckFailure>(
        { op: "schema", schema, value, bounds: { maxDepth, maxNodes, maxStringLength: maxBytes } },
        deadlineMs,
        options,
      ),
  });
}
