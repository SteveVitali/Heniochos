/**
 * The reference agent's command tree (SD-166; REQ-DX-300; U2 §3.1). It is data, built from each shipped
 * definition's published component list: the plan `sdk`'s `compileDefinition` compiled with
 * `production: true`, its digests, and the instance, kind, version and slot of each component. A
 * definition whose plan does not compile has no command, since `createReferenceEngine` refuses it first.
 * - `start <definition>` names the definition a run starts, by the tag the engine stores it under.
 * - `definitions <definition>` names the same entry, so a user can read what a run would bind.
 * The tree calls nothing. Binding a command to the engine's methods is the call map's.
 */
import type { CompiledPlan, PublishedComponent, ShippedCell, contracts } from "@heniochos/sdk";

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
}
/** One command: its name, what it does, the definition it names (a leaf's), and its subcommands. */
export interface CommandNode {
  readonly name: string;
  readonly summary: string;
  readonly entry?: DefinitionEntry;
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
  });
}

const leaf = (name: string, summary: string, entry: DefinitionEntry): CommandNode =>
  Object.freeze({ name, summary, entry, children: Object.freeze([]) });
const branch = (name: string, summary: string, children: readonly CommandNode[]): CommandNode =>
  Object.freeze({ name, summary, children: Object.freeze([...children]) });
const labelOf = (entry: DefinitionEntry) => (entry.verified ? "a verified" : "an unverified");

/** The command tree over `entries`, one `start` and one `definitions` leaf for each, in their order. */
export function commandTree(entries: readonly DefinitionEntry[]): CommandNode {
  const starts = entries.map((e) => leaf(e.key, `Start ${labelOf(e)} run of ${e.definition}`, e));
  const shown = entries.map((e) =>
    leaf(e.key, `Show the ${e.definition} plan and its published component list`, e),
  );
  return branch(ROOT_COMMAND, "The reference agent's commands", [
    branch("start", "Start a run of a shipped definition", starts),
    branch("definitions", "Show a shipped definition's published component list", shown),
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
