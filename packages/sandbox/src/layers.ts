/**
 * Narrow-only settings layers (SD-094; ADR-179; REQ-SEC-107; S1:519). Sandbox settings arrive in
 * operator, user and repository layers. Destination grants, writable-path grants, a broker network
 * and weakening knobs are accepted only from the operator or user layer; a repository layer may only
 * tighten: deny a destination or a writable path, or set the network to `none`. A widening rejects
 * the whole layer with T30's `widening_layer` and its path, and a weakening knob is refused at C0 in
 * every layer with T31's missing-verifier code. The resolved settings are bound at admission and
 * appear only in its record (OQ-07 #3); the tightenings narrow the admitted profile.
 */
import {
  type Digest,
  type Refusal,
  type Result,
  digest,
  err,
  ok,
  unwrap,
} from "@heniochos/contracts";
import {
  CREDENTIAL_LISTS,
  PRESENCE_VERIFIER_NOT_ADMITTED,
  type SandboxProfile,
  WEAKER_MODES,
} from "@heniochos/contracts/authority";
import { deepFreeze, refuse } from "./refusals.js";

export const SETTINGS_SCOPES = ["operator", "user", "repository"] as const;
/** One layer's settings, as data. */
export interface SettingsInput {
  readonly network?: "none" | "broker";
  readonly destinations?: readonly string[];
  readonly writable?: readonly string[];
  readonly weaken?: readonly (typeof WEAKER_MODES)[number][];
  readonly deny?: {
    readonly destinations?: readonly string[];
    readonly writable?: readonly string[];
  };
}
export interface SettingsLayer {
  readonly scope: (typeof SETTINGS_SCOPES)[number];
  readonly settings: SettingsInput;
}
/** The resolved settings: the network mode a layer set (absent when none did, so the profile governs), the grants left after every layer's denials, the denials, and the digest of all of it. Frozen. */
export interface SandboxSettings {
  readonly network?: "none" | "broker";
  readonly destinations: readonly string[];
  readonly writable: readonly string[];
  readonly denied: {
    readonly destinations: readonly string[];
    readonly writable: readonly string[];
  };
  readonly digest: Digest;
}

const KEYS = new Set(["network", "destinations", "writable", "weaken", "deny"]);
const DESTINATION = /^[A-Za-z0-9.-]{1,253}:[0-9]{1,5}$/u;
const absolute = (p: unknown): p is string =>
  typeof p === "string" &&
  p.startsWith("/") &&
  p.length > 1 &&
  p
    .slice(1)
    .split("/")
    .every((s) => s !== "" && s !== "." && s !== "..");
const list = (v: unknown, valid: (x: unknown) => boolean): string[] | null =>
  v === undefined
    ? []
    : Array.isArray(v) && v.every(valid)
      ? [...new Set(v as string[])].sort()
      : null;
const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Resolves the layers, in operator, user, repository precedence whatever their order; a refusal names the layer and the setting. */
export function resolveSettings(
  layers: readonly SettingsLayer[],
): Result<SandboxSettings, Refusal> {
  let network: "none" | "broker" | undefined;
  const granted = { destinations: new Set<string>(), writable: new Set<string>() };
  const denied = { destinations: new Set<string>(), writable: new Set<string>() };
  for (const [i, layer] of layers.entries()) {
    const at = (...p: string[]) => ["layers", i, ...p];
    if (!SETTINGS_SCOPES.includes(layer?.scope)) {
      return err(
        refuse("layer_unknown", "a settings layer is operator, user or repository", at("scope")),
      );
    }
    const s: unknown = layer.settings;
    if (!isPlain(s) || Object.keys(s).some((k) => !KEYS.has(k))) {
      return err(
        refuse(
          "config_invalid",
          "a settings layer holds network, destinations, writable, weaken and deny only",
          at("settings"),
        ),
      );
    }
    const repo = layer.scope === "repository";
    if (s.weaken !== undefined) {
      if (repo) {
        return err(
          refuse(
            "widening_layer",
            "a repository layer cannot carry a weakening knob",
            at("settings", "weaken"),
          ),
        );
      }
      const modes = list(s.weaken, (m) => (WEAKER_MODES as readonly unknown[]).includes(m));
      if (!modes) {
        return err(
          refuse(
            "config_invalid",
            "weaken names sandbox.weaker-mode@1 values",
            at("settings", "weaken"),
          ),
        );
      }
      if (modes.length) {
        return err(
          refuse(
            PRESENCE_VERIFIER_NOT_ADMITTED,
            "a weakening knob needs an admitted presence verifier, and C0 admits none",
            at("settings", "weaken"),
          ),
        );
      }
    }
    if (
      s.deny !== undefined &&
      (!isPlain(s.deny) ||
        Object.keys(s.deny).some((k) => k !== "destinations" && k !== "writable"))
    ) {
      return err(
        refuse(
          "config_invalid",
          "deny holds destinations and writable only",
          at("settings", "deny"),
        ),
      );
    }
    if (s.network !== undefined && s.network !== "none" && s.network !== "broker") {
      return err(
        refuse(
          "config_invalid",
          "the network setting is none or broker",
          at("settings", "network"),
        ),
      );
    }
    if (repo && s.network === "broker") {
      return err(
        refuse(
          "widening_layer",
          "a repository layer may set the network to none only",
          at("settings", "network"),
        ),
      );
    }
    for (const [key, valid] of [
      ["destinations", (x: unknown) => typeof x === "string" && DESTINATION.test(x)],
      ["writable", absolute],
    ] as const) {
      const grants = list(s[key], valid);
      const denies = list(isPlain(s.deny) ? s.deny[key] : undefined, valid);
      if (!grants || !denies) {
        return err(
          refuse("config_invalid", `${key} are host:port or absolute paths`, at("settings", key)),
        );
      }
      if (repo && grants.length) {
        return err(
          refuse("widening_layer", `a repository layer cannot grant ${key}`, at("settings", key)),
        );
      }
      grants.forEach((g) => granted[key].add(g));
      denies.forEach((d) => denied[key].add(d));
    }
    if (s.network === "none" || network === undefined) {
      network = (s.network as "none" | "broker" | undefined) ?? network;
    }
  }
  const keep = (key: "destinations" | "writable") =>
    [...granted[key]]
      .filter((g) => ![...denied[key]].some((d) => g === d || g.startsWith(`${d}/`)))
      .sort();
  const body = {
    ...(network ? { network } : {}),
    destinations: keep("destinations"),
    writable: keep("writable"),
    denied: {
      destinations: [...denied.destinations].sort(),
      writable: [...denied.writable].sort(),
    },
  };
  return ok(deepFreeze({ ...body, digest: unwrap(digest(body), "sandbox") }));
}

/**
 * The profile narrowed by the settings: a `none` network removes any broker, each denied writable
 * path joins the write denials, and both credential lists are forbidden, as in every profile. It
 * never adds a grant: granting is authority's compile (T49).
 */
export function narrowProfile(profile: SandboxProfile, settings: SandboxSettings): SandboxProfile {
  const fs = profile.fs ?? { forbid: [] };
  const write = fs.write && {
    allow: fs.write.allow,
    deny: [
      ...fs.write.deny,
      ...settings.denied.writable.map((path) => ({ path, match: "subtree" as const })),
    ],
  };
  const forbid = [...new Set([...fs.forbid, ...CREDENTIAL_LISTS])];
  return {
    ...profile,
    fs: { ...fs, ...(write ? { write } : {}), forbid },
    ...(settings.network === "none" && profile.net?.mode === "broker"
      ? { net: { mode: "none" as const } }
      : {}),
  };
}
