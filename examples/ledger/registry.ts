// Adopting `@heniochos/ledger` with no other Heniochos part: a hand-rolled loop registers its own
// `_<owner>.<noun>.<verb>` kinds, mints its conversation's UUIDv7 id, and puts the ledger's
// append-time validation in front of its sink, so every commit group is checked before it is recorded.
import { type ValidatingSinkConfig, type ValidatingSinkDeps, createValidatingSink, runIds, uuidv7 } from "@heniochos/ledger";

type Sink = ValidatingSinkDeps["sink"];
type KindRegistration = NonNullable<ValidatingSinkConfig["extensions"]>[number];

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
export const APP_KINDS: readonly KindRegistration[] = ["_app.model.completed", "_app.tool.completed", "_app.run.ended"].map(appKind);

/**
 * How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop): the loop's
 * appends go through the validating sink, and when the run ends it checks that its groups did.
 */
export function adopt(loop: { readonly sink: Sink }): { readonly sink: Sink; readonly attach: { onEnd(): Promise<void> } } {
  const conversation = runIds(uuidv7()).conversation();
  const validated = createValidatingSink({ producer: { part: "_app" }, conversation, extensions: APP_KINDS }, { sink: loop.sink });
  let groups = 0;
  return {
    sink: { append: (group, options) => ((groups += 1), validated.append(group, options)) },
    attach: {
      async onEnd() {
        if (groups === 0) throw new Error("no commit group reached the ledger's validation");
      },
    },
  };
}
