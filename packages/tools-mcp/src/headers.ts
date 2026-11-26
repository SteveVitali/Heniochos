/**
 * The per-tool header-annotation check (REQ-KRN-441; K3 §3.9, §7.5; SEP-2243). A listed tool whose
 * `x-mcp-header` declarations break the rules is excluded on its own and named on
 * `tools.mcp.connected`, and the server's other tools stay. The library applies its check only on a
 * modern non-stdio connection, so the client applies the same rules on stdio. The rules are the
 * library's, read at `@modelcontextprotocol/client@2.4.0` dist/src-CeKsbNLO.mjs:4364–4488: a
 * declaration sits only on a property reached through a chain of `properties` (never the root and
 * never under another subschema keyword), is a non-empty RFC 9110 token, types a string, integer or
 * boolean, and is unique ignoring case.
 */
const KEY = "x-mcp-header";
const TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/u;
const TYPES = new Set(["string", "integer", "boolean"]);
const UNREACHABLE = [
  "items",
  "prefixItems",
  "contains",
  "additionalProperties",
  "unevaluatedProperties",
  "unevaluatedItems",
  "propertyNames",
  "patternProperties",
  "dependentSchemas",
  "oneOf",
  "anyOf",
  "allOf",
  "not",
  "if",
  "then",
  "else",
  "$defs",
  "definitions",
];
const NAMED = new Set(["patternProperties", "dependentSchemas", "$defs", "definitions"]);

/** Why the input schema's header annotations are invalid, or `undefined` when they are valid (or absent). */
export function headerAnnotationIssue(inputSchema: unknown): string | undefined {
  const seen = new Set<string>();
  const visit = (node: unknown, depth: number, reachable: boolean): string | undefined => {
    if (typeof node !== "object" || node === null) {
      return undefined;
    }
    const s = node as Record<string, unknown>;
    if (KEY in s) {
      const raw = s[KEY];
      if (!reachable || depth === 0) {
        return "a header annotation sits only on a property reached through properties";
      }
      if (typeof raw !== "string" || !TOKEN.test(raw)) {
        return "a header annotation is a non-empty RFC 9110 token";
      }
      if (typeof s.type !== "string" || !TYPES.has(s.type)) {
        return "a header annotation types a string, integer or boolean property";
      }
      if (seen.has(raw.toLowerCase())) {
        return "header annotations are unique ignoring case";
      }
      seen.add(raw.toLowerCase());
    }
    const props = s.properties;
    for (const child of typeof props === "object" && props !== null ? Object.values(props) : []) {
      const f = visit(child, depth + 1, reachable);
      if (f) {
        return f;
      }
    }
    for (const k of UNREACHABLE) {
      const sub = s[k];
      const branches = Array.isArray(sub)
        ? sub
        : NAMED.has(k) && typeof sub === "object" && sub !== null
          ? Object.values(sub)
          : [sub];
      for (const b of branches) {
        const f = visit(b, depth + 1, false);
        if (f) {
          return f;
        }
      }
    }
    return undefined;
  };
  return visit(inputSchema, 0, true);
}
