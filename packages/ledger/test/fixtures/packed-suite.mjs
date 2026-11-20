// The packed suite's runner (T72 AC1; REQ-POS-308): plain Node, no test runner. It runs the installed
// `@heniochos/ledger`'s store conformance suite over the hand-rolled adapter beside it, sound and with
// intent keys forgotten, and prints each case's outcome and the names of its failing checks.
import { STORE_CASES, ledgerConformance } from "@heniochos/ledger";
import { handRolledStore } from "./hand-rolled-store.mjs";

const scope = { deployment: "dep-x", tenant: "ten-x", store: "store-x", storeEpoch: 0 };
const run = async (broken) =>
  (await ledgerConformance((deps) => handRolledStore(scope, deps, broken))).map((r) => ({
    id: r.id,
    holds: r.holds,
    failed: r.checks.filter((c) => !c.holds).map((c) => c.name),
  }));
const out = {
  cases: STORE_CASES.length,
  sound: await run({}),
  broken: await run({ intents: true }),
};
process.stdout.write(`${JSON.stringify(out)}\n`);
