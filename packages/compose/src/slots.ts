/**
 * Slots, run seams and observers (REQ-KRN-202, REQ-KRN-220; ADR-109; K7 §3.3, §3.4 and F5). A
 * component fills one slot of `contracts`' catalogue, named by a package-scoped key that carries its
 * contract major; a bare string, an unknown slot or another major is refused. The run seams are
 * bound, not slots: a slot key, component kind or instance name that names one, where a slot filler
 * or an ordering or exclusion target belongs, is refused. An observer receives what the assembly
 * hands it: it takes no run seam, fills no other slot and never sits on a call path.
 */
import { type Issue, identifierPatterns } from "@heniochos/contracts";
import {
  RUN_SEAM_NAMES,
  SLOT_CATALOGUE,
  type SlotContract,
  type SlotKey,
} from "@heniochos/contracts/compose";
import { type Path, issue } from "./issues.js";
import type { PlanComponent } from "./source.js";

const SLOT_KEY = new RegExp(identifierPatterns.slotKey, "u");
export const CATALOGUE: ReadonlyMap<string, SlotContract> = new Map(
  SLOT_CATALOGUE.map((s) => [s.key, s]),
);
/** Each catalogue slot's position, the order the plan lists its slots in. */
export const SLOT_ORDER: ReadonlyMap<string, number> = new Map(
  SLOT_CATALOGUE.map((s, i) => [s.key, i]),
);

/** The run seams (K7 F5): each `RunEnv` member, the execution envelope, and each seam's own name. */
const SEAM_NAMES: Readonly<Record<(typeof RUN_SEAM_NAMES)[number], string>> = {
  sink: "event-sink",
  decide: "decision-point",
  budget: "budget-meter",
  model: "model-client",
  exec: "exec-handle",
  spawn: "spawner",
  effects: "effect-gate",
};
const DESIGNATORS: ReadonlySet<string> = new Set([
  ...RUN_SEAM_NAMES,
  ...Object.values(SEAM_NAMES),
  "envelope",
  "execution-envelope",
  "checkpoint",
]);
const kebab = (s: string): string =>
  s
    .replace(/([a-z0-9])([A-Z])/gu, "$1-$2")
    .replace(/[_.\s]+/gu, "-")
    .toLowerCase();

/** Whether a slot key, component kind or instance name names a run seam: its local name (after `#`, or after `/` without `@<major>`) is a seam's. */
export function namesRunSeam(ref: string): boolean {
  const hash = ref.lastIndexOf("#");
  const local =
    hash >= 0 ? ref.slice(hash + 1) : ref.includes("/") ? ref.slice(ref.indexOf("/") + 1) : ref;
  return DESIGNATORS.has(kebab(local.replace(/@[0-9]+$/u, "")));
}

/** A key's catalogue slot, or the issue that refuses it at `path`. */
function slotIssue(key: string, path: Path): Issue | null {
  if (!SLOT_KEY.test(key)) {
    return issue(
      "slot_key_bare",
      path,
      "a slot key is <part>/<name>@<major>, package-scoped and versioned, never a bare string",
    );
  }
  if (namesRunSeam(key)) {
    return issue("run_seam_slotted", path, "a run seam is bound, never a slot");
  }
  return null;
}

/** The slot a use fills (its `slot`, or its declaration's only one), with the issues that refuse it. */
export function slotOf(
  use: PlanComponent,
  path: Path,
): { readonly slot?: SlotKey; readonly issues: Issue[] } {
  const d = use.declaration;
  const issues = d.fills.flatMap(
    (k, i) => slotIssue(k, [...path, "declaration", "fills", i]) ?? [],
  );
  if (use.slot !== undefined) {
    const bad = slotIssue(use.slot, [...path, "slot"]);
    if (bad) {
      return { issues: [...issues, bad] };
    }
    if (!d.fills.includes(use.slot)) {
      return {
        issues: [
          ...issues,
          issue(
            "slot_not_declared",
            [...path, "slot"],
            "a component fills only a slot its declaration lists",
          ),
        ],
      };
    }
  } else if (d.fills.length !== 1) {
    return {
      issues: [
        ...issues,
        issue(
          "slot_ambiguous",
          [...path, "slot"],
          "a component that declares several slots names the one it fills",
        ),
      ],
    };
  }
  const slot = use.slot ?? d.fills[0];
  if (issues.length > 0 || slot === undefined) {
    return { issues };
  }
  if (CATALOGUE.has(slot)) {
    return { slot, issues };
  }
  const at = use.slot === undefined ? [...path, "declaration", "fills", 0] : [...path, "slot"];
  const unversioned = slot.slice(0, slot.lastIndexOf("@"));
  if (SLOT_CATALOGUE.some((s) => s.key.slice(0, s.key.lastIndexOf("@")) === unversioned)) {
    return {
      issues: [
        issue(
          "slot_major_mismatch",
          at,
          "the component is built for another major of the slot's contract",
        ),
      ],
    };
  }
  return { issues: [issue("slot_unknown", at, "the slot is not in the catalogue")] };
}

/** An observer's issues (REQ-KRN-202): it alters control flow if it takes a run seam or fills another kind of slot, and blocks if it sits on a call path. */
export function observerIssues(use: PlanComponent, path: Path): Issue[] {
  const d = use.declaration;
  const out: Issue[] = [];
  d.fills.forEach((k, i) => {
    if (CATALOGUE.get(k)?.kind !== "observer") {
      out.push(
        issue(
          "observer_alters_control_flow",
          [...path, "declaration", "fills", i],
          "an observer fills no slot but observer slots",
        ),
      );
    }
  });
  if (d.needs.length > 0) {
    out.push(
      issue(
        "observer_alters_control_flow",
        [...path, "declaration", "needs"],
        "an observer takes no run seam",
      ),
    );
  }
  const o = d.ordering;
  if (o?.position !== undefined || (o?.wraps?.length ?? 0) > 0 || (o?.wrappedBy?.length ?? 0) > 0) {
    out.push(
      issue(
        "observer_blocks",
        [...path, "declaration", "ordering"],
        "an observer never wraps or is wrapped on a call path",
      ),
    );
  }
  return out;
}
