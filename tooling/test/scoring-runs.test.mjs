// T91 AC4 and AC3's authority clause (REQ-EVAL-306, REQ-EVAL-532, REQ-EVAL-527; SD-161; ADR-290), over
// the built packages, because `evals` may take no ledger devDependency (SD-080). A subject run is
// opened, closed and scored twice on the ledger's memory store and on a SQLite store in a temporary
// directory, through `createScoringRuns` bound to the ledger's run creation with its header causes.
// Each scoring attempt is its own run, every header event caused by the subject's terminal and every
// event carrying the trial's correlate keys; the verifier's one effect goes through a real effect
// gate over the scoring run's writer, decided under the verifier's own context; the subject's records
// stay byte-identical; a score appended to the subject run is refused `closed`, and one appended to
// the system stream is refused (`owner_mismatch`: that stream's writer is the ledger's own) with nothing written; and a subject not yet sealed opens no run. The verifier's
// placement is a stand-in over testkit's fake workspace; the real macOS sandbox is
// verifier-sandbox.test.mjs. Synthetic values only.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const load = (p) => import(join(REPO_ROOT, "packages", p));
const contracts = await load("contracts/dist/index.js");
const ledgers = await load("ledger/dist/index.js");
const { openSqliteStore } = await load("ledger/dist/sqlite.js");
const effects = await load("effects/dist/index.js");
const testkit = await load("testkit/dist/index.js");
const evals = await load("evals/dist/index.js");

const H = (c) => `sha256:${c.repeat(64)}`;
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t91", storeEpoch: 0 };
const CONVERSATION = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a91";
const utf8 = (s) => new TextEncoder().encode(s);
const sha = async (s) =>
  `sha256:${Buffer.from(await crypto.subtle.digest("SHA-256", utf8(s))).toString("hex")}`;
const FENCE = { holder: "holder-verifier", generation: 1 };
const TEST = "tests/clamp.test.sh";
const INSTRUMENT = { [TEST]: "printf '%s' \"$(cat src/clamp.ts)\"\n" };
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
/** One principal's decision context on `run`. */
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
  policy: { schema: { id: "heniochos/t91/policy@1", digest: H("2") }, digest: H("3") },
  budgetAccount: { scope: SCOPE, id: "acct-scoring" },
  taintFacts: [],
});
const dir = mkdtempSync(join(tmpdir(), "heniochos-t91-scoring-"));
const opened = [];
afterAll(() => {
  for (const s of opened) {
    s.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
const stores = [
  ["memory", () => ledgers.createMemoryStore({ scope: SCOPE })],
  [
    "sqlite",
    () => {
      const s = openSqliteStore({
        scope: SCOPE,
        path: join(dir, "scoring.db"),
        busyTimeoutMs: 1000,
      });
      opened.push(s);
      return s;
    },
  ],
];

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
        for (const f of command.argv.slice(3)) {
          base.files.delete(f);
        }
        return done(0);
      }
      base.files.set("logs/verifier/reward.json", utf8('{"reward":1,"assertions_executed":2}'));
      return done(0);
    },
  };
}

async function world(open) {
  const ledger = ledgers.createLedger({}, { store: open(), keystore: ledgers.testKeystore() });
  const subject = await ledger.createRun(
    {
      conversation: CONVERSATION,
      principal: "principal-subject",
      participantClass: "native",
      correlate: { case: "ts-01-clamp" },
      start: "started",
    },
    [{ part: "ledger" }, { part: "_loop" }],
  );
  expect(subject.ok, JSON.stringify(subject.error ?? null)).toBe(true);
  const sw = subject.value;
  const events = async (run) => {
    const out = [];
    for await (const e of ledger.reader.events(run)) {
      out.push(e);
    }
    return out;
  };
  const spec = {
    contract: "heniochos/verifier@1",
    kind: "reward-file",
    argv: ["/bin/sh", TEST],
    cwd: "/verifier/ws",
    outputs: { json: "logs/verifier/reward.json", txt: "logs/verifier/reward.txt" },
    keys: ["reward"],
    receiptKey: "assertions_executed",
    artifacts: ["src/clamp.ts"],
    instrument: [{ file: TEST, digest: await sha(INSTRUMENT[TEST]) }],
    environment: { PATH: "/usr/bin:/bin" },
    timeoutMs: 30_000,
  };
  const verifier = evals.createRewardFileVerifier({
    spec,
    instrument: evals.instrumentDigest(spec).value,
    declaration: DECLARATION,
  });
  const asked = [];
  const scoring = evals.createScoringRuns(
    { principal: "principal-scorer" },
    {
      reader: ledger.reader,
      open: (header, producers, causes) =>
        ledger.createRun(header, producers, undefined, undefined, { causes }),
    },
  );
  const exec = placement();
  const seams = {
    prepare: {
      reader: ledger.reader,
      exec,
      placements: {
        subject: { placement: "placement-subject", profile: H("5") },
        verifier: { placement: "placement-verifier", profile: H("6") },
      },
      artifacts: testkit.createFakeExec({
        placement: "placement-subject",
        fence: FENCE,
        files: { "src/clamp.ts": "export const clamp = () => 0;\n" },
      }),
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
          reader: ledger.reader,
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
  const trialOf = (terminal, scoring) => ({
    trial: { scope: SCOPE, trial: "trial-1", subject: sw.run, scoring },
    case: { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("d") },
    subject: { run: sw.run, terminal },
    evidence: [],
  });
  return { ledger, sw, events, verifier, scoring, seams, asked, trialOf };
}

describe.each(stores)("scoring runs on the %s store (T91 AC4)", (_, open) => {
  it("opens one scoring run per attempt, each header caused by the subject's terminal with the trial's correlate keys, the verifier decided under its own context", async () => {
    const w = await world(open);
    // Not sealed: no run opens.
    const head = await w.ledger.reader.head(w.sw.run);
    const early = await w.scoring
      .attempt(
        w.trialOf({ run: w.sw.run, seq: head.seq, hash: head.hash }, []),
        w.verifier,
        w.seams,
      )
      .then(
        () => "ok",
        (e) => e.refusal?.code,
      );
    expect(early).toBe("subject_unsealed");
    expect((await w.ledger.open()).length).toBe(1);

    const r = await w.sw.append([TERMINAL]);
    const terminal = { run: w.sw.run, seq: r.last, hash: r.head.hash };
    const before = JSON.stringify(await w.events(w.sw.run));
    const first = await w.scoring.attempt(w.trialOf(terminal, []), w.verifier, w.seams);
    const second = await w.scoring.attempt(
      w.trialOf(terminal, [first.scoring]),
      w.verifier,
      w.seams,
    );
    expect([first.attempt, second.attempt]).toEqual([1, 2]);
    expect(first.run.run).not.toBe(second.run.run);
    const cause = {
      stream: { kind: "run", ref: w.sw.run },
      seq: terminal.seq,
      hash: terminal.hash,
    };
    for (const a of [first, second]) {
      const evs = await w.events(a.run);
      const kinds = evs.map((e) => e.kind);
      expect(kinds.slice(0, 3)).toEqual([
        "ledger.run.created",
        "ledger.run.started",
        "evals.verifier.started",
      ]);
      expect(kinds.slice(-2)).toEqual(["evals.score.recorded", "ledger.run.completed"]);
      expect(kinds.filter((k) => k === "evals.score.recorded")).toHaveLength(1);
      expect(kinds).toContain("effects.effect.intended");
      expect(evs.slice(0, 2).map((e) => e.causes)).toEqual([[cause], [cause]]);
      expect(new Set(evs.map((e) => e.correlate?.trial))).toEqual(new Set(["trial-1"]));
      expect(new Set(evs.map((e) => e.correlate?.case))).toEqual(new Set(["ts-01-clamp"]));
      expect(evs[0].payload.conversation).toBe(CONVERSATION);
      const started = evs.find((e) => e.kind === "evals.verifier.started");
      expect(started.producer.part).toBe("evals");
      expect(started.payload).toMatchObject({
        attempt: a.attempt,
        runClass: "scoring",
        subject: terminal,
        mode: "separate",
      });
      const score = evs.find((e) => e.kind === "evals.score.recorded");
      expect(score.payload).toMatchObject({
        target: terminal,
        outcome: "scored",
        value: { kind: "assertion", value: true },
      });
      expect(score.producer.part).toBe("evals");
    }
    // REQ-EVAL-527: each effect was decided under the verifier's own context, on its scoring run.
    expect(w.asked.map((c) => [c.principal, c.run.run])).toEqual([
      ["principal-scorer", first.run.run],
      ["principal-scorer", second.run.run],
    ]);
    // The subject run is byte-identical, and the stores refuse a score on it or on the system stream.
    expect(JSON.stringify(await w.events(w.sw.run))).toBe(before);
    const draft = {
      kind: "evals.score.recorded",
      schema: { id: "heniochos/evals/score-recorded@1", digest: H("a") },
      causes: [cause],
      payload: (await w.events(first.run)).find((e) => e.kind === "evals.score.recorded").payload,
    };
    const onSubject = await w.sw.tryAppend([draft]);
    expect(onSubject.ok ? null : onSubject.error.code).toBe("closed");
    const system = await w.ledger.system();
    expect(system.ok).toBe(true);
    const systemEvents = async () => {
      const out = [];
      for await (const e of w.ledger.reader.stream(system.value.stream)) {
        out.push(e.kind);
      }
      return out;
    };
    const systemBefore = await systemEvents();
    const onSystem = await system.value.tryAppend([draft]);
    // The system stream's writer is the ledger's own, and no `evals` kind is a system kind.
    expect(onSystem.ok ? null : [onSystem.error.code, onSystem.error.detail?.code]).toEqual([
      "refused",
      "owner_mismatch",
    ]);
    expect(await systemEvents()).toEqual(systemBefore);
  });
});
