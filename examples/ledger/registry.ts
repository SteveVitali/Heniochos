// Adopting `@heniochos/ledger` with no other Heniochos part: a hand-rolled loop registers its own
// `_<owner>.<noun>.<verb>` kinds, opens the ledger over the in-memory store, creates its run (the
// header group), and appends each of its commit groups through the run's fenced writer. The writer
// validates every draft against the registry, positions the group after the run's head and commits it
// atomically, so a group is durable before the loop's next external action. When the loop ends it
// also runs `./waits.ts`, the kernel-free adoption of the C0 persisted wait (T42).
import {
  type LedgerConfig,
  type LedgerWriter,
  type MemoryStoreConfig,
  createLedger,
  createMemoryStore,
  runIds,
  uuidv7,
} from "@heniochos/ledger";
import { timerWait } from "./waits.js";

type KindRegistration = NonNullable<LedgerConfig["extensions"]>[number];
/** The loop's append seam, as the run writer offers it. */
type Sink = Pick<LedgerWriter, "append">;

/** One of the loop's own kinds, with every registry field stated: owner, versions, durability, retention, slots, cap, tier and intent. */
const appKind = (kind: string): KindRegistration => ({
  kind,
  prefix: "_app",
  owner: "_app",
  category: "durable-event",
  durability: "durable",
  streams: ["run"],
  status: "adopter-registered",
  versions: [1],
  retention: "eval",
  contentSlots: [],
  maxBodyBytes: 16384,
  tier: "C0",
  intent: false,
  sources: ["examples/ledger/registry.ts:10"],
});

/** The kinds the loop records: its model steps, tool calls and the run's end. */
export const APP_KINDS: readonly KindRegistration[] = [
  "_app.model.completed",
  "_app.tool.completed",
  "_app.run.ended",
].map(appKind);

/**
 * How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop): each of the
 * loop's groups commits through the run writer first, and when the run ends it checks that they did.
 */
export async function adopt(loop: {
  readonly sink: Sink;
}): Promise<{ readonly sink: Sink; readonly attach: { onEnd(): Promise<void> } }> {
  const ids = runIds(uuidv7());
  const scope = {
    deployment: "local",
    tenant: "local",
    store: "local",
    storeEpoch: 0,
  } as MemoryStoreConfig["scope"];
  const ledger = createLedger({ extensions: APP_KINDS }, { store: createMemoryStore({ scope }) });
  // The header a hand-rolled loop states: its conversation, an unknown principal, and a plain start.
  const header = {
    conversation: ids.conversation(),
    principal: "unknown",
    participantClass: "native",
    start: "started",
  } as Parameters<typeof ledger.createRun>[0];
  const run = await ledger.createRun(header, [{ part: "_app" }]);
  if (!run.ok) {
    throw new Error(`the run's header was refused: ${run.error.code}`);
  }
  const writer = run.value;
  let groups = 0;
  const sink: Sink = {
    async append(group, options) {
      await writer.append(group, options);
      groups += 1;
      return loop.sink.append(group, options);
    },
  };
  return {
    sink,
    attach: {
      async onEnd() {
        if (groups === 0 || writer.head.seq <= 2) {
          throw new Error("no commit group reached the run's writer");
        }
        // The same adopter's persisted wait (T42, `./waits.ts`): it outlives its writer and resumes once.
        const w = await timerWait();
        if (w.before !== "pending" || w.after !== "due" || w.resumed !== 1) {
          throw new Error("the persisted wait did not resume once");
        }
      },
    },
  };
}
