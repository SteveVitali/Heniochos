/**
 * One grammar and one validator per identifier kind (REQ-DX-132, SD-153; ADR-020). Each grammar
 * is an ECMAScript pattern string, so the same text serves a `RegExp` here and a JSON Schema
 * `pattern` in a schema. The `_` prefix is reserved for third-party extensions: a first-party
 * identifier never starts with it, and an extension's always does.
 */
import { type Issue, type Result, err, ok } from "./result.js";

const WORD = "[a-z][a-z0-9]*";
const KEBAB = `${WORD}(?:-[a-z0-9]+)*`;
const SNAKE = `${WORD}(?:_[a-z0-9]+)*`;
const MAJOR = "(?:0|[1-9][0-9]*)";
const NPM_NAME = "[a-z0-9][a-z0-9._~-]*";

export const identifierPatterns = {
  /** `<part>.<noun>.<verb>`: a part id or registered domain prefix, then snake_case segments (three by convention). */
  eventKind: `^_?${WORD}(?:[-_][a-z0-9]+)*(?:\\.${SNAKE})+$`,
  /** `heniochos/<name>@<major>`, where the name may have `/`-separated kebab-case segments. */
  schemaId: `^heniochos/${KEBAB}(?:/${KEBAB})*@${MAJOR}$`,
  /** `<part>/<name>@<major>`. */
  slotKey: `^_?${KEBAB}/${KEBAB}@${MAJOR}$`,
  /** `<package>#<export>`: an npm package name and one of its named exports. */
  componentKind: `^(?:@${NPM_NAME}/)?${NPM_NAME}#[A-Za-z_$][A-Za-z0-9_$]*$`,
  /** `<part>/<code>`: a part id and a snake_case code. */
  errorCode: `^_?${KEBAB}/${SNAKE}$`,
  /** `HENIOCHOS_DEP_<nnnn>`. */
  deprecationCode: "^HENIOCHOS_DEP_[0-9]{4}$",
  /** Field names are lower camelCase in TypeScript, JSON and YAML documents. */
  fieldName: "^_?[a-z][a-zA-Z0-9]*$",
} as const;

export type IdentifierKind = keyof typeof identifierPatterns;

/** `first-party` forbids the `_` prefix, `extension` requires it, `any` (the default) accepts both. */
export type IdentifierOrigin = "first-party" | "extension" | "any";

const compiled = new Map<IdentifierKind, RegExp>();
const grammar = (kind: IdentifierKind): RegExp => {
  let re = compiled.get(kind);
  if (!re) {
    compiled.set(kind, (re = new RegExp(identifierPatterns[kind], "u")));
  }
  return re;
};

const issue = (code: string, message: string): Result<never, Issue[]> =>
  err([{ code, path: [], message }]);

export function validateIdentifier(
  kind: IdentifierKind,
  value: unknown,
  origin: IdentifierOrigin = "any",
): Result<string, Issue[]> {
  if (typeof value !== "string") {
    return issue("not_a_string", `a ${kind} is a string`);
  }
  if (!Object.hasOwn(identifierPatterns, kind) || !grammar(kind).test(value)) {
    return issue("grammar_mismatch", `the value does not follow the ${kind} grammar`);
  }
  const extension = value.startsWith("_");
  if (origin === "first-party" && extension) {
    return issue("reserved_prefix", "the _ prefix is reserved for third-party extensions");
  }
  if (origin === "extension" && !extension) {
    return issue("extension_prefix_missing", "a third-party extension identifier starts with _");
  }
  return ok(value);
}

export const isIdentifier = (
  kind: IdentifierKind,
  value: unknown,
  origin: IdentifierOrigin = "any",
): value is string => validateIdentifier(kind, value, origin).ok;
