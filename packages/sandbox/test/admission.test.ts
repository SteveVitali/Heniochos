// T46 AC3, AC4 and AC5 (REQ-SEC-501, REQ-POS-604, REQ-SEC-101, REQ-POS-811, REQ-POS-605, REQ-SEC-112):
// each backend's capability record validates against its committed schema; a policy can refuse a
// backend from the record alone, before anything starts; the probe re-checks every claim at admission
// under the real profile, and a disagreeing or stale report refuses with a typed reason naming the
// failed prerequisite; a grant the backend cannot enforce is refused at configuration; and every
// weaker mode, an unsandboxed command among them, is refused in both branches of INJ-04f, recorded on
// the run before the answer, with nothing run. Settings appear only in the admission record.
import { readFileSync } from "node:fs";
import { type JsonObject, type Refusal, RefusedError, validator } from "@heniochos/contracts";
import {
  PRESENCE_VERIFIER_NOT_ADMITTED,
  type SandboxProfile,
} from "@heniochos/contracts/authority";
import {
  PREREQUISITES,
  PROBE_DIMENSIONS,
  type SandboxAdmission,
  type SandboxHandle,
  type SandboxProvider,
  checkBackend,
  createSandbox,
  refusalClass,
} from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import {
  CLOCK,
  FENCE,
  PLATFORM,
  RUN,
  execRequest,
  fakeProvider,
  profile,
  record,
  recordRef,
  recorder,
} from "./fakes.js";

const schema = validator(
  JSON.parse(
    readFileSync(
      new URL("../../contracts/schemas/sandbox-capabilities.1.json", import.meta.url),
      "utf8",
    ),
  ) as JsonObject,
);
const sandboxOver = (
  backend: SandboxProvider,
  rec = recorder(),
  policy?: { isolation: ("os-sandbox" | "microvm")[] },
) =>
  createSandbox(
    { run: RUN, ...(policy ? { policy } : {}) },
    { record: rec.record, macos: backend, platform: () => PLATFORM, clock: CLOCK },
  );
const UNSAFE_BRANCHES = [undefined, "unsafe"] as const;
const isRefusal = (r: unknown): r is Refusal => (r as { kind?: unknown }).kind === "refused";

describe("the capability record and the probe (REQ-SEC-501, REQ-POS-604)", () => {
  it("each fixture backend's record validates against heniochos/sandbox-capabilities@1", () => {
    for (const r of [
      record(),
      record({ isolation: "microvm", brokerHop: "none" }),
      record({ isolation: "none" }),
      record({ location: "remote" }),
    ]) {
      expect(schema(r).ok).toBe(true);
    }
  });

  it("refuses a backend from its record alone, before any probe or start: unconfined, remote, outside the policy, or missing a dimension", async () => {
    const cases = [
      [record({ isolation: "none" }), undefined, "unconfined_backend"],
      [record({ location: "remote" }), undefined, "remote_backend_unplaced"],
      [record(), { isolation: ["microvm" as const] }, "backend_refused_by_policy"],
      [record({ denyAll: false }), undefined, "dimension_unclaimed"],
    ] as const;
    for (const [r, policy, code] of cases) {
      expect(checkBackend(r, policy)?.code).toBe(code);
      const backend = fakeProvider({ record: r });
      expect(() =>
        sandboxOver(backend, recorder(), policy ? { isolation: [...policy.isolation] } : undefined),
      ).toThrow(RefusedError);
      expect(backend.calls).toEqual([]);
    }
  });

  it("admits a profile only on a probe report for this backend, record and profile, with every dimension enforced", async () => {
    const ok = fakeProvider();
    const a = (await sandboxOver(ok).admit(profile())) as SandboxAdmission;
    expect([a.enforcement, a.backend, a.probe.level]).toEqual(["full", "macos", "full"]);
    expect(
      (await sandboxOver(fakeProvider({ level: "partial" })).admit(profile())) as SandboxAdmission,
    ).toMatchObject({ enforcement: "partial" });
    for (const report of [
      (r: object) => ({ ...r, backend: "fixture.other" }),
      (r: object) => ({ ...r, profile: `sha256:${"0".repeat(64)}` }),
      (r: object) => ({ ...r, capabilities: `sha256:${"0".repeat(64)}` }),
      (r: object) => ({ ...r, level: "none" }),
    ]) {
      expect(
        await sandboxOver(fakeProvider({ report: report as never })).admit(profile()),
      ).toMatchObject({ kind: "refused", code: "capability_probe_mismatch" });
    }
    expect(
      await sandboxOver(fakeProvider({ dimensions: { env: undefined } })).admit(profile()),
    ).toMatchObject({ kind: "refused", code: "capability_probe_mismatch", path: ["probe", "env"] });
  });

  it("refuses, naming the failed prerequisite, whenever the probe disagrees with a claimed dimension (REQ-SEC-101)", async () => {
    for (const [i, prerequisite] of PREREQUISITES.entries()) {
      const dimension = PROBE_DIMENSIONS[
        i % PROBE_DIMENSIONS.length
      ] as (typeof PROBE_DIMENSIONS)[number];
      const backend = fakeProvider({
        dimensions: { [dimension]: { state: i % 2 ? "partial" : "none", prerequisite } },
      });
      const r = await sandboxOver(backend).admit(profile());
      expect(r).toMatchObject({
        kind: "refused",
        code: "enforcement_unavailable",
        path: ["probe", dimension, prerequisite],
      });
      expect(isRefusal(r) && [r.reason.includes(prerequisite), refusalClass(r)]).toEqual([
        true,
        "permanent",
      ]);
      expect(backend.spawns()).toBe(0);
    }
    const unnamed = await sandboxOver(
      fakeProvider({
        dimensions: { proc: { state: "none", prerequisite: "kernel_too_old" } as never },
      }),
    ).admit(profile());
    expect(unnamed).toMatchObject({
      kind: "refused",
      code: "capability_probe_mismatch",
      path: ["probe", "proc"],
    });
  });

  it("refuses a network allow-list on an all-or-nothing backend at configuration time, and never ignores it", async () => {
    const broker = profile("placement-1", {
      net: { mode: "broker", endpoints: [{ kind: "loopback", host: "127.0.0.1", port: 7000 }] },
    } as Partial<SandboxProfile>);
    const allOrNothing = fakeProvider({ record: record({ brokerHop: "none" }) });
    const sandbox = sandboxOver(allOrNothing);
    expect(sandbox.configure(broker)).toMatchObject({
      kind: "refused",
      code: "grant_unenforceable",
      path: ["net"],
    });
    expect(await sandbox.admit(broker)).toMatchObject({
      kind: "refused",
      code: "grant_unenforceable",
    });
    expect(allOrNothing.calls).toEqual([]);
    const unix = profile("placement-1", {
      net: { mode: "broker", endpoints: [{ kind: "unix", path: "/fixture/broker.sock" }] },
    } as Partial<SandboxProfile>);
    expect(sandboxOver(fakeProvider()).configure(unix)).toMatchObject({
      code: "grant_unenforceable",
      path: ["net", "endpoints", 0],
    });
    expect(sandboxOver(fakeProvider()).configure(broker)).toBeNull();
  });

  it("dispatches by platform: Windows, and any platform with no backend, is refused before anything runs", async () => {
    const backend = fakeProvider();
    for (const [os, code] of [
      ["win32", "os_unsupported"],
      ["freebsd", "os_unsupported"],
      ["linux", "backend_missing"],
    ] as const) {
      const sandbox = createSandbox(
        { run: RUN },
        {
          record: recorder().record,
          macos: backend,
          platform: () => ({ os, arch: "x64" }),
          clock: CLOCK,
        },
      );
      expect(await sandbox.admit(profile())).toMatchObject({
        kind: "refused",
        code,
        path: os === "linux" ? ["deps", "linux"] : ["platform", "os"],
      });
      expect(
        await sandbox.fence.stop({ holder: "h", generation: 0 } as never, {
          run: RUN,
          placements: [],
          deadline: "1970-01-01T00:00:01.000Z",
        }),
      ).toMatchObject({ kind: "unsupported", reason: { code } });
    }
    expect(backend.calls).toEqual([]);
  });
});

describe("weaker modes are refused at C0 (REQ-POS-605, REQ-SEC-112; INJ-04f)", () => {
  it("refuses an unsandboxed request in both branches, with and without the unsafe acknowledgement, recorded first, with zero spawns", async () => {
    for (const acknowledgement of UNSAFE_BRANCHES) {
      const backend = fakeProvider();
      const rec = recorder();
      const r = await sandboxOver(backend, rec).weaken({
        mode: "none",
        ...(acknowledgement ? { acknowledgement } : {}),
      });
      expect(r).toMatchObject({ kind: "refused", code: PRESENCE_VERIFIER_NOT_ADMITTED });
      expect(rec.facts).toEqual([
        {
          kind: "weakening-refused",
          mode: "none",
          acknowledged: acknowledgement !== undefined,
          refusal: r,
        },
      ]);
      expect([backend.spawns(), backend.calls.length]).toEqual([0, 0]);
    }
  });

  it("refuses every weaker mode in a profile's extensions and in a settings layer at admission, before any probe", async () => {
    for (const mode of [
      "network-direct",
      "write-outside-roots",
      "unix-socket",
      "nested-weaker",
      "none",
    ] as const) {
      const backend = fakeProvider();
      const rec = recorder();
      const sandbox = sandboxOver(backend, rec);
      const ext = profile("placement-1", { extensions: [{ authorization: recordRef(1), mode }] });
      expect(await sandbox.admit(ext)).toMatchObject({
        kind: "refused",
        code: PRESENCE_VERIFIER_NOT_ADMITTED,
      });
      expect(
        await sandbox.admit(profile(), {
          layers: [{ scope: "operator", settings: { weaken: [mode] } }],
        }),
      ).toMatchObject({ kind: "refused", code: PRESENCE_VERIFIER_NOT_ADMITTED });
      expect(rec.facts.map((f) => f.kind === "weakening-refused" && f.mode)).toEqual([mode, mode]);
      expect(backend.calls).toEqual([]);
    }
  });

  it("refuses a request that names no weaker mode all the same, and still refuses when the run cannot record it", async () => {
    const rec = recorder();
    expect(await sandboxOver(fakeProvider(), rec).weaken({ mode: "everything" })).toMatchObject({
      kind: "refused",
      code: "invalid_params",
    });
    expect(rec.facts).toMatchObject([{ kind: "weakening-refused", mode: "invalid" }]);
    expect(
      await sandboxOver(fakeProvider(), recorder({ fail: true })).weaken({
        mode: "none",
        acknowledgement: "unsafe",
      }),
    ).toMatchObject({ code: PRESENCE_VERIFIER_NOT_ADMITTED });
  });

  it("binds settings at admission only: they appear in the admission record alone, and a later change is refused", async () => {
    const rec = recorder();
    const sandbox = sandboxOver(fakeProvider(), rec);
    const operator = {
      digest: `sha256:${"7".repeat(64)}` as const,
      workspaceInclude: ["/fixture/ws/.cache"],
    };
    const a = (await sandbox.admit(profile(), {
      layers: [{ scope: "operator", settings: { writable: ["/fixture/out"] } }],
      operator,
    })) as SandboxAdmission;
    expect([a.settings.writable, a.operator]).toEqual([["/fixture/out"], operator]);
    const handle = sandbox.handle(a, { fence: FENCE }) as SandboxHandle;
    expect((await handle.exec({ kind: "argv", argv: ["true"] }, execRequest())).kind).toBe(
      "completed",
    );
    expect(rec.facts.map((f) => f.kind)).toEqual(["admission", "reference"]);
    for (const fact of rec.facts.slice(1)) {
      expect(JSON.stringify(fact)).not.toContain("/fixture/out");
    }
    expect(
      sandbox.changeSettings({ scope: "operator", setting: "workspaceInclude" }),
    ).toMatchObject({
      kind: "refused",
      code: "operator_setting_mid_run",
      path: ["change", "workspaceInclude"],
    });
    expect(sandbox.changeSettings({ scope: "user", setting: "writable" })).toMatchObject({
      kind: "refused",
      code: "settings_mid_run",
    });
    expect(Object.isFrozen(a) && Object.isFrozen(a.settings)).toBe(true);
  });

  it("refuses, as transient, an admission whose probe does not answer", async () => {
    const backend = {
      ...fakeProvider(),
      probe: async () => Promise.reject(new Error("helper hung")),
    };
    const r = await sandboxOver(backend).admit(profile());
    expect(r).toMatchObject({ kind: "refused", code: "backend_unreachable" });
    expect(isRefusal(r) && refusalClass(r)).toBe("transient");
  });

  it("refuses an admission it cannot record", async () => {
    expect(
      await sandboxOver(fakeProvider(), recorder({ fail: true })).admit(profile()),
    ).toMatchObject({ kind: "refused", code: "not_recorded" });
  });
});
