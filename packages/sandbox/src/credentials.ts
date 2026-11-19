/**
 * The two credential path lists (SD-093; ADR-178; spec Appendix D.2; REQ-SEC-100, -238, -518) as
 * data: normative read forbids in every profile. `heniochos/credential-stores@1` holds home-relative
 * stores plus the Heniochos custody, keystore and secrets directories, which each composition names;
 * `heniochos/credential-files@1` holds workspace patterns. A backend expands both into its own
 * profile form; `matchesCredentialList` is the one reading of the patterns, and it matches without
 * regard to case, so a case-insensitive filesystem cannot reach a store by another spelling.
 */
import type { CREDENTIAL_LISTS } from "@heniochos/contracts/authority";

export type CredentialListId = (typeof CREDENTIAL_LISTS)[number];
/** The Heniochos directories `heniochos/credential-stores@1` names, each a forbidden subtree once a composition gives its path. */
export const HENIOCHOS_STORES = ["custody", "keystore", "secrets"] as const;

export const CREDENTIAL_PATH_LISTS = Object.freeze({
  "heniochos/credential-stores@1": Object.freeze({
    root: "home",
    patterns: Object.freeze([
      "~/.ssh/**",
      "~/.aws/**",
      "~/.gnupg/**",
      "~/.config/gcloud/**",
      "~/.azure/**",
      "~/.kube/config",
      "~/.docker/config.json",
      "~/.npmrc",
      "~/.pypirc",
      "~/.netrc",
      "~/.git-credentials",
      "~/.config/gh/**",
      "~/Library/Keychains/**",
      "~/.local/share/keyrings/**",
      "~/.password-store/**",
      "~/.claude/**",
      "~/.codex/**",
    ]),
    heniochos: HENIOCHOS_STORES,
  }),
  "heniochos/credential-files@1": Object.freeze({
    root: "workspace",
    patterns: Object.freeze([
      "**/.env",
      "**/.env.*",
      "**/.npmrc",
      "**/.pypirc",
      "**/.netrc",
      "**/.git-credentials",
      "**/*.pem",
      "**/id_*",
    ]),
  }),
} as const);

/** Where the lists are rooted: the home directory, and the Heniochos directories a composition configures (absolute paths). */
export interface CredentialRoots {
  readonly home?: string;
  readonly heniochos?: Readonly<Partial<Record<(typeof HENIOCHOS_STORES)[number], string>>>;
}

const escape = (s: string): string => s.replace(/[.+?^${}()|[\]\\]/gu, "\\$&");
/** The glob tokens and their expressions; any other text is escaped. */
const GLOB_TOKENS: ReadonlyMap<string, string> = new Map([
  ["**/", "(?:[^/]+/)*"],
  ["/**", "(?:/.*)?"],
  ["*", "[^/]*"],
]);
/** One pattern as a whole-path expression: a leading double-star segment is any leading directories, a trailing one the directory and all below, and a single star stays within one segment. A workspace manifest's own exclusions read the same way. */
export const compile = (pattern: string): RegExp =>
  new RegExp(
    `^${pattern
      .split(/(\*\*\/|\/\*\*$|\*)/u)
      .map((t) => GLOB_TOKENS.get(t) ?? escape(t))
      .join("")}$`,
    "iu",
  );
const COMPILED = new Map(
  Object.values(CREDENTIAL_PATH_LISTS).flatMap((l) =>
    l.patterns.map((p) => [p, compile(p)] as const),
  ),
);
const under = (path: string, dir: string): boolean =>
  path.toLowerCase() === dir.toLowerCase() ||
  path.toLowerCase().startsWith(`${dir.toLowerCase().replace(/\/$/u, "")}/`);
/** The path with empty and `.` segments dropped and each `..` resolved, never above the root, so no other spelling of a path escapes its pattern. */
export const normal = (path: string): string => {
  const out: string[] = [];
  for (const s of path.split("/")) {
    if (s === "..") {
      out.pop();
    } else if (s !== "" && s !== ".") {
      out.push(s);
    }
  }
  return `${path.startsWith("/") ? "/" : ""}${out.join("/")}`;
};

/**
 * Whether `path` falls under `list`, read after `normal`. A workspace pattern reads a workspace-relative
 * path; a store pattern reads an absolute path against `roots.home`, and the Heniochos directories
 * against their configured paths. With a root it needs absent, a store pattern matches nothing.
 */
export function matchesCredentialList(
  list: CredentialListId,
  path: string,
  roots: CredentialRoots = {},
): boolean {
  const p = normal(path);
  if (list === "heniochos/credential-files@1") {
    return CREDENTIAL_PATH_LISTS[list].patterns.some(
      (x) => COMPILED.get(x)?.test(p.replace(/^\//u, "")) === true,
    );
  }
  if (
    HENIOCHOS_STORES.some(
      (s) =>
        typeof roots.heniochos?.[s] === "string" && under(p, normal(roots.heniochos[s] as string)),
    )
  ) {
    return true;
  }
  const home = typeof roots.home === "string" ? normal(roots.home) : "";
  if (home.length < 2 || !under(p, home) || p.length === home.length) {
    return false;
  }
  return CREDENTIAL_PATH_LISTS[list].patterns.some(
    (x) => COMPILED.get(x)?.test(`~${p.slice(home.length)}`) === true,
  );
}
