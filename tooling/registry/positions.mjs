// Structural positions (T56a; ADR-207): a kind's closed list of body positions whose policy-derived
// scope member the ledger's content-field name check skips (REQ-RUN-223 read with REQ-SEC-223). Each is
// a JSON Pointer (RFC 6901) to the colliding member itself, with `*` as its only wildcard, for one array
// index. Only REQ-SEC-223's six authority kinds may state a list. Each pointer must resolve in at least
// one committed body version (ADR-306), in at least one branch, and wherever it resolves, to a path set
// held in the `scope` of a branch whose `kind` is a `capability@2` kind. No segment may be a declared
// content slot.

/** REQ-SEC-223's six kinds, by exact name (S3:1463); a tooling test holds this copy equal to contracts' `AUTHORITY_EVENT_KINDS`. */
export const AUTHORITY_EVENT_KINDS = [
  "authority.grants.bound",
  "authority.decision.recorded",
  "authority.approval.requested",
  "authority.approval.resolved",
  "authority.grant.issued",
  "authority.grant.revoked",
];
/** A path set's entry pattern (`pathPattern` in packages/contracts/src/sources/authority.ts); a tooling test holds it equal to the committed capability schema. */
export const PATH_PATTERN = "^/(?:[^/\\u0000*]+/)*(?:[^/\\u0000*]+|\\*\\*|\\*)?$";

/** The unescaped reference tokens of `pointer`, or null when it is malformed: not a string, empty (the whole body), without a leading `/`, with an empty token, or with a `~` not followed by 0 or 1. */
export function parsePosition(pointer) {
  if (typeof pointer !== "string" || !/^(?:\/(?:[^~/]|~[01])+)+$/.test(pointer)) {
    return null;
  }
  return pointer
    .slice(1)
    .split("/")
    .map((t) => t.replaceAll("~1", "/").replaceAll("~0", "~"));
}

const deref = (ref, root) =>
  ref.startsWith("#/")
    ? ref
        .slice(2)
        .split("/")
        .reduce((o, k) => o?.[k.replaceAll("~1", "/").replaceAll("~0", "~")], root)
    : Object.values(root?.$defs ?? {}).find((d) => d?.$id === ref);
/** The concrete branches a schema node stands for: a local `$ref` resolved (a pointer, or the factored form's bare `$defs` name, ADR-057) and every `anyOf` and `oneOf` member split. */
function branches(node, root, stack = []) {
  if (node === null || typeof node !== "object") {
    return [];
  }
  if (typeof node.$ref === "string") {
    return stack.includes(node.$ref)
      ? []
      : branches(deref(node.$ref, root), root, [...stack, node.$ref]);
  }
  const alts = [...(node.anyOf ?? []), ...(node.oneOf ?? [])];
  return alts.length ? alts.flatMap((b) => branches(b, root, stack)) : [node];
}
/** Every place `tokens` lands in `schema`: the member's schema and the trail of { token, from } steps that reached it, through `properties` and `items` only. */
function land(schema, tokens) {
  let at = branches(schema, schema).map((node) => ({ node, trail: [] }));
  for (const token of tokens) {
    at = at.flatMap(({ node, trail }) => {
      const child =
        token === "*"
          ? node.type === "array"
            ? node.items
            : undefined
          : node.type === "object" && node.properties && Object.hasOwn(node.properties, token)
            ? node.properties[token]
            : undefined;
      return branches(child, schema).map((c) => ({
        node: c,
        trail: [...trail, { token, from: node }],
      }));
    });
  }
  return at;
}
const only = (node, root) => ((b) => (b.length === 1 ? b[0] : null))(branches(node, root));
const isPathArray = (node, root) =>
  ((a) =>
    a?.type === "array" &&
    ((i) => i?.type === "string" && i.pattern === PATH_PATTERN)(only(a.items, root)))(
    only(node, root),
  );
/** A path set: an object of exactly `include` and `except`, both required, each an array of path-pattern strings. */
const isPathSet = (n, root) =>
  n.type === "object" &&
  n.additionalProperties === false &&
  Object.keys(n.properties ?? {})
    .sort()
    .join() === "except,include" &&
  ["include", "except"].every(
    (k) => (n.required ?? []).includes(k) && isPathArray(n.properties[k], root),
  );
/** The `byKind` form: the branch's own `kind` is one constant of `capability@2`. A `kind` that is a union of kinds beside an `anyScope` (S3's `Grant`) is not, and extends this resolver under its own ADR. */
const kindOf = (branch, root, kinds) => kinds.includes(only(branch.properties?.kind, root)?.const);

/**
 * The typed failure for one kind-fields entry's `structuralPositions`, or null when the list holds.
 * `schemas` are the entry's committed body schemas ({ id, schema }, one per version), the entry's
 * `contentSlots` its slots, and `kinds` the `capability@2` kinds of the committed `capability-kind@1` schema.
 */
export function checkStructuralPositions(entry, schemas, kinds) {
  const list = entry.structuralPositions;
  if (!AUTHORITY_EVENT_KINDS.includes(entry.kind)) {
    return "structural-positions-kind";
  }
  if (!Array.isArray(list) || list.length === 0) {
    return "structural-positions-invalid";
  }
  const seen = new Set();
  for (const pointer of list) {
    const tokens = parsePosition(pointer);
    if (!tokens) {
      return `structural-position-malformed ${JSON.stringify(pointer)}`;
    }
    if (seen.has(pointer)) {
      return `structural-position-duplicate ${pointer}`;
    }
    seen.add(pointer);
    if (tokens.some((t) => (entry.contentSlots ?? []).includes(t))) {
      return `structural-position-slot ${pointer}`;
    }
    // At least one committed version (ADR-306, amending ADR-207's every version): an additive revision's
    // new member cannot exist in the frozen earlier body. Wherever the pointer lands, the checks below hold.
    if (schemas.every(({ schema }) => land(schema, tokens).length === 0)) {
      return `structural-position-unresolved ${pointer} ${schemas.map((s) => s.id).join(",")}`;
    }
    for (const { id, schema } of schemas) {
      const landed = land(schema, tokens);
      for (const { node, trail } of landed) {
        const [owner, parent] = [trail.at(-2), trail.at(-1)];
        if (
          !owner ||
          owner.token !== "scope" ||
          parent.token === "*" ||
          !kindOf(owner.from, schema, kinds)
        ) {
          return `structural-position-not-scope ${pointer} ${id}`;
        }
        if (!isPathSet(node, schema)) {
          return `structural-position-not-path-set ${pointer} ${id}`;
        }
      }
    }
  }
  return null;
}
