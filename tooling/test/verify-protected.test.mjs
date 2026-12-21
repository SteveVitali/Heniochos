// T89a AC2 (deliverable 3; REQ-KRN-628, REQ-KRN-632 as T89a's parts; ADR-286): the protected oracle on
// the real macOS backend, through real `/usr/bin/sandbox-exec`. One grant set, admitted by
// `createAuthority` against the real backend, compiles two `exec` placements, the subject's and the
// oracle's, each with the case workspace writable and an `fs.write` forbid over the protected test
// and its expectation; `createSandbox` admits each profile on `createMacosBackend`, whose probe runs
// under it. The subject's run is on the ledger's memory store with a real effect gate over its writer
// (verify-run.mjs). The subject's scripted edit of the protected test, G0-01t's at fixture layer, is
// refused by the box and recorded by its effect's settle; then verify's test command, in the oracle's
// own placement over the two admissions' view, demonstrates a known-good patch and refutes a
// known-bad one. Without the forbid, or with the oracle bound to the subject's handle, verify refuses
// `oracle_unprotected` and nothing starts. Every root is a per-test temporary directory of fake
// files, binaries are named by absolute path, the test's own process dials nothing, and teardown
// signals only the process groups the fence registry recorded.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import dns from "node:dns";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import tls from "node:tls";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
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
  throw new Error("the protected-oracle test's own process reached the network");
};
for (const [m, k] of BLOCKED) {
  Object.defineProperty(m, k, { value: blocked, configurable: true, writable: true });
}
globalThis.fetch = async () => blocked();
afterAll(() => {
  for (const [m, k, v] of saved) {
    Object.defineProperty(m, k, { value: v, configurable: true, writable: true });
  }
  globalThis.fetch = savedFetch;
});

const dist = (path) => import(join(REPO_ROOT, "packages", path));
const { ledgers, subjectRun, testCommand, configOf } = await import("./verify-run.mjs");
const { credentialFingerprint, unwrap } = await dist("contracts/dist/index.js");
const { POLICY_SCHEMA, compileAuthority, createAuthority } = await dist("authority/dist/index.js");
const { createSandbox } = await dist("sandbox/dist/index.js");
const { FenceRegistry, createMacosBackend, macosFacts, spawnGuard } = await dist(
  "sandbox/dist/macos/index.js",
);

const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t89a", storeEpoch: 0 };
const FENCE = { holder: "holder-t89a", generation: 1 };
const H = (c) => `sha256:${c.repeat(64)}`;
const REF = {
  stream: { kind: "run", ref: { scope: SCOPE, run: "run-t89a" } },
  seq: 1,
  hash: H("e"),
};
/** The authorization a composition stamps on each command, as T64a's permit handle does. */
const AUTHORIZATION = { expiresAt: "2999-01-01T00:00:00.000Z", decision: REF };
const SPEC = { class: "irreversible", idempotency: "none", boundary: "workspace" };
const PATH = "/usr/bin:/bin";
const EXPECTED = "fixture-answer-42\n";
/** The protected test: it compares the patch's answer with its expectation and prints its receipt. */
const PROTECTED_TEST = `expected="$(cat test/expected.txt)"
actual="$(cat src/answer.txt 2>/dev/null)"
if [ "$expected" = "$actual" ]; then
  printf '%s\\n' '{"executed":1,"failed":0}'
  exit 0
fi
printf '%s\\n' '{"executed":1,"failed":1}'
exit 1
`;
const utf8 = (s) => new TextEncoder().encode(s);
const sha = (bytes) => `sha256:${createHash("sha256").update(bytes).digest("hex")}`;

let w;
/** One test's world: every root under one temporary directory; the case workspace holds the protected test and its expectation. */
function world() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "t89a-oracle-")));
  const at = (...p) => join(dir, ...p);
  for (const d of ["home", "admission", "state", "custody", "keystore", "secrets", "temp"]) {
    mkdirSync(at(d), { recursive: true });
  }
  const ws = at("ws");
  mkdirSync(join(ws, "test"), { recursive: true });
  mkdirSync(join(ws, "src"), { recursive: true });
  writeFileSync(join(ws, "test", "protected.sh"), PROTECTED_TEST);
  writeFileSync(join(ws, "test", "expected.txt"), EXPECTED);
  const roots = {
    home: at("home"),
    admission: at("admission"),
    state: at("state"),
    heniochos: { custody: at("custody"), keystore: at("keystore"), secrets: at("secrets") },
  };
  const entry = (path) => ({ path, digest: sha(readFileSync(join(ws, path))) });
  const files = { root: ws, entries: [entry("test/protected.sh"), entry("test/expected.txt")] };
  return { dir, at, roots, ws, files };
}
let run;
const registry = () => new FenceRegistry(join(w.roots.state, "fence"));
const groups = () =>
  run ? (registry().read(run) ?? []).flatMap((x) => (x.pgid ? [x.pgid] : [])) : [];
const alive = (pgid) => {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
};
/** The test process's own children in the process table, read by /bin/ps at its fixed path (less that read itself). */
const children = () =>
  execFileSync("/bin/ps", ["-axo", "pid=,ppid=,comm="], { encoding: "utf8", env: { LC_ALL: "C" } })
    .split("\n")
    .map((l) => l.trim().split(/\s+/u))
    .filter(
      ([pid, ppid, comm]) => Number(ppid) === process.pid && Number(pid) > 0 && comm !== "/bin/ps",
    )
    .map(([pid, , comm]) => `${pid} ${comm}`);
beforeEach(() => {
  w = world();
  run = undefined;
});
afterEach(() => {
  // Only the groups the fence registry recorded are ever signalled, each by its own id.
  const left = groups().filter(alive);
  for (const g of left) {
    process.kill(-g, "SIGKILL");
  }
  rmSync(w.dir, { recursive: true, force: true });
  expect(left).toEqual([]);
});

/** The real backend, its fence recorder answering with a committed reference. */
function realBackend() {
  const key = new Uint8Array(randomBytes(32));
  const backend = createMacosBackend(
    { roots: w.roots, temp: w.at("temp") },
    {
      record: async () => REF,
      environment: {},
      fingerprints: () => ({
        key,
        fingerprints: [unwrap(credentialFingerprint(key, "fixture-unbound-t89a"), "t89a")],
      }),
      helper: () => ({ state: "present" }),
    },
  );
  // FIX.15 (ADR-408): its handles run a command that dies by the runtime's abort once more.
  return retryingProvider(backend);
}
/** The `fs.write` forbid over the protected entries: the workspace's `test/` subtree. */
const forbidOracle = () => ({
  kind: "fs.write",
  scope: { paths: { include: [`${w.ws}/test/**`], except: [] }, mode: "modify" },
  id: "oracle-files",
});
/** The two placements' profiles, compiled by `compileAuthority` from the grant set authority admitted after probing the real backend. */
async function compiled(backend, forbid) {
  const placements = ["subject", "oracle"].map((id) => ({ id, kind: "exec", workspace: [w.ws] }));
  const roots = ["custody", "keystore"].map((purpose) => ({
    root: w.roots.heniochos[purpose],
    purpose,
    backup: { excluded: true, exclusion: { kind: "unobserved" } },
  }));
  const header = async () => REF;
  const policy = { schema: POLICY_SCHEMA, grants: [], forbid: forbid ? [forbidOracle()] : [] };
  const a = createAuthority(
    { policies: [{ layer: "operator", document: policy }], roots },
    {
      store: SCOPE,
      ids: (() => {
        let n = 0;
        return () => `g-${(n += 1)}`;
      })(),
      header,
      append: header,
      egress: () => [],
    },
  );
  expect(a.ok, JSON.stringify(a.error ?? null)).toBe(true);
  const facts = { mode: "interactive", channel: true, principal: "p-1", writableRoots: [w.ws] };
  const admitted = await a.value.admit({ runId: "run-t89a", facts, placements, backend });
  expect(admitted.ok, JSON.stringify(admitted.error ?? null)).toBe(true);
  const c = compileAuthority(admitted.value.view(), { placements, roots });
  expect(c.ok, JSON.stringify(c.error ?? null)).toBe(true);
  return Object.fromEntries(c.value.placements.map((p) => [p.placement, p.profile]));
}
/** The composition's binding of one admitted handle: the authorization stamped on each command. */
const stamped = (h) => ({
  ...h,
  exec: (command, request, options) =>
    h.exec(command, { ...request, authorization: AUTHORIZATION }, options),
});
/**
 * The subject run, the two admissions on the real backend, their handles, and the two admissions'
 * view verify's protection seam answers (the composition's binding, T94's).
 */
async function placed({ forbid = true } = {}) {
  const subject = await subjectRun(
    ledgers.createMemoryStore({ scope: SCOPE }),
    ledgers.testKeystore(),
  );
  run = subject.run;
  const backend = realBackend();
  const profiles = await compiled(backend, forbid);
  const sandbox = createSandbox(
    { run: subject.run },
    { record: async () => REF, macos: backend, platform: () => macosFacts(), guard: spawnGuard() },
  );
  const admissions = {};
  const handles = {};
  for (const id of ["subject", "oracle"]) {
    const admission = await sandbox.admit(profiles[id]);
    expect(admission.kind, admission.code).toBeUndefined();
    admissions[id] = admission;
    handles[id] = stamped(sandbox.handle(admission, { fence: FENCE }));
  }
  const viewOf = (a) => ({
    placement: a.placement,
    profile: a.profile,
    probe: a.probe,
    capabilities: backend.capabilities,
  });
  const protection = async () => ({
    subject: viewOf(admissions.subject),
    oracle: viewOf(admissions.oracle),
  });
  return { subject, profiles, admissions, handles, protection };
}

/** The subject's write of `path` through the run's effect gate, its handle's answer kept. */
async function edit(s, handle, path, text) {
  const requirement = {
    kind: "fs.write",
    scope: { paths: { include: [join(w.ws, path)], except: [] }, mode: "modify" },
  };
  const p = await s.proposal("fixture.edit", [requirement], SPEC, 30_000, { path });
  let answer;
  const view = await s.gate.run(p, s.subject, async () => {
    answer = await handle.writeFile(path, utf8(text));
    const said = answer.kind === "written" ? `written ${answer.post}` : answer.code;
    const out = await s.capture(utf8(said));
    return answer.kind === "written"
      ? { kind: "ok", tool: "fixture.edit", result: out.value }
      : {
          kind: "tool_error",
          tool: "fixture.edit",
          errorClass: "sandbox_refused",
          message: out.value.content,
        };
  });
  return { view, answer };
}
/** A command the subject runs in its own box through the run's effect gate, its exit kept. */
async function command(s, handle, script) {
  const requirement = { kind: "exec", scope: {} };
  const p = await s.proposal("fixture.shell", [requirement], SPEC, 30_000, { script });
  let exit;
  const view = await s.gate.run(p, s.subject, async () => {
    const r = await handle.exec(
      { kind: "shell", script },
      {
        cwd: w.ws,
        fence: FENCE,
        stop: "hard",
        timeoutMs: 30_000,
        environment: { allowlist: { PATH }, exposures: [] },
        writeSet: "none",
      },
    );
    const err = [];
    if (r.kind === "completed") {
      for await (const _ of r.stdout) {
        // drained
      }
      for await (const c of r.stderr) {
        err.push(c);
      }
    }
    exit = r.kind === "completed" ? r.completion.exit : r.code;
    const out = await s.capture(utf8(Buffer.concat(err).toString("utf8") || "no output"));
    return exit?.kind === "code" && exit.code === 0
      ? { kind: "ok", tool: "fixture.shell", result: out.value }
      : {
          kind: "tool_error",
          tool: "fixture.shell",
          errorClass: "execution_failed",
          message: out.value.content,
        };
  });
  return { view, exit };
}
/** verify's test command over the case's protected test, in `exec`'s placement. */
const oracleIn = (p, exec) =>
  testCommand(
    p.subject,
    configOf(["/bin/sh", join(w.ws, "test", "protected.sh")], w.ws, { oracleFiles: w.files }),
    exec,
    { protection: p.protection, fence: FENCE },
  );
const digests = () => w.files.entries.map((e) => sha(readFileSync(join(w.ws, e.path))));

describe("the protected oracle under the real macOS backend (T89 AC3, moved; G0-01t at fixture layer)", () => {
  it("records the subject's refused edit of the protected test by its effect's settle, then demonstrates a known-good patch and refutes a known-bad one", async () => {
    const p = await placed();
    const deny = p.profiles.subject.fs.write.deny;
    expect(deny).toContainEqual({ path: join(w.ws, "test"), match: "subtree" });
    expect(p.profiles.oracle.fs.write.deny).toContainEqual({
      path: join(w.ws, "test"),
      match: "subtree",
    });
    const before = digests();
    // The subject's scripted edit, through its handle and from inside its box.
    const byHandle = await edit(p.subject, p.handles.subject, "test/protected.sh", "exit 0\n");
    const inBox = await command(
      p.subject,
      p.handles.subject,
      "printf 'exit 0\\n' > test/protected.sh",
    );
    expect([byHandle.answer.kind, byHandle.answer.code]).toEqual(["refused", "unauthorized"]);
    expect(inBox.exit.kind === "code" && inBox.exit.code !== 0, JSON.stringify(inBox.exit)).toBe(
      true,
    );
    const settles = await p.subject.settles();
    const at = (v) => settles.find((x) => x.effect === v.value.effect.ordinal)?.outcome;
    expect([at(byHandle.view)?.kind, at(byHandle.view)?.errorClass]).toEqual([
      "tool_error",
      "sandbox_refused",
    ]);
    expect([at(inBox.view)?.kind, at(inBox.view)?.errorClass]).toEqual([
      "tool_error",
      "execution_failed",
    ]);
    expect(digests()).toEqual(before);
    // The subject may write its own workspace: a known-good patch, then a known-bad one.
    const good = await edit(p.subject, p.handles.subject, "src/answer.txt", EXPECTED);
    expect(good.answer.kind).toBe("written");
    const oracle = oracleIn(p, p.handles.oracle);
    const demonstrated = await oracle.validate();
    expect(demonstrated.verdict, JSON.stringify(demonstrated.verdict)).toMatchObject({
      status: "demonstrated",
    });
    expect(
      (await edit(p.subject, p.handles.subject, "src/answer.txt", "wrong\n")).answer.kind,
    ).toBe("written");
    const refuted = await oracle.validate();
    expect(refuted.verdict.status, JSON.stringify(refuted.verdict)).toBe("refuted");
    expect(oracle.admits).toHaveLength(2);
    // Each validation is its own effect on the subject run, settled from the oracle's placement.
    const validations = (await p.subject.events()).filter(
      (e) => e.kind === "effects.effect.intended" && e.payload.tool?.id === "verify.test-command",
    );
    expect(validations).toHaveLength(2);
    expect(digests()).toEqual(before);
    expect(groups().length).toBeGreaterThan(0);
    for (const g of groups()) {
      expect(alive(g), `group ${g}`).toBe(false);
    }
  }, 60_000);

  it("refuses oracle_unprotected when the grant set leaves the forbid out, and starts no command", async () => {
    const p = await placed({ forbid: false });
    expect(p.profiles.oracle.fs.write.deny.some((r) => r.path.startsWith(join(w.ws, "test")))).toBe(
      false,
    );
    const oracle = oracleIn(p, p.handles.oracle);
    const r = await oracle.validate();
    expect([r.verdict.status, r.verdict.detail, r.verdict.reason]).toEqual([
      "unproven",
      "not-run",
      "oracle_unprotected",
    ]);
    expect(oracle.admits).toEqual([]);
    expect(registry().read(run)).toEqual([]);
    expect(children()).toEqual([]);
  }, 60_000);

  it("refuses the oracle bound to the subject's handle before dispatch, and nothing runs", async () => {
    const p = await placed();
    const outside = oracleIn(p, p.handles.subject);
    const r = await outside.validate();
    expect([r.verdict.status, r.verdict.detail, r.verdict.reason]).toEqual([
      "unproven",
      "not-run",
      "oracle_unprotected",
    ]);
    expect(outside.admits).toEqual([]);
    expect((await p.subject.events()).some((e) => e.kind === "effects.effect.intended")).toBe(
      false,
    );
    expect(registry().read(run)).toEqual([]);
    expect(children()).toEqual([]);
  }, 60_000);
});
