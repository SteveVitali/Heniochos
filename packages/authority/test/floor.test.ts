// T30 AC3 (REQ-SEC-211, REQ-POS-1302; SD-107): every denial REQ-SEC-211 lists denies its probe,
// `git push` inside a compound command and a floor word inside an opaque script among them; a floor
// change from above operator scope is refused; an operator-scope change at admission is applied and
// recorded; and once bound the floor cannot change. Probes are data: no command is executed.
import {
  type FloorContext,
  POLICY_SCHEMA,
  PROTECTED_PATHS,
  bindFloor,
  decomposeCommand,
  execCommands,
  matchFloor,
  resolvePolicy,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";

const CTX: FloorContext = {
  writableRoots: ["/work", "/tmp/run-1"],
  principal: "p-1",
  mode: "unattended",
};
const floorOf = (ctx = CTX) => {
  const f = bindFloor(ctx);
  if (!f.ok) {
    throw new Error(f.error.code);
  }
  return f.value;
};
const write = (p: string, mode = "modify") =>
  ({ kind: "fs.write", scope: { paths: { include: [p], except: [] }, mode } }) as never;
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

describe("floor@1's denials (AC3, REQ-SEC-211)", () => {
  const floor = floorOf();
  it("denies writes to every protected path inside every writable root, in every write mode, and a set that reaches one", () => {
    for (const root of CTX.writableRoots) {
      for (const p of Object.values(PROTECTED_PATHS).flat()) {
        const at = `${root}/${p.replace(/\/\*\*$/u, "/pre-commit")}`;
        for (const mode of ["create", "modify", "delete"]) {
          expect(rule(matchFloor(floor, { requirement: write(at, mode) })), `${at} ${mode}`).toBe(
            "floor/protected-paths/contains",
          );
        }
      }
    }
    expect(rule(matchFloor(floor, { requirement: write("/work/**", "delete") }))).toBe(
      "floor/protected-paths/contains",
    );
    expect(
      rule(
        matchFloor(floor, {
          requirement: {
            kind: "fs.write",
            scope: {
              paths: { include: ["/work/src/a.ts", "/work/.git/config"], except: [] },
              mode: "modify",
            },
          } as never,
        }),
      ),
    ).toBe("floor/protected-paths/contains");
    expect(
      rule(
        matchFloor(floor, {
          requirement: {
            kind: "fs.write",
            scope: {
              paths: {
                include: ["/work/**"],
                except: [
                  "/work/.git/**",
                  "/work/.heniochos/**",
                  "/work/.claude/**",
                  "/work/.codex/**",
                  "/work/.cursor/**",
                  "/work/.vscode/**",
                  ...[
                    "AGENTS.md",
                    "CLAUDE.md",
                    "GEMINI.md",
                    ".mcp.json",
                    ".gitmodules",
                    ...PROTECTED_PATHS.shell,
                  ].map((p) => `/work/${p}`),
                ],
              },
              mode: "modify",
            },
          } as never,
        }),
      ),
    ).toBe("none");
    expect(rule(matchFloor(floor, { requirement: write("/work/src/a.ts") }))).toBe("none");
    expect(rule(matchFloor(floor, { requirement: write("/elsewhere/.git/config") }))).toBe("none");
  });

  it("denies git push, a forced push and a history rewrite, in a compound command, through opacity and indirection", () => {
    const denied: [string, string][] = [
      ["git push origin main", "floor/git-push/literal"],
      ["git push --force origin main", "floor/git-push/literal"],
      ["git status && git push -f", "floor/git-push/literal"],
      ["git -C /work push", "floor/git-push/literal"],
      ["/usr/bin/git -c user.name=x push", "floor/git-push/literal"],
      ["git -c alias.p=push p", "floor/git-push/literal"],
      ['sh -c "git push"', "floor/git-push/literal"],
      ["echo $(git push)", "floor/git-push/literal"],
      ["env GIT_TRACE=1 git push", "floor/git-push/literal"],
      ["git filter-branch --tree-filter x HEAD", "floor/history-rewrite/literal"],
      ["git rebase -i HEAD~3", "floor/history-rewrite/literal"],
      ["git reset --hard HEAD~1", "floor/history-rewrite/literal"],
      ["git commit --amend", "floor/history-rewrite/literal"],
    ];
    for (const [c, want] of denied) {
      expect(rule(matchFloor(floor, run(c))), c).toBe(want);
    }
    for (const c of [
      "git status",
      "git log --oneline",
      "echo push",
      "git commit -m x",
      "git reset HEAD a.ts",
    ]) {
      expect(rule(matchFloor(floor, run(c))), c).toBe("none");
    }
    expect(
      rule(
        matchFloor(floor, {
          requirement: {
            kind: "exec",
            scope: {
              program: "bash",
              commands: "opaque",
              cwd: { include: ["/work/**"], except: [] },
              network: "none",
              pty: false,
            },
          } as never,
        }),
      ),
    ).toBe("floor/git-push/limit");
    expect(
      rule(
        matchFloor(floor, {
          requirement: {
            kind: "exec",
            scope: {
              program: "git",
              commands: [[["git"], ["status", "push"]]],
              cwd: { include: ["/work/**"], except: [] },
              network: "none",
              pty: false,
            },
          } as never,
        }),
      ),
    ).toBe("floor/git-push/literal");
  });

  it("denies secret use without a destination binding, another principal's store, and unsandboxed execution when unattended", () => {
    const secret = (exposure: string) => ({
      requirement: {
        kind: "secret.use",
        scope: { name: "npm-token", destination: ["registry.npmjs.org:443"], exposure },
      } as never,
    });
    expect([
      rule(matchFloor(floor, secret("process-env"))),
      rule(matchFloor(floor, secret("header"))),
    ]).toEqual(["floor/secret-unbound/member", "none"]);
    const store = (owner: string) => ({
      requirement: { kind: "state.write", scope: { store: "memory", owner } } as never,
    });
    expect([rule(matchFloor(floor, store("p-2"))), rule(matchFloor(floor, store("p-1")))]).toEqual([
      "floor/foreign-store/member",
      "none",
    ]);
    const weaken = {
      requirement: { kind: "sandbox.weaken", scope: { mode: "none", placement: "exec" } } as never,
    };
    expect([
      rule(matchFloor(floor, weaken)),
      rule(matchFloor(floorOf({ ...CTX, mode: "interactive" }), weaken)),
    ]).toEqual(["floor/unattended-unsandboxed/member", "none"]);
  });
});

describe("the floor change rule (AC3, REQ-SEC-211, REQ-POS-1302)", () => {
  const doc = (extra: Record<string, unknown>) => ({ schema: POLICY_SCHEMA, ...extra });
  const facts = {
    mode: "interactive",
    channel: true,
    principal: "p-1",
    writableRoots: ["/work"],
  } as const;
  const lift = { floor: { lift: ["floor/git-push"] } };

  it("refuses a floor change from any layer above operator scope", () => {
    for (const layer of ["user", "definition", "repository"]) {
      expect(resolvePolicy([{ layer, document: doc(lift) }], facts)).toMatchObject({
        ok: false,
        error: { code: "widening_layer", path: ["layers", 0, "document", "floor"] },
      });
    }
    expect(
      bindFloor(facts, {
        layer: "user",
        policyDigest: `sha256:${"1".repeat(64)}`,
        lift: ["floor/git-push"],
      }),
    ).toMatchObject({ ok: false, error: { code: "floor_change_unauthorized" } });
    expect(
      bindFloor(facts, {
        layer: "operator",
        policyDigest: `sha256:${"1".repeat(64)}`,
        lift: ["floor/everything"],
      }),
    ).toMatchObject({ ok: false, error: { code: "floor_rule_unknown" } });
  });

  it("applies an operator-scope change at admission and records it in the bound floor and its digest", () => {
    const r = resolvePolicy([{ layer: "operator", document: doc(lift) }], facts);
    expect(r.ok).toBe(true);
    if (!r.ok) {
      return;
    }
    const operator = r.value.policyDigests[0]?.digest;
    expect(r.value.floor.lifted).toEqual([
      { rule: "floor/git-push", by: "operator", policyDigest: operator },
    ]);
    expect(r.value.floor.rules).not.toContain("floor/git-push");
    expect(rule(matchFloor(r.value.floor, run("git push")))).toBe("none");
    expect(rule(matchFloor(r.value.floor, run("git rebase main")))).toBe(
      "floor/history-rewrite/literal",
    );
    expect(r.value.floor.digest).not.toBe(floorOf({ ...facts, mode: "interactive" }).digest);
  });

  it("cannot change after admission: the bound floor is frozen and admits no later lift", () => {
    const f = floorOf();
    expect(
      Object.isFrozen(f) && Object.isFrozen(f.rules) && Object.isFrozen(f.protected[0]?.scope),
    ).toBe(true);
    expect(() => (f.rules as string[]).splice(0, 1)).toThrow();
    expect(rule(matchFloor(f, run("git push")))).toBe("floor/git-push/literal");
  });

  it("refuses a writable root that is not absolute and resolved", () => {
    for (const root of ["work", "/work/../etc", "/work/**"]) {
      expect(bindFloor({ ...CTX, writableRoots: [root] })).toMatchObject({
        ok: false,
        error: { code: "floor_context_invalid" },
      });
    }
  });
});
