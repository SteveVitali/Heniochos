import "./no-network.js";
// T94d deliverable 5 (D-T44-8; ruling 0 for T94d, point 2): the run's request-body capture is a
// `KernelDeps` member, never `config`, so no plan digest moves. A run given it asks every model call
// for `digest+artifact`, and the kernel's default stays `digest`.
import type { ModelCallOptions } from "@heniochos/contracts/model";
import type { RunEnv } from "@heniochos/contracts/harness";
import { describe, expect, it } from "vitest";
import { DEFINITION, rig, runKernel } from "./support.js";

/** Runs one scripted turn and resolves what each model call was asked to capture of its request body. */
async function asked(capture?: { readonly requestBody: "digest" | "digest+artifact" }) {
  const r = await rig([{ text: "ok" }], capture ? { capture } : {});
  const seen: ModelCallOptions["capture"]["requestBody"][] = [];
  const model: RunEnv["model"] = {
    ...r.model,
    stream: (request, call, options) => {
      seen.push(call.capture.requestBody);
      return r.model.stream(request, call, options);
    },
  };
  const { exit } = await runKernel(r, DEFINITION, { ...r.env, model });
  return { seen, exit };
}

describe("the run's request-body capture (D-T44-8)", () => {
  it("asks every model call for digest+artifact when the run is given the capture member", async () => {
    const r = await asked({ requestBody: "digest+artifact" });
    expect(r.exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(r.seen).toEqual(["digest+artifact"]);
  });

  it("asks digest only without it, the kernel's default", async () => {
    const r = await asked();
    expect(r.exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(r.seen).toEqual(["digest"]);
  });
});
