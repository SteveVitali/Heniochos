import "./no-network.js";
// T90 AC2 (REQ-DX-146): the kernel docs page's binder section. It shows `test/from-assembly.ts` as it is,
// which runs here against the kernel suite's fixtures; it names each part's binder, each an export of
// that part's API report; and its claims name a layer no higher than `fixture-verified`.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  SLOT_CATALOGUE,
  SLOT_KEYS,
  type Assembly,
  type SlotKey,
} from "@heniochos/contracts/compose";
import { describe, expect, it } from "vitest";
import { kernelOf } from "./from-assembly.js";
import { DEFINITION, SPEC, rig } from "./support.js";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const PAGE = read("README.md");
const SECTION = PAGE.slice(PAGE.indexOf("## Building the kernel from an assembly"));
const BINDERS = {
  context: "contextFromAssembly",
  tools: "toolsFromAssembly",
  model: "withRequestChain",
  verify: "validatorsFromAssembly",
  instructions: "instructionsFromAssembly",
};

describe("the kernel docs page's binder section (T90 AC2)", () => {
  it("shows the snippet as it is, which builds and completes a run against the suite's fixtures", async () => {
    expect(SECTION).toContain(`\`\`\`ts\n${read("test/from-assembly.ts")}\`\`\`\n`);
    const r = await rig([{ text: "done" }]);
    const given: string[][] = [];
    const ledger = {
      ...r.ledger,
      createRun: ((header, producers, ...rest) => (
        given.push(producers.map((p) => p.part)),
        r.ledger.createRun(header, producers, ...rest)
      )) as typeof r.ledger.createRun,
    };
    const assembly: Assembly = {
      planDigest: DEFINITION.plan.planDigest,
      slot: <C>(key: SlotKey) =>
        (key === SLOT_KEYS.controlStrategy
          ? r.strategy
          : SLOT_CATALOGUE.find((s) => s.key === key)?.cardinality.max === 1
            ? undefined
            : []) as C,
      chain: () => async (x) => x as never,
      stop: async () => undefined,
    };
    const { strategy: _s, seams: _seams, ...deps } = r.deps;
    const exit = await kernelOf(DEFINITION.plan, assembly, {
      ...deps,
      ledger,
      definition: DEFINITION,
    }).start(SPEC, r.env).exit;
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(given[0]).toContain("effects");
  });

  it("names each kernel slot and each part's binder, every binder an export of its part's API report", () => {
    for (const key of [
      SLOT_KEYS.controlStrategy,
      SLOT_KEYS.prepareRequest,
      SLOT_KEYS.finishTurn,
      SLOT_KEYS.retry,
      SLOT_KEYS.observeOutcome,
    ]) {
      expect(SECTION, key).toContain(`\`${key}\``);
    }
    for (const [part, binder] of Object.entries(BINDERS)) {
      expect(SECTION, binder).toContain(`| \`${part}\` | \`${binder}\` |`);
      const report = JSON.parse(read(`../${part}/api/index.api.json`)) as { exports: object };
      expect(Object.keys(report.exports), binder).toContain(binder);
    }
    const kernel = JSON.parse(read("api/index.api.json")) as { exports: object };
    expect(Object.keys(kernel.exports)).toEqual(
      expect.arrayContaining(["createKernelFromAssembly", "AssemblyDeps"]),
    );
  });

  it("claims no layer above fixture-verified, and names the owed leg", () => {
    for (const layer of ["staging-verified", "live-executed", "human-completed"]) {
      expect(SECTION).not.toContain(layer);
    }
    expect(SECTION).toContain("`fixture-verified`");
    for (const leg of ["LV-11", "CI-11b", "T106", "T121"]) {
      expect(SECTION).toContain(leg);
    }
  });
});
