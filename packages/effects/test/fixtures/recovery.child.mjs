// T39's crash child: on a SQLite store it creates a run and, through the real gate, drives one effect
// per variant to the lifecycle boundary its input names (B1b: intent and permit; B2: the marker; B4:
// the world changed; B5: settled), reports, and stays in its "external action" until the parent
// kills it with SIGKILL. The world is a JSON-lines file: one line per application. The decision
// point permits; its record and the fence's kind carry fixture fields, as in gate.fixture.ts.
// Synthetic values only.
//   node recovery.child.mjs <db path> <world path> <input json>
import { appendFileSync } from "node:fs";
import { kindTable } from "@heniochos/contracts";
import { createEffectGate } from "@heniochos/effects";
import { createLedger, loadKindRegistry } from "@heniochos/ledger";
import { localHost, openSqliteStore } from "@heniochos/ledger/sqlite";

const [path, worldPath, inputJson] = process.argv.slice(2);
const input = JSON.parse(inputJson);
const say = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);
const hex = (c) => c.repeat(64);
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
    payload: { verdict: d.verdict, by: "_t39.child" },
  },
];
const ok = {
  kind: "ok",
  tool: "acme-send",
  result: { content: input.content, label: input.content },
};

const store = openSqliteStore({ scope: input.scope, path });
const ledger = createLedger(
  {},
  { store, registry: loadKindRegistry({ table }), host: localHost() },
);
const created = await ledger.createRun(input.header, [{ part: "effects" }, { part: "authority" }]);
if (!created.ok) {
  say({ refused: created.error.code });
  process.exit(1);
}
const writer = created.value;
const gate = createEffectGate(
  {},
  { writer, reader: ledger.reader, lease: writer.lease, decide, decisionDrafts },
);
const fail = (r) => {
  say({ refused: r.error.code });
  process.exit(1);
};
for (const { variant, proposal } of input.effects) {
  const begun = await gate.begin(proposal, { ...input.context, run: writer.run });
  if (!begun.ok) {
    fail(begun);
  }
  if (input.boundary === "B1b") {
    continue;
  }
  const permit = await gate.dispatch(
    begun.value,
    variant === "Ip" ? { precondition: input.pre } : undefined,
  );
  if (!permit.ok) {
    fail(permit);
  }
  if (input.boundary === "B2") {
    continue;
  }
  appendFileSync(
    worldPath,
    `${JSON.stringify({ effect: begun.value.effect.ordinal, key: permit.value.key })}\n`,
  );
  if (input.boundary === "B4") {
    continue;
  }
  const settled = await gate.settle(begun.value.effect.ordinal, ok);
  if (!settled.ok) {
    fail(settled);
  }
}
say({ run: writer.run.run, fence: writer.fence.fence });
// The attempts' external action, which never returns: the parent kills this process here.
setInterval(() => undefined, 1 << 30);
