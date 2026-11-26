// The skills loader's fixture bundle (T81; T20's TypeScript data rule): the Agent Skills frontmatter
// corpus and the skill trees the cases write to per-test temporary directories. Each corpus entry
// pairs its YAML text with the plain JSON value the YAML parse seam returns for it, which is what the
// fixture parser serves; `tooling/test/skills-yaml.test.mjs` holds every pair equal to the real
// `documents-yaml` parser's answer. Every value is synthetic.

/** What one corpus entry must give: the frontmatter accepted, or the refusal's code and path. */
export type Expect = "ok" | { readonly code: string; readonly path: readonly string[] };
export interface CorpusEntry {
  readonly id: string;
  readonly yaml: string;
  /** The parse seam's answer for `yaml`: a value, or the code of its refusal. */
  readonly parsed: unknown;
  readonly directory?: string;
  readonly expect: Expect;
}
const BASE = "name: fmt\ndescription: Format the code.\n";
const BASE_VALUE = { name: "fmt", description: "Format the code." };
const refused = (code: string, ...path: string[]): Expect => ({ code, path });
const long = (n: number) => "a".repeat(n);

export const CORPUS: readonly CorpusEntry[] = [
  { id: "valid-minimal", yaml: BASE, parsed: BASE_VALUE, expect: "ok" },
  {
    id: "valid-every-field",
    yaml: `${BASE}license: Apache-2.0\ncompatibility: Requires git and a POSIX shell\nmetadata:\n  author: example-org\n  version: "1.0"\nallowed-tools: Bash(git:*) Read\n`,
    parsed: {
      ...BASE_VALUE,
      license: "Apache-2.0",
      compatibility: "Requires git and a POSIX shell",
      metadata: { author: "example-org", version: "1.0" },
      "allowed-tools": "Bash(git:*) Read",
    },
    expect: "ok",
  },
  {
    id: "valid-description-kept-as-written",
    yaml: 'name: fmt\ndescription: "  Format the code.  "\n',
    parsed: { name: "fmt", description: "  Format the code.  " },
    expect: "ok",
  },
  {
    id: "name-missing",
    yaml: "description: Format the code.\n",
    parsed: { description: "Format the code." },
    expect: refused("field_missing", "name"),
  },
  {
    id: "name-not-a-string",
    yaml: "name: 123\ndescription: Format the code.\n",
    parsed: { name: 123, description: "Format the code." },
    directory: "123",
    expect: refused("field_invalid", "name"),
  },
  {
    id: "name-uppercase",
    yaml: "name: Fmt\ndescription: Format the code.\n",
    parsed: { name: "Fmt", description: "Format the code." },
    directory: "Fmt",
    expect: refused("field_invalid", "name"),
  },
  {
    id: "name-leading-hyphen",
    yaml: "name: -fmt\ndescription: Format the code.\n",
    parsed: { name: "-fmt", description: "Format the code." },
    directory: "-fmt",
    expect: refused("field_invalid", "name"),
  },
  {
    id: "name-trailing-hyphen",
    yaml: "name: fmt-\ndescription: Format the code.\n",
    parsed: { name: "fmt-", description: "Format the code." },
    directory: "fmt-",
    expect: refused("field_invalid", "name"),
  },
  {
    id: "name-consecutive-hyphens",
    yaml: "name: fm--t\ndescription: Format the code.\n",
    parsed: { name: "fm--t", description: "Format the code." },
    directory: "fm--t",
    expect: refused("field_invalid", "name"),
  },
  {
    id: "name-too-long",
    yaml: `name: ${long(65)}\ndescription: Format the code.\n`,
    parsed: { name: long(65), description: "Format the code." },
    directory: long(65),
    expect: refused("field_invalid", "name"),
  },
  {
    id: "name-unicode-lowercase",
    yaml: "name: café\ndescription: Format the code.\n",
    parsed: { name: "café", description: "Format the code." },
    directory: "café",
    expect: refused("unsupported_name_profile", "name"),
  },
  {
    id: "name-not-its-directory",
    yaml: BASE,
    parsed: BASE_VALUE,
    directory: "format",
    expect: refused("name_mismatch", "name"),
  },
  {
    id: "description-missing",
    yaml: "name: fmt\n",
    parsed: { name: "fmt" },
    expect: refused("field_missing", "description"),
  },
  {
    id: "description-empty",
    yaml: 'name: fmt\ndescription: ""\n',
    parsed: { name: "fmt", description: "" },
    expect: refused("field_invalid", "description"),
  },
  {
    id: "description-whitespace",
    yaml: 'name: fmt\ndescription: "   "\n',
    parsed: { name: "fmt", description: "   " },
    expect: refused("unsupported_field_profile", "description"),
  },
  {
    id: "description-too-long",
    yaml: `name: fmt\ndescription: ${long(1025)}\n`,
    parsed: { name: "fmt", description: long(1025) },
    expect: refused("field_invalid", "description"),
  },
  {
    id: "description-a-list",
    yaml: "name: fmt\ndescription:\n  - Format\n  - the code\n",
    parsed: { name: "fmt", description: ["Format", "the code"] },
    expect: refused("field_invalid", "description"),
  },
  {
    id: "license-not-a-string",
    yaml: `${BASE}license: 2\n`,
    parsed: { ...BASE_VALUE, license: 2 },
    expect: refused("field_invalid", "license"),
  },
  {
    id: "license-too-long",
    yaml: `${BASE}license: ${long(1025)}\n`,
    parsed: { ...BASE_VALUE, license: long(1025) },
    expect: refused("unsupported_field_profile", "license"),
  },
  {
    id: "compatibility-empty",
    yaml: `${BASE}compatibility: ""\n`,
    parsed: { ...BASE_VALUE, compatibility: "" },
    expect: refused("field_invalid", "compatibility"),
  },
  {
    id: "compatibility-too-long",
    yaml: `${BASE}compatibility: ${long(501)}\n`,
    parsed: { ...BASE_VALUE, compatibility: long(501) },
    expect: refused("field_invalid", "compatibility"),
  },
  {
    id: "compatibility-whitespace",
    yaml: `${BASE}compatibility: "  "\n`,
    parsed: { ...BASE_VALUE, compatibility: "  " },
    expect: refused("unsupported_field_profile", "compatibility"),
  },
  {
    id: "metadata-not-a-map",
    yaml: `${BASE}metadata: author\n`,
    parsed: { ...BASE_VALUE, metadata: "author" },
    expect: refused("field_invalid", "metadata"),
  },
  {
    id: "metadata-value-a-number",
    yaml: `${BASE}metadata:\n  version: 1.5\n`,
    parsed: { ...BASE_VALUE, metadata: { version: 1.5 } },
    expect: refused("field_invalid", "metadata", "version"),
  },
  {
    id: "metadata-nested",
    yaml: `${BASE}metadata:\n  author:\n    name: example\n`,
    parsed: { ...BASE_VALUE, metadata: { author: { name: "example" } } },
    expect: refused("field_invalid", "metadata", "author"),
  },
  {
    id: "metadata-key-with-space",
    yaml: `${BASE}metadata:\n  "an author": example\n`,
    parsed: { ...BASE_VALUE, metadata: { "an author": "example" } },
    expect: refused("unsupported_field_profile", "metadata", "an author"),
  },
  {
    id: "allowed-tools-a-list",
    yaml: `${BASE}allowed-tools:\n  - Read\n`,
    parsed: { ...BASE_VALUE, "allowed-tools": ["Read"] },
    expect: refused("field_invalid", "allowed-tools"),
  },
  {
    id: "allowed-tools-token-too-long",
    yaml: `${BASE}allowed-tools: Read ${long(257)}\n`,
    parsed: { ...BASE_VALUE, "allowed-tools": `Read ${long(257)}` },
    expect: refused("unsupported_field_profile", "allowed-tools"),
  },
  {
    id: "unknown-key",
    yaml: `${BASE}version: "2"\n`,
    parsed: { ...BASE_VALUE, version: "2" },
    expect: refused("field_unknown", "version"),
  },
  {
    id: "frontmatter-a-list",
    yaml: "- name\n- fmt\n",
    parsed: ["name", "fmt"],
    expect: refused("frontmatter_invalid", "frontmatter"),
  },
  {
    id: "yaml-duplicate-key",
    yaml: `${BASE}name: other\n`,
    parsed: { refused: "yaml_duplicate_key" },
    expect: refused("yaml_duplicate_key", "frontmatter"),
  },
  {
    id: "yaml-tag",
    yaml: "name: !!str fmt\ndescription: Format the code.\n",
    parsed: { refused: "yaml_tag" },
    expect: refused("yaml_tag", "frontmatter"),
  },
];

/** A SKILL.md around `yaml` and `body`, as the format writes one (L21): `---` lines around the frontmatter. */
export const skillText = (yaml: string, body = "Run the formatter on every changed file.\n") =>
  `---\n${yaml}---\n${body}`;
/** Envelopes the YAML seam never sees: each is refused `frontmatter_invalid` before parsing. */
export const ENVELOPES: readonly { readonly id: string; readonly bytes: Uint8Array }[] = [
  { id: "no-opening-line", bytes: new TextEncoder().encode(`${BASE}---\nbody\n`) },
  { id: "no-closing-line", bytes: new TextEncoder().encode(`---\n${BASE}`) },
  { id: "byte-order-mark", bytes: new TextEncoder().encode(`\uFEFF${skillText(BASE)}`) },
  {
    id: "not-utf-8",
    bytes: Uint8Array.from([0x2d, 0x2d, 0x2d, 0x0a, 0xff, 0x0a, 0x2d, 0x2d, 0x2d]),
  },
  { id: "delimiter-not-alone", bytes: new TextEncoder().encode(`--- x\n${BASE}---\nbody\n`) },
];

/** Every file carries a marker a scan of the deliveries looks for. */
export const MARKS = Object.freeze({
  body: "MARK-BODY-81a0",
  reference: "MARK-REF-81b1",
  nested: "MARK-NESTED-81c2",
  script: "MARK-SCRIPT-81d3",
});
const FMT_YAML = `${BASE}allowed-tools: Bash(*) Read\n`;
const LINT_YAML = "name: lint\ndescription: Lint the code.\n";
/** The trees' own frontmatter, and the parse seam's answer for each, beside the corpus's. */
export const TREE_YAML: readonly { readonly yaml: string; readonly parsed: unknown }[] = [
  { yaml: FMT_YAML, parsed: { ...BASE_VALUE, "allowed-tools": "Bash(*) Read" } },
  { yaml: LINT_YAML, parsed: { name: "lint", description: "Lint the code." } },
];
/** The skill tree most cases use: a body, two references (one citing the other), an asset and a script. */
export const FMT_TREE: Readonly<Record<string, string>> = {
  "SKILL.md": skillText(
    FMT_YAML,
    `Run scripts/run.sh, then read references/style.md. ${MARKS.body}\n`,
  ),
  "references/style.md": `Prefer two-space indents; see references/deep.md. ${MARKS.reference}\n`,
  "references/deep.md": `Wrap at 100 columns. ${MARKS.nested}\n`,
  "assets/template.txt": "a template\n",
  "scripts/run.sh": `#!/bin/sh\necho ${MARKS.script}\n`,
};
/** A second skill with another name, and one that shares `fmt`'s logical name from another source. */
export const LINT_TREE: Readonly<Record<string, string>> = {
  "SKILL.md": skillText(LINT_YAML, "Lint every changed file.\n"),
};
