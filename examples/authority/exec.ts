// Adopting the `authority` part's exec matching with no other Heniochos part: before each `exec` call, a
// hand-rolled loop decomposes the call (an argv word for word, a command string by the shell grammar) and
// matches it against its own exec rules. A deny refuses the call, including a floor word seen through an
// opaque script, an interpreter's script or a wrapper. So does a command no rule matches: a prefix rule
// matches only when every decomposed command does, and an opaque script matches only an opaque rule. No
// kernel, composer or server is loaded; policy layers, the floor document and `decide` come with later
// slices of the part.
import { type JsonObject, type Refusal, refusal } from "@heniochos/contracts";
import { type ExecRule, createExecMatcher } from "@heniochos/authority";

interface Call {
  readonly call: string;
  readonly name: string;
  readonly args: JsonObject;
}
/** The loop's exec rules: two forbidden prefixes, and the read-only commands it allows. */
const RULES: readonly ExecRule[] = [
  { commands: [[["git"], ["push"]], [["rm"], ["-rf"]]], verdict: "deny" },
  { commands: [[["echo"]], [["git"], ["status", "log", "diff"]]], verdict: "permit" },
];

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export async function adopt(_seams: unknown): Promise<{ readonly attach: { beforeTool(call: Call): Promise<Call | Refusal> } }> {
  const matcher = createExecMatcher({ rules: RULES });
  const beforeTool = async (call: Call): Promise<Call | Refusal> => {
    if (call.name !== "exec") return call;
    const { argv, command } = call.args;
    const m = matcher.match(typeof command === "string" ? command : Array.isArray(argv) ? (argv as string[]) : []);
    if (m.kind === "matched" && m.verdict === "permit") return call;
    return refusal("exec_not_permitted", m.kind === "matched" ? "an exec rule denies or asks about this call" : "no exec rule matches every command of this call");
  };
  const hidden = await beforeTool({ call: "c-0", name: "exec", args: { command: 'sh -c "git push"' } });
  const plain = await beforeTool({ call: "c-1", name: "exec", args: { command: "git status && git log" } });
  if (!("code" in hidden) || "code" in plain) throw new Error("a floor word behind an interpreter is denied, and permitted commands run");
  return { attach: { beforeTool } };
}
