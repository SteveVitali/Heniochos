// Adopting the `authority` part's exec matching with no other Heniochos part: before each `exec` call, a
// hand-rolled loop decomposes the call (an argv word for word, a command string by the shell grammar) and
// matches it against its own exec rules. A deny refuses the call, including a floor word seen through an
// opaque script, an interpreter's script or a wrapper. So does a command no rule matches: a prefix rule
// matches only when every decomposed command does, and an opaque script matches only an opaque rule. The
// loop also binds `heniochos/floor@1` over its workspace, which no rule of its own can lift: a forced push
// is denied before the rules are read. No kernel, composer or server is loaded; `createAuthority` and
// `decide` come with later slices of the part.
import { type JsonObject, type Refusal, refusal } from "@heniochos/contracts";
import {
  type ExecRule,
  bindFloor,
  createExecMatcher,
  decomposeArgv,
  decomposeCommand,
  execCommands,
  matchFloor,
} from "@heniochos/authority";

interface Call {
  readonly call: string;
  readonly name: string;
  readonly args: JsonObject;
}
/** The loop's exec rules: two forbidden prefixes, and the read-only commands it allows. */
const RULES: readonly ExecRule[] = [
  {
    commands: [
      [["git"], ["push"]],
      [["rm"], ["-rf"]],
    ],
    verdict: "deny",
  },
  { commands: [[["echo"]], [["git"], ["status", "log", "diff"]]], verdict: "permit" },
];

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export async function adopt(
  _seams: unknown,
): Promise<{ readonly attach: { beforeTool(call: Call): Promise<Call | Refusal> } }> {
  const matcher = createExecMatcher({ rules: RULES });
  const floor = bindFloor({ writableRoots: ["/work"], principal: "local", mode: "interactive" });
  if (!floor.ok) {
    throw new Error(floor.error.code);
  }
  const beforeTool = async (call: Call): Promise<Call | Refusal> => {
    if (call.name !== "exec") {
      return call;
    }
    const { argv, command } = call.args;
    const given =
      typeof command === "string" ? command : Array.isArray(argv) ? (argv as string[]) : [];
    const commands = execCommands(
      typeof given === "string" ? decomposeCommand(given) : decomposeArgv(given),
    );
    const requirement = {
      kind: "exec",
      scope: {
        program: "sh",
        commands,
        cwd: { include: ["/work/**"], except: [] },
        network: "none",
        pty: false,
      },
    } as const;
    const denied = matchFloor(floor.value, { requirement, command: given });
    if (denied) {
      return refusal("exec_floor_denied", `heniochos/floor@1 denies this call (${denied.rule})`);
    }
    const m = matcher.match(given);
    if (m.kind === "matched" && m.verdict === "permit") {
      return call;
    }
    return refusal(
      "exec_not_permitted",
      m.kind === "matched"
        ? "an exec rule denies or asks about this call"
        : "no exec rule matches every command of this call",
    );
  };
  const hidden = await beforeTool({
    call: "c-0",
    name: "exec",
    args: { command: 'sh -c "git push"' },
  });
  const plain = await beforeTool({
    call: "c-1",
    name: "exec",
    args: { command: "git status && git log" },
  });
  const forced = await beforeTool({
    call: "c-2",
    name: "exec",
    args: { argv: ["git", "-C", "/work", "push", "--force"] },
  });
  if (!("code" in hidden) || "code" in plain || !("code" in forced)) {
    throw new Error("a floor word behind an interpreter is denied, and permitted commands run");
  }
  return { attach: { beforeTool } };
}
