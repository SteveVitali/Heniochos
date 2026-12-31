import "../no-network.js";
// T105e (ADR-462), in process and at fixture: the four controls through T100's A5 seam, each run's state,
// exit and spend read from its own records (AC2, AC3); the harness's own checks, each with what it refuses.
// The packed `bin`'s own cases are gated (`../lv10-bin-real.test.ts`). One case starts a plain Node
// child with the `bin`'s denial loaded, which records what the child tries and sends nothing.
import { type ChildProcess, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { budget, contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { readInvocation } from "../../src/index.js";
import { LIMITS, TARIFF, answer, until } from "../composed-world.js";
import { tempRoot } from "../support.js";
import { legWorld } from "./driver.js";
import { recordsOf } from "./lv02-kill.js";
import {
  type BinControl,
  LEFT,
  denialIn,
  leaks,
  ledgerOf,
  runIn,
  seamStep,
  signalBin,
  stepFindings,
} from "./lv10-bin.js";
import { totalOf } from "./lv10-spend.js";
import { headless } from "./seams.js";

type Records = readonly contracts.EventEnvelope[];
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
/** `rs` with its last record replaced by one of `kind` and `payload`. */
const ending = (rs: Records, kind: string, payload: object): Records => [
  ...rs.slice(0, -1),
  { ...rs.at(-1), kind, payload } as Records[number],
];

describe("the controls through the A5 seam (AC2, AC3)", () => {
  it.each(Object.keys(LEFT) as BinControl[])(
    "%s: exits its own code, its run cancelled by a signal alone, its sent call charged at the bound",
    async (control) => {
      const { exit, rs, findings, spend } = await seamStep(control);
      const isSignal = control === "SIGINT" || control === "SIGTERM";
      const last = body(rs.at(-1));
      const used = body(of(rs, "budget.usage.consumed")[0]) as {
        charged: { input_tokens: number; output_tokens: number; cost_usd: unknown };
        basis: Record<string, unknown>;
      };
      const { input_tokens: input, output_tokens: output, cost_usd: priced } = used.charged;
      const bound = budget.priceTokens(TARIFF as never, input, output);
      expect({
        exit,
        findings,
        left: [rs.at(-1)?.kind, last.by ?? last.driverStop, last.cause ?? last.waits],
        interrupts: of(rs, "kernel.interrupt.applied").map((r) => body(r).target),
        charged: [output, priced, used.basis.output_tokens],
        cut: spend && contracts.compareMoney(spend.cut, { currency: "USD", amount: bound }),
        rest: spend && contracts.compareMoney(totalOf(spend), spend.cut),
      }).toEqual({
        exit: LEFT[control][0],
        findings: [],
        left: isSignal
          ? ["ledger.run.cancelled", "principal", "operator"]
          : ["ledger.run.suspended", "host_shutdown", []],
        interrupts: ["stream"],
        charged: [LIMITS.maxOutputTokens, "unpriced", "estimated"],
        cut: "equal",
        rest: "equal",
      });
      // The same run, had it been cancelled, ended or resumed instead: each is a finding of the step.
      const other = isSignal
        ? ending(rs, "ledger.run.suspended", { driverStop: "host_shutdown", waits: [] })
        : ending(rs, "ledger.run.cancelled", { kind: "cancelled", cause: "operator" });
      expect(stepFindings(control, exit, other)).toHaveLength(isSignal ? 1 : 2);
      expect(stepFindings(control, 0, rs)).toHaveLength(1);
    },
    120_000,
  );

  it("finds a signal sent before the first model call: the run reads failed, its cancel's reason uncaptured", async () => {
    const lw = contracts.unwrap(legWorld("INJ-10i", [answer("Done")]), "t105e");
    const cli = headless(lw, await lw.start());
    await until(() => cli.records().length > 0);
    cli.signal("SIGINT");
    const { exitCode } = await cli.running;
    const db = ledgerOf(lw.world);
    const rs = await recordsOf(db, await runIn(db));
    expect([exitCode, body(rs.at(-1)).errorClass, of(rs, "model.call.requested").length]).toEqual([
      130,
      "cancel_reason_uncaptured",
      0,
    ]);
    expect(stepFindings("SIGINT", exitCode, rs)).toEqual([
      "SIGINT leaves its run failed, not cancelled",
    ]);
  }, 120_000);

  it("refuses --wait-ms as a member of the request, which T96's schema does not hold", async () => {
    const request = {
      schema: "heniochos/cli-request@1",
      definition: "conversation",
      input: { text: "T105e" },
      operationId: "op-t105e",
    };
    const read = (document: object) =>
      readInvocation(["run", "--request-file", "-"], {
        stdin: (async function* () {
          yield new TextEncoder().encode(JSON.stringify(document));
        })(),
      });
    const refused = await read({ ...request, waitMs: 1 });
    expect([(await read(request)).ok, refused.ok ? undefined : refused.error.code]).toEqual([
      true,
      "engine/invalid_params",
    ]);
  });
});

describe("the harness's own checks (AC2, AC3)", () => {
  it("signals no process it did not start", () => {
    const sent: unknown[] = [];
    const other = { kill: (s: unknown) => sent.push(s) } as unknown as ChildProcess;
    expect(() => signalBin(other, "SIGINT")).toThrow("only a bin child started here is signalled");
    expect(sent).toEqual([]);
  });

  it("records what a child of the bin's denial tries, sends none of it, and finds each", () => {
    const root = tempRoot("lv10-bin-denial");
    const [script, exchange] = [join(root, "tries.mjs"), join(root, "exchange.json")];
    writeFileSync(exchange, JSON.stringify(answer("Done")));
    // A TEST-NET literal with its signal already aborted: nothing could be sent even undenied (T103).
    writeFileSync(
      script,
      `import { execFile } from "node:child_process";
       const signal = AbortSignal.abort();
       const said = [];
       const tried = (f) => f().then((r) => said.push(r.status), (e) => said.push(e.name === "Error" ? e.code : e.name));
       await tried(() => fetch("http://127.0.0.1:9/token/route/v1/messages", { signal }));
       if (process.argv[2]) {
         await tried(() => fetch("http://192.0.2.1/", { signal }));
         await tried(async () => execFile("/bin/ps", []));
       }
       process.stdout.write(said.join());`,
    );
    const tries = (query: string, ...more: string[]) => {
      const denial = `${new URL("../fixtures/lv10-bin-denial.mjs", import.meta.url).href}${query}`;
      const env = { PATH: "/usr/bin:/bin", HOME: root, TMPDIR: root };
      const args = ["--import", denial, script, ...more];
      const c = spawnSync(process.execPath, args, { cwd: root, env, encoding: "utf8" });
      return { said: c.stdout, denial: denialIn(c.stderr) };
    };
    const held = tries("");
    expect([held.said, held.denial?.model, leaks(held.denial, [])]).toEqual([
      "AbortError",
      ["held"],
      [],
    ]);
    const bad = tries(`?exchange=${encodeURIComponent(exchange)}`, "more");
    expect([bad.said, bad.denial?.model, leaks(bad.denial, [])]).toEqual([
      "200,ERR_T105E_DENIED,ERR_T105E_DENIED",
      ["answered"],
      ["the bin attempted fetch", "the bin asked for execFile /bin/ps"],
    ]);
    expect(leaks(null, [])).toEqual(["the bin left no denial record"]);
  }, 60_000);

  it("finds a request the sidecar forwarded, or could not journal, in a copy of a run's records", async () => {
    const { rs } = await seamStep("wait-expired");
    const none = { attempts: [], model: [], started: [], refused: [] };
    const decided = (kind: string, verdict: string) =>
      leaks(none, ending(rs, kind, { mode: "route", verdict }));
    expect([
      leaks(none, rs),
      decided("egress.request.decided", "deny"),
      decided("egress.request.decided", "permit"),
      decided("egress.journal.gap", ""),
    ]).toEqual([
      [],
      [],
      [`the sidecar: egress.request.decided at ${String(rs.length)}`],
      [`the sidecar: egress.journal.gap at ${String(rs.length)}`],
    ]);
  }, 120_000);
});
