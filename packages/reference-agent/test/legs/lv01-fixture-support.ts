// T101's fixture support for LV-01's run path (AC9's fixture mode; ADR-409), moved here from
// `lv01-fixture.test.ts` unchanged so the legs' tests share it (worker ruling 1 for T101a, point 2):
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
import { CAPABILITIES, KEY, LIMITS, NAME, answer } from "../composed-world.js";
import { MODEL, tempRoot, world } from "../support.js";
import { CASE_SET, REWARD_FILES } from "./cases/case-set.js";
import type { RunSandbox } from "./driver.js";
import { fixtureAdmission } from "./dry-run.js";
import { type Lv01Job, nodeBin } from "./lv01.js";

/** A synthetic instant before the fixture clock's start (2026-01-01): the schema's, never a retrieval. */
const VALID = "2025-12-01T00:00:00Z";
export const per = (coefficient: string, scale: number) => ({ coefficient, scale });
/** The test-only list price (D-T35-3): fictitious rates per million tokens, a higher tier past 100,000. */
export const PRICE: contractsModel.PriceRecord = {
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
export const PRICES: contractsModel.PriceTable = {
  entries: [PRICE],
  digest: model.priceTableDigest([PRICE]),
};
/** The test-only tariff over it, per token, both tiers: a run's worst case is priced at the higher. */
export const TARIFF = {
  priceRecord: model.priceRecordDigest(PRICE),
  currency: "USD" as const,
  rates: [
    { input: per("3", 6), output: per("9", 6) },
    { input: per("6", 6), output: per("18", 6) },
  ],
  change: { kind: "agreed" as const },
};
export const usd = (coefficient: string, scale: number): contracts.Money => ({
  currency: "USD",
  amount: { coefficient, scale },
});

/** The fixture backend for `c`'s runs: its protected tests in every placement, its command's receipt. */
export function backend(
  c: string,
  names: string[][],
  onExec?: (argv: readonly string[]) => unknown,
) {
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

/** `answer`'s `Done`, its reported input count replaced by `input`. */
export function reporting(input: number): model.RecordedExchange {
  const done = answer("Done");
  const chunks = done.response.chunks.map((c) =>
    c.replace(/"input_tokens":3/u, `"input_tokens":${String(input)}`),
  );
  return { ...done, response: { ...done.response, chunks } };
}
/** The fixture deps for `job`: its world, the replay, the test-only prices, the admission fixtures. */
export function fixtureDeps(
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
    limits: LIMITS as never,
    nodeBin: nodeBin(),
    sandbox: backend(job.case, names, o.onExec),
    admission: fixtureAdmission(tempRoot("lv01-admission")),
    now: () => 0,
  };
  return { deps, sent, names, w, unanswered: () => unanswered };
}
