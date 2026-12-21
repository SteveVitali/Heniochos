import "../no-network.js";
// T101's fixture mode (AC9 for its scope; ADR-409): LV-01's run path end to end on T44's recorded
// exchanges, with no model, provider or non-loopback call.
// - **The fixture deps:** a world per job, the replay as the model route's transport (each request
//   answered at its path below the route base), the fake key in the real key's place, a test-only
//   priced table and tariff valid before the fixture clock's start, the admission fixtures of T100e's
//   dry run (GATE-LIVE-0 released, a fixture HUMAN-H2, STOP-PAID's path in the case's root), and a
//   fixture backend for every subject and verifier.
// - **The fixture backend** is `sandbox`'s `createSandbox` over `testkit`'s fake exec, which runs no
//   process: every placement holds the case's protected tests (the oracle's check reads them), the case's
//   command answers its receipt and the verifier's writes its reward file. Each command's environment
//   names are kept. Egress is denied: the fake's record denies the network whole.
import { mkdirSync, writeFileSync } from "node:fs";
import {
  type RunSandboxRequest,
  contracts,
  contractsCompute,
  type contractsModel,
  model,
  referenceCodingDefinition,
  sandbox,
  sandboxMacos,
} from "@heniochos/sdk";
import { createFakeExec, createFakeProbe, steppedClock } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { CAPABILITIES, KEY, LIMITS, NAME, answer } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { MODEL, localIdentity, tempRoot, world } from "../support.js";
import { CASE_SET, REWARD_FILES } from "./cases/case-set.js";
import type { RunSandbox } from "./driver.js";
import { fixtureAdmission } from "./dry-run.js";
import { LEG_LIMITS, admitLegJob, planLegJob } from "./jobs.js";
import { LV01_JOBS, type Lv01Job, lv01Eval, lv01Input, lv01Pacer, nodeBin } from "./lv01.js";
import { caseManifest } from "./manifest.js";
import { GATE_CASES } from "./preregistration.js";

/** A synthetic instant before the fixture clock's start (2026-01-01): the schema's, never a retrieval. */
const VALID = "2025-12-01T00:00:00Z";
const per = (coefficient: string, scale: number) => ({ coefficient, scale });
/** The test-only list price (D-T35-3): fictitious rates per million tokens, a higher tier past 100,000. */
const PRICE: contractsModel.PriceRecord = {
  key: { endpoint: MODEL.endpoint, model: MODEL.model },
  kind: "list",
  currency: "USD",
  denominator: "1000000",
  rates: { input: per("3", 0), output: per("9", 0) },
  tiers: [
    { when: { promptTokensAbove: "100000" }, rates: { input: per("6", 0), output: per("18", 0) } },
  ],
  source: { kind: "operator", retrievedAt: VALID },
  validFrom: VALID,
};
const PRICES: contractsModel.PriceTable = {
  entries: [PRICE],
  digest: model.priceTableDigest([PRICE]),
};
/** The test-only tariff over it, per token, both tiers: a run's worst case is priced at the higher. */
const TARIFF = {
  priceRecord: model.priceRecordDigest(PRICE),
  currency: "USD" as const,
  rates: [
    { input: per("3", 6), output: per("9", 6) },
    { input: per("6", 6), output: per("18", 6) },
  ],
  change: { kind: "agreed" as const },
};
const usd = (coefficient: string, scale: number): contracts.Money => ({
  currency: "USD",
  amount: { coefficient, scale },
});

/** The fixture backend for `c`'s runs: its protected tests in every placement, its command's receipt. */
function backend(c: string, names: string[][], onExec?: (argv: readonly string[]) => unknown) {
  const tests = CASE_SET.cases.find((x) => x.id === c)?.tests.files ?? {};
  const executed = c === "ts-06-zero-assertions" ? 0 : 1;
  const receipt = JSON.stringify({ assertions_executed: executed, assertions_failed: 0 });
  const reward = new TextEncoder().encode(
    JSON.stringify({ passed: executed > 0 ? 1 : 0, assertions_executed: executed }),
  );
  const made: RunSandbox = (r: RunSandboxRequest) => {
    const probe = createFakeProbe({ level: "full" });
    const custody = Object.fromEntries(
      contractsCompute.CUSTODY_TARGETS.map((t) => [t, "unreachable"]),
    );
    const provider = {
      capabilities: probe.capabilities,
      access: "execution-capable",
      probe: async (p: never) => ({ ...(await probe.probe(p)), custody }),
      create: async (x: { placement: string }) => ({
        backend: probe.capabilities.backend.id,
        provider: `fixture-${x.placement}`,
        ...x,
      }),
      setup: async (p: { placement: string; fence: never }) => {
        const fake = createFakeExec({ ...p, files: tests });
        const exec: typeof fake.exec = async (command, request, options) => {
          const argv = command.kind === "argv" ? command.argv : [];
          onExec?.(argv);
          if (argv[0] === "/usr/bin/env" && argv.includes(REWARD_FILES.json)) {
            (fake.files as Map<string, Uint8Array>).set(REWARD_FILES.json, reward);
          }
          const echo = { ...command, kind: "argv", argv: ["echo", receipt] } as typeof command;
          const done = await fake.exec(
            argv[0] === "/usr/bin/env" ? echo : command,
            request,
            options,
          );
          if (!("code" in done)) {
            names.push([...done.completion.environment.names]);
          }
          return done;
        };
        return { ...fake, exec, capabilities: probe.capabilities };
      },
      async *list() {
        // The fixture backend lists no placement.
      },
      fence: { stop: async () => ({ kind: "unproven", reason: "the fixture fences nothing" }) },
    } as unknown as sandbox.SandboxProvider;
    return contracts.ok({
      sandbox: sandbox.createSandbox(
        { run: r.run },
        {
          record: r.record,
          macos: provider,
          platform: () => ({ os: "darwin", arch: "arm64", version: "14.4" }),
          guard: sandboxMacos.spawnGuard(() => r.fingerprints),
          ...(r.authorizations ? { authorizations: r.authorizations } : {}),
          clock: steppedClock(Date.UTC(2026, 0, 1), 1000),
        },
      ),
      provider,
    });
  };
  return made;
}

/** The fixture deps for `job`: its world, the replay, the test-only prices, the admission fixtures. */
function fixtureDeps(
  job: Lv01Job,
  o: {
    readonly exchange?: () => model.RecordedExchange;
    readonly tariff?: object;
    readonly onExec?: (argv: readonly string[]) => unknown;
  } = {},
) {
  const w = world(`lv01-${job.case}`);
  w.env[NAME] = KEY;
  // The installed release's packages, so the host's implementation digests name each component kind.
  const kinds = referenceCodingDefinition({ model: MODEL }).plan.components.map(
    (c) => c.declaration.kind,
  );
  for (const name of new Set(kinds.map((k) => k.slice(0, k.indexOf("#"))))) {
    mkdirSync(`${w.release}/${name}/dist`, { recursive: true });
    writeFileSync(`${w.release}/${name}/package.json`, JSON.stringify({ name, version: "0.0.0" }));
    writeFileSync(`${w.release}/${name}/dist/index.js`, `export const fixture = 1;\n`);
  }
  const sent: string[] = [];
  const names: string[][] = [];
  let unanswered = 0;
  // A request under a run's route base (`/<token>/<route>/…`) is answered at its path below the base.
  const transport: typeof fetch = async (input, init) => {
    const u = new URL(input instanceof Request ? input.url : String(input));
    sent.push(u.pathname);
    const path = `${u.origin}/${u.pathname.split("/").slice(3).join("/")}`;
    const replay = model.replayExchanges([o.exchange?.() ?? answer("Done")]);
    return replay.fetch(path, init).catch((e: unknown) => {
      unanswered += 1;
      throw e;
    });
  };
  const deps = {
    world: w,
    transport,
    model: MODEL,
    key: NAME,
    prices: PRICES,
    capabilities: [CAPABILITIES as never],
    tariff: (o.tariff ?? TARIFF) as typeof TARIFF,
    limits: LIMITS,
    nodeBin: nodeBin(),
    sandbox: backend(job.case, names, o.onExec),
    admission: fixtureAdmission(tempRoot("lv01-admission")),
    now: () => 0,
  };
  return { deps, sent, names, w, unanswered: () => unanswered };
}

describe("the job's plans, its eval request and its pacing (AC2)", () => {
  it("plans three jobs of USD 0.90 each, USD 2.70 in all, each over a one-case version, no re-run", () => {
    const f = fixtureDeps(LV01_JOBS[0] as Lv01Job);
    expect(LV01_JOBS.map((j) => [j.case, j.runs, j.kind])).toEqual(
      GATE_CASES.map((c) => [c, 3, "full"]),
    );
    const manifest = contracts.unwrap(caseManifest(CASE_SET), "t101");
    const e = { identity: localIdentity() } as Captured;
    const reserved: contracts.Money[] = [];
    for (const job of LV01_JOBS) {
      const plan = planLegJob(lv01Input(job, NAME));
      expect("code" in plan ? plan : plan.reserved).toEqual(usd("90", 2));
      reserved.push(usd("90", 2));
      const request = contracts.unwrap(lv01Eval(f.deps, job, e), "t101");
      const version = request.datasets.get(request.version);
      expect(version?.cases.map((c) => [c.case, c.digest])).toEqual(
        manifest.cases.filter((c) => c.id === job.case).map((c) => [c.id, c.digest]),
      );
      expect(Object.values(request.config.policy ?? {}).map((p) => p.retries)).toEqual(
        Array.from({ length: 6 }, () => 0),
      );
      expect([request.config.replicates, request.config.principal]).toEqual([3, "principal-1"]);
      expect(request.testEnvironment).toEqual({ PATH: nodeBin() });
    }
    const all = reserved.reduce((a, b) => contracts.addMoney(a, b));
    expect(contracts.compareMoney(all, usd("270", 2))).toBe("equal");
    // One job's admission claims its USD 0.90 from GATE-LIVE-0's released share.
    const plan = planLegJob(lv01Input(LV01_JOBS[0] as Lv01Job, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, f.deps.admission);
    const left = f.deps.admission.journal.book.remaining("GATE-LIVE-0") as contracts.Money;
    const claimed = contracts.subtractMoney(LEG_LIMITS.share["GATE-LIVE-0"], left);
    expect(["code" in admitted, contracts.compareMoney(claimed, usd("90", 2))]).toEqual([
      false,
      "equal",
    ]);
  });

  it("refuses every request of a run the job did not start, typed, and never calls the route", async () => {
    const pacer = lv01Pacer(["trial-a.1"]);
    const launch = (id: string, op?: string) =>
      ({ run: { run: id }, ...(op ? { operation: { id: op } } : {}) }) as never;
    let called = 0;
    const client = {
      stream: () => {
        called += 1;
        throw new Error("the route was called");
      },
    } as never;
    const bound = [launch("r1", "trial-a.1"), launch("r2", "trial-a.1"), launch("r3", "trial-b.1")];
    expect(bound.map((l) => pacer.replicate(l))).toEqual([1, undefined, undefined]);
    const stream = pacer.counted(undefined, client).stream({} as never, {} as never);
    await expect(stream[Symbol.asyncIterator]().next()).rejects.toThrow(contracts.RefusedError);
    expect([called, pacer.refused.map((x) => x.code)]).toEqual([0, ["not_admitted"]]);
  });
});
