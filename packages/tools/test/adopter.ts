// The tools part's smallest adopter: the C0 built-ins as a hand-rolled loop's tools, over the loop's own
// ExecHandle, with no kernel and no compose. The kit's S2 runs it on testkit's bare loop, and the docs
// page shows this file as it is.
import type { JsonObject } from "@heniochos/contracts";
import type { KitAdoption, LoopSeams, LoopTool } from "@heniochos/testkit";
import { BUILTIN_TOOLS, codingTools, createToolRegistry, requirementsFor } from "@heniochos/tools";
import { ENV, FENCE, ROOT, memorySpill } from "./coding-support.js";

export function adopt(seams: LoopSeams): KitAdoption {
  const coding = codingTools(
    { root: ROOT, fence: FENCE, environment: ENV },
    { spill: memorySpill().seam },
  );
  const registry = createToolRegistry([coding.source]);
  if (!registry.ok) {
    throw new Error(`the built-ins were refused: ${registry.error.reason}`);
  }
  const tool = (id: string): LoopTool => {
    const t = registry.value.tools.find((x) => x.definition.id === id);
    if (!t) {
      throw new Error(`${id} is not a built-in`);
    }
    return {
      description: t.definition.model.description,
      // The loop asks its decision point about one requirement per call.
      requires(args: JsonObject) {
        const r = requirementsFor(t, args);
        if (!r.ok || r.value[0] === undefined) {
          throw new Error(`${id}: ${r.ok ? "no requirement" : r.error.reason}`);
        }
        return r.value[0];
      },
      async run(args, authorization) {
        const out = await coding.run({ tool: id, args }, { exec: seams.exec, authorization });
        return out.kind === "result" ? out.content : `${id}: ${out.kind}`;
      },
    };
  };
  const tools = Object.fromEntries(
    BUILTIN_TOOLS.flatMap((id) => (id === "submit" ? [] : [[id, tool(id)]])),
  );
  // The loop's fixture model calls `exec` with an argv: here that is the built-in `shell`.
  return { tools: { ...tools, exec: tool("shell") } };
}
