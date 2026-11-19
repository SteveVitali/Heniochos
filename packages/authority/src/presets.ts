/**
 * The presets and the three axes (SD-116; REQ-POS-612, REQ-SEC-238, -600, -604, -605, -607, -623;
 * S3 §8, S7 §3.3; ADR-206). The presets are `authority` part data, each a `heniochos/grant-preset@1`
 * document with the digest of its body, and each sets exactly one axis:
 * - the sandbox policy (what is technically possible): `read-only@1` and `coding@1`, the confined
 *   workspace-write preset, with the fs grants and forbids, opaque exec in the box or not, and the
 *   credential lists the sandbox expands;
 * - the approval policy (when to ask): the mediation mode, of which `unattended@1` is the overlay;
 * - the standing rules (argv-prefix allow, prompt, forbid): `readonly-commands@1`, a `routine` permit
 *   over the read-only command forms of `READONLY_COMMAND_FORMS` (Amendment 1, A-14).
 *
 * The protected-path floor is `floor@1`'s, bound under every preset; no preset lifts it. A mode
 * selection keeps the sandbox preset, the mediation mode and the finite execution profile as separate
 * fields, refuses a blanket full or auto-approve mode, and refuses a long-HITL wait with SD-199's value
 * through the injected check, relaxing no default. An unattended run, or a background child, asks only
 * through a separately admitted mediation contract for that class; without one, every ask denies.
 */
import { type Refusal, type Result, digest, err, ok, refusal, unwrap } from "@heniochos/contracts";
import {
  APPROVAL_CLASSES,
  CREDENTIAL_LISTS,
  type CapabilityRequirement,
  type DecisionContext,
  type GrantPreset,
  PRESENCE_VERIFIER_NOT_ADMITTED,
  READONLY_COMMAND_FORMS,
} from "@heniochos/contracts/authority";
import { LONG_HITL_REFUSAL, type LongHitlRefusal } from "@heniochos/contracts/run";
import type { CompiledAuthority } from "./compile.js";
import type { ApprovalClass, GrantMode } from "./policy.js";
import { normalizeCapability } from "./scopes.js";

const ALL = { include: ["/**"], except: [] as string[] };
const WRITES = ["create", "modify", "delete"] as const;
/** K3:1244: a `shell` call's `command` runs under `/bin/sh -c` inside the sandbox, so opaque exec is that program's. */
const SHELL = "/bin/sh";
const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    for (const k of Reflect.ownKeys(v)) {
      freeze((v as Record<string | symbol, unknown>)[k]);
    }
    Object.freeze(v);
  }
  return v;
};
const seal = (body: Omit<GrantPreset, "digest">): GrantPreset =>
  freeze({ ...body, digest: unwrap(digest(body), "authority") } as GrantPreset);
const readWorkspace = {
  id: "read-workspace",
  kind: "fs.read",
  scope: { paths: ALL },
  mode: "permit",
  approvalClass: "routine",
  workspace: true,
} as const;

/** The shipped presets by exact id (S3 §8, S7 §3.3). `find`'s form is not permitted: a prefix permit holds every later word, so it cannot exclude `-exec` and `-delete` (ADR-206). */
export const GRANT_PRESETS: Readonly<Record<string, GrantPreset>> = freeze({
  "heniochos/preset/read-only@1": seal({
    id: "heniochos/preset/read-only@1",
    axis: "sandbox",
    grants: [readWorkspace],
    forbid: [
      ...WRITES.map(
        (mode) =>
          ({
            id: `no-write-${mode}`,
            kind: "fs.write",
            scope: { paths: ALL, mode },
            workspace: false,
          }) as const,
      ),
      {
        id: "no-opaque-exec",
        kind: "exec",
        scope: { program: SHELL, commands: "opaque", cwd: ALL, network: "proxy", pty: true },
        workspace: false,
      },
    ],
    lists: [...CREDENTIAL_LISTS],
  }),
  "heniochos/preset/coding@1": seal({
    id: "heniochos/preset/coding@1",
    axis: "sandbox",
    grants: [
      readWorkspace,
      ...WRITES.map(
        (mode) =>
          ({
            id: `write-workspace-${mode}`,
            kind: "fs.write",
            scope: { paths: ALL, mode },
            mode: "permit",
            approvalClass: "principal",
            workspace: true,
          }) as const,
      ),
      {
        id: "exec-opaque",
        kind: "exec",
        scope: { program: SHELL, commands: "opaque", cwd: ALL, network: "none", pty: false },
        mode: "permit",
        workspace: true,
      },
    ],
    forbid: [],
    lists: [...CREDENTIAL_LISTS],
    residual: "writable-workspace",
  }),
  "heniochos/preset/unattended@1": seal({
    id: "heniochos/preset/unattended@1",
    axis: "mediation",
    grants: [],
    forbid: [],
    lists: [],
    mode: "unattended",
  }),
  "heniochos/preset/readonly-commands@1": seal({
    id: "heniochos/preset/readonly-commands@1",
    axis: "rules",
    grants: READONLY_COMMAND_FORMS.filter((f) => f.without === undefined).map(
      (f) =>
        ({
          id: f.argv.join("-"),
          kind: "exec",
          scope: {
            program: f.argv[0] as string,
            commands: [f.argv.map((w) => [w])],
            cwd: ALL,
            network: "none",
            pty: false,
          },
          mode: "permit",
          approvalClass: "routine",
          workspace: true,
        }) as const,
    ),
    forbid: [],
    lists: [],
  }),
});
export const SANDBOX_PRESETS = [
  "heniochos/preset/read-only@1",
  "heniochos/preset/coding@1",
] as const;
/** S7 §3.3's C0 default: the confined workspace-write preset. A composition selects it; `authority` never applies it unasked. */
export const C0_DEFAULT_PRESET = "heniochos/preset/coding@1";
export const MEDIATION_MODES = ["attended", "unattended"] as const;
/** S7 §3.3's blanket modes: never a shipped preset, at any tier. */
export const BLANKET_MODES = ["full", "auto-approve"] as const;
const PRESET_ID = /^heniochos\/preset\/[a-z][a-z0-9-]{0,63}@[1-9][0-9]{0,8}$/u;
const PROFILE_ID = /^[a-z][a-z0-9-]{0,63}@[1-9][0-9]{0,8}$/u;
const UNATTENDED = "heniochos/preset/unattended@1";

/** A preset's grants and forbids rebased onto the run's writable roots, each with its rule id, and whether an overlay makes the run unattended. */
export interface PresetExpansion {
  readonly grants: readonly {
    readonly capability: CapabilityRequirement;
    readonly mode: GrantMode;
    readonly approvalClass?: ApprovalClass;
    readonly ruleId: string;
    readonly preset: GrantPreset;
  }[];
  readonly forbids: readonly {
    readonly capability: CapabilityRequirement;
    readonly ruleId: string;
    readonly preset: GrantPreset;
  }[];
  readonly unattended: boolean;
}
type Paths = { readonly include: readonly string[]; readonly except: readonly string[] };
const rebase = (p: Paths, roots: readonly string[]): Paths => ({
  include: roots.flatMap((r) => p.include.map((x) => `${r === "/" ? "" : r}${x}`)),
  except: roots.flatMap((r) => p.except.map((x) => `${r === "/" ? "" : r}${x}`)),
});

/** Expands `ids` in order onto `roots`. An id that is not an exact shipped preset refuses `preset_unknown`: nothing is substituted for it (S7 §3.4). A workspace entry with no root expands to nothing. */
export function expandPresets(
  ids: readonly string[],
  roots: readonly string[],
): Result<PresetExpansion, Refusal> {
  const grants: PresetExpansion["grants"][number][] = [];
  const forbids: PresetExpansion["forbids"][number][] = [];
  let unattended = false;
  for (const [i, id] of ids.entries()) {
    const preset = Object.hasOwn(GRANT_PRESETS, id) ? GRANT_PRESETS[id] : undefined;
    if (!preset) {
      return err(
        refusal(
          "preset_unknown",
          "a preset is named by the exact id of a shipped preset; none is substituted",
          [i],
        ),
      );
    }
    if (preset.mode === "unattended") {
      unattended = true;
    }
    for (const [field, entries] of [
      ["grants", preset.grants],
      ["forbid", preset.forbid],
    ] as const) {
      for (const e of entries as readonly (
        GrantPreset["grants"][number] | GrantPreset["forbid"][number]
      )[]) {
        if (e.workspace && roots.length === 0) {
          continue;
        }
        const s = e.scope as Record<string, unknown>;
        const scope = e.workspace
          ? Object.fromEntries(
              Object.entries(s).map(([k, v]) => [
                k,
                k === "paths" || k === "cwd" ? rebase(v as Paths, roots) : v,
              ]),
            )
          : s;
        const c = normalizeCapability({ kind: e.kind, scope });
        if (!c.ok) {
          return err(
            refusal(c.error.code, `preset ${id}'s entry ${e.id} does not expand onto these roots`, [
              i,
              field,
              e.id,
            ]),
          );
        }
        const ruleId = `${id}/${e.id}`;
        if (field === "forbid") {
          forbids.push({ capability: c.value, ruleId, preset });
        } else {
          const g = e as GrantPreset["grants"][number];
          grants.push({
            capability: c.value,
            mode: g.mode,
            ...(g.approvalClass ? { approvalClass: g.approvalClass } : {}),
            ruleId,
            preset,
          });
        }
      }
    }
  }
  return ok({ grants, forbids, unattended });
}

/** SD-199's check over the run's resolved execution envelope (`ledger`'s `longHitl` with the policy bound), which the composition injects. */
export type HitlCheck = (request: {
  readonly profile?: string;
  readonly waitMs?: number;
}) => Result<{ readonly earliest: LongHitlRefusal["earliest"] }, LongHitlRefusal>;
/** A run's start request for its mode: the three values REQ-SEC-600 keeps apart, the standing-rule presets, and any approval wait it asks for. */
export interface ModeRequest {
  readonly preset: string;
  readonly mediation: string;
  readonly profile: string;
  readonly rules?: readonly string[];
  readonly approvalWaitMs?: number;
  readonly longHitlProfile?: string;
}
/** The selected mode: each axis its own field, never merged, and the presets it names in axis order. */
export interface ModeSelection {
  readonly preset: (typeof SANDBOX_PRESETS)[number];
  readonly mediation: (typeof MEDIATION_MODES)[number];
  readonly profile: string;
  readonly rules: readonly string[];
  readonly presets: readonly string[];
}
/** Why a mode is refused: the typed refusal, and for a long-HITL request SD-199's value itself. */
export interface ModeRefusal {
  readonly refusal: Refusal;
  readonly hitl?: LongHitlRefusal;
}
const no = (code: string, reason: string, path: (string | number)[]): Result<never, ModeRefusal> =>
  err(freeze({ refusal: refusal(code, reason, path) }));
const AVAILABLE = `the explicit presets are ${SANDBOX_PRESETS.join(" and ")}, with mediation attended or unattended and the standing rules heniochos/preset/readonly-commands@1`;
const axisOf = (v: unknown): string | undefined =>
  typeof v === "string" && Object.hasOwn(GRANT_PRESETS, v)
    ? (GRANT_PRESETS[v] as GrantPreset).axis
    : undefined;

/**
 * Selects a run's mode (REQ-SEC-600, -604, -623). Refusals: `presence_verifier_not_admitted` for a
 * blanket full or auto-approve mode (its only escape route is a per-effect `sandbox.weaken` with
 * attested presence, which C0 cannot verify; ADR-137), naming the explicit presets; `invalid_params`
 * for a value outside its field's domain, another axis's preset among them; `preset_unknown`; and,
 * for an approval wait or a long-HITL profile, SD-199's `long_hitl_unsupported` with its value
 * (`seam_missing` when no check is bound, `check_failed` when it throws or answers out of shape). The
 * selection holds no clock, so no default moves.
 */
export function selectMode(
  request: ModeRequest,
  hitl?: HitlCheck,
): Result<ModeSelection, ModeRefusal> {
  if (typeof request !== "object" || request === null) {
    return no("invalid_params", "a mode request names its preset, mediation and profile", []);
  }
  const { preset, mediation, profile } = request;
  for (const [field, v] of [
    ["preset", preset],
    ["mediation", mediation],
  ] as const) {
    if ((BLANKET_MODES as readonly unknown[]).includes(v)) {
      return no(
        PRESENCE_VERIFIER_NOT_ADMITTED,
        `a blanket full or auto-approve mode is not a shipped preset; a weaker mode is a per-effect sandbox.weaken that needs an admitted presence verifier, and C0 admits none; ${AVAILABLE}`,
        [field],
      );
    }
  }
  if (!(SANDBOX_PRESETS as readonly unknown[]).includes(preset)) {
    return axisOf(preset)
      ? no(
          "invalid_params",
          `the sandbox preset is one of ${SANDBOX_PRESETS.join(", ")}; ${String(preset)} sets the ${axisOf(preset)} axis`,
          ["preset"],
        )
      : typeof preset === "string" && PRESET_ID.test(preset)
        ? no("preset_unknown", AVAILABLE, ["preset"])
        : no("invalid_params", AVAILABLE, ["preset"]);
  }
  if (!(MEDIATION_MODES as readonly unknown[]).includes(mediation)) {
    return no("invalid_params", "the mediation mode is attended or unattended", ["mediation"]);
  }
  if (typeof profile !== "string" || !PROFILE_ID.test(profile)) {
    return no(
      "invalid_params",
      "the execution profile is named by its own id, such as default@1, never by a preset or mode",
      ["profile"],
    );
  }
  const rules: string[] = [];
  for (const [i, r] of (Array.isArray(request.rules)
    ? request.rules
    : request.rules === undefined
      ? []
      : [null]
  ).entries()) {
    if (axisOf(r) !== "rules") {
      return axisOf(r) || typeof r !== "string" || !PRESET_ID.test(r)
        ? no("invalid_params", "a standing-rule preset sets the rules axis", ["rules", i])
        : no("preset_unknown", AVAILABLE, ["rules", i]);
    }
    if (!rules.includes(r as string)) {
      rules.push(r as string);
    }
  }
  const { approvalWaitMs: waitMs, longHitlProfile: lhp } = request;
  if (waitMs !== undefined || lhp !== undefined) {
    if (
      (waitMs !== undefined && !Number.isSafeInteger(waitMs)) ||
      (waitMs ?? 0) < 0 ||
      (lhp !== undefined && typeof lhp !== "string")
    ) {
      return no(
        "invalid_params",
        "an approval wait is a non-negative integer of milliseconds, and a long-HITL profile is named",
        ["approvalWaitMs"],
      );
    }
    if (typeof hitl !== "function") {
      return no(
        "seam_missing",
        "a requested approval wait is checked against the run's execution envelope, and no check is bound",
        ["hitl"],
      );
    }
    let h: ReturnType<HitlCheck>;
    try {
      h = hitl({
        ...(lhp !== undefined ? { profile: lhp } : {}),
        ...(waitMs !== undefined ? { waitMs } : {}),
      });
    } catch {
      return no(
        "check_failed",
        "the approval wait could not be judged, so the mode is not selected",
        ["hitl"],
      );
    }
    if (!h?.ok && typeof h?.error?.earliest?.ms !== "number") {
      return no(
        "check_failed",
        "the approval wait could not be judged, so the mode is not selected",
        ["hitl"],
      );
    }
    if (!h.ok) {
      return err(
        freeze({
          refusal: refusal(
            LONG_HITL_REFUSAL,
            `no long-HITL profile at C0 (OQ-12 A): the earliest bound is ${h.error.earliest.clock} at ${h.error.earliest.ms} ms, and no default is relaxed to fit the wait`,
            [lhp !== undefined ? "longHitlProfile" : "approvalWaitMs"],
          ),
          hitl: h.error,
        }),
      );
    }
  }
  return ok(
    freeze({
      preset: preset as ModeSelection["preset"],
      mediation: mediation as ModeSelection["mediation"],
      profile,
      rules,
      presets: [preset as string, ...rules, ...(mediation === "unattended" ? [UNATTENDED] : [])],
    }),
  );
}

/** A separately admitted mediation contract: the approval classes its route may answer for an unattended run or a background child. */
export interface MediationContract {
  readonly classes: readonly string[];
}
/**
 * The decision context's mediation members for a run's mode (REQ-SEC-607): attended is attached with a
 * human approver; unattended (and a background child, which inherits that posture) is `unattended-deny`,
 * so every ask denies. Only a separately admitted contract lets an unattended ask through, and only for
 * its classes: attended remotely, with `routine-reviewer` when it holds `routine` alone. `unattended@1`'s
 * grants and default are unchanged by it. A contract offering `human-interactive` is refused for want of
 * the presence verifier, and one with no class `invalid_params`.
 */
export function mediationContext(
  mediation: (typeof MEDIATION_MODES)[number],
  contract?: MediationContract,
): Result<Pick<DecisionContext, "residency" | "approverEligibility">, Refusal> {
  if (mediation === "attended") {
    return ok({ residency: "attached", approverEligibility: "human" });
  }
  if (mediation !== "unattended") {
    return err(
      refusal("invalid_params", "the mediation mode is attended or unattended", ["mediation"]),
    );
  }
  if (contract === undefined) {
    return ok({ residency: "unattended", approverEligibility: "unattended-deny" });
  }
  const classes: readonly string[] = Array.isArray(contract?.classes) ? contract.classes : [];
  if (classes.includes("human-interactive")) {
    return err(
      refusal(
        PRESENCE_VERIFIER_NOT_ADMITTED,
        "the human-interactive class needs an admitted presence verifier, and C0 admits none",
        ["contract", "classes"],
      ),
    );
  }
  if (
    classes.length === 0 ||
    !classes.every((c) => (APPROVAL_CLASSES as readonly string[]).includes(c))
  ) {
    return err(
      refusal(
        "invalid_params",
        "a mediation contract names the routine or principal classes it answers",
        ["contract", "classes"],
      ),
    );
  }
  return ok({
    residency: "attached",
    approverEligibility: classes.includes("principal") ? "human" : "routine-reviewer",
  });
}

/** REQ-SEC-605's residual for one placement: the paths an opaque command inside the coding box can still change, and the protected paths within them it cannot. */
export interface WorkspaceResidual {
  readonly placement: string;
  readonly writable: readonly string[];
  readonly protected: readonly string[];
}
type Rule = { readonly path: string; readonly match: "exact" | "subtree" };
const under = (path: string, r: Rule) =>
  r.match === "subtree"
    ? r.path === "/" || path === r.path || path.startsWith(`${r.path}/`)
    : path === r.path;
/** The writable-workspace residual of each exec placement whose version permits opaque exec: its profile's writable paths no subtree deny removes, and the denies inside them. */
export function residualsOf(compiled: CompiledAuthority): readonly WorkspaceResidual[] {
  const opaque = (compiled.monitor.grants.exec ?? []).some(
    (g) =>
      g.mode === "permit" && (g.scope as { readonly commands?: unknown }).commands === "opaque",
  );
  if (!opaque) {
    return [];
  }
  return freeze(
    compiled.placements.flatMap((p) => {
      const w = (
        p.profile as unknown as {
          readonly fs?: {
            readonly write?: { readonly allow: readonly Rule[]; readonly deny: readonly Rule[] };
          };
        }
      ).fs?.write;
      if (p.kind !== "exec" || !w) {
        return [];
      }
      const writable = w.allow
        .filter((a) => !w.deny.some((d) => d.match === "subtree" && under(a.path, d)))
        .map((a) => a.path);
      return writable.length === 0
        ? []
        : [
            {
              placement: p.placement,
              writable,
              protected: w.deny
                .filter((d) => writable.some((x) => under(d.path, { path: x, match: "subtree" })))
                .map((d) => d.path),
            },
          ];
    }),
  );
}
