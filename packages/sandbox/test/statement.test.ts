// T46 AC7 (REQ-ARCH-1203, REQ-ARCH-1005; SD-091; OQ-22): the support statement claims only platforms
// whose live legs passed. It lists macOS 14.4 arm64 (claimed once LV-03 passes), Linux as a declared
// unverified tier until LV-12, macOS 15, 26 and 27 as declared unverified, and Windows as refusing,
// its refusal unverified until LV-14 passes, an engine start failure included. Its claimed entries
// fill `RoundOneExit.platformsClaimed`; dispatch on a simulated Windows host refuses with a typed reason.
import { roundOneExit } from "@heniochos/testkit";
import {
  createSandbox,
  dispatchPlatform,
  platformsClaimed,
  supportStatement,
} from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import { CLOCK, RUN, fakeProvider, profile, recorder } from "./fakes.js";

const status = (s: ReturnType<typeof supportStatement>) =>
  Object.fromEntries(s.platforms.map((p) => [p.platform, p.status]));

describe("the C0 support statement (REQ-ARCH-1203)", () => {
  it("lists macOS 14.4 arm64 as the only claimed platform once LV-03 passes, Linux declared unverified and Windows refusing", () => {
    const s = supportStatement({ "LV-03": "passed" });
    expect(status(s)).toEqual({
      "macos-14.4-arm64": "claimed",
      "macos-15": "declared-unverified",
      "macos-26": "declared-unverified",
      "macos-27": "declared-unverified",
      linux: "declared-unverified",
      windows: "refusing",
    });
    expect(s.platforms.find((p) => p.platform === "windows")).toMatchObject({
      refusal: "os_unsupported",
      verification: "refusal-unverified",
    });
    expect(s.extensions).toBe("digest-only");
    const exit = roundOneExit([], platformsClaimed(s));
    expect(exit.ok && exit.value.platformsClaimed).toEqual(["macos-14.4-arm64"]);
  });

  it("claims nothing whose legs have not passed", () => {
    for (const lv03 of [undefined, "failed", "not-run"] as const) {
      const s = supportStatement(lv03 ? { "LV-03": lv03 } : {});
      expect(platformsClaimed(s)).toEqual([]);
      expect(status(s)["macos-14.4-arm64"]).toBe("pending");
    }
    expect(
      status(
        supportStatement({
          "LV-12": { outcome: "failed", image: "ubuntu24-20261101.360.1", mode: "partial" },
        }),
      ).linux,
    ).toBe("declared-unverified");
  });

  it("claims Linux in its measured mode on its recorded image only once LV-12 passes", () => {
    const s = supportStatement({
      "LV-03": "passed",
      "LV-12": { outcome: "passed", image: "ubuntu24-20261101.360.1", mode: "partial" },
    });
    expect(s.platforms.find((p) => p.platform.startsWith("linux"))).toEqual({
      platform: "linux-ubuntu24-20261101.360.1",
      status: "claimed",
      mode: "partial",
      legs: [{ leg: "LV-12", outcome: "passed" }],
    });
    const exit = roundOneExit([], platformsClaimed(s));
    expect(exit.ok && exit.value.platformsClaimed).toEqual([
      "macos-14.4-arm64",
      "linux-ubuntu24-20261101.360.1",
    ]);
  });

  it("records an engine start failure on the Windows runner as refusal unverified (OQ-22), and a passing LV-14 as verified", () => {
    const windows = (lv14: Parameters<typeof supportStatement>[0]) =>
      supportStatement(lv14).platforms.find((p) => p.platform === "windows");
    expect(windows({ "LV-14": "engine-start-failed" })).toEqual({
      platform: "windows",
      status: "refusing",
      refusal: "os_unsupported",
      verification: "refusal-unverified",
    });
    expect(windows({ "LV-14": "passed" })).toMatchObject({
      status: "refusing",
      verification: "refusal-verified",
    });
  });

  it("refuses sandboxed execution on a simulated Windows host with a typed reason, even with a backend at hand, and dispatches macOS and Linux to theirs", async () => {
    const mac = fakeProvider();
    const linux = fakeProvider();
    const win = dispatchPlatform({ os: "win32", arch: "x64" }, { macos: mac, linux });
    expect(win).toMatchObject({
      kind: "refused",
      code: "os_unsupported",
      path: ["platform", "os"],
    });
    expect(dispatchPlatform({ os: "darwin", arch: "arm64" }, { macos: mac, linux })).toEqual({
      backend: "macos",
      provider: mac,
    });
    expect(dispatchPlatform({ os: "linux", arch: "x64" }, { macos: mac, linux })).toEqual({
      backend: "linux",
      provider: linux,
    });
    const sandbox = createSandbox(
      { run: RUN },
      {
        record: recorder().record,
        macos: mac,
        linux,
        platform: () => ({ os: "win32", arch: "x64" }),
        clock: CLOCK,
      },
    );
    expect(await sandbox.admit(profile())).toMatchObject({
      kind: "refused",
      code: "os_unsupported",
    });
    expect([mac.calls, linux.calls]).toEqual([[], []]);
  });

  it("is frozen data", () => {
    const s = supportStatement();
    expect(
      Object.isFrozen(s) &&
        Object.isFrozen(s.platforms) &&
        s.platforms.every((p) => Object.isFrozen(p)),
    ).toBe(true);
  });
});
