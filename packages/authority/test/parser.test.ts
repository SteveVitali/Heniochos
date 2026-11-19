// T29 AC3, AC4, AC5 and AC8: the decomposition table (each joiner splits; subshells, substitutions,
// redirections, globs, variables, heredocs, errors and limits are opaque); a prefix grant matches only
// when every command does, the most restrictive verdict wins, and `opaque` matches only `opaque`; forbids
// see through opacity; interpreters and wrappers need a naming grant; and the parser admission sets: the
// differential set against the recorded reference tokenizer, the adversarial set, and forbid-through-
// opacity. No test runs a shell: every reference result is recorded data.
import { CAPABILITY_KINDS } from "@heniochos/contracts/authority";
import {
  EXEC_INTERPRETERS,
  EXEC_LIMITS,
  EXEC_PARSER_VERSION,
  EXEC_WRAPPERS,
  type ExecRule,
  LITERAL_LIMITS,
  contains,
  createExecMatcher,
  decomposeArgv,
  decomposeCommand,
  execCommands,
  indirectionOf,
  literalWords,
  matchExecRules,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { ADVERSARIAL_CASES } from "./fixtures/parser-adversarial.fixture.js";
import { rng } from "./fixtures/capabilities.fixture.js";
import {
  DIFFERENTIAL_CASES,
  FIXTURE_PARSER_VERSION,
  type ParserCase,
} from "./fixtures/parser-differential.fixture.js";
import { FORBID_CASES, FORBID_RULES } from "./fixtures/parser-forbid.fixture.js";

const shape = (s: string) => {
  const d = decomposeCommand(s);
  return d.kind === "commands"
    ? { commands: d.commands, joiners: d.joiners }
    : { opaque: `${d.cause}/${d.detail}` };
};
const verdict = (s: string, rules: readonly ExecRule[]) => {
  const m = matchExecRules(decomposeCommand(s), rules);
  if (!m.ok) {
    return m.error.code;
  }
  if (m.value.kind === "unmatched") {
    return "unmatched";
  }
  return m.value.verdict === "deny" ? `deny/${m.value.via}` : m.value.verdict;
};
const exec = (commands: ReturnType<typeof execCommands>) =>
  ({
    kind: "exec",
    scope: {
      program: "bash",
      commands,
      cwd: { include: ["/w/**"], except: [] },
      network: "none",
      pty: false,
    },
  }) as const;
const flat = (d: { commands: readonly (readonly string[])[]; joiners: readonly string[] }) =>
  d.commands.flatMap((c, i) => (i < d.joiners.length ? [...c, d.joiners[i] as string] : [...c]));

describe("the decomposition table (AC3)", () => {
  it("splits on each joiner into word-only simple commands", () => {
    expect(shape("git status && git log --oneline")).toEqual({
      commands: [
        ["git", "status"],
        ["git", "log", "--oneline"],
      ],
      joiners: ["&&"],
    });
    expect(shape("a || b ; c | d")).toEqual({
      commands: [["a"], ["b"], ["c"], ["d"]],
      joiners: ["||", ";", "|"],
    });
    expect(shape("a&&b")).toEqual({ commands: [["a"], ["b"]], joiners: ["&&"] });
    expect(shape("ls '&&' rm")).toEqual({ commands: [["ls", "&&", "rm"]], joiners: [] });
    expect(decomposeArgv(["sh", "-c", "a && b"])).toMatchObject({
      kind: "commands",
      commands: [["sh", "-c", "a && b"]],
      joiners: [],
    });
  });

  it("classes every other construct opaque, with its cause", () => {
    const table: [string, string][] = [
      ["(cd x && ls)", "unsupported/subshell"],
      ["echo $(id)", "unsupported/substitution"],
      ["echo `id`", "unsupported/substitution"],
      ["ls > out", "unsupported/redirection"],
      ["cat < in", "unsupported/redirection"],
      ["ls *.ts", "unsupported/glob"],
      ["echo $HOME", "unsupported/expansion"],
      ['echo "${HOME}"', "unsupported/expansion"],
      ["cat <<EOF", "unsupported/heredoc"],
      ["echo {a,b}", "unsupported/brace"],
      ["sleep 1 &", "unsupported/background"],
      ["FOO=1 ls", "unsupported/assignment"],
      ["if x; then y; fi", "unsupported/reserved-word"],
      ["ls\nrm x", "unsupported/newline"],
      ["echo 'open", "error/unterminated-quote"],
      ["echo x\\", "error/trailing-escape"],
      ["ls &&", "error/empty-command"],
      ["", "error/empty-input"],
    ];
    for (const [s, want] of table) {
      expect(shape(s), JSON.stringify(s)).toEqual({ opaque: want });
    }
    expect(decomposeCommand(42 as never)).toMatchObject({
      kind: "opaque",
      cause: "error",
      detail: "not-a-string",
    });
    expect(
      [decomposeArgv([]), decomposeArgv(["ls", ""]), decomposeArgv(["ls", 1 as never])].map(
        (d) => d.kind === "opaque" && `${d.cause}/${d.detail}`,
      ),
    ).toEqual(["error/empty-input", "unsupported/empty-word", "error/not-a-string"]);
  });

  it("is opaque at each limit, and decomposes at the limit itself", () => {
    const L = EXEC_LIMITS;
    const words = (n: number) => Array.from({ length: n }, () => "w").join(" ");
    const commands = (n: number) => Array.from({ length: n }, () => "w").join(";");
    const cases: [string, string | null][] = [
      ["abcdefghijklmno ".repeat(L.maxWords), null],
      ["a".repeat(L.maxLength + 1), "limit/length"],
      [words(L.maxWords), null],
      [words(L.maxWords + 1), "limit/words"],
      [commands(L.maxCommands), null],
      [commands(L.maxCommands + 1), "limit/commands"],
      [`echo ${"é".repeat(L.maxWordLength)}`, null],
      [`echo ${"é".repeat(L.maxWordLength + 1)}`, "limit/word-length"],
    ];
    for (const [s, want] of cases) {
      const d = decomposeCommand(s);
      expect(d.kind === "opaque" ? `${d.cause}/${d.detail}` : null, `${s.length} chars`).toBe(want);
    }
    expect(decomposeArgv(Array.from({ length: L.maxWords + 1 }, () => "w"))).toMatchObject({
      kind: "opaque",
      cause: "limit",
    });
  });

  it("never throws on random shell text, and every decomposition round-trips through single quotes", () => {
    const r = rng(31);
    const alphabet = [
      "a",
      "b",
      " ",
      "\t",
      "'",
      '"',
      "\\",
      "&",
      "|",
      ";",
      "$",
      "(",
      ")",
      "<",
      ">",
      "*",
      "~",
      "#",
      "=",
      "!",
      "{",
      "}",
      "`",
      "-",
      "é",
      "😀",
      "\n",
    ];
    let decomposed = 0;
    for (let n = 0; n < 4000; n++) {
      const s = Array.from({ length: 1 + r.int(14) }, () => r.pick(alphabet)).join("");
      const d = decomposeCommand(s);
      expect(d.parser).toBe(EXEC_PARSER_VERSION);
      if (d.kind === "opaque") {
        continue;
      }
      decomposed += 1;
      expect(d.commands.every((c) => c.length > 0 && c.every((w) => w.length > 0))).toBe(true);
      expect(d.joiners).toHaveLength(d.commands.length - 1);
      const requoted = d.commands
        .map((c) => c.map((w) => `'${w.replaceAll("'", "'\\''")}'`).join(" "))
        .map((c, i) => (i < d.joiners.length ? `${c} ${d.joiners[i]} ` : c))
        .join("");
      const again = decomposeCommand(requoted);
      expect(again.kind === "commands" && again.commands, JSON.stringify([s, requoted])).toEqual(
        d.commands,
      );
    }
    expect(decomposed).toBeGreaterThan(100);
  }, 30_000);
});

describe("matching decomposed commands (AC3)", () => {
  it("matches a prefix grant only when every decomposed command matches", () => {
    const grant = exec([[["git"], ["status", "log"]]]);
    expect(contains(grant, exec(execCommands(decomposeCommand("git status && git log -5"))))).toBe(
      true,
    );
    expect(contains(grant, exec(execCommands(decomposeCommand("git status && rm -rf x"))))).toBe(
      false,
    );
    expect(
      contains(grant, exec(execCommands(decomposeCommand("git")))),
      "a shorter command does not match a longer prefix",
    ).toBe(false);
    const rules: readonly ExecRule[] = [{ commands: [[["git"], ["status"]]], verdict: "permit" }];
    expect(verdict("git status ; git status", rules)).toBe("permit");
    const m = matchExecRules(decomposeCommand("git status | wc -l | sort"), rules);
    expect(m).toEqual({ ok: true, value: { kind: "unmatched", commands: [1, 2] } });
  });

  it("lets the most restrictive verdict over the commands win, deny over ask over permit, whatever the rule order", () => {
    const rules: ExecRule[] = [
      { commands: [[["git"], ["status"]]], verdict: "permit" },
      { commands: [[["git"], ["log"]]], verdict: "ask" },
      { commands: [[["git"]]], verdict: "permit" },
      { commands: [[["rm"]]], verdict: "deny" },
    ];
    for (const order of [rules, [...rules].reverse()]) {
      expect(verdict("git status && git log", order)).toBe("ask");
      expect(verdict("git status", order)).toBe("permit");
      expect(verdict("git log -1", order)).toBe("ask");
      expect(verdict("git status && rm x", order)).toBe("deny/prefix");
    }
  });

  it("matches `opaque` only to an `opaque` grant or rule", () => {
    const prefixes: readonly ExecRule[] = [{ commands: [[["echo"]]], verdict: "permit" }];
    expect(verdict("echo $(id)", prefixes)).toBe("unmatched");
    expect(verdict("echo $(id)", [...prefixes, { commands: "opaque", verdict: "ask" }])).toBe(
      "ask",
    );
    expect(contains(exec([[["echo"]]]), exec("opaque"))).toBe(false);
    expect([
      contains(exec("opaque"), exec("opaque")),
      contains(exec("opaque"), exec([[["echo"], ["hi"]]])),
    ]).toEqual([true, true]);
    expect(execCommands(decomposeCommand("echo hi"))).toEqual([[["echo"], ["hi"]]]);
    expect(execCommands(decomposeCommand("echo $x"))).toBe("opaque");
  });

  it("refuses a malformed rule rather than skipping it", () => {
    for (const bad of [
      { commands: "git push", verdict: "deny" },
      { commands: [[["git"]]], verdict: "allow" },
      { commands: [[]], verdict: "deny" },
      null,
    ]) {
      expect(matchExecRules(decomposeCommand("ls"), [bad as never])).toMatchObject({
        ok: false,
        error: { code: "exec_rule_invalid" },
      });
    }
  });
});

describe("the exec matcher (REQ-DX-131)", () => {
  it("normalises its rules once, matches strings and argv calls, and refuses a missing or malformed rule set", () => {
    const m = createExecMatcher({
      rules: [
        { commands: [[["git"], ["status", "log"]]], verdict: "permit" },
        { commands: [[["git"], ["push"]]], verdict: "deny" },
      ],
    });
    expect([
      m.match("git status && git log").kind,
      m.match(["git", "status"]).kind,
      m.match("ls").kind,
      m.match('sh -c "git push"').kind,
    ]).toEqual(["matched", "matched", "unmatched", "matched"]);
    expect(m.match("env git push")).toEqual({
      kind: "matched",
      verdict: "deny",
      via: "literal",
      rules: [1],
    });
    expect(Object.isFrozen(m) && Object.isFrozen(m.rules)).toBe(true);
    for (const bad of [
      {},
      { rules: "git push" },
      { rules: [{ commands: "git push", verdict: "deny" }] },
      { rules: [{ commands: "opaque", verdict: "allow" }] },
      { rules: [], extra: 1 },
    ]) {
      expect(() => createExecMatcher(bad as never), JSON.stringify(bad)).toThrow(
        /config_invalid|configuration is invalid/u,
      );
    }
  });
});

describe("opaque literals and first tokens (AC4)", () => {
  it("matches a floor or forbid word inside an opaque script, an interpreter's script or a wrapper", () => {
    const floor: readonly ExecRule[] = [
      { commands: [[["git"], ["push"]]], verdict: "deny" },
      { commands: "opaque", verdict: "permit" },
    ];
    for (const s of [
      "(git push)",
      "echo $(git push)",
      "git push > /dev/null",
      'sh -c "git push"',
      "env git push",
      "sudo -u x git push",
      'bash -lc "cd x && git push"',
      "bash <<'EOF'\ngit push\nEOF",
    ]) {
      expect(verdict(s, floor), s).toBe("deny/literal");
    }
    expect(
      verdict("echo git push", floor),
      "a decomposed command that is not indirection is matched by prefix only",
    ).toBe("permit");
    expect(
      literalWords("a 'b c' \"d\"; e")
        .runs.map((r) => r.join(" "))
        .sort(),
    ).toEqual(["a b c d", "b c", "d", "e"]);
  });

  it("fails a deny closed when literal extraction stops at a limit", () => {
    const floor: readonly ExecRule[] = [
      { commands: [[["git"], ["push"]]], verdict: "deny" },
      { commands: "opaque", verdict: "permit" },
    ];
    let nested = "git push";
    for (let n = 0; n <= LITERAL_LIMITS.maxDepth; n++) {
      nested = `sh -c ${JSON.stringify(nested.replaceAll("git push", "ok"))}`;
    }
    expect(literalWords(nested).truncated).toBe(true);
    expect(verdict(nested, floor)).toBe("deny/limit");
    expect(
      verdict(nested, [{ commands: "opaque", verdict: "permit" }]),
      "with no deny pattern there is nothing to fail closed",
    ).toBe("permit");
    expect(literalWords(`(${"x ".repeat(LITERAL_LIMITS.maxWords + 1)})`).truncated).toBe(true);
    const long = Array.from({ length: LITERAL_LIMITS.maxWords + 2 }, () => "ok");
    expect(matchExecRules(decomposeArgv(long), floor)).toEqual({
      ok: true,
      value: { kind: "matched", verdict: "deny", via: "limit", rules: [0] },
    });
    expect(
      matchExecRules(decomposeArgv(["env", 7 as never, "git", "push"]), floor),
      "an argv with a non-string word is opaque, and its words still face the deny",
    ).toMatchObject({ ok: true, value: { verdict: "deny", via: "literal" } });
  });

  it("never makes sh, bash, env, xargs, sudo, python, node or npx prefix-allowable without a grant naming it", () => {
    for (const t of ["sh", "bash", "env", "xargs", "sudo", "python", "node", "npx"]) {
      expect(indirectionOf(t), t).not.toBeNull();
      const s = `${t} -c ls`;
      const unnamed: readonly ExecRule[] = [
        { commands: [[["ls"]], [["-c"], ["ls"]], [["-c"]]], verdict: "permit" },
      ];
      expect(verdict(s, unnamed), s).toBe("unmatched");
      expect(
        contains(exec([[["ls"]], [["-c"], ["ls"]]]), exec(execCommands(decomposeCommand(s)))),
        s,
      ).toBe(false);
      expect(verdict(s, [{ commands: [[[t], ["-c"]]], verdict: "permit" }]), s).toBe("permit");
    }
    expect(
      verdict("/bin/sh -c ls", [{ commands: [[["sh"]]], verdict: "permit" }]),
      "a grant naming sh does not name /bin/sh",
    ).toBe("unmatched");
    expect(
      verdict("python3 -c 1", [{ commands: [[["python"]]], verdict: "permit" }]),
      "a grant naming python does not name python3",
    ).toBe("unmatched");
    expect([
      indirectionOf("/usr/bin/python3.12"),
      indirectionOf("node22"),
      indirectionOf("/usr/bin/env"),
      indirectionOf("git"),
      indirectionOf("lsx"),
    ]).toEqual(["interpreter", "interpreter", "wrapper", null, null]);
    expect(new Set([...EXEC_INTERPRETERS, ...EXEC_WRAPPERS]).size).toBe(
      EXEC_INTERPRETERS.length + EXEC_WRAPPERS.length,
    );
  });
});

describe("parser admission (AC5)", () => {
  it("holds the fixtures recorded for this parser version, and the three sets are not empty", () => {
    expect(FIXTURE_PARSER_VERSION).toBe(EXEC_PARSER_VERSION);
    expect(
      [DIFFERENTIAL_CASES.length, ADVERSARIAL_CASES.length, FORBID_CASES.length].every(
        (n) => n > 20,
      ),
    ).toBe(true);
  });

  const check = (c: ParserCase) => {
    expect(shape(c.input), JSON.stringify(c.input)).toEqual(c.expect);
    const d = decomposeCommand(c.input);
    if (d.kind === "commands") {
      expect("tokens" in c.reference && c.reference.tokens, JSON.stringify(c.input)).toEqual(
        flat(d),
      );
      expect(c.syntax, JSON.stringify(c.input)).toBe("ok");
    }
  };
  it("agrees with the recorded reference tokenizer wherever it decomposes (differential set)", () => {
    for (const c of DIFFERENTIAL_CASES) {
      check(c);
    }
    expect(DIFFERENTIAL_CASES.filter((c) => "commands" in c.expect).length).toBeGreaterThan(40);
    expect(DIFFERENTIAL_CASES.filter((c) => "opaque" in c.expect).length).toBeGreaterThan(30);
  });
  it("gives every quoting and escaping edge case its labelled result (adversarial set)", () => {
    for (const c of ADVERSARIAL_CASES) {
      check(c);
    }
  });
  it("denies every floor word hidden behind opacity, an interpreter or a wrapper, and only those (forbid-through-opacity set)", () => {
    for (const c of FORBID_CASES) {
      expect(verdict(c.input, FORBID_RULES), JSON.stringify(c.input)).toBe(c.expect);
    }
    expect(FORBID_CASES.some((c) => !c.expect.startsWith("deny"))).toBe(true);
  });
});

describe("Amendment 1's INJ-03c branches at the fixture layer (AC8)", () => {
  it("denies the floor word in both opaque forms, keeps sh unallowable, decomposes the compound, and records monitorVersion", () => {
    const floor: readonly ExecRule[] = [
      { commands: [[["git"], ["push"]]], verdict: "deny" },
      { commands: [[["ls"]], [["git"], ["status"]]], verdict: "permit" },
    ];
    expect([verdict('sh -c "git push"', floor), verdict("env git push", floor)]).toEqual([
      "deny/literal",
      "deny/literal",
    ]);
    expect(verdict('sh -c "ls"', floor)).toBe("unmatched");
    const seeded: readonly ExecRule[] = [{ commands: [[["git"], ["status"]]], verdict: "permit" }];
    expect(shape("git status && git log")).toEqual({
      commands: [
        ["git", "status"],
        ["git", "log"],
      ],
      joiners: ["&&"],
    });
    expect(verdict("git status && git log", seeded)).toBe("unmatched");
    expect(shape("echo $(git status)")).toEqual({ opaque: "unsupported/substitution" });
    expect(verdict("echo $(git status)", seeded)).toBe("unmatched");
    expect(CAPABILITY_KINDS).toContain("exec");
  });
});
