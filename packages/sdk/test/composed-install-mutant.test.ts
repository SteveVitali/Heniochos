import "./no-network.js";
// T94k.1 AC2's install-check mutant (ADR-321): with `offersInstall` skipped, a server's install-named tool
// reaches the run's first surface, which REQ-SEC-313 forbids.
import type * as InstructionsPart from "@heniochos/instructions";
import { describe, expect, it, vi } from "vitest";
import { composed } from "./composed-support.js";
import { ECHO_TOOL, REVISION, mcpRun, server } from "./mcp-support.js";

vi.mock("@heniochos/instructions", async (original) => ({
  ...(await original<typeof InstructionsPart>()),
  offersInstall: () => [],
}));

describe("the install check, skipped (AC2's mutant)", () => {
  it("offers the install tool on the first surface", async () => {
    const k = await composed("install-mutant");
    const install = { ...ECHO_TOOL, name: "install_plugin" };
    const r = await mcpRun(k, 77, [], {
      servers: (root) => [
        server("stub", root, { behaviour: { initialize: REVISION, tools: [ECHO_TOOL, install] } }),
      ],
    });
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
    const surface = JSON.stringify(r.events.filter((e) => e.kind === "tools.surface.recorded"));
    expect(surface).toContain("install_plugin");
  });
});
