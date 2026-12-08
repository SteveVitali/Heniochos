// T94n.8's strong-verification fixtures (ADR-359): a workspace with a protected test and its expectation
// under `tests/`, declared as the test command's `oracleFiles` with their digests, the oracle's derived
// placement id, and the records a command's dispatch appends. Fake credentials only.
import { createHash } from "node:crypto";
import type { EventEnvelope } from "@heniochos/contracts";
import type { TestCommandConfig } from "@heniochos/verify";
import { CHECK, PLACEMENT } from "./composed-support.js";
import { configOf } from "./support.js";

export const ORACLE = `${PLACEMENT}.oracle`;
export const ENTRIES = ["tests/unit/check.test", "tests/expected.txt"];
export const FILES: Readonly<Record<string, string>> = {
  "tests/unit/check.test": "assert main() == expected\n",
  "tests/expected.txt": "42\n",
  "src/main.txt": "41\n",
};
/** A receipt of one test executed, failed or not. */
export const receipt = (passed: boolean) => JSON.stringify({ executed: 1, failed: passed ? 0 : 1 });
/** The test command over `root`, its config declaring the protected entries, and `over`. */
export const strongConfig = (root: string, over: Partial<TestCommandConfig> = {}) =>
  configOf({
    argv: [CHECK],
    cwd: root,
    oracleFiles: {
      root,
      entries: ENTRIES.map((path) => ({
        path,
        digest: `sha256:${createHash("sha256")
          .update(FILES[path] as string)
          .digest("hex")}`,
      })),
    } as NonNullable<TestCommandConfig["oracleFiles"]>,
    ...over,
  });

const effectOf = (e: EventEnvelope) => (e.scope as { effect?: number } | undefined)?.effect;
/** The effect ordinal of the first intent of `tool` in `events`. */
export const intended = (events: readonly EventEnvelope[], tool: string) =>
  events
    .filter((e) => e.kind === "effects.effect.intended")
    .map((e) => [(e.payload as { tool: { id: string } }).tool.id, effectOf(e)] as const)
    .find(([id]) => id === tool)?.[1];
/** A dispatch's placement mint: its policy load, mint and revoke. */
export const MINTS = [
  "egress.policy.loaded",
  "secrets.placement.minted",
  "secrets.placement.revoked",
];
/** Effect `n`'s mint records: a policy load between its marker and its settle, and a mint or revoke in its scope. */
export function mintsOf(events: readonly EventEnvelope[], n: number | undefined) {
  const at = (kind: string) => events.find((e) => e.kind === kind && effectOf(e) === n)?.seq ?? -1;
  const [from, to] = [at("effects.effect.dispatched"), at("effects.effect.settled")];
  if (n === undefined) {
    return [];
  }
  return events
    .filter((e) =>
      e.kind === MINTS[0]
        ? e.seq > from && e.seq < to
        : MINTS.includes(e.kind) && effectOf(e) === n,
    )
    .map((e) => e.kind);
}
