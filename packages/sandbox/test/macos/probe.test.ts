import "./no-network.js";
// T61 AC5 (REQ-SEC-110, REQ-ARCH-1104) and AC3's runtime half (REQ-POS-613, REQ-SEC-100) at the fixture
// layer. The probe runs a no-op under the real rendered profile on the named host and reports the
// enforcement level, the platform facts and the support entry's tier; T46's `createSandbox` dispatches
// macOS to the backend and records the admission, probe included, on the run before it answers. With the
// helper made unavailable, a restricted command is refused with a typed reason and nothing starts, and
// the backend warns at startup. Fake facts stand in only for releases and platforms this host is not.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Digest, RecordRef } from "@heniochos/contracts";
import { CUSTODY_TARGETS, PROBE_DIMENSIONS } from "@heniochos/contracts/compute";
import {
  type SandboxFact,
  capabilitiesDigest,
  createSandbox,
  profileDigest,
} from "@heniochos/sandbox";
import {
  MACOS_BACKEND_ID,
  MACOS_CAPABILITIES,
  type MacosFacts,
  type StartupWarning,
  macosFacts,
  spawnGuard,
  supportEntry,
} from "@heniochos/sandbox/macos";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  FENCE,
  PLACEMENT,
  RUN,
  type World,
  backend,
  dispose,
  outcome,
  placement,
  profileOf,
  request,
  world,
} from "./support.js";

let w: World;
beforeEach(() => {
  w = world();
});
afterEach(() => dispose(w));
const host = macosFacts();
const missing = () => ({ state: "missing" as const, reason: "the fixture helper is absent" });
const authorization = () => ({
  expiresAt: "2999-01-01T00:00:00.000Z",
  decision: { stream: { kind: "run", ref: RUN }, seq: 1, hash: `sha256:${"d".repeat(64)}` },
});

describe("the start-up probe and the support entry (AC5)", () => {
  it("reports full enforcement under the real profile, with the platform facts and the tier, for this record and profile", async () => {
    const b = backend(w).backend;
    const p = profileOf(w);
    const r = await b.probe(p);
    expect(r).toMatchObject({
      backend: MACOS_BACKEND_ID,
      capabilities: capabilitiesDigest(MACOS_CAPABILITIES),
      profile: profileDigest(p),
      level: "full",
    });
    for (const d of PROBE_DIMENSIONS) {
      expect(r.dimensions[d]).toEqual({ state: "enforced" });
    }
    const entry = supportEntry(host);
    expect(r.facts).toEqual({
      os: host.os,
      arch: host.arch,
      version: host.version ?? "unknown",
      build: host.build ?? "unknown",
      kernel: host.kernel,
      helper: "present",
      platform: entry.platform,
      tier: entry.status,
      probe: "noop-passed",
    });
    expect(Object.keys(r.custody ?? {}).sort()).toEqual([...CUSTODY_TARGETS].sort());
  });

  it("names macOS 14.4 on arm64, claimed only once LV-03 passed, and every other release a declared unverified tier", () => {
    const at = (version: string, arch = "arm64") => ({ os: "darwin", arch, version });
    expect(supportEntry(at("14.4"))).toEqual({
      platform: "macos-14.4-arm64",
      status: "pending",
      version: "14.4",
      legs: [],
    });
    expect(supportEntry(at("14.4"), { "LV-03": "passed" })).toEqual({
      platform: "macos-14.4-arm64",
      status: "claimed",
      version: "14.4",
      legs: [{ leg: "LV-03", outcome: "passed" }],
    });
    expect(supportEntry(at("14.4"), { "LV-03": "failed" })).toMatchObject({
      status: "pending",
      legs: [{ leg: "LV-03", outcome: "failed" }],
    });
    for (const [v, platform] of [
      ["15.2", "macos-15"],
      ["26.0", "macos-26"],
      ["27.1", "macos-27"],
      ["16.0", "macos-16"],
      ["13.6", "macos-13"],
    ] as const) {
      expect(supportEntry(at(v), { "LV-03": "passed" })).toEqual({
        platform,
        status: "declared-unverified",
        version: v,
        legs: [],
      });
    }
    expect(supportEntry(at("14.4", "x64"), { "LV-03": "passed" })).toMatchObject({
      platform: "macos-14",
      status: "declared-unverified",
    });
  });

  it("records an unlisted major as a declared unverified tier in the probe's facts", async () => {
    const r = await backend(
      w,
      {},
      { facts: (): MacosFacts => ({ ...host, version: "15.2" }) },
    ).backend.probe(profileOf(w));
    expect(r.facts).toMatchObject({
      version: "15.2",
      platform: "macos-15",
      tier: "declared-unverified",
    });
  });

  it("records the admission, with the probe's level and the platform facts, on the run through the core", async () => {
    const facts: SandboxFact[] = [];
    const record = async (f: SandboxFact) =>
      (facts.push(f),
      {
        stream: { kind: "run", ref: RUN },
        seq: facts.length,
        hash: `sha256:${"e".repeat(64)}` as Digest,
      }) as RecordRef;
    const b = backend(w).backend;
    const sandbox = createSandbox(
      { run: RUN },
      { record, macos: b, platform: () => host, guard: spawnGuard() },
    );
    const admission = await sandbox.admit(profileOf(w));
    if ("kind" in admission) {
      throw new Error(admission.code);
    }
    expect(facts[0]).toMatchObject({
      kind: "admission",
      admission: {
        backend: "macos",
        enforcement: "full",
        probe: {
          level: "full",
          facts: { version: host.version ?? "unknown", kernel: host.kernel },
        },
        platform: host,
      },
    });
    const h = sandbox.handle(admission, { fence: FENCE });
    if ("kind" in h) {
      throw new Error(h.code);
    }
    const r = await h.exec(
      { kind: "argv", argv: ["/usr/bin/true"] },
      request({ authorization: authorization() as never }),
    );
    expect((await outcome(r)).code).toBe(0);
    expect(facts.map((f) => f.kind)).toEqual(["admission", "reference"]);
    await h.close();
  });
});

describe("enforcement unavailable (AC3, runtime)", () => {
  it("warns at startup when the helper is missing, probes no enforcement, and the core refuses the admission", async () => {
    const warned: StartupWarning[] = [];
    const b = backend(w, {}, { helper: missing, warn: (x) => warned.push(x) }).backend;
    expect(warned).toEqual([
      { code: "helper_missing", message: expect.stringContaining("refused") as unknown },
    ]);
    expect(b.warnings).toEqual(warned);
    const r = await b.probe(profileOf(w));
    expect(r.level).toBe("none");
    for (const d of PROBE_DIMENSIONS) {
      expect(r.dimensions[d]).toEqual({ state: "none", prerequisite: "helper_missing" });
    }
    expect(Object.values(r.custody ?? {}).every((s) => s === "reachable")).toBe(true);
    const sandbox = createSandbox(
      { run: RUN },
      {
        record: async () =>
          ({
            stream: { kind: "run", ref: RUN },
            seq: 1,
            hash: `sha256:${"e".repeat(64)}`,
          }) as RecordRef,
        macos: b,
        platform: () => host,
      },
    );
    expect(await sandbox.admit(profileOf(w))).toMatchObject({
      kind: "refused",
      code: "enforcement_unavailable",
    });
  });

  it("refuses a restricted command with a typed reason, starting nothing, when the helper goes missing after admission", async () => {
    let helper: "present" | "missing" = "present";
    const b = backend(
      w,
      {},
      { helper: () => (helper === "present" ? { state: "present" } : missing()) },
    ).backend;
    const h = await placement(b, profileOf(w));
    const marker = join(w.ws, "ran.marker");
    helper = "missing";
    const r = await h.exec({ kind: "shell", script: `: > '${marker}'` }, request());
    expect(r).toMatchObject({ kind: "refused", code: "enforcement_unavailable" });
    expect(existsSync(marker)).toBe(false);
    helper = "present";
    expect(
      (await outcome(await h.exec({ kind: "shell", script: `: > '${marker}'` }, request()))).code,
    ).toBe(0);
    expect(existsSync(marker)).toBe(true);
  });

  it("probes os_unsupported and warns on a platform the backend does not serve", async () => {
    const warned: StartupWarning[] = [];
    const b = backend(
      w,
      {},
      {
        facts: () => ({ os: "linux", arch: "arm64", kernel: "6.8.0" }),
        warn: (x) => warned.push(x),
      },
    ).backend;
    expect(warned.map((x) => x.code)).toEqual(["os_unsupported"]);
    expect((await b.probe(profileOf(w))).dimensions.fsRead).toEqual({
      state: "none",
      prerequisite: "os_unsupported",
    });
  });

  it("refuses a stale holder generation and a malformed command before anything starts", async () => {
    const h = await placement(backend(w).backend, profileOf(w));
    expect(
      await h.exec(
        { kind: "argv", argv: ["/usr/bin/true"] },
        request({ fence: { ...FENCE, generation: 2 } }),
      ),
    ).toMatchObject({ code: "stale_fence" });
    expect(await h.exec({ kind: "argv", argv: [] } as never, request())).toMatchObject({
      code: "invalid_params",
    });
    expect(
      await h.exec({ kind: "argv", argv: ["/usr/bin/true"] }, request({ writeSet: "watch" })),
    ).toMatchObject({ code: "capability_unsupported" });
  });
});

describe("the placement's lifecycle", () => {
  it("records a digest-diff write set, resumes a placement by its reference, and lists the run's placements", async () => {
    const b = backend(w).backend;
    const h = await placement(b, profileOf(w));
    expect(
      (
        await outcome(
          await h.exec(
            { kind: "shell", script: `cd '${w.ws}' && echo old > gone.txt && echo x > mode.txt` },
            request(),
          ),
        )
      ).code,
    ).toBe(0);
    const r = await h.exec(
      {
        kind: "shell",
        script: `cd '${w.ws}' && echo new > made.txt && echo changed >> src/main.txt && rm gone.txt && chmod 600 mode.txt`,
      },
      request({ writeSet: "diff" }),
    );
    if (r.kind === "refused") {
      throw new Error(r.code);
    }
    expect(r.completion.writeSet).toEqual({
      method: "digest-diff",
      created: ["made.txt"],
      modified: ["src/main.txt"],
      deleted: ["gone.txt"],
      modeChanged: ["mode.txt"],
    });
    const refs = [];
    for await (const ref of b.list({ run: RUN })) {
      refs.push(ref);
    }
    expect(refs).toHaveLength(1);
    const resumed = await backend(w).backend.resume(refs[0] as never);
    if ("kind" in resumed) {
      throw new Error(resumed.code);
    }
    expect(resumed.placement).toBe(PLACEMENT);
    expect((await resumed.readFile("made.txt")).kind).toBe("read");
    expect(
      await backend(w).backend.resume({ ...(refs[0] as object), provider: "macos-other" } as never),
    ).toMatchObject({ code: "not_admitted" });
    expect(await b.deleteSnapshot("any")).toMatchObject({ code: "capability_unsupported" });
  });
});
