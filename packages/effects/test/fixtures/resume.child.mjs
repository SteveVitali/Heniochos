// T41's crash child: on a SQLite store it either starts a run (a plan, a strategy binding and one
// keyed `idempotent` effect, dispatched; `start`), or resumes the run through the resumer (`resume`).
// It reports from inside the attempt's external action, or the resume's outcome, and stays there until
// the parent kills it with SIGKILL. The decision point, compute fence and revalidate seam are fakes as
// in T39's fixtures, `model`'s builder a stand-in of its seam type (ADR-162), and the world a JSON-lines
// file of the keys applied. Synthetic values only.
//   node resume.child.mjs <db path> <world path> <input json>
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { kindTable } from "@heniochos/contracts";
import { createEffectGate } from "@heniochos/effects";
import { createResumer } from "@heniochos/effects/replay";
import { SPEC_VERSIONS, createLedger, decodeEvent, loadKindRegistry } from "@heniochos/ledger";
import { localHost, openSqliteStore } from "@heniochos/ledger/sqlite";

const [path, worldPath, inputJson] = process.argv.slice(2);
const input = JSON.parse(inputJson);
const say = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);
const hang = () => new Promise(() => setInterval(() => undefined, 1 << 30));
const hex = (c) => c.repeat(64);
const PRODUCERS = ["effects", "authority", "ledger", "model", "sandbox", "compose", "kernel"].map(
  (part) => ({ part }),
);
const FIXTURE_KINDS = [
  "authority.decision.recorded",
  "sandbox.fence.applied",
  "kernel.strategy.bound",
];
const table = kindTable.map((k) =>
  FIXTURE_KINDS.includes(k.kind) && k.maxBodyBytes === "unknown"
    ? {
        ...k,
        versions: [1],
        retention: "audit",
        contentSlots: [],
        maxBodyBytes: 4096,
        tier: "C0",
        intent: false,
      }
    : k,
);
const registry = loadKindRegistry({ table });
const auth = (e) => ({
  scope: input.scope,
  decision: {
    stream: {
      kind: "control",
      ref: { scope: input.scope, partition: "p-1", domain: "authority", stream: "d" },
    },
    seq: 1,
    hash: `sha256:${hex("b")}`,
  },
  effect: e.effect,
  args: e.argsDigest,
  requirements: `sha256:${hex("c")}`,
  generation: input.context.generation,
  expiresAt: "2099-01-01T00:00:00.000Z",
  singleUse: true,
});
const decide = {
  decide: async (e) => ({ verdict: "permit", authorization: auth(e) }),
  revalidate: async (_r, e) => ({ verdict: "permit", authorization: auth(e) }),
  verify: () => true,
};
const decisionDrafts = (d) => [
  {
    kind: "authority.decision.recorded",
    schema: { id: "heniochos/t37-fixture/decision-recorded@1", digest: `sha256:${hex("1")}` },
    payload: { verdict: d.verdict, by: "_t41.child" },
  },
];
const applied = () =>
  existsSync(worldPath) ? readFileSync(worldPath, "utf8").split("\n").filter(Boolean) : [];
const ok = (tool) => ({
  kind: "ok",
  tool,
  result: { content: input.content, label: input.content },
});
const fail = (r) => {
  say({ refused: r.error?.code ?? r.refused?.code });
  process.exit(1);
};

const store = openSqliteStore({ scope: input.scope, path });
const ledger = createLedger({}, { store, registry, host: localHost() });
if (input.mode === "start") {
  const created = await ledger.createRun(
    { ...input.header, plan: input.plan, strategy: input.strategy },
    PRODUCERS,
  );
  if (!created.ok) {
    fail(created);
  }
  const writer = created.value;
  const gate = createEffectGate(
    { maxAttempts: 10 },
    { writer, reader: ledger.reader, lease: writer.lease, decide, decisionDrafts },
  );
  const begun = await gate.begin(input.proposal, { ...input.context, run: writer.run });
  if (!begun.ok) {
    fail(begun);
  }
  const permit = await gate.dispatch(begun.value);
  if (!permit.ok) {
    fail(permit);
  }
  say({ run: writer.run.run, attempt: permit.value.attempt });
  await hang();
}
const fenceOf = (writer) => ({
  async stop(previous, target) {
    await writer.append([
      {
        kind: "sandbox.fence.applied",
        schema: { id: "heniochos/t39-fixture/fence-applied@1", digest: `sha256:${hex("9")}` },
        payload: {
          previousFence: previous.generation,
          method: "process-tree",
          stopped: 1,
          confirmed: true,
        },
      },
    ]);
    let ref;
    for await (const e of ledger.reader.events(target.run, { kinds: ["sandbox.fence.applied"] })) {
      ref = { stream: e.stream, seq: e.seq, hash: e.hash };
    }
    return {
      kind: "confirmed",
      evidence: {
        subject: {
          placement: target.placements[0],
          holder: previous.holder,
          generation: previous.generation,
        },
        mechanism: "process-tree",
        observedAt: "2026-01-01T00:00:01.000Z",
        proof: [ref],
        coveredDescendants: [],
        keyHolders: [],
        keyReleaseProof: [],
        residual: [],
        externalEffects: [],
      },
    };
  },
});
const resumer = createResumer(
  {},
  {
    ledger,
    producers: PRODUCERS,
    effects: ({ writer, reader, lease }) =>
      createEffectGate(
        { maxAttempts: 10 },
        {
          writer,
          reader,
          lease,
          decide,
          decisionDrafts,
          fence: fenceOf(writer),
          revalidator: {
            revalidate: async (_q, e) => ({ verdict: "permit", authorization: auth(e) }),
          },
          reservations: { hold: async () => ({ ok: true, value: undefined }) },
        },
      ),
    verify: (run) => ledger.verify({ kind: "run", ref: run }),
    versions: { supported: SPEC_VERSIONS, decode: (e) => decodeEvent(e, registry) },
    callFailed: (i) => ({
      ok: true,
      value: {
        draft: {
          kind: "model.call.failed",
          schema: { id: "heniochos/model/call-failed@1", digest: `sha256:${hex("0")}` },
          payload: {
            call: i.call,
            attempt: i.attempt,
            error: i.error,
            reconstructed: { reason: i.reconstructed },
          },
        },
        artifacts: [],
      },
    }),
  },
);
const run = { scope: input.scope, run: input.run };
const actions = {
  propose: (s) => ({
    effect: { run, ordinal: s.effect },
    args: s.intent.args,
    argsDigest: s.intent.delivery.argsDigest,
    requirements: [{ kind: "net.connect", scope: {} }],
    origin: "model",
    effectClass: s.intent.delivery.class,
    preview: input.content,
    mediation: { origin: "mediated" },
  }),
  async execute(s, permit) {
    // Killed inside its re-execution: the attempt's marker is durable, its outcome never recorded.
    say({ attempt: permit.attempt });
    if (input.hang !== false) {
      return hang();
    }
    if (!applied().includes(permit.key)) {
      appendFileSync(worldPath, `${permit.key}\n`);
    }
    return ok(s.intent.tool.id);
  },
};
const out = await resumer.resume(run, {
  code: input.code,
  placements: ["placement-1"],
  context: { ...input.context, run },
  actions,
});
if (!out.ok) {
  fail(out);
}
say(
  "resumed" in out.value ? { resumed: out.value.resumed.facts.resumesWithoutProgress } : out.value,
);
await hang();
