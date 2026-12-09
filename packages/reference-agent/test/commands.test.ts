import "./no-network.js";
// T95 AC1 (deliverable 1; SD-166; REQ-DX-300; D-T22-1's published-list clause): the command tree.
// - **Its shape.** One `start` and one `definitions` leaf for each shipped definition, in order, each
//   naming the definition's compiled plan and published component list; the tree is frozen data, and a
//   path no command has answers nothing.
// - **The hand rebuild (D-T22-1).** The reference agent's published component list rebuilds the same
//   plan by hand, with no `compose`: each knob resolved to its set value or its default, the
//   configuration digest over the knobs, each instance id over its domain, kind, slot, configuration
//   digest and ordinal, the envelope from budget's resolver, and the plan digest over the plan's
//   behaviour projection. A plan with one knob changed rebuilds to another digest and other ids.
import {
  type PublishedComponent,
  type PublishedDefinition,
  budget,
  compileDefinition,
  contracts,
  contractsCompose,
  referenceCodingDefinition,
  referenceConversationDefinition,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  type DefinitionEntry,
  ROOT_COMMAND,
  commandAt,
  commandTree,
  definitionEntry,
  registerFlows,
} from "../src/index.js";
import { MODEL, started, world } from "./support.js";

const sha = (v: unknown): contracts.Digest => contracts.unwrap(contracts.digest(v), "t95.hand");
function entryOf(key: string, definition: PublishedDefinition): DefinitionEntry {
  const r = compileDefinition(definition);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  return definitionEntry(key, r.value);
}
const ENTRIES = () => [
  entryOf("coding", referenceCodingDefinition({ model: MODEL })),
  entryOf("conversation", referenceConversationDefinition({ model: MODEL })),
];

/** The definition's plan and published component list, built by hand from its declarations. */
function handBuilt(definition: PublishedDefinition) {
  const ordinals = new Map<string, number>();
  const instances = definition.plan.components.map(({ declaration, config = {} }) => {
    const [slot] = declaration.fills as [string];
    const knobs = Object.fromEntries(
      declaration.knobs.map((k) => [
        k.name,
        Object.hasOwn(config, k.name) ? config[k.name] : k.default,
      ]),
    ) as contracts.JsonObject;
    const configDigest = sha(knobs);
    const ordinal = ordinals.get(slot) ?? 0;
    ordinals.set(slot, ordinal + 1);
    const kind = declaration.kind;
    const id = sha({ domain: "heniochos/component-instance@1", kind, slot, configDigest, ordinal });
    const identity = { kind, version: declaration.version };
    return { configDigest, id, identity, knobs, ordinal, placement: declaration.placement, slot };
  });
  const { profile } = definition.settings.envelope as { readonly profile: string };
  const plan = {
    schema: "heniochos/plan@1",
    participantClass: "native",
    identified: false,
    researchOnly: false,
    overlays: [],
    instances,
    bindings: { ...definition.plan.bindings, envelope: budget.resolveExecutionEnvelope(profile) },
  } as unknown as contractsCompose.ResolvedPlan;
  const components = instances.map((i) => ({
    instance: i.id,
    kind: i.identity.kind,
    version: i.identity.version,
    slot: i.slot,
  })) as unknown as PublishedComponent[];
  return { planDigest: sha(contractsCompose.behaviorProjection(plan)), components };
}

describe("the command tree over the published component lists (AC1)", () => {
  it("has a start and a definitions leaf for each definition, in order, each naming its compiled plan", () => {
    const entries = ENTRIES();
    const tree = commandTree(entries, registerFlows().flows);
    expect(tree.name).toBe(ROOT_COMMAND);
    expect(tree.children.map((c) => [c.name, c.children.map((l) => l.name)])).toEqual([
      ["start", ["coding", "conversation"]],
      ["definitions", ["coding", "conversation"]],
      ["resume", []],
      ["unpark", []],
      ["fork", []],
      ["diff", []],
      ["diff-workspace", []],
      ["acp", []],
      ["idle", []],
      ["serve", []],
      ["research", []],
      ["notifications", []],
      ["export", []],
      ["retention", []],
      ["hold", []],
      ["release", []],
      ["erase", []],
    ]);
    expect(tree.children.slice(2).map((c) => c.flow)).toEqual(registerFlows().flows);
    for (const [n, entry] of entries.entries()) {
      expect(tree.children[0]?.children[n]?.entry).toBe(entry);
      expect(tree.children[1]?.children[n]?.entry).toBe(entry);
    }
    expect(commandAt(tree, ["start", "coding"])?.summary).toBe(
      "Start a verified run of reference-coding",
    );
    expect(commandAt(tree, ["start", "conversation"])?.summary).toBe(
      "Start an unverified run of reference-conversation",
    );
  });

  it("is frozen data, and a path no command has answers nothing", () => {
    const tree = commandTree(ENTRIES());
    const leaf = commandAt(tree, ["definitions", "coding"]);
    expect([tree, tree.children, leaf, leaf?.entry].every((v) => Object.isFrozen(v))).toBe(true);
    expect(commandAt(tree, [])).toBe(tree);
    expect(commandAt(tree, ["start", "missing"])).toBeUndefined();
    expect(commandAt(tree, ["missing", "coding"])).toBeUndefined();
    expect(commandAt(tree, ["start", "coding", "deeper"])).toBeUndefined();
  });
});

describe("the published component list rebuilds the same plan by hand (D-T22-1)", () => {
  it("rebuilds each started definition's plan digest and component list, with no compose", async () => {
    const engine = await started(world("hand"));
    const definitions = {
      coding: referenceCodingDefinition({ model: MODEL }),
      conversation: referenceConversationDefinition({ model: MODEL }),
    };
    for (const [key, definition] of Object.entries(definitions)) {
      const entry = commandAt(engine.commands, ["definitions", key])?.entry;
      const hand = handBuilt(definition);
      expect(entry?.planDigest, key).toBe(hand.planDigest);
      expect(entry?.components, key).toEqual(hand.components);
    }
  });

  it("rebuilds another plan digest for another model binding, and another instance id for the one component whose knob changed", () => {
    const [coding] = ENTRIES();
    const rebound = handBuilt(referenceCodingDefinition({ model: { ...MODEL, model: "other" } }));
    expect(rebound.planDigest).not.toBe(coding?.planDigest);
    expect(rebound.components).toEqual(coding?.components);

    const base = referenceCodingDefinition({ model: MODEL });
    const components = base.plan.components.map((c) =>
      c.name === "compact" ? { ...c, config: { ...c.config, stateCarrier: "off" } } : c,
    );
    const changed = handBuilt({ ...base, plan: { ...base.plan, components } });
    expect(changed.planDigest).not.toBe(coding?.planDigest);
    const differing = changed.components.flatMap((c, n) =>
      c.instance === coding?.components[n]?.instance ? [] : [n],
    );
    expect(differing).toEqual([2]);
  });
});
