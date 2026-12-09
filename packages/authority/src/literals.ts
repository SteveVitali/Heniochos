/**
 * Exec rules over a decomposition (REQ-SEC-213, REQ-SEC-214, REQ-PLAT-228; SD-105; S3 §4.6 rules
 * 2–4; ADR-130). A permit or ask rule matches only when every decomposed command matches one of its
 * prefix patterns, the most restrictive verdict over the commands wins (deny, then ask, then
 * permit), and an `opaque` requirement matches only an `opaque` rule. A deny (a floor or forbid
 * rule) needs no proof of safety, so it also sees through opacity: it matches the literal words
 * extracted from an opaque script, and from a command whose first token is an interpreter or a
 * wrapper. Such a first token is never prefix-allowable without a rule that names it: a permit or
 * ask matches on exact tokens, and never unwraps a wrapper or an interpreter's script. A deny reads a
 * command's program word under `fold`, by its whole path or its base name, since a case-insensitive
 * volume runs `/usr/bin/curl` for `CURL`, and it asks `indirectionOf` about the folded first token;
 * its later words stay exact, as the program reads them (ADR-360).
 */
import {
  type JsonSchema,
  RefusedError,
  type Refusal,
  type Result,
  err,
  ok,
  refusal,
  validateConfig,
} from "@heniochos/contracts";
import { type ExecDecomposition, decomposeArgv, decomposeCommand } from "./exec.js";
import { type ArgvPattern, type ExecCommands, normalizeCommands, prefixMatches } from "./scopes.js";

/** First tokens whose arguments are code. */
export const EXEC_INTERPRETERS = Object.freeze([
  "sh",
  "bash",
  "zsh",
  "dash",
  "ksh",
  "mksh",
  "fish",
  "csh",
  "tcsh",
  "pwsh",
  "powershell",
  "python",
  "pypy",
  "node",
  "nodejs",
  "deno",
  "bun",
  "perl",
  "ruby",
  "php",
  "lua",
  "tclsh",
  "osascript",
  "awk",
  "gawk",
  "mawk",
  "nawk",
  "eval",
  "source",
  ".",
]);
/** First tokens that run another command their arguments name. */
export const EXEC_WRAPPERS = Object.freeze([
  "env",
  "sudo",
  "doas",
  "su",
  "xargs",
  "exec",
  "nohup",
  "nice",
  "ionice",
  "timeout",
  "time",
  "command",
  "builtin",
  "stdbuf",
  "chroot",
  "setsid",
  "unshare",
  "nsenter",
  "flock",
  "watch",
  "strace",
  "ltrace",
  "find",
  "parallel",
  "ssh",
  "npx",
  "pnpx",
  "bunx",
  "uvx",
  "pipx",
]);
/** Literal extraction stops past these, and a deny then fails closed. */
export const LITERAL_LIMITS = Object.freeze({
  maxLength: 1_048_576,
  maxWords: 65_536,
  maxDepth: 4,
});
export const EXEC_VERDICTS = ["permit", "ask", "deny"] as const;
export type ExecVerdict = (typeof EXEC_VERDICTS)[number];
export interface ExecRule {
  readonly commands: ExecCommands;
  readonly verdict: ExecVerdict;
}
/** A match: the winning verdict, how it matched and the rules that gave it; or the commands no rule matched. */
export type ExecRuleMatch =
  | {
      readonly kind: "matched";
      readonly verdict: ExecVerdict;
      readonly via: "prefix" | "opaque" | "literal" | "limit";
      readonly rules: readonly number[];
    }
  | { readonly kind: "unmatched"; readonly commands: readonly number[] | "opaque" };

/**
 * The fold the deny side reads a program word by (ADR-360): NFD, then lower, upper and lower case,
 * then NFD again, so each name a case-insensitive volume resolves to the same program reads alike. The
 * `sandbox` part writes the same fold for paths. Not a package export.
 */
export const fold = (s: string): string =>
  s.normalize("NFD").toLowerCase().toUpperCase().toLowerCase().normalize("NFD");
/** A word's base name: its text after the last `/`. */
const baseOf = (w: string) => w.slice(w.lastIndexOf("/") + 1);

/** Whether `token` is an interpreter or a wrapper, by its base name with any version suffix (`/usr/bin/python3.12` is `python`). */
export function indirectionOf(token: string): "interpreter" | "wrapper" | null {
  const base = token.slice(token.lastIndexOf("/") + 1);
  const name = base === "." ? base : base.replace(/[0-9]+(?:\.[0-9]+)*$/u, "");
  return EXEC_INTERPRETERS.includes(name)
    ? "interpreter"
    : EXEC_WRAPPERS.includes(name)
      ? "wrapper"
      : null;
}

const RUN_BREAK = new Set([
  "\n",
  "\r",
  ";",
  "&",
  "|",
  "(",
  ")",
  "<",
  ">",
  "`",
  "{",
  "}",
  "[",
  "]",
  ",",
]);
interface Lexed {
  readonly runs: string[][];
  words: number;
  truncated: boolean;
}

/** Lexes `s` leniently into runs of literal words, descending into every quoted string as a script of its own. */
function lex(s: string, depth: number, st: Lexed): void {
  if (s.length > LITERAL_LIMITS.maxLength) {
    st.truncated = true;
  }
  const text = s.slice(0, LITERAL_LIMITS.maxLength);
  let run: string[] = [];
  let word: string | null = null;
  const endWord = () => {
    if (word) {
      run.push(word);
      if (++st.words > LITERAL_LIMITS.maxWords) {
        st.truncated = true;
      }
    }
    word = null;
  };
  const endRun = () => {
    endWord();
    if (run.length) {
      st.runs.push(run);
    }
    run = [];
  };
  const quoted = (content: string) => {
    word = (word ?? "") + content;
    if (depth >= LITERAL_LIMITS.maxDepth) {
      st.truncated = true;
    } else {
      lex(content, depth + 1, st);
    }
  };
  let i = 0;
  while (i < text.length && !st.truncated) {
    const c = text[i] as string;
    if (RUN_BREAK.has(c)) {
      endRun();
    } else if (c === "$" || /[\s\p{Cc}\p{Cf}]/u.test(c)) {
      endWord();
    } else if (c === "\\") {
      if (text[i + 1] !== "\n" && text[i + 1] !== undefined) {
        word = (word ?? "") + text[i + 1];
      }
      i += 1;
    } else if (c === "'" || c === '"') {
      let j = i + 1;
      let content = "";
      while (j < text.length && text[j] !== c) {
        if (c === '"' && text[j] === "\\" && (text[j + 1] === '"' || text[j + 1] === "\\")) {
          j += 1;
        }
        content += text[j];
        j += 1;
      }
      quoted(content);
      i = j;
    } else {
      word = (word ?? "") + c;
    }
    i += 1;
  }
  endRun();
}

/** The runs of literal words in `script` (each quoted string also read as a script), and whether extraction stopped at a limit. Only a deny may rely on them. */
export function literalWords(script: string): {
  readonly runs: readonly (readonly string[])[];
  readonly truncated: boolean;
} {
  const st: Lexed = { runs: [], words: 0, truncated: false };
  lex(typeof script === "string" ? script : "", 0, st);
  return { runs: st.runs, truncated: st.truncated };
}

/**
 * What a deny sees (S3 §4.6 rule 3): the decomposed commands as written (`direct`), the literal runs
 * behind opacity and indirection (`through`), and whether extraction stopped at a limit, in which case
 * a deny fails closed. The `floor@1` exec rules read the same views (T30).
 */
export function denyViews(d: ExecDecomposition): {
  readonly direct: readonly (readonly string[])[];
  readonly through: readonly (readonly string[])[];
  readonly truncated: boolean;
} {
  const st: Lexed = { runs: [], words: 0, truncated: false };
  const through: (readonly string[])[] = [];
  const behind = (argv: readonly string[]) => {
    through.push(argv);
    if ((st.words += argv.length) > LITERAL_LIMITS.maxWords) {
      st.truncated = true;
    }
    for (const a of argv.slice(1)) {
      if (!st.truncated) {
        lex(a, 1, st);
      }
    }
  };
  if (d.kind === "commands") {
    for (const c of d.commands) {
      if (indirectionOf(fold(c[0] ?? "")) !== null) {
        behind(c);
      }
    }
  }
  if (d.kind === "opaque") {
    if (typeof d.source === "string") {
      lex(d.source, 0, st);
    } else {
      behind(d.source);
    }
  }
  return {
    direct: d.kind === "commands" ? d.commands : [],
    through: [...through, ...st.runs],
    truncated: st.truncated,
  };
}
/** Whether a deny's program word `alts` names `word`: the fold of its whole path or of its base name equals one alternative's fold. */
const programIs = (alts: readonly string[], word: string) => {
  const [whole, base] = [fold(word), fold(baseOf(word))];
  return alts.some((a) => fold(a) === whole || fold(a) === base);
};
/** The deny side's prefix match: the program word under the fold, each later word exact. */
const denyPrefix = (p: ArgvPattern, argv: readonly string[]) =>
  argv.length >= p.length &&
  p.every((alts, i) =>
    i === 0 ? programIs(alts, argv[0] as string) : alts.includes(argv[i] as string),
  );
/** Whether deny pattern `p` matches `run` starting at any word. */
const anywhere = (p: ArgvPattern, run: readonly string[]) => {
  for (let k = 0; k + p.length <= run.length; k++) {
    if (denyPrefix(p, run.slice(k))) {
      return true;
    }
  }
  return false;
};
const strictest = (vs: readonly ExecVerdict[]) =>
  EXEC_VERDICTS[Math.max(...vs.map((v) => EXEC_VERDICTS.indexOf(v)))] as ExecVerdict;

/** Each rule with its commands in normal form, or `exec_rule_invalid` at the first malformed one. */
function checkRules(rules: readonly ExecRule[]): Result<readonly ExecRule[], Refusal> {
  const out: ExecRule[] = [];
  const listed: readonly (Partial<ExecRule> | null)[] = Array.isArray(rules) ? rules : [null];
  for (const [n, r] of listed.entries()) {
    const commands = normalizeCommands(r?.commands);
    const verdict = r?.verdict;
    if (!commands.ok || verdict === undefined || !EXEC_VERDICTS.includes(verdict)) {
      return err(
        refusal(
          "exec_rule_invalid",
          "an exec rule is its commands in a closed form and a verdict",
          [n],
        ),
      );
    }
    out.push(Object.freeze({ commands: commands.value, verdict }));
  }
  return ok(out);
}

/**
 * Matches decomposition `d` against exec rules. Every rule's commands are checked first, and a
 * malformed rule refuses the whole match (`exec_rule_invalid`). A deny that matches, directly or
 * through opacity, wins; when extraction stopped at a limit and a deny pattern exists, the match
 * fails closed to deny.
 */
export function matchExecRules(
  d: ExecDecomposition,
  rules: readonly ExecRule[],
): Result<ExecRuleMatch, Refusal> {
  const normal = checkRules(rules);
  if (!normal.ok) {
    return normal;
  }
  const checked = normal.value;
  const denies = [...checked.keys()].filter((n) => checked[n]?.verdict === "deny");
  if (denies.length > 0) {
    const v = denyViews(d);
    const how = (r: ExecRule): "opaque" | "prefix" | "literal" | null => {
      if (r.commands === "opaque") {
        return "opaque";
      }
      if (r.commands.some((p) => v.direct.some((c) => denyPrefix(p, c)))) {
        return "prefix";
      }
      return r.commands.some((p) => v.through.some((run) => anywhere(p, run))) ? "literal" : null;
    };
    const hits: { readonly n: number; readonly via: "opaque" | "prefix" | "literal" }[] = [];
    for (const n of denies) {
      const via = how(checked[n] as ExecRule);
      if (via) {
        hits.push({ n, via });
      }
    }
    if (hits[0]) {
      return ok({
        kind: "matched",
        verdict: "deny",
        via: hits[0].via,
        rules: hits.map((h) => h.n),
      });
    }
    if (v.truncated && denies.some((n) => checked[n]?.commands !== "opaque")) {
      return ok({ kind: "matched", verdict: "deny", via: "limit", rules: denies });
    }
  }
  if (d.kind === "opaque") {
    const opaque = [...checked.keys()].filter((n) => checked[n]?.commands === "opaque");
    if (opaque.length === 0) {
      return ok({ kind: "unmatched", commands: "opaque" });
    }
    const verdict = strictest(opaque.map((n) => (checked[n] as ExecRule).verdict));
    return ok({
      kind: "matched",
      verdict,
      via: "opaque",
      rules: opaque.filter((n) => checked[n]?.verdict === verdict),
    });
  }
  const per = d.commands.map((c) =>
    [...checked.keys()].filter((n) => {
      const r = checked[n] as ExecRule;
      return r.commands === "opaque" || r.commands.some((p) => prefixMatches(p, c));
    }),
  );
  const unmatched = [...per.keys()].filter((i) => per[i]?.length === 0);
  if (unmatched.length > 0) {
    return ok({ kind: "unmatched", commands: unmatched });
  }
  const verdict = strictest(
    per.map((ns) => strictest(ns.map((n) => (checked[n] as ExecRule).verdict))),
  );
  return ok({
    kind: "matched",
    verdict,
    via: "prefix",
    rules: [...new Set(per.flat())]
      .filter((n) => checked[n]?.verdict === verdict)
      .sort((a, b) => a - b),
  });
}

export interface ExecMatcherConfig {
  readonly rules: readonly ExecRule[];
}
export interface ExecMatcher {
  readonly rules: readonly ExecRule[];
  /** Matches a command string (decomposed by the shell grammar) or an argv call against the rules. */
  match(command: string | readonly string[]): ExecRuleMatch;
}
const MATCHER_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["rules"],
  properties: {
    rules: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["commands", "verdict"],
        properties: { commands: {}, verdict: { enum: [...EXEC_VERDICTS] } },
      },
    },
  },
} as const satisfies JsonSchema;

/**
 * An exec matcher over a fixed rule set (REQ-DX-131): data-only configuration, no seams. It refuses
 * `config_invalid` for a missing or malformed rule set, and normalises every rule once.
 */
export function createExecMatcher(config: ExecMatcherConfig, _deps: object = {}): ExecMatcher {
  const checked = checkRules(
    validateConfig<ExecMatcherConfig>("authority", MATCHER_SCHEMA, config).rules,
  );
  if (!checked.ok) {
    throw new RefusedError(
      "authority",
      refusal(
        "config_invalid",
        "the configuration is invalid: an exec rule is its commands in a closed form and a verdict",
        ["config", "rules", ...(checked.error.path ?? [])],
      ),
    );
  }
  const rules = Object.freeze([...checked.value]);
  const match = (command: string | readonly string[]): ExecRuleMatch => {
    const m = matchExecRules(
      typeof command === "string" ? decomposeCommand(command) : decomposeArgv(command),
      rules,
    );
    return m.ok ? m.value : { kind: "unmatched", commands: "opaque" };
  };
  return Object.freeze({ rules, match });
}
