// T28 AC4's child process: one attempt of effect 1 on a SQLite store. It creates the run (`new`) or
// takes it over from a dead holder, admits the next attempt from the durable count, commits that
// attempt's dispatch marker and reports it, then stays in the attempt's "external action" until the
// parent kills it with SIGKILL, so the attempt never records an outcome. Synthetic values only.
//   node attempt.child.mjs <path> <scope-json> <new | run id>
import { kindTable } from "@heniochos/contracts";
import { admitAttempt, effectKey } from "@heniochos/effects";
import { createLedger, loadKindRegistry } from "@heniochos/ledger";
import { localHost, openSqliteStore } from "@heniochos/ledger/sqlite";

const [path, scopeJson, runId] = process.argv.slice(2);
const scope = JSON.parse(scopeJson);
const say = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);
const DISPATCHED = "effects.effect.dispatched";
// T37 states this kind's fields; until then the fixture states them (see ledger.fixture.ts).
const table = kindTable.map((k) => (k.kind === DISPATCHED && k.maxBodyBytes === "unknown" ? { ...k, versions: [1], retention: "audit", contentSlots: [], maxBodyBytes: 4096, tier: "C0", intent: false } : k));
const PRODUCERS = [{ part: "_t28" }, { part: "effects" }];
const HEADER = { conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b", principal: "unknown", participantClass: "native", start: "started" };

const store = openSqliteStore({ scope, path });
const ledger = createLedger({}, { store, registry: loadKindRegistry({ table }), host: localHost() });
const opened = runId === "new" ? await ledger.createRun(HEADER, PRODUCERS) : await ledger.acquire({ scope, run: runId }, PRODUCERS);
if (!opened.ok) {
  say({ refused: opened.error.code });
  process.exit(1);
}
const writer = runId === "new" ? opened.value : opened.value.writer;
const verdict = await admitAttempt(ledger.reader, writer.run, 1, { maxAttempts: 3 });
if (verdict.kind === "capped") {
  say({ capped: verdict.attempts, fence: writer.fence.fence });
  store.close();
  process.exit(0);
}
const marker = { kind: DISPATCHED, schema: { id: "heniochos/effects/dispatched@1", digest: `sha256:${"d".repeat(64)}` }, scope: { effect: 1 }, payload: { attempt: verdict.attempt, fence: writer.fence.fence } };
const appended = await writer.tryAppend([marker]);
if (!appended.ok) {
  say({ refused: appended.error.code });
  process.exit(1);
}
const key = effectKey({ runId: writer.run.run, effect: 1 });
say({ run: writer.run.run, attempt: verdict.attempt, fence: writer.fence.fence, key: key.ok ? key.value : null });
// The attempt's external action, which never returns: the parent kills this process here.
setInterval(() => {}, 1 << 30);
