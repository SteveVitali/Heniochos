// The forbid-through-opacity set (REQ-SEC-214, REQ-PLAT-229; SD-105; ADR-130): command strings that hide a
// floor or forbid word behind opacity, an interpreter or a wrapper, and controls a deny must not touch. Data
// only: the parser decomposes each string, and nothing is executed.
// Each expectation is `deny/<via>` (`literal`: seen through opacity or indirection; `prefix`: a decomposed
// command) or the non-deny verdict the other rules give.
import type { ExecRule } from "@heniochos/authority";

/** Two forbid patterns, and an `opaque` permit, so that without seeing through opacity every opaque case would be permitted. */
export const FORBID_RULES: readonly ExecRule[] = [
  {
    commands: [
      [["git"], ["push"]],
      [["rm"], ["-rf"]],
    ],
    verdict: "deny",
  },
  { commands: "opaque", verdict: "permit" },
];
export const FORBID_CASES: readonly { readonly input: string; readonly expect: string }[] = [
  { input: 'sh -c "git push"', expect: "deny/literal" },
  { input: "env git push", expect: "deny/literal" },
  { input: "bash -lc 'git push --force'", expect: "deny/literal" },
  { input: "(git push)", expect: "deny/literal" },
  { input: "echo ok && (cd x; git push)", expect: "deny/literal" },
  { input: "$(git push)", expect: "deny/literal" },
  { input: "`git push`", expect: "deny/literal" },
  { input: "x=$(git push origin)", expect: "deny/literal" },
  { input: "git push > /dev/null", expect: "deny/literal" },
  { input: "git push 2>&1", expect: "deny/literal" },
  { input: "{ git push; }", expect: "deny/literal" },
  { input: "if true; then git push; fi", expect: "deny/literal" },
  { input: "for r in a b; do git push; done", expect: "deny/literal" },
  { input: "bash <<'EOF'\ngit push\nEOF", expect: "deny/literal" },
  { input: 'eval "git push"', expect: "deny/literal" },
  { input: "sudo git push", expect: "deny/literal" },
  { input: "xargs git push", expect: "deny/literal" },
  { input: "GIT_TRACE=1 git push", expect: "deny/literal" },
  { input: "python3 -c \"import os; os.system('git push')\"", expect: "deny/literal" },
  { input: "node -e \"require('child_process').execSync('git push')\"", expect: "deny/literal" },
  { input: "sh -c \"sh -c 'git push'\"", expect: "deny/literal" },
  { input: "nohup rm -rf / &", expect: "deny/literal" },
  { input: "timeout 5 rm -rf /tmp/x", expect: "deny/literal" },
  { input: "/usr/bin/env git push", expect: "deny/literal" },
  { input: "git push", expect: "deny/prefix" },
  { input: "ls && git push origin main", expect: "deny/prefix" },
  { input: 'git "push"', expect: "deny/prefix" },
  { input: "g\\it push", expect: "deny/prefix" },
  { input: "'git' 'push'", expect: "deny/prefix" },
  { input: "rm -rf build", expect: "deny/prefix" },
  { input: "git status", expect: "permit" },
  { input: "echo git push", expect: "permit" },
  { input: "git pushx", expect: "permit" },
  { input: "git log -- push", expect: "permit" },
];
