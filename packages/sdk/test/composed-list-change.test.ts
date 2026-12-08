import "./no-network.js";
// T94k.2 deliverable 5 (D-T82-4's refresh clause; REQ-KRN-435; ADR-322) on the composed run over SQLite,
// with `tools-mcp`'s stub server through T94k.1's placement: before each request each stale connection is
// refreshed, a changed listing replaces its server's source, and the new surface is recorded with its
// `refresh_prefix` edit in one group before the next request, checked for an install tool; each new
// summary is appended once as the server's untrusted text, in the user role.
import type { EventEnvelope } from "@heniochos/contracts";
import { type RecordedRequest, checkPrefixStability, readRequest } from "@heniochos/context";
import { describe, expect, it } from "vitest";
import { composed, ofKind } from "./composed-support.js";
import { listChange } from "./mcp-support.js";
import { appended, textOf } from "./skill-support.js";

describe("an MCP list change on the composed run (AC5)", () => {
  it("records the changed surface with its refresh_prefix edit before the next request, its summary appended once, and leaves an install tool off it", async () => {
    const k = await composed("list-change");
    const { exit, events } = await listChange(k, 68);
    expect(exit.outcome).toMatchObject({ kind: "completed" });
    const surfaces = ofKind(events, "tools.surface.recorded");
    expect(surfaces.map((s) => (s.payload as { reason: string }).reason)).toEqual([
      "initial",
      "list_changed",
    ]);
    const changed = surfaces[1];
    const group = events.filter((e) => e.commit === changed?.commit).map((e) => e.kind);
    expect(group).toEqual(["tools.surface.recorded", "context.edit.recorded"]);
    const edit = events.find((e) => e.commit === changed?.commit && e.kind !== changed.kind);
    expect(edit?.payload).toMatchObject({ edit: { op: "refresh_prefix", tiers: ["stable"] } });
    const next = events.find(
      (e) => e.kind === "model.call.requested" && e.seq > (changed?.seq ?? 0),
    );
    expect(next).toBeDefined();
    // The server's changed description, appended once in the user role and never rewritten.
    const summaries = appended(events, "_mcp_summary");
    expect(summaries).toHaveLength(1);
    const summary = summaries[0]?.payload as { role: string; ref: never };
    expect(summary.role).toBe("user");
    expect(await textOf(k, summary.ref)).toBe(
      JSON.stringify({ server: "stub", tool: "echo", summary: "echoes, changed" }),
    );
    expect(JSON.stringify(surfaces)).not.toContain("install_plugin");
  });

  it("opens a new epoch at the list change's request, which the prefix check reads from its recorded edit (T94n.6 AC4)", async () => {
    const k = await composed("list-change-prefix");
    const { exit, events } = await listChange(k, 70);
    expect(exit.outcome).toMatchObject({ kind: "completed" });
    const store = k.c.store();
    const requests: RecordedRequest[] = [];
    for (const e of ofKind(events, "model.call.requested")) {
      const back = store.ok ? await readRequest(store.value.ledger.reader as never, e) : undefined;
      expect(back?.ok).toBe(true);
      requests.push((back as { value: RecordedRequest }).value);
    }
    const edit = events.find((e) => e.kind === "context.edit.recorded") as EventEnvelope;
    const at = requests.findIndex((q) => q.from.seq > edit.seq);
    expect([at > 0, requests[at]?.record.epoch]).toEqual([
      true,
      (requests[at - 1]?.record.epoch ?? 0) + 1,
    ]);
    expect(checkPrefixStability(requests, events)).toEqual([]);
    // Without the edit that opened it, the same requests' new epoch is unrecorded.
    const without = events.filter((e) => e !== edit);
    expect(checkPrefixStability(requests, without).map((f) => [f.request.seq, f.code])).toEqual([
      [requests[at]?.from.seq, "epoch_unrecorded"],
    ]);
  });
});
