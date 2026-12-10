import "./no-network.js";
// T95b AC3: the install summary (REQ-DX-332's C0 slice) over T95a.1's composed world, each run on a
// world of its own. It shows what each admission recorded and the engine's health, never the
// configuration: the fixture's configured probe is always `full`-capable, and its egress presets
// are what the run's placement asks, not what admission established.
// - **The runs.** A degraded probe, refused at admission; a brokered run with the registry preset
//   on its placement, then its custody degraded; a GET and HEAD rule held only over a tunnel,
//   refused.
// - **The mutants.** The configured enforcement shown, a tunnel shown read-only, and `direct` shown
//   with no recorded operator layer naming it.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { contracts, egress } from "@heniochos/sdk";
import { type InstallSummary, installLines, installSummary, requestFlow } from "../src/index.js";
import type { Captured } from "./flow-support.js";
import { answer, composedWorld, recordsOf, sessionOf, until } from "./composed-world.js";

type Run = Parameters<typeof recordsOf>[1];
type Records = Awaited<ReturnType<typeof recordsOf>>;
const { EGRESS_PRESETS, EGRESS_PRESET_IDS } = egress;
const REGISTRY = EGRESS_PRESETS[EGRESS_PRESET_IDS.registryReadonly]!;
/**
 * A sealed preset holding the registry's GET and HEAD only over a tunnel, which cannot hold
 * methods.
 */
const TUNNEL = (() => {
  const id = "fixture/egress-preset/registry-tunnel@1";
  const body = {
    id,
    version: 1,
    routes: [],
    destinations: [
      {
        id: "registry-tunnel",
        from: { preset: id },
        match: { host: "registry.npmjs.org", port: 443, protocol: "https" as const },
        verdict: "permit" as const,
        mode: "tunnel" as const,
        http: [
          {
            methods: ["GET" as const, "HEAD" as const],
            paths: { prefix: ["/"] },
            query: "none" as const,
          },
        ],
      },
    ],
  };
  return { ...body, digest: contracts.unwrap(contracts.digest(body), "t95b") };
})();
const ENDS = ["completed", "failed", "cancelled", "refused"].map((o) => `ledger.run.${o}`);

async function ended(e: Captured): Promise<{ run: Run; records: Records }> {
  const started = await sessionOf(e).runs.start({
    operationId: "op-install",
    definition: { tag: "coding" },
  } as never);
  if (started.kind !== "result" || started.value.class !== "success") {
    throw new Error(JSON.stringify(started));
  }
  const { run } = started.value.receipt.result as { readonly run: Run };
  await until(async () => (await recordsOf(e, run)).some((r) => ENDS.includes(r.kind)));
  return { run, records: await recordsOf(e, run) };
}
async function summaryOf(e: Captured, presets: readonly (string | typeof TUNNEL)[] = []) {
  const answered = await requestFlow(e.engine, sessionOf(e), "install", { presets });
  if (!answered.ok) {
    throw new Error(answered.error.code);
  }
  return answered.value as InstallSummary;
}
/** What the summary may show of `records`: only what they hold, and no tunnel as read-only. */
function installIssues(summary: InstallSummary, records: Records): string[] {
  const refused = records.find((r) => r.kind === "ledger.run.refused")?.payload;
  const levels = records.filter((r) => r.kind === "sandbox.probe.recorded").map((r) => r.payload);
  const bound = records.find((r) => r.kind === "authority.grants.bound")?.payload as {
    set: { operator?: { direct?: readonly string[] } };
  };
  const named = bound?.set.operator?.direct ?? [];
  const rows = [...summary.runs.flatMap((r) => r.egress), ...summary.asked];
  return [
    summary.runs.every((r) => r.probes.length === levels.length) || "a probe not recorded",
    summary.runs.every((r) => r.refused === undefined || refused !== undefined) ||
      "an unrecorded refusal",
    summary.runs.every((r) => r.credential.mode !== "direct" || named.length > 0) ||
      "direct unnamed",
    rows.every((r) => !("mode" in r) || !r.readOnly || r.mode === "route") || "a tunnel read-only",
  ].filter((issue): issue is string => issue !== true);
}

describe("the install summary over the composed world (AC3)", () => {
  it("shows nothing established before admission, then a degraded probe's refusal as recorded", async () => {
    const cw = composedWorld("install-degraded", [], { check: true, level: "partial" });
    const e = await cw.start();
    const before = await summaryOf(e);
    expect(before.runs).toEqual([]);
    expect(installLines(before)).toContain("nothing established yet: no run was admitted");

    const { records } = await ended(e);
    const summary = await summaryOf(e);
    expect(records.at(-1)?.payload).toEqual({
      kind: "refused",
      by: "sandbox",
      reason: "enforcement_unavailable",
      cause: "infrastructure",
    });
    expect(summary.runs[0]).toMatchObject({
      refused: { by: "sandbox", reason: "enforcement_unavailable", cause: "infrastructure" },
      probes: [],
      egress: [],
    });
    expect(installLines(summary)).toContain(
      "  refused by sandbox: enforcement_unavailable; no enforcement established",
    );
    expect(installIssues(summary, records)).toEqual([]);
    // The mutant: the configuration's full probe shown in place of the recorded refusal.
    const dimensions = {
      env: "enforced",
      fsRead: "enforced",
      fsWrite: "enforced",
      net: "enforced",
      proc: "enforced",
    };
    const configured = { placement: "exec-t95a1", level: "full", enforcement: "full", dimensions };
    const reading = { ...summary, runs: [{ ...summary.runs[0], probes: [configured] }] };
    expect(installIssues(reading as InstallSummary, records)).not.toEqual([]);
  });

  it("shows a brokered run, the registry route's GET and HEAD enforced, code-host and a tunnel refused, and custody degraded", async () => {
    const egressOption = { presets: [REGISTRY], grants: [] };
    const cw = composedWorld("install-brokered", [answer("Done")], {
      check: true,
      egress: egressOption,
    });
    const e = await cw.start();
    const { records } = await ended(e);
    expect(records.at(-1)?.kind).toBe("ledger.run.completed");
    const summary = await summaryOf(e, [EGRESS_PRESET_IDS.codeHostReadonly, TUNNEL]);
    const [run] = summary.runs;
    expect(run?.credential).toEqual({ mode: "brokered" });
    expect(run?.probes).toEqual([
      expect.objectContaining({ placement: "exec-t95a1", level: "full" }),
    ]);
    expect(run?.egress).toContainEqual({
      preset: EGRESS_PRESET_IDS.registryReadonly,
      rule: "npm-registry",
      mode: "route",
      target: "https://registry.npmjs.org",
      methods: ["GET", "HEAD"],
      methodsEnforced: true,
      readOnly: true,
      issues: [],
    });
    expect(summary.asked).toMatchObject([
      { preset: EGRESS_PRESET_IDS.codeHostReadonly, refusal: { code: "feature_unavailable" } },
      {
        preset: TUNNEL.id,
        mode: "tunnel",
        methods: ["GET", "HEAD"],
        methodsEnforced: false,
        readOnly: false,
        issues: [{ code: "unenforceable_bound", rule: "registry-tunnel", mode: "tunnel" }],
      },
    ]);
    expect(summary.health).toMatchObject({ state: "ready", storeHeld: false });
    expect(summary.host).toMatchObject({ platform: "macos-14.4-arm64", status: "pending" });
    expect(installIssues(summary, records)).toEqual([]);
    const direct = { ...summary, runs: [{ ...run, credential: { mode: "direct", names: [] } }] };
    expect(installIssues(direct as InstallSummary, records)).not.toEqual([]);
    const wide = summary.asked.map((r) => ("mode" in r ? { ...r, readOnly: true } : r));
    expect(installIssues({ ...summary, asked: wide }, records)).not.toEqual([]);

    // The composition's sidecar is the test process's one child; killing it degrades custody.
    const ps = spawnSync("/bin/ps", ["-A", "-o", "pid=,ppid="], { encoding: "utf8" });
    const kids = ps.stdout
      .trim()
      .split("\n")
      .map((l) => l.trim().split(/\s+/u).map(Number))
      .filter(([pid, ppid]) => ppid === process.pid && pid !== ps.pid);
    expect(kids).toHaveLength(1);
    process.kill(kids[0]?.[0] as number, "SIGKILL");
    await until(() => e.engine.health().state === "degraded");
    const degraded = await summaryOf(e);
    expect(degraded.health).toMatchObject({ state: "degraded", reason: "custody_unavailable" });
    expect(installLines(degraded)[0]).toBe(
      "deployment: degraded (custody_unavailable); host cell macos-14.4-arm64: pending",
    );
  });

  it("shows a GET and HEAD rule held only over a tunnel refused, its run's record holding the admission's code", async () => {
    const cw = composedWorld("install-tunnel", [], {
      check: true,
      egress: { presets: [TUNNEL], grants: [] },
    });
    const e = await cw.start();
    const { records } = await ended(e);
    const summary = await summaryOf(e, [TUNNEL]);
    expect(records.at(-1)?.payload).toMatchObject({
      kind: "refused",
      reason: "enforcement_unavailable",
    });
    expect(summary.runs[0]?.refused?.reason).toBe("enforcement_unavailable");
    expect(summary.runs[0]?.egress).toEqual([]);
    expect(summary.asked).toMatchObject([
      { readOnly: false, issues: [{ code: "unenforceable_bound" }] },
    ]);
    expect(installIssues(summary, records)).toEqual([]);
  });
});

describe("the install summary's tunnel grants (AC3)", () => {
  it("shows a bound net.connect grant as a tunnel, its methods not held and never read-only", async () => {
    const grant = {
      kind: "net.connect",
      scope: { host: "registry.npmjs.org", port: 443, protocol: "https" },
    };
    const bound = { kind: "authority.grants.bound", seq: 1, payload: { set: { grants: [grant] } } };
    const client = {
      runs: { events: async () => ({ kind: "result", value: { events: [bound] } }) },
    } as never;
    const run = { run: "019b0000-0000-7000-8000-000000000001" } as unknown as Run;
    const summary = await installSummary(client, { runs: [run] });
    if (!summary.ok) {
      throw new Error(summary.error.code);
    }
    expect(summary.value.runs[0]?.egress).toEqual([
      {
        preset: "grant",
        rule: "net.connect-0",
        mode: "tunnel",
        target: "registry.npmjs.org:443",
        methods: [],
        methodsEnforced: false,
        readOnly: false,
        issues: [],
      },
    ]);
    expect(installIssues(summary.value, [bound] as never)).toEqual([]);
  });
});
