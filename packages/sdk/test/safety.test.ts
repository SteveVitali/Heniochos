// T93 AC3 and AC4 (REQ-DX-307, REQ-POS-508; SD-165; ADR-293). AC3: the definition's `default@1` admits
// zero spawns at depth zero, no component needs the spawn seam, the strategy declares no children, and
// budget's real execution guard over the compiled envelope refuses a spawn request with its typed
// reason, which a one-spawn mutant of the envelope admits. AC4: a static check over the definition data
// finds the sandbox on (an enforcing backend, no network), every command placement sandboxed, a
// non-empty command policy (the standing read-only rules beside authority's floor) and no automated
// reviewer (attended mediation, human approvers only, no reviewer anywhere). Each clause of the check is
// shown to fire on its own mutant, and the package's API policy declares the same safety defaults.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { AccountRef, RunRef, StoreScope, StreamRef } from "@heniochos/contracts";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import type { ExecutionEnvelopePolicy, OperationRef } from "@heniochos/contracts/run";
import {
  FLOOR_RULES,
  GIT_PUSH,
  GIT_REWRITE,
  expandPresets,
  mediationContext,
  selectMode,
} from "@heniochos/authority";
import {
  createBudgetMeter,
  createExecutionGuard,
  createMemoryJournal,
  requestCommitter,
  resolveExecutionEnvelope,
} from "@heniochos/budget";
import { toPlan } from "@heniochos/compose";
import { MACOS_BACKEND_ID } from "@heniochos/sandbox/macos";
import { selectStrategy } from "@heniochos/strategies";
import { createFakeLedger, sequentialIds } from "@heniochos/testkit";
import { TEST_COMMAND_PLACEMENT } from "@heniochos/verify";
import { type CodingDefinition, referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";

const definition = (): CodingDefinition =>
  referenceCodingDefinition({ model: { endpoint: "fixture-endpoint", model: "fixture-model" } });
const envelopeOf = (d: CodingDefinition): ExecutionEnvelopePolicy => {
  const r = toPlan(d.plan, { resolveEnvelope: resolveExecutionEnvelope, production: true });
  expect(r.ok).toBe(true);
  return r.ok ? r.value.plan.bindings.envelope : (undefined as never);
};

// The guard's fixture identities are fictitious; the request key is a patterned, test-only key that seals nothing.
const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t93",
  storeEpoch: 0,
} as StoreScope;
const RUN = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a93" } as RunRef;
const ACCOUNT = { scope: SCOPE, id: "acct-t93" } as AccountRef;
const STREAM = {
  kind: "control",
  ref: { scope: SCOPE, partition: "principal-1", domain: "accounting", stream: "acct-t93" },
} as StreamRef;
/** budget's real execution guard for one run over `policy`, its meter funded and opened. */
async function guardOver(policy: ExecutionEnvelopePolicy) {
  const ledger = createFakeLedger({ scope: SCOPE });
  const meter = createBudgetMeter(
    { account: ACCOUNT, owner: RUN, allocation: { model_calls: "10", "money:USD": "1000000000" } },
    {
      journal: createMemoryJournal({ stream: STREAM }),
      commit: requestCommitter(new Uint8Array(32).fill(0x5a), 0),
      reader: ledger,
    },
  );
  await meter.open({ scope: SCOPE, principal: "principal-1", id: "op-open" } as OperationRef);
  return createExecutionGuard(
    { policy, run: RUN, account: ACCOUNT, principal: "principal-1", startedAt: 0 },
    {
      meter,
      sink: ledger.sink(RUN),
      reader: ledger,
      clock: { now: () => 0 },
      ids: sequentialIds("g"),
    },
  );
}

/** The static check over a definition's data: each finding names the clause it breaks. */
function findings(d: CodingDefinition): string[] {
  const out: string[] = [];
  const { sandbox } = d.settings;
  if (sandbox.backend !== MACOS_BACKEND_ID || d.plan.bindings.sandbox.backend !== sandbox.backend) {
    out.push("sandbox-off");
  }
  if (sandbox.network !== "none") {
    out.push("network-open");
  }
  for (const c of d.plan.components) {
    if (
      c.declaration.fills.includes(SLOT_KEYS.verifyValidator) &&
      c.declaration.placement !== TEST_COMMAND_PLACEMENT
    ) {
      out.push("unsandboxed-command");
    }
  }
  const mode = selectMode(d.mode);
  if (!mode.ok) {
    return [...out, "mode-refused"];
  }
  const expanded = expandPresets(mode.value.presets, ["/work"]);
  const exec = expanded.ok ? expanded.value.grants.filter((g) => g.capability.kind === "exec") : [];
  const scopeOf = (g: (typeof exec)[number]) =>
    g.capability.scope as {
      readonly cwd: { readonly include: readonly string[] };
      readonly network: string;
    };
  // Every shell a grant permits runs in the workspace, inside the box, with no network.
  if (
    exec.some(
      (g) =>
        scopeOf(g).network !== "none" ||
        !scopeOf(g).cwd.include.every((p) => p.startsWith("/work/")),
    )
  ) {
    out.push("unsandboxed-shell");
  }
  if (!exec.some((g) => g.preset.axis === "rules")) {
    out.push("command-policy-empty");
  }
  const mediation = mediationContext(d.mode.mediation as "attended" | "unattended");
  if (
    !mediation.ok ||
    mediation.value.approverEligibility !== "human" ||
    JSON.stringify(d).includes("reviewer")
  ) {
    out.push("automated-reviewer");
  }
  return out;
}

describe("zero spawns (T93 AC3)", () => {
  it("admits zero spawns at depth zero, and no component or strategy asks for a child", () => {
    const d = definition();
    const { budget } = envelopeOf(d);
    expect([budget.spawns, budget.recursion_depth]).toEqual([0, 0]);
    expect(d.plan.components.every((c) => !c.declaration.needs.includes("spawn"))).toBe(true);
    const selected = selectStrategy(d.strategy);
    expect(selected.ok && selected.value.strategy.requires.children).not.toBe(true);
  });

  it("refuses a spawn request under the definition's envelope with a typed reason; a one-spawn envelope admits it", async () => {
    const policy = envelopeOf(definition());
    const refused = await (await guardOver(policy)).onSpawn({});
    expect(refused).toMatchObject({ code: "spawn_refused", path: ["spawns"] });
    const one = { ...policy, budget: { ...policy.budget, spawns: 1, recursion_depth: 1 } };
    expect(await (await guardOver(one)).onSpawn({})).toEqual({ carve: {} });
  });
});

describe("the sandbox on, a command policy and no automated reviewer (T93 AC4)", () => {
  it("finds no unsandboxed shell placement, a non-empty command policy and no automated reviewer in the definition", () => {
    const d = definition();
    expect(findings(d)).toEqual([]);
    expect(d.plan.bindings.sandbox.backend).toBe(MACOS_BACKEND_ID);
    expect(d.settings.authority.policy).toBe(d.mode.preset);
    // authority's floor, bound under every preset, denies pushes and history rewrites; no preset lifts it.
    expect(FLOOR_RULES).toEqual(
      expect.arrayContaining(["floor/git-push", "floor/history-rewrite"]),
    );
    expect(GIT_PUSH.length > 0 && GIT_REWRITE.commands.length > 0).toBe(true);
  });

  it("declares the same safety defaults in its API policy, so the semver gate sizes a loosening as breaking", () => {
    const policy = JSON.parse(
      readFileSync(fileURLToPath(new URL("../api/policy.json", import.meta.url)), "utf8"),
    ) as { safetyDefaults: Record<string, { value: string; ladder: string[] }> };
    const d = definition();
    const at = (k: string) => policy.safetyDefaults[k];
    expect(at("sandbox")?.value === "on" && !findings(d).includes("sandbox-off")).toBe(true);
    expect(at("network")?.value).toBe(d.settings.sandbox.network);
    expect(
      at("approvalReviewer")?.value === "none" && !findings(d).includes("automated-reviewer"),
    ).toBe(true);
    expect(at("spawns")?.value).toBe(String(envelopeOf(d).budget.spawns));
    // Each value is its ladder's tightest rung.
    for (const [k, v] of Object.entries(policy.safetyDefaults)) {
      expect(v.ladder.indexOf(v.value), k).toBe(0);
    }
  });

  it("fires each clause on its own mutant", () => {
    const d = definition();
    const at = (patch: (x: CodingDefinition) => CodingDefinition) => findings(patch(d));
    const sandbox = (s: object) => (x: CodingDefinition) => ({
      ...x,
      settings: { ...x.settings, sandbox: { ...x.settings.sandbox, ...s } },
    });
    const mode = (m: object) => (x: CodingDefinition) => ({ ...x, mode: { ...x.mode, ...m } });
    expect(at(sandbox({ backend: "host" }))).toEqual(["sandbox-off"]);
    expect(at(sandbox({ network: "broker" }))).toEqual(["network-open"]);
    expect(
      at((x) => ({
        ...x,
        plan: {
          ...x.plan,
          components: x.plan.components.map((c) =>
            c.name === "tests-pass"
              ? { ...c, declaration: { ...c.declaration, placement: "in-process" } }
              : c,
          ),
        },
      })),
    ).toEqual(["unsandboxed-command"]);
    expect(at(mode({ preset: "full" }))).toEqual(["mode-refused"]);
    expect(at(mode({ rules: [] }))).toEqual(["command-policy-empty"]);
    expect(at(mode({ mediation: "auto-approve" }))).toEqual(["mode-refused"]);
    expect(
      at((x) => ({
        ...x,
        plan: {
          ...x.plan,
          components: [
            ...x.plan.components,
            {
              name: "approver",
              declaration: {
                ...(x.plan.components[0] as { declaration: object }).declaration,
                kind: "@acme/review#reviewer",
              } as never,
            },
          ],
        },
      })),
    ).toEqual(["automated-reviewer"]);
  });
});
