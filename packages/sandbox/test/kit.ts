import "./macos/no-network.js";
// The sandbox part's conformance kit (SD-048, SD-090; ADR-101, ADR-176, ADR-379; T46's skeleton, run
// over the macOS backend by T97). S2 checks the construction as a plain library and adopts the
// smallest adopter over the bare loop: the loop's `exec` tool runs its command through a sandbox
// handle over the macOS backend on the real `/usr/bin/sandbox-exec`, with the loop's authorization,
// and the handle closes at the end. Its construction is `createSandbox`, refused without the run or
// the recorder. S3 runs the core's cases over fakes, kills its required mutants, and runs the
// backend's cases on the real `sandbox-exec` (T61's and T82a's `LOCAL_CASES`: the per-dimension
// probes, the lifecycle, the fence and the teardown sweep, each holding every recorded process group
// gone). S4 shows each configuration key takes effect over the macOS backend. S6 runs S1's five probes
// at the backend's level (T97a's `SANDBOX_LIVE`, ADR-380) under a live leg only: with none, as CI-11a
// runs it, S6 is not-run; its run on LV-03 is T102's. CI-11a runs the kit from a transpiled copy, so it
// imports only public entry points (S1).
import { type JsonObject, type JsonValue, RefusedError, type RunRef } from "@heniochos/contracts";
import {
  type SandboxAdmission,
  type SandboxConfig,
  type SandboxDeps,
  type SandboxFact,
  type SandboxHandle,
  createSandbox,
} from "@heniochos/sandbox";
import { createMacosBackend, macosFacts, spawnGuard } from "@heniochos/sandbox/macos";
import type { KitAdoption, KnobCase, LoopTool, StandaloneKit } from "@heniochos/testkit";
import { SANDBOX_CASES, SANDBOX_MUTANTS } from "./cases.js";
import { CLOCK, RUN, recorder } from "./fakes.js";
import { LOCAL_CASES } from "./macos/cases.js";
import { SANDBOX_LIVE } from "./macos/live.js";
import { FENCE, backend, dispose, profileOf, world } from "./macos/support.js";

const argv = (args: JsonObject): string[] =>
  Array.isArray(args.argv) ? args.argv.map(String) : [];
/** The loop names a program bare (`echo`); with no PATH in the command's environment, it runs from `/bin`. */
const program = (args: JsonObject): string[] => {
  const [p = "", ...rest] = argv(args);
  return [p.startsWith("/") || p === "" ? p : `/bin/${p}`, ...rest];
};

/** The core over the macOS backend `macos`, with the host's facts and the spawn guard. */
const sandboxOver = (
  config: SandboxConfig,
  macos: SandboxDeps["macos"],
  record = recorder().record,
) =>
  createSandbox(config, {
    record,
    ...(macos ? { macos } : {}),
    platform: () => macosFacts(),
    guard: spawnGuard(),
    clock: CLOCK,
  });

/** The macOS backend over roots that are never made: constructing it and the core touches no file. */
const kitBackend = () =>
  createMacosBackend(
    {
      roots: {
        home: "/var/empty/heniochos-sandbox-kit/home",
        admission: "/var/empty/heniochos-sandbox-kit/admission",
        state: "/var/empty/heniochos-sandbox-kit/state",
      },
      temp: "/var/empty/heniochos-sandbox-kit/temp",
    },
    {
      record: async () => Promise.reject(new Error("the kit's construction records nothing")),
      environment: {},
    },
  );

/** The smallest adopter: every command the loop runs goes through one placement on the macOS backend. */
async function adopt(): Promise<KitAdoption> {
  const w = world();
  try {
    const sandbox = sandboxOver({ run: RUN }, backend(w).backend);
    const admission = await sandbox.admit(profileOf(w));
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
          { kind: "argv", argv: program(args) },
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
        const { exit } = r.completion;
        // The loop sends no signal, so a command that ends any other way than by its own code fails.
        if (exit.kind !== "code") {
          throw new Error(`the sandboxed command ended by ${exit.kind}, not by its own exit code`);
        }
        return { exit: exit.code, stdout: await new Response(r.stdout).text() };
      },
    };
    return {
      tools: { exec },
      dispose: async () => {
        await handle.close();
        dispose(w);
      },
    };
  } catch (e) {
    dispose(w);
    throw e;
  }
}

/** The run the admission fact names, for a sandbox configured with `run`, on a fresh world. */
async function admittedRun(run: RunRef): Promise<JsonValue> {
  const w = world();
  try {
    const r = recorder();
    const admission = await sandboxOver({ run }, backend(w).backend, r.record).admit(profileOf(w));
    const fact = r.facts.find(
      (f): f is Extract<SandboxFact, { kind: "admission" }> => f.kind === "admission",
    );
    return "kind" in admission ? admission.code : (fact?.admission.run.run ?? null);
  } finally {
    dispose(w);
  }
}
/** What constructing over the macOS backend answers with `policy`: constructed, or the refusal's code. */
function constructed(policy: JsonValue): JsonValue {
  try {
    sandboxOver({ run: RUN, policy: policy as NonNullable<SandboxConfig["policy"]> }, kitBackend());
    return "constructed";
  } catch (e) {
    return e instanceof RefusedError ? e.refusal.code : "threw";
  }
}

/** S4: each configuration key takes effect over the macOS backend. */
const KNOBS: readonly KnobCase[] = [
  {
    name: "run",
    values: [
      RUN as unknown as JsonObject,
      { ...RUN, run: "run-sandbox-2" } as unknown as JsonObject,
    ],
    observe: async (_ctx, run) => admittedRun(run as unknown as RunRef),
  },
  {
    name: "policy",
    values: [{ isolation: ["os-sandbox"] }, { isolation: ["microvm"] }],
    observe: async (_ctx, policy) => constructed(policy),
  },
];

export const kit: StandaloneKit<SandboxConfig, SandboxDeps> = {
  part: "sandbox",
  tier: "C0",
  config: { run: RUN, policy: { isolation: ["os-sandbox"] } },
  deps: () => ({
    record: recorder().record,
    macos: kitBackend(),
    platform: () => macosFacts(),
    clock: CLOCK,
  }),
  construct: (config, deps) => createSandbox(config, deps),
  required: { config: ["run"], seams: ["record"] },
  adopt,
  scenarios: [...SANDBOX_CASES, ...LOCAL_CASES],
  mutants: SANDBOX_MUTANTS,
  knobs: KNOBS,
  live: SANDBOX_LIVE,
};
