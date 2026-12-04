// T42's crash child (AC1): on a SQLite store it starts a run, begins one keyed `idempotent` tool call
// whose decision is an `ask` (its arguments captured as content, so the intent holds them sealed),
// and records the run's wait boundary: the approval wait over the committed request and a timer wait,
// each with captured content by reference, and the accumulated counters. It reports what it wrote and
// stays there, still holding the run's lease, until the parent kills it with SIGKILL. The decision
// point is a fake as in T37's fixtures; content seals through the test-only port. Synthetic values only.
//   node waits.child.mjs <db path> <input json>
import { kindTable } from "@heniochos/contracts";
import { createEffectGate } from "@heniochos/effects";
import {
  approvalWait,
  createLedger,
  loadKindRegistry,
  suspendedDraft,
  testKeystore,
} from "@heniochos/ledger";
import { localHost, openSqliteStore } from "@heniochos/ledger/sqlite";

const [path, inputJson] = process.argv.slice(2);
const input = JSON.parse(inputJson);
const say = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);
const hang = () => new Promise(() => setInterval(() => undefined, 1 << 30));
const hex = (c) => c.repeat(64);
const utf8 = (s) => new TextEncoder().encode(s);
const fail = (code) => {
  say({ refused: code });
  process.exit(1);
};
const PRODUCERS = ["effects", "authority", "ledger", "model", "sandbox", "compose", "kernel"].map(
  (part) => ({ part }),
);
const FIXTURE_KINDS = [
  "authority.decision.recorded",
  "sandbox.fence.applied",
  "kernel.strategy.bound",
];
const registry = loadKindRegistry({
  table: kindTable.map((k) =>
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
  ),
});
const decide = {
  decide: async (e) => ({
    verdict: "ask",
    approval: `ap-${e.effect.ordinal}`,
    binding: `sha256:${hex("e")}`,
    class: "routine",
    deadline: input.deadline,
  }),
  revalidate: async () => ({ verdict: "deny" }),
  verify: () => true,
};
const decisionDrafts = (d, effect) => [
  {
    kind: "authority.decision.recorded",
    schema: { id: "heniochos/t37-fixture/decision-recorded@1", digest: `sha256:${hex("1")}` },
    payload: {
      verdict: d.verdict,
      by: "_t42.child",
      approval: { id: d.approval, binding: d.binding },
    },
  },
  {
    kind: "authority.approval.requested",
    schema: {
      id: "heniochos/authority/approval-requested@1",
      digest: "sha256:0e0975e2056214ccef2fc6b4a3052db1aef48c8516bdb08bb9f52ee309fcb297",
    },
    payload: {
      approval: d.approval,
      effect: effect.effect,
      approvalClass: "routine",
      deadline: d.deadline,
      preview: effect.preview,
      requirements: effect.preview,
      requirementDigest: `sha256:${hex("c")}`,
      argsDigest: effect.argsDigest,
      offeredScopes: ["once"],
    },
  },
];

const store = openSqliteStore({ scope: input.scope, path });
const ledger = createLedger({}, { store, registry, host: localHost(), keystore: testKeystore() });
const created = await ledger.createRun(
  { ...input.header, plan: input.plan, strategy: input.strategy },
  PRODUCERS,
);
if (!created.ok) {
  fail(created.error.code);
}
const writer = created.value;
const capture = async (text, mediaType = "text/plain") => {
  const c = await writer.content.capture({ bytes: utf8(text), mediaType });
  if (!c.ok) {
    fail(c.error.code);
  }
  return c.value.ref;
};
const args = await capture(JSON.stringify(input.args), "application/json");
const preview = await capture("preview: send the weekly report");
const note = await capture("resume when the reviewer answers");
const gate = createEffectGate(
  {},
  { writer, reader: ledger.reader, lease: writer.lease, decide, decisionDrafts },
);
const begun = await gate.begin(
  { ...input.proposal, args, preview },
  { ...input.context, run: writer.run },
);
if (!begun.ok) {
  fail(begun.error.code);
}
let request;
for await (const e of ledger.reader.events(writer.run, {
  kinds: ["authority.approval.requested"],
})) {
  request = e;
}
const approval = approvalWait(request, "w-approval", note);
if (!approval.ok) {
  fail(approval.error.code);
}
const timer = {
  id: "w-timer",
  source: { kind: "timer", at: input.timerAt },
  tier: "wait",
  ttl: { kind: "held" },
  content: note,
};
const draft = suspendedDraft({ waits: [approval.value, timer], counters: input.counters });
if (!draft.ok) {
  fail(draft.error.code);
}
await writer.append([draft.value]);
say({
  run: writer.run.run,
  effect: begun.value.effect.ordinal,
  args,
  body: draft.value.payload,
  request: { seq: request.seq, hash: request.hash },
});
await hang();
