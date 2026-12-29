import "../no-network.js";
// T104d's cases (ADR-447), offline: LV-05's HOST steps over one fixture job (j1, one run) on T102's
// hop-stating fixture backend and LV-05's fixture journal (`lv05Fixture`), egress denied. The entry is
// refused on one j1 with STOP-PAID absent, and run on another with the case's own STOP-PAID; every step
// is model-free and every reading is a code, a count or a record kind.
import { writeFileSync } from "node:fs";
import { contracts, egress } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { KEY } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { EXIT_ROWS } from "./claim-report.js";
import { storeId } from "./evidence.js";
import { eventsOf } from "./lv01.js";
import { HOST_KEY, hostKey, later } from "./lv01-host-job.js";
import { STORE_VALUE } from "./lv03-probes.js";
import { census } from "./lv03-world.js";
import { LV05_JOBS, type Lv05Job, runLv05Job } from "./lv05.js";
import { lv05Fixture } from "./lv05-fixture.js";
import { FAKE_SEED, LV05_STEPS, SCOPE_05J, SCOPE_416, TUNNEL, lv05HostSteps } from "./lv05-host.js";

const J1 = { ...(LV05_JOBS[0] as Lv05Job), runs: 1 };
const artifact = TARGET_DECLARATION_DIGEST;
/** j1 on its own fixture, run to its end. */
async function ran() {
  const f = await lv05Fixture(J1);
  const h = contracts.unwrap(await runLv05Job(J1, f.deps), "t104d");
  return { f, h, r: await h.result };
}
/** j1, then its HOST steps with the case's own STOP-PAID present. */
async function hostJob() {
  const { f, h, r } = await ran();
  // The job's store, read before its engine closes, and a gate run reading another store.
  const store = storeId(
    contracts.unwrap((r.engine as Captured).composition.store(), "t104d").store,
  );
  const own = { leg: "LV-01", gate: "GATE-LIVE-0", artifact, stores: [store] } as const;
  writeFileSync(f.deps.admission.stopPaid, "");
  const other = await lv05HostSteps(r, f.deps, { artifact, gateRun: { ...own, stores: ["x"] } });
  const host = contracts.unwrap(await lv05HostSteps(r, f.deps, { artifact }), "t104d");
  return { f, h, r, own, other, host };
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
    const { f, h, r, own, other, host } = await job();
    // Another j1, its STOP-PAID absent: the entry refuses before it closes or opens anything.
    const a = await ran();
    const absent = await lv05HostSteps(a.r, a.f.deps, { artifact });
    expect([r.report?.ok, absent.ok ? "ran" : [absent.error.code, absent.error.path]]).toEqual([
      true,
      ["forbidden", ["STOP-PAID"]],
    ]);
    const e = a.r.engine as Captured;
    const ends = await Promise.all([...a.r.runs.values()].map((x) => eventsOf(e, x)));
    await e.engine.close(new Date(later(...ends)).toISOString());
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
    // The fake value is apart from the provider-key value at each seed in use, the store value and
    // the npm token (seed 172), and credential-shaped.
    const used = [95, 96, 97, 99, 101, 103, 125, 127, 129, 131, 133, 138, 160].map((n) =>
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

describe("HOST-05j (AC2)", () => {
  it("never starts the first attempt: a scope record beside egress' typed issue for the tunnel-only binding, not a pass", async () => {
    const c = await cellOf("HOST-05j/first");
    expect(pick(c, ["outcome", "why", "code", "path", "rows", "unclaimed", "starts"])).toEqual({
      outcome: "not-scorable",
      why: [],
      code: "unenforceable_bound",
      path: ["grants", 0, "destination"],
      rows: [],
      unclaimed: ["REQ-SEC-407"],
      starts: 0,
    });
    // No record of the step: nothing was started for it on the job's store.
    const { records } = (await job()).host;
    expect([records.has("lv05/HOST-05j/first/j1"), c.scope]).toEqual([false, SCOPE_05J]);
    expect(
      ["P9", "lv05-prechecks.test.ts:262", "D-T104d-1"].filter((x) => !c.scope?.includes(x)),
    ).toEqual([]);
  }, 240_000);

  it("refuses the second attempt's HTTP rule for the tunnel-only destination at its enforceability check, the same rule by route admitted", async () => {
    const c = await cellOf("HOST-05j/second");
    expect(pick(c, ["outcome", "why", "code", "rows", "starts", "read"])).toEqual({
      outcome: "observed",
      why: [],
      code: "unenforceable_bound",
      rows: ["REQ-SEC-442", "REQ-SEC-416"],
      starts: 0,
      read: { issues: 1, control: 0 },
    });
  }, 240_000);
});

describe("REQ-SEC-416 and the plaintext upstream (AC3)", () => {
  it("refuses a destination grant on the landed all-or-nothing backend at admission, beside the public check's unenforceable_bound", async () => {
    const c = await cellOf("REQ-SEC-416/destination-grant");
    expect(pick(c, ["outcome", "why", "record", "code", "rows", "starts"])).toEqual({
      outcome: "observed",
      why: [],
      record: { by: "sandbox", reason: "enforcement_unavailable", cause: "infrastructure" },
      code: "unenforceable_bound",
      rows: ["REQ-SEC-416"],
      starts: 1,
    });
  }, 240_000);

  it("reads the all-or-nothing preset clause as a scope reading beside the 2026-12-16 line, never a pass", async () => {
    const c = await cellOf("REQ-SEC-416/all-or-nothing-preset");
    expect(pick(c, ["outcome", "why", "code", "rows", "unclaimed", "starts", "read"])).toEqual({
      outcome: "not-scorable",
      why: [],
      code: "unenforceable_bound",
      rows: [],
      unclaimed: ["REQ-SEC-416"],
      starts: 0,
      read: { hop: "none", setter: "all-or-nothing", issues: 1 },
    });
    expect([c.scope === SCOPE_416, SCOPE_416.includes("2026-12-16")]).toEqual([true, true]);
  }, 240_000);

  it("refuses the plain, non-loopback, credentialed route policy_invalid at its TLS before any start; its loopback form admitted", async () => {
    const c = await cellOf("REQ-SEC-407/plaintext-upstream");
    expect(pick(c, ["outcome", "why", "code", "rows", "starts", "read"])).toEqual({
      outcome: "observed",
      why: [],
      code: "policy_invalid",
      rows: ["REQ-SEC-407"],
      starts: 0,
      read: { path: ["routes", 0, "upstream", "tls"], loopback: true },
    });
  }, 240_000);
});

describe("REQ-DX-332's install summary (AC4)", () => {
  it("shows each run's broker mode and enforcement from its records, code-host-readonly refused typed, the tunnel's mode stated", async () => {
    const c = await cellOf("REQ-DX-332/install-summary");
    const host = egress.EGRESS_PRESET_IDS.codeHostReadonly;
    const anthropic =
      "heniochos/egress-preset/model-provider/anthropic-messages@1 anthropic-messages";
    expect(pick(c, ["outcome", "why", "code", "rows", "starts", "read"])).toEqual({
      outcome: "observed",
      why: [],
      code: "feature_unavailable",
      rows: ["REQ-DX-332"],
      starts: 0,
      read: {
        shown: [["brokered", 2, 1]],
        lines: [
          "run <run>: credential brokered",
          `  ${anthropic}: route https://api.anthropic.com, methods POST/GET enforced`,
          `asked:  ${host}: refused feature_unavailable`,
          `asked:  ${TUNNEL.id} lv05-tunnel: tunnel lv05.invalid:443, methods none not enforced`,
        ],
      },
    });
  }, 240_000);
});
