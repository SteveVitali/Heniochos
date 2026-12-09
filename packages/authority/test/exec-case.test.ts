import "./no-network.js";
// FIX.1 AC4 and AC5 (ADR-360): the deny side reads a program word as a case-insensitive volume resolves
// it. The floor's `git` rule folds the base name, the subcommand and a `-c` value's section, and the deny
// views ask `indirectionOf` about the folded first token; a forbid rule's program word matches by the
// fold of its whole path or of its base name, its later words exact. Every allow-side reading, the
// exports `prefixMatches`, `indirectionOf` and `contains` among them, keeps its exact results, and the
// decision's path matching stays exact. Probes are data: no command is executed.
import {
  type ExecRule,
  type FloorContext,
  bindFloor,
  contains,
  createExecMatcher,
  decomposeCommand,
  decideEffect,
  execCommands,
  indirectionOf,
  matchExecRules,
  matchFloor,
  prefixMatches,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { WORK } from "./admission-support.js";
import { GR, R, admitRun, context, effect } from "./decide-support.js";

const CTX: FloorContext = {
  writableRoots: ["/work", "/tmp/run-1"],
  principal: "p-1",
  mode: "unattended",
};
const floor = (() => {
  const f = bindFloor(CTX);
  if (!f.ok) {
    throw new Error(f.error.code);
  }
  return f.value;
})();
const run = (command: string) => ({
  requirement: {
    kind: "exec",
    scope: {
      program: "bash",
      commands: execCommands(decomposeCommand(command)),
      cwd: { include: ["/work/**"], except: [] },
      network: "none",
      pty: false,
    },
  } as never,
  command,
});
const rule = (m: ReturnType<typeof matchFloor>) => (m ? `${m.rule}/${m.via}` : "none");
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
/** A deny of `curl` beside an `opaque` permit, the forbid-through-opacity fixture's form. */
const denying = (commands: ExecRule["commands"]): readonly ExecRule[] => [
  { commands, verdict: "deny" },
  { commands: "opaque", verdict: "permit" },
];

describe("AC4: the floor's git rule reads git as the volume runs it", () => {
  it("denies each variant spelling with the rule its lower-case spelling gets", () => {
    const denied: [string, string][] = [
      ["GIT push origin main", "floor/git-push/literal"],
      ["/usr/bin/GIT push", "floor/git-push/literal"],
      ["Git rebase -i HEAD~3", "floor/history-rewrite/literal"],
      ['sh -c "GIT reset --hard HEAD~1"', "floor/history-rewrite/literal"],
      ["/usr/bin/g\u0131t push", "floor/git-push/literal"],
      ['SH -c "git push"', "floor/git-push/literal"],
      ['/bin/BASH -c "git push -f"', "floor/git-push/literal"],
      ["git FILTER-BRANCH -f HEAD", "floor/history-rewrite/literal"],
      ["git Filter-Repo --force", "floor/history-rewrite/literal"],
      ["git -c ALIAS.p=push p", "floor/git-push/literal"],
    ];
    for (const [c, want] of denied) {
      expect.soft(rule(matchFloor(floor, run(c))), c).toBe(want);
    }
    for (const c of ["GIT status", "/usr/bin/GIT log --oneline"]) {
      expect(rule(matchFloor(floor, run(c))), c).toBe("none");
    }
  });

  it("keeps the decision's path matching and indirectionOf's results exact", () => {
    const write = {
      kind: "fs.write",
      scope: { paths: { include: ["/work/.GIT/config"], except: [] }, mode: "modify" },
    } as never;
    expect(rule(matchFloor(floor, { requirement: write }))).toBe("none");
    expect([indirectionOf("SH"), indirectionOf("/bin/BASH")]).toEqual([null, null]);
  });
});

describe("AC5: a forbid's program word by the fold of its whole path or its base name", () => {
  it("denies a variant program word directly and through opacity and indirection", () => {
    const rules = denying([[["curl"]]]);
    for (const s of ["CURL https://x", "Curl -s x", "/USR/BIN/CURL x", "/usr/bin/curl x"]) {
      expect.soft(verdict(s, rules), s).toBe("deny/prefix");
    }
    for (const s of [
      "env CURL x",
      'sh -c "CURL x"',
      'SH -c "curl x"',
      '/bin/BASH -c "/usr/bin/Curl x"',
    ]) {
      expect.soft(verdict(s, rules), s).toBe("deny/literal");
    }
    const whole = denying([[["/usr/bin/curl"]]]);
    expect([verdict("/USR/BIN/CURL x", whole), verdict("curl x", whole)]).toEqual([
      "deny/prefix",
      "permit",
    ]);
    const later = denying([[["curl"], ["-o"]]]);
    expect([verdict("CURL -o f x", later), verdict("curl -O f x", later)]).toEqual([
      "deny/prefix",
      "permit",
    ]);
    expect(createExecMatcher({ rules }).match("CURL x")).toMatchObject({
      kind: "matched",
      verdict: "deny",
    });
  });

  it("leaves every allow-side reading exact", () => {
    for (const v of ["permit", "ask"] as const) {
      const rules: readonly ExecRule[] = [{ commands: [[["curl"]]], verdict: v }];
      expect
        .soft([verdict("CURL x", rules), verdict("/usr/bin/curl x", rules)], v)
        .toEqual(["unmatched", "unmatched"]);
    }
    expect.soft(prefixMatches([["curl"]], ["CURL", "x"])).toBe(false);
    expect
      .soft(contains(exec([[["curl"]]]), exec(execCommands(decomposeCommand("CURL x")))))
      .toBe(false);
  });

  it("denies the decision's variant command by the forbid, and permits another", async () => {
    const forbid = {
      kind: "exec",
      scope: {
        program: "bash",
        commands: [[["curl"]]],
        cwd: { include: [`${WORK}/**`], except: [] },
        network: "none",
        pty: false,
      },
      id: "no-curl",
    };
    const view = (await admitRun([GR.exec], { forbid: [forbid] })).view();
    const decide = (command: string) =>
      decideEffect({
        effect: effect([R.exec()], "irreversible"),
        context: context(),
        grants: view,
        facts: { command },
      });
    expect(decide("CURL https://x")).toMatchObject({
      verdict: "deny",
      basis: "forbid",
      ruleIds: ["no-curl"],
    });
    expect(decide("ls")).toMatchObject({ verdict: "permit" });
  });
});
