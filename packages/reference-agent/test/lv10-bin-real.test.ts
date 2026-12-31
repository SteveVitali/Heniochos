import "./no-network.js";
// T105e's named real cases (ADR-462; AC1 to AC3), gated and unpaid: the packed `bin` over the production
// composition from a configured installation under a scratch `HOME`, its own sandbox the real
// `/usr/bin/sandbox-exec`, its model call held on the host by its denial, with a fake key. One case for each
// control: SIGINT and SIGTERM by the child's handle once stdout shows the first model call, an expired
// `--wait-ms`, and a reader closed before the first record. No run is resumed here (FIX.25's).
// Gated by `LV10_BIN_REAL`, run alone by `COMMAND`, each case once, and skipped in every suite run. Each
// refuses to start while `ANTHROPIC_API_KEY` is set; the value `refusal` stops it just past that check.
// ADR-345's rules hold: per-test roots and no real home, signals by the child's handle alone, a teardown
// over the run's fence rows. Each writes `<tmpdir>/heniochos-t105e-<control>.json`, with no path in it.
// - **The installation's own case** runs in every suite and starts no `bin`: `configuredStart` over the same
//   document, which refuses a world-readable one.
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { spawn } from "node:child_process";
import { loadavg, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, model } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { CLI_OUTPUT_SCHEMA, DRAIN_BUDGET_MS } from "../src/index.js";
import { configuredStart } from "../src/production.js";
import { HAIKU_TARIFF } from "./legs/haiku.js";
import { nodeBin } from "./legs/lv01.js";
import { usd } from "./legs/lv01-fixture-support.js";
import { teardown } from "./legs/lv02-kill.js";
import { KEY_REFUSAL } from "./legs/lv03-free.js";
import { census } from "./legs/lv03-world.js";
import {
  type BinControl,
  LEFT,
  PROMPT,
  REQUESTED,
  binKey,
  controlled,
  installed,
  spendAt,
} from "./legs/lv10-bin.js";
import { totalOf } from "./legs/lv10-spend.js";
import { tempRoot } from "./support.js";

/** The one line that runs the cases, from `packages/reference-agent`, through `env -i`, no loader. */
export const COMMAND =
  'env -i PATH="<node bin>:/usr/bin:/bin" HOME="<scratch>/home" TMPDIR="<scratch>/tmp" LV10_BIN_REAL=1 node ../../node_modules/vitest/vitest.mjs run test/lv10-bin-real.test.ts --maxWorkers=2 --testTimeout=300000 --hookTimeout=120000';
const FLAG = process.env.LV10_BIN_REAL;
const body = (r: contracts.EventEnvelope | undefined) =>
  (r?.payload ?? {}) as Record<string, unknown>;
const modeOf = (path: string) => (statSync(path).mode & 0o777).toString(8);

describe("the packed bin on the production start (AC1 to AC3; LV10_BIN_REAL)", () => {
  it.runIf(FLAG !== undefined).each(Object.keys(LEFT) as BinControl[])(
    "%s: the run starts from the installation, is left as the control leaves it, and nothing leaves the host",
    async (control) => {
      if (process.env.ANTHROPIC_API_KEY !== undefined) {
        throw new Error(KEY_REFUSAL);
      }
      if (FLAG !== "1") {
        return;
      }
      if (process.platform !== "darwin" || !existsSync("/usr/bin/sandbox-exec")) {
        throw new Error("the real case needs macOS and /usr/bin/sandbox-exec");
      }
      const at = new Date().toISOString();
      const place = installed(`lv10-real-${control.toLowerCase()}`);
      const x = await controlled(place, control);
      const stopped = teardown(place.w.home, [x.run]);
      const modes = [place.document, place.record].map(modeOf);
      const roots = [place.w.root];
      // REQ-DX-315's observation: neither the prompt nor the key is in clear in any file of the world.
      const clear = [census(PROMPT, roots), census(binKey(), roots)];
      const spend = await spendAt(place.w, x.rs, HAIKU_TARIFF);
      const header = body(x.rs[0]).effectiveEnvelope as {
        budget: { cost_usd: contracts.Decimal };
        guards: Record<string, unknown>;
      };
      const seqs = x.stdout.map((r) => r.outputSeq);
      const last = body(x.rs.at(-1));
      const reading = {
        at,
        control,
        load: loadavg(),
        exit: x.exit,
        drainMs: Number.isNaN(x.drainMs) ? null : Math.round(x.drainMs),
        stderr: x.stderr,
        stdout: x.stdout.map((r) => (r.kind === "event" && "event" in r ? r.event.kind : r.kind)),
        records: x.rs.map((r) => r.kind),
        end: { ...last, reason: typeof last.reason === "string" ? last.reason : undefined },
        denial: x.denial,
        findings: x.findings,
        teardown: stopped,
        modes,
        clear,
        spend,
      };
      writeFileSync(
        join(realpathSync(tmpdir()), `heniochos-t105e-${control.toLowerCase()}.json`),
        `${JSON.stringify(reading, null, 2)}\n`,
      );
      const isSignal = control === "SIGINT" || control === "SIGTERM";
      const isClosed = control === "reader-closed";
      const sent = x.rs.filter((r) => r.kind === REQUESTED).length;
      expect({
        exit: x.exit,
        findings: x.findings,
        stderr: x.stderr,
        teardown: stopped,
        modes,
        clear,
        envelope: [
          contracts.compareDecimal(header.budget.cost_usd, usd("3", 1).amount),
          header.guards.maxIdenticalToolErrors,
        ],
      }).toEqual({
        exit: LEFT[control][0],
        findings: [],
        stderr: isClosed ? ["heniochos-cli: stdout/detached"] : [],
        teardown: { rows: 0, stopped: [], unconfirmed: [] },
        modes: ["600", "600"],
        clear: [[], []],
        envelope: ["equal", 5],
      });
      // A call the control cut is charged at its bound; a reader closed before the first record stops the
      // run before its first call, so nothing was sent and it costs nothing.
      const cost = spend && contracts.compareMoney(spend.cut, usd("0", 0));
      expect([sent, cost]).toEqual(isClosed ? [0, "equal"] : [1, "greater"]);
      expect(spend && contracts.compareMoney(totalOf(spend), spend.cut)).toBe("equal");
      expect(isSignal ? x.drainMs < DRAIN_BUDGET_MS : Number.isNaN(x.drainMs)).toBe(true);
      // REQ-DX-318's observation: one record a line, its sequence unbroken, one result, last.
      expect({
        schemas: [...new Set(x.stdout.map((r) => r.schema))],
        unbroken: seqs.every((n, i) => n === (seqs[0] ?? 0) + i),
        results: x.stdout.filter((r) => r.kind === "result").length,
        last: x.stdout.at(-1)?.kind,
      }).toEqual({
        schemas: isClosed ? [] : [CLI_OUTPUT_SCHEMA],
        unbroken: true,
        results: isClosed ? 0 : 1,
        last: isClosed ? undefined : "result",
      });
    },
    300_000,
  );

  const PACKAGE = fileURLToPath(new URL("../", import.meta.url));
  const VITEST = fileURLToPath(new URL("../../../node_modules/vitest/vitest.mjs", import.meta.url));
  it.skipIf(FLAG !== undefined)(
    "refuses to start with ANTHROPIC_API_KEY in its environment, and without it stops past the check on the dry value",
    async () => {
      const root = tempRoot("t105e-refusal");
      const child = async (keyed: boolean) => {
        const at = join(root, keyed ? "keyed" : "control");
        const key = contracts.fakeCredential("anthropic-api-key", 191);
        const env = {
          PATH: `${nodeBin()}:/usr/bin:/bin`,
          HOME: join(at, "home"),
          TMPDIR: join(at, "tmp"),
          LV10_BIN_REAL: "refusal",
          ...(keyed ? { ANTHROPIC_API_KEY: key } : {}),
        };
        [env.HOME, env.TMPDIR].forEach((d) => mkdirSync(d, { recursive: true }));
        const out = join(at, "result.json");
        const args = [
          VITEST,
          "run",
          "test/lv10-bin-real.test.ts",
          "--maxWorkers=1",
          "-t",
          "SIGINT",
        ];
        const more = ["--testTimeout=120000", "--reporter=json", `--outputFile.json=${out}`];
        const code = await new Promise<number | null>((resolve) =>
          spawn(process.execPath, [...args, ...more], { cwd: PACKAGE, env, stdio: "ignore" }).on(
            "close",
            resolve,
          ),
        );
        type A = { status?: string; failureMessages?: string[] };
        const r = JSON.parse(readFileSync(out, "utf8")) as {
          testResults: { assertionResults: A[] }[];
        };
        const a = r.testResults[0]?.assertionResults.find((y) => y.status !== "skipped");
        return [code, a?.status, a?.failureMessages?.some((m) => m.includes(KEY_REFUSAL))];
      };
      expect(await child(true)).toEqual([1, "failed", true]);
      expect(await child(false)).toEqual([0, "passed", false]);
    },
    120_000,
  );
});

describe("the configured installation (AC1)", () => {
  it("configures the start from its owner-only document, one price in its table and its tariff, and refuses it world-readable or gone", () => {
    const at = installed("lv10-installation");
    const read = () => {
      const r = configuredStart(at.w.host, {});
      return r.ok ? [] : [r.error.code, r.error.path];
    };
    const { runs } = JSON.parse(readFileSync(at.document, "utf8")) as {
      runs: { tariff: { priceRecord: string }; prices: { entries: never[] } };
    };
    expect(read()).toEqual([]);
    expect([modeOf(at.document), modeOf(at.record)]).toEqual(["600", "600"]);
    expect(runs.prices.entries.map((p) => model.priceRecordDigest(p))).toEqual([
      runs.tariff.priceRecord,
    ]);
    chmodSync(at.document, 0o644);
    expect(read()).toEqual(["config_invalid", ["config", "mode"]]);
    rmSync(at.document);
    const r = configuredStart(at.w.host, {});
    expect(r.ok && [r.value.config, r.value.bindings]).toEqual([undefined, undefined]);
  });
});
