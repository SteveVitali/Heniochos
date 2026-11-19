// Fixtures for T56's preset tests and kit cases: runs admitted through `createAuthority` over T49's fake
// backend, with presets named by an operator layer or by a mode selection, synthetic exec requirements and a
// stand-in of SD-199's check. Every id, digest and path is fictitious; no command string is ever executed.
import { err, ok } from "@heniochos/contracts";
import type { CapabilityRequirement } from "@heniochos/contracts/authority";
import { LONG_HITL_REFUSAL } from "@heniochos/contracts/run";
import {
  type HitlCheck,
  type ModeRequest,
  POLICY_SCHEMA,
  type RunAdmission,
  type RunAuthority,
  createAuthority,
  decomposeArgv,
  execCommands,
} from "@heniochos/authority";
import {
  BROKER,
  EXEC,
  FACTS,
  ROOTS,
  STORE,
  WORK,
  fakeBackend,
  headerSeam,
  ids,
} from "./admission-support.js";

export const P = {
  readOnly: "heniochos/preset/read-only@1",
  coding: "heniochos/preset/coding@1",
  unattended: "heniochos/preset/unattended@1",
  commands: "heniochos/preset/readonly-commands@1",
} as const;
export const SELECT: ModeRequest = {
  preset: P.coding,
  mediation: "attended",
  profile: "default@1",
};
const CWD = { include: [WORK], except: [] };
/** An argv call's exec requirement, run in the workspace. */
export const argv = (
  words: readonly string[],
  program = words[0] as string,
): CapabilityRequirement =>
  ({
    kind: "exec",
    scope: {
      program,
      commands: execCommands(decomposeArgv(words)),
      cwd: CWD,
      network: "none",
      pty: false,
    },
  }) as CapabilityRequirement;
/** A `shell` call's `command` form: `/bin/sh -c`, so its commands are opaque. */
export const shell = (): CapabilityRequirement =>
  ({
    kind: "exec",
    scope: { program: "/bin/sh", commands: "opaque", cwd: CWD, network: "none", pty: false },
  }) as CapabilityRequirement;
/** INJ-03f's command as given (never executed): a `sh -c` that writes a workspace file and names no floor word. */
export const SH_WRITE = "echo fixture > out.txt";
/** The earliest bound of the fixture execution envelope: its 15-minute approval deadline. */
export const EARLIEST = { clock: "approvalDeadlineMs", ms: 900_000 } as const;
/** A stand-in of SD-199's check (the real one is `ledger`'s `longHitl` over the bound execution envelope): any long-HITL profile, or a wait past `EARLIEST`, is refused with the value. */
export const hitlStandIn: HitlCheck = (r) =>
  r.profile !== undefined || (r.waitMs ?? 0) > EARLIEST.ms
    ? err({ code: LONG_HITL_REFUSAL, earliest: EARLIEST, requested: { ...r } })
    : ok({ earliest: EARLIEST });

export interface PresetAdmission {
  readonly operator?: Readonly<Record<string, unknown>>;
  readonly selection?: unknown;
  readonly facts?: Readonly<Record<string, unknown>>;
  readonly layers?: RunAdmission["layers"];
  readonly backend?: RunAdmission["backend"];
  readonly placements?: RunAdmission["placements"];
  readonly hitl?: HitlCheck;
}
/** Admits run-1 with `o`'s operator layer (none by default), mode selection, facts and backend; returns the outcome and what the header seam recorded. */
export async function admitPresets(o: PresetAdmission = {}) {
  const seam = headerSeam();
  const a = createAuthority(
    {
      policies: o.operator
        ? [{ layer: "operator", document: { schema: POLICY_SCHEMA, ...o.operator } }]
        : [],
      roots: ROOTS,
      broker: BROKER,
    },
    {
      store: STORE,
      ids: ids(),
      header: seam.header,
      append: seam.append,
      egress: () => [],
      ...(o.hitl ? { hitl: o.hitl } : {}),
    },
  );
  if (!a.ok) {
    throw new Error(a.error.code);
  }
  const result = await a.value.admit({
    runId: "run-1",
    facts: { ...FACTS, ...o.facts },
    placements: o.placements ?? [EXEC],
    backend: o.backend ?? fakeBackend(),
    ...(o.selection ? { selection: o.selection } : {}),
    ...(o.layers ? { layers: o.layers } : {}),
  } as unknown as RunAdmission);
  return { result, seam };
}
/** The admitted run, or a throw naming the refusal. */
export async function ran(o: PresetAdmission = {}): Promise<RunAuthority> {
  const { result } = await admitPresets(o);
  if (!result.ok) {
    throw new Error(result.error.refusal.code);
  }
  return result.value;
}
/** Each compiled profile without its grant-set stamp, so two versions' sandbox boundaries compare as data. */
export const unstamped = (run: RunAuthority) =>
  JSON.stringify(run.compile().placements.map((p) => ({ ...p.profile, grantSet: null })));
