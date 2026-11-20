// The tools part's conformance kit (SD-048; ADR-101; T69 AC6; REQ-KRN-427, -428). S2 adopts the C0
// built-ins over the bare loop's own ExecHandle (adopter.ts), with no kernel and no compose. S3 runs
// T54's registry and surface cases, T68's intake, outcome, final-output and concurrency cases and this
// ticket's built-in cases, and refuses construction without the root, the fence or the spill seam. S4
// shows each configuration key takes effect: the root, the fence, the environment allowlist and the
// output budget. `tools` has no real backend, so S6 is not applicable. CI-11a runs it from a
// transpiled copy, so it imports only public entry points (S1).
import type { JsonValue } from "@heniochos/contracts";
import type { KnobCase, StandaloneKit } from "@heniochos/testkit";
import {
  type CodingToolsConfig,
  type CodingToolsDeps,
  DEFAULT_OUTPUT_BUDGET,
  codingTools,
} from "@heniochos/tools";
import { adopt } from "./adopter.js";
import { TOOLS_CASES } from "./cases.js";
import { CODING_CASES } from "./coding.js";
import {
  CONFIG,
  ENV,
  FENCE,
  PERMIT,
  ROOT,
  completed,
  memorySpill,
  spyExec,
} from "./coding-support.js";
import { PIPELINE_CASES } from "./pipeline.js";

/** One shell call through a provider built with `over`, and the request and text it produced. */
async function observeShell(over: Partial<CodingToolsConfig>, stdout = "") {
  const s = spyExec({}, (_c, request) => completed(request, stdout));
  const coding = codingTools({ ...CONFIG, ...over }, { spill: memorySpill().seam });
  const out = await coding.run(
    { tool: "shell", args: { argv: ["true"] } },
    { exec: s.exec, authorization: PERMIT.authorization },
  );
  return { request: s.seen[0]?.request, text: out.kind === "result" ? out.content : out.kind };
}
const KNOBS: readonly KnobCase[] = [
  {
    name: "root",
    values: [ROOT, "/elsewhere"],
    async observe(_ctx, value) {
      const coding = codingTools(
        { ...CONFIG, root: value as string },
        { spill: memorySpill().seam },
      );
      const read = coding.source.tools.find((d) => d.id === "read");
      return read?.authority?.requires({ path: "a.txt" }) as unknown as JsonValue;
    },
  },
  {
    name: "fence",
    values: [FENCE, { ...FENCE, generation: 2 }] as never,
    async observe(_ctx, value) {
      return (await observeShell({ fence: value as never })).request?.fence as unknown as JsonValue;
    },
  },
  {
    name: "environment",
    values: [ENV, { PATH: "/bin" }],
    async observe(_ctx, value) {
      const { request } = await observeShell({ environment: value as Record<string, string> });
      return request?.environment.allowlist as JsonValue;
    },
  },
  {
    name: "output",
    values: [{ ...DEFAULT_OUTPUT_BUDGET }, { chars: 200, lines: 5 }],
    async observe(_ctx, value) {
      const ten = "0123456789\n".repeat(10);
      return (await observeShell({ output: value as never }, ten)).text as JsonValue;
    },
  },
];

export const kit: StandaloneKit<CodingToolsConfig, CodingToolsDeps> = {
  part: "tools",
  tier: "C0",
  config: { ...CONFIG, output: { ...DEFAULT_OUTPUT_BUDGET } },
  deps: () => ({ spill: memorySpill().seam }),
  construct: (config, deps) => codingTools(config, deps),
  required: { config: ["root", "fence"], seams: ["spill"] },
  adopt,
  scenarios: [...TOOLS_CASES, ...PIPELINE_CASES, ...CODING_CASES],
  knobs: KNOBS,
};
