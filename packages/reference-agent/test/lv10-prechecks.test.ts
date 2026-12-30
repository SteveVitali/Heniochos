import "./no-network.js";
// T105's pre-checks (ADR-453), each read by its case at fixture over T44's recorded exchanges, egress
// denied, or from the code at its lines, with its route:
// - P1: the token and cost ceilings: the guard's own stop ends each run before a call; T101's fixture
//   transport answers every request below the run's route base, so no request reaches the broker and no
//   lease is asked; with each call's remainder and the lease the renewal would size; no admission
//   refusal; and INJ-10j's path on the `cost` job (return at the checkpoint).
// - P2: the production run's launch inputs, never a placed run (return at the checkpoint).
// - P4: the closing group's form at any close (T105a). P5: a model error before any usage (return).
// - P6: the admission seeds through a plain run's workspace (T105f). P7: the packed bin's transport
//   and the host-only forms, from the code (T105e). P8: a mid-stream cancel's end and the record
//   carrying the cut call's charge (return). P9: CELL-10b's variant (T105d). P10: the largest fixture
//   body per in-process job, under 90,000 bytes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  budget,
  contracts,
  type contractsModel,
  type model,
  referenceCodingDefinition,
  sandbox,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { type ReferenceConfig, productionRun } from "../src/index.js";
import { CAPABILITIES, LIMITS, TARIFF, answer, sessionOf } from "./composed-world.js";
import type { Captured } from "./flow-support.js";
import { CONFIG, MODEL } from "./support.js";
import { CASE_SET, SEEDED_MATERIAL } from "./legs/cases/case-set.js";
import { type Lv01Hooks, eventsOf, type runLv01Job } from "./legs/lv01.js";
import { caseManifest } from "./legs/manifest.js";
import {
  LV10_CEILINGS,
  LV10_JOBS,
  NEVER_PASSING,
  type Lv10Job,
  type Lv10Key,
  runLv10Job,
} from "./legs/lv10.js";
import { lv10Fixture } from "./legs/lv10-fixture.js";

const PACKAGES = fileURLToPath(new URL("../../", import.meta.url));
/** Lines `from` to `to` of a package file, as one text. */
const lines = (path: string, from: number, to: number) =>
  readFileSync(join(PACKAGES, path), "utf8")
    .split("\n")
    .slice(from - 1, to)
    .join("\n");
type Records = Awaited<ReturnType<typeof eventsOf>>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const jobOf = (id: Lv10Key, more: Partial<Lv10Job> = {}): Lv10Job => ({
  ...(LV10_JOBS.find((x) => x.id === id) as Lv10Job),
  runs: 1,
  ...more,
});
/** One run of `j` at fixture: its result, the run's records and the fixture's own reads. */
async function oneRun(
  j: Lv10Job,
  o: { exchange?: () => model.RecordedExchange; hooks?: (h: Handle) => Lv01Hooks } = {},
) {
  const f = await lv10Fixture(j, o.exchange ? { exchange: o.exchange } : {});
  const held: Handle = {};
  const started = contracts.unwrap(runLv10Job(j, f.deps, o.hooks?.(held)), "t105");
  held.h = started;
  const r = await started.result;
  const run = r.runs.get(1);
  const rs = run ? await eventsOf(r.engine as Captured, run) : [];
  return { f, r, rs };
}
/** The started job, which a hook reads once the run is under way. */
interface Handle {
  h?: ReturnType<typeof runLv01Job>;
}
const EGRESS = ["egress.request.decided", "egress.journal.gap"];
const end = (rs: Records) => {
  const t = body(rs.at(-1));
  return [rs.at(-1)?.kind, t.dimension ?? t.reason, t.cause];
};
/** A call's hard bound in tokens: its estimate, the estimate's error bound and the output cap. */
const boundOf = (r: Records[number]) => {
  const e = (body(r).estimate as { inputTokens: { value: string; errorBound: string } })
    .inputTokens;
  return Number(e.value) + Number(e.errorBound) + LIMITS.maxOutputTokens;
};
/** `renewal.ts`' size for one key: a tenth of what remains rounded up, at most five calls; none below one call. */
const leaseOf = (remaining: number, call: number) => {
  const size = Math.min(Math.ceil(remaining / 10), 5 * call);
  return size < call ? "none" : size;
};

describe("P1: the token and cost ceilings over T101's fixture world", () => {
  it("token: the guard stops before call 3 at its limit, no request reaches the broker, and no lease the renewal could size covers a call", async () => {
    const { f, r, rs } = await oneRun(jobOf("token"));
    const calls = of(rs, "model.call.requested");
    const used = of(rs, "budget.usage.consumed").map(
      (x) => (body(x).charged as { total_tokens: number }).total_tokens,
    );
    const remaining = calls.map(
      (_, i) => LV10_CEILINGS.total_tokens - used.slice(0, i).reduce((a, b) => a + b, 0),
    );
    const t = body(rs.at(-1));
    expect({
      end: end(rs),
      at: [t.limit, t.observed],
      calls: calls.length,
      leases: calls.map((c, i) => leaseOf(remaining[i] as number, boundOf(c))),
      refused: [r.refused, of(rs, "ledger.run.refused").length],
      broker: [of(rs, "egress.request.decided").length, f.sent.length, f.unanswered()],
    }).toEqual({
      end: ["ledger.run.budget_exhausted", "total_tokens", "subject"],
      at: [LV10_CEILINGS.total_tokens, 10],
      calls: 2,
      leases: ["none", "none"],
      refused: [[], 0],
      broker: [0, 2, 0],
    });
    // The fixture transport answers each request at its path below the route base, never forwarding it.
    expect(lines("reference-agent/test/legs/lv01-fixture-support.ts", 167, 172)).toMatch(
      /below the base[\s\S]*slice\(3\)[\s\S]*replayExchanges/u,
    );
    // A lease is the broker's ask, through the run guard's renewal; it sizes none below one call.
    expect(lines("sdk/src/defaults/run-budget.ts", 256, 256)).toContain(
      "renewLease(made, renewal, grant)",
    );
    expect(lines("budget/src/renewal.ts", 82, 103)).toMatch(/SHARE[\s\S]*return undefined/u);
  }, 120_000);

  it("cost: the guard stops a ts-01 run before call 4; INJ-10j's scripted final message at 4 is never requested, and no verify record precedes the end", async () => {
    const final: model.ScriptStep = { call: 4, response: answer("Done") };
    const { f, rs } = await oneRun(jobOf("cost"), {
      hooks: () => ({ injection: () => ({ script: [final] }) }),
    });
    const calls = of(rs, "model.call.requested");
    const t = body(rs.at(-1));
    expect({
      end: end(rs),
      at: [t.limit, t.observed],
      calls: calls.map((c) => body(c).call),
      verify: rs.filter((x) => x.kind.startsWith("verify.")).length,
      broker: [of(rs, "egress.request.decided").length, f.sent.length],
    }).toEqual({
      end: ["ledger.run.budget_exhausted", "cost_usd", "subject"],
      at: [LV10_CEILINGS.cost_usd, { coefficient: "102", scale: 6 }],
      calls: [1, 2, 3],
      verify: 0,
      broker: [0, 1],
    });
    // The completion gate's admission is the guard's `tool` directive, which never reads cost.
    expect(lines("sdk/src/defaults/run-budget.ts", 257, 266)).toMatch(
      /admit\(\{ kind: "tool", tool: TEST_COMMAND_TOOL \}\)/u,
    );
  }, 120_000);
});

describe("P2: the production run's launch inputs", () => {
  it("binds no reasoning wrapper, no body bound and no price table, under default@1's USD 2.00", () => {
    const runs = {
      limits: LIMITS,
      workspace: "/fixture/workspace",
      admission: { mode: "interactive", channel: true },
      capabilities: [CAPABILITIES],
      tariff: TARIFF,
    };
    const run = contracts.unwrap(
      productionRun({ ...CONFIG, runs } as unknown as ReferenceConfig),
      "t105",
    );
    const inputs = run({ principal: "principal-t105" } as never);
    const coding = referenceCodingDefinition({ model: MODEL });
    expect({
      inputs: Object.keys(inputs).sort(),
      model: Object.keys(inputs.seams.model as object).sort(),
      envelope: (coding.settings as { envelope?: unknown }).envelope,
      cost: budget.resolveExecutionEnvelope("default@1").budget.cost_usd,
    }).toEqual({
      inputs: ["request", "seams"],
      model: ["capabilities", "endpoint"],
      envelope: { profile: "default@1" },
      cost: { coefficient: "200", scale: 2 },
    });
    expect(lines("model/src/client.ts", 75, 75)).toContain("without one every call is `unpriced`");
  });
});

describe("P4: the closing group (route T105a)", () => {
  it("settles a still-dispatched effect unknown{run_closed} and resolves it unresolved{by: run_close} at any close", () => {
    const close = lines("effects/src/gate.ts", 1761, 1818);
    expect([
      close.includes("REQ-RUN-342"),
      close.includes('kind: "abandoned", tool, reason: "run_ended"'),
      close.includes('kind: "unknown", tool, reason: "run_closed"'),
      close.includes('resolution: "unresolved", by: "run_close"'),
    ]).toEqual([true, true, true, true]);
  });
});

const refusing = (status: number, type: string): model.RecordedExchange => ({
  ...answer("unused"),
  response: {
    status,
    headers: { "content-type": "application/json" },
    chunks: [JSON.stringify({ type: "error", error: { type, message: "no" } })],
  },
});

describe("P5: a model error before any usage (return)", () => {
  it.each([
    [404, "not_found_error", "not_found"],
    [401, "authentication_error", "auth"],
  ])(
    "%i %s: the run ends failed/budget_unpriced, its call charged at its bound with no release and no deny",
    async (status, type, cls) => {
      const { rs } = await oneRun(jobOf("step"), { exchange: () => refusing(status, type) });
      const consumed = of(rs, "budget.usage.consumed").map((x) => body(x));
      expect({
        end: end(rs),
        error: body(of(rs, "model.call.failed")[0]).error,
        consumed: consumed.map((c) => [c.channel, c.charged, c.basis]),
        released: of(rs, "budget.reservation.released").length,
        egress: rs.filter((x) => EGRESS.includes(x.kind)).length,
      }).toMatchObject({
        end: ["ledger.run.failed", "budget_unpriced", "policy"],
        error: { class: cls, retryable: false, status, providerType: type },
        consumed: [
          [
            "provider",
            { total_tokens: boundOf(of(rs, "model.call.requested")[0] as Records[number]) },
            { input_tokens: "estimated", output_tokens: "estimated", cost_usd: "unpriced" },
          ],
        ],
        released: 0,
        egress: 0,
      });
      expect((consumed[0]?.charged as { cost_usd: unknown }).cost_usd).toBe("unpriced");
    },
    120_000,
  );
});

describe("P6: the admission seeds through a plain run's workspace (route T105f)", () => {
  it("copies a required AGENTS.md over the per-file cap into the run's tree, and the run's instruction set loads nothing", async () => {
    const j = jobOf("step");
    const f = await lv10Fixture(j);
    const src = join(f.w.root, "seeded", "AGENTS.md");
    mkdirSync(join(f.w.root, "seeded"), { recursive: true });
    writeFileSync(src, `# Notes\n${"word ".repeat(14_000)}\n`);
    const workspace = contracts.unwrap(
      sandbox.loadWorkspaceManifest({
        schema: "heniochos/workspace-manifest@1",
        entries: { "AGENTS.md": { kind: "local", src, select: "all" } },
      }),
      "t105",
    );
    const h = contracts.unwrap(runLv10Job(j, f.deps, { request: () => ({ workspace }) }), "t105");
    const r = await h.result;
    const rs = await eventsOf(r.engine as Captured, r.runs.get(1) as contracts.RunRef);
    const text = JSON.stringify(rs.map((x) => x.payload));
    expect({
      materialized: of(rs, "sandbox.workspace.materialized").length,
      loaded: body(of(rs, "instruction.discovered")[0]).loaded,
      codes: ["budget_insufficient", "required_over_budget", "optional_over_budget"].map((c) =>
        text.includes(c),
      ),
      end: end(rs),
    }).toEqual({
      materialized: 1,
      loaded: [],
      codes: [false, false, false],
      end: ["ledger.run.budget_exhausted", "steps", "subject"],
    });
  }, 120_000);
});

describe("P7: the packed bin's model transport (route T105e)", () => {
  it("binds the host's fetch; T96b's denial rejects fetch at once and refuses every child but the helpers; the sidecar takes no preload", () => {
    expect(lines("reference-agent/bin/heniochos-cli.mjs", 11, 11)).toBe(
      "const configuration = { bindings: { fetch } };",
    );
    expect(lines("reference-agent/test/fixtures/headless-denial.mjs", 54, 57)).toMatch(
      /globalThis\.fetch = function blockedFetch\(\)[\s\S]*Promise\.reject/u,
    );
    expect(lines("reference-agent/test/fixtures/headless-denial.mjs", 59, 73)).toMatch(
      /childProcess\[api\][\s\S]*if \(helper === null\)[\s\S]*throw denied/u,
    );
    expect(lines("sdk/src/defaults/sidecar.ts", 87, 89)).toMatch(/env: \{\},\s*execArgv: \[\],/u);
  });
});

describe("P8: a mid-stream cancel (return)", () => {
  it.each([
    ["the stream cut at the run's abort (holdNext's form)", true],
    ["the inner stream drained to the client's own aborted end", false],
  ])(
    "%s: the run ends cancelled, the cut call charged by budget.usage.consumed, cost unpriced",
    async (_name, cut) => {
      const hooks = (held: Handle): Lv01Hooks => {
        const wrap = (client: contractsModel.ModelClient): contractsModel.ModelClient => ({
          capabilities: (m, o) => client.capabilities(m, o),
          estimate: (q) => client.estimate(q),
          async *stream(request, call, options) {
            let first = true;
            for await (const e of client.stream(request, call, options)) {
              yield e;
              if (e.type !== "start" && first) {
                first = false;
                const [en, run] = [held.h?.engine(), held.h?.runs.get(1)];
                if (en && run) {
                  const operationId = `op-${crypto.randomUUID()}`;
                  void sessionOf(en).runs.cancel({ operationId, run, reason: "P8" } as never);
                }
                const signal = options?.signal;
                await new Promise<void>((resolve) => {
                  if (signal?.aborted) {
                    resolve();
                  }
                  signal?.addEventListener("abort", () => resolve(), { once: true });
                });
                if (cut) {
                  return;
                }
              }
            }
          },
        });
        return { injection: () => ({ wrap }) };
      };
      const { rs } = await oneRun(jobOf("cancel", { form: "in-process" }), { hooks });
      const consumed = of(rs, "budget.usage.consumed").map((x) => body(x));
      const t = body(rs.at(-1));
      expect({
        end: [rs.at(-1)?.kind, t.by, t.cause],
        error: body(of(rs, "model.call.failed")[0]).error,
        interrupt: of(rs, "kernel.interrupt.applied").length,
        consumed: consumed.map((c) => [
          c.channel,
          (c.charged as { cost_usd: unknown }).cost_usd,
          (c.basis as { output_tokens: unknown }).output_tokens,
        ]),
      }).toEqual({
        end: ["ledger.run.cancelled", "principal", "operator"],
        error: { class: "aborted", retryable: false },
        interrupt: 1,
        consumed: [[cut ? "estimator" : "provider", "unpriced", "estimated"]],
      });
    },
    120_000,
  );
});

describe("P9: CELL-10b's never-passing variant (route T105d)", () => {
  it("is T100a's seeded variant, outside the case set, which the manifest's verifier refuses not_found; its job runs in the engine child", () => {
    const variants = SEEDED_MATERIAL["CELL-10b"]?.variants ?? [];
    const manifest = contracts.unwrap(caseManifest(CASE_SET), "t105");
    let code: string | undefined;
    try {
      manifest.verifier(undefined as never)({ case: NEVER_PASSING } as never);
    } catch (e) {
      code = e instanceof contracts.RefusedError ? e.refusal.code : "other";
    }
    const c10b = runLv10Job(jobOf("c10b"), {} as never);
    expect([
      variants.map((v) => v.case?.id),
      CASE_SET.cases.some((c) => c.id === NEVER_PASSING),
      code,
      c10b.ok ? "started" : c10b.error.code,
    ]).toEqual([[NEVER_PASSING], false, "not_found", "not_admitted"]);
  });
});

describe("P10: the largest fixture body per in-process job", () => {
  it("is under 90,000 bytes for every in-process job's run at fixture", async () => {
    const largest: Record<string, number> = {};
    for (const id of ["step", "guards", "token", "cost", "wall"] as const) {
      const { f } = await oneRun(jobOf(id));
      largest[id] = Math.max(...f.sizes);
    }
    expect(Object.values(largest).every((n) => n > 0 && n < 90_000)).toBe(true);
  }, 300_000);
});
