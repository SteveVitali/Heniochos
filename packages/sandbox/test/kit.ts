// The sandbox part's conformance kit, T46's skeleton (SD-048, SD-090; ADR-101, ADR-176). S2 adopts the
// smallest adopter over the bare loop: the loop's `exec` tool runs its command through a sandbox
// handle over a fake backend, with the loop's authorization, and the handle closes at the end. Its
// construction is `createSandbox`, refused without the run or the recorder. S3 runs the core's cases
// and kills its required mutants. The fence cases use a `ComputeFence` fake through T9's seam; the
// process-group fence is T61's. S4 and S6 (LV-03, through S1's probes against the local OS backend)
// come with T61 and T97, so a stage this skeleton gives nothing for is not-run, never a pass. CI-11a
// runs it from a transpiled copy, so it imports only public entry points (S1).
import type { JsonObject } from "@heniochos/contracts";
import {
  type SandboxAdmission,
  type SandboxConfig,
  type SandboxDeps,
  type SandboxHandle,
  createSandbox,
} from "@heniochos/sandbox";
import type { KitAdoption, LoopTool, StandaloneKit } from "@heniochos/testkit";
import { SANDBOX_CASES, SANDBOX_MUTANTS } from "./cases.js";
import { CLOCK, FENCE, PLATFORM, RUN, fakeProvider, profile, recorder } from "./fakes.js";

const argv = (args: JsonObject): string[] =>
  Array.isArray(args.argv) ? args.argv.map(String) : [];

/** The smallest adopter: every command the loop runs goes through one lazily created sandbox placement. */
async function adopt(): Promise<KitAdoption> {
  const sandbox = createSandbox(
    { run: RUN },
    { record: recorder().record, macos: fakeProvider(), platform: () => PLATFORM, clock: CLOCK },
  );
  const admission = await sandbox.admit(profile());
  if ("kind" in admission) {
    throw new Error(`admission refused: ${admission.code}`);
  }
  const handle = sandbox.handle(admission as SandboxAdmission, { fence: FENCE }) as SandboxHandle;
  const exec: LoopTool = {
    description: "Runs one command, given as `argv`, in the sandbox.",
    requires: (args) => ({
      kind: "exec",
      scope: {
        program: argv(args)[0] || "(none)",
        cwd: { include: ["/**"], except: [] },
        pty: false,
        commands: "opaque",
        network: "none",
      },
    }),
    async run(args, authorization) {
      const r = await handle.exec(
        { kind: "argv", argv: argv(args) },
        {
          authorization,
          fence: FENCE,
          stop: "cooperative",
          environment: { allowlist: {}, exposures: [] },
          timeoutMs: 30_000,
          writeSet: "none",
        },
      );
      if (r.kind === "refused") {
        throw new Error(`the sandboxed command was refused: ${r.code}`);
      }
      return {
        exit: r.completion.exit.kind === "code" ? r.completion.exit.code : r.completion.exit.kind,
        stdout: await new Response(r.stdout).text(),
      };
    },
  };
  return { tools: { exec }, dispose: () => handle.close() };
}

export const kit: StandaloneKit<SandboxConfig, SandboxDeps> = {
  part: "sandbox",
  tier: "C0",
  config: { run: RUN },
  deps: () => ({
    record: recorder().record,
    macos: fakeProvider(),
    platform: () => PLATFORM,
    clock: CLOCK,
  }),
  construct: (config, deps) => createSandbox(config, deps),
  required: { config: ["run"], seams: ["record"] },
  adopt,
  scenarios: SANDBOX_CASES,
  mutants: SANDBOX_MUTANTS,
};
