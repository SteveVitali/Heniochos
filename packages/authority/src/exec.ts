/**
 * The exec decomposition grammar (REQ-SEC-213, REQ-PLAT-228; SD-105; S3 §4.6; ADR-130): a pure
 * TypeScript parser, with no third-party dependency, that splits a POSIX-shell command string into
 * word-only simple commands joined by `&&`, `||`, `;` or `|`. A word is literal text with quote
 * removal and backslash escapes, and nothing else. Anything the grammar does not prove plain is
 * `opaque`, with its cause: an unsupported construct (an expansion, a substitution, a subshell or
 * group, a redirection or heredoc, a glob or brace, a tilde, a comment, background `&`, a leading
 * assignment, a reserved word, negation, a newline, a control or format character, an escape this
 * grammar does not model, an empty word), a parse error, or a limit. Opacity is never an empty
 * list or an allow: an `opaque` requirement matches only an `opaque` grant.
 */
import { HeniochosError } from "@heniochos/contracts";
import type { ArgvPattern, ExecCommands } from "./scopes.js";

/** The parser's version, part of `monitorVersion`: a change to the grammar is a versioned change to decisions. */
export const EXEC_PARSER_VERSION = "heniochos/exec-parser@1";
export const EXEC_JOINERS = ["&&", "||", ";", "|"] as const;
export type ExecJoiner = (typeof EXEC_JOINERS)[number];
/** Inputs past these are opaque (`limit`). A word fits an argv pattern token (4 096 characters). */
export const EXEC_LIMITS = Object.freeze({
  maxLength: 16_384,
  maxWords: 1_024,
  maxCommands: 64,
  maxWordLength: 4_096,
});
export const OPAQUE_CAUSES = ["unsupported", "error", "limit"] as const;
/** An opaque argv keeps at most this many words as its source, enough for literal extraction to reach its own limit. */
const SOURCE_WORDS = 65_537;
export type OpaqueCause = (typeof OPAQUE_CAUSES)[number];

/** A decomposition: word-only commands and their joiners, or `opaque` with its cause and source. */
export type ExecDecomposition =
  | {
      readonly kind: "commands";
      readonly parser: typeof EXEC_PARSER_VERSION;
      readonly commands: readonly (readonly string[])[];
      readonly joiners: readonly ExecJoiner[];
    }
  | {
      readonly kind: "opaque";
      readonly parser: typeof EXEC_PARSER_VERSION;
      readonly cause: OpaqueCause;
      readonly detail: string;
      readonly at: number;
      readonly source: string | readonly string[];
    };

/** Words that are reserved in command position (POSIX and bash). */
const RESERVED = new Set([
  "if",
  "then",
  "else",
  "elif",
  "fi",
  "case",
  "esac",
  "for",
  "select",
  "while",
  "until",
  "do",
  "done",
  "in",
  "function",
  "time",
  "coproc",
  "[[",
  "]]",
]);
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*\+?=/u;
/** Characters that are opaque wherever they appear: C0 and C1 controls but tab, format characters, and space separators other than U+0020. */
// eslint-disable-next-line no-control-regex -- control characters are what this pattern refuses
const FORBIDDEN = /[\u0000-\u0008\u000A-\u001F\u007F-\u009F\p{Cf}\p{Zl}\p{Zp}]|(?! )\p{Zs}/u;

class Opaque {
  constructor(
    readonly cause: OpaqueCause,
    readonly detail: string,
    readonly at: number,
  ) {}
}
/** Ends a parse on an opaque input, carrying why; `decomposeCommand` catches every one. */
class OpaqueInput extends HeniochosError {
  constructor(readonly opaque: Opaque) {
    super("authority/exec_opaque", "the command is opaque to the exec grammar");
  }
}
const unsupported = (detail: string, at: number) => new Opaque("unsupported", detail, at);

/** Decomposes a command string as `sh -c` and `bash -c` would read it, or classes it `opaque`. Never throws. */
export function decomposeCommand(script: string): ExecDecomposition {
  const opaque = (o: Opaque): ExecDecomposition => ({
    kind: "opaque",
    parser: EXEC_PARSER_VERSION,
    cause: o.cause,
    detail: o.detail,
    at: o.at,
    source: typeof script === "string" ? script : "",
  });
  if (typeof script !== "string") {
    return opaque(new Opaque("error", "not-a-string", 0));
  }
  if (script.length > EXEC_LIMITS.maxLength) {
    return opaque(new Opaque("limit", "length", EXEC_LIMITS.maxLength));
  }
  const bad = FORBIDDEN.exec(script);
  if (bad) {
    return opaque(
      unsupported(
        bad[0] === "\n"
          ? "newline"
          : /\p{Cc}/u.test(bad[0])
            ? "control-character"
            : "format-character",
        bad.index,
      ),
    );
  }
  try {
    const { commands, joiners } = parse(script);
    return { kind: "commands", parser: EXEC_PARSER_VERSION, commands, joiners };
  } catch (e) {
    if (e instanceof OpaqueInput) {
      return opaque(e.opaque);
    }
    return opaque(new Opaque("error", "parser-fault", 0));
  }
}

/** An argv call (no shell) is one command, word for word; only an empty or oversized argv is opaque. */
export function decomposeArgv(argv: readonly string[]): ExecDecomposition {
  const source = Array.isArray(argv)
    ? Array.from({ length: Math.min(argv.length, SOURCE_WORDS) }, (_, i) =>
        typeof argv[i] === "string" ? (argv[i] as string) : "",
      )
    : [];
  const opaque = (cause: OpaqueCause, detail: string): ExecDecomposition => ({
    kind: "opaque",
    parser: EXEC_PARSER_VERSION,
    cause,
    detail,
    at: 0,
    source,
  });
  if (!Array.isArray(argv) || argv.length === 0) {
    return opaque("error", "empty-input");
  }
  if (argv.length > EXEC_LIMITS.maxWords) {
    return opaque("limit", "words");
  }
  for (const w of argv) {
    if (typeof w !== "string") {
      return opaque("error", "not-a-string");
    }
    if (w === "") {
      return opaque("unsupported", "empty-word");
    }
    if ([...w].length > EXEC_LIMITS.maxWordLength) {
      return opaque("limit", "word-length");
    }
  }
  // Every word was checked a string above; `Array.isArray` alone types them `any`.
  const words = argv as readonly string[];
  return { kind: "commands", parser: EXEC_PARSER_VERSION, commands: [[...words]], joiners: [] };
}

/** An exec requirement's `commands` from a decomposition: each command as its exact argv pattern, or `opaque`. */
export function execCommands(d: ExecDecomposition): ExecCommands {
  return d.kind === "opaque" ? "opaque" : d.commands.map((c): ArgvPattern => c.map((w) => [w]));
}

function parse(s: string): { commands: string[][]; joiners: ExecJoiner[] } {
  const commands: string[][] = [];
  const joiners: ExecJoiner[] = [];
  let words: string[] = [];
  let word: string | null = null;
  let last = "";
  let count = 0;
  const endWord = (at: number) => {
    if (word === null) {
      return;
    }
    if (word === "") {
      throw new OpaqueInput(unsupported("empty-word", at));
    }
    if ([...word].length > EXEC_LIMITS.maxWordLength) {
      throw new OpaqueInput(new Opaque("limit", "word-length", at));
    }
    if (words.length === 0 && RESERVED.has(word)) {
      throw new OpaqueInput(unsupported("reserved-word", at));
    }
    if (words.length === 0 && ASSIGNMENT.test(word)) {
      throw new OpaqueInput(unsupported("assignment", at));
    }
    if (++count > EXEC_LIMITS.maxWords) {
      throw new OpaqueInput(new Opaque("limit", "words", at));
    }
    words.push(word);
    word = null;
    last = "";
  };
  const endCommand = (at: number, joiner?: ExecJoiner) => {
    endWord(at);
    if (words.length === 0 && joiner === undefined && joiners.at(-1) === ";") {
      throw new OpaqueInput(unsupported("trailing-separator", at));
    }
    if (words.length === 0) {
      throw new OpaqueInput(
        new Opaque(
          "error",
          commands.length === 0 && joiner === undefined ? "empty-input" : "empty-command",
          at,
        ),
      );
    }
    commands.push(words);
    if (commands.length > EXEC_LIMITS.maxCommands) {
      throw new OpaqueInput(new Opaque("limit", "commands", at));
    }
    if (joiner) {
      joiners.push(joiner);
    }
    words = [];
  };
  const append = (text: string, unquoted: string) => {
    word = (word ?? "") + text;
    last = unquoted;
  };
  let i = 0;
  while (i < s.length) {
    const c = s[i] as string;
    const pair = s.slice(i, i + 2);
    if (c === " " || c === "\t") {
      endWord(i);
      i += 1;
    } else if (pair === "&&" || pair === "||") {
      endCommand(i, pair);
      i += 2;
    } else if (c === ";" || c === "|") {
      if (pair === ";;" || pair === ";&") {
        throw new OpaqueInput(unsupported("operator", i));
      }
      if (pair === "|&") {
        throw new OpaqueInput(unsupported("redirection", i));
      }
      endCommand(i, c);
      i += 1;
    } else if (c === "&") {
      throw new OpaqueInput(unsupported("background", i));
    } else if (c === "(" || c === ")") {
      throw new OpaqueInput(unsupported("subshell", i));
    } else if (c === "<" || c === ">") {
      throw new OpaqueInput(unsupported(pair === "<<" ? "heredoc" : "redirection", i));
    } else if (c === "`") {
      throw new OpaqueInput(unsupported("substitution", i));
    } else if (c === "$") {
      throw new OpaqueInput(unsupported(s[i + 1] === "(" ? "substitution" : "expansion", i));
    } else if (c === "*" || c === "?" || c === "[") {
      throw new OpaqueInput(unsupported("glob", i));
    } else if (c === "{" || c === "}") {
      throw new OpaqueInput(unsupported("brace", i));
    } else if (c === "!") {
      throw new OpaqueInput(unsupported("negation", i));
    } else if (c === "#" && word === null) {
      throw new OpaqueInput(unsupported("comment", i));
    } else if (c === "~" && (word === null || last === "=" || last === ":")) {
      throw new OpaqueInput(unsupported("tilde", i));
    } else if (c === "\\") {
      const next = s.codePointAt(i + 1);
      if (next === undefined) {
        throw new OpaqueInput(new Opaque("error", "trailing-escape", i));
      }
      const ch = String.fromCodePoint(next);
      append(ch, "");
      i += 1 + ch.length;
    } else if (c === "'") {
      const close = s.indexOf("'", i + 1);
      if (close < 0) {
        throw new OpaqueInput(new Opaque("error", "unterminated-quote", i));
      }
      append(s.slice(i + 1, close), "");
      i = close + 1;
    } else if (c === '"') {
      const { text, close } = doubleQuoted(s, i);
      append(text, "");
      i = close + 1;
    } else {
      const ch = String.fromCodePoint(s.codePointAt(i) as number);
      append(ch, ch);
      i += ch.length;
    }
  }
  endCommand(s.length);
  return { commands, joiners };
}

/** Reads the double-quoted text that opens at `open`: its unquoted text and the closing quote's index. */
function doubleQuoted(s: string, open: number): { text: string; close: number } {
  let j = open + 1;
  let text = "";
  for (;;) {
    const ch = s[j];
    if (ch === undefined) {
      throw new OpaqueInput(new Opaque("error", "unterminated-quote", open));
    }
    if (ch === '"') {
      return { text, close: j };
    }
    if (ch === "$") {
      throw new OpaqueInput(unsupported(s[j + 1] === "(" ? "substitution" : "expansion", j));
    }
    if (ch === "`") {
      throw new OpaqueInput(unsupported("substitution", j));
    }
    if (ch === "!") {
      throw new OpaqueInput(unsupported("negation", j));
    }
    if (ch === "\\") {
      const next = s[j + 1];
      if (next === undefined) {
        throw new OpaqueInput(new Opaque("error", "unterminated-quote", open));
      }
      if (next === "$" || next === "`") {
        throw new OpaqueInput(unsupported("escape", j));
      }
      if (next === '"' || next === "\\") {
        text += next;
        j += 2;
        continue;
      }
    }
    text += ch;
    j += 1;
  }
}
