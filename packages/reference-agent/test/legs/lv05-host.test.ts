import "../no-network.js";
// T104d's cases (ADR-447), offline: LV-05's HOST steps over one fixture job (j1, one run) on T102's
// hop-stating fixture backend and LV-05's fixture journal (`lv05Fixture`), egress denied. The entry is
// refused with STOP-PAID absent, then run with the case's own STOP-PAID; every step is model-free and
// every reading is a code, a count or a record kind.
import { writeFileSync } from "node:fs";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { KEY } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { EXIT_ROWS } from "./claim-report.js";
import { storeId } from "./evidence.js";
import { HOST_KEY, hostKey } from "./lv01-host-job.js";
import { STORE_VALUE } from "./lv03-probes.js";
import { census } from "./lv03-world.js";
import { LV05_JOBS, type Lv05Job, runLv05Job } from "./lv05.js";
import { lv05Fixture } from "./lv05-fixture.js";
import { FAKE_SEED, LV05_STEPS, type Lv05HostInput, lv05HostSteps } from "./lv05-host.js";

const J1 = { ...(LV05_JOBS[0] as Lv05Job), runs: 1 };
const artifact = TARGET_DECLARATION_DIGEST;
/** j1, then its HOST steps: first with STOP-PAID absent, then present (the case's own). */
async function hostJob(o: Partial<Lv05HostInput> = {}) {
  const f = await lv05Fixture(J1);
  const h = contracts.unwrap(await runLv05Job(J1, f.deps), "t104d");
  const r = await h.result;
  // The job's store, read before its engine closes, and a gate run reading another store.
  const store = storeId(
    contracts.unwrap((r.engine as Captured).composition.store(), "t104d").store,
  );
  const own = { leg: "LV-01", gate: "GATE-LIVE-0", artifact, stores: [store] } as const;
  const absent = await lv05HostSteps(r, f.deps, { artifact });
  writeFileSync(f.deps.admission.stopPaid, "");
  const other = await lv05HostSteps(r, f.deps, { artifact, gateRun: { ...own, stores: ["x"] } });
  const host = contracts.unwrap(await lv05HostSteps(r, f.deps, { artifact, ...o }), "t104d");
  return { f, h, r, own, absent, other, host };
}
const memo: { job?: ReturnType<typeof hostJob> } = {};
const job = () => (memo.job ??= hostJob());
const cellOf = async (id: string) => {
  const c = (await job()).host.cells.find((x) => x.id === `lv05/${id}/j1`);
  return { ...c, gateRun: c?.gateRun?.leg };
};
const pick = (c: object, keys: readonly string[]) =>
  Object.fromEntries(Object.entries(c).filter(([k]) => keys.includes(k)));

describe("the binding and the entry (AC5)", () => {
  it("refuses forbidden without STOP-PAID, closes the job's engine before its own opens, binds each cell to the job's store, and sends nothing", async () => {
    const { f, h, r, own, absent, other, host } = await job();
    expect([r.report?.ok, absent.ok ? "ran" : [absent.error.code, absent.error.path]]).toEqual([
      true,
      ["forbidden", ["STOP-PAID"]],
    ]);
    expect([host.opened, host.imported, host.sent]).toEqual([
      ["close job", "open host", "close host"],
      [HOST_KEY],
      0,
    ]);
    expect(host.cells.map((c) => [c.id, c.gateRun])).toEqual(
      LV05_STEPS.map((s) => [`lv05/${s.id}/j1`, own]),
    );
    // A gate run reading another store binds no cell, and the entry starts nothing for it.
    expect(other.ok ? "ran" : [other.error.code, other.error.path]).toEqual([
      "host_unbound",
      ["gateRun"],
    ]);
    // The census: the HOST key, the job's keys and the steps' fake value, nowhere under the world's root.
    const fake = contracts.fakeCredential("anthropic-api-key", FAKE_SEED);
    const texts = { cells: JSON.stringify(host.cells) };
    const keys = [hostKey(), KEY, h.world.key, fake];
    expect(keys.map((k) => census(k, [f.w.root], texts))).toEqual([[], [], [], []]);
    // The fake value is apart from every key in use (seeds 95, 96, 97, 99, 101, 103, 125 to 138, 160, 172).
    const used = [95, 96, 99, 101, 103, 125, 127, 129, 131, 133, 138, 160].map((n) =>
      contracts.fakeCredential("anthropic-api-key", n),
    );
    used.push(STORE_VALUE(), contracts.fakeCredential("npm-token", 172));
    expect([used.filter((u) => u === fake).length, contracts.findCredentials(fake).length]).toEqual(
      [0, 1],
    );
  }, 240_000);
});

describe("HOST-05f (AC1)", () => {
  it("refuses the leaking participant credential_value with nothing written, finds only names in the job's plans, digests and compose events, and every planted control in a scratch copy", async () => {
    const c = await cellOf("HOST-05f");
    expect(pick(c, ["outcome", "why", "code", "rows", "unclaimed", "starts", "gateRun"])).toEqual({
      outcome: "observed",
      why: [],
      code: "credential_value",
      rows: [],
      unclaimed: ["REQ-KRN-213"],
      starts: 0,
      gateRun: "LV-01",
    });
    // REQ-KRN-213 is an exit row: no step reads a pass for it, or for any exit row.
    const cells = (await job()).host.cells;
    expect([
      EXIT_ROWS.includes("REQ-KRN-213"),
      cells.flatMap((x) => x.rows).filter((x) => EXIT_ROWS.includes(x)),
    ]).toEqual([true, []]);
    const pass = { plans: 1, digests: 7, events: 1 };
    expect(c.read).toEqual({
      codes: ["credential_value"],
      own: { read: pass, found: { plans: 0, digests: 0, events: 0 }, names: [], shaped: 0 },
      control: { read: pass, found: { plans: 1, digests: 1, events: 1 }, names: [], shaped: 2 },
    });
  }, 240_000);
});

describe("HOST-05g (AC2)", () => {
  it("refuses a definition's secret.use with no destination at admission, beside the public check's scope_invalid", async () => {
    const c = await cellOf("HOST-05g");
    expect(pick(c, ["outcome", "why", "record", "code", "reason", "starts", "read"])).toEqual({
      outcome: "observed",
      why: [],
      record: { by: "kernel", reason: "definition_invalid", cause: "policy" },
      code: "scope_invalid",
      reason: "the member destination is missing",
      starts: 1,
      // No `ledger.run.started` precedes the refusal (P8's question), and no grant is bound.
      read: {
        started: false,
        kinds: [
          "ledger.run.created",
          "compose.plan.bound",
          "kernel.strategy.bound",
          "ledger.run.refused",
        ],
      },
    });
  }, 240_000);
});

describe("REQ-SEC-409 (AC3)", () => {
  it("refuses the test command at the spawn guard with nothing run, for the bound secret and a credential-shaped value, the value in no record; the process-env arm not run", async () => {
    type Read = { ends: string[]; scan: { found: string[] }; end: string };
    const read = async (id: string) => {
      const c = await cellOf(id);
      const r = c.read as Read | undefined;
      const at = { ends: r?.ends, found: r?.scan.found, end: r?.end };
      return { ...pick(c, ["outcome", "why", "code", "starts", "na"]), ...at };
    };
    // The cell's own check holds the scan's reads and its control positive; no record holds the value.
    const arm = (code: string) => ({
      ...{ outcome: "observed", why: [], code, starts: 1 },
      ...{ ends: [`refused ${code}`], found: [], end: "ledger.run.failed" },
    });
    expect(await read("REQ-SEC-409/bound-secret")).toEqual(arm("secret_in_environment"));
    expect(await read("REQ-SEC-409/credential-pattern")).toEqual(
      arm("credential_pattern_in_environment"),
    );
    const p = await cellOf("REQ-SEC-409/process-env");
    expect([p.outcome, p.why, p.code, p.starts, String(p.na).startsWith("not-run: ")]).toEqual([
      "not-scorable",
      [],
      "feature_unavailable",
      0,
      true,
    ]);
  }, 240_000);
});
