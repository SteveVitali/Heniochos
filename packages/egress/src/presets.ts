/**
 * The egress presets (SD-099; ADR-182; REQ-SEC-411, REQ-SEC-442, REQ-SEC-443; spec §7.2 Tiers with
 * Amendment 1's A-15 and D01; S4 §3.7, §4.3). Each preset is a versioned data document whose digest
 * is computed from its body. Repository and definition layers may only narrow a preset, by scope and
 * never by order (SD-094): drop a rule, lower its verdict, or keep fewer methods, paths and query keys;
 * a widening rejects the layer. Every value cites its recorded source in ADR-182.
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
import type {
  EgressDestinationRule,
  EgressHttpRules,
  EgressPreset,
  EgressRouteRule,
} from "@heniochos/contracts/authority";
import { pathAdmitted } from "./policy.js";
import { deepFreeze, refuse } from "./refusals.js";

export const EGRESS_PRESET_IDS = Object.freeze({
  none: "heniochos/egress-preset/none@1",
  anthropicMessages: "heniochos/egress-preset/model-provider/anthropic-messages@1",
  registryReadonly: "heniochos/egress-preset/registry-readonly@1",
  codeHostReadonly: "heniochos/egress-preset/code-host-readonly@1",
} as const);

type PresetBody = Omit<EgressPreset, "digest">;
const sealed = (body: PresetBody): EgressPreset =>
  deepFreeze({ ...body, digest: unwrap(digest(body), "egress") });

/** The Anthropic Messages route (S4:469): its origin, each method's exact paths, the `beta` query key and the `x-api-key` slot. */
const anthropic = (id: string): EgressRouteRule => ({
  id: "anthropic-messages",
  from: { preset: id },
  upstream: { origin: "https://api.anthropic.com", tls: "verify" },
  verdict: "permit",
  http: [
    {
      methods: ["POST"],
      paths: { exact: ["/v1/messages", "/v1/messages/count_tokens"] },
      query: { keys: ["beta"] },
    },
    { methods: ["GET"], paths: { exact: ["/v1/models"] }, query: { keys: ["beta"] } },
  ],
  credential: { slot: "x-api-key" },
});
/**
 * The npm registry, read-only (A-15, D01): GET and HEAD on the recorded package read forms only —
 * metadata, scoped metadata, scoped version metadata and both tarball forms — with no query and no
 * credential. Every other path, the registry's own endpoints and any credential-minting path among
 * them, is outside the forms and refused `path_not_allowed` (a structural exclusion; ADR-182).
 */
const npm = (id: string): EgressRouteRule => ({
  id: "npm-registry",
  from: { preset: id },
  upstream: { origin: "https://registry.npmjs.org", tls: "verify" },
  verdict: "permit",
  http: [
    {
      methods: ["GET", "HEAD"],
      paths: {
        templates: [
          "/{name}",
          "/{name}/-/{file}",
          "/@{scope}%2F{name}",
          "/@{scope}%2F{name}/{version}",
          "/@{scope}/{name}/-/{file}",
        ],
      },
      query: "none",
    },
  ],
});

/** The served preset documents, by id. `code-host-readonly` is not among them: it refuses at C0. */
export const EGRESS_PRESETS: Readonly<Record<string, EgressPreset>> = Object.freeze({
  [EGRESS_PRESET_IDS.none]: sealed({
    id: EGRESS_PRESET_IDS.none,
    version: 1,
    destinations: [],
    routes: [],
  }),
  [EGRESS_PRESET_IDS.anthropicMessages]: sealed({
    id: EGRESS_PRESET_IDS.anthropicMessages,
    version: 1,
    destinations: [],
    routes: [anthropic(EGRESS_PRESET_IDS.anthropicMessages)],
  }),
  [EGRESS_PRESET_IDS.registryReadonly]: sealed({
    id: EGRESS_PRESET_IDS.registryReadonly,
    version: 1,
    destinations: [],
    routes: [npm(EGRESS_PRESET_IDS.registryReadonly)],
  }),
});

/** A preset document by its versioned id, checked against a recorded digest when one is given. */
export function presetDocument(id: string, expected?: Digest): Result<EgressPreset, Refusal> {
  if (id === EGRESS_PRESET_IDS.codeHostReadonly) {
    return err(
      refuse(
        "feature_unavailable",
        "code-host-readonly refuses at C0 (Amendment 1, OQ-13); its rows are decided at round-1 exit (REQ-ARCH-1502 (5))",
        ["preset"],
      ),
    );
  }
  const doc = Object.hasOwn(EGRESS_PRESETS, id) ? EGRESS_PRESETS[id] : undefined;
  if (!doc) {
    return err(
      refuse("preset_unknown", "a preset is named by the exact versioned id of a served document", [
        "preset",
      ]),
    );
  }
  return expected === undefined || expected === doc.digest
    ? ok(doc)
    : err(
        refuse("digest_mismatch", "the preset's digest differs from the recorded one", ["digest"]),
      );
}

/** One layer's narrowing: per rule id, `null` to drop the rule, or a lower verdict and fewer HTTP rules. */
export interface PresetLayer {
  readonly scope: "repository" | "definition";
  readonly rules: Readonly<
    Record<
      string,
      null | { readonly verdict?: "ask" | "deny"; readonly http?: readonly EgressHttpRules[] }
    >
  >;
}

const RANK: Readonly<Record<string, number>> = { permit: 0, ask: 1, deny: 2 };
const subset = <T>(a: readonly T[] | undefined, b: readonly T[] | undefined) =>
  (a ?? []).every((x) => (b ?? []).includes(x));
/** Whether HTTP rules `inner` hold no request `outer` refuses: fewer methods, paths within, query keys within, a body bound no larger. */
function within(outer: EgressHttpRules, inner: EgressHttpRules): boolean {
  const q = (h: EgressHttpRules) =>
    h.query === "none" || h.query === undefined ? [] : h.query.keys;
  // An exact path may narrow any outer path form; a prefix only an outer prefix; a template only itself.
  const paths =
    (inner.paths.exact ?? []).every((p) => pathAdmitted(outer.paths, p)) &&
    (inner.paths.prefix ?? []).every((p) => pathAdmitted({ prefix: outer.paths.prefix ?? [] }, p));
  return (
    subset(inner.methods, outer.methods) &&
    paths &&
    subset(inner.paths.templates, outer.paths.templates) &&
    subset(q(inner), q(outer)) &&
    (outer.bodyBytes === undefined || (inner.bodyBytes ?? Infinity) <= outer.bodyBytes)
  );
}
const setWithin = (outer: readonly EgressHttpRules[], inner: readonly EgressHttpRules[]) =>
  inner.every((i) => outer.some((o) => within(o, i)));

/** Narrows a preset by repository and definition layers, whatever their order; a layer that widens is rejected whole (`widening_layer`). */
export function narrowPreset(
  preset: EgressPreset,
  layers: readonly PresetLayer[],
): Result<EgressPreset, Refusal> {
  const rules = new Map<string, EgressDestinationRule | EgressRouteRule>(
    [...preset.destinations, ...preset.routes].map((r) => [r.id, r]),
  );
  const removed = new Set<string>();
  const verdicts = new Map<string, string>();
  const http = new Map<string, (readonly EgressHttpRules[])[]>();
  for (const [i, layer] of layers.entries()) {
    const at = (...p: (string | number)[]) => ["layers", i, ...p];
    if (layer?.scope !== "repository" && layer?.scope !== "definition") {
      return err(
        refuse(
          "layer_unknown",
          "a preset is narrowed by repository and definition layers; operator and user layers grant through policy@1",
          at("scope"),
        ),
      );
    }
    for (const [id, n] of Object.entries(layer.rules ?? {})) {
      const base = rules.get(id);
      if (!base) {
        return err(
          refuse("widening_layer", "a layer cannot add a rule to a preset", at("rules", id)),
        );
      }
      if (n === null) {
        removed.add(id);
        continue;
      }
      if (Object.keys(n).some((k) => k !== "verdict" && k !== "http")) {
        return err(
          refuse(
            "config_invalid",
            "a narrowing holds a verdict and HTTP rules only",
            at("rules", id),
          ),
        );
      }
      if (n.verdict === "deny" && "upstream" in base) {
        return err(
          refuse(
            "config_invalid",
            "a layer drops a route with null; a route has no deny verdict",
            at("rules", id, "verdict"),
          ),
        );
      }
      if (n.verdict !== undefined && (RANK[n.verdict] ?? -1) < (RANK[base.verdict] ?? 3)) {
        return err(
          refuse(
            "widening_layer",
            "a layer may only lower a rule's verdict",
            at("rules", id, "verdict"),
          ),
        );
      }
      if (n.http !== undefined && !(base.http && setWithin(base.http, n.http))) {
        return err(
          refuse(
            "widening_layer",
            "a layer may only keep fewer methods, paths and query keys",
            at("rules", id, "http"),
          ),
        );
      }
      if (n.verdict && (RANK[n.verdict] ?? 0) > (RANK[verdicts.get(id) ?? base.verdict] ?? 0)) {
        verdicts.set(id, n.verdict);
      }
      if (n.http) {
        http.set(id, [...(http.get(id) ?? []), n.http]);
      }
    }
  }
  const narrowed = <R extends EgressDestinationRule | EgressRouteRule>(r: R): R | Refusal => {
    const sets = http.get(r.id) ?? [];
    const pick = sets.find((c) => sets.every((d) => setWithin(d, c)));
    if (sets.length && !pick) {
      return refuse(
        "config_invalid",
        "two layers narrow one rule's HTTP rules apart; one must hold within the other",
        ["rules", r.id, "http"],
      );
    }
    return { ...r, verdict: verdicts.get(r.id) ?? r.verdict, ...(pick ? { http: pick } : {}) };
  };
  const out = { destinations: [] as EgressDestinationRule[], routes: [] as EgressRouteRule[] };
  for (const [key, list] of [
    ["destinations", preset.destinations],
    ["routes", preset.routes],
  ] as const) {
    for (const r of list) {
      if (removed.has(r.id)) {
        continue;
      }
      const n = narrowed(r);
      if ("kind" in n) {
        return err(n);
      }
      (out[key] as (typeof n)[]).push(n);
    }
  }
  const { digest: from, narrowedFrom, ...rest } = preset;
  return ok(sealed({ ...rest, ...out, narrowedFrom: narrowedFrom ?? from }));
}
