/**
 * The closed scope forms of `capability@2` and the one containment function (REQ-SEC-207; SD-104;
 * S3 §3.4; ADR-129). A requirement says what a call needs and a grant what a run holds, both as a
 * `(kind, scope)`, so matching a requirement against a grant and attenuating a child grant under a
 * parent are the same test: `contains(outer, inner)`, true when every effect `inner` admits is one
 * `outer` admits. It is total (any input returns a boolean, and a fault returns false) and
 * decidable (every form is finite and is compared exactly, without search).
 *
 * `normalizeCapability` admits a value only in a closed form and returns its normal form:
 * - free text is never a scope: a string where a structured form belongs, or a version range in no
 *   closed form, is refused `scope_free_text`;
 * - a regular-expression or attribute condition is C1 and refused `scope_condition_c1`;
 * - paths are absolute and resolved (no `.` or `..` segment), with their `**` and `*` forms; hosts
 *   are lower-cased with canonical IP literals and a port in range; numeric bounds are non-negative.
 */
import {
  type Refusal,
  type Result,
  RESOURCE_DIMENSIONS,
  err,
  identifierPatterns,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  CAPABILITY_KINDS,
  type CapabilityKind,
  type CapabilityRequirement,
  WEAKER_MODES,
} from "@heniochos/contracts/authority";

/** The containment rules' version, part of `monitorVersion`: a change to them changes decisions. */
export const CONTAINMENT_VERSION = "heniochos/scope-containment@1";
export const SCOPE_REFUSALS = [
  "capability_kind_unknown",
  "capability_invalid",
  "scope_free_text",
  "scope_condition_c1",
  "scope_invalid",
  "attenuation_widens",
] as const;
/** The member names of the C1 condition forms (Progent's `match`, attribute conditions); none is a C0 scope member. */
export const CONDITION_MEMBERS = [
  "match",
  "regex",
  "regexp",
  "pattern",
  "conditions",
  "when",
] as const;

type Raw = unknown;
/** A form: its check (the normal form, or why it is not one) and its containment relation over normal forms. */
interface Form {
  readonly check: (v: Raw) => Result<Raw, Fail>;
  readonly within: (outer: Raw, inner: Raw) => boolean;
  /** Absent in a grant: `constraint` leaves the member unconstrained, `resource` grants nothing, `exact` needs it absent in the requirement too. */
  readonly optional?: "constraint" | "resource" | "exact";
}
interface Fail {
  readonly code: "scope_free_text" | "scope_invalid";
  readonly reason: string;
}
const fail = (reason: string, code: Fail["code"] = "scope_invalid"): Result<never, Fail> =>
  err({ code, reason });

// ---- Safe reads: data properties of plain JSON-shaped values only ----

const MAX = Number.MAX_SAFE_INTEGER;
const isRecord = (v: Raw): v is object =>
  typeof v === "object" &&
  v !== null &&
  !Array.isArray(v) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v) as object | null);
const own = (o: object, k: string | number): Raw => {
  const d = Object.getOwnPropertyDescriptor(o, k);
  return d && "value" in d ? d.value : undefined;
};
/** The most items any list member may hold; a longer list is outside every form. */
const MAX_ITEMS = 65_536;
const listOf = (v: Raw): Raw[] | null =>
  Array.isArray(v) && Object.getPrototypeOf(v) === Array.prototype && v.length <= MAX_ITEMS
    ? Array.from({ length: v.length }, (_, i) => own(v, i))
    : null;
/** The most values one capability may hold, counted as visited; a larger or cyclic value is outside every form. */
const MAX_NODES = 100_000;
function bounded(v: Raw): boolean {
  const stack: Raw[] = [v];
  for (let n = 1; stack.length > 0; n++) {
    const x = stack.pop();
    if (n > MAX_NODES || (Array.isArray(x) && x.length > MAX_ITEMS)) {
      return false;
    }
    if (typeof x === "object" && x !== null) {
      for (const k of Reflect.ownKeys(x)) {
        stack.push(own(x, k as string));
      }
    }
  }
  return true;
}
const textLength = (s: string) => [...s].length;
const same = (a: Raw, b: Raw) => JSON.stringify(a) === JSON.stringify(b);
const sortUnique = (xs: readonly string[]) => [...new Set(xs)].sort();

/** Checks `v` as a record with exactly these members (optional ones marked `?`), each by its form. */
function record(
  v: Raw,
  members: Readonly<Record<string, (x: Raw) => Result<Raw, Fail>>>,
): Result<Record<string, Raw>, Fail> {
  if (!isRecord(v)) {
    return fail(
      typeof v === "string" ? "a structured form is given as text" : "the value is not a record",
      typeof v === "string" ? "scope_free_text" : "scope_invalid",
    );
  }
  const keys = Reflect.ownKeys(v);
  const known = new Set(Object.keys(members).map((k) => k.replace(/\?$/u, "")));
  if (keys.some((k) => typeof k !== "string" || !known.has(k))) {
    return fail("the record has a member its form does not declare");
  }
  const out: Record<string, Raw> = {};
  for (const [spec, f] of Object.entries(members)) {
    const key = spec.replace(/\?$/u, "");
    const x = own(v, key);
    if (x === undefined) {
      if (spec.endsWith("?")) {
        continue;
      }
      return fail(`the member ${key} is missing`);
    }
    const r = f(x);
    if (!r.ok) {
      return r;
    }
    out[key] = r.value;
  }
  return ok(out);
}

// ---- Leaf forms ----

const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const SCHEMA_ID = new RegExp(identifierPatterns.schemaId, "u");
const COMPONENT = new RegExp(identifierPatterns.componentKind, "u");
const text =
  (max: number) =>
  (v: Raw): Result<string, Fail> =>
    typeof v === "string" && v.length > 0 && v.length <= 2 * max && textLength(v) <= max
      ? ok(v)
      : fail(`a name of 1 to ${max} characters`);
const matching =
  (re: RegExp, what: string) =>
  (v: Raw): Result<string, Fail> =>
    typeof v === "string" && v.length <= 1024 && re.test(v) ? ok(v) : fail(what);
const integer =
  (min: number, max: number) =>
  (v: Raw): Result<number, Fail> =>
    Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max
      ? ok(v as number)
      : fail(`an integer from ${min} to ${max}`);
const literal =
  <T>(values: readonly T[]) =>
  (v: Raw): Result<T, Fail> =>
    values.includes(v as T) ? ok(v as T) : fail(`one of ${values.join(", ")}`);
const eq: Form["within"] = (a, b) => same(a, b);
const leaf = (check: Form["check"]): Form => ({ check, within: eq });
/** An enumeration compared by membership: the requirement's value is the grant's. */
const oneOf = <T>(values: readonly T[]): Form => leaf(literal(values));
/** An enumeration ordered from least to most authority: the grant holds the requirement's position or a later one. */
const ordered = <T>(values: readonly T[]): Form => ({
  check: literal(values),
  within: (a, b) => values.indexOf(b as T) <= values.indexOf(a as T),
});

// ---- PathSet (absolute; `dir/**` a subtree, `dir/*` one level; `except` removes) ----

// eslint-disable-next-line no-control-regex -- a path refuses the NUL character, which this pattern names
const PATH = /^\/(?:[^/\u0000*]+\/)*(?:[^/\u0000*]+|\*\*|\*)?$/u;
interface PathPattern {
  readonly base: readonly string[];
  readonly kind: "exact" | "subtree" | "children";
}
function pathPattern(v: Raw): Result<string, Fail> {
  if (typeof v !== "string" || v.length > 4096 || !PATH.test(v)) {
    return fail("an absolute path, `dir/**` or `dir/*`");
  }
  const segs = v
    .split("/")
    .slice(1)
    .filter((s, i, all) => s !== "" || i < all.length - 1);
  if (segs.some((s) => s === "." || s === "..")) {
    return fail("a path is resolved first: no `.` or `..` segment");
  }
  return ok(`/${segs.join("/")}`);
}
const parsePath = (p: string): PathPattern => {
  const segs = p === "/" ? [] : p.split("/").slice(1);
  const last = segs.at(-1);
  return last === "**"
    ? { base: segs.slice(0, -1), kind: "subtree" }
    : last === "*"
      ? { base: segs.slice(0, -1), kind: "children" }
      : { base: segs, kind: "exact" };
};
const startsWith = (p: readonly string[], base: readonly string[]) =>
  base.length <= p.length && base.every((s, i) => p[i] === s);
const inPattern = (p: readonly string[], q: PathPattern) =>
  q.kind === "exact"
    ? p.length === q.base.length && startsWith(p, q.base)
    : q.kind === "subtree"
      ? startsWith(p, q.base)
      : p.length === q.base.length + 1 && startsWith(p, q.base);
const patterns = (v: Raw, min: number): Result<string[], Fail> => {
  const xs = listOf(v);
  if (!xs || xs.length < min) {
    return fail(
      typeof v === "string" ? "a path set is given as text" : "a list of path patterns",
      typeof v === "string" ? "scope_free_text" : "scope_invalid",
    );
  }
  const out: string[] = [];
  for (const x of xs) {
    const r = pathPattern(x);
    if (!r.ok) {
      return r;
    }
    out.push(r.value);
  }
  return ok(sortUnique(out));
};
const pathSetCheck = (v: Raw) =>
  record(v, { include: (x) => patterns(x, 1), except: (x) => patterns(x, 0) });
type PathSetValue = { readonly include: readonly string[]; readonly except: readonly string[] };
const inSet = (p: readonly string[], s: { include: PathPattern[]; except: PathPattern[] }) =>
  s.include.some((q) => inPattern(p, q)) && !s.except.some((q) => inPattern(p, q));
/**
 * Exact containment by witnesses: a path's membership in every pattern depends only on its longest
 * prefix `x` among the patterns' bases and on how far it reaches past `x` (0, 1, or 2 and more
 * segments), so testing `x`, `x/F` and `x/F/F` for every such prefix, with `F` a segment no base
 * names, decides inclusion.
 */
function pathSetWithin(outer: Raw, inner: Raw): boolean {
  const parse = (s: PathSetValue) => ({
    include: s.include.map(parsePath),
    except: s.except.map(parsePath),
  });
  const o = parse(outer as PathSetValue);
  const i = parse(inner as PathSetValue);
  const fresh = "\u0000";
  const prefixes = new Map<string, readonly string[]>();
  for (const q of [...o.include, ...o.except, ...i.include, ...i.except]) {
    for (let n = 0; n <= q.base.length; n++) {
      prefixes.set(q.base.slice(0, n).join("/"), q.base.slice(0, n));
    }
  }
  for (const x of prefixes.values()) {
    for (const w of [x, [...x, fresh], [...x, fresh, fresh]]) {
      if (inSet(w, i) && !inSet(w, o)) {
        return false;
      }
    }
  }
  return true;
}
const paths: Form = { check: pathSetCheck, within: pathSetWithin };
/** One path pattern (a weakening's socket), contained as the path set it names. */
const path: Form = {
  check: pathPattern,
  within: (a, b) => pathSetWithin({ include: [a], except: [] }, { include: [b], except: [] }),
};

// ---- HostPortSet (exact `host:port`, an explicit `*.domain:port`, or an IP literal) ----

const HOST =
  "(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,62})(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,62}))*|\\[[0-9A-Fa-f:.]+\\])";
const HOST_RE = new RegExp(`^${HOST}$`, "u");
const ENTRY_RE = new RegExp(`^(\\*\\.)?(${HOST}):([0-9]{1,5})$`, "u");
const ipv4 = (s: string): string | null => {
  const parts = s.split(".");
  return parts.length === 4 &&
    parts.every((p) => /^(?:0|[1-9][0-9]{0,2})$/u.test(p) && Number(p) <= 255)
    ? s
    : null;
};
/** RFC 5952's form of an IPv6 literal (lower case, no leading zeros, the longest zero run as `::`), or null. */
function ipv6(s: string): string | null {
  let groups: number[];
  const halves = s.split("::");
  if (halves.length > 2) {
    return null;
  }
  const read = (h: string): number[] | null => {
    if (h === "") {
      return [];
    }
    const out: number[] = [];
    const parts = h.split(":");
    for (const [n, p] of parts.entries()) {
      if (n === parts.length - 1 && p.includes(".")) {
        const v4 = ipv4(p);
        if (!v4) {
          return null;
        }
        const b = v4.split(".").map(Number) as [number, number, number, number];
        out.push((b[0] << 8) | b[1], (b[2] << 8) | b[3]);
      } else if (/^[0-9a-f]{1,4}$/iu.test(p)) {
        out.push(Number.parseInt(p, 16));
      } else {
        return null;
      }
    }
    return out;
  };
  const head = read(halves[0] ?? "");
  const tail = halves.length === 2 ? read(halves[1] ?? "") : [];
  if (!head || !tail) {
    return null;
  }
  if (halves.length === 2) {
    if (head.length + tail.length > 7) {
      return null;
    }
    groups = [...head, ...Array<number>(8 - head.length - tail.length).fill(0), ...tail];
  } else if (head.length === 8) {
    groups = head;
  } else {
    return null;
  }
  let best = [-1, 0];
  for (let i = 0; i < 8;) {
    let j = i;
    while (j < 8 && groups[j] === 0) {
      j++;
    }
    if (j - i > (best[1] ?? 0) && j - i >= 2) {
      best = [i, j - i];
    }
    i = j === i ? i + 1 : j;
  }
  const hex = groups.map((g) => g.toString(16));
  const [at = -1, len = 0] = best;
  return at < 0 ? hex.join(":") : `${hex.slice(0, at).join(":")}::${hex.slice(at + len).join(":")}`;
}
/** A host's normal form: lower case, a valid dotted quad when its last label is numeric, a canonical IPv6 literal in brackets. */
function hostName(v: string): Result<{ readonly host: string; readonly ip: boolean }, Fail> {
  if (v.startsWith("[")) {
    const inside = v.slice(1, -1);
    const six = inside.includes(":") ? ipv6(inside) : null;
    const four = inside.includes(":") ? null : ipv4(inside);
    return six
      ? ok({ host: `[${six}]`, ip: true })
      : four
        ? ok({ host: four, ip: true })
        : fail("an IP literal in canonical form");
  }
  if (/^[0-9]+$/u.test(v.split(".").at(-1) ?? "")) {
    return ipv4(v)
      ? ok({ host: v, ip: true })
      : fail("a numeric host is a dotted-quad IPv4 address");
  }
  return ok({ host: v.toLowerCase(), ip: false });
}
const hostOnly: Form = leaf((v) => {
  if (typeof v !== "string" || v.length > 253 || !HOST_RE.test(v)) {
    return fail("a host name or an IP literal");
  }
  const h = hostName(v);
  return h.ok ? ok(h.value.host) : h;
});
function hostEntry(v: Raw): Result<string, Fail> {
  const m = typeof v === "string" && v.length <= 262 ? ENTRY_RE.exec(v) : null;
  if (!m) {
    return fail("an exact host:port, a *.domain:port wildcard or an IP literal with its port");
  }
  const h = hostName(m[2] ?? "");
  const port = Number(m[3]);
  if (!h.ok) {
    return h;
  }
  if (h.value.ip && m[1]) {
    return fail("an IP literal takes no wildcard");
  }
  if (port < 1 || port > 65535 || String(port) !== m[3]) {
    return fail("a port from 1 to 65535, without leading zeros");
  }
  return ok(`${m[1] ?? ""}${h.value.host}:${port}`);
}
/** Whether host entry `inner` lies within entry `outer`: equal, or under its wildcard at the same port (any depth). */
function entryWithin(outer: string, inner: string): boolean {
  if (outer === inner) {
    return true;
  }
  if (!outer.startsWith("*.")) {
    return false;
  }
  const [od, op] = [outer.slice(2, outer.lastIndexOf(":")), outer.slice(outer.lastIndexOf(":"))];
  const host = inner.replace(/^\*\./u, "");
  const [ih, ip] = [host.slice(0, host.lastIndexOf(":")), host.slice(host.lastIndexOf(":"))];
  if (ip !== op || ih.startsWith("[") || ipv4(ih)) {
    return false;
  }
  return inner.startsWith("*.") ? ih === od || ih.endsWith(`.${od}`) : ih.endsWith(`.${od}`);
}
const hosts: Form = {
  check: (v) => {
    const xs = listOf(v);
    if (!xs || xs.length < 1 || new Set(xs).size !== xs.length) {
      return fail(
        typeof v === "string"
          ? "a host set is given as text"
          : "a non-empty list of distinct host entries",
        typeof v === "string" ? "scope_free_text" : "scope_invalid",
      );
    }
    const out: string[] = [];
    for (const x of xs) {
      const r = hostEntry(x);
      if (!r.ok) {
        return r;
      }
      out.push(r.value);
    }
    return ok(sortUnique(out));
  },
  within: (a, b) => (b as string[]).every((i) => (a as string[]).some((o) => entryWithin(o, i))),
};

// ---- ArgvPattern (prefix tokens with alternatives per position) or `opaque` ----

export type ArgvPattern = readonly (readonly string[])[];
export type ExecCommands = "opaque" | readonly ArgvPattern[];
function argvPattern(v: Raw): Result<ArgvPattern, Fail> {
  const positions = listOf(v);
  if (!positions || positions.length < 1) {
    return fail("a pattern of one or more positions");
  }
  const out: string[][] = [];
  for (const p of positions) {
    const alts = listOf(p);
    if (!alts || alts.length < 1 || !alts.every((t) => text(4096)(t).ok)) {
      return fail("each position lists one or more literal tokens");
    }
    out.push(sortUnique(alts as string[]));
  }
  return ok(out);
}
function checkCommands(v: Raw): Result<ExecCommands, Fail> {
  if (v === "opaque") {
    return ok("opaque");
  }
  const xs = listOf(v);
  if (!xs) {
    return fail(
      typeof v === "string"
        ? "a command is decomposed, never matched as text"
        : "a list of argv patterns or `opaque`",
      typeof v === "string" ? "scope_free_text" : "scope_invalid",
    );
  }
  const out: ArgvPattern[] = [];
  for (const x of xs) {
    const r = argvPattern(x);
    if (!r.ok) {
      return r;
    }
    if (!out.some((p) => same(p, r.value))) {
      out.push(r.value);
    }
  }
  return ok(out.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)));
}
/** Normalises an exec scope's `commands`: `opaque`, or distinct patterns, each position's alternatives sorted. A command string is free text. */
export function normalizeCommands(v: unknown): Result<ExecCommands, Refusal> {
  const r = checkCommands(v);
  return r.ok ? r : err(refusal(r.error.code, r.error.reason, ["commands"]));
}
/** Whether `argv` matches prefix pattern `p`: at least as long, and each of its first positions one of the alternatives. */
export const prefixMatches = (p: ArgvPattern, argv: readonly string[]) =>
  argv.length >= p.length && p.every((alts, i) => alts.includes(argv[i] as string));
/** Whether pattern `inner` refines `outer` (a longer prefix, fewer alternatives), so every argv `inner` matches `outer` matches. */
const refines = (outer: ArgvPattern, inner: ArgvPattern) =>
  inner.length >= outer.length &&
  outer.every((alts, i) => (inner[i] as readonly string[]).every((t) => alts.includes(t)));
/** `opaque` holds every command; an `opaque` requirement lies only in an `opaque` grant; otherwise every inner pattern refines some outer one. */
export const commandsWithin = (outer: ExecCommands, inner: ExecCommands) =>
  outer === "opaque" ||
  (inner !== "opaque" && inner.every((i) => outer.some((o) => refines(o, i))));
const commands: Form = {
  check: checkCommands,
  within: (a, b) => commandsWithin(a as ExecCommands, b as ExecCommands),
};

// ---- Names, bounds, version ranges and references ----

const names: Form = {
  check: (v) => {
    const xs = listOf(v);
    if (
      !xs ||
      xs.length < 1 ||
      new Set(xs).size !== xs.length ||
      !xs.every((x) => text(256)(x).ok)
    ) {
      return fail("a non-empty set of distinct names");
    }
    return ok(sortUnique(xs as string[]));
  },
  within: (a, b) => (b as string[]).every((x) => (a as string[]).includes(x)),
};
const name = (max: number): Form => leaf(text(max));
const id: Form = leaf(matching(ID, "an identifier"));
const digestForm: Form = leaf(matching(DIGEST, "a sha256 digest"));
/** A non-negative exact decimal, its coefficient stripped of trailing zeros. */
const bound: Form = {
  check: (v) => {
    const r = record(v, {
      coefficient: matching(/^(?:0|-?[1-9][0-9]{0,127})$/u, "an integer coefficient"),
      scale: integer(0, 18),
    });
    if (!r.ok) {
      return r;
    }
    let [c, s] = [r.value.coefficient as string, r.value.scale as number];
    if (c.startsWith("-")) {
      return fail("a bound is not negative");
    }
    while (s > 0 && c.endsWith("0") && c !== "0") {
      [c, s] = [c.slice(0, -1), s - 1];
    }
    return ok({ coefficient: c, scale: c === "0" ? 0 : s });
  },
  within: (a, b) => {
    const [o, i] = [
      a as { coefficient: string; scale: number },
      b as { coefficient: string; scale: number },
    ];
    return (
      BigInt(i.coefficient) * 10n ** BigInt(o.scale) <=
      BigInt(o.coefficient) * 10n ** BigInt(i.scale)
    );
  },
};
type Version = readonly [number, number, number];
/** A range's exclusive upper bound: `^` the next release that may break, `~` the next minor, none the next patch. */
function upperOf(op: string | undefined, v: Version): Version {
  if (op === "^") {
    if (v[0] > 0) {
      return [v[0] + 1, 0, 0];
    }
    return v[1] > 0 ? [0, v[1] + 1, 0] : [0, 0, v[2] + 1];
  }
  return op === "~" ? [v[0], v[1] + 1, 0] : [v[0], v[1], v[2] + 1];
}
const VERSION = "(0|[1-9][0-9]{0,8})\\.(0|[1-9][0-9]{0,8})\\.(0|[1-9][0-9]{0,8})";
const cmp = (a: Version, b: Version) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
/** A closed version range's half-open interval: `*`, `x.y.z`, `^x.y.z`, `~x.y.z`, `>=a` or `>=a <b`. */
function versionRange(v: Raw): Result<{ readonly lo: Version; readonly hi: Version | null }, Fail> {
  const s = typeof v === "string" ? v : "";
  const at = (m: RegExpExecArray | null, n: number): Version | null =>
    m ? [Number(m[n]), Number(m[n + 1]), Number(m[n + 2])] : null;
  if (s === "*") {
    return ok({ lo: [0, 0, 0], hi: null });
  }
  const one = at(new RegExp(`^([\\^~]?)${VERSION}$`, "u").exec(s), 2);
  if (one) {
    return ok({ lo: one, hi: upperOf(s[0], one) });
  }
  const m = new RegExp(`^>=${VERSION}(?: <${VERSION})?$`, "u").exec(s);
  const [lo, hi] = [at(m, 1), m?.[4] === undefined ? null : at(m, 4)];
  if (lo && (!hi || cmp(lo, hi) < 0)) {
    return ok({ lo, hi });
  }
  return fail(
    "a version range in a closed form: *, x.y.z, ^x.y.z, ~x.y.z, >=a or >=a <b",
    "scope_free_text",
  );
}
const versions: Form = {
  check: (v) => {
    const r = versionRange(v);
    return r.ok ? text(256)(v) : r;
  },
  within: (a, b) => {
    const [o, i] = [versionRange(a), versionRange(b)];
    if (!o.ok || !i.ok) {
      return false;
    }
    return (
      cmp(i.value.lo, o.value.lo) >= 0 &&
      (o.value.hi === null || (i.value.hi !== null && cmp(i.value.hi, o.value.hi) <= 0))
    );
  },
};
const toolRef = (v: Raw) =>
  record(v, { tool: id.check, versions: versions.check, "implDigest?": digestForm.check });
type ToolRefValue = { tool: string; versions: string; implDigest?: string };
const toolWithin = (o: ToolRefValue, i: ToolRefValue) =>
  o.tool === i.tool &&
  versions.within(o.versions, i.versions) &&
  (o.implDigest === undefined || o.implDigest === i.implDigest);
const toolRefs: Form = {
  check: (v) => {
    const xs = listOf(v);
    if (!xs) {
      return fail("a list of tool references");
    }
    const out: Raw[] = [];
    for (const x of xs) {
      const r = toolRef(x);
      if (!r.ok) {
        return r;
      }
      out.push(r.value);
    }
    return ok(out);
  },
  within: (a, b) =>
    (b as ToolRefValue[]).every((i) => (a as ToolRefValue[]).some((o) => toolWithin(o, i))),
};
const definition: Form = {
  check: (v) =>
    isRecord(v) && own(v, "kind") === "digest"
      ? record(v, { kind: literal(["digest"]), digest: digestForm.check })
      : record(v, {
          kind: literal(["component"]),
          component: matching(COMPONENT, "a component kind"),
          versions: versions.check,
        }),
  within: (a, b) => {
    const [o, i] = [a as Record<string, string>, b as Record<string, string>];
    return o.kind === "digest"
      ? same(o, i)
      : i.kind === "component" &&
          o.component === i.component &&
          versions.within(o.versions, i.versions);
  },
};
const immutable: Form = leaf((v) =>
  record(v, {
    schema: (x) => record(x, { id: matching(SCHEMA_ID, "a schema id"), digest: digestForm.check }),
    digest: digestForm.check,
  }),
);
const storeScope = (v: Raw) =>
  record(v, {
    deployment: id.check,
    tenant: id.check,
    store: id.check,
    storeEpoch: integer(0, MAX),
  });
const effect: Form = leaf((v) =>
  record(v, {
    run: (x) => record(x, { scope: storeScope, run: id.check }),
    ordinal: integer(1, MAX),
  }),
);
const store: Form = leaf((v) =>
  typeof v === "string" &&
  (["memory", "skills", "definitions", "schedules"].includes(v) ||
    /^_[a-z][a-z0-9-]{0,63}$/u.test(v))
    ? ok(v)
    : fail("a named store or an `_extension` store"),
);
/** An MCP tool name, or `*` for every tool of the server. */
const mcpTool: Form = { check: text(256), within: (a, b) => a === "*" || a === b };
const optional = (f: Form, mode: NonNullable<Form["optional"]>): Form => ({ ...f, optional: mode });

/** Each kind's scope members and their forms (S3 §3.3's table over §3.4's forms). */
const FORMS: Readonly<Record<CapabilityKind, Readonly<Record<string, Form>>>> = {
  "fs.read": { paths },
  "fs.write": { paths, mode: oneOf(["create", "modify", "delete"]) },
  exec: {
    program: name(4096),
    commands,
    cwd: paths,
    network: ordered(["none", "proxy"]),
    pty: ordered([false, true]),
  },
  "sandbox.weaken": {
    mode: oneOf(WEAKER_MODES),
    placement: oneOf(["exec", "browser", "mcp-stdio", "component-host", "hosted-participant"]),
    paths: optional(paths, "resource"),
    socket: optional(path, "resource"),
  },
  "net.fetch": { hosts, methods: names },
  "net.connect": {
    host: hostOnly,
    port: leaf(integer(1, 65535)),
    protocol: oneOf(["http", "https", "tcp"]),
    sni: optional(hostOnly, "exact"),
    origin: effect,
  },
  "net.search": { provider: id },
  browser: { origins: hosts, actions: names },
  "mcp.call": { server: id, tool: mcpTool, admitted: oneOf([false, true]) },
  "model.call": {
    purpose: name(256),
    provider: optional(id, "constraint"),
    model: optional(name(256), "constraint"),
    maxCost: optional(bound, "constraint"),
  },
  "secret.use": { name: name(256), destination: hosts, exposure: oneOf(["header", "process-env"]) },
  "principal.ask": { channel: name(256) },
  spawn: { definition, requestDigest: digestForm, carve: immutable, isolation: name(256) },
  "code.exec": { isolate: name(256), limits: immutable, bindings: toolRefs },
  "state.write": { store, owner: name(256) },
  "budget.extend": { dimension: oneOf(Object.keys(RESOURCE_DIMENSIONS)), by: bound },
};

/** Whether `v` names a C1 condition member anywhere a scope can nest one. */
const hasCondition = (v: Raw, depth = 0): boolean =>
  depth < 6 &&
  (isRecord(v)
    ? Reflect.ownKeys(v).some(
        (k) =>
          (CONDITION_MEMBERS as readonly unknown[]).includes(k) ||
          hasCondition(own(v, k as string), depth + 1),
      )
    : (listOf(v) ?? []).some((x) => hasCondition(x, depth + 1)));

/**
 * Admits `value` as a `capability@2` requirement or grant in its normal form. Refuses an unknown
 * kind (`capability_kind_unknown`), a value of another shape (`capability_invalid`), free text
 * (`scope_free_text`), a C1 condition (`scope_condition_c1`) and any other scope outside its closed
 * form (`scope_invalid`). The normal form validates against `heniochos/capability-requirement@1`.
 */
export function normalizeCapability(value: unknown): Result<CapabilityRequirement, Refusal> {
  try {
    if (!isRecord(value)) {
      return err(refusal("capability_invalid", "a capability is a record of its kind and scope"));
    }
    if (!bounded(value)) {
      return err(
        refusal("capability_invalid", "the value is larger than any capability, or cyclic"),
      );
    }
    const kind = own(value, "kind");
    if (!(CAPABILITY_KINDS as readonly unknown[]).includes(kind)) {
      return err(
        refusal(
          "capability_kind_unknown",
          "the kind is not an exact entry of heniochos/capability@2, so it is denied",
          ["kind"],
        ),
      );
    }
    if (hasCondition(value)) {
      return err(
        refusal(
          "scope_condition_c1",
          "regular-expression and attribute conditions are C1; a C0 scope has none",
          ["scope"],
        ),
      );
    }
    if (Reflect.ownKeys(value).some((k) => k !== "kind" && k !== "scope")) {
      return err(refusal("capability_invalid", "a capability has only its kind and scope"));
    }
    const forms = FORMS[kind as CapabilityKind];
    const members = Object.fromEntries(
      Object.entries(forms).map(([k, f]) => [f.optional ? `${k}?` : k, f.check]),
    );
    const scope = record(own(value, "scope"), members);
    if (!scope.ok) {
      return err(refusal(scope.error.code, scope.error.reason, ["scope"]));
    }
    return ok({ kind, scope: scope.value } as CapabilityRequirement);
  } catch {
    return err(refusal("capability_invalid", "the value could not be read as plain data"));
  }
}

/**
 * Whether `outer` contains `inner`: the same kind, and each scope member of `inner` within the same
 * member of `outer` under its form. It decides both a requirement against a grant and a child grant
 * under its parent. Any input outside the closed forms is contained in nothing and contains nothing.
 */
export function contains(outer: CapabilityRequirement, inner: CapabilityRequirement): boolean {
  try {
    const [o, i] = [normalizeCapability(outer), normalizeCapability(inner)];
    if (!o.ok || !i.ok || o.value.kind !== i.value.kind) {
      return false;
    }
    const [os, is] = [o.value.scope as Record<string, Raw>, i.value.scope as Record<string, Raw>];
    return Object.entries(FORMS[o.value.kind]).every(([k, f]) => {
      const [a, b] = [os[k], is[k]];
      if (a === undefined || b === undefined) {
        return f.optional === "constraint"
          ? a === undefined
          : f.optional === "resource"
            ? b === undefined
            : a === b;
      }
      return f.within(a, b);
    });
  } catch {
    return false;
  }
}

/** Attenuates `parent` to `child`: the child's normal form when `parent` contains it, otherwise `attenuation_widens`. A child never holds more than its parent. */
export function attenuate(
  parent: CapabilityRequirement,
  child: CapabilityRequirement,
): Result<CapabilityRequirement, Refusal> {
  const c = normalizeCapability(child);
  if (!c.ok) {
    return c;
  }
  return contains(parent, c.value)
    ? c
    : err(
        refusal("attenuation_widens", "the child scope is not contained in the parent's", [
          "scope",
        ]),
      );
}
