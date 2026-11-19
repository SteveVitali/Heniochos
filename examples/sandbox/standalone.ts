// Adopting the `sandbox` core with no other Heniochos part (spec §7.1, standalone adoption): a hand-rolled
// loop runs every command through a sandbox handle, under the decision point's authorization it already
// holds. The sandbox admits the placement's profile against its backend's record and probe, records the
// admission and the placement's reference on the loop's own run before it answers, creates the
// placement only at the first command, and refuses a command outside the sandbox, acknowledged or not.
// The backend here is a small adapter over the loop's emulated workspace (its record says `emulated`: no
// host process exists to confine); a real adopter passes the macOS backend from `@heniochos/sandbox/macos` instead.
// No kernel, composer or server is loaded.
import type { Id, RunRef } from "@heniochos/contracts";
import type { Authorization, SandboxProfile } from "@heniochos/contracts/authority";
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import type { EventSink } from "@heniochos/contracts/run";
import {
  PROBE_DIMENSIONS,
  type ProbeReport,
  SANDBOX_REASONS,
  type SandboxFact,
  type SandboxProvider,
  type SandboxSessionRef,
  capabilitiesDigest,
  createSandbox,
  profileDigest,
} from "@heniochos/sandbox";

/** The bare loop's fixture run, and the clock its decision point issues authorizations on (the epoch). */
const RUN = {
  scope: { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 },
  run: "run-1",
} as RunRef;
const LOOP_CLOCK = { now: () => 0 };
const FENCE = { holder: "example-holder", generation: 1 } as HolderGeneration;
const PROFILE = {
  placement: "example-placement" as Id<"placement">,
  grantSet: `sha256:${"5".repeat(64)}`,
  fs: { forbid: ["heniochos/credential-stores@1", "heniochos/credential-files@1"] },
} as SandboxProfile;

/** A backend over an emulated workspace: nothing runs on the host, so its probe finds every dimension held. */
function emulatedBackend(workspace: ExecHandle): SandboxProvider {
  const capabilities = workspace.capabilities;
  const placements: SandboxSessionRef[] = [];
  const probe = async (profile: SandboxProfile): Promise<ProbeReport> => ({
    backend: capabilities.backend.id,
    capabilities: capabilitiesDigest(capabilities),
    profile: profileDigest(profile),
    at: new Date(LOOP_CLOCK.now()).toISOString(),
    level: "full",
    dimensions: Object.fromEntries(
      PROBE_DIMENSIONS.map((d) => [d, { state: "enforced" }]),
    ) as ProbeReport["dimensions"],
    facts: { workspace: "emulated" },
  });
  return {
    capabilities,
    access: "execution-capable",
    probe,
    create: async (r) =>
      ((ref) => (placements.push(ref), ref))({
        backend: capabilities.backend.id,
        provider: `emulated-${r.placement}`,
        run: r.run,
        placement: r.placement,
        fence: r.fence,
      }),
    setup: async () => workspace,
    resume: async () => workspace,
    async *list() {
      yield* placements;
    },
    fence: {
      stop: async () => ({
        kind: "unsupported",
        reason: { schema: SANDBOX_REASONS, code: "capability_unsupported" },
      }),
    },
    deleteSnapshot: async () => ({
      kind: "refused",
      code: "capability_unsupported",
      reason: "an emulated workspace keeps no snapshot",
    }),
  };
}

type Tool = {
  description: string;
  requires(args: { argv?: unknown }): { kind: "exec"; scope: object };
  run(args: { argv?: unknown }, authorization: Authorization): Promise<unknown>;
};

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export async function adopt(seams: {
  readonly exec: ExecHandle;
  readonly sink: EventSink;
}): Promise<{ readonly tools: { readonly exec: Tool }; dispose(): Promise<void> }> {
  const schema = {
    id: "heniochos/example/sandbox-fact@1",
    digest: `sha256:${"6".repeat(64)}` as const,
  };
  // Each fact is appended to the loop's own run before the sandbox answers.
  const record = async (fact: SandboxFact) => {
    const receipt = await seams.sink.append([
      { kind: "_app.sandbox.fact", schema, payload: JSON.parse(JSON.stringify(fact)) },
    ]);
    return {
      stream: { kind: "run" as const, ref: RUN },
      seq: receipt.last,
      hash: receipt.head.hash,
    };
  };
  const sandbox = createSandbox(
    { run: RUN },
    {
      record,
      macos: emulatedBackend(seams.exec),
      linux: emulatedBackend(seams.exec),
      clock: LOOP_CLOCK,
    },
  );
  // A command outside the sandbox is refused at C0, with or without an unsafe acknowledgement.
  for (const ack of [{}, { acknowledgement: "unsafe" as const }]) {
    if (
      (await sandbox.weaken({ mode: "none", ...ack })).code !== "presence_verifier_not_admitted"
    ) {
      throw new Error("an unsandboxed command was not refused");
    }
  }
  const admission = await sandbox.admit(PROFILE);
  if ("kind" in admission) {
    throw new Error(`the profile was not admitted: ${admission.code}`);
  }
  const handle = sandbox.handle(admission, { fence: FENCE });
  if ("kind" in handle) {
    throw new Error(`no handle: ${handle.code}`);
  }
  const argv = (args: { argv?: unknown }): string[] =>
    Array.isArray(args.argv) ? args.argv.map(String) : [];
  const exec: Tool = {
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
      // A refusal is a typed value, and the exit code is data.
      if (r.kind === "refused") {
        return { refused: r.code };
      }
      return {
        exit: r.completion.exit.kind === "code" ? r.completion.exit.code : r.completion.exit.kind,
        stdout: await new Response(r.stdout).text(),
      };
    },
  };
  return { tools: { exec }, dispose: () => handle.close() };
}
