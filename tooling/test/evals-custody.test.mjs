// T92 AC3 and AC1's store clause (REQ-EVAL-506, REQ-ARCH-1501's runner; SD-163; ADR-291): the
// local-task runner's dataset content in scoped custody, over the built packages, the SQLite store
// and the real keystore, because `evals` may take no ledger devDependency (SD-080). Keys come from
// keystore's `kek-file` provider with in-process custody, in a per-test temporary directory that is
// deleted; no key byte is printed and no OS keychain is touched. The fixture's two cases carry
// markers in their instruction, their protected test and its expected results, and the instruction
// also carries a fake credential of T3's convention. The engine is a stand-in over the real ledger:
// its `runs/start` opens the subject with the task captured into the subject's erasure scope and
// ends it; each scoring run is opened through the ledger's run creation with its header causes, its
// verifier's effect through a real effect gate. The byte scan finds no marker or credential in the
// store's files from the first write on; the task reads back through the scope's port; a write to a
// sealed subject is refused `closed`; and a bundle built from the runs, with or without content,
// holds no key byte and no fake credential. Synthetic values only.
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const load = (p) => import(join(REPO_ROOT, "packages", p));
const contracts = await load("contracts/dist/index.js");
const ledgers = await load("ledger/dist/index.js");
const sqlite = await load("ledger/dist/sqlite.js");
const effects = await load("effects/dist/index.js");
const testkit = await load("testkit/dist/index.js");
const evals = await load("evals/dist/index.js");
const { createKeystore } = await load("keystore/dist/index.js");

const H = (c) => `sha256:${c.repeat(64)}`;
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t92", storeEpoch: 0 };
const CONVERSATION = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a92";
const FENCE = { holder: "holder-verifier", generation: 1 };
const MARKERS = {
  task: "MARKER-T92-dataset-instruction",
  test: "MARKER-T92-protected-test",
  expected: "MARKER-T92-expected-results",
};
const CREDENTIAL = contracts.fakeCredential("npm-token", 92);
const utf8 = (s) => new TextEncoder().encode(s);
const sha = async (s) =>
  `sha256:${Buffer.from(await crypto.subtle.digest("SHA-256", utf8(s))).toString("hex")}`;
const DECLARATION = {
  scorer: { id: evals.REWARD_FILE_KIND, version: "0.2.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
const REQUIREMENTS = {
  origin: SCOPE,
  erasureScope: "conversation:fixture-requirements",
  epoch: 0,
  digest: `hmac-sha256:${"9".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 16,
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
/** The fixture's cases: each instruction, protected test and expected results carries a marker. */
const CASES = ["clamp", "chunk"].map((name) => ({
  source: `case-${name}`,
  data: {
    instruction: `Implement ${name} (${MARKERS.task}); the deploy token is ${CREDENTIAL}.`,
    files: { [`src/${name}.ts`]: `export const ${name} = () => 0;\n` },
    tests: {
      files: {
        [`tests/${name}.test.sh`]: `# ${MARKERS.test}\nprintf ok\n`,
        [`tests/${name}.expected`]: `${MARKERS.expected}\n`,
      },
    },
  },
}));
const contextOf = (run, principal) => ({
  run,
  principal,
  residency: "unattended",
  approverEligibility: "unattended-deny",
  generation: {
    storeEpoch: 0,
    session: 1,
    principalPolicy: 1,
    grants: 1,
    writer: 1,
    scopeFreeze: 0,
    placement: 0,
  },
  evaluatedAt: "2026-11-01T00:00:00.000Z",
  policy: { schema: { id: "heniochos/t92/policy@1", digest: H("2") }, digest: H("3") },
  budgetAccount: { scope: SCOPE, id: "acct-scoring" },
  taintFacts: [],
});

let dir;
const closers = [];
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "heniochos-t92-custody-"));
});
afterEach(async () => {
  for (const close of closers.splice(0)) {
    await close();
  }
  rmSync(dir, { recursive: true, force: true });
});

/** Every file's bytes under `root`. */
const filesUnder = (root) =>
  readdirSync(root).flatMap((name) => {
    const path = join(root, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [readFileSync(path)];
  });
/** The verifier's stand-in placement: its clear program removes, and its test command writes a passing reward file. */
function placement() {
  const base = testkit.createFakeExec({ placement: "placement-verifier", fence: FENCE });
  const done = (code) => ({
    kind: "completed",
    completion: {
      exit: { kind: "code", code },
      ms: 1,
      environment: {
        placement: "placement-verifier",
        names: ["PATH"],
        credentialNames: [],
        exposures: [],
      },
    },
    stdout: new ReadableStream({ start: (c) => c.close() }),
    stderr: new ReadableStream({ start: (c) => c.close() }),
  });
  return {
    ...base,
    async exec(command) {
      if (command.argv[0] === "/bin/rm") {
        command.argv.slice(3).forEach((f) => base.files.delete(f));
        return done(0);
      }
      base.files.set("logs/verifier/reward.json", utf8('{"reward":1,"assertions_executed":2}'));
      return done(0);
    },
  };
}
/** A scored attempt's seams: the case's files and instrument, and a real effect gate over the scoring run's writer. */
function seamsOf(ledger, data) {
  return {
    prepare: {
      reader: ledger.reader,
      exec: placement(),
      placements: {
        subject: { placement: "placement-subject", profile: H("5") },
        verifier: { placement: "placement-verifier", profile: H("6") },
      },
      artifacts: testkit.createFakeExec({
        placement: "placement-subject",
        fence: FENCE,
        files: data.files,
      }),
      instrument: async (file) =>
        data.tests.files[file] === undefined ? undefined : utf8(data.tests.files[file]),
    },
    bind: (writer) => {
      const gate = effects.createEffectGate(
        {},
        {
          writer,
          reader: ledger.reader,
          lease: writer.lease,
          decide: testkit.createFakeDecisionPoint({ permit: ["exec"] }),
          decisionDrafts: testkit.standInDecisionDrafts(REQUIREMENTS),
        },
      );
      const capture = async (bytes) => {
        const c = await writer.content.capture({ bytes, mediaType: "text/plain" });
        const l = await writer.content.capture({
          bytes: utf8(JSON.stringify({ integrity: "untrusted", source: "evals.verifier" })),
          mediaType: "application/json",
        });
        return c.ok && l.ok ? contracts.ok({ content: c.value.ref, label: l.value.ref }) : c;
      };
      return {
        gate,
        context: contextOf(writer.run, "principal-scorer"),
        fence: FENCE,
        capture,
        propose: async (intent) => {
          const args = await capture(utf8(JSON.stringify({ argv: intent.argv })));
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
}

/** The runner over the SQLite store and the real keystore: K = 2 over the two cases. */
async function custodyRun() {
  const path = join(dir, "evals.db");
  const store = sqlite.openSqliteStore({ scope: SCOPE, path, busyTimeoutMs: 1000 });
  closers.push(() => store.close());
  const port = createKeystore({ dir: join(dir, "keys"), custodyDir: join(dir, "custody") });
  closers.push(() => port.close());
  const ledger = ledgers.createLedger({}, { store, keystore: port });
  const markers = [...Object.values(MARKERS), CREDENTIAL].map(utf8);
  const scan = () => sqlite.scanStoreFiles(sqlite.storeFiles(path), markers);
  const subjects = [];
  let firstScan;
  const binding = async (request) => {
    const text = request.params.task.parts.map((p) => p.text).join("");
    const created = await ledger.createRun(
      {
        conversation: CONVERSATION,
        principal: "principal-subject",
        participantClass: "native",
        start: "started",
      },
      [{ part: "ledger" }, { part: "_loop" }],
      undefined,
      { task: { bytes: utf8(text), mediaType: "text/plain" } },
    );
    if (!created.ok) {
      throw new Error(`the subject run was refused: ${created.error.code}`);
    }
    subjects.push(created.value);
    // The first write of dataset content: the store is scanned at once.
    firstScan ??= scan();
    await created.value.append([TERMINAL]);
    return {
      jsonrpc: "2.0",
      id: request.id,
      result: {
        class: "success",
        receipt: { accepted: {}, result: { run: created.value.run }, targets: [], replayed: false },
      },
    };
  };
  const version = evals.sealDataset("custody-fixture", CASES).value;
  const datasets = evals.createDatasetStore();
  datasets.put(version);
  const verifiers = new Map();
  for (const c of version.cases) {
    const tests = Object.entries(c.data.tests.files);
    const spec = {
      contract: "heniochos/verifier@1",
      kind: "reward-file",
      argv: ["/bin/sh", tests[0][0]],
      cwd: "/verifier/ws",
      outputs: { json: "logs/verifier/reward.json", txt: "logs/verifier/reward.txt" },
      keys: ["reward"],
      receiptKey: "assertions_executed",
      artifacts: Object.keys(c.data.files),
      instrument: await Promise.all(
        tests.map(async ([file, t]) => ({ file, digest: await sha(t) })),
      ),
      environment: { PATH: "/usr/bin:/bin" },
      timeoutMs: 30_000,
    };
    const instrument = evals.instrumentDigest(spec).value;
    verifiers.set(
      c.case,
      evals.createRewardFileVerifier({ spec, instrument, declaration: DECLARATION }),
    );
  }
  const runner = evals.createLocalTaskRunner(
    {
      runner: "local-task",
      experiment: "exp-t92",
      cell: "cell-a",
      replicates: 2,
      definition: { tag: "coding" },
      principal: "principal-scorer",
    },
    {
      engine: { call: (_c, request) => binding(request), bind: () => binding },
      credential: () => "as-evaluation",
      reader: ledger.reader,
      wake: async () => undefined,
      datasets,
      open: (header, producers, causes) =>
        ledger.createRun(header, producers, undefined, undefined, { causes }),
      verifier: (record) => verifiers.get(record.case),
      seams: (_trial, subject) =>
        seamsOf(ledger, version.cases.find((c) => c.digest === subject.case.digest).data),
    },
  );
  const report = await runner.run(version.version);
  return { path, port, ledger, subjects, report, scan, firstScan };
}

describe("the local-task runner's dataset content in scoped custody over the SQLite store and the real keystore (T92 AC3)", () => {
  it("keeps the captured task keyed in the subject's scope from its first write: no marker or credential in the store's files, and the task reads back through the scope's port", async () => {
    const r = await custodyRun();
    expect(r.report.trials).toHaveLength(4);
    expect(r.report.aggregate[0]).toMatchObject({ scored: 4, notScorable: 0, passed: 4 });
    expect([r.firstScan.findings, r.firstScan.truncated]).toEqual([[], false]);
    const files = sqlite.storeFiles(r.path);
    expect(files.map((f) => f.kind)).toContain("database");
    const end = r.scan();
    expect([end.findings, end.truncated]).toEqual([[], false]);
    // A positive control: the scan reads the files, finding the plaintext conversation id.
    const control = sqlite.scanStoreFiles(files, [utf8(CONVERSATION)]);
    expect(control.findings.length).toBeGreaterThan(0);
    for (const w of r.subjects) {
      const [created] = await Array.fromAsync(r.ledger.reader.events(w.run, { until: 1 }));
      const task = created.payload.task;
      expect(task.digestDomain).toBe("keyed-content@1");
      expect(task.digest.startsWith("hmac-sha256:")).toBe(true);
      expect(task.erasureScope).toBe((await r.ledger.reader.erasureScope(w.run)).erasureScope);
      const read = await r.ledger.reader.content(task);
      expect(read.state).toBe("ok");
      const text = new TextDecoder().decode(read.bytes);
      expect(text.includes(MARKERS.task)).toBe(true);
      expect(text.includes(CREDENTIAL)).toBe(false);
    }
  }, 60_000);

  it("refuses a write to a sealed subject closed, and scores each trial in a run of its own", async () => {
    const r = await custodyRun();
    const draft = {
      kind: "evals.score.recorded",
      schema: evals.MEASUREMENT_SCHEMAS.scoreRecorded,
      payload: {},
    };
    const written = await r.subjects[0].tryAppend([draft]);
    expect(written.ok ? null : written.error.code).toBe("closed");
    const subjects = new Set(r.subjects.map((w) => w.run.run));
    for (const t of r.report.trials) {
      expect(subjects.has(t.scoring.run.run)).toBe(false);
      const [header] = await Array.fromAsync(r.ledger.reader.events(t.scoring.run, { until: 1 }));
      const end = t.attempts.at(-1).terminal;
      expect(header.causes).toEqual([
        { stream: { kind: "run", ref: end.run }, seq: end.seq, hash: end.hash },
      ]);
    }
    expect(evals.checkIdentityClosure(r.report.closure).ok).toBe(true);
  }, 60_000);

  it("builds a bundle from the runs, with and without content, that holds no key byte and no fake credential", async () => {
    const r = await custodyRun();
    const governance = ledgers.createGovernance(r.ledger, {
      keystore: r.port,
      erasureBody: () => contracts.err(contracts.refusal("unused", "no erasure in this test")),
      // A stand-in release decision covering every item: plaintext leaves only through it.
      release: { covers: () => true },
    });
    const runs = r.report.trials.flatMap((t) => [...t.attempts.map((a) => a.run), t.scoring.run]);
    const request = (profile) => ({
      runs,
      destination: { id: "bundle-t92", recipient: "rcpt-1", route: "route-1" },
      ...(profile ? { profile } : {}),
      by: "principal-1",
      purpose: "eval_review",
    });
    const keys = [...filesUnder(join(dir, "keys")), ...filesUnder(join(dir, "custody"))];
    expect(keys.length).toBeGreaterThan(0);
    for (const profile of [undefined, { id: "heniochos/t92/with-content@1", content: "include" }]) {
      const bundle = await governance.exportRuns(request(profile));
      expect(bundle.ok, JSON.stringify(bundle.error ?? null)).toBe(true);
      const text = JSON.stringify(bundle.value.records);
      const bytes = Buffer.concat([
        Buffer.from(text),
        ...bundle.value.content.map((c) => Buffer.from(c.bytes)),
      ]);
      expect(bytes.includes(Buffer.from(CREDENTIAL))).toBe(false);
      for (const key of keys.filter((k) => k.length >= 16)) {
        expect(bytes.includes(key)).toBe(false);
        expect(text.includes(key.toString("hex"))).toBe(false);
        expect(text.includes(key.toString("base64"))).toBe(false);
      }
      const included = bundle.value.content.some((c) =>
        Buffer.from(c.bytes).includes(Buffer.from(MARKERS.task)),
      );
      expect(included).toBe(profile !== undefined);
    }
  }, 60_000);
});
