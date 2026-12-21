// T94b AC5 (deliverable 5; D-T61-4's composition half; REQ-DX-110 as a part; ADR-299): the
// `LiveCoreComposition`'s per-run sandbox on the real macOS backend, through real
// `/usr/bin/sandbox-exec`, over the built packages. One composition starts on a per-test temporary home
// with T94a's real sidecar child, taking two fake imported secrets from the environment object the test
// owns.
// - **The variant.** A `read-only` or `plan` run's workspace write is refused under the real profile,
//   and the same write succeeds in a run with no mode.
// - **The imported secrets** leave the environment, and the sidecar answers one with custody
//   `env-import`. With its name put back, the next command is refused `secret_in_environment` naming
//   it, with no fence-registry row and no process.
// - **The fingerprints.** A bound fake secret that is not credential-shaped is refused by its keyed
//   fingerprint (the broker's) in a command's environment, through `spawnGuard` as the core's guard;
//   with the fingerprints unbound it is not.
// - **The facts and roots.** The admission's platform facts are `macosFacts`; the probe reports every
//   custody target unreachable; a sandboxed read of the custody root's and the keystore's files fails.
// - **The recorder.** The fence's stop is appended as `sandbox.fence.applied` through the run's part
//   sink (a stand-in sink here; its read-back through T39's gate is T94f's).
// Every root is a per-test temporary directory of fake files, binaries are named by absolute path, the
// test's own process dials nothing, and teardown signals only the process groups the fence registry
// recorded, by their own ids, and asserts each gone.
import { execFileSync } from "node:child_process";
import dns from "node:dns";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import tls from "node:tls";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { retryingProvider } from "../../packages/sandbox/test/macos/runtime-abort.ts";

// The test's own process dials nothing: the connecting entry points throw before the packages load.
const BLOCKED = [
  [http, "request"],
  [http, "get"],
  [https, "request"],
  [https, "get"],
  [net, "connect"],
  [net, "createConnection"],
  [tls, "connect"],
  [dns, "resolve"],
];
const saved = BLOCKED.map(([m, k]) => [m, k, m[k]]);
const savedFetch = globalThis.fetch;
const blocked = () => {
  throw new Error("the sdk macOS test's own process reached the network");
};
for (const [m, k] of BLOCKED) {
  Object.defineProperty(m, k, { value: blocked, configurable: true, writable: true });
}
globalThis.fetch = async () => blocked();

const dist = (path) => import(join(REPO_ROOT, "packages", path));
const { digest, fakeCredential, unwrap } = await dist("contracts/dist/index.js");
const { CREDENTIAL_LISTS } = await dist("contracts/dist/authority/index.js");
const { bootstrapLocalIdentity } = await dist("authority/dist/index.js");
const { compileBindings } = await dist("egress/dist/index.js");
const { FenceRegistry, checkHelper, macosFacts } = await dist("sandbox/dist/macos/index.js");
const { createCompositionHost, createLiveCoreComposition, modelRoutePolicy } =
  await dist("sdk/dist/index.js");

const SCOPE = { deployment: "dep-t94b", tenant: "ten-t94b", store: "store-t94b", storeEpoch: 0 };
const RUN = { scope: SCOPE, run: "run-t94b-macos" };
const FENCE = { holder: "holder-t94b", generation: 1 };
const H = (c) => `sha256:${c.repeat(64)}`;
const REF = { stream: { kind: "run", ref: RUN }, seq: 1, hash: H("e") };
/** The decision point's authorization a composed run stamps on each command (the permit's; T94c binds the guard). */
const AUTHORIZATION = { expiresAt: "2999-01-01T00:00:00.000Z", decision: REF };
const PROFILE = {
  schema: "heniochos/deployment@1",
  topology: "local",
  target: { platform: "darwin" },
  roles: { custody: { kind: "kek-file" }, store: { kind: "sqlite" }, engine: { kind: "embedded" } },
  limits: { activeRuns: 4, gcBatch: 256 },
  listen: "none",
};
const PATH = "/usr/bin:/bin:/usr/sbin:/sbin";
const IMPORTED = "FIXTURE_IMPORTED";
const BOUND = "FIXTURE_BOUND";
const BOUND_VALUE = "fixture-bound-secret-value-t94b";

let w;
const drafts = [];
const appended = [];
/** The stand-in part sink: it keeps each group and answers with a committed receipt. */
const sink = {
  append: async (group) => {
    appended.push(...group);
    const seq = appended.length;
    return {
      head: { seq, hash: H("f"), kind: "committed" },
      commit: `commit-${seq}`,
      first: seq,
      last: seq,
    };
  },
};
const groups = () =>
  (new FenceRegistry(join(w.state, "fence")).read(RUN) ?? []).flatMap((x) =>
    x.pgid ? [x.pgid] : [],
  );
const alive = (pgid) => {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
};
/** The test process's own children, read by /bin/ps at its fixed path (less that read itself). */
const children = () =>
  execFileSync("/bin/ps", ["-axo", "pid=,ppid=,comm="], { encoding: "utf8", env: { LC_ALL: "C" } })
    .split("\n")
    .map((l) => l.trim().split(/\s+/u))
    .filter(
      ([pid, ppid, comm]) => Number(ppid) === process.pid && Number(pid) > 0 && comm !== "/bin/ps",
    )
    .map(([pid]) => Number(pid));

beforeAll(async () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "t94b-macos-")));
  const home = join(dir, "home");
  const ws = join(dir, "ws");
  mkdirSync(join(ws, "src"), { recursive: true });
  writeFileSync(join(ws, "src", "main.txt"), "fixture\n");
  const env = { PATH, [IMPORTED]: fakeCredential("anthropic-api-key", 194), [BOUND]: BOUND_VALUE };
  const host = createCompositionHost({
    platform: () => "darwin",
    home: () => home,
    environment: () => env,
    macosFacts: () => macosFacts(),
    checkHelper: () => checkHelper(),
    packageDir: (name) => join(dir, "release", name),
  });
  const composition = createLiveCoreComposition(
    { deployment: "local-t94b", scope: SCOPE, importedSecrets: [IMPORTED, BOUND] },
    {
      host,
      fetch: () => Promise.reject(new Error("no model call in this test")),
      // The engine's run inputs since T94h (ADR-311): a local identity over the scope, and no run.
      runs: {
        identity: bootstrapLocalIdentity(
          {
            channel: "in-process",
            installation: `sha256:${"1".repeat(64)}`,
            operator: "op-c",
            ids: (
              (n) => () =>
                `id-${(n += 1)}`
            )(0),
          },
          {
            stores: [{ store: SCOPE.store, storeEpoch: SCOPE.storeEpoch }],
            reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
          },
        ).value,
        authority: { roots: [] },
        definitions: {},
        run: () => {
          throw new Error("this test drives no run");
        },
      },
    },
  );
  const started = await composition.start(PROFILE);
  expect(started.kind).toBe("started");
  const broker = await composition.egress(
    {},
    {
      append: async (d) => void drafts.push(...d),
      keyed: async () => `hmac-sha256:${"0".repeat(64)}`,
      content: async () => ({ origin: SCOPE, digest: `hmac-sha256:${"1".repeat(64)}` }),
    },
  );
  expect(broker.ok).toBe(true);
  const root = join(home, ".heniochos");
  w = { dir, home, ws, env, composition, broker: broker.value, root, state: join(root, "state") };
});
afterAll(async () => {
  // Only the groups the fence registry recorded are ever signalled, each by its own id.
  const left = w ? groups().filter(alive) : [];
  for (const g of left) {
    process.kill(-g, "SIGKILL");
  }
  if (w) {
    await w.broker.close();
    await w.composition.drain(new Date(Date.now() + 30_000).toISOString());
    rmSync(w.dir, { recursive: true, force: true });
  }
  for (const [m, k, v] of saved) {
    Object.defineProperty(m, k, { value: v, configurable: true, writable: true });
  }
  globalThis.fetch = savedFetch;
  expect(left).toEqual([]);
});

/** An `exec` placement over the case workspace, with both credential lists forbidden. */
const profile = () => ({
  placement: "p-1",
  grantSet: H("a"),
  fs: {
    read: { allow: [{ path: w.ws, match: "subtree" }], deny: [], unmatched: "ask" },
    write: { allow: [{ path: w.ws, match: "subtree" }], deny: [] },
    forbid: [...CREDENTIAL_LISTS],
  },
});
/** The run's sandbox from the composition, admitted on the real backend, and its handle. */
async function placed(over = {}) {
  const built = w.composition.sandbox({ run: RUN, sink, record: async () => REF, ...over });
  expect(built.ok).toBe(true);
  // FIX.15 (ADR-408): the core's handles and `onBackend`'s run a runtime abort once more.
  retryingProvider(built.value.provider);
  const { sandbox } = built.value;
  const admission = await sandbox.admit(profile());
  expect(admission.kind, JSON.stringify(admission)).not.toBe("refused");
  const handle = sandbox.handle(admission, { fence: FENCE });
  return { sandbox, admission, handle, provider: built.value.provider };
}
/** A placement set up on the composed backend itself, beneath the core, for its own checks. */
async function onBackend(provider, placement) {
  const request = { run: RUN, placement, fence: FENCE, profile: { ...profile(), placement } };
  const ref = await provider.create(request);
  expect(ref.kind).toBeUndefined();
  const handle = await provider.setup(ref, request);
  expect(handle.kind).not.toBe("refused");
  return handle;
}
/** Runs `script` with `/bin/sh` in the box: its exit code, or the refusal's code and path. */
async function sh(handle, script, allowlist = {}) {
  const r = await handle.exec(
    { kind: "shell", script },
    {
      environment: { allowlist: { PATH, ...allowlist }, exposures: [] },
      timeoutMs: 20_000,
      stop: "cooperative",
      fence: FENCE,
      writeSet: "none",
      authorization: AUTHORIZATION,
    },
  );
  if (r.kind === "refused") {
    return { code: r.code, path: r.path };
  }
  await Promise.all([new Response(r.stdout).text(), new Response(r.stderr).text()]);
  const e = r.completion.exit;
  return { code: e.kind === "code" ? e.code : e.kind };
}
const q = (p) => `'${p}'`;

describe("the composition's macOS sandbox on real sandbox-exec (T94b AC5)", () => {
  it("picks read-only-workspace for a read-only or plan run, and workspace for a run with no mode", async () => {
    for (const mode of ["read-only", "plan"]) {
      const { handle } = await placed({ mode });
      const made = join(w.ws, `made-${mode}.txt`);
      expect((await sh(handle, `echo x > ${q(made)}`)).code).not.toBe(0);
      expect(existsSync(made)).toBe(false);
      expect((await sh(handle, `cat ${q(join(w.ws, "src", "main.txt"))}`)).code).toBe(0);
    }
    const { handle } = await placed();
    const made = join(w.ws, "made-workspace.txt");
    expect((await sh(handle, `echo x > ${q(made)}`)).code).toBe(0);
    expect(readFileSync(made, "utf8")).toBe("x\n");
  });

  it("takes the imported secrets out, answers them in custody as env-import, and refuses a command once one is back", async () => {
    expect([IMPORTED in w.env, BOUND in w.env]).toEqual([false, false]);
    const policy = modelRoutePolicy("model-1", H("b"));
    const compiled = compileBindings(
      [
        {
          id: "grant-1",
          secret: { name: IMPORTED, class: "provider-key" },
          destination: ["api.anthropic.com:443"],
          exposure: "header",
        },
      ],
      policy.value,
    );
    expect((await w.broker.load({ id: "model-1" }, compiled.value.policy)).ok).toBe(true);
    expect((await w.broker.bind(compiled.value.bindings)).ok).toBe(true);
    const bound = drafts.find((d) => d.kind === "secrets.bindings.bound");
    expect(bound?.payload.bindings.map((b) => [b.secret.name, b.outcome, b.custody])).toEqual([
      [IMPORTED, "resolved", "env-import"],
    ]);

    const { handle } = await placed();
    const [rows, kids] = [groups().length, children()];
    w.env[IMPORTED] = "back";
    try {
      expect(await sh(handle, "/usr/bin/true")).toEqual({
        code: "secret_in_environment",
        path: ["environment", IMPORTED],
      });
      expect([groups().length, children()]).toEqual([rows, kids]);
    } finally {
      delete w.env[IMPORTED];
    }
    expect((await sh(handle, "/usr/bin/true")).code).toBe(0);
  });

  it("refuses a bound secret by its keyed fingerprint through spawnGuard and the backend, and not once the fingerprints are unbound", async () => {
    const fp = await w.broker.fingerprints([{ name: BOUND, class: "provider-key" }]);
    expect(fp.ok).toBe(true);
    const carried = { CARRIED: BOUND_VALUE };
    const guarded = await placed({ fingerprints: fp.value });
    // The core's guard, `spawnGuard` over the broker's fingerprints, refuses first.
    expect(await sh(guarded.handle, "/usr/bin/true", carried)).toEqual({
      code: "secret_in_environment",
      path: ["request", "environment", "CARRIED"],
    });
    // The backend's own `fingerprints` refuses the same command beneath the core.
    const beneath = await onBackend(guarded.provider, "p-2");
    expect(await sh(beneath, "/usr/bin/true", carried)).toEqual({
      code: "secret_in_environment",
      path: ["environment", "CARRIED"],
    });
    const unbound = await placed();
    expect((await sh(unbound.handle, "/usr/bin/true", carried)).code).toBe(0);
    expect(
      (await sh(await onBackend(unbound.provider, "p-3"), "/usr/bin/true", carried)).code,
    ).toBe(0);
  });

  it("admits with macosFacts, finds every custody target unreachable, and denies custody's and the keystore's files", async () => {
    const { admission, handle } = await placed();
    const facts = macosFacts();
    expect(admission.platform).toMatchObject({ os: facts.os, arch: facts.arch });
    expect(admission.backend).toBe("macos");
    const custody = Object.values(admission.probe.custody ?? {});
    expect(custody.length).toBeGreaterThan(0);
    expect(custody.every((s) => s === "unreachable")).toBe(true);
    const fake = join(w.root, "custody", "root", "fixture-fake.txt");
    writeFileSync(fake, "fixture\n");
    expect((await sh(handle, `cat ${q(fake)}`)).code).not.toBe(0);
    expect((await sh(handle, `ls ${q(join(w.root, "custody", "root"))}`)).code).not.toBe(0);
    expect((await sh(handle, `cat ${q(join(w.root, "keys", "keys.db"))}`)).code).not.toBe(0);
  });

  it("appends the fence's stop as sandbox.fence.applied through the run's part sink, with the committed schema", async () => {
    const { sandbox, handle } = await placed();
    expect((await sh(handle, "/usr/bin/true")).code).toBe(0);
    const before = appended.length;
    await sandbox.fence.stop(FENCE, {
      run: RUN,
      placements: ["p-1"],
      deadline: new Date(Date.now() + 30_000).toISOString(),
    });
    const fenced = appended.slice(before).filter((d) => d.kind === "sandbox.fence.applied");
    expect(fenced).toHaveLength(1);
    const file = JSON.parse(
      readFileSync(
        join(REPO_ROOT, "packages/contracts/schemas/sandbox-fence-applied.1.json"),
        "utf8",
      ),
    );
    expect(fenced[0].schema).toEqual({
      id: "heniochos/sandbox-fence-applied@1",
      digest: unwrap(digest(file), "t94b"),
    });
    expect(fenced[0].payload.previous).toEqual(FENCE);
  });
});
