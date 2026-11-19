/**
 * Data across boundaries (REQ-DX-133, U1 C10). A record that crosses a package, process or storage
 * boundary is I-JSON (RFC 7493): plain objects and arrays of strings, finite numbers, booleans and
 * null, with integers below 2^53 in magnitude, every absence stated by an explicit value, and
 * well-formed Unicode. So it canonicalises and digests identically everywhere.
 */
import { type Issue, type Result, err, ok } from "./result.js";

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue =
  JsonPrimitive | readonly JsonValue[] | { readonly [key: string]: JsonValue };
export type JsonObject = { readonly [key: string]: JsonValue };
/** A JSON Schema 2020-12 document as plain data: the public schema currency. */
export type JsonSchema = JsonObject;

const MESSAGES: Readonly<Record<string, string>> = {
  implicit_absence: "absence is stated with an explicit value, never undefined or an array hole",
  bigint: "a bigint is not a JSON number",
  unsafe_integer: "an integer at or above 2^53 in magnitude is outside I-JSON",
  non_finite_number: "NaN and the infinities are not JSON numbers",
  ill_formed_string: "a string or key holds an unpaired surrogate",
  non_json_value: "functions and symbols are not JSON values",
  date: "a Date is a class instance; state an instant as a number or string",
  map: "a Map or Set is a class instance; use a plain object or array",
  class_instance: "only plain objects and arrays cross a boundary",
  symbol_key: "symbol-keyed properties are lost in JSON",
  cycle: "a cyclic structure has no JSON form",
};

/** Checks a boundary record; the issues locate every violation and quote none of the record. */
export function checkIJson(value: unknown): Result<JsonValue, Issue[]> {
  const issues: Issue[] = [];
  const add = (code: string, path: readonly (string | number)[]) =>
    issues.push({ code, path: [...path], message: MESSAGES[code] ?? code });
  const ancestors = new Set<object>();
  const visit = (v: unknown, path: (string | number)[]): void => {
    switch (typeof v) {
      case "string":
        if (!v.isWellFormed()) {
          add("ill_formed_string", path);
        }
        return;
      case "boolean":
        return;
      case "number":
        if (!Number.isFinite(v)) {
          add("non_finite_number", path);
        } else if (Number.isInteger(v) && !Number.isSafeInteger(v)) {
          add("unsafe_integer", path);
        }
        return;
      case "bigint":
        return void add("bigint", path);
      case "undefined":
        return void add("implicit_absence", path);
      case "function":
      case "symbol":
        return void add("non_json_value", path);
      case "object":
        // An object, or null, is checked below.
        break;
    }
    if (v === null) {
      return;
    }
    const o = v as object;
    if (ancestors.has(o)) {
      return void add("cycle", path);
    }
    const proto: unknown = Object.getPrototypeOf(o);
    if (
      Array.isArray(o) ? proto !== Array.prototype : proto !== Object.prototype && proto !== null
    ) {
      return void add(
        o instanceof Date
          ? "date"
          : o instanceof Map || o instanceof Set
            ? "map"
            : "class_instance",
        path,
      );
    }
    if (Object.getOwnPropertySymbols(o).length > 0) {
      add("symbol_key", path);
    }
    ancestors.add(o);
    if (Array.isArray(o)) {
      // An array hole reads as undefined, so it is reported as implicit absence too.
      for (let i = 0; i < o.length; i++) {
        visit(o[i], [...path, i]);
      }
    } else {
      for (const [key, child] of Object.entries(o)) {
        if (!key.isWellFormed()) {
          add("ill_formed_string", [...path, key]);
        }
        visit(child, [...path, key]);
      }
    }
    ancestors.delete(o);
  };
  visit(value, []);
  return issues.length === 0 ? ok(value as JsonValue) : err(issues);
}
