// The serialized-size bound of a bounded JSON Schema (D-T5-4, D-T9-5; ADR-105): the most UTF-8
// bytes any instance can take as canonical JSON (RFC 8785, which JSON.stringify matches for I-JSON).
// The generator derives a stated kind's `maxBodyBytes` from its committed body schema with it, so no
// cap is typed in by hand. Only what the schema states bounds an instance:
// - a string by `const`, `enum`, `maxLength` (six bytes a code point, the worst JSON escape) or an
//   anchored pattern of literals, classes, groups and bounded quantifiers (one byte an ASCII
//   character outside `"` and `\`);
// - a number by its `minimum` and `maximum`, or else by the longest finite double's text (25 bytes);
// - an object by its closed `properties` (each counted present), or by `maxProperties` over bounded
//   `patternProperties`; an array by `maxItems`; `anyOf` and `oneOf` by their largest member,
//   `allOf` by its smallest bounded one; a local `$ref` by its target.
// Anything else (an open object, an unbounded string or array, a recursive reference) is unbounded:
// the result is `{ bound: null, at }`, naming the first unbounded location.
const NUMBER_TEXT = 25;
const utf8 = (v) => Buffer.byteLength(JSON.stringify(v), "utf8");

/** The longest text a JSON number between `min` and `max` can print as. */
const numberBytes = (s) =>
  Number.isFinite(s.minimum) &&
  Number.isFinite(s.maximum) &&
  Number.isInteger(s.minimum) &&
  Number.isInteger(s.maximum) &&
  s.type === "integer"
    ? Math.max(String(s.minimum).length, String(s.maximum).length)
    : NUMBER_TEXT;

/** The bytes one character of `cls` (a character-class body or a single atom) can encode as inside a JSON string. */
function charBytes(cls) {
  if (cls === ".") {
    return 6;
  }
  if (cls.startsWith("^")) {
    return 6;
  }
  // An escape class or literal: \d \w are ASCII; \s and anything else may be a control or non-ASCII character.
  const body = cls
    .replace(/\\[dw]/g, "a")
    .replace(/\\[-.\\^$*+?()[\]{}|/]/g, (m) => (m === "\\\\" ? "\\" : m[1]));
  if (/\\/.test(body)) {
    return 6;
  }
  let max = 1;
  for (const ch of body) {
    const c = ch.codePointAt(0);
    if (c < 0x20 || c > 0x7e) {
      return 6;
    }
    if (ch === '"' || ch === "\\") {
      max = 2;
    }
  }
  return max;
}

/**
 * The most JSON-string bytes (excluding quotes) an instance of the anchored `pattern` can encode as,
 * or null when the pattern repeats without bound or uses a construct this reader does not bound.
 */
export function patternBytes(pattern) {
  if (!pattern.startsWith("^") || !pattern.endsWith("$") || pattern.endsWith("\\$")) {
    return null;
  }
  const src = pattern.slice(1, -1);
  let i = 0;
  const atom = () => {
    const c = src[i];
    if (c === "(") {
      i += src.startsWith("(?:", i) ? 3 : 1;
      const alts = [seq()];
      while (src[i] === "|") {
        i += 1;
        alts.push(seq());
      }
      if (src[i] !== ")") {
        throw new Error("group");
      }
      i += 1;
      return alts.includes(null) ? null : Math.max(...alts);
    }
    if (c === "[") {
      let j = i + 1;
      if (src[j] === "^") {
        j += 1;
      }
      if (src[j] === "]") {
        j += 1;
      }
      while (j < src.length && src[j] !== "]") {
        j += src[j] === "\\" ? 2 : 1;
      }
      const cls = src.slice(i + 1, j);
      i = j + 1;
      return charBytes(cls);
    }
    if (c === "\\") {
      const esc = src.slice(i, i + 2);
      if (/^\\[1-9k]$/.test(esc)) {
        throw new Error("backreference");
      }
      i += 2;
      return charBytes(esc);
    }
    if ("^$|)*+?{".includes(c)) {
      throw new Error("token");
    }
    i += 1;
    return charBytes(c);
  };
  const quantified = () => {
    const one = atom();
    const q = src[i];
    if (q === "*" || q === "+") {
      return ((i += 1), null);
    }
    if (q === "?") {
      return ((i += 1), one);
    }
    if (q === "{") {
      const m = /^\{(\d+)(,(\d*))?\}/.exec(src.slice(i));
      if (!m) {
        throw new Error("quantifier");
      }
      i += m[0].length;
      if (m[2] !== undefined && m[3] === "") {
        return null;
      }
      const n = Number(m[3] ?? m[1]);
      return one === null ? null : one * n;
    }
    return one;
  };
  function seq() {
    let total = 0;
    while (i < src.length && src[i] !== "|" && src[i] !== ")") {
      const b = quantified();
      if (b === null || total === null) {
        total = null;
      } else {
        total += b;
      }
    }
    return total;
  }
  try {
    // A top-level alternative is anchored at one end only, so it bounds nothing.
    const top = seq();
    return i === src.length ? top : null;
  } catch {
    return null;
  }
}

/** `{ bound }` in bytes for `schema` (resolving local `$ref`s against `root`), or `{ bound: null, at }`. */
export function maxEncodedBytes(schema, root = schema, at = "#", stack = []) {
  const no = (where = at) => ({ bound: null, at: where });
  if (schema === true || schema === undefined || schema === null || typeof schema !== "object") {
    return no();
  }
  if (schema === false) {
    return { bound: 0 };
  }
  if (Object.hasOwn(schema, "const")) {
    return { bound: utf8(schema.const) };
  }
  if (Array.isArray(schema.enum)) {
    return { bound: Math.max(...schema.enum.map(utf8)) };
  }
  if (typeof schema.$ref === "string") {
    if (stack.includes(schema.$ref)) {
      return no();
    }
    // A pointer, or (T55) the factored form's (ADR-057) bare name of an embedded resource: the `$defs` member whose `$id` it is.
    const target = schema.$ref.startsWith("#/")
      ? schema.$ref
          .slice(2)
          .split("/")
          .reduce((o, k) => o?.[k.replaceAll("~1", "/").replaceAll("~0", "~")], root)
      : Object.values(root?.$defs ?? {}).find((d) => d?.$id === schema.$ref);
    return maxEncodedBytes(target, root, schema.$ref, [...stack, schema.$ref]);
  }
  const branches = schema.anyOf ?? schema.oneOf;
  if (Array.isArray(branches)) {
    let max = 0;
    for (const [k, b] of branches.entries()) {
      const r = maxEncodedBytes(b, root, `${at}/${schema.anyOf ? "anyOf" : "oneOf"}/${k}`, stack);
      if (r.bound === null) {
        return r;
      }
      max = Math.max(max, r.bound);
    }
    return { bound: max };
  }
  if (Array.isArray(schema.allOf)) {
    const bounded = schema.allOf
      .map((b, k) => maxEncodedBytes(b, root, `${at}/allOf/${k}`, stack))
      .filter((r) => r.bound !== null);
    return bounded.length ? { bound: Math.min(...bounded.map((r) => r.bound)) } : no();
  }
  switch (schema.type) {
    case "null":
      return { bound: 4 };
    case "boolean":
      return { bound: 5 };
    case "integer":
    case "number":
      return { bound: numberBytes(schema) };
    case "string": {
      const byLength = Number.isInteger(schema.maxLength) ? 6 * schema.maxLength : null;
      const byPattern = typeof schema.pattern === "string" ? patternBytes(schema.pattern) : null;
      const inner =
        byLength === null
          ? byPattern
          : byPattern === null
            ? byLength
            : Math.min(byLength, byPattern);
      return inner === null ? no() : { bound: inner + 2 };
    }
    case "array": {
      if (!Number.isInteger(schema.maxItems)) {
        return no();
      }
      if (schema.maxItems === 0) {
        return { bound: 2 };
      }
      const item = maxEncodedBytes(schema.items, root, `${at}/items`, stack);
      return item.bound === null
        ? item
        : { bound: 2 + schema.maxItems * item.bound + (schema.maxItems - 1) };
    }
    case "object": {
      const props = Object.entries(schema.properties ?? {});
      let total = 2 + Math.max(0, props.length - 1);
      for (const [key, value] of props) {
        const r = maxEncodedBytes(value, root, `${at}/properties/${key}`, stack);
        if (r.bound === null) {
          return r;
        }
        total += utf8(key) + 1 + r.bound;
      }
      const patterns = Object.entries(schema.patternProperties ?? {});
      if (patterns.length) {
        if (!Number.isInteger(schema.maxProperties) || props.length) {
          return no(`${at}/patternProperties`);
        }
        let entry = 0;
        for (const [key, value] of patterns) {
          const k = patternBytes(key);
          const r = maxEncodedBytes(value, root, `${at}/patternProperties/${key}`, stack);
          if (k === null) {
            return no(`${at}/patternProperties`);
          }
          if (r.bound === null) {
            return r;
          }
          entry = Math.max(entry, k + 2 + 1 + r.bound);
        }
        return { bound: 2 + schema.maxProperties * entry + Math.max(0, schema.maxProperties - 1) };
      }
      if (schema.additionalProperties !== false) {
        return no(`${at}/additionalProperties`);
      }
      return { bound: total };
    }
    default:
      return no();
  }
}
