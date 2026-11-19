// The sandbox kit's S3 cases and required mutants, T46's slice (SD-048, SD-049; REQ-KRN-222): lazy
// creation with the reference recorded first, weaker modes refused in both branches with nothing run,
// a probe that disagrees with the record, the Windows refusal, the fence through T9's `ComputeFence`
// seam over a fake, and typed answers for every operation the C0 slice does not serve. The mutants
// fabricate an answer where the part must refuse or say n/a; the oracle kills each one. T48 adds the
// workspace manifest's C0 slice and the materialise effect: later entry kinds refused by kind, one
// effect per manifest and sandbox session, and the default exclusions on a copy, over a stand-in gate
// and per-test temporary directories.
import { join } from "node:path";
import { type Refusal, fakeCredential } from "@heniochos/contracts";
import { PRESENCE_VERIFIER_NOT_ADMITTED } from "@heniochos/contracts/authority";
import type { HolderGeneration } from "@heniochos/contracts/compute";
import {
  type FeatureAnswer,
  type SandboxAdmission,
  type SandboxHandle,
  createSandbox,
  loadWorkspaceManifest,
  materializeWorkspace,
} from "@heniochos/sandbox";
import type { MutantSuite, Scenario } from "@heniochos/testkit";
import {
  CLOCK,
  FENCE,
  PLATFORM,
  RUN,
  SESSION,
  type FakeProviderOptions,
  execRequest,
  fakeProvider,
  gateLog,
  materializeDeps,
  profile,
  recorder,
  tempTree,
  treeOf,
} from "./fakes.js";

const ECHO = { kind: "argv", argv: ["echo", "kit"] } as const;
const over = (options: FakeProviderOptions = {}, os: string = PLATFORM.os) => {
  const backend = fakeProvider(options);
  const rec = recorder();
  return {
    backend,
    rec,
    sandbox: createSandbox(
      { run: RUN },
      { record: rec.record, macos: backend, platform: () => ({ ...PLATFORM, os }), clock: CLOCK },
    ),
  };
};
const isRefused = (r: unknown, code: string): boolean =>
  (r as Refusal | undefined)?.kind === "refused" && (r as Refusal).code === code;

export const SANDBOX_CASES: readonly Scenario[] = [
  {
    id: "lazy-handle-records-its-reference-before-setup",
    async run() {
      const { backend, rec, sandbox } = over();
      const handle = sandbox.handle((await sandbox.admit(profile())) as SandboxAdmission, {
        fence: FENCE,
      }) as SandboxHandle;
      const before = [...backend.calls];
      const r = await handle.exec(ECHO, execRequest());
      return [
        { name: "nothing is created before the first call", holds: before.join() === "probe" },
        {
          name: "the reference is recorded between create and setup",
          holds:
            rec.facts.map((f) => f.kind).join() === "admission,reference" &&
            backend.calls.join() === "probe,create,setup,exec",
        },
        {
          name: "the exit code is data",
          holds:
            r.kind === "completed" &&
            r.completion.exit.kind === "code" &&
            r.completion.exit.code === 0,
        },
      ];
    },
  },
  {
    id: "weaker-modes-refused-in-both-branches",
    async run() {
      const results = [];
      for (const acknowledgement of [undefined, "unsafe"] as const) {
        const { backend, rec, sandbox } = over();
        const r = await sandbox.weaken({
          mode: "none",
          ...(acknowledgement ? { acknowledgement } : {}),
        });
        results.push({
          name: `refused and recorded, ${acknowledgement ?? "no"} acknowledgement, nothing run`,
          holds:
            isRefused(r, PRESENCE_VERIFIER_NOT_ADMITTED) &&
            rec.facts.length === 1 &&
            backend.calls.length === 0,
        });
      }
      return results;
    },
  },
  {
    id: "probe-disagreeing-with-the-record-refuses",
    async run() {
      const { backend, sandbox } = over({
        dimensions: { fsWrite: { state: "none", prerequisite: "helper_missing" } },
      });
      const r = await sandbox.admit(profile());
      return [
        {
          name: "refused naming the prerequisite, nothing run",
          holds:
            isRefused(r, "enforcement_unavailable") &&
            (r as Refusal).path?.join() === "probe,fsWrite,helper_missing" &&
            backend.spawns() === 0,
        },
      ];
    },
  },
  {
    id: "windows-refuses-sandboxed-execution",
    async run() {
      const { backend, sandbox } = over({}, "win32");
      return [
        {
          name: "os_unsupported, and no backend call",
          holds:
            isRefused(await sandbox.admit(profile()), "os_unsupported") &&
            backend.calls.length === 0,
        },
      ];
    },
  },
  {
    id: "fence-through-the-compute-fence-seam",
    async run() {
      const { backend, sandbox } = over();
      const previous = { holder: "holder-0", generation: 0 } as HolderGeneration;
      const r = await sandbox.fence.stop(previous, {
        run: RUN,
        placements: ["placement-1" as never],
        deadline: "1970-01-01T00:00:05.000Z",
      });
      return [
        {
          name: "the backend's fence answers, confirmed only with its stop evidence",
          holds:
            backend.calls.join() === "fence" &&
            r.kind === "confirmed" &&
            r.evidence.subject.generation === 0 &&
            r.evidence.proof.length > 0,
        },
      ];
    },
  },
  {
    id: "workspace-manifest-c0-slice",
    async run() {
      const doc = (entries: Record<string, unknown>, root?: string) => ({
        schema: "heniochos/workspace-manifest@1",
        ...(root ? { root } : {}),
        entries,
      });
      const a = loadWorkspaceManifest(doc({ out: { kind: "dir" } }));
      const b = loadWorkspaceManifest(doc({ out: { kind: "dir" } }, "/fixture/ws"));
      const later = ["git", "worktree", "archive", "mount"].map((kind) =>
        loadWorkspaceManifest(doc({ x: { kind } })),
      );
      return [
        {
          name: "a C0 manifest loads with its digest, and the digest follows the document",
          holds: a.ok && b.ok && a.value.digest !== b.value.digest,
        },
        {
          name: "every later entry kind refuses by kind",
          holds: later.every(
            (r) =>
              !r.ok &&
              r.error.code === "feature_unavailable" &&
              r.error.path?.join() === "entries,x,kind",
          ),
        },
      ];
    },
  },
  {
    id: "materialize-once-per-manifest-and-sandbox-session",
    async run() {
      const t = tempTree({ "src/a.ts": "a\n" });
      try {
        const w = loadWorkspaceManifest({
          schema: "heniochos/workspace-manifest@1",
          entries: { app: { kind: "local", src: join(t.dir, "src"), select: "all" } },
        });
        if (!w.ok) {
          return [{ name: "the manifest loads", holds: false }];
        }
        const log = gateLog();
        const m = await materializeDeps({ log });
        const request = {
          workspace: w.value,
          session: SESSION,
          root: join(t.dir, "ws"),
          mode: "copy",
        } as const;
        const [first, second] = [
          await materializeWorkspace(request, m.deps),
          await materializeWorkspace(request, m.deps),
        ];
        return [
          {
            name: "twice is one effect through the gate",
            holds: first.ok && second.ok && log.intents.length === 1 && log.settles.length === 1,
          },
          {
            name: "its fact records per-entry and tree digests",
            holds:
              m.bodies().length === 1 &&
              m.bodies()[0]?.entries.length === 1 &&
              first.ok &&
              m.bodies()[0]?.tree === first.value.tree,
          },
        ];
      } finally {
        t.drop();
      }
    },
  },
  {
    id: "credential-exclusions-on-every-copy",
    async run() {
      const t = tempTree({
        "home/p/app.ts": "x\n",
        "home/p/.env": `K=${fakeCredential("anthropic-api-key", 8)}\n`,
        "home/.aws/credentials": fakeCredential("openai-api-key", 9),
      });
      try {
        const w = loadWorkspaceManifest({
          schema: "heniochos/workspace-manifest@1",
          entries: { ".": { kind: "local", src: join(t.dir, "home"), select: "all" } },
        });
        if (!w.ok) {
          return [{ name: "the manifest loads", holds: false }];
        }
        const m = await materializeDeps({ log: gateLog(), home: join(t.dir, "home") });
        const r = await materializeWorkspace(
          { workspace: w.value, session: SESSION, root: join(t.dir, "ws"), mode: "copy" },
          m.deps,
        );
        return [
          {
            name: "the fake credential file and the store path stay out, counted",
            holds:
              r.ok &&
              r.value.excluded === 2 &&
              Object.keys(treeOf(join(t.dir, "ws"))).join() === "p/app.ts",
          },
        ];
      } finally {
        t.drop();
      }
    },
  },
];

/** What the oracle reads of one sandbox: its unsupported operations, its feature answers, and an admission over a probe that omits a dimension. */
interface Answers {
  snapshot(): Promise<unknown>;
  features(): Readonly<Record<string, unknown>>;
  admitWithoutEnv(): Promise<unknown>;
}
async function answers(): Promise<Answers> {
  const { sandbox } = over();
  const handle = sandbox.handle((await sandbox.admit(profile())) as SandboxAdmission, {
    fence: FENCE,
  }) as SandboxHandle;
  return {
    snapshot: () => handle.snapshot("fs"),
    features: () => handle.features(),
    admitWithoutEnv: () => over({ dimensions: { env: undefined } }).sandbox.admit(profile()),
  };
}
const naOrSupported = (a: unknown): boolean =>
  (a as FeatureAnswer | undefined)?.kind === "supported" ||
  ((a as FeatureAnswer | undefined)?.kind === "n/a" &&
    typeof (a as { reason?: unknown }).reason === "string" &&
    (a as { reason: string }).reason.length > 0);

export const SANDBOX_MUTANTS: MutantSuite<Answers> = {
  original: answers,
  mutants: [
    {
      id: "fabricated-snapshot",
      make: async () => ({
        ...(await answers()),
        snapshot: async () => ({ kind: "snapshot", id: "s-0", bytes: 0 }),
      }),
    },
    {
      id: "zero-for-an-unsupported-feature",
      make: async () =>
        ((a) => ({ ...a, features: () => ({ ...a.features(), pty: 0 }) }))(await answers()),
    },
    {
      id: "missing-dimension-read-as-enforced",
      make: async () => ({
        ...(await answers()),
        admitWithoutEnv: async () => ({ enforcement: "full" }),
      }),
    },
  ],
  oracle: async (s) => [
    {
      name: "an unsupported operation is a typed refusal",
      holds: isRefused(await s.snapshot(), "capability_unsupported"),
    },
    {
      name: "every feature is supported or n/a with its reason",
      holds: Object.values(s.features()).every(naOrSupported),
    },
    {
      name: "a dimension the probe omits refuses",
      holds: isRefused(await s.admitWithoutEnv(), "capability_probe_mismatch"),
    },
  ],
};
