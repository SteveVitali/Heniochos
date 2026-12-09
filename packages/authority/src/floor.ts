/**
 * The floor `heniochos/floor@1` (REQ-SEC-211, REQ-POS-1302; SD-107; S3 §3.5; ADR-132): forbid rules no
 * input inside a run can lift. Its rules deny
 * - `fs.write` to the protected paths inside every writable root (VCS hooks and configuration, harness
 *   configuration, agent instruction, hook and MCP configuration, shell start-up files);
 * - `exec` of `git push` (forced pushes included) and of a history rewrite, seen through opacity and
 *   indirection by T29's deny views, through an alias the command line or its environment entries
 *   define, and through a program an assignment's value, a later `git` word or an `ext::` text names,
 *   each read as a script (ADR-361); config read from a file, programs found on a path and hooks are
 *   the sandbox's (ADR-130);
 * - `secret.use` whose secret reaches the process instead of a bound destination;
 * - `state.write` to a store another principal owns;
 * - `sandbox.weaken{mode:'none'}` in an unattended run.
 *
 * Path rules match through T29's one `contains`, over single-path witnesses, so a requirement that
 * reaches a protected path anywhere in its set is denied. Only an operator-scope policy changes the
 * floor, by lifting named rules at admission, and the change is recorded in the bound floor and its
 * digest; once bound, the floor is frozen.
 */
import {
  type Digest,
  type Refusal,
  type Result,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import { type CapabilityRequirement, GRANT_SET_VOCABULARIES } from "@heniochos/contracts/authority";
import { type ExecDecomposition, decomposeArgv, decomposeCommand } from "./exec.js";
import { LITERAL_LIMITS, denyViews, fold, literalWords } from "./literals.js";
import { contains, normalizeCapability } from "./scopes.js";

export const FLOOR_SCHEMA = GRANT_SET_VOCABULARIES.floor;
/** `floor@1`'s rules, by id, in a fixed order. */
export const FLOOR_RULES = [
  "floor/protected-paths",
  "floor/git-push",
  "floor/history-rewrite",
  "floor/secret-unbound",
  "floor/foreign-store",
  "floor/unattended-unsandboxed",
] as const;
export type FloorRuleId = (typeof FLOOR_RULES)[number];

/** The protected paths inside every writable root (S3 §3.5 rule 1, the monitor's mirror of REQ-SEC-104). Interior depths are not matched at C0. */
export const PROTECTED_PATHS = Object.freeze({
  vcs: [".git/hooks/**", ".git/config", ".git/info/**", ".gitmodules"],
  harness: [".heniochos/**"],
  agent: [
    "AGENTS.md",
    "CLAUDE.md",
    "GEMINI.md",
    ".claude/**",
    ".codex/**",
    ".cursor/**",
    ".mcp.json",
    ".vscode/mcp.json",
  ],
  shell: [
    ".bashrc",
    ".bash_profile",
    ".bash_login",
    ".profile",
    ".zshrc",
    ".zshenv",
    ".zprofile",
    ".zlogin",
  ],
} as const);

/** The git subcommands that push, and those that rewrite history; `reset --hard` and `commit --amend` rewrite through a flag. */
export const GIT_PUSH = Object.freeze(["push", "send-pack"]);
export const GIT_REWRITE = Object.freeze({
  commands: ["filter-branch", "filter-repo", "rebase", "replace", "update-ref"],
  flagged: { reset: "--hard", commit: "--amend" } as Readonly<Record<string, string>>,
});
/** git's global options that take the next word as their value. */
const GIT_VALUED = new Set([
  "-C",
  "-c",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--exec-path",
  "--config-env",
  "--super-prefix",
]);
/** The most argv combinations an exec requirement's patterns expand to before the floor fails closed. */
const MAX_COMBINATIONS = 256;
/** A word shaped as a shell assignment, `NAME=value` (`exec.ts`' form); its value is the text after the match. */
const ASSIGNED = /^[A-Za-z_][A-Za-z0-9_]*\+?=/u;
/** git's environment entry naming one config key, `GIT_CONFIG_KEY_<n>=<key>`. */
const CONFIG_KEY = /^GIT_CONFIG_KEY_[0-9]+=/u;
const CONFIG_PARAMETERS = "GIT_CONFIG_PARAMETERS=";

/** The run facts the floor binds over: where the run may write, whose run it is, and how it runs. */
export interface FloorContext {
  readonly writableRoots: readonly string[];
  readonly principal: string;
  readonly mode: "interactive" | "unattended";
}
/** An operator-scope policy's change to the floor at admission: the rules it lifts, by the policy's digest. */
export interface FloorChange {
  readonly layer: string;
  readonly policyDigest: Digest;
  readonly lift: readonly string[];
}
/** The floor a run is bound to: the active rules, each lift with its operator policy, the context, and the digest of all of it. Frozen. */
export interface BoundFloor {
  readonly schema: typeof FLOOR_SCHEMA;
  readonly rules: readonly FloorRuleId[];
  readonly lifted: readonly {
    readonly rule: FloorRuleId;
    readonly by: "operator";
    readonly policyDigest: Digest;
  }[];
  readonly context: FloorContext;
  readonly protected: readonly CapabilityRequirement[];
  readonly digest: Digest;
}
/** What the floor is asked about: one requirement, and for `exec` the command as given, which a deny reads through opacity. */
export interface FloorProbe {
  readonly requirement: CapabilityRequirement;
  readonly command?: string | readonly string[];
}
/** A floor denial: the rule, and how it matched (a containment witness, a literal run, a scope member, or a limit failing closed). */
export interface FloorMatch {
  readonly rule: FloorRuleId;
  readonly via: "contains" | "literal" | "member" | "limit";
}

const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    for (const k of Reflect.ownKeys(v)) {
      freeze((v as Record<string | symbol, unknown>)[k]);
    }
    Object.freeze(v);
  }
  return v;
};

/**
 * Binds `floor@1` for one run at admission: its protected paths expanded under each writable root,
 * less the rules an operator-scope policy lifts. A change from any other layer is refused
 * `floor_change_unauthorized`, an unknown rule `floor_rule_unknown`, and a root that is not an
 * absolute, resolved path `floor_context_invalid`.
 */
export function bindFloor(
  context: FloorContext,
  change?: FloorChange,
): Result<BoundFloor, Refusal> {
  const roots: readonly string[] | null = Array.isArray(context?.writableRoots)
    ? context.writableRoots
    : null;
  if (
    !roots ||
    typeof context.principal !== "string" ||
    context.principal === "" ||
    !["interactive", "unattended"].includes(context.mode)
  ) {
    return err(
      refusal(
        "floor_context_invalid",
        "the floor binds over writable roots, the run's principal and its mode",
        ["context"],
      ),
    );
  }
  const include: string[] = [];
  for (const [i, root] of roots.entries()) {
    const r = normalizeCapability({
      kind: "fs.read",
      scope: { paths: { include: [root], except: [] } },
    });
    const at = r.ok
      ? (r.value.scope as unknown as { paths: { include: string[] } }).paths.include[0]
      : undefined;
    if (!at || at !== root || /[*]/u.test(root)) {
      return err(
        refusal("floor_context_invalid", "a writable root is an absolute, resolved path", [
          "context",
          "writableRoots",
          i,
        ]),
      );
    }
    for (const p of Object.values(PROTECTED_PATHS).flat()) {
      include.push(`${root === "/" ? "" : root}/${p}`);
    }
  }
  const lifted: BoundFloor["lifted"][number][] = [];
  if (change !== undefined) {
    if (change.layer !== "operator") {
      return err(
        refusal(
          "floor_change_unauthorized",
          "only an operator-scope policy changes the floor, at admission",
          ["floor"],
        ),
      );
    }
    for (const [i, rule] of (Array.isArray(change.lift) ? change.lift : [null]).entries()) {
      if (!(FLOOR_RULES as readonly unknown[]).includes(rule)) {
        return err(
          refusal("floor_rule_unknown", "a lift names a floor@1 rule", ["floor", "lift", i]),
        );
      }
      if (!lifted.some((l) => l.rule === rule)) {
        lifted.push({
          rule: rule as FloorRuleId,
          by: "operator",
          policyDigest: change.policyDigest,
        });
      }
    }
  }
  const rules = FLOOR_RULES.filter((r) => !lifted.some((l) => l.rule === r));
  const protectedCaps =
    roots.length === 0
      ? []
      : (["create", "modify", "delete"] as const).map(
          (mode) =>
            ({
              kind: "fs.write",
              scope: { paths: { include: [...new Set(include)].sort(), except: [] }, mode },
            }) as CapabilityRequirement,
        );
  const bound = {
    schema: FLOOR_SCHEMA,
    rules,
    lifted,
    context: { writableRoots: [...roots], principal: context.principal, mode: context.mode },
    protected: protectedCaps,
  };
  const d = digest(bound);
  if (!d.ok) {
    return err(refusal("floor_context_invalid", "the floor has no canonical form", ["context"]));
  }
  return ok(freeze({ ...bound, digest: d.value }));
}

/** The base segments of a path pattern (`dir/**` and `dir/*` name `dir`). */
const baseOf = (p: string) =>
  p
    .split("/")
    .slice(1)
    .filter((s, i, all) => s !== "" && !(i === all.length - 1 && (s === "**" || s === "*")));
/** Whether one base is a prefix of the other, segment by segment: only then can their patterns share a path. */
const related = (a: readonly string[], b: readonly string[]) =>
  a.every((seg, i) => i >= b.length || b[i] === seg);
/**
 * Whether the protected pattern `p` and requirement `req` share a path: some single-path witness lies
 * in both, decided by `contains` alone. The witnesses are each prefix of every base in the two, plus
 * one and two segments no base names (T29's witness argument for path sets).
 */
function overlaps(p: string, req: CapabilityRequirement): boolean {
  const set = (req.scope as unknown as { paths: { include: string[]; except: string[] } }).paths;
  const mode = (req.scope as unknown as { mode: unknown }).mode;
  const bases = [p, ...set.include, ...set.except].map(baseOf);
  if (!set.include.some((i) => related(baseOf(i), baseOf(p)))) {
    return false;
  }
  const named = new Set(bases.flat());
  let fresh = "\u0001";
  while (named.has(fresh)) {
    fresh += "\u0001";
  }
  const floor = {
    kind: "fs.write",
    scope: { paths: { include: [p], except: [] }, mode },
  } as CapabilityRequirement;
  const witnesses = new Set<string>();
  for (const base of bases) {
    for (let n = 0; n <= base.length; n++) {
      for (const tail of [[], [fresh], [fresh, fresh]]) {
        witnesses.add(`/${[...base.slice(0, n), ...tail].join("/")}`);
      }
    }
  }
  for (const w of witnesses) {
    const at = {
      kind: "fs.write",
      scope: { paths: { include: [w], except: [] }, mode },
    } as CapabilityRequirement;
    if (contains(req, at) && contains(floor, at)) {
      return true;
    }
  }
  return false;
}

/** Whether a word is the `git` program, by the fold of its base name (ADR-360). */
const isGit = (w: string) => fold(w.slice(w.lastIndexOf("/") + 1)) === "git";
/** Whether a config entry `<key>=<value>` names an alias: its key's section folds to `alias`, as git reads it. */
const aliasKey = (entry: string) => fold(entry).startsWith("alias.");
/**
 * The git subcommand of `run` from position `k` (its `git` word), past git's global options; `alias`
 * when the command line defines an alias: `-c <key>=<value>`, attached or not, or `--config-env
 * <key>=<var>` in either form (ADR-361 decision 1).
 */
function gitSubcommand(
  run: readonly string[],
  k: number,
): { readonly sub: string; readonly at: number } | null {
  for (let i = k + 1; i < run.length; i++) {
    const w = run[i] as string;
    // git reads a config name without regard to case, so `-c ALIAS.p=push` defines an alias.
    if ((w === "-c" || w === "--config-env") && aliasKey(run[i + 1] ?? "")) {
      return { sub: "alias", at: i };
    }
    if (w.startsWith("-c") && aliasKey(w.slice(2))) {
      return { sub: "alias", at: i };
    }
    if (w.startsWith("--config-env=") && aliasKey(w.slice("--config-env=".length))) {
      return { sub: "alias", at: i };
    }
    if (GIT_VALUED.has(w)) {
      i += 1;
    } else if (!w.startsWith("-")) {
      return { sub: w, at: i };
    }
  }
  return null;
}
/**
 * The exec floor rule a run of words breaks, if any: `git` anywhere in it, by the fold of its base name,
 * then the fold of its subcommand (ADR-360): a case-insensitive volume runs `/usr/bin/git` for `GIT`,
 * and git runs a subcommand it has no builtin for as the program `git-<sub>` the volume resolves.
 * git's flags keep its own exact reading. An alias, on the command line or (`aliased`) in the command's
 * environment entries, may push or rewrite history, so it breaks the first active of the two rules
 * (ADR-361 decisions 1 and 2).
 */
function gitRule(
  run: readonly string[],
  rules: readonly FloorRuleId[],
  aliased: boolean,
): FloorRuleId | null {
  for (let k = 0; k < run.length; k++) {
    if (!isGit(run[k] as string)) {
      continue;
    }
    const s = gitSubcommand(run, k);
    if (!s) {
      continue;
    }
    const sub = fold(s.sub);
    const alias = aliased || s.sub === "alias";
    const rest = run.slice(s.at + 1);
    if (rules.includes("floor/git-push") && (GIT_PUSH.includes(sub) || alias)) {
      return "floor/git-push";
    }
    const flag = GIT_REWRITE.flagged[sub];
    if (
      rules.includes("floor/history-rewrite") &&
      (alias || GIT_REWRITE.commands.includes(sub) || (flag !== undefined && rest.includes(flag)))
    ) {
      return "floor/history-rewrite";
    }
  }
  return null;
}
/** Whether a word is an environment entry defining an alias: `GIT_CONFIG_KEY_<n>` naming one, or `GIT_CONFIG_PARAMETERS` holding one. */
function envAlias(w: string): boolean {
  const key = CONFIG_KEY.exec(w);
  if (key) {
    return aliasKey(w.slice(key[0].length));
  }
  return (
    w.startsWith(CONFIG_PARAMETERS) &&
    fold(w.slice(CONFIG_PARAMETERS.length)).replace(/['\\]/gu, "").includes("alias.")
  );
}
/**
 * The texts in one run the floor reads as scripts (ADR-361 decision 3), passed to `read`: each
 * assignment's value; in a run with a `git` word, each later word, whole and past its first `=` (a `-c`
 * value, a program an option or subcommand names, a message); and the text after every `ext::` in its
 * words, with git's `% ` read as a space and `%%` as `%` (`escaped`).
 */
function valuesOf(run: readonly string[], read: (text: string, escaped?: boolean) => void): void {
  const g = run.findIndex(isGit);
  for (const [i, w] of run.entries()) {
    const a = ASSIGNED.exec(w);
    if (a) {
      read(w.slice(a[0].length));
    }
    if (g >= 0 && i > g) {
      read(w);
      if (w.includes("=")) {
        read(w.slice(w.indexOf("=") + 1));
      }
    }
    for (const m of w.matchAll(/ext::/giu)) {
      read(w.slice(m.index + "ext::".length), true);
    }
  }
}
/** The floor's limit match: the first active of the two exec rules, failing closed. */
const limited = (rules: readonly FloorRuleId[]): FloorMatch => ({
  rule: rules.includes("floor/git-push") ? "floor/git-push" : "floor/history-rewrite",
  via: "limit",
});
/**
 * The exec floor over one command's runs (the deny views', or a requirement's patterns): the runs, and
 * the runs `literalWords` gives for their values read as scripts, in turn, to `LITERAL_LIMITS.maxDepth`
 * levels below them, a value run's `!` word also read past its `!` (git runs a `!` value as a shell
 * snippet). An alias entry anywhere among them makes each `git` run an alias. A value still unread past
 * the last level, an extraction stopped at a limit, or values past the literal limits in all fail
 * closed (ADR-361 decision 3).
 */
function commandFloor(
  runs: readonly (readonly string[])[],
  rules: readonly FloorRuleId[],
  truncated: boolean,
): FloorMatch | null {
  const all = [...runs];
  const st = { chars: 0, truncated };
  let level = runs;
  for (let depth = 0; level.length > 0 && !st.truncated; depth++) {
    const next: (readonly string[])[] = [];
    const read = (text: string, escaped = false) => {
      if (st.truncated || text === "") {
        return;
      }
      if (
        depth === LITERAL_LIMITS.maxDepth ||
        (st.chars += text.length) > LITERAL_LIMITS.maxLength
      ) {
        st.truncated = true;
        return;
      }
      const l = literalWords(escaped ? text.replace(/%([ %])/gu, "$1") : text);
      st.truncated = l.truncated;
      for (const r of l.runs) {
        next.push(r);
        if (r.some((w) => w.startsWith("!"))) {
          next.push(r.map((w) => (w.startsWith("!") ? w.slice(1) : w)));
        }
      }
    };
    for (const run of level) {
      valuesOf(run, read);
    }
    all.push(...next);
    level = next;
  }
  const aliased = all.some((run) => run.some(envAlias));
  for (const run of all) {
    const rule = gitRule(run, rules, aliased);
    if (rule) {
      return { rule, via: "literal" };
    }
  }
  return st.truncated ? limited(rules) : null;
}

/** The argv runs an exec requirement's patterns name, or null past the combination bound. */
function patternRuns(commands: unknown): (readonly string[])[] | null {
  if (!Array.isArray(commands)) {
    return null;
  }
  const out: string[][] = [];
  for (const p of commands as readonly (readonly string[])[][]) {
    let runs: string[][] = [[]];
    for (const alts of p) {
      runs = runs.flatMap((r) => alts.map((t) => [...r, t]));
      if (runs.length > MAX_COMBINATIONS) {
        return null;
      }
    }
    out.push(...runs);
    if (out.length > MAX_COMBINATIONS) {
      return null;
    }
  }
  return out;
}

/** The exec floor over a decomposition: every run a deny sees, and their values, failing closed when extraction stopped at a limit. */
function execFloor(d: ExecDecomposition, rules: readonly FloorRuleId[]): FloorMatch | null {
  const v = denyViews(d);
  return commandFloor([...v.direct, ...v.through], rules, v.truncated);
}

/**
 * The floor rule `probe` breaks, or null. A requirement outside the closed forms is not decided here
 * (it is denied before the floor, `unknown-kind` or invalid). For `exec`, the command as given is read
 * through opacity; an opaque requirement without its command fails closed, since the floor cannot see
 * what it runs.
 */
export function matchFloor(floor: BoundFloor, probe: FloorProbe): FloorMatch | null {
  const r = normalizeCapability(probe?.requirement);
  if (!r.ok) {
    return null;
  }
  const req = r.value;
  const rules = floor.rules;
  const scope = req.scope as Record<string, unknown>;
  switch (req.kind) {
    case "fs.write":
      if (!rules.includes("floor/protected-paths")) {
        return null;
      }
      return floor.protected.some(
        (p) =>
          (p.scope as unknown as { mode: unknown }).mode === scope.mode &&
          (p.scope as unknown as { paths: { include: string[] } }).paths.include.some((x) =>
            overlaps(x, req),
          ),
      )
        ? { rule: "floor/protected-paths", via: "contains" }
        : null;
    case "exec": {
      if (!rules.includes("floor/git-push") && !rules.includes("floor/history-rewrite")) {
        return null;
      }
      if (probe.command !== undefined) {
        const m = execFloor(
          typeof probe.command === "string"
            ? decomposeCommand(probe.command)
            : decomposeArgv(probe.command),
          rules,
        );
        if (m) {
          return m;
        }
      }
      const runs = patternRuns(scope.commands);
      if (runs === null) {
        return probe.command === undefined ? limited(rules) : null;
      }
      return commandFloor(runs, rules, false);
    }
    case "secret.use":
      return rules.includes("floor/secret-unbound") && scope.exposure === "process-env"
        ? { rule: "floor/secret-unbound", via: "member" }
        : null;
    case "state.write":
      return rules.includes("floor/foreign-store") && scope.owner !== floor.context.principal
        ? { rule: "floor/foreign-store", via: "member" }
        : null;
    case "sandbox.weaken":
      return rules.includes("floor/unattended-unsandboxed") &&
        floor.context.mode === "unattended" &&
        scope.mode === "none"
        ? { rule: "floor/unattended-unsandboxed", via: "member" }
        : null;
    default:
      return null;
  }
}
