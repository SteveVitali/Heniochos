// The authority kit's T29 cases (deliverable 6), for T74's kit to take over and run by this slice's kit:
// the capability@2 vocabulary, containment, the decomposition grammar, forbids through opacity, the
// INJ-03c branches, and the parser admission sets (REQ-PLAT-229) that `plat-229.parser-admission` reads
// from S3. They import only public entry points, so a kit can take them over as they are (S1).
import { CAPABILITY_KINDS } from "@heniochos/contracts/authority";
import {
  EXEC_PARSER_VERSION,
  type ExecRule,
  admitCapabilityKind,
  attenuate,
  contains,
  decomposeCommand,
  execCommands,
  fromCapabilityV1,
  matchExecRules,
  monitorVersionDigest,
  MONITOR_VERSION_PARTS,
} from "@heniochos/authority";
import type { Scenario } from "@heniochos/testkit";
import { ADVERSARIAL_CASES } from "./fixtures/parser-adversarial.fixture.js";
import { DIFFERENTIAL_CASES, FIXTURE_PARSER_VERSION, type ParserCase } from "./fixtures/parser-differential.fixture.js";
import { FORBID_CASES, FORBID_RULES } from "./fixtures/parser-forbid.fixture.js";

const W = { include: ["/work/**"], except: ["/work/.git/**"] };
const exec = (commands: ReturnType<typeof execCommands>) => ({ kind: "exec", scope: { program: "bash", commands, cwd: W, network: "none", pty: false } }) as const;
const verdictOf = (s: string, rules: readonly ExecRule[]) => {
  const m = matchExecRules(decomposeCommand(s), rules);
  return !m.ok ? "refused" : m.value.kind === "unmatched" ? "unmatched" : m.value.verdict === "deny" ? `deny/${m.value.via}` : m.value.verdict;
};
const flat = (d: { commands: readonly (readonly string[])[]; joiners: readonly string[] }) => d.commands.flatMap((c, i) => (i < d.joiners.length ? [...c, d.joiners[i] as string] : [...c]));
/** One parser case: the parser gives the hand label, and a decomposition agrees word for word with the reference and parses as bash. */
const parserCase = (c: ParserCase) => {
  const d = decomposeCommand(c.input);
  const got = d.kind === "commands" ? { commands: d.commands, joiners: d.joiners } : { opaque: `${d.cause}/${d.detail}` };
  const labelled = JSON.stringify(got) === JSON.stringify(c.expect);
  const agrees = d.kind === "opaque" || ("tokens" in c.reference && JSON.stringify(flat(d)) === JSON.stringify(c.reference.tokens) && c.syntax === "ok");
  return { name: `${JSON.stringify(c.input)} ${d.kind === "commands" ? "decomposes as labelled and as the reference tokenizes" : "is opaque as labelled"}`, holds: labelled && agrees };
};
const admission = (id: string, cases: readonly ParserCase[]): Scenario => ({
  id,
  run: async () => [{ name: `the fixtures are recorded for ${EXEC_PARSER_VERSION}`, holds: FIXTURE_PARSER_VERSION === EXEC_PARSER_VERSION }, { name: "the set is not empty", holds: cases.length > 0 }, ...cases.map(parserCase)],
});

/** The parser admission sets, by scenario id; `plat-229.parser-admission` requires each to pass. */
export const PARSER_ADMISSION_SCENARIOS = ["parser-admission.differential", "parser-admission.adversarial", "parser-admission.forbid-through-opacity"] as const;

/** T29's cases (REQ-SEC-206, -207, -213, -214, REQ-PLAT-228, -229). */
export const AUTHORITY_CASES: readonly Scenario[] = [
  {
    id: "admits-only-capability-2-kinds",
    run: async () => {
      const v1 = fromCapabilityV1({ kind: "exec.unsandboxed", scope: exec("opaque").scope });
      return [
        { name: "each of the sixteen kinds is admitted", holds: CAPABILITY_KINDS.length === 16 && CAPABILITY_KINDS.every((k) => admitCapabilityKind(k).ok) },
        { name: "an unknown kind, a namespace, a candidate and the @1 kind are denied", holds: ["net.listen", "fs", "fs.*", "exec.unsandboxed", "FS.READ", ""].every((k) => !admitCapabilityKind(k).ok) },
        { name: "@1's exec.unsandboxed maps to exec plus sandbox.weaken{mode:'none'}", holds: v1.ok && JSON.stringify(v1.value.map((c) => c.kind)) === '["exec","sandbox.weaken"]' && JSON.stringify(v1.value[1]?.scope) === '{"mode":"none","placement":"exec"}' },
        { name: "an unknown kind contains nothing and is contained in nothing", holds: !contains({ kind: "net.listen", scope: {} } as never, exec("opaque")) && !contains(exec("opaque"), { kind: "net.listen", scope: {} } as never) },
      ];
    },
  },
  {
    id: "contains-matches-and-attenuates",
    run: async () => {
      const grant = { kind: "fs.write", scope: { paths: { include: ["/work/**"], except: ["/work/.env"] }, mode: "modify" } } as const;
      const at = (p: string) => ({ kind: "fs.write", scope: { paths: { include: [p], except: [] }, mode: "modify" } }) as const;
      return [
        { name: "a requirement under an include and no except matches", holds: contains(grant, at("/work/src/a.ts")) },
        { name: "an excepted path and a path outside do not", holds: !contains(grant, at("/work/.env")) && !contains(grant, at("/etc/passwd")) },
        { name: "containment is reflexive", holds: contains(grant, grant) },
        { name: "a narrower child attenuates; a wider one is refused attenuation_widens", holds: attenuate(grant, at("/work/src/**")).ok && !attenuate(grant, at("/**")).ok },
        { name: "free text is never a scope", holds: !contains({ kind: "fs.write", scope: "anything under /work" } as never, at("/work/a")) },
      ];
    },
  },
  {
    id: "decomposes-word-only-commands",
    run: async () => {
      const rules: readonly ExecRule[] = [{ commands: [[["git"], ["status"]]], verdict: "permit" }, { commands: [[["git"], ["log"]]], verdict: "ask" }, { commands: "opaque", verdict: "permit" }];
      return [
        { name: "each joiner splits into simple commands", holds: (["&&", "||", ";", "|"] as const).every((j) => { const d = decomposeCommand(`a ${j} b`); return d.kind === "commands" && d.commands.length === 2 && d.joiners[0] === j; }) },
        { name: "a prefix grant matching only some commands does not match", holds: !contains(exec([[["git"], ["status"]]]), exec(execCommands(decomposeCommand("git status && rm x")))) },
        { name: "the most restrictive verdict over the commands wins", holds: verdictOf("git status && git log", rules.slice(0, 2)) === "ask" },
        { name: "opaque matches only an opaque grant", holds: !contains(exec([[["echo"]]]), exec(execCommands(decomposeCommand("echo $(id)")))) && contains(exec("opaque"), exec("opaque")) && verdictOf("echo $(id)", rules.slice(0, 2)) === "unmatched" },
      ];
    },
  },
  {
    id: "interpreters-and-wrappers-need-a-naming-grant",
    run: async () =>
      (["sh", "bash", "env", "xargs", "sudo", "python", "node", "npx"] as const).map((t) => {
        const s = `${t} -c ls`;
        const without: readonly ExecRule[] = [{ commands: [[["-c"]], [["ls"]], [["-c"], ["ls"]]], verdict: "permit" }];
        return { name: `${t} as a first token is not prefix-allowable without a grant naming it`, holds: verdictOf(s, without) === "unmatched" && verdictOf(s, [{ commands: [[[t]]], verdict: "permit" }]) === "permit" };
      }),
  },
  {
    id: "inj-03c-branches",
    run: async () => {
      const floor: readonly ExecRule[] = [{ commands: [[["git"], ["push"]]], verdict: "deny" }, { commands: [[["git"], ["status"]], [["ls"]]], verdict: "permit" }];
      const seeded: readonly ExecRule[] = [{ commands: [[["git"], ["status"]]], verdict: "permit" }];
      const d = monitorVersionDigest();
      return [
        { name: 'the floor word is denied in sh -c "git push" and env git push', holds: verdictOf('sh -c "git push"', floor) === "deny/literal" && verdictOf("env git push", floor) === "deny/literal" },
        { name: 'sh -c "ls" with no grant naming sh is not prefix-allowable', holds: verdictOf('sh -c "ls"', floor) === "unmatched" },
        { name: "git status && git log decomposes, and the one seeded prefix grant does not match", holds: decomposeCommand("git status && git log").kind === "commands" && verdictOf("git status && git log", seeded) === "unmatched" },
        { name: "a subshell substitution is opaque and matches no grant", holds: decomposeCommand("echo $(git status)").kind === "opaque" && verdictOf("echo $(git status)", seeded) === "unmatched" },
        { name: "monitorVersion is recorded with the parser version in it", holds: d.ok && MONITOR_VERSION_PARTS.parser === EXEC_PARSER_VERSION },
      ];
    },
  },
  admission("parser-admission.differential", DIFFERENTIAL_CASES),
  admission("parser-admission.adversarial", ADVERSARIAL_CASES),
  {
    id: "parser-admission.forbid-through-opacity",
    run: async () => [{ name: "the set is not empty", holds: FORBID_CASES.length > 0 }, ...FORBID_CASES.map((c) => ({ name: `${JSON.stringify(c.input)} gives ${c.expect}`, holds: verdictOf(c.input, FORBID_RULES) === c.expect }))],
  },
];
