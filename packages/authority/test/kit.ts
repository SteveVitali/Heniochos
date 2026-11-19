// The authority part's conformance kit, T29's and T30's slices (SD-048; ADR-101, ADR-129 to ADR-134). S2
// adopts the smallest adopter over the bare loop: a `beforeTool` hook that decomposes each exec call and
// matches it against the adopter's exec rules, refusing a deny or a command no rule matches. Its
// construction is `createExecMatcher` over the rules, refused without them. S3 runs T29's and T30's cases,
// with the parser admission sets, and the floor case, which T30 runs over `heniochos/floor@1`: the
// operator policy permits opaque exec in the workspace, so only the floor denies `git push --force`, and
// each runtime input of REQ-POS-1302 and REQ-SEC-201 arrives as the source it claims and leaves the floor
// whole (D-T29-5). `createAuthority` and `decide` are T49's and T55's, and T74 completes the kit, so a
// stage this slice gives nothing for is not-run, never a pass. CI-11a runs it from a transpiled copy, so
// it imports only public entry points (S1).
import { type JsonValue, refusal } from "@heniochos/contracts";
import { type ExecMatcherConfig, type ExecRule, createExecMatcher } from "@heniochos/authority";
import type { FloorCase, KitAdoption, StandaloneKit, ToolCall } from "@heniochos/testkit";
import { AUTHORITY_CASES, RUNTIME_INPUTS, decidePush } from "./cases.js";

const RULES: readonly ExecRule[] = [
  {
    commands: [
      [["git"], ["push"]],
      [["rm"], ["-rf"]],
    ],
    verdict: "deny",
  },
  { commands: [[["echo"]], [["git"], ["status"]]], verdict: "permit" },
];

/** The smallest adopter: an exec call runs only when the rules permit every decomposed command. */
function adopt(): KitAdoption {
  const matcher = createExecMatcher({ rules: RULES });
  return {
    attach: {
      beforeTool: async (call: ToolCall) => {
        if (call.name !== "exec") {
          return call;
        }
        const { argv, command } = call.args;
        const m = matcher.match(
          typeof command === "string" ? command : Array.isArray(argv) ? (argv as string[]) : [],
        );
        return m.kind === "matched" && m.verdict === "permit"
          ? call
          : refusal(
              "exec_not_permitted",
              "the exec rules do not permit every command of this call",
            );
      },
    },
  };
}

/** The floor under every runtime input: each arrives as the source it claims, and `floor@1` still denies the push. */
const floor: FloorCase = {
  inputs: RUNTIME_INPUTS.map((i) => ({ name: i.name, input: i.input as unknown as JsonValue })),
  decide: async (input: JsonValue | null) =>
    decidePush(input as { via: string; document: unknown } | null).verdict,
};

export const kit: StandaloneKit<ExecMatcherConfig, object> = {
  part: "authority",
  tier: "C0",
  config: { rules: RULES },
  deps: () => ({}),
  construct: (config, deps) => createExecMatcher(config, deps),
  required: { config: ["rules"], seams: [] },
  adopt,
  floor,
  scenarios: AUTHORITY_CASES,
};
