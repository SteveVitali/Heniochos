// T40's cut-off child: on a SQLite store it either starts a run whose one effect dispatches attempt 1
// (`start`), or takes the run over from the dead holder and runs the gate's recovery (`recover`). It
// reports from inside the attempt's external action, or from inside the re-check before the next
// marker (`before-marker`), and stays there until the parent kills it with SIGKILL. The decision
// point, revalidate seam and compute fence are fakes as in T39's fixtures: the fence records its stop
// as a fixture `sandbox.fence.applied` and proves the stop with it. The world is a JSON-lines file
// of applications, which the probe reads. Synthetic values only.
//   node settlement.child.mjs <db path> <world path> <input json>
import { existsSync, readFileSync } from "node:fs";
import { kindTable } from "@heniochos/contracts";
import { createEffectGate } from "@heniochos/effects";
import { createLedger, loadKindRegistry } from "@heniochos/ledger";
import { localHost, openSqliteStore } from "@heniochos/ledger/sqlite";

const [path, worldPath, inputJson] = process.argv.slice(2);
const input = JSON.parse(inputJson);
const say = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);
const hang = () => new Promise(() => setInterval(() => undefined, 1 << 30));
const hex = (c) => c.repeat(64);
const PRODUCERS = [{ part: "effects" }, { part: "authority" }, { part: "sandbox" }];
const FIXTURE_KINDS = ["authority.decision.recorded", "sandbox.fence.applied"];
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
    payload: { verdict: d.verdict, by: "_t40.child" },
  },
];
const ok = (tool) => ({
  kind: "ok",
  tool,
  result: { content: input.content, label: input.content },
});
const applied = () =>
  existsSync(worldPath) ? readFileSync(worldPath, "utf8").split("\n").filter(Boolean).length : 0;
const fail = (r) => {
  say({ refused: r.error.code });
  process.exit(1);
};

const store = openSqliteStore({ scope: input.scope, path });
const ledger = createLedger(
  {},
  { store, registry: loadKindRegistry({ table }), host: localHost() },
);
if (input.mode === "start") {
  const created = await ledger.createRun(input.header, PRODUCERS);
  if (!created.ok) {
    fail(created);
  }
  const writer = created.value;
  const gate = createEffectGate(
    {},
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
const leased = await ledger.acquire({ scope: input.scope, run: input.run }, PRODUCERS);
if (!leased.ok) {
  fail(leased);
}
const { writer, lease, resumed } = leased.value;
const fence = {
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
    const evidence = {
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
    };
    return { kind: "confirmed", evidence };
  },
};
const revalidator = {
  async revalidate(_request, effect) {
    if (input.mode === "before-marker") {
      say({ revalidating: true });
      await hang();
    }
    return { verdict: "permit", authorization: auth(effect) };
  },
};
const gate = createEffectGate(
  {},
  {
    writer,
    reader: ledger.reader,
    lease,
    decide,
    decisionDrafts,
    fence,
    revalidator,
    reservations: { hold: async () => ({ ok: true, value: undefined }) },
  },
);
const actions = {
  propose: (s) => ({
    effect: { run: writer.run, ordinal: s.effect },
    args: s.intent.args,
    argsDigest: s.intent.delivery.argsDigest,
    requirements: [{ kind: "net.connect", scope: {} }],
    origin: "model",
    effectClass: s.intent.delivery.class,
    preview: input.content,
    mediation: { origin: "mediated" },
  }),
  async execute(_s, permit) {
    say({ attempt: permit.attempt });
    return hang();
  },
  probe: (s) =>
    s.effect === 1 && input.probe
      ? {
          proposal: input.probe,
          consistency: "read-your-writes",
          run: async () => ({
            outcome: ok("acme-lookup"),
            verdict:
              applied() > 0
                ? { verdict: "applied", outcome: ok("acme-send") }
                : { verdict: "not_applied" },
          }),
        }
      : undefined,
};
const report = await gate.recover({
  takeover: resumed,
  placements: ["placement-1"],
  context: { ...input.context, run: writer.run },
  actions,
});
say({ report: report.ok ? report.value : { refused: report.error.code } });
await hang();
