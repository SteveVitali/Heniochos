import "./no-network.js";
// FIX.2 AC1 to AC3 (ADR-361; REQ-SEC-211, REQ-SEC-214): the floor's `git` rule reads an alias from every
// command-line and environment source, under the first active of its two rules, and reads assignment
// values, later `git` words and `ext::` texts as scripts, in turn, to the literal depth limit, failing
// closed past it. Every vector is a requirement under a broad grant (`commands: "opaque"`) with the
// command as the probe's; config read from a file, programs found on a path and hooks are the
// sandbox's. Probes are data: no command is executed and no repository is touched.
import type { Digest } from "@heniochos/contracts";
import {
  DECIDE_VERSION,
  LITERAL_LIMITS,
  type FloorContext,
  type FloorRuleId,
  type GrantSetView,
  bindFloor,
  decideEffect,
  decomposeCommand,
  denyViews,
  matchFloor,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { GR, R, admitRun, context, effect } from "./decide-support.js";

const CTX: FloorContext = {
  writableRoots: ["/work", "/tmp/run-1"],
  principal: "p-1",
  mode: "unattended",
};
/** The bound floor, less the rules an operator-scope policy lifts. */
const floorOf = (lift: readonly FloorRuleId[] = []) => {
  const f = bindFloor(
    CTX,
    lift.length
      ? { layer: "operator", policyDigest: `sha256:${"4".repeat(64)}` as Digest, lift }
      : undefined,
  );
  if (!f.ok) {
    throw new Error(f.error.code);
  }
  return f.value;
};
const FLOOR = floorOf();
const broad = (commands: unknown = "opaque") =>
  ({
    kind: "exec",
    scope: {
      program: "bash",
      commands,
      cwd: { include: ["/work/**"], except: [] },
      network: "none",
      pty: false,
    },
  }) as never;
const rule = (m: ReturnType<typeof matchFloor>) => (m ? `${m.rule}/${m.via}` : "none");
const floorRule = (command: string, floor = FLOOR) =>
  rule(matchFloor(floor, { requirement: broad(), command }));
const PUSH = "floor/git-push/literal";
const REWRITE = "floor/history-rewrite/literal";
const LIMIT = "floor/git-push/limit";
const reads = (rows: readonly (readonly [string, string])[], floor = FLOOR) => {
  for (const [c, want] of rows) {
    expect.soft(floorRule(c, floor), c).toBe(want);
  }
};
/** `x` inside `n` nested double-quoted strings, each escaped as the lexer reads it. */
const nested = (n: number) => {
  let t = "x";
  for (let i = 0; i < n; i++) {
    t = `"${t.replace(/[\\"]/gu, "\\$&")}"`;
  }
  return t;
};

describe("AC1: an alias from every command-line and environment source", () => {
  it("denies an alias set by --config-env, GIT_CONFIG_KEY_<n> or GIT_CONFIG_PARAMETERS", () => {
    reads([
      ["git --config-env=alias.p=V p", PUSH],
      ["git --config-env alias.p=V p", PUSH],
      ["git --config-env=ALIAS.P=V p", PUSH],
      ["GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=alias.p GIT_CONFIG_VALUE_0=push git p", PUSH],
      ["env GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=alias.p GIT_CONFIG_VALUE_0=push git p", PUSH],
      ["export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=alias.p GIT_CONFIG_VALUE_0=push; git p", PUSH],
      [`GIT_CONFIG_PARAMETERS="'alias.p'='push'" git p`, PUSH],
      [`env GIT_CONFIG_PARAMETERS="'alias.p'='push'" git p`, PUSH],
      [
        `sh -c "export GIT_CONFIG_KEY_0=alias.p GIT_CONFIG_COUNT=1 GIT_CONFIG_VALUE_0=push; git p"`,
        PUSH,
      ],
    ]);
  });

  it("denies an alias as a history rewrite when floor/git-push alone is lifted, and none when both are", () => {
    const aliases = ['git -c "alias.r=reset --hard" r HEAD~1', "git --config-env=alias.r=V r"];
    reads(
      aliases.map((c) => [c, REWRITE]),
      floorOf(["floor/git-push"]),
    );
    reads(
      aliases.map((c) => [c, "none"]),
      floorOf(["floor/git-push", "floor/history-rewrite"]),
    );
  });

  it("permits other config entries, an alias entry with no git run, and the vectors left to the sandbox", () => {
    reads(
      [
        "git --config-env=user.name=V commit -m x",
        "env GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=user.name GIT_CONFIG_VALUE_0=x git commit -m x",
        `env GIT_CONFIG_PARAMETERS="'user.name'='x'" git status`,
        "export GIT_CONFIG_KEY_0=alias.p",
        // Config read from a file, a repository the box can write and a program found on a path
        // (ADR-361 decision 4).
        "git -c include.path=/work/x.cfg p",
        "env GIT_CONFIG_GLOBAL=/work/x.cfg git p",
        "git -C /work/sub p",
        "git --exec-path=/work/bin p",
      ].map((c) => [c, "none"]),
    );
  });

  it("keeps the inline -c alias, folded as FIX.1 reads it", () => {
    reads([
      ["git -c alias.p=push p", PUSH],
      ["git -c ALIAS.p=push p", PUSH],
    ]);
  });
});

describe("AC2: values and later git words read as scripts", () => {
  it("denies a push a config value, an assignment, a later word or an ext:: text names", () => {
    reads([
      [`git -c "core.editor=git push origin main #" commit`, PUSH],
      [`git -c "core.sshCommand=git push x" fetch`, PUSH],
      [`env GIT_EDITOR="git push x" git commit`, PUSH],
      [`env EDITOR="git push x" git commit`, PUSH],
      [`export GIT_SSH_COMMAND="git push x"; git fetch`, PUSH],
      [
        `env GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.editor GIT_CONFIG_VALUE_0="git push x #" git commit`,
        PUSH,
      ],
      [`git -c protocol.ext.allow=always ls-remote "ext::git push x"`, PUSH],
      [`git -c protocol.ext.allow=always ls-remote "EXT::git push x"`, PUSH],
      [`git -c protocol.ext.allow=always -c "remote.z.url=ext::git push x" ls-remote z`, PUSH],
      [`git -c protocol.ext.allow=always -c "url.ext::git push x.insteadOf=z" ls-remote z`, PUSH],
      [`git -c protocol.ext.allow=always ls-remote "ext::sh -c git% push% x"`, PUSH],
      [`git ls-remote --upload-pack="git push x #" .`, PUSH],
      [`git submodule foreach "git push x"`, PUSH],
    ]);
  });

  it("reads a value run's own later words and ext:: texts in turn, and git's ! snippet", () => {
    reads([
      [
        String.raw`git -c 'core.editor=git ls-remote --upload-pack=git\ push\ x\ \# .' commit`,
        PUSH,
      ],
      [
        String.raw`git -c protocol.ext.allow=always -c 'core.editor=git ls-remote ext::git\ push\ x' commit`,
        PUSH,
      ],
      [`git -c 'credential.helper=!git push x HEAD #' credential fill`, PUSH],
      [
        `env GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=credential.helper GIT_CONFIG_VALUE_0='!git push x #' git credential fill`,
        PUSH,
      ],
    ]);
  });

  it("denies a rewrite a value names under a lift of floor/git-push, and keeps the landed denial", () => {
    reads([[`git -c "core.pager=git rebase main" log`, REWRITE]], floorOf(["floor/git-push"]));
    reads([[`GIT_EDITOR="git push x" git commit`, PUSH]]);
  });

  it("permits values that name no push or rewrite", () => {
    reads(
      [
        "env GIT_EDITOR=vim git commit",
        "git -c core.editor=nano commit",
        "git -c protocol.ext.allow=never ls-remote origin",
        "env GIT_TRACE=1 git status",
        "make MSG=hello",
        "make A=b=c=d=e",
      ].map((c) => [c, "none"]),
    );
  });

  it("names its accepted false denials: a message or value naming a push, and a value nested past the limit", () => {
    reads([
      [`make MSG="git push later"`, PUSH],
      [`git commit -m "explain git push"`, PUSH],
      ["make A=b=c=d=e=f", LIMIT],
    ]);
  });

  it("reads a requirement's pattern runs the same way, with no command", () => {
    const pattern = (commands: unknown) =>
      rule(matchFloor(FLOOR, { requirement: broad(commands) }));
    expect(pattern([[["env"], ["GIT_EDITOR=git push x"], ["git"], ["commit"]]])).toBe(PUSH);
    expect(pattern([[["git"], ["--config-env=alias.p=V"], ["p"]]])).toBe(PUSH);
    expect(pattern([[["git"], ["-c"], ["core.editor=nano"], ["commit"]]])).toBe("none");
  });

  it("fails closed on a -c value nested past the depth limit, which the deny views read untruncated", () => {
    const command = `git -c 'core.editor=${nested(LITERAL_LIMITS.maxDepth + 1)}' commit`;
    const d = decomposeCommand(command);
    expect(d.kind).toBe("commands");
    expect(denyViews(d).truncated).toBe(false);
    expect(floorRule(command)).toBe(LIMIT);
    expect(floorRule(`git -c 'core.editor=${nested(LITERAL_LIMITS.maxDepth - 1)}' commit`)).toBe(
      "none",
    );
  });
});

describe("AC3: the decision and its version", () => {
  const decide = (view: GrantSetView, command: string) =>
    decideEffect({
      effect: effect([R.exec()], "irreversible"),
      context: context(),
      grants: view,
      facts: { command },
    });

  it("denies by the floor first under a broad exec grant, and permits git status", async () => {
    const view = (await admitRun([GR.exec])).view();
    for (const command of [
      "git --config-env=alias.p=V p",
      "env GIT_EDITOR='git push x' git commit",
    ]) {
      expect(decide(view, command), command).toMatchObject({
        verdict: "deny",
        basis: "floor",
        ruleIds: ["floor/git-push"],
      });
    }
    expect(
      decideEffect({
        effect: effect([R.exec()]),
        context: context(),
        grants: view,
        facts: { command: "git status" },
      }),
    ).toMatchObject({ verdict: "permit" });
    expect(DECIDE_VERSION).toBe("heniochos/authority-decide@4");
  });
});
