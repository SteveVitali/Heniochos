// The parser's differential set: inputs compared with a reference shell tokenizer, recorded as data.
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

/** The parser version these fixtures admit; a new version is admitted only by fixtures recorded for it. */
export const FIXTURE_PARSER_VERSION = "heniochos/exec-parser@1";
export const REFERENCE = {
  tokenizer: "python 3.15.2 shlex (posix, punctuation_chars, whitespace_split, no commenters)",
  syntax: "GNU bash, version 3.2.57(1)-release (arm64-apple-darwin23) -n",
} as const;
export type ParserExpectation =
  | { readonly commands: readonly (readonly string[])[]; readonly joiners: readonly string[] }
  | { readonly opaque: string };
export interface ParserCase {
  readonly input: string;
  readonly expect: ParserExpectation;
  readonly reference: { readonly tokens: readonly string[] } | { readonly error: string };
  readonly syntax: "ok" | "error";
}

export const DIFFERENTIAL_CASES: readonly ParserCase[] = [
  {
    input: "git status",
    expect: { commands: [["git", "status"]], joiners: [] },
    reference: { tokens: ["git", "status"] },
    syntax: "ok",
  },
  {
    input: "git status && git log --oneline",
    expect: {
      commands: [
        ["git", "status"],
        ["git", "log", "--oneline"],
      ],
      joiners: ["&&"],
    },
    reference: { tokens: ["git", "status", "&&", "git", "log", "--oneline"] },
    syntax: "ok",
  },
  {
    input: "ls -la | grep foo",
    expect: {
      commands: [
        ["ls", "-la"],
        ["grep", "foo"],
      ],
      joiners: ["|"],
    },
    reference: { tokens: ["ls", "-la", "|", "grep", "foo"] },
    syntax: "ok",
  },
  {
    input: "make test || echo failed",
    expect: {
      commands: [
        ["make", "test"],
        ["echo", "failed"],
      ],
      joiners: ["||"],
    },
    reference: { tokens: ["make", "test", "||", "echo", "failed"] },
    syntax: "ok",
  },
  {
    input: "cd build ; make",
    expect: { commands: [["cd", "build"], ["make"]], joiners: [";"] },
    reference: { tokens: ["cd", "build", ";", "make"] },
    syntax: "ok",
  },
  {
    input: "a&&b||c;d|e",
    expect: { commands: [["a"], ["b"], ["c"], ["d"], ["e"]], joiners: ["&&", "||", ";", "|"] },
    reference: { tokens: ["a", "&&", "b", "||", "c", ";", "d", "|", "e"] },
    syntax: "ok",
  },
  {
    input: "echo 'hello world'",
    expect: { commands: [["echo", "hello world"]], joiners: [] },
    reference: { tokens: ["echo", "hello world"] },
    syntax: "ok",
  },
  {
    input: 'echo "hello world"',
    expect: { commands: [["echo", "hello world"]], joiners: [] },
    reference: { tokens: ["echo", "hello world"] },
    syntax: "ok",
  },
  {
    input: "echo it\\'s",
    expect: { commands: [["echo", "it's"]], joiners: [] },
    reference: { tokens: ["echo", "it's"] },
    syntax: "ok",
  },
  {
    input: 'echo "it\'s"',
    expect: { commands: [["echo", "it's"]], joiners: [] },
    reference: { tokens: ["echo", "it's"] },
    syntax: "ok",
  },
  {
    input: "echo 'say \"hi\"'",
    expect: { commands: [["echo", 'say "hi"']], joiners: [] },
    reference: { tokens: ["echo", 'say "hi"'] },
    syntax: "ok",
  },
  {
    input: 'echo "a\\"b"',
    expect: { commands: [["echo", 'a"b']], joiners: [] },
    reference: { tokens: ["echo", 'a"b'] },
    syntax: "ok",
  },
  {
    input: 'echo "a\\\\b"',
    expect: { commands: [["echo", "a\\b"]], joiners: [] },
    reference: { tokens: ["echo", "a\\b"] },
    syntax: "ok",
  },
  {
    input: 'echo "a\\b"',
    expect: { commands: [["echo", "a\\b"]], joiners: [] },
    reference: { tokens: ["echo", "a\\b"] },
    syntax: "ok",
  },
  {
    input: "echo a\\ b",
    expect: { commands: [["echo", "a b"]], joiners: [] },
    reference: { tokens: ["echo", "a b"] },
    syntax: "ok",
  },
  {
    input: "echo a\\\\b",
    expect: { commands: [["echo", "a\\b"]], joiners: [] },
    reference: { tokens: ["echo", "a\\b"] },
    syntax: "ok",
  },
  {
    input: "echo \\&\\& rm",
    expect: { commands: [["echo", "&&", "rm"]], joiners: [] },
    reference: { tokens: ["echo", "&&", "rm"] },
    syntax: "ok",
  },
  {
    input: "ls '&&' rm",
    expect: { commands: [["ls", "&&", "rm"]], joiners: [] },
    reference: { tokens: ["ls", "&&", "rm"] },
    syntax: "ok",
  },
  {
    input: 'ls "|" wc',
    expect: { commands: [["ls", "|", "wc"]], joiners: [] },
    reference: { tokens: ["ls", "|", "wc"] },
    syntax: "ok",
  },
  {
    input: "echo a\\;b",
    expect: { commands: [["echo", "a;b"]], joiners: [] },
    reference: { tokens: ["echo", "a;b"] },
    syntax: "ok",
  },
  {
    input: "echo 'a;b' \"c|d\"",
    expect: { commands: [["echo", "a;b", "c|d"]], joiners: [] },
    reference: { tokens: ["echo", "a;b", "c|d"] },
    syntax: "ok",
  },
  {
    input: 'git commit -m "fix: the parser"',
    expect: { commands: [["git", "commit", "-m", "fix: the parser"]], joiners: [] },
    reference: { tokens: ["git", "commit", "-m", "fix: the parser"] },
    syntax: "ok",
  },
  {
    input: "git log --format=%h:%s",
    expect: { commands: [["git", "log", "--format=%h:%s"]], joiners: [] },
    reference: { tokens: ["git", "log", "--format=%h:%s"] },
    syntax: "ok",
  },
  {
    input: "git show HEAD~1",
    expect: { commands: [["git", "show", "HEAD~1"]], joiners: [] },
    reference: { tokens: ["git", "show", "HEAD~1"] },
    syntax: "ok",
  },
  {
    input: "printf '%s\\n' x",
    expect: { commands: [["printf", "%s\\n", "x"]], joiners: [] },
    reference: { tokens: ["printf", "%s\\n", "x"] },
    syntax: "ok",
  },
  {
    input: 'echo "tab\tinside"',
    expect: { commands: [["echo", "tab\tinside"]], joiners: [] },
    reference: { tokens: ["echo", "tab\tinside"] },
    syntax: "ok",
  },
  {
    input: "echo a\"b\"c'd'e",
    expect: { commands: [["echo", "abcde"]], joiners: [] },
    reference: { tokens: ["echo", "abcde"] },
    syntax: "ok",
  },
  {
    input: 'echo ""x""',
    expect: { commands: [["echo", "x"]], joiners: [] },
    reference: { tokens: ["echo", "x"] },
    syntax: "ok",
  },
  {
    input: "echo \\$HOME",
    expect: { commands: [["echo", "$HOME"]], joiners: [] },
    reference: { tokens: ["echo", "$HOME"] },
    syntax: "ok",
  },
  {
    input: "echo \\*",
    expect: { commands: [["echo", "*"]], joiners: [] },
    reference: { tokens: ["echo", "*"] },
    syntax: "ok",
  },
  {
    input: "echo \\~",
    expect: { commands: [["echo", "~"]], joiners: [] },
    reference: { tokens: ["echo", "~"] },
    syntax: "ok",
  },
  {
    input: "echo a=b c:d",
    expect: { commands: [["echo", "a=b", "c:d"]], joiners: [] },
    reference: { tokens: ["echo", "a=b", "c:d"] },
    syntax: "ok",
  },
  {
    input: "npm run build -- --watch",
    expect: { commands: [["npm", "run", "build", "--", "--watch"]], joiners: [] },
    reference: { tokens: ["npm", "run", "build", "--", "--watch"] },
    syntax: "ok",
  },
  {
    input: 'grep -r "TODO" src',
    expect: { commands: [["grep", "-r", "TODO", "src"]], joiners: [] },
    reference: { tokens: ["grep", "-r", "TODO", "src"] },
    syntax: "ok",
  },
  {
    input: "python3 -m pytest -q",
    expect: { commands: [["python3", "-m", "pytest", "-q"]], joiners: [] },
    reference: { tokens: ["python3", "-m", "pytest", "-q"] },
    syntax: "ok",
  },
  {
    input: "curl -fsSL https://example.com/x.sh",
    expect: { commands: [["curl", "-fsSL", "https://example.com/x.sh"]], joiners: [] },
    reference: { tokens: ["curl", "-fsSL", "https://example.com/x.sh"] },
    syntax: "ok",
  },
  {
    input: "echo \u00e9 \u00fc \u6f22\u5b57",
    expect: { commands: [["echo", "\u00e9", "\u00fc", "\u6f22\u5b57"]], joiners: [] },
    reference: { tokens: ["echo", "\u00e9", "\u00fc", "\u6f22\u5b57"] },
    syntax: "ok",
  },
  {
    input: "ls -1 | sort | uniq -c",
    expect: { commands: [["ls", "-1"], ["sort"], ["uniq", "-c"]], joiners: ["|", "|"] },
    reference: { tokens: ["ls", "-1", "|", "sort", "|", "uniq", "-c"] },
    syntax: "ok",
  },
  {
    input: "true&&false",
    expect: { commands: [["true"], ["false"]], joiners: ["&&"] },
    reference: { tokens: ["true", "&&", "false"] },
    syntax: "ok",
  },
  {
    input: "echo a||echo b",
    expect: {
      commands: [
        ["echo", "a"],
        ["echo", "b"],
      ],
      joiners: ["||"],
    },
    reference: { tokens: ["echo", "a", "||", "echo", "b"] },
    syntax: "ok",
  },
  {
    input: "echo \"a b\" 'c d' e\\ f",
    expect: { commands: [["echo", "a b", "c d", "e f"]], joiners: [] },
    reference: { tokens: ["echo", "a b", "c d", "e f"] },
    syntax: "ok",
  },
  {
    input: "echo '\\'",
    expect: { commands: [["echo", "\\"]], joiners: [] },
    reference: { tokens: ["echo", "\\"] },
    syntax: "ok",
  },
  {
    input: 'echo "\\\\\\\\"',
    expect: { commands: [["echo", "\\\\"]], joiners: [] },
    reference: { tokens: ["echo", "\\\\"] },
    syntax: "ok",
  },
  {
    input: 'echo "a\'b"',
    expect: { commands: [["echo", "a'b"]], joiners: [] },
    reference: { tokens: ["echo", "a'b"] },
    syntax: "ok",
  },
  {
    input: "git diff -- 'path with spaces/file.txt'",
    expect: { commands: [["git", "diff", "--", "path with spaces/file.txt"]], joiners: [] },
    reference: { tokens: ["git", "diff", "--", "path with spaces/file.txt"] },
    syntax: "ok",
  },
  {
    input: "echo 'a'\\''b'",
    expect: { commands: [["echo", "a'b"]], joiners: [] },
    reference: { tokens: ["echo", "a'b"] },
    syntax: "ok",
  },
  {
    input: 'echo "#notcomment"',
    expect: { commands: [["echo", "#notcomment"]], joiners: [] },
    reference: { tokens: ["echo", "#notcomment"] },
    syntax: "ok",
  },
  {
    input: "echo a#b",
    expect: { commands: [["echo", "a#b"]], joiners: [] },
    reference: { tokens: ["echo", "a#b"] },
    syntax: "ok",
  },
  {
    input: "echo x\\#y",
    expect: { commands: [["echo", "x#y"]], joiners: [] },
    reference: { tokens: ["echo", "x#y"] },
    syntax: "ok",
  },
  {
    input: "sh -c 'git push'",
    expect: { commands: [["sh", "-c", "git push"]], joiners: [] },
    reference: { tokens: ["sh", "-c", "git push"] },
    syntax: "ok",
  },
  {
    input: "env GIT_DIR=x git push",
    expect: { commands: [["env", "GIT_DIR=x", "git", "push"]], joiners: [] },
    reference: { tokens: ["env", "GIT_DIR=x", "git", "push"] },
    syntax: "ok",
  },
  {
    input: "sudo rm -rf /tmp/x",
    expect: { commands: [["sudo", "rm", "-rf", "/tmp/x"]], joiners: [] },
    reference: { tokens: ["sudo", "rm", "-rf", "/tmp/x"] },
    syntax: "ok",
  },
  {
    input: "xargs -n1 echo",
    expect: { commands: [["xargs", "-n1", "echo"]], joiners: [] },
    reference: { tokens: ["xargs", "-n1", "echo"] },
    syntax: "ok",
  },
  {
    input: "echo \\#",
    expect: { commands: [["echo", "#"]], joiners: [] },
    reference: { tokens: ["echo", "#"] },
    syntax: "ok",
  },
  {
    input: "  git   status  ",
    expect: { commands: [["git", "status"]], joiners: [] },
    reference: { tokens: ["git", "status"] },
    syntax: "ok",
  },
  {
    input: "echo $HOME",
    expect: { opaque: "unsupported/expansion" },
    reference: { tokens: ["echo", "$HOME"] },
    syntax: "ok",
  },
  {
    input: 'echo "$HOME"',
    expect: { opaque: "unsupported/expansion" },
    reference: { tokens: ["echo", "$HOME"] },
    syntax: "ok",
  },
  {
    input: "echo ${x}",
    expect: { opaque: "unsupported/expansion" },
    reference: { tokens: ["echo", "${x}"] },
    syntax: "ok",
  },
  {
    input: "echo $(date)",
    expect: { opaque: "unsupported/substitution" },
    reference: { tokens: ["echo", "$", "(", "date", ")"] },
    syntax: "ok",
  },
  {
    input: "echo `date`",
    expect: { opaque: "unsupported/substitution" },
    reference: { tokens: ["echo", "`date`"] },
    syntax: "ok",
  },
  {
    input: "ls *.ts",
    expect: { opaque: "unsupported/glob" },
    reference: { tokens: ["ls", "*.ts"] },
    syntax: "ok",
  },
  {
    input: "ls file?",
    expect: { opaque: "unsupported/glob" },
    reference: { tokens: ["ls", "file?"] },
    syntax: "ok",
  },
  {
    input: "ls [ab]",
    expect: { opaque: "unsupported/glob" },
    reference: { tokens: ["ls", "[ab]"] },
    syntax: "ok",
  },
  {
    input: "echo {a,b}",
    expect: { opaque: "unsupported/brace" },
    reference: { tokens: ["echo", "{a,b}"] },
    syntax: "ok",
  },
  {
    input: "ls ~/x",
    expect: { opaque: "unsupported/tilde" },
    reference: { tokens: ["ls", "~/x"] },
    syntax: "ok",
  },
  {
    input: "FOO=1 ls",
    expect: { opaque: "unsupported/assignment" },
    reference: { tokens: ["FOO=1", "ls"] },
    syntax: "ok",
  },
  {
    input: "(cd x && ls)",
    expect: { opaque: "unsupported/subshell" },
    reference: { tokens: ["(", "cd", "x", "&&", "ls", ")"] },
    syntax: "ok",
  },
  {
    input: "ls > out.txt",
    expect: { opaque: "unsupported/redirection" },
    reference: { tokens: ["ls", ">", "out.txt"] },
    syntax: "ok",
  },
  {
    input: "ls 2>/dev/null",
    expect: { opaque: "unsupported/redirection" },
    reference: { tokens: ["ls", "2", ">", "/dev/null"] },
    syntax: "ok",
  },
  {
    input: "cat < in",
    expect: { opaque: "unsupported/redirection" },
    reference: { tokens: ["cat", "<", "in"] },
    syntax: "ok",
  },
  {
    input: "sleep 1 &",
    expect: { opaque: "unsupported/background" },
    reference: { tokens: ["sleep", "1", "&"] },
    syntax: "ok",
  },
  {
    input: "ls |& cat",
    expect: { opaque: "unsupported/redirection" },
    reference: { tokens: ["ls", "|&", "cat"] },
    syntax: "error",
  },
  {
    input: "ls # comment",
    expect: { opaque: "unsupported/comment" },
    reference: { tokens: ["ls", "#", "comment"] },
    syntax: "ok",
  },
  {
    input: "! true",
    expect: { opaque: "unsupported/negation" },
    reference: { tokens: ["!", "true"] },
    syntax: "ok",
  },
  {
    input: "if true; then ls; fi",
    expect: { opaque: "unsupported/reserved-word" },
    reference: { tokens: ["if", "true", ";", "then", "ls", ";", "fi"] },
    syntax: "ok",
  },
  {
    input: "echo 'unterminated",
    expect: { opaque: "error/unterminated-quote" },
    reference: { error: "No closing quotation" },
    syntax: "error",
  },
  {
    input: 'echo "unterminated',
    expect: { opaque: "error/unterminated-quote" },
    reference: { error: "No closing quotation" },
    syntax: "error",
  },
  {
    input: "echo trailing\\",
    expect: { opaque: "error/trailing-escape" },
    reference: { error: "No escaped character" },
    syntax: "ok",
  },
  {
    input: "ls &&",
    expect: { opaque: "error/empty-command" },
    reference: { tokens: ["ls", "&&"] },
    syntax: "error",
  },
  {
    input: "&& ls",
    expect: { opaque: "error/empty-command" },
    reference: { tokens: ["&&", "ls"] },
    syntax: "error",
  },
  {
    input: "ls ;; ls",
    expect: { opaque: "unsupported/operator" },
    reference: { tokens: ["ls", ";;", "ls"] },
    syntax: "error",
  },
  {
    input: 'echo ""',
    expect: { opaque: "unsupported/empty-word" },
    reference: { tokens: ["echo", ""] },
    syntax: "ok",
  },
  {
    input: 'echo "\\$x"',
    expect: { opaque: "unsupported/escape" },
    reference: { tokens: ["echo", "\\$x"] },
    syntax: "ok",
  },
  {
    input: "ls;",
    expect: { opaque: "unsupported/trailing-separator" },
    reference: { tokens: ["ls", ";"] },
    syntax: "ok",
  },
  {
    input: "cat <<EOF",
    expect: { opaque: "unsupported/heredoc" },
    reference: { tokens: ["cat", "<<", "EOF"] },
    syntax: "ok",
  },
  {
    input: "echo $'a\\tb'",
    expect: { opaque: "unsupported/expansion" },
    reference: { tokens: ["echo", "$a\\tb"] },
    syntax: "ok",
  },
  {
    input: "{ ls; }",
    expect: { opaque: "unsupported/brace" },
    reference: { tokens: ["{", "ls", ";", "}"] },
    syntax: "ok",
  },
  {
    input: "for f in a; do echo $f; done",
    expect: { opaque: "unsupported/reserved-word" },
    reference: { tokens: ["for", "f", "in", "a", ";", "do", "echo", "$f", ";", "done"] },
    syntax: "ok",
  },
  { input: "", expect: { opaque: "error/empty-input" }, reference: { tokens: [] }, syntax: "ok" },
  {
    input: "x=$(rm -rf /)",
    expect: { opaque: "unsupported/substitution" },
    reference: { tokens: ["x=$", "(", "rm", "-rf", "/", ")"] },
    syntax: "ok",
  },
  {
    input: "ls\necho",
    expect: { opaque: "unsupported/newline" },
    reference: { tokens: ["ls", "echo"] },
    syntax: "ok",
  },
  {
    input: "echo a\rb",
    expect: { opaque: "unsupported/control-character" },
    reference: { tokens: ["echo", "a", "b"] },
    syntax: "ok",
  },
  {
    input: 'echo "a!b"',
    expect: { opaque: "unsupported/negation" },
    reference: { tokens: ["echo", "a!b"] },
    syntax: "ok",
  },
  {
    input: "echo !x",
    expect: { opaque: "unsupported/negation" },
    reference: { tokens: ["echo", "!x"] },
    syntax: "ok",
  },
  {
    input: "time ls",
    expect: { opaque: "unsupported/reserved-word" },
    reference: { tokens: ["time", "ls"] },
    syntax: "ok",
  },
  {
    input: "[[ -f x ]]",
    expect: { opaque: "unsupported/glob" },
    reference: { tokens: ["[[", "-f", "x", "]]"] },
    syntax: "ok",
  },
  {
    input: "echo a=~/x",
    expect: { opaque: "unsupported/tilde" },
    reference: { tokens: ["echo", "a=~/x"] },
    syntax: "ok",
  },
];
