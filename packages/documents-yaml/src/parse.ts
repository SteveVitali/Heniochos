/**
 * The inert YAML read (SD-053; ADR-125; REQ-KRN-209; K7 §5.3). One YAML 1.2 document under the core
 * schema becomes plain JSON data, and nothing in it is evaluated:
 * - the parser runs with no custom tags, no merge keys, unique keys and no alias expansion;
 * - the composed tree is then walked, and an explicit tag, an anchor, an alias, a `<<` merge key, a
 *   duplicate key or a non-string key is refused, as is any value that is not a literal (null, a
 *   boolean, a finite number, a string, a sequence or a mapping);
 * - input over the size cap is refused before it is parsed, and the walk stops at the nesting and node
 *   caps. A refusal's reason names the rule, never the input, and its path locates the place by
 *   positions and plain field-name keys only.
 * Run inside the bounded worker (bounded.ts), which adds the time bound.
 */
import {
  HeniochosError,
  type JsonValue,
  type Refusal,
  type Result,
  err,
  findCredentials,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { YamlRefusalCode } from "@heniochos/contracts/compose";
import {
  type Document,
  type DocumentOptions,
  type ParseOptions,
  type SchemaOptions,
  isAlias,
  isMap,
  isPair,
  isScalar,
  isSeq,
  parseAllDocuments,
} from "yaml";

/** The caps one parse runs under. */
export interface YamlLimits {
  /** Most UTF-8 bytes of input. */
  readonly maxBytes: number;
  /** Deepest nesting of sequences and mappings, the root at depth 0. */
  readonly maxDepth: number;
  /** Most nodes, keys and values counted. */
  readonly maxNodes: number;
}

const OPTIONS: ParseOptions & DocumentOptions & SchemaOptions = {
  version: "1.2",
  schema: "core",
  customTags: [],
  merge: false,
  uniqueKeys: true,
  strict: true,
  prettyErrors: false,
  keepSourceTokens: false,
  intAsBigInt: false,
};

type Path = (string | number)[];
/** The walk stops at the first broken rule by throwing this carrier of its refusal; `parseYaml` catches every one (ADR-230). */
class Stop extends HeniochosError {
  constructor(readonly stop: Refusal) {
    super("documents/yaml_stopped", "the YAML walk stopped at a broken rule");
  }
}
const refuse = (code: YamlRefusalCode, reason: string, path: Path = []): never => {
  throw new Stop(refusal(code, reason, path));
};
const isStop = (e: unknown): e is Stop => typeof e === "object" && e !== null && "stop" in e;
/** A path segment for a mapping entry: its key when that is a plain field name and no credential, else its position, so a path never carries input. */
const segment = (key: string, index: number): string | number =>
  /^[A-Za-z_][A-Za-z0-9_.-]{0,63}$/u.test(key) && findCredentials(key).length === 0 ? key : index;

/** The parse: `text` as JSON data, or the refusal of the first rule it breaks. */
export function parseYaml(text: string, limits: YamlLimits): Result<JsonValue, Refusal> {
  try {
    if (typeof text !== "string") {
      refuse("yaml_syntax", "the input is text");
    }
    if (text.length > limits.maxBytes || new TextEncoder().encode(text).length > limits.maxBytes) {
      refuse("yaml_too_large", "the input is larger than the size cap");
    }
    let docs: Document.Parsed[];
    try {
      docs = parseAllDocuments(text, OPTIONS) as unknown as Document.Parsed[];
    } catch (e) {
      return refuse(
        e instanceof RangeError ? "yaml_too_deep" : "yaml_syntax",
        e instanceof RangeError
          ? "the input nests deeper than the parser can read"
          : "the input is not one well-formed YAML document",
      );
    }
    const list = Array.isArray(docs) ? docs : [];
    if (list.length === 0) {
      return ok(null);
    }
    if (list.length > 1) {
      refuse("yaml_multiple_documents", "the input holds one YAML document");
    }
    const doc = list[0] as Document.Parsed;
    const first = doc.errors[0];
    if (first !== undefined) {
      refuse(
        first.code === "DUPLICATE_KEY" ? "yaml_duplicate_key" : "yaml_syntax",
        first.code === "DUPLICATE_KEY"
          ? "a mapping has each key once"
          : "the input is not one well-formed YAML document",
      );
    }
    let nodes = 0;
    const visit = (node: unknown, path: Path): JsonValue => {
      if ((nodes += 1) > limits.maxNodes) {
        refuse("yaml_too_many_nodes", "the input holds more nodes than the node cap", path);
      }
      if (node === null || node === undefined) {
        return null;
      }
      if (isAlias(node)) {
        refuse("yaml_alias", "aliases are refused: a document is read without expansion", path);
      }
      const n = node as { anchor?: string; tag?: string };
      if (n.anchor !== undefined) {
        refuse("yaml_anchor", "anchors are refused: a document is read without expansion", path);
      }
      if (n.tag !== undefined) {
        refuse(
          "yaml_tag",
          "tags are refused: the core schema resolves every plain value, and nothing is constructed",
          path,
        );
      }
      if (isScalar(node)) {
        const v: unknown = node.value;
        if (
          v === null ||
          typeof v === "boolean" ||
          typeof v === "string" ||
          (typeof v === "number" && Number.isFinite(v))
        ) {
          return v as JsonValue;
        }
        return refuse(
          "yaml_value_not_literal",
          "a value is a literal: null, a boolean, a finite number or a string",
          path,
        );
      }
      if (isSeq(node) || isMap(node)) {
        if (path.length >= limits.maxDepth) {
          refuse("yaml_too_deep", "the input nests deeper than the nesting cap", path);
        }
        if (isSeq(node)) {
          return node.items.map((item, i) => visit(item, [...path, i]));
        }
        const entries: [string, JsonValue][] = [];
        node.items.forEach((pair, i) => {
          if (!isPair(pair)) {
            refuse("yaml_syntax", "a mapping holds key-value pairs", path);
          }
          const key = visit(pair.key, [...path, i]);
          if (typeof key !== "string") {
            refuse("yaml_key_not_string", "a mapping key is a string", [...path, i]);
          }
          if (key === "<<" && isScalar(pair.key) && pair.key.type === "PLAIN") {
            refuse(
              "yaml_merge_key",
              "merge keys are refused: a document is read without expansion",
              [...path, i],
            );
          }
          entries.push([key as string, visit(pair.value, [...path, segment(key as string, i)])]);
        });
        return Object.fromEntries(entries);
      }
      return refuse("yaml_value_not_literal", "a node is a scalar, a sequence or a mapping", path);
    };
    return ok(visit(doc.contents, []));
  } catch (e) {
    if (isStop(e)) {
      return err(e.stop);
    }
    return err(
      refusal(
        e instanceof RangeError ? "yaml_too_deep" : "yaml_syntax",
        "the input could not be read within the parser's bounds",
      ),
    );
  }
}
