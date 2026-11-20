import "./no-network.js";
// T76 AC7: the context docs page names the part's surface, shows the kit's adopter as it is, and its
// snippet runs here against the kit's fixtures: one applied compaction whose next request opens its
// history with the receipt and the code-rendered state block.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { compactTranscript } from "./adopter.js";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");

describe("the context docs page", () => {
  it("names the surface and shows the adopter as it is", () => {
    const page = read("README.md");
    for (const name of [
      "assemble",
      "createCompactionChain",
      "summarizeOldest",
      "foldTaskState",
      "createStatePort",
      "renderStateBlock",
      "STATE_BLOCK_KNOBS",
      "checkStateInvariant",
      "checkCompactionBindings",
      "checkStatePreservation",
      "excludeStateBlock",
      "stateCarrier: 'off'",
    ]) {
      expect(page, name).toContain(`\`${name}`);
    }
    const section = page.slice(page.indexOf("## Adopting `context` by hand"));
    expect(/```ts\n([\s\S]*?)```/u.exec(section)?.[1]).toBe(read("test/adopter.ts"));
    expect(page).not.toMatch(/prior project|predecessor|earlier codebase/iu);
  });

  it("runs the snippet against the kit's fixtures", async () => {
    const { record, history } = await compactTranscript();
    expect([record.outcome, record.stateCarrier]).toEqual(["applied", "immediate"]);
    expect(history[0]).toMatch(
      /^\[compaction\] Earlier history \(\d+ items, about \d+ tokens\) is at hist:1;/u,
    );
    expect(history[1]).toMatch(
      /^<task-state v="1" source="ledger" digest="sha256:[0-9a-f]{64}">\n/u,
    );
    expect(history[1]).toContain("task: ");
  });
});
