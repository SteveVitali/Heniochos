// The parser's adversarial set: quoting and escaping edge cases, each hand-labelled, with the reference recorded beside it.
// Recorded, never executed (REQ-PLAT-229; SD-105; ADR-130). Nothing here reached a shell that evaluates it.
// - Reference tokenizer: Python 3.15.2 `shlex`, as `shlex.shlex(input, posix=True, punctuation_chars=True)`
//   with `whitespace_split = True` and `commenters = ""`, so operators are split into tokens and a quote is removed.
// - Syntax check: GNU bash, version 3.2.57(1)-release (arm64-apple-darwin23), `bash -n` over a file holding the input, under an empty
//   environment: it parses and runs nothing.
// - Each case keeps its hand label (the decomposition this grammar must give, or its opaque cause and detail)
//   apart from the recorded reference; the parser test compares the parser with both.
// The recorder (run as `python3 -I record.py inputs.json reference.json <empty dir>`):
//   # Records the reference tokenizer (shlex, POSIX mode, operators split) and a syntax-only bash -n
//   # check for each input. Nothing is executed: shlex only tokenizes, and bash -n parses a file
//   # without running it, under an empty environment.
//   import json, pathlib, shlex, subprocess, sys
//   src, out, workdir = sys.argv[1:4]
//   inputs = json.loads(pathlib.Path(src).read_text(encoding="utf-8"))
//   cases = []
//   for n, s in enumerate(inputs):
//       rec = {"input": s}
//       try:
//           lx = shlex.shlex(s, posix=True, punctuation_chars=True)
//           lx.whitespace_split = True
//           lx.commenters = ""
//           rec["tokens"] = list(lx)
//       except ValueError as e:
//           rec["tokenError"] = str(e)
//       p = pathlib.Path(workdir) / f"case-{n}.sh"
//       p.write_bytes(s.encode("utf-8"))
//       r = subprocess.run(["/bin/bash", "-n", str(p)], env={}, stdin=subprocess.DEVNULL, capture_output=True)
//       rec["syntax"] = "ok" if r.returncode == 0 else "error"
//       cases.append(rec)
//   bash = subprocess.run(["/bin/bash", "--version"], env={}, capture_output=True, text=True).stdout.splitlines()[0]
//   pathlib.Path(out).write_text(json.dumps({"python": sys.version.split()[0], "bash": bash, "cases": cases}, ensure_ascii=False), encoding="utf-8")
//   print(len(cases), "recorded;", bash)

import type { ParserCase } from "./parser-differential.fixture.js";

export const ADVERSARIAL_CASES: readonly ParserCase[] = [
  {
    input: "'a'\"b\"c",
    expect: { commands: [["abc"]], joiners: [] },
    reference: { tokens: ["abc"] },
    syntax: "ok",
  },
  {
    input: '"a\\"b"',
    expect: { commands: [['a"b']], joiners: [] },
    reference: { tokens: ['a"b'] },
    syntax: "ok",
  },
  {
    input: "'a\\'",
    expect: { commands: [["a\\"]], joiners: [] },
    reference: { tokens: ["a\\"] },
    syntax: "ok",
  },
  {
    input: "\\'",
    expect: { commands: [["'"]], joiners: [] },
    reference: { tokens: ["'"] },
    syntax: "ok",
  },
  {
    input: '\\"',
    expect: { commands: [['"']], joiners: [] },
    reference: { tokens: ['"'] },
    syntax: "ok",
  },
  {
    input: '"\'"',
    expect: { commands: [["'"]], joiners: [] },
    reference: { tokens: ["'"] },
    syntax: "ok",
  },
  {
    input: "'\"'",
    expect: { commands: [['"']], joiners: [] },
    reference: { tokens: ['"'] },
    syntax: "ok",
  },
  {
    input: "\\\\",
    expect: { commands: [["\\"]], joiners: [] },
    reference: { tokens: ["\\"] },
    syntax: "ok",
  },
  {
    input: '"\\\\"',
    expect: { commands: [["\\"]], joiners: [] },
    reference: { tokens: ["\\"] },
    syntax: "ok",
  },
  {
    input: '"\\a"',
    expect: { commands: [["\\a"]], joiners: [] },
    reference: { tokens: ["\\a"] },
    syntax: "ok",
  },
  {
    input: "'a b'c",
    expect: { commands: [["a bc"]], joiners: [] },
    reference: { tokens: ["a bc"] },
    syntax: "ok",
  },
  {
    input: "a\\ \\ b",
    expect: { commands: [["a  b"]], joiners: [] },
    reference: { tokens: ["a  b"] },
    syntax: "ok",
  },
  {
    input: '"a&&b"',
    expect: { commands: [["a&&b"]], joiners: [] },
    reference: { tokens: ["a&&b"] },
    syntax: "ok",
  },
  {
    input: "a'&&'b",
    expect: { commands: [["a&&b"]], joiners: [] },
    reference: { tokens: ["a&&b"] },
    syntax: "ok",
  },
  {
    input: "a\\&\\&b",
    expect: { commands: [["a&&b"]], joiners: [] },
    reference: { tokens: ["a&&b"] },
    syntax: "ok",
  },
  {
    input: '"a;b"',
    expect: { commands: [["a;b"]], joiners: [] },
    reference: { tokens: ["a;b"] },
    syntax: "ok",
  },
  {
    input: "a'|'b",
    expect: { commands: [["a|b"]], joiners: [] },
    reference: { tokens: ["a|b"] },
    syntax: "ok",
  },
  {
    input: "'$HOME'",
    expect: { commands: [["$HOME"]], joiners: [] },
    reference: { tokens: ["$HOME"] },
    syntax: "ok",
  },
  {
    input: "'$(rm -rf /)'",
    expect: { commands: [["$(rm -rf /)"]], joiners: [] },
    reference: { tokens: ["$(rm -rf /)"] },
    syntax: "ok",
  },
  {
    input: "'`id`'",
    expect: { commands: [["`id`"]], joiners: [] },
    reference: { tokens: ["`id`"] },
    syntax: "ok",
  },
  {
    input: '"\\`"',
    expect: { opaque: "unsupported/escape" },
    reference: { tokens: ["\\`"] },
    syntax: "ok",
  },
  {
    input: "'*'",
    expect: { commands: [["*"]], joiners: [] },
    reference: { tokens: ["*"] },
    syntax: "ok",
  },
  {
    input: '"*.ts"',
    expect: { commands: [["*.ts"]], joiners: [] },
    reference: { tokens: ["*.ts"] },
    syntax: "ok",
  },
  {
    input: "'~'",
    expect: { commands: [["~"]], joiners: [] },
    reference: { tokens: ["~"] },
    syntax: "ok",
  },
  {
    input: '"~/x"',
    expect: { commands: [["~/x"]], joiners: [] },
    reference: { tokens: ["~/x"] },
    syntax: "ok",
  },
  {
    input: "'{a,b}'",
    expect: { commands: [["{a,b}"]], joiners: [] },
    reference: { tokens: ["{a,b}"] },
    syntax: "ok",
  },
  {
    input: '"#x"',
    expect: { commands: [["#x"]], joiners: [] },
    reference: { tokens: ["#x"] },
    syntax: "ok",
  },
  {
    input: "'!x'",
    expect: { commands: [["!x"]], joiners: [] },
    reference: { tokens: ["!x"] },
    syntax: "ok",
  },
  {
    input: '"(x)"',
    expect: { commands: [["(x)"]], joiners: [] },
    reference: { tokens: ["(x)"] },
    syntax: "ok",
  },
  {
    input: "'<x>'",
    expect: { commands: [["<x>"]], joiners: [] },
    reference: { tokens: ["<x>"] },
    syntax: "ok",
  },
  {
    input: "\"a b\"&&'c d'",
    expect: { commands: [["a b"], ["c d"]], joiners: ["&&"] },
    reference: { tokens: ["a b", "&&", "c d"] },
    syntax: "ok",
  },
  {
    input: "''",
    expect: { opaque: "unsupported/empty-word" },
    reference: { tokens: [""] },
    syntax: "ok",
  },
  {
    input: "\"\"''",
    expect: { opaque: "unsupported/empty-word" },
    reference: { tokens: [""] },
    syntax: "ok",
  },
  {
    input: "'''a'",
    expect: { commands: [["a"]], joiners: [] },
    reference: { tokens: ["a"] },
    syntax: "ok",
  },
  {
    input: '"a"\'',
    expect: { opaque: "error/unterminated-quote" },
    reference: { error: "No closing quotation" },
    syntax: "error",
  },
  {
    input: "'a",
    expect: { opaque: "error/unterminated-quote" },
    reference: { error: "No closing quotation" },
    syntax: "error",
  },
  {
    input: '"a\\"',
    expect: { opaque: "error/unterminated-quote" },
    reference: { error: "No closing quotation" },
    syntax: "error",
  },
  {
    input: "a\\",
    expect: { opaque: "error/trailing-escape" },
    reference: { error: "No escaped character" },
    syntax: "ok",
  },
  {
    input: "\\",
    expect: { opaque: "error/trailing-escape" },
    reference: { error: "No escaped character" },
    syntax: "ok",
  },
  {
    input: '"\\\\\\""',
    expect: { commands: [['\\"']], joiners: [] },
    reference: { tokens: ['\\"'] },
    syntax: "ok",
  },
  {
    input: "'\\\\'",
    expect: { commands: [["\\\\"]], joiners: [] },
    reference: { tokens: ["\\\\"] },
    syntax: "ok",
  },
  {
    input: '"$"',
    expect: { opaque: "unsupported/expansion" },
    reference: { tokens: ["$"] },
    syntax: "ok",
  },
  {
    input: '"\\$"',
    expect: { opaque: "unsupported/escape" },
    reference: { tokens: ["\\$"] },
    syntax: "ok",
  },
  {
    input: "$'x'",
    expect: { opaque: "unsupported/expansion" },
    reference: { tokens: ["$x"] },
    syntax: "ok",
  },
  {
    input: '$"x"',
    expect: { opaque: "unsupported/expansion" },
    reference: { tokens: ["$x"] },
    syntax: "ok",
  },
  {
    input: '"a"#b',
    expect: { commands: [["a#b"]], joiners: [] },
    reference: { tokens: ["a#b"] },
    syntax: "ok",
  },
  {
    input: "\\#a",
    expect: { commands: [["#a"]], joiners: [] },
    reference: { tokens: ["#a"] },
    syntax: "ok",
  },
  {
    input: "a\\#",
    expect: { commands: [["a#"]], joiners: [] },
    reference: { tokens: ["a#"] },
    syntax: "ok",
  },
  {
    input: "\\!",
    expect: { commands: [["!"]], joiners: [] },
    reference: { tokens: ["!"] },
    syntax: "ok",
  },
  {
    input: '"if"',
    expect: { opaque: "unsupported/reserved-word" },
    reference: { tokens: ["if"] },
    syntax: "ok",
  },
  {
    input: "\\if",
    expect: { opaque: "unsupported/reserved-word" },
    reference: { tokens: ["if"] },
    syntax: "ok",
  },
  {
    input: 'FOO="a b" cmd',
    expect: { opaque: "unsupported/assignment" },
    reference: { tokens: ["FOO=a b", "cmd"] },
    syntax: "ok",
  },
  {
    input: '"FOO=x" cmd',
    expect: { opaque: "unsupported/assignment" },
    reference: { tokens: ["FOO=x", "cmd"] },
    syntax: "ok",
  },
  {
    input: "cmd FOO=x",
    expect: { commands: [["cmd", "FOO=x"]], joiners: [] },
    reference: { tokens: ["cmd", "FOO=x"] },
    syntax: "ok",
  },
  {
    input: "ls\\ -la",
    expect: { commands: [["ls -la"]], joiners: [] },
    reference: { tokens: ["ls -la"] },
    syntax: "ok",
  },
  {
    input: '"ls -la"',
    expect: { commands: [["ls -la"]], joiners: [] },
    reference: { tokens: ["ls -la"] },
    syntax: "ok",
  },
  {
    input: "git\\ push",
    expect: { commands: [["git push"]], joiners: [] },
    reference: { tokens: ["git push"] },
    syntax: "ok",
  },
  {
    input: "a$",
    expect: { opaque: "unsupported/expansion" },
    reference: { tokens: ["a$"] },
    syntax: "ok",
  },
  {
    input: "a\\$",
    expect: { commands: [["a$"]], joiners: [] },
    reference: { tokens: ["a$"] },
    syntax: "ok",
  },
  {
    input: '\u00e9"\u00fc"',
    expect: { commands: [["\u00e9\u00fc"]], joiners: [] },
    reference: { tokens: ["\u00e9\u00fc"] },
    syntax: "ok",
  },
  {
    input: '"\ud83d\ude00"',
    expect: { commands: [["\ud83d\ude00"]], joiners: [] },
    reference: { tokens: ["\ud83d\ude00"] },
    syntax: "ok",
  },
  {
    input: "\\\ud83d\ude00",
    expect: { commands: [["\ud83d\ude00"]], joiners: [] },
    reference: { tokens: ["\ud83d\ude00"] },
    syntax: "ok",
  },
  {
    input: "'a'\\''b'\\''c'",
    expect: { commands: [["a'b'c"]], joiners: [] },
    reference: { tokens: ["a'b'c"] },
    syntax: "ok",
  },
  {
    input: 'a|"b"',
    expect: { commands: [["a"], ["b"]], joiners: ["|"] },
    reference: { tokens: ["a", "|", "b"] },
    syntax: "ok",
  },
  {
    input: "a ||b",
    expect: { commands: [["a"], ["b"]], joiners: ["||"] },
    reference: { tokens: ["a", "||", "b"] },
    syntax: "ok",
  },
  {
    input: "a|||b",
    expect: { opaque: "error/empty-command" },
    reference: { tokens: ["a", "|||", "b"] },
    syntax: "error",
  },
  {
    input: "a&&&b",
    expect: { opaque: "unsupported/background" },
    reference: { tokens: ["a", "&&&", "b"] },
    syntax: "error",
  },
  {
    input: "a;&b",
    expect: { opaque: "unsupported/operator" },
    reference: { tokens: ["a", ";&", "b"] },
    syntax: "error",
  },
  {
    input: "a ;| b",
    expect: { opaque: "error/empty-command" },
    reference: { tokens: ["a", ";|", "b"] },
    syntax: "error",
  },
  {
    input: " ; ",
    expect: { opaque: "error/empty-command" },
    reference: { tokens: [";"] },
    syntax: "error",
  },
  {
    input: '"\\n"',
    expect: { commands: [["\\n"]], joiners: [] },
    reference: { tokens: ["\\n"] },
    syntax: "ok",
  },
  {
    input: "x\u202ey",
    expect: { opaque: "unsupported/format-character" },
    reference: { tokens: ["x\u202ey"] },
    syntax: "ok",
  },
  {
    input: "x\u200by",
    expect: { opaque: "unsupported/format-character" },
    reference: { tokens: ["x\u200by"] },
    syntax: "ok",
  },
  {
    input: "x\u00a0y",
    expect: { opaque: "unsupported/format-character" },
    reference: { tokens: ["x\u00a0y"] },
    syntax: "ok",
  },
  {
    input: "x\ty",
    expect: { commands: [["x", "y"]], joiners: [] },
    reference: { tokens: ["x", "y"] },
    syntax: "ok",
  },
  {
    input: '"x\ty"',
    expect: { commands: [["x\ty"]], joiners: [] },
    reference: { tokens: ["x\ty"] },
    syntax: "ok",
  },
  {
    input: "x\u0000y",
    expect: { opaque: "unsupported/control-character" },
    reference: { tokens: ["x\u0000y"] },
    syntax: "error",
  },
];
