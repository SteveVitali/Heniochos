// YAML and schema fixtures for documents-yaml (T27; AC6, AC7): an Agent Skills frontmatter, inputs
// that break each parse rule, and untrusted schemas whose work runs past any bound. All synthetic.

/** A skill's frontmatter: 11 nodes (keys and collections counted), nesting 3 (the root mapping at depth 0), 65 bytes. */
export const FRONTMATTER = "name: pdf-forms\ndescription: Fill PDF forms\nmeta:\n  tags: [a, b]\n";
export const FRONTMATTER_BOUNDS = { nodes: 11, depth: 3, bytes: 65 } as const;

/** One input per refused construct, with the code it is refused with. */
export const REFUSED: readonly (readonly [string, string])[] = [
  ["a: !custom value", "yaml_tag"],
  ["run: !!js/function 'function () { globalThis.pwnedByYaml = 1 }'", "yaml_tag"],
  ["a: !!str 12", "yaml_tag"],
  ["base: &base {x: 1}", "yaml_anchor"],
  ["a: 1\nb: *a", "yaml_alias"],
  ["a: [*x]", "yaml_alias"],
  ["a: &x 1\nb: *x", "yaml_anchor"],
  ["a:\n  <<: {x: 1}", "yaml_merge_key"],
  ["a: 1\na: 2", "yaml_duplicate_key"],
  ["1: one", "yaml_key_not_string"],
  ["? [a, b]\n: c", "yaml_key_not_string"],
  ["big: .inf", "yaml_value_not_literal"],
  ["a: 1\n---\nb: 2", "yaml_multiple_documents"],
  ["a: [1, 2", "yaml_syntax"],
];
/** The value forms REQ-KRN-209 allows, as plain data: literals, a typed reference, a binding and a parameter placeholder. */
export const VALUE_FORMS =
  'title: "Report"\ncount: 3\nratio: 0.5\nenabled: true\nnothing: null\nmodel: {ref: "binding:model.default"}\nroot: "${params.repo_root}"\nwhen: 2026-01-01\nlist: [1, two, {three: 3}]\n';
/** A large flow sequence: within the size and node caps it is given, it takes far longer than a millisecond to read. */
export const LARGE = `[${Array.from({ length: 40000 }, (_, i) => i).join(",")}]`;
/** A schema whose regex backtracks exponentially on the value: unbounded, it would not finish. */
export const RUNAWAY = {
  schema: { type: "string", pattern: "^(a+)+$" },
  value: `${"a".repeat(40)}!`,
} as const;
