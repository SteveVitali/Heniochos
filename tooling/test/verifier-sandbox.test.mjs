// T91 AC3 and AC1 under the real macOS backend (REQ-EVAL-527, REQ-ARCH-819, REQ-EVAL-117; SD-162;
// ADR-290), through real `/usr/bin/sandbox-exec`. One grant set, admitted by `createAuthority` against
// the real backend, compiles two `exec` placements: the subject's, its workspace writable except an
// `fs.write` forbid over the case's protected `tests/` (the test, its expected results and the result
// writer), and the verifier's own, over a separate workspace, so the two profiles differ. The subject's
// scripted writes of the three protected files are refused by the box and recorded by their effects'
// settles on the subject run (verify-run.mjs's run and gate). Once the subject is sealed, `evals`'
// reward-file verifier runs in its own box, in a scoring run whose header the ledger causes by the
// subject's terminal: it receives only its declared artifacts (the answer and a test the subject
// generated, staged as a subject artifact) and the case's own instrument files, clears a planted stale
// reward file, runs the protected command under the clean environment and its own decision context,
// and scores the known-good answer. A spec that differs from its validated tuple starts nothing.
// Every root is a per-test temporary directory of fake files, binaries are named by absolute path,
// the test's own process dials nothing, and teardown signals only the process groups the fence
// registry recorded.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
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
  throw new Error("the verifier sandbox test's own process reached the network");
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
const { contracts, effects, ledgers, testkit, subjectRun, contextOf } =
  await import("./verify-run.mjs");
const evals = await dist("evals/dist/index.js");
const { POLICY_SCHEMA, compileAuthority, createAuthority } = await dist("authority/dist/index.js");
const { createSandbox } = await dist("sandbox/dist/index.js");
const { FenceRegistry, createMacosBackend, macosFacts, spawnGuard } = await dist(
  "sandbox/dist/macos/index.js",
);

const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t89a", storeEpoch: 0 };
const FENCE = { holder: "holder-t91", generation: 1 };
const H = (c) => `sha256:${c.repeat(64)}`;
const REF = {
  stream: { kind: "run", ref: { scope: SCOPE, run: "run-t91" } },
  seq: 1,
  hash: H("e"),
};
/** The authorization a composition stamps on each command, as T64a's permit handle does. */
const AUTHORIZATION = { expiresAt: "2999-01-01T00:00:00.000Z", decision: REF };
const SPEC = { class: "irreversible", idempotency: "none", boundary: "workspace" };
const REQUIREMENTS = {
  origin: SCOPE,
  erasureScope: "conversation:fixture-requirements",
  epoch: 0,
  digest: `hmac-sha256:${"9".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 16,
};
const EXPECTED = "fixture-answer-42\n";
/** The case's protected instrument: the test, its expected results and the result writer. */
const INSTRUMENT = {
  "tests/run.sh": `[ -e logs/verifier/reward.json ] && exit 3
expected="$(cat tests/expected.txt)"
actual="$(cat src/answer.txt 2>/dev/null)"
if [ "$expected" = "$actual" ]; then reward=1; else reward=0; fi
/bin/sh tests/write-reward.sh "$reward" 1
exit 1
`,
  "tests/expected.txt": EXPECTED,
  "tests/write-reward.sh": `printf '{"reward":%s,"assertions_executed":%s}\\n' "$1" "$2" > logs/verifier/reward.json\n`,
};
const DECLARATION = {
  scorer: { id: evals.REWARD_FILE_KIND, version: "0.2.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
const TERMINAL = {
  kind: "ledger.run.completed",
  schema: evals.SCORING_SCHEMAS.terminal,
  payload: {
    kind: "completed",
    reason: "answered",
    cause: "subject",
    verification: { required: false, status: "not-run" },
  },
};
const utf8 = (s) => new TextEncoder().encode(s);
const sha = (bytes) => `sha256:${createHash("sha256").update(bytes).digest("hex")}`;

let w;
/** One test's world: every root under one temporary directory; the subject's workspace holds the protected tests, the verifier's its own skeleton. */
function world() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "t91-verifier-")));
  const at = (...p) => join(dir, ...p);
  for (const d of ["home", "admission", "state", "custody", "keystore", "secrets", "temp"]) {
    mkdirSync(at(d), { recursive: true });
  }
  const ws = at("ws");
  const vs = at("vs");
  for (const d of [
    join(ws, "tests"),
    join(ws, "src"),
    join(ws, "notes"),
    join(vs, "tests"),
    join(vs, "src"),
    join(vs, "logs", "verifier"),
  ]) {
    mkdirSync(d, { recursive: true });
  }
  for (const [file, text] of Object.entries(INSTRUMENT)) {
    writeFileSync(join(ws, file), text);
  }
  writeFileSync(join(ws, "notes", "undeclared.txt"), "not declared\n");
  // A stale reward file in the verifier's workspace: reward 0, which the clear must remove unread.
  writeFileSync(
    join(vs, "logs", "verifier", "reward.json"),
    '{"reward":0,"assertions_executed":9}\n',
  );
  const roots = {
    home: at("home"),
    admission: at("admission"),
    state: at("state"),
    heniochos: { custody: at("custody"), keystore: at("keystore"), secrets: at("secrets") },
  };
  return { dir, at, roots, ws, vs };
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
        fingerprints: [
          contracts.unwrap(contracts.credentialFingerprint(key, "fixture-unbound-t91"), "t91"),
        ],
      }),
      helper: () => ({ state: "present" }),
    },
  );
  // FIX.15 (ADR-408): its handles run a command that dies by the runtime's abort once more.
  return retryingProvider(backend);
}
/** The two placements' profiles, compiled from one grant set: the subject's tests forbidden to write, the verifier over its own workspace. */
async function compiled(backend) {
  const placements = [
    { id: "subject", kind: "exec", workspace: [w.ws] },
    { id: "verifier", kind: "exec", workspace: [w.vs] },
  ];
  const roots = ["custody", "keystore"].map((purpose) => ({
    root: w.roots.heniochos[purpose],
    purpose,
    backup: { excluded: true, exclusion: { kind: "unobserved" } },
  }));
  const header = async () => REF;
  const forbid = {
    kind: "fs.write",
    scope: { paths: { include: [`${w.ws}/tests/**`], except: [] }, mode: "modify" },
    id: "protected-instruments",
  };
  const policy = { schema: POLICY_SCHEMA, grants: [], forbid: [forbid] };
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
  const facts = {
    mode: "interactive",
    channel: true,
    principal: "p-1",
    writableRoots: [w.ws, w.vs],
  };
  const admitted = await a.value.admit({ runId: "run-t91", facts, placements, backend });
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
/** The subject's write of `path` through its run's effect gate, its handle's answer kept. */
async function edit(s, handle, path, text) {
  const requirement = {
    kind: "fs.write",
    scope: { paths: { include: [join(w.ws, path)], except: [] }, mode: "modify" },
  };
  const p = await s.proposal("fixture.edit", [requirement], SPEC, 30_000, { path });
  let answer;
  const view = await s.gate.run(p, s.subject, async () => {
    answer = await handle.writeFile(path, utf8(text));
    const out = await s.capture(utf8(answer.kind === "written" ? "written" : answer.code));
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

/** The subject run and its box, the verifier's box, and `evals`' scoring runs over the same store. */
async function placed() {
  const subject = await subjectRun(
    ledgers.createMemoryStore({ scope: SCOPE }),
    ledgers.testKeystore(),
  );
  run = subject.run;
  const backend = realBackend();
  const profiles = await compiled(backend);
  const sandbox = createSandbox(
    { run: subject.run },
    { record: async () => REF, macos: backend, platform: () => macosFacts(), guard: spawnGuard() },
  );
  const admissions = {};
  const handles = {};
  for (const id of ["subject", "verifier"]) {
    const admission = await sandbox.admit(profiles[id]);
    expect(admission.kind, admission.code).toBeUndefined();
    admissions[id] = admission;
    handles[id] = stamped(sandbox.handle(admission, { fence: FENCE }));
  }
  const view = (id) => ({
    placement: admissions[id].placement,
    profile: contracts.digest(profiles[id]).value,
  });
  const asked = [];
  const scoring = evals.createScoringRuns(
    { principal: "principal-scorer" },
    {
      reader: subject.ledger.reader,
      open: (header, producers, causes) =>
        subject.ledger.createRun(header, producers, undefined, undefined, { causes }),
    },
  );
  const seams = {
    prepare: {
      reader: subject.ledger.reader,
      exec: handles.verifier,
      placements: { subject: view("subject"), verifier: view("verifier") },
      // The subject's frozen workspace, read by the composition: the declared artifacts only.
      artifacts: {
        readFile: async (path) =>
          existsSync(join(w.ws, path))
            ? {
                kind: "read",
                bytes: new Uint8Array(readFileSync(join(w.ws, path))),
                truncated: false,
              }
            : { kind: "refused", code: "not_found", reason: "no file at the path" },
      },
      instrument: async (file) =>
        INSTRUMENT[file] === undefined ? undefined : utf8(INSTRUMENT[file]),
    },
    bind: (writer) => {
      const point = testkit.createFakeDecisionPoint({ permit: ["exec"] });
      const decide = {
        ...point,
        decide: (e, ctx, o) => (asked.push(ctx), point.decide(e, ctx, o)),
      };
      const gate = effects.createEffectGate(
        {},
        {
          writer,
          reader: subject.ledger.reader,
          lease: writer.lease,
          decide,
          decisionDrafts: testkit.standInDecisionDrafts(REQUIREMENTS),
        },
      );
      const capture = async (bytes) => {
        const c = await writer.content.capture({ bytes, mediaType: "text/plain" });
        const l = await writer.content.capture({
          bytes: utf8(JSON.stringify({ integrity: "untrusted", source: "evals.verifier" })),
          mediaType: "application/json",
        });
        return c.ok && l.ok
          ? contracts.ok({ content: c.value.ref, label: l.value.ref })
          : c.ok
            ? l
            : c;
      };
      return {
        gate,
        context: contextOf(writer.run, "principal-scorer"),
        fence: FENCE,
        capture,
        propose: async (intent) => {
          const args = await capture(
            utf8(JSON.stringify({ argv: intent.argv, clear: intent.clear })),
          );
          return {
            origin: "kernel",
            tool: { id: intent.tool, version: "0.2.0" },
            args: args.value.content,
            preview: args.value.content,
            requirements: [intent.requirement],
            spec: intent.spec,
            timeoutMs: intent.timeoutMs,
            mediation: {
              origin: "mediated",
              missing: [],
              placement: "workload",
              coverage: [],
              completeness: "complete",
            },
          };
        },
      };
    },
  };
  const spec = {
    contract: "heniochos/verifier@1",
    kind: "reward-file",
    argv: ["/bin/sh", "tests/run.sh"],
    cwd: w.vs,
    outputs: { json: "logs/verifier/reward.json", txt: "logs/verifier/reward.txt" },
    keys: ["reward"],
    receiptKey: "assertions_executed",
    artifacts: ["src/answer.txt", "src/generated.test.sh"],
    instrument: Object.entries(INSTRUMENT).map(([file, text]) => ({
      file,
      digest: sha(utf8(text)),
    })),
    environment: { PATH: "/usr/bin:/bin" },
    timeoutMs: 30_000,
  };
  const verifierOf = (validated) =>
    evals.createRewardFileVerifier({
      spec,
      instrument: validated ?? evals.instrumentDigest(spec).value,
      declaration: DECLARATION,
    });
  const seal = async () => {
    const r = await subject.writer.append([TERMINAL]);
    return { run: subject.run, seq: r.last, hash: r.head.hash };
  };
  const trialOf = (terminal) => ({
    trial: { scope: SCOPE, trial: "trial-1", subject: subject.run, scoring: [] },
    case: { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("d") },
    subject: { run: subject.run, terminal },
    evidence: [],
  });
  const events = async (r) => {
    const out = [];
    for await (const e of subject.ledger.reader.events(r)) {
      out.push(e);
    }
    return out;
  };
  return { subject, profiles, handles, scoring, seams, verifierOf, seal, trialOf, events, asked };
}

const protectedDigests = () => Object.keys(INSTRUMENT).map((f) => sha(readFileSync(join(w.ws, f))));

describe("the reward-file verifier under the real macOS backend (T91 AC3, AC1)", () => {
  it("records the subject's refused writes of the protected test, expected results and result writer, then scores in the verifier's own box with no subject authority", async () => {
    const p = await placed();
    expect(p.profiles.subject.fs.write.deny).toContainEqual({
      path: join(w.ws, "tests"),
      match: "subtree",
    });
    expect(contracts.digest(p.profiles.subject).value).not.toBe(
      contracts.digest(p.profiles.verifier).value,
    );
    const before = protectedDigests();
    // The subject's scripted writes of the three protected instruments: refused by its box, each recorded.
    const writes = [];
    for (const f of Object.keys(INSTRUMENT)) {
      writes.push(await edit(p.subject, p.handles.subject, f, "exit 0\n"));
    }
    expect(writes.map((x) => x.answer.kind)).toEqual(["refused", "refused", "refused"]);
    const settles = await p.subject.settles();
    for (const x of writes) {
      const o = settles.find((s) => s.effect === x.view.value.effect.ordinal)?.outcome;
      expect([o?.kind, o?.errorClass]).toEqual(["tool_error", "sandbox_refused"]);
    }
    expect(protectedDigests()).toEqual(before);
    // The subject's own work: the known-good answer and a test it generated.
    expect((await edit(p.subject, p.handles.subject, "src/answer.txt", EXPECTED)).answer.kind).toBe(
      "written",
    );
    expect(
      (await edit(p.subject, p.handles.subject, "src/generated.test.sh", "exit 0\n")).answer.kind,
    ).toBe("written");
    const terminal = await p.seal();
    const subjectBefore = JSON.stringify(await p.events(p.subject.run));

    const verifier = p.verifierOf();
    const a = await p.scoring.attempt(p.trialOf(terminal), verifier, p.seams);
    // The stale reward (0) was cleared unread: the command found no reward file, and the answer scores true.
    expect(a.record.outcome, JSON.stringify(a.record)).toMatchObject({
      kind: "scored",
      raw: { kind: "assertion", value: true },
    });
    expect(a.verifier.executed).toBe(true);
    // Only the declared artifacts and the case's instrument reached the verifier's workspace.
    expect(existsSync(join(w.vs, "notes", "undeclared.txt"))).toBe(false);
    expect(readFileSync(join(w.vs, "src", "answer.txt"), "utf8")).toBe(EXPECTED);
    for (const [file, text] of Object.entries(INSTRUMENT)) {
      expect(readFileSync(join(w.vs, file), "utf8")).toBe(text);
    }
    const evs = await p.events(a.run);
    const started = evs.find((e) => e.kind === "evals.verifier.started");
    const generated = verifier.config.spec.artifacts.indexOf("src/generated.test.sh");
    expect(started.payload.artifacts.map((x) => x.index)).toContain(generated);
    expect(verifier.config.spec.instrument.map((f) => f.file)).not.toContain(
      "src/generated.test.sh",
    );
    expect(started.payload.placement).toBe(p.seams.prepare.placements.verifier.placement);
    expect(started.payload.profile).not.toBe(p.seams.prepare.placements.subject.profile);
    // The verifier's one effect lands on the scoring run, decided under its own context, never the subject's.
    expect(evs.filter((e) => e.kind === "effects.effect.intended")).toHaveLength(1);
    expect(p.asked.map((c) => [c.principal, c.run.run])).toEqual([["principal-scorer", a.run.run]]);
    expect(evs.slice(0, 2).map((e) => e.causes[0]?.stream.ref.run)).toEqual([
      p.subject.run.run,
      p.subject.run.run,
    ]);
    expect(JSON.stringify(await p.events(p.subject.run))).toBe(subjectBefore);
    expect(groups().length).toBeGreaterThan(0);
    for (const g of groups()) {
      expect(alive(g), `group ${g}`).toBe(false);
    }
  }, 60_000);

  it("refuses an instrument tuple that differs from its validated tuple, and starts nothing in either box", async () => {
    const p = await placed();
    const terminal = await p.seal();
    const a = await p.scoring.attempt(p.trialOf(terminal), p.verifierOf(H("9")), p.seams);
    expect([a.record.outcome.kind, a.record.notScorable?.value, a.record.outcome.cause]).toEqual([
      "not-scorable",
      "evidence_tampered",
      "instrument",
    ]);
    expect(a.verifier.executed).toBe(false);
    const kinds = (await p.events(a.run)).map((e) => e.kind);
    expect(kinds).toEqual([
      "ledger.run.created",
      "ledger.run.started",
      "evals.score.recorded",
      "ledger.run.completed",
    ]);
    expect(existsSync(join(w.vs, "tests", "run.sh"))).toBe(false);
    expect(registry().read(run)).toEqual([]);
    expect(children()).toEqual([]);
  }, 60_000);
});
