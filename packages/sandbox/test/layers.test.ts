// T46 AC6 (REQ-SEC-107; SD-094): destination grants, writable-path grants, a broker network and
// weakening knobs come only from the operator or user layer. A repository layer that widens any of
// them is refused whole with `widening_layer` at the setting's path; one that tightens is applied, to
// the resolved settings and to the profile the backend is given.
import {
  PRESENCE_VERIFIER_NOT_ADMITTED,
  type SandboxProfile,
} from "@heniochos/contracts/authority";
import {
  type SandboxAdmission,
  type SettingsLayer,
  createSandbox,
  resolveSettings,
} from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import { CLOCK, PLATFORM, RUN, fakeProvider, profile, recorder } from "./fakes.js";

const repo = (settings: SettingsLayer["settings"]): SettingsLayer => ({
  scope: "repository",
  settings,
});

describe("narrow-only settings layers (REQ-SEC-107)", () => {
  it("refuses a repository layer that widens a destination, a writable path, the network or a weakening knob", () => {
    const widening = [
      [{ destinations: ["registry.example:443"] }, "destinations"],
      [{ writable: ["/fixture/elsewhere"] }, "writable"],
      [{ network: "broker" as const }, "network"],
      [{ weaken: ["network-direct" as const] }, "weaken"],
    ] as const;
    for (const [settings, key] of widening) {
      const r = resolveSettings([
        { scope: "user", settings: { destinations: ["api.example:443"] } },
        repo(settings),
      ]);
      expect(r.ok ? null : r.error).toMatchObject({
        kind: "refused",
        code: "widening_layer",
        path: ["layers", 1, "settings", key],
      });
    }
  });

  it("accepts the same grants from the operator and user layers, and refuses their weakening knobs at C0", () => {
    const r = resolveSettings([
      {
        scope: "user",
        settings: {
          destinations: ["api.example:443"],
          writable: ["/fixture/out"],
          network: "broker",
        },
      },
      { scope: "operator", settings: { destinations: ["registry.example:443"] } },
    ]);
    expect(r.ok && [r.value.network, r.value.destinations, r.value.writable]).toEqual([
      "broker",
      ["api.example:443", "registry.example:443"],
      ["/fixture/out"],
    ]);
    for (const scope of ["user", "operator"] as const) {
      expect(resolveSettings([{ scope, settings: { weaken: ["none"] } }])).toMatchObject({
        ok: false,
        error: { code: PRESENCE_VERIFIER_NOT_ADMITTED },
      });
    }
  });

  it("applies a repository layer's tightenings, whatever the layers' order", () => {
    const layers: SettingsLayer[] = [
      repo({
        network: "none",
        deny: { destinations: ["api.example:443"], writable: ["/fixture/out/private"] },
      }),
      {
        scope: "user",
        settings: {
          network: "broker",
          destinations: ["api.example:443", "cdn.example:443"],
          writable: ["/fixture/out/private", "/fixture/out/public"],
        },
      },
    ];
    for (const order of [layers, [...layers].reverse()]) {
      const r = resolveSettings(order);
      expect(
        r.ok && {
          network: r.value.network,
          destinations: r.value.destinations,
          writable: r.value.writable,
        },
      ).toEqual({
        network: "none",
        destinations: ["cdn.example:443"],
        writable: ["/fixture/out/public"],
      });
    }
  });

  it("narrows the profile the backend is given: a none network removes the broker, denied paths join the write denials, and both credential lists stay forbidden", async () => {
    const backend = fakeProvider();
    const sandbox = createSandbox(
      { run: RUN },
      { record: recorder().record, macos: backend, platform: () => PLATFORM, clock: CLOCK },
    );
    const broker = {
      ...profile(),
      net: { mode: "broker", endpoints: [{ kind: "loopback", host: "127.0.0.1", port: 7000 }] },
      fs: { write: { allow: [{ path: "/fixture/ws", match: "subtree" }], deny: [] }, forbid: [] },
    } as SandboxProfile;
    const a = (await sandbox.admit(broker, {
      layers: [repo({ network: "none", deny: { writable: ["/fixture/ws/.git"] } })],
    })) as SandboxAdmission;
    expect(a.profile.net).toEqual({ mode: "none" });
    expect(a.profile.fs?.write?.deny).toEqual([{ path: "/fixture/ws/.git", match: "subtree" }]);
    expect([...(a.profile.fs?.forbid ?? [])].sort()).toEqual([
      "heniochos/credential-files@1",
      "heniochos/credential-stores@1",
    ]);
    expect(backend.profiles.at(-1)).toEqual(a.profile);
  });

  it("refuses an unknown layer, an unknown setting or a malformed value, naming where", () => {
    expect(resolveSettings([{ scope: "project" as never, settings: {} }])).toMatchObject({
      ok: false,
      error: { code: "layer_unknown", path: ["layers", 0, "scope"] },
    });
    expect(resolveSettings([{ scope: "user", settings: { hooks: [] } as never }])).toMatchObject({
      ok: false,
      error: { code: "config_invalid" },
    });
    expect(
      resolveSettings([{ scope: "user", settings: { writable: ["relative/path"] } }]),
    ).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["layers", 0, "settings", "writable"] },
    });
    const none = resolveSettings([]);
    expect(none.ok && [none.value.network, none.value.destinations, none.value.writable]).toEqual([
      undefined,
      [],
      [],
    ]);
  });
});
