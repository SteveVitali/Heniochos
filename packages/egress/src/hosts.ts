/**
 * Hosts and resolved addresses (SD-099; ADR-181; REQ-SEC-417; S4 §4.3 matching rules 1 and 3).
 * A host is canonical or refused, never converted: lower-case LDH labels with no trailing dot (so
 * non-ASCII is refused), a dotted-quad IPv4 address without leading zeros, or a bracketed IPv6
 * literal in RFC 5952's form. A rule host is such a host or an explicit `*.domain` of two or more
 * labels. Containment is ADR-129's: a wildcard holds every depth below its domain but never the
 * domain itself, an IP literal is never under a wildcard and matches only by its literal grant, and
 * the port must be equal (held equal to `authority`'s `contains` by testkit's `HOST_VECTORS`).
 */
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;

export type CanonicalHost =
  | { readonly kind: "name"; readonly host: string }
  | { readonly kind: "ip"; readonly host: string; readonly bytes: readonly number[] };

function v4(s: string): [number, number, number, number] | null {
  const p = s.split(".");
  return p.length === 4 && p.every((x) => /^(?:0|[1-9][0-9]{0,2})$/u.test(x) && Number(x) <= 255)
    ? (p.map(Number) as [number, number, number, number]) // four parts, each checked above
    : null;
}
/** The 16 bytes of an IPv6 text (lower-case hex groups, `::` and a trailing dotted quad), or null. */
function v6(s: string): number[] | null {
  const halves = s.split("::");
  if (halves.length > 2) {
    return null;
  }
  const read = (h: string): number[] | null => {
    const out: number[] = [];
    for (const [i, p] of (h === "" ? [] : h.split(":")).entries()) {
      const quad = i === h.split(":").length - 1 && p.includes(".") ? v4(p) : null;
      if (quad) {
        out.push((quad[0] << 8) | quad[1], (quad[2] << 8) | quad[3]);
      } else if (/^[0-9a-f]{1,4}$/u.test(p)) {
        out.push(Number.parseInt(p, 16));
      } else {
        return null;
      }
    }
    return out;
  };
  const [head, tail] = [read(halves[0] ?? ""), halves.length === 2 ? read(halves[1] ?? "") : []];
  if (!head || !tail) {
    return null;
  }
  const fill = 8 - head.length - tail.length;
  if (halves.length === 2 ? fill < 1 : fill !== 0) {
    return null;
  }
  return [...head, ...Array<number>(fill).fill(0), ...tail].flatMap((g) => [g >> 8, g & 255]);
}
/** RFC 5952's text of 16 bytes: no leading zeros, the first longest run of two or more zero groups as `::`. */
function format6(b: readonly number[]): string {
  // A bitwise operator reads a missing byte as 0, so `?? 0` keeps every result.
  const g = Array.from({ length: 8 }, (_, i) =>
    (((b[2 * i] ?? 0) << 8) | (b[2 * i + 1] ?? 0)).toString(16),
  );
  let [at, len] = [-1, 1];
  for (let i = 0; i < 8; i++) {
    for (let j = i; j < 8 && g[j] === "0"; j++) {
      if (j - i + 1 > len) {
        [at, len] = [i, j - i + 1];
      }
    }
  }
  return at < 0 ? g.join(":") : `${g.slice(0, at).join(":")}::${g.slice(at + len).join(":")}`;
}

/** The host if it is canonical, else null (refused, never converted). */
export function canonicalHost(text: unknown): CanonicalHost | null {
  if (typeof text !== "string" || text.length < 1 || text.length > 253) {
    return null;
  }
  if (text.startsWith("[")) {
    const bytes = text.endsWith("]") ? v6(text.slice(1, -1)) : null;
    return bytes && format6(bytes) === text.slice(1, -1) ? { kind: "ip", host: text, bytes } : null;
  }
  if (/^[0-9]+$/u.test(text.split(".").at(-1) ?? "")) {
    const bytes = v4(text);
    return bytes ? { kind: "ip", host: text, bytes } : null;
  }
  return text.split(".").every((l) => LABEL.test(l)) ? { kind: "name", host: text } : null;
}

/** A rule's host: a canonical host, or an explicit `*.domain` whose domain is a canonical name of two or more labels. */
export function ruleHost(
  text: unknown,
): CanonicalHost | { readonly kind: "wildcard"; readonly domain: string } | null {
  if (typeof text !== "string" || !text.startsWith("*.")) {
    return canonicalHost(text);
  }
  const d = canonicalHost(text.slice(2));
  return d?.kind === "name" && d.host.includes(".") ? { kind: "wildcard", domain: d.host } : null;
}

/** Whether the rule's `host:port` holds the request's (ADR-129); an IP literal only when `literals` names it. */
export function hostWithin(
  rule: { readonly host: string; readonly port: number },
  request: { readonly host: string; readonly port: number },
  literals: readonly string[],
): boolean {
  const [r, q] = [ruleHost(rule.host), canonicalHost(request.host)];
  if (!r || !q || rule.port !== request.port) {
    return false;
  }
  if (r.kind === "wildcard") {
    return q.kind === "name" && q.host.endsWith(`.${r.domain}`);
  }
  return r.host === q.host && (q.kind === "name" || literals.includes(q.host));
}

/** REQ-SEC-417's resolved-address classes, which the broker refuses for any address of a host unless a literal grant names it. */
export const ADDRESS_CLASSES = [
  "loopback",
  "link-local",
  "metadata",
  "private",
  "cgnat",
  "ula",
  "own",
] as const;
export type AddressClass = (typeof ADDRESS_CLASSES)[number];
/**
 * The classes' ranges, most specific first (ADR-181 cites each): S4:616–617 names the classes, CGNAT
 * `100.64/10` and ULA `fc00::/7`; the metadata addresses are the recorded cloud IMDS ones; `own` holds
 * the unspecified "this host" addresses, and the broker adds the host's interface addresses.
 */
const RANGES: readonly (readonly [AddressClass, string, number])[] = [
  ["metadata", "169.254.169.254", 32],
  ["metadata", "100.100.100.200", 32],
  ["loopback", "127.0.0.0", 8],
  ["loopback", "::1", 128],
  ["link-local", "169.254.0.0", 16],
  ["link-local", "fe80::", 10],
  ["private", "10.0.0.0", 8],
  ["private", "172.16.0.0", 12],
  ["private", "192.168.0.0", 16],
  ["cgnat", "100.64.0.0", 10],
  ["ula", "fc00::", 7],
  ["own", "0.0.0.0", 8],
  ["own", "::", 128],
];
const bytesOf = (ip: string): number[] | null =>
  ip.includes(":") ? v6(ip.replace(/^\[|\]$/gu, "")) : v4(ip);
const inRange = (b: readonly number[], base: readonly number[], bits: number) =>
  b.length === base.length &&
  base.every((x, i) =>
    bits >= 8 * (i + 1)
      ? b[i] === x
      : bits <= 8 * i
        ? true
        : (((b[i] ?? 0) ^ x) & (0xff << (8 - (bits - 8 * i)))) === 0,
  );

/** The refused class of a resolved address (an IPv4-mapped IPv6 address is classed by its IPv4 address), `unreadable` for text that is not an address, or null. */
export function addressClass(
  address: string,
  own: readonly string[] = [],
): AddressClass | "unreadable" | null {
  let b = bytesOf(address);
  if (!b) {
    return "unreadable";
  }
  if (b.length === 16 && b.slice(0, 10).every((x) => x === 0) && b[10] === 255 && b[11] === 255) {
    b = b.slice(12);
  }
  // Every range's base is a literal address, so it always parses.
  const hit = RANGES.find(([, text, bits]) => {
    const base = bytesOf(text);
    return base !== null && inRange(b, base, bits);
  });
  if (hit) {
    return hit[0];
  }
  return own.some((o) => bytesOf(o)?.join(".") === b.join(".")) ? "own" : null;
}
/** Whether two address texts name the same address. */
export const sameAddress = (a: string, b: string): boolean =>
  bytesOf(a)?.join(".") === bytesOf(b)?.join(".") && bytesOf(a) !== null;
