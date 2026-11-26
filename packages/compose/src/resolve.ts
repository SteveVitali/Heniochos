/**
 * Resolving a code-built plan (SD-050, SD-051; ADR-107 to ADR-110; spec §4.2; K7 §3.3–§4.4, §5.7
 * and §5.9). `toPlan` compiles any expressible plan: it builds the component stack (overlays replace
 * by name, then exclude), checks slots, run seams, observers, names and knobs, sorts chains and
 * creation order, derives every identity and digests the canonical plan. It reports every problem
 * together, with paths, and checks no placement, so an unidentified plan still compiles, marked
 * `identified: false`. `resolvePlan` is that compile for one run: each placement is then checked
 * against current trust facts and refused, never moved. An envelope given as `RunSettings`' profile
 * plus overrides is resolved through the injected resolver (REQ-DX-140; ADR-122). Compiling first
 * refuses any credential value or code in the plan (SD-201; ADR-126), validates every knob declaration
 * and value (SD-053; ADR-125), reports dormant knobs, hands each executable on as a `sandboxed-exec`
 * request, and under `production` refuses a research-only plan. Both are pure and synchronous.
 */
import {
  type Issue,
  type JsonObject,
  type Result,
  canonicalize,
  digest,
  err,
  ok,
  unwrap,
} from "@heniochos/contracts";
import {
  COMPONENT_PLACEMENTS,
  type ComponentInstance,
  type ComponentPlacement,
  type ResolvedPlan,
  type SlotKey,
  readKnobs,
} from "@heniochos/contracts/compose";
import { bindExecutionEnvelope } from "./envelope.js";
import {
  componentInstanceId,
  configDigest,
  planDigest,
  resolveKnobs,
  sameValue,
} from "./identity.js";
import { type Path, issue } from "./issues.js";
import {
  COMPOSE_KNOBS,
  type DormantKnob,
  type SandboxedExecRequest,
  instanceKnobFacts,
  knobSpecIssues,
  knobValueIssues,
} from "./knobs.js";
import { credentialIssues } from "./secrets.js";
import { chainEdges, creationEdges, stableTopoSort } from "./order.js";
import { checkPlacement } from "./placement.js";
import { CATALOGUE, SLOT_ORDER, namesRunSeam, observerIssues, slotOf } from "./slots.js";
import type {
  CodePlan,
  CompileOptions,
  PlacementAdmission,
  PlanComponent,
  PlanResolution,
  ResolveContext,
} from "./source.js";

/** One component of the stack: its use, where it is in the plan, and its instance name. */
interface Member {
  readonly use: PlanComponent;
  readonly path: Path;
  readonly name: string;
}
/** A member that passed its checks: its slot, placement and resolved knobs. */
interface Placed extends Member {
  readonly slot: SlotKey;
  readonly placement: ComponentPlacement;
  readonly knobs: JsonObject;
}

const nameOf = (use: PlanComponent): string => use.name ?? use.declaration.kind;
const declaredSlot = (use: PlanComponent): string | undefined =>
  use.slot ?? (use.declaration.fills.length === 1 ? use.declaration.fills[0] : undefined);
const deepFreeze = <T>(v: T): T => {
  if (v !== null && typeof v === "object" && !Object.isFrozen(v)) {
    Object.freeze(v);
    for (const x of Object.values(v)) {
      deepFreeze(x);
    }
  }
  return v;
};

/** The stack: the base components, then each overlay's replacements and joins, then its exclusions (REQ-POS-512). */
function stackOf(source: CodePlan, issues: Issue[]): Member[] {
  const stack: Member[] = [];
  const place = (list: readonly PlanComponent[], at: Path, replace: boolean): void => {
    const seen = new Set<string>();
    list.forEach((use, i) => {
      const m: Member = { use, path: [...at, i], name: nameOf(use) };
      const where =
        use.name === undefined ? [...m.path, "declaration", "kind"] : [...m.path, "name"];
      if (namesRunSeam(m.name)) {
        issues.push(
          issue(
            "run_seam_slotted",
            where,
            "a component is never named as a run seam: run seams are bound",
          ),
        );
      }
      if (seen.has(m.name)) {
        return void issues.push(
          issue("duplicate_instance", where, "each component of a plan has its own instance name"),
        );
      }
      seen.add(m.name);
      const j = replace ? stack.findIndex((s) => s.name === m.name) : -1;
      if (j < 0) {
        return void stack.push(m);
      }
      const [was, now] = [declaredSlot((stack[j] as Member).use), declaredSlot(use)];
      if (was !== undefined && now !== undefined && was !== now) {
        return void issues.push(
          issue(
            "replace_slot_mismatch",
            [...m.path, "slot"],
            "a replacement fills the slot of the component it replaces",
          ),
        );
      }
      stack[j] = m;
    });
  };
  place(source.components, ["components"], false);
  (source.overlays ?? []).forEach((o, k) => {
    place(o.components ?? [], ["overlays", k, "components"], true);
    (o.exclude ?? []).forEach((name, i) => {
      const at = ["overlays", k, "exclude", i];
      if (namesRunSeam(name)) {
        return void issues.push(
          issue("run_seam_removed", at, "a run seam is bound and is never removed"),
        );
      }
      const j = stack.findIndex((s) => s.name === name);
      if (j < 0) {
        return void issues.push(
          issue("exclude_unknown", at, "an exclusion names a component of the plan"),
        );
      }
      const slot = declaredSlot((stack[j] as Member).use);
      if (slot !== undefined && CATALOGUE.get(slot)?.removable === false) {
        return void issues.push(
          issue(
            "exclude_non_removable",
            at,
            "a component of a non-removable slot is never excluded",
          ),
        );
      }
      stack.splice(j, 1);
    });
  });
  return stack;
}

/** One member's checks: its slot, placement class, knobs, ordering targets and, in an observer slot, the observer rules. */
function check(m: Member, stack: readonly Member[], issues: Issue[]): Placed | null {
  const before = issues.length;
  const d = m.use.declaration;
  const { slot, issues: slotIssues } = slotOf(m.use, m.path);
  issues.push(...slotIssues);
  const placement = m.use.placement ?? d.placement;
  if (!(COMPONENT_PLACEMENTS as readonly string[]).includes(placement)) {
    issues.push(
      issue(
        "placement_unknown",
        [...m.path, ...(m.use.placement === undefined ? ["declaration"] : []), "placement"],
        "a placement is one of contracts' four classes; no language-level class exists",
      ),
    );
  }
  const config = m.use.config ?? {};
  for (const key of Object.keys(config)) {
    if (!d.knobs.some((k) => k.name === key)) {
      issues.push(
        issue(
          "knob_undeclared",
          [...m.path, "config", key],
          "a component is configured only through its declared knobs",
        ),
      );
    }
  }
  const specs = knobSpecIssues(d.knobs, [...m.path, "declaration", "knobs"]);
  issues.push(
    ...specs,
    ...(specs.length === 0 ? knobValueIssues(d.knobs, config, [...m.path, "config"]) : []),
  );
  const kinds = new Set(stack.map((s) => s.use.declaration.kind));
  for (const field of ["wraps", "wrappedBy", "requires"] as const) {
    (d.ordering?.[field] ?? []).forEach((ref, i) => {
      const at = [...m.path, "declaration", "ordering", field, i];
      if (namesRunSeam(ref)) {
        issues.push(
          issue(
            field === "wraps" ? "run_seam_wrapped" : "run_seam_reordered",
            at,
            "a run seam is bound and is never wrapped or reordered",
          ),
        );
      } else if (field === "requires" && !kinds.has(ref)) {
        issues.push(issue("requires_missing", at, "a required component kind is in the plan"));
      }
    });
  }
  if (slot !== undefined && CATALOGUE.get(slot)?.kind === "observer") {
    issues.push(...observerIssues(m.use, m.path));
  }
  return issues.length === before && slot !== undefined
    ? { ...m, slot, placement, knobs: resolveKnobs(d, config) }
    : null;
}

/** Per catalogue slot, at most its maximum; a native plan fills every slot that has neither a filler nor a default. */
function cardinality(placed: readonly Placed[], native: boolean, issues: Issue[]): void {
  for (const [key, contract] of CATALOGUE) {
    const members = placed.filter((p) => p.slot === key);
    if (contract.cardinality.max === 1) {
      for (const extra of members.slice(1)) {
        issues.push(
          issue("slot_cardinality", [...extra.path, "slot"], "the slot takes one filler"),
        );
      }
    }
    if (
      native &&
      members.length === 0 &&
      contract.cardinality.min === 1 &&
      contract.default === undefined
    ) {
      issues.push(
        issue("slot_unfilled", ["components"], `the slot ${key} has no default and needs a filler`),
      );
    }
  }
}

/** Members grouped by slot in catalogue order, each chain sorted by its declared ordering (document order breaks ties). */
function sortSlots(placed: readonly Placed[], issues: Issue[]): Placed[] {
  const out: Placed[] = [];
  const slots = [...new Set(placed.map((p) => p.slot))].sort(
    (a, b) => (SLOT_ORDER.get(a) as number) - (SLOT_ORDER.get(b) as number),
  );
  for (const slot of slots) {
    const members = placed.filter((p) => p.slot === slot);
    if (CATALOGUE.get(slot)?.kind !== "chain") {
      out.push(...members);
      continue;
    }
    const { order, cyclic } = stableTopoSort(
      members.length,
      chainEdges(members.map((m) => m.use.declaration)),
    );
    for (const i of cyclic) {
      issues.push(
        issue(
          "ordering_cycle",
          [...(members[i] as Placed).path, "declaration", "ordering"],
          "the chain's ordering constraints form a cycle",
        ),
      );
    }
    out.push(...order.map((i) => members[i] as Placed));
  }
  return out;
}

/** The overlay's identity: its components' kinds, code digests, names, slots, set values and placements, and its exclusions. */
const overlayContent = (o: NonNullable<CodePlan["overlays"]>[number]) => ({
  components: (o.components ?? []).map((u) => ({
    kind: u.declaration.kind,
    version: u.declaration.version,
    ...(u.implDigest === undefined ? {} : { implDigest: u.implDigest }),
    name: nameOf(u),
    slot: declaredSlot(u) ?? null,
    config: u.config ?? {},
    placement: u.placement ?? u.declaration.placement,
  })),
  exclude: o.exclude ?? [],
});

/** The plan's envelope: as given when resolved, else `RunSettings`' profile and overrides through the injected resolver (REQ-DX-140). */
function envelopeOf(
  source: CodePlan,
  options: CompileOptions,
  issues: Issue[],
): ResolvedPlan["bindings"]["envelope"] | undefined {
  const e = source.bindings.envelope;
  if ("budget" in e) {
    return e;
  }
  if (options.resolveEnvelope === undefined) {
    return void issues.push(
      issue(
        "envelope_unresolved",
        ["bindings", "envelope", "profile"],
        "a profile with overrides is resolved through the injected envelope resolver",
      ),
    );
  }
  const r = bindExecutionEnvelope(e, options.resolveEnvelope);
  return r.ok ? r.value : void issues.push(...r.error);
}

/** The compiled plan and the placed members in plan order, or the issues that make the plan inexpressible. */
function compile(
  source: CodePlan,
  options: CompileOptions,
): Result<{ readonly resolution: PlanResolution; readonly members: readonly Placed[] }, Issue[]> {
  // A credential value or code anywhere in the plan is refused before anything is resolved, digested or stored (SD-201).
  const leaked = credentialIssues(source, options.credentialChecks);
  if (leaked.length > 0) {
    return err(leaked);
  }
  // compose's own knob, read through its registered reader and checked against its schema (ADR-125).
  const own = (
    options.production === undefined ? {} : { production: options.production }
  ) as JsonObject;
  const misconfigured = knobValueIssues(COMPOSE_KNOBS.knobs, own, ["options"]);
  if (misconfigured.length > 0) {
    return err(misconfigured);
  }
  const production = readKnobs(COMPOSE_KNOBS, own).production === true;
  const issues: Issue[] = [];
  const envelope = envelopeOf(source, options, issues);
  const stack = stackOf(source, issues);
  const placed = stack.flatMap((m) => check(m, stack, issues) ?? []);
  if (issues.length > 0 || envelope === undefined) {
    return err(issues);
  }
  const native = source.hosted === undefined;
  cardinality(placed, native, issues);
  const budget = Object.entries(envelope.budget);
  if (
    native &&
    !budget.some(
      ([dimension, bound]) => dimension !== "recursion_depth" && bound !== "not-enforced",
    )
  ) {
    issues.push(
      issue(
        "recursion_only_bound",
        ["bindings", "envelope", "budget"],
        "a recursion count is never a loop's only bound",
      ),
    );
  }
  const sorted = sortSlots(placed, issues);
  const creation = stableTopoSort(
    sorted.length,
    creationEdges(sorted.map((p) => p.use.declaration)),
  );
  for (const i of creation.cyclic) {
    issues.push(
      issue(
        "ordering_cycle",
        [...(sorted[i] as Placed).path, "declaration", "ordering", "requires"],
        "the components' requires constraints form a cycle",
      ),
    );
  }
  if (issues.length > 0) {
    return err(issues);
  }
  const ordinals = new Map<string, number>();
  const instances: ComponentInstance[] = [];
  for (const p of sorted) {
    const ordinal = ordinals.get(p.slot) ?? 0;
    ordinals.set(p.slot, ordinal + 1);
    const config = configDigest(p.knobs);
    if (!config.ok) {
      issues.push(issue("config_not_json", [...p.path, "config"], "knob values are I-JSON"));
      continue;
    }
    const { kind, version } = p.use.declaration;
    const implDigest = p.use.implDigest;
    const id = componentInstanceId({
      kind,
      ...(implDigest === undefined ? {} : { implDigest }),
      slot: p.slot,
      configDigest: config.value,
      ordinal,
    });
    if (!id.ok) {
      issues.push(
        issue(
          "config_not_json",
          [...p.path, "declaration", "kind"],
          "an instance's identity inputs are I-JSON",
        ),
      );
      continue;
    }
    instances.push({
      id: id.value as ComponentInstance["id"],
      identity: { kind, version, ...(implDigest === undefined ? {} : { implDigest }) },
      slot: p.slot,
      ordinal,
      knobs: p.knobs as ComponentInstance["knobs"],
      configDigest: config.value,
      placement: p.placement,
    });
  }
  const overlays = (source.overlays ?? []).map((o) => digest(overlayContent(o)));
  overlays.forEach(
    (o, k) =>
      !o.ok &&
      issues.push(
        issue(
          "config_not_json",
          ["overlays", k],
          "an overlay's components and exclusions are I-JSON",
        ),
      ),
  );
  const { hosted } = source;
  const bindings: ResolvedPlan["bindings"] = { ...source.bindings, envelope };
  if (!canonicalize(bindings).ok) {
    issues.push(issue("bindings_not_json", ["bindings"], "the bound seams' records are I-JSON"));
  }
  if (hosted !== undefined && !canonicalize(hosted).ok) {
    issues.push(
      issue("bindings_not_json", ["hosted"], "the hosted participant's record is I-JSON"),
    );
  }
  if (issues.length > 0) {
    return err(issues);
  }
  const research = sorted.flatMap((p) =>
    p.use.declaration.knobs
      .filter((k) => k.researchOnly === true && !sameValue(p.knobs[k.name], k.default))
      .map((k) => [...p.path, "config", k.name]),
  );
  const researchOnly = research.length > 0;
  if (production && researchOnly) {
    return err(
      research.map((at) =>
        issue(
          "research_only_refused",
          at,
          "a production composition refuses a plan that sets a research-only knob away from its default",
        ),
      ),
    );
  }
  const identified =
    instances.every((i) => i.identity.implDigest !== undefined) &&
    bindings.model.adapter.implDigest !== undefined &&
    (hosted === undefined || hosted.adapter.implDigest !== undefined);
  const draft: ResolvedPlan = {
    schema: "heniochos/plan@1",
    participantClass: hosted === undefined ? "native" : "hosted",
    overlays: overlays.flatMap((o) => (o.ok ? [o.value] : [])),
    instances,
    bindings,
    ...(hosted === undefined ? {} : { hosted }),
    identified,
    researchOnly,
  };
  const plan = deepFreeze(JSON.parse(unwrap(canonicalize(draft), "compose")) as ResolvedPlan);
  const planned = unwrap(planDigest(plan), "compose");
  const { profile, authority, sandbox } = plan.bindings;
  const binding: PlanResolution["binding"] = {
    planDigest: planned,
    definitionDigest: "sdk-built",
    identified,
    bindings: {
      ...(source.beside?.priceTable === undefined ? {} : { priceTable: source.beside.priceTable }),
      ...(source.beside?.capabilities === undefined
        ? {}
        : { capabilities: source.beside.capabilities }),
      ...(profile === undefined ? {} : { profile: profile.behaviorDigest }),
      authorityPolicy: authority.policyDigest,
      sandboxConfig: sandbox.configDigest,
      ...(sandbox.workspaceManifest === undefined
        ? {}
        : { workspaceManifest: sandbox.workspaceManifest }),
    },
  };
  const facts = {
    slots: new Set(sorted.map((p) => p.slot as string)),
    kinds: new Set(sorted.map((p) => p.use.declaration.kind as string)),
  };
  const dormant: DormantKnob[] = [];
  const exec: SandboxedExecRequest[] = [];
  sorted.forEach((p, i) => {
    const found = instanceKnobFacts(
      (instances[i] as ComponentInstance).id,
      p.use.declaration.knobs,
      p.use.config ?? {},
      p.knobs,
      facts,
    );
    dormant.push(...found.dormant);
    exec.push(...found.exec);
  });
  const resolution: PlanResolution = {
    plan,
    planDigest: planned,
    binding: deepFreeze(binding),
    creation: deepFreeze(creation.order.map((i) => (instances[i] as ComponentInstance).id)),
    admissions: [],
    dormant: deepFreeze(dormant),
    exec: deepFreeze(exec),
  };
  return ok({ resolution, members: sorted });
}

/**
 * The code-first SDK's `toPlan()` (REQ-KRN-228's C0 slice): the canonical resolved plan of any
 * expressible code-built plan, with its digest and the binding recorded beside it. A plan whose
 * component has no code digest still compiles, marked `identified: false` (REQ-KRN-206). It checks no
 * placement against trust; `resolvePlan` does, for a run. `options` carries the envelope resolver.
 */
export function toPlan(
  source: CodePlan,
  options: CompileOptions = {},
): Result<PlanResolution, readonly Issue[]> {
  const r = compile(source, options);
  return r.ok ? ok(r.value.resolution) : err(r.error);
}

/**
 * The plan compiled for one run, every placement checked against the context's current trust facts
 * (REQ-SEC-301, REQ-KRN-216, REQ-KRN-217): refused with typed issues and paths, never moved. With
 * `resume`, it revalidates a recorded plan's placements. The admissions relied on are returned beside
 * the plan, outside its digest.
 */
export function resolvePlan(
  source: CodePlan,
  context: ResolveContext,
): Result<PlanResolution, readonly Issue[]> {
  const r = compile(source, context);
  if (!r.ok) {
    return err(r.error);
  }
  const { resolution, members } = r.value;
  const issues: Issue[] = [];
  const admissions: PlacementAdmission[] = [];
  const inProcess = new Set<PlacementAdmission["admission"]>();
  members.forEach((m, i) => {
    const { issues: refused, admission } = checkPlacement(
      {
        kind: m.use.declaration.kind,
        ...(m.use.implDigest === undefined ? {} : { implDigest: m.use.implDigest }),
        placement: m.placement,
        ...(m.use.origin === undefined ? {} : { origin: m.use.origin }),
        path: m.path,
      },
      context,
    );
    issues.push(...refused);
    if (admission !== undefined) {
      admissions.push({
        instance: (resolution.plan.instances[i] as ComponentInstance).id,
        admission,
      });
      if (m.placement === "in-process") {
        inProcess.add(admission);
      }
    }
  });
  if (issues.length > 0) {
    return err(issues);
  }
  // REQ-SEC-342 (T80): the binding, and so `compose.plan.bound`, lists the in-process instances'
  // admission ids beside the plan digest, never in it. C0 places nothing in a component host, so no
  // trust domain arises; a run that relied on no admission keeps its binding unchanged.
  const listed = [...inProcess].sort((a, b) => (a < b ? -1 : 1));
  const binding: PlanResolution["binding"] =
    listed.length === 0
      ? resolution.binding
      : deepFreeze({ ...resolution.binding, trust: { admissions: listed, domains: [] } });
  return ok({ ...resolution, binding, admissions: deepFreeze(admissions) });
}
