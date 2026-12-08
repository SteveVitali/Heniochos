/**
 * The macOS SBPL profile generator (SD-096; ADR-216; REQ-SEC-100, -102, -104, -438, REQ-PLAT-314; the
 * mechanism of REQ-POS-408 and REQ-POS-1306, which T64 owns). It renders one placement's compiled
 * `heniochos/sandbox-profile@1` (T49's `CompiledAuthority`) into a deny-default Seatbelt profile and
 * never re-derives policy: every allow comes from the profile, the run temp or the system read-only
 * paths, and an absent member renders no allow, so it is a deny.
 * - **Reads.** The profile's read allows, the run temp and the system read-only paths. An unmatched
 *   read is denied in the box whether the profile says `ask` or `deny`: a box has no approval channel.
 * - **Writes.** The profile's write allows and the run temp; the read-only-workspace variant keeps only
 *   the run temp. The profile's write denies (REQ-SEC-104's protected set, which T49 expands under each
 *   writable root, and the bound workspace's forbids, D-T48-4) come after the allows, and Seatbelt's
 *   last matching rule wins.
 * - **Never reachable.** Both credential lists, matched without regard to case as `matchesCredentialList`
 *   reads them (the workspace list under every root the box may read or write), the Heniochos custody,
 *   keystore and secrets directories, the admission records and the backend's own state (REQ-PLAT-314),
 *   and the keychain services. Other processes are reachable only inside the same sandbox.
 * - **Network.** Outbound only to each loopback endpoint's port and each granted Unix-socket path; the
 *   system profile's one socket allowance is withdrawn, so no other socket is reachable.
 * Apple's `system.sb` (the S1 spike's base) supplies dyld, the system frameworks and the system services
 * every binary needs; it grants no file outside the system tree.
 */
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";
import type { SandboxProfile } from "@heniochos/contracts/authority";
import {
  CREDENTIAL_PATH_LISTS,
  type CredentialRoots,
  HENIOCHOS_STORES,
  fold,
} from "../credentials.js";
import type { SandboxRefusalCode } from "../refusals.js";

/** The roots the box is configured against: the credential roots, the admission records and the backend's own state. All absolute and canonical. */
export interface LocalRoots extends CredentialRoots {
  readonly home: string;
  readonly admission: string;
  readonly state: string;
}
export const PROFILE_VARIANTS = ["workspace", "read-only-workspace"] as const;
export type ProfileVariant = (typeof PROFILE_VARIANTS)[number];
export interface RenderOptions {
  readonly roots: LocalRoots;
  /** The placement's per-run temporary directory: readable and writable, outside every protected root. */
  readonly runTemp: string;
  /** `read-only-workspace` renders no workspace write (REQ-POS-1306's mechanism). */
  readonly variant?: ProfileVariant;
  readonly system?: readonly string[];
}

/** System read-only paths the C0 `fs.read` preset permits (S3:1261): the OS, its tools and libraries, and the command-line developer tools. */
export const SYSTEM_READ_PATHS = Object.freeze([
  "/System",
  "/bin",
  "/sbin",
  "/usr/bin",
  "/usr/sbin",
  "/usr/lib",
  "/usr/libexec",
  "/usr/share",
  "/Library/Apple",
  "/Library/Developer/CommandLineTools",
  "/private/etc",
  "/private/var/select",
  "/private/var/db/timezone",
]);
/** The keychain services (REQ-SEC-438): file keychains through securityd, and the data-protection keychain's services. */
export const KEYCHAIN_SERVICES = Object.freeze({
  names: ["com.apple.SecurityServer"],
  prefixes: ["com.apple.securityd", "com.apple.security."],
});
/** The one Unix socket `system.sb` allows, withdrawn so that only granted socket paths are reachable. */
const SYSTEM_SOCKET = "/private/var/run/syslog";

type PathRule = { readonly path: string; readonly match: "exact" | "subtree" };
const PRESENCE = "presence_verifier_not_admitted" satisfies SandboxRefusalCode;
const refuse = (
  code: SandboxRefusalCode,
  reason: string,
  path: readonly (string | number)[],
): Refusal => refusal(code, reason, path);
/** An absolute, normal path SBPL can quote: no empty, `.` or `..` segment, no quote, backslash or control character. */
export const plainPath = (p: unknown): p is string =>
  typeof p === "string" &&
  // eslint-disable-next-line no-control-regex -- SBPL cannot quote a control character, so the pattern refuses them
  /^\/(?:[^/\u0000-\u001f"\\\u007f]+(?:\/[^/\u0000-\u001f"\\\u007f]+)*)?$/u.test(p) &&
  !p.split("/").some((s) => s === "." || s === "..");
export const within = (path: string, root: string): boolean =>
  path === root || root === "/" || path.startsWith(`${root}/`);
const filter = (r: PathRule) =>
  r.match === "subtree" ? `(subpath "${r.path}")` : `(literal "${r.path}")`;
const subtree = (path: string): PathRule => ({ path, match: "subtree" });
const META = /[.^$*+?()[\]{}|\\]/gu;
/** A literal as a case-insensitive POSIX expression: each letter as its two-case class, so no spelling escapes on a case-sensitive volume. */
const ci = (s: string): string =>
  s.replace(META, "\\$&").replace(/[A-Za-z]/gu, (c) => `[${c.toLowerCase()}${c.toUpperCase()}]`);
/** A credential pattern as an expression after its root, with `compile`'s reading: `**\/` any leading directories, a trailing `/**` the entry and all below, `*` within one segment. */
/** The glob tokens and their SBPL expressions; any other text matches case-insensitively. */
const SBPL_GLOB_TOKENS: ReadonlyMap<string, string> = new Map([
  ["**/", "([^/]+/)*"],
  ["/**", "(/.*)?"],
  ["*", "[^/]*"],
]);
const glob = (pattern: string): string =>
  pattern
    .split(/(\*\*\/|\/\*\*$|\*)/u)
    .map((t) => SBPL_GLOB_TOKENS.get(t) ?? ci(t))
    .join("");
const regex = (root: string, rest: string) => `(regex #"^${ci(root)}/${rest}$")`;

/** The rules each list renders: the store list against the home and the Heniochos directories, the workspace list under each root the box can reach. */
function credentialFilters(roots: LocalRoots, reachable: readonly string[]): string[] {
  const stores = CREDENTIAL_PATH_LISTS["heniochos/credential-stores@1"].patterns.map((p) =>
    regex(roots.home, glob(p.replace(/^~\//u, ""))),
  );
  const own = HENIOCHOS_STORES.flatMap((s) =>
    roots.heniochos?.[s] ? [`(subpath "${roots.heniochos[s]}")`] : [],
  );
  const files = reachable.flatMap((root) =>
    CREDENTIAL_PATH_LISTS["heniochos/credential-files@1"].patterns.map((p) =>
      regex(root === "/" ? "" : root, glob(p)),
    ),
  );
  return [...stores, ...own, ...files];
}

/**
 * Renders `profile` for the box. Refuses a path it cannot quote, a weaker-mode extension (every one is
 * refused at C0), and a protected root (admission, state, custody, keystore, secrets) placed inside a
 * root the box may read or write, so that no admission state lives inside a workspace or profile.
 */
export function renderProfile(
  profile: SandboxProfile,
  options: RenderOptions,
): Result<string, Refusal> {
  const { roots, runTemp } = options;
  if (Array.isArray(profile?.extensions) && profile.extensions.length > 0) {
    return err(
      refuse(PRESENCE, "every weaker sandbox mode is refused at C0, so no extension is rendered", [
        "profile",
        "extensions",
      ]),
    );
  }
  const read = profile?.fs?.read;
  const write = profile?.fs?.write;
  const net = profile?.net;
  const variant = options.variant ?? "workspace";
  if (!(PROFILE_VARIANTS as readonly string[]).includes(variant)) {
    return err(
      refuse("invalid_params", "the variant is workspace or read-only-workspace", ["variant"]),
    );
  }
  const system = options.system ?? SYSTEM_READ_PATHS;
  const rules: [string, readonly PathRule[] | undefined][] = [
    ["read.allow", read?.allow],
    ["read.deny", read?.deny],
    ["write.allow", write?.allow],
    ["write.deny", write?.deny],
  ];
  for (const [name, list] of rules) {
    const i = (list ?? []).findIndex(
      (r) => !plainPath(r?.path) || (r.match !== "exact" && r.match !== "subtree"),
    );
    if (i >= 0) {
      return err(
        refuse(
          "invalid_params",
          `a ${name} rule is an absolute, normal path with exact or subtree match`,
          ["profile", "fs", ...name.split("."), i],
        ),
      );
    }
  }
  const protectedRoots = [
    roots.admission,
    roots.state,
    ...HENIOCHOS_STORES.flatMap((s) =>
      roots.heniochos?.[s] ? [roots.heniochos[s] as string] : [],
    ),
  ];
  const named = [roots.home, runTemp, ...protectedRoots, ...system];
  if (!named.every(plainPath)) {
    return err(
      refuse("config_invalid", "every configured root is an absolute, normal path", ["roots"]),
    );
  }
  const endpoints = net?.mode === "broker" ? net.endpoints : [];
  const ports = endpoints.flatMap((e) => (e.kind === "loopback" ? [e.port] : []));
  const sockets = endpoints.flatMap((e) => (e.kind === "unix" ? [e.path] : []));
  if (!ports.every((p) => Number.isInteger(p) && p > 0 && p < 65536) || !sockets.every(plainPath)) {
    return err(
      refuse("invalid_params", "a broker endpoint is a loopback port or an absolute socket path", [
        "profile",
        "net",
        "endpoints",
      ]),
    );
  }
  const readAllow = [...(read?.allow ?? []), subtree(runTemp)];
  const writeAllow = [...(variant === "workspace" ? (write?.allow ?? []) : []), subtree(runTemp)];
  const reachable = [...new Set([...readAllow, ...writeAllow].map((r) => r.path))];
  // Compared under the fold (ADR-360), so a root configured in another spelling is still inside.
  const inside = protectedRoots.find((p) => reachable.some((r) => within(fold(p), fold(r))));
  if (inside !== undefined) {
    return err(
      refuse(
        "config_invalid",
        "a protected root (admission state, the backend's state or a Heniochos store) lies inside a root the box may read or write",
        ["roots"],
      ),
    );
  }
  const lines = [
    "(version 1)",
    "(deny default)",
    '(import "system.sb")',
    "(allow process-exec)",
    "(allow process-fork)",
    "(allow signal (target same-sandbox))",
    "(allow process-info* (target same-sandbox))",
    `(allow file-read* ${[...system.map((p) => filter(subtree(p))), ...readAllow.map(filter)].join(" ")})`,
    `(allow file-read-metadata ${[...system, ...reachable].map((p) => `(path-ancestors "${p}")`).join(" ")})`,
    `(allow file-write* ${writeAllow.map(filter).join(" ")})`,
    ...ports.map((p) => `(allow network-outbound (remote ip "localhost:${p}"))`),
    ...sockets.map((s) => `(allow network-outbound (remote unix-socket (path-literal "${s}")))`),
    ...((read?.deny ?? []).length
      ? [`(deny file-read* ${(read?.deny ?? []).map(filter).join(" ")})`]
      : []),
    ...((write?.deny ?? []).length
      ? [`(deny file-write* ${(write?.deny ?? []).map(filter).join(" ")})`]
      : []),
    `(deny file-read* file-write* ${[...credentialFilters(roots, reachable), `(subpath "${roots.admission}")`, `(subpath "${roots.state}")`].join(" ")})`,
    `(deny network-outbound (literal "${SYSTEM_SOCKET}"))`,
    `(deny mach-lookup ${[...KEYCHAIN_SERVICES.names.map((n) => `(global-name "${n}")`), ...KEYCHAIN_SERVICES.prefixes.map((n) => `(global-name-prefix "${n}")`)].join(" ")})`,
  ];
  return ok(`${lines.join("\n")}\n`);
}
