// T85 AC2 (REQ-PLAT-300, REQ-PLAT-323, REQ-PLAT-325; SD-017): `validate` accepts the local profile over
// fake ports and returns located, typed issues for a missing role, an unset run or maintenance limit,
// a C1 limit, a listener and an unsupported target; a team-server, local-daemon, cloud-template or
// hosted profile is refused with a typed reason before any port is asked; and the default layout
// matches L5 §5.1's macOS row under a fake home in a per-test temporary root. Nothing here reads, lists
// or writes the real home directory.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Issue } from "@heniochos/contracts";
import {
  CUSTODY_MODES,
  type DeploymentRefusal,
  type DeploymentReport,
  createDeploymentSupervisor,
  defaultLayout,
} from "@heniochos/deployment";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fakeDeployment } from "./fakes.js";
import {
  LOCAL_PROFILE,
  MACOS_TABLE,
  REFUSED_TOPOLOGIES,
  localWith,
} from "./fixtures/profiles.fixture.js";

let root = "";
let home = "";
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "heniochos-t85-profile-"));
  home = join(root, "home", "fixture-user");
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const setUp = (platform = "darwin") => {
  const fake = fakeDeployment({ home, platform });
  return { fake, supervisor: createDeploymentSupervisor({ deployment: "local" }, fake.deps) };
};
const located = (r: DeploymentReport | DeploymentRefusal): string[] =>
  r.kind === "refused" ? r.issues.map((i: Issue) => `${i.code} ${i.path.join("/")}`) : [];

describe("validate over fake ports (AC2)", () => {
  it("accepts the local profile, asking each role's port only to check, and reports no path", async () => {
    const { fake, supervisor } = setUp();
    const report = await supervisor.validate(LOCAL_PROFILE);
    expect(report).toEqual({
      kind: "valid",
      deployment: "local",
      topology: "local",
      platform: "darwin",
      profileDigest: expect.stringMatching(/^sha256:[0-9a-f]{64}$/u) as string,
      roleVersions: { custody: "1.0.0-custody", store: "1.0.0-store", engine: "1.0.0-engine" },
      limits: { activeRuns: 4, gcBatch: 256 },
    });
    expect(fake.log).toEqual(["custody.check", "store.check", "engine.check"]);
    expect(JSON.stringify(report)).not.toContain(home);
    expect(supervisor.status().state).toBe("idle");
  });

  it.each([
    [
      "a missing custody role",
      (p: Record<string, unknown>) => delete (p.roles as Record<string, unknown>).custody,
      ["role_missing roles/custody"],
    ],
    [
      "a missing engine role",
      (p: Record<string, unknown>) => delete (p.roles as Record<string, unknown>).engine,
      ["role_missing roles/engine"],
    ],
    [
      "an unset run limit",
      (p: Record<string, unknown>) => delete (p.limits as Record<string, unknown>).activeRuns,
      ["limit_unset limits/activeRuns"],
    ],
    [
      "an unset maintenance limit",
      (p: Record<string, unknown>) => delete (p.limits as Record<string, unknown>).gcBatch,
      ["limit_unset limits/gcBatch"],
    ],
    [
      "a C1 upload limit",
      (p: Record<string, unknown>) => Object.assign(p.limits as object, { uploadBytes: 1024 }),
      ["limit_unavailable limits/uploadBytes"],
    ],
    [
      "a C1 client-queue limit",
      (p: Record<string, unknown>) => Object.assign(p.limits as object, { clientQueueBytes: 1024 }),
      ["limit_unavailable limits/clientQueueBytes"],
    ],
    [
      "a Windows target",
      (p: Record<string, unknown>) => Object.assign(p, { target: { platform: "win32" } }),
      ["target_unsupported target/platform"],
    ],
    [
      "a listener",
      (p: Record<string, unknown>) => Object.assign(p, { listen: "local-socket" }),
      ["listener_unavailable listen"],
    ],
    [
      "an unknown topology",
      (p: Record<string, unknown>) => Object.assign(p, { topology: "mesh" }),
      ["topology_unknown topology"],
    ],
  ])("refuses %s with a located, typed issue", async (_name, edit, expected) => {
    const { fake, supervisor } = setUp();
    const result = await supervisor.validate(localWith(edit));
    expect(result).toMatchObject({ kind: "refused", code: "profile_invalid" });
    expect(located(result)).toEqual(expected);
    expect(fake.log.filter((l) => l.endsWith(".start"))).toEqual([]);
  });

  it("locates a role port's own issue under its role, and a schema issue at its member", async () => {
    const { fake, supervisor } = setUp();
    fake.checks.store = {
      kind: "issues",
      issues: [{ code: "store_kind_unadmitted", path: ["kind"], message: "not an admitted store" }],
    };
    expect(located(await supervisor.validate(LOCAL_PROFILE))).toEqual([
      "store_kind_unadmitted roles/store/kind",
    ]);
    const zero = await supervisor.validate(
      localWith((p) => Object.assign(p.limits as object, { activeRuns: 0 })),
    );
    expect(zero).toMatchObject({ kind: "refused", code: "profile_invalid" });
    expect(located(zero).map((l) => l.split(" ")[1])).toEqual(["limits/activeRuns"]);
  });

  it("refuses a profile for another platform than the host's", async () => {
    const { supervisor } = setUp("linux");
    expect(located(await supervisor.validate(LOCAL_PROFILE))).toEqual([
      "target_mismatch target/platform",
    ]);
  });

  it.each(REFUSED_TOPOLOGIES)(
    "refuses the %s topology with a typed reason, asking no port",
    async (topology, code) => {
      const { fake, supervisor } = setUp();
      const result = await supervisor.validate(
        localWith((p) => Object.assign(p, { topology, listen: { tls: true } })),
      );
      expect(result).toMatchObject({ kind: "refused", code, issues: [] });
      expect((result as DeploymentRefusal).reason.length).toBeGreaterThan(0);
      expect(
        await supervisor.start(localWith((p) => Object.assign(p, { topology }))),
      ).toMatchObject({ code });
      expect(fake.log).toEqual([]);
    },
  );
});

describe("the home and data-root layout (AC2; L5 §5.1)", () => {
  it.each(["darwin", "linux"])(
    "gives L5 §5.1's home-relative paths on %s, from the injected home only",
    (platform) => {
      const layout = defaultLayout({ platform, home });
      expect(layout.ok).toBe(true);
      const expected = Object.fromEntries(
        Object.entries(MACOS_TABLE).map(([k, rel]) => [k, `${home}/${rel}`]),
      );
      expect(layout.ok ? layout.value : null).toEqual(expected);
      expect(CUSTODY_MODES).toEqual({ custodyRoot: 0o700, kekFile: 0o600 });
    },
  );

  it.each([
    ["win32", "/fixture-home", "target_unsupported"],
    ["darwin", "relative/home", "home_invalid"],
    ["darwin", "/a/../b", "home_invalid"],
    ["darwin", "/a//b", "home_invalid"],
    ["darwin", "/", "home_invalid"],
  ])("refuses platform %s with home %s as %s", (platform, fakeHome, code) => {
    const layout = defaultLayout({ platform, home: fakeHome });
    expect(layout.ok ? null : layout.error.code).toBe(code);
  });
});
