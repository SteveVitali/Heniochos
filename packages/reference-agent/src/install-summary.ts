/**
 * The install summary (T95b; REQ-DX-332's C0 slice; U2:671). It shows what the composition and each
 * admission established, read from each run's committed records through the Session and from the
 * engine's health, never from the configuration:
 * - **the sandbox:** each placement's recorded probe report, or the refusal admission recorded on
 *   the run's terminal (a probe that does not enforce every dimension is refused before any probe
 *   record); before any admission, nothing is established;
 * - **the credential mode:** `brokered` as each model call records it, or `direct` only where the
 *   operator layer recorded on the run's `authority.grants.bound` names a handle;
 * - **the egress rules:** each rule of each preset the run's egress policies recorded, read back by
 *   its id and digest, and each `net.connect` grant the run bound, as a tunnel; beside them, each
 *   preset an install or a clone asks for. A rule's mode, and whether its methods are held, are the
 *   broker's (`egress.BROKER_ENFORCEMENT`), its issues `egress.checkEnforceability`'s. Only a route
 *   whose methods the broker holds and that permits GET and HEAD alone reads read-only: a tunnel
 *   never does;
 * - **the deployment's health,** beside the host's cell of the support statement.
 */
import {
  contracts,
  type contractsAuthority,
  type contractsEngine,
  egress,
  sandbox,
} from "@heniochos/sdk";
import type { EngineHealth } from "./flows.js";
import { type ProbeView, payloadOf, probesOf, recordsOf, listRuns } from "./conversation-view.js";

type Session = contractsEngine.EngineClient;
type Preset = contractsAuthority.EgressPreset;
type Rule = contractsAuthority.EgressRouteRule | contractsAuthority.EgressDestinationRule;
type PlatformCell = ReturnType<typeof sandbox.supportStatement>["platforms"][number];
/** A preset as `egress.policy.loaded` records it. */
type PresetRef = { readonly id: string; readonly digest: contracts.Digest };

/** One egress rule as the broker holds it. */
export interface EgressRow {
  /** The preset's id, or `grant` for a bound `net.connect` grant. */
  readonly preset: string;
  readonly rule: string;
  readonly mode: egress.EgressMode;
  /** The route's origin, or the tunnel's `host:port`. */
  readonly target: string;
  readonly methods: readonly string[];
  /**
   * True when the rule names methods and the broker holds methods in its mode: a route's, never a
   * tunnel's.
   */
  readonly methodsEnforced: boolean;
  readonly readOnly: boolean;
  /**
   * `egress.checkEnforceability`'s issues for the rule against the broker, each a typed refusal.
   */
  readonly issues: readonly egress.EgressIssue[];
}
/** A preset C0 does not serve, with the refusal its document's read answers. */
export interface PresetRefused {
  readonly preset: string;
  readonly refusal: contracts.Refusal;
}
/** What one run's admission established. */
export interface RunEnforcement {
  readonly run: contracts.RunRef;
  readonly probes: readonly ProbeView[];
  /** The refusal the run's terminal records: no enforcement was established. */
  readonly refused?: { readonly by: string; readonly reason: string; readonly cause: string };
  readonly credential: {
    readonly mode: "brokered" | "direct" | "none";
    readonly names?: readonly string[];
  };
  readonly egress: readonly (EgressRow | PresetRefused)[];
}
/**
 * What the summary is asked: its runs (every observable run by default) and the presets asked for.
 */
export interface InstallRequest {
  readonly runs?: readonly contracts.RunRef[];
  /**
   * The presets an install or a clone asks for, each by its versioned id or as a sealed document.
   */
  readonly presets?: readonly (string | Preset)[];
  /**
   * The host's cell in the support statement; `macos-14.4-arm64`, C0's one claimed host, by
   * default.
   */
  readonly platform?: string;
}
/** The install summary. */
export interface InstallSummary {
  readonly runs: readonly RunEnforcement[];
  readonly asked: readonly (EgressRow | PresetRefused)[];
  readonly health?: EngineHealth;
  readonly host?: PlatformCell;
}

const READ_ONLY = new Set(["GET", "HEAD"]);

/** One rule's row: its mode and methods as the broker holds them, and its enforceability issues. */
function rowOf(preset: string, rule: Rule): EgressRow {
  const isRoute = "upstream" in rule;
  const mode = isRoute ? "route" : rule.mode;
  const target = isRoute ? rule.upstream.origin : `${rule.match.host}:${rule.match.port}`;
  const methods = [...new Set((rule.http ?? []).flatMap((h) => h.methods))];
  const methodsEnforced = methods.length > 0 && egress.BROKER_ENFORCEMENT.modes[mode].methods;
  // The check reads a policy's rules only, so the one rule stands as its policy.
  const policy = { routes: isRoute ? [rule] : [], destinations: isRoute ? [] : [rule] };
  const issues = egress.checkEnforceability(
    policy as unknown as contractsAuthority.EgressPolicy,
    egress.BROKER_ENFORCEMENT,
  );
  const readOnly = methodsEnforced && methods.every((m) => READ_ONLY.has(m));
  return { preset, rule: rule.id, mode, target, methods, methodsEnforced, readOnly, issues };
}
/** Each rule of the preset a read gives, or its refusal. */
function presetRows(
  id: string,
  read: contracts.Result<Preset, contracts.Refusal>,
): (EgressRow | PresetRefused)[] {
  if (!read.ok) {
    return [{ preset: id, refusal: read.error }];
  }
  return [...read.value.routes, ...read.value.destinations].map((r) => rowOf(id, r));
}
/**
 * The egress rows `records` establish: their policies' presets, read back, and their tunnel grants.
 */
function egressOf(records: readonly contracts.EventEnvelope[]): (EgressRow | PresetRefused)[] {
  const loaded = records
    .filter((r) => r.kind === "egress.policy.loaded")
    .flatMap((r) => (r.payload as { readonly presets: readonly PresetRef[] }).presets);
  const presets = new Map(loaded.map((p) => [p.id, p.digest]));
  const { set } = payloadOf(records.find((r) => r.kind === "authority.grants.bound")) as {
    readonly set?: {
      readonly grants: readonly { readonly kind: string; readonly scope: object }[];
    };
  };
  const tunnels = (set?.grants ?? [])
    .filter((g) => g.kind === "net.connect")
    .map((g, n) => {
      // A `net.connect` grant's scope, as authority's capability vocabulary types it.
      const { host, port, protocol } = g.scope as contractsAuthority.EgressDestinationRule["match"];
      const match = { host, port, protocol };
      return rowOf("grant", {
        id: `net.connect-${n}`,
        from: {},
        match,
        verdict: "permit",
        mode: "tunnel",
      });
    });
  const read = [...presets].flatMap(([id, d]) => presetRows(id, egress.presetDocument(id, d)));
  return [...read, ...tunnels];
}
/** What `records`, the committed records of `run`, established. */
function enforcementOf(run: contracts.RunRef, records: readonly contracts.EventEnvelope[]) {
  const refused = records.find((r) => r.kind === "ledger.run.refused")?.payload as
    RunEnforcement["refused"] | undefined;
  const modes = records
    .filter((r) => r.kind === "model.call.requested")
    .map((r) => (r.payload as { readonly credentialMode?: string }).credentialMode);
  const { set } = payloadOf(records.find((r) => r.kind === "authority.grants.bound")) as {
    readonly set?: { readonly operator?: { readonly direct?: unknown } };
  };
  const direct = set?.operator?.direct;
  const names = Array.isArray(direct) ? direct.filter((n) => typeof n === "string") : [];
  let credential: RunEnforcement["credential"] = { mode: "none" };
  if (modes.includes("direct") && names.length > 0) {
    credential = { mode: "direct", names };
  } else if (modes.includes("brokered")) {
    credential = { mode: "brokered" };
  }

  return {
    run,
    probes: probesOf(records),
    ...(refused
      ? { refused: { by: refused.by, reason: refused.reason, cause: refused.cause } }
      : {}),
    credential,
    egress: egressOf(records),
  };
}

/**
 * The install summary over `request`'s runs, read through `session`, with the engine's `health`.
 * Answers the Session's refusal for a run the principal cannot observe.
 */
export async function installSummary(
  session: Session,
  request: InstallRequest = {},
  health?: EngineHealth,
): Promise<contracts.Result<InstallSummary, contracts.Refusal>> {
  const listed = request.runs ? contracts.ok(request.runs) : await listRuns(session);
  if (!listed.ok) {
    return listed;
  }
  const runs: RunEnforcement[] = [];
  for (const run of listed.value) {
    const records = await recordsOf(session, run);
    if (!records.ok) {
      return records;
    }
    runs.push(enforcementOf(run, records.value));
  }
  const asked = (request.presets ?? []).flatMap((p) =>
    typeof p === "string"
      ? presetRows(p, egress.presetDocument(p))
      : presetRows(p.id, contracts.ok(p)),
  );
  const platform = request.platform ?? "macos-14.4-arm64";
  const host = sandbox.supportStatement().platforms.find((p) => p.platform === platform);

  return contracts.ok(
    Object.freeze({ runs, asked, ...(health ? { health } : {}), ...(host ? { host } : {}) }),
  );
}

/** A row as a plain line. */
const rowLine = (row: EgressRow | PresetRefused) => {
  if ("refusal" in row) {
    return `  ${row.preset}: refused ${row.refusal.code}`;
  }
  const held = row.methodsEnforced ? "enforced" : "not enforced";
  const issues = row.issues.map((i) => `, refused ${i.code}`).join("");
  const access = row.readOnly ? ", read-only" : "";
  const methods = row.methods.join("/") || "none";
  return `  ${row.preset} ${row.rule}: ${row.mode} ${row.target}, methods ${methods} ${held}${access}${issues}`;
};
/** The summary as plain lines; the interactive rendering is T110's. */
export function installLines(summary: InstallSummary): readonly string[] {
  const { health, host } = summary;
  const state = health ? `${health.state}${health.reason ? ` (${health.reason})` : ""}` : "unread";
  return [
    `deployment: ${state}; host cell ${host?.platform ?? "unlisted"}: ${host?.status ?? "none"}`,
    ...(summary.runs.length === 0 ? ["nothing established yet: no run was admitted"] : []),
    ...summary.runs.flatMap((r) => [
      `run ${r.run.run}: credential ${r.credential.mode}`,
      ...(r.refused
        ? [`  refused by ${r.refused.by}: ${r.refused.reason}; no enforcement established`]
        : []),
      ...(r.refused === undefined && r.probes.length === 0 ? ["  nothing established yet"] : []),
      ...r.probes.map((p) => `  ${p.placement}: ${p.level} ${JSON.stringify(p.dimensions)}`),
      ...r.egress.map(rowLine),
    ]),
    ...summary.asked.map((row) => `asked:${rowLine(row)}`),
  ];
}
