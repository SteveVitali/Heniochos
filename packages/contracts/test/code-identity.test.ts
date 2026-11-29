// T93b AC1 (D-T78-3; ADR-295; REQ-DX-132): the code identity's strategy binding is
// `kernel.strategy.bound`'s `{ id, version, knobsHash }` (R4 §3.4; ADR-161 decision 5), so its id takes
// that body's component-kind grammar at that body's bound, in `heniochos/code-identity@1` and in each of
// the four schemas that embed it. Every schema is read from its committed file.
import { readFileSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import { check } from "../src/index.js";
import type { CodeIdentity } from "../src/run/index.js";
import { PACKAGE_DIR } from "./support/node.js";

const committed = (path: string) =>
  JSON.parse(readFileSync(`${PACKAGE_DIR}schemas/${path}`, "utf8")) as {
    properties: Record<string, { properties: Record<string, unknown> }>;
  };
const H = (c: string) => `sha256:${c.repeat(64)}`;
const identity = (id: string) => ({
  planDigest: H("7"),
  strategy: { id, version: "0.1.0", knobsHash: H("8") },
});
const facts = (id: string) => ({
  code: { check: "pinned", result: "equal", identity: identity(id) },
  resumesWithoutProgress: 1,
});
/** A record of each committed schema that carries the code identity, built around the strategy id `id`. */
const EMBEDDINGS: readonly (readonly [string, (id: string) => unknown])[] = [
  ["code-identity.1.json", identity],
  ["resume-facts.1.json", facts],
  ["lease-request.1.json", (id) => ({ resume: facts(id) })],
  [
    "ledger/run-resumed.1.json",
    (id) => ({
      fence: 2,
      previousFence: 1,
      reason: "released",
      holder: {
        host: "host-1",
        pid: 1,
        processStart: "2026-01-01T00:00:00.000Z",
        instance: "holder-1",
      },
      resume: facts(id),
    }),
  ],
  [
    "resume-refusal.1.json",
    (id) => ({ code: "resume_code_mismatch", recorded: identity(id), running: identity(id) }),
  ],
];
// T88's strategies and the kernel suite's, and the longest id the bound admits.
const ADMITTED = [
  "@heniochos/strategies#ToolLoop",
  "@heniochos/kernel-test#loop",
  `@heniochos/${"a".repeat(240)}#${"L".repeat(4)}`,
];
const REFUSED = [
  ["no `#` (T41's former fixture id)", "react"],
  ["whitespace", "@heniochos/strategies#Tool Loop"],
  ["longer than 256 characters", `@heniochos/${"a".repeat(240)}#${"L".repeat(5)}`],
] as const;

describe("the code identity's strategy id is a component id (T93b AC1; D-T78-3)", () => {
  it.each(EMBEDDINGS)(
    "%s admits a component-id strategy binding and refuses any other",
    (path, record) => {
      const schema = committed(path);
      expect(ADMITTED.at(-1)).toHaveLength(256);
      for (const id of ADMITTED) {
        expect(check(schema, record(id)), id).toMatchObject({ ok: true });
      }
      for (const [why, id] of REFUSED) {
        expect(check(schema, record(id)), why).toMatchObject({ ok: false });
      }
    },
  );

  it("takes `kernel.strategy.bound@1`'s id node, each read from its committed file", () => {
    const bound = committed("kernel/strategy-bound.1.json").properties.id;
    expect(committed("code-identity.1.json").properties.strategy?.properties.id).toEqual(bound);
  });

  it("prints the strategy id as `${string}#${string}` in the generated types", () => {
    const types = readFileSync(`${PACKAGE_DIR}src/generated/types.ts`, "utf8");
    const start = types.indexOf("export type CodeIdentity = {");
    const block = types.slice(start, types.indexOf("\n};\n", start));
    expect(start).toBeGreaterThan(-1);
    expect(block).toContain("readonly strategy?: {\n    readonly id: `${string}#${string}`;\n");
    expectTypeOf<
      NonNullable<CodeIdentity["strategy"]>["id"]
    >().toEqualTypeOf<`${string}#${string}`>();
  });
});
