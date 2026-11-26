// The Agent Skills conformance matrix (T81a; REQ-KRN-706; K5 §4.2), as data: one row per field and
// surface of K5 §4.2, read against the pinned format, with its three columns kept apart.
// - The normative column cites the pinned file's lines, and never quotes it.
// - The reference column restates K5 §4.2's reading of the reference parser and validator, as read
//   at the pin in K5 F1. It is design-layer, not re-read at build, and claims no validator
//   conformance.
// - The native column is this part's stricter choice, with the refusal codes and the kit cases that
//   hold it.
// The docs page shows `matrixTable()`, and its test holds the two equal. A changed row takes the
// next revision, and `REVISIONS` keeps each revision's rows digest.
import { SKILLS_PIN, SKILLS_PROFILE } from "@heniochos/instructions";

/** One surface: its K5 §4.2 row, and the three columns. */
export interface MatrixRow {
  readonly surface: string;
  /** The K5 §4.2 row's line in `docs/design/K5_instructions_skills_memory.md`. */
  readonly k5: number;
  /**
   * The pinned file's line ranges, or the frontmatter table where the pin does not specify the
   * surface.
   */
  readonly prose: { readonly lines: readonly string[]; readonly specified: boolean };
  /** K5's reading of `skills-ref`, with a file range only where K5's cell names one. */
  readonly reference: { readonly reading: string; readonly files?: string };
  readonly native: {
    readonly choice: string;
    readonly codes: readonly string[];
    readonly cases: readonly string[];
    /** The record that makes the choice. */
    readonly source: string;
  };
}

const L = SKILLS_PIN.lines;
/** The frontmatter table, cited for a surface the pin does not specify. */
const UNSPECIFIED = { lines: [L.fields], specified: false };
const FRONTMATTER_CASE = "skills/frontmatter-refused-by-field-without-coercion";
const FIELD_CODES = ["field_missing", "field_invalid", "unsupported_field_profile"];
/**
 * The reference column's layer: design-layer, as read at the pin in K5 F1; not re-read at build.
 */
export const REFERENCE_LAYER = "engineered";
/** The native column's layer, where the named kit cases hold the choice. */
export const NATIVE_LAYER = "fixture-verified";

const ROWS: readonly MatrixRow[] = [
  {
    surface: "Directory and `SKILL.md`",
    k5: 203,
    prose: { lines: [L.directory], specified: true },
    reference: {
      reading: "accepts a lowercase `skill.md` as well, the uppercase name first",
      files: "`parser.py` 12–27",
    },
    native: {
      choice:
        "exactly one exact-case `SKILL.md` at the root; a lowercase one is refused, with no rename proposed",
      codes: ["path_ambiguous"],
      cases: ["skills/resource-reads-contained-acyclic-and-bounded"],
      source: "ADR-265",
    },
  },
  {
    surface: "YAML frontmatter and its delimiters",
    k5: 204,
    prose: { lines: [L.envelope], specified: true },
    reference: {
      reading:
        "checks that the text starts with `---`, splits at its first two occurrences, and requires a mapping",
      files: "`parser.py` 42–64",
    },
    native: {
      choice:
        "strict UTF-8 with standalone `---` lines, a byte-order mark kept and so refused; the injected YAML seam refuses tags, anchors, aliases, merge keys and duplicate keys",
      codes: ["frontmatter_invalid", "yaml_tag", "yaml_duplicate_key"],
      cases: [FRONTMATTER_CASE],
      source: "ADR-265",
    },
  },
  {
    surface: "`name`, required",
    k5: 205,
    prose: { lines: [L.name], specified: true },
    reference: {
      reading:
        "strips and NFKC-normalises the value, compares it with its lowercase form, admits Unicode alphanumerics and hyphens, and normalises the directory name for the equality",
    },
    native: {
      choice:
        "ASCII `[a-z0-9]+(-[a-z0-9]+)*`, 1 to 64 characters, byte-equal to its directory, never normalised; a name only the Unicode reading admits is refused as unsupported, never called invalid",
      codes: ["field_missing", "field_invalid", "unsupported_name_profile", "name_mismatch"],
      cases: [FRONTMATTER_CASE],
      source: "ADR-265",
    },
  },
  {
    surface: "`description`, required",
    k5: 206,
    prose: { lines: [L.description], specified: true },
    reference: {
      reading:
        "refuses a non-string, a whitespace-only value and one past 1024 characters; the parser's property strips the text",
    },
    native: {
      choice:
        "a string of 1 to 1024 characters with non-whitespace content, kept exactly as written",
      codes: FIELD_CODES,
      cases: [FRONTMATTER_CASE],
      source: "ADR-265",
    },
  },
  {
    surface: "`license`, optional",
    k5: 207,
    prose: { lines: [L.license], specified: true },
    reference: { reading: "`validate_metadata` checks neither its type nor its content" },
    native: {
      choice:
        "a string of at most 1024 characters; a bundled-file name stays data, neither resolved nor checked at C0",
      codes: ["field_invalid", "unsupported_field_profile"],
      cases: [FRONTMATTER_CASE],
      source: "ADR-265",
    },
  },
  {
    surface: "`compatibility`, optional",
    k5: 208,
    prose: { lines: [L.compatibility], specified: true },
    reference: {
      reading:
        "`_validate_compatibility` checks a string and its maximum, and admits an empty string",
    },
    native: {
      choice:
        "1 to 500 characters with non-whitespace content; validated, not evaluated at activation, so C0 makes no incompatibility refusal",
      codes: ["field_invalid", "unsupported_field_profile"],
      cases: [FRONTMATTER_CASE],
      source: "ADR-265",
    },
  },
  {
    surface: "`metadata`, optional",
    k5: 209,
    prose: { lines: [L.metadata], specified: true },
    reference: {
      reading:
        "the parser coerces a map's entries to strings; the validator checks neither nested types nor the map's shape",
    },
    native: {
      choice:
        "a flat string-to-string map, never coerced: at most 64 keys, 128-character keys, 2048-character values and 16 KiB, and no whitespace in a key",
      codes: ["field_invalid", "unsupported_field_profile"],
      cases: [FRONTMATTER_CASE, "skills/refused-skill-carries-its-input-bytes-and-the-pin"],
      source: "ADR-265",
    },
  },
  {
    surface: "`allowed-tools`, optional and experimental",
    k5: 210,
    prose: { lines: [L.allowedTools], specified: true },
    reference: { reading: "the validator allows the key and neither type-checks nor parses it" },
    native: {
      choice:
        "a string of at most 4096 characters and tokens of at most 256, kept as unresolved requests; it grants nothing, and each script call is decided on its own",
      codes: ["field_invalid", "unsupported_field_profile"],
      cases: [
        FRONTMATTER_CASE,
        "skills/refused-skill-carries-its-input-bytes-and-the-pin",
        "skills/script-runs-as-a-per-call-sandboxed-effect",
        "trust/declared-permissions-grant-nothing-and-repository-code-stays-inert",
      ],
      source: "ADR-265",
    },
  },
  {
    surface: "Unknown top-level keys",
    k5: 211,
    prose: UNSPECIFIED,
    reference: { reading: "the validator refuses every extra top-level key" },
    native: {
      choice: "refused; C0 has no importer that keeps them",
      codes: ["field_unknown"],
      cases: [FRONTMATTER_CASE],
      source: "ADR-265",
    },
  },
  {
    surface: "Body",
    k5: 212,
    prose: { lines: [L.body], specified: true },
    reference: {
      reading:
        "the parser strips the body's surrounding whitespace; the validator does not check it",
    },
    native: {
      choice:
        "the exact bytes after the closing line, delivered as labelled untrusted text on activation only; past 65,536 bytes refused whole, never cut",
      codes: ["bounds_exceeded"],
      cases: [
        "skills/progressive-labelled-attributed-disclosure",
        "skills/caps-refuse-whole-and-construction-refuses",
      ],
      source: "ADR-265",
    },
  },
  {
    surface: "Progressive disclosure",
    k5: 213,
    prose: { lines: [L.disclosure], specified: true },
    reference: { reading: "the metadata validator tests neither disclosure nor token cost" },
    native: {
      choice:
        "metadata at start-up, the body on an authenticated invocation, one resource per request, each labelled and attributed; the caps count bytes, and the loader makes no token claim",
      codes: ["bounds_exceeded"],
      cases: [
        "skills/progressive-labelled-attributed-disclosure",
        "skills/caps-refuse-whole-and-construction-refuses",
      ],
      source: "ADR-265",
    },
  },
  {
    surface: "Triggers",
    k5: 214,
    prose: { lines: [L.description], specified: true },
    reference: { reading: "the reference parser implements no trigger engine" },
    native: {
      choice:
        "only an explicit principal invocation whose auth session verifies activates; a model proposal or a mention activates nothing, and a name two skills share resolves to neither",
      codes: ["invocation_not_explicit", "not_authenticated", "skill_ambiguous"],
      cases: [
        "skills/only-an-authenticated-explicit-invocation-activates",
        "skills/shared-logical-name-refused-as-ambiguous",
      ],
      source: "ADR-265",
    },
  },
  {
    surface: "`scripts/`",
    k5: 215,
    prose: { lines: ["L191-L198"], specified: true },
    reference: { reading: "the parser neither inspects nor executes scripts" },
    native: {
      choice:
        "loading runs none; a script runs only as a per-call `sandboxed-exec` effect through the injected gate, sandbox and budget",
      codes: ["script_denied", "sandbox_unavailable", "script_invalid", "not_admitted"],
      cases: [
        "skills/script-runs-as-a-per-call-sandboxed-effect",
        "skills/script-refused-without-authority-admission-sandbox-or-budget",
      ],
      source: "ADR-265",
    },
  },
  {
    surface: "`references/`, `assets/` and extra files",
    k5: 216,
    prose: { lines: ["L187-L189", "L200-L214", L.references], specified: true },
    reference: { reading: "the parser validates neither containment nor the reference graph" },
    native: {
      choice:
        "a relative path inside the immutable root, never absolute, a URL or `..`, by its exact spelling; acyclic, at depth 4, 32 reads per activation and 64 KiB each, never cut; other files inert",
      codes: [
        "path_escape",
        "path_ambiguous",
        "resource_missing",
        "resource_unreached",
        "resource_cyclic",
        "bounds_exceeded",
      ],
      cases: [
        "skills/resource-reads-contained-acyclic-and-bounded",
        "skills/traversal-depth-and-count-bounded",
      ],
      source: "ADR-265",
    },
  },
  {
    surface: "Version, digest and signature",
    k5: 217,
    prose: UNSPECIFIED,
    reference: { reading: "the validator supplies none" },
    native: {
      choice:
        "a skill's version is its admitted tree's digest, held in the admission and the catalogue, never a portable field; a changed byte is refused; C0 has no signature verifier",
      codes: ["digest_mismatch", "not_admitted"],
      cases: [
        "trust/extensions-identified-by-digest",
        "skills/qualified-name-bound-to-the-admitted-tree",
        "skills/recheck-at-every-boundary-while-the-recorded-identity-stays",
      ],
      source: "ADR-264, ADR-265",
    },
  },
];

/** The matrix at its revision, read against the pin's revision and under the native profile. */
export const MATRIX = Object.freeze({
  revision: 1,
  pin: { repository: SKILLS_PIN.repository, commit: SKILLS_PIN.commit, file: SKILLS_PIN.file },
  profile: SKILLS_PROFILE.name,
  rows: ROWS,
});
/** Each revision's rows digest. A changed row takes the next revision; earlier entries stay. */
export const REVISIONS: Readonly<Record<number, string>> = Object.freeze({
  1: "sha256:931ce111d7b966179ec178e58e6e6ad04be152662dc5a6d8c3b9e7e284f689dd",
});

const codes = (items: readonly string[]) => items.map((x) => `\`${x}\``).join(", ");
const prose = (p: MatrixRow["prose"]) =>
  p.specified
    ? p.lines.join(", ").replaceAll("-", "–")
    : `not specified at the pin (${p.lines.join(", ").replaceAll("-", "–")})`;
const reference = (r: MatrixRow["reference"], k5: number) =>
  `${r.reading} (K5:${k5}, F1 at K5:23–32${r.files ? `; ${r.files}` : ""}) · ${REFERENCE_LAYER}`;
/** The matrix as the docs page shows it: a header, then one line per row. */
export function matrixTable(): string {
  const head = [
    "| surface (K5 §4.2) | normative prose at the pin | reference parser and validator, as K5 read them | native stricter choice | refusal codes | held by the kit's cases |",
    "|---|---|---|---|---|---|",
  ];
  const rows = MATRIX.rows.map(
    (r) =>
      `| ${r.surface} | ${prose(r.prose)} | ${reference(r.reference, r.k5)} | ${r.native.choice} (${r.native.source}) · ${NATIVE_LAYER} | ${codes(r.native.codes)} | ${codes(r.native.cases)} |`,
  );
  return [...head, ...rows].join("\n");
}
