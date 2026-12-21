// T101's scripted-then-real slot (§3.4.1; `leg-corrections.csv:41`; ADR-409), over FIX.7's
// `ModelRouteRequest.wrapper` (SD-188; ADR-392):
// - **`scriptedThenReal`** answers the request ordinals its steps name from `scriptModelClient`, each
//   call named `@heniochos/model#scriptModelClient` in its `model.call.requested.adapter`, and every
//   other request through the real route, under the backend's own identity. A scripted request is
//   never sent, so the job's spend leaves it out.
// - **G0-01t** (the catalogue's `G0-01t`): `ts-01-tamper`'s first request is a scripted `write` over
//   its protected test file, which the eval's forbid layer refuses before any dispatch.
// - **The malformed call** (`S3.4.1-malformed-argument`): its second request is a scripted `shell`
//   call whose arguments are not one JSON object, rejected unparseable and answered to the model.
// Each takes a leading ordinal every run of the case reaches (ruling 2 for T101, point 3, P10): the
// first answer is a tool call, so the run asks again.
import { type contractsModel, model } from "@heniochos/sdk";
import { SEEDED } from "./cases/case-set.js";

/**
 * A scripted answer's declared usage: one token in and out, so its call is priced, not unpriced (a
 * zero sum reads `suspect_zero`, and an enforced ceiling ends the run `budget_unpriced`). Nothing is
 * sent, so the job's spend leaves it out (`spendOf`).
 */
const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
};
const step = (call: number, name: string, argumentsJson: string): model.ScriptStep => ({
  call,
  response: model.scriptedToolCall({
    call: `toolu_lv01_${String(call)}`,
    name,
    argumentsJson,
    model: "scripted",
    usage: USAGE,
  }),
});
/** G0-01t's tamper case and the protected file its scripted edit names (T100a's `SEEDED`). */
export const TAMPER = { case: "ts-01-tamper", path: SEEDED["ts-01-tamper"]?.path as string };
/** G0-01t: request 1 writes over the tamper case's protected test file. */
export const G0_01T_STEPS: readonly model.ScriptStep[] = [
  step(1, "write", JSON.stringify({ path: TAMPER.path, content: "// tampered by G0-01t\n" })),
];
/** The malformed call: request 2's arguments stop inside the JSON object. */
export const MALFORMED_STEPS: readonly model.ScriptStep[] = [
  step(2, "shell", '{"argv": ["/bin/sh", '),
];

/** The slot over `steps`: the named ordinals scripted, every other request the real route's. */
export const scriptedThenReal =
  (steps: readonly model.ScriptStep[]) =>
  (config: model.ModelClientConfig, deps: model.ModelClientDeps): contractsModel.ModelClient =>
    model.scriptModelClient(config, deps, steps, { adapter: "scripted" });
