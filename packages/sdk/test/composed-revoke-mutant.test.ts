import "./no-network.js";
// T94k.1 AC4's mutant (ADR-321): with the run's writer blind to the terminal, an MCP placement is revoked
// only in `closingWith`, after the terminal committed, so the store refuses the revoke's group and no
// `secrets.placement.revoked` is ever recorded: the revoke point must be the writer's, before the terminal.
import type * as LedgerPart from "@heniochos/ledger";
import { describe, expect, it, vi } from "vitest";
import { composed } from "./composed-support.js";
import { mcpCall, mcpRun, server } from "./mcp-support.js";

vi.mock("@heniochos/ledger", async (original) => ({
  ...(await original<typeof LedgerPart>()),
  TERMINAL_KINDS: [],
}));

describe("the MCP placement's revoke in closingWith (AC4's mutant)", () => {
  it("goes unrecorded: minted at the start, never revoked on the record", async () => {
    const k = await composed("mcp-revoke-mutant");
    const r = await mcpRun(k, 66, [], {
      servers: (root) => [server("stub", root, { required: true })],
      host: { grants: [mcpCall("stub", "echo")] },
    });
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
    const of = (kind: string) =>
      r.events.filter(
        (e) => e.kind === kind && (e.payload as { placement?: string }).placement === "mcp-stub",
      );
    expect([of("secrets.placement.minted").length, of("secrets.placement.revoked").length]).toEqual(
      [1, 0],
    );
  });
});
