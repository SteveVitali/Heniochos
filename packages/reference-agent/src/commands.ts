/**
 * The reference agent's command tree (SD-166; REQ-DX-300; U2 §3.1). It is data, built from each shipped
 * definition's published component list: the plan `sdk`'s `compileDefinition` compiled with
 * `production: true`, its digests, and the instance, kind, version and slot of each component. A
 * definition whose plan does not compile has no command, since `createReferenceEngine` refuses it first.
 * - `start <definition>` names the definition a run starts, by the tag the engine stores it under.
 * - `definitions <definition>` names the same entry, so a user can read what a run would bind.
 * - Each flow the call map registers joins the tree as one command naming its map entry (T95a; ADR-370),
 *   after `start` and `definitions`, in the map's order.
 * The tree calls nothing. A command reaches the engine only by the call map's dispatch of its entry.
 */
import type { CompiledPlan, PublishedComponent, ShippedCell, contracts } from "@heniochos/sdk";
import type { FlowEntry } from "./call-map.js";

/** One shipped definition, as its compiled plan names it. */
export interface DefinitionEntry {
  /** The tag the engine stores the definition under, and the command's name. */
  readonly key: string;
  readonly definition: CompiledPlan["definition"];
  readonly cell: ShippedCell;
  readonly planDigest: contracts.Digest;
  readonly settingsDigest: contracts.Digest;
  /** True when the plan stops on a validator: a verified coding run, never an unverified conversation. */
  readonly verified: boolean;
  /** The published component list. */
  readonly components: readonly PublishedComponent[];
  /** The plan's resolved execution envelope, whose earliest bound the headless client shows (T96b). */
  readonly envelope: CompiledPlan["plan"]["bindings"]["envelope"];
}
/** One command: its name, what it does, the definition or the map entry it names, and its subcommands. */
export interface CommandNode {
  readonly name: string;
  readonly summary: string;
  readonly entry?: DefinitionEntry;
  /** A registered flow's call map entry, which the dispatch reaches the engine by. */
  readonly flow?: FlowEntry;
  readonly children: readonly CommandNode[];
}

/** The root command's name. The package name stays open in the spec (§13.3). */
export const ROOT_COMMAND = "reference-agent";

/** The entry `compiled` gives, under the tag `key`. */
export function definitionEntry(key: string, compiled: CompiledPlan): DefinitionEntry {
  return Object.freeze({
    key,
    definition: compiled.definition,
    cell: compiled.cell,
    planDigest: compiled.planDigest,
    settingsDigest: compiled.settingsDigest,
    verified: compiled.verify.stopOn.length > 0,
    components: compiled.components,
    envelope: compiled.plan.bindings.envelope,
  });
}

const leaf = (name: string, summary: string, entry: DefinitionEntry): CommandNode =>
  Object.freeze({ name, summary, entry, children: Object.freeze([]) });
const branch = (name: string, summary: string, children: readonly CommandNode[]): CommandNode =>
  Object.freeze({ name, summary, children: Object.freeze([...children]) });
const labelOf = (entry: DefinitionEntry) => (entry.verified ? "a verified" : "an unverified");

/** A registered flow's command, named after its map entry. */
const flowLeaf = (flow: FlowEntry): CommandNode =>
  Object.freeze({ name: flow.flow, summary: flow.row, flow, children: Object.freeze([]) });

/**
 * The command tree over `entries`, one `start` and one `definitions` leaf for each, in their order,
 * then one command for each of the registered `flows` (the call map's registration point).
 */
export function commandTree(
  entries: readonly DefinitionEntry[],
  flows: readonly FlowEntry[] = [],
): CommandNode {
  const starts = entries.map((e) => leaf(e.key, `Start ${labelOf(e)} run of ${e.definition}`, e));
  const shown = entries.map((e) =>
    leaf(e.key, `Show the ${e.definition} plan and its published component list`, e),
  );
  return branch(ROOT_COMMAND, "The reference agent's commands", [
    branch("start", "Start a run of a shipped definition", starts),
    branch("definitions", "Show a shipped definition's published component list", shown),
    ...flows.map(flowLeaf),
  ]);
}

/** The command `path` names under `tree`'s root, or undefined when no command has that path. */
export function commandAt(tree: CommandNode, path: readonly string[]): CommandNode | undefined {
  let node: CommandNode | undefined = tree;
  for (const name of path) {
    node = node?.children.find((c) => c.name === name);
  }
  return node;
}
