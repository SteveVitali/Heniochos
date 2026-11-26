/**
 * Agent Skills frontmatter at C0 (T81; K5 §4.2; REQ-KRN-707, REQ-SCOPE-205). A `SKILL.md` is read
 * against the pinned format, `agentskills/agentskills@69ef37e9424c0a7ea9dd2293b559e43ec8176379`
 * `docs/specification.mdx`, under the native profile `heniochos-skills@1`: a deliberately stricter
 * subset. The envelope is strict UTF-8 with standalone `---` lines, the YAML goes through the injected
 * parse seam (which refuses tags, anchors, aliases, merge keys and duplicate keys), and each field is
 * checked as given: a value out of its constraint is refused with a typed reason naming the field, and
 * nothing is coerced, trimmed, normalised or repaired. `allowed-tools` is kept only as requests.
 */
import {
  type CallOptions,
  type Digest,
  type JsonObject,
  type JsonValue,
  type Refusal,
  type Result,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import type { YamlParser } from "@heniochos/contracts/compose";
import { type SkillRefusalCode, refuseSkill } from "./kinds.js";

/** The pinned format (A2 standards-pins.csv, the Agent Skills row): its commit, file and the lines each rule reads. */
export const SKILLS_PIN = Object.freeze({
  repository: "agentskills/agentskills",
  commit: "69ef37e9424c0a7ea9dd2293b559e43ec8176379",
  file: "docs/specification.mdx",
  lines: Object.freeze({
    directory: "L8-L17",
    envelope: "L21",
    fields: "L25-L32",
    name: "L58-L65",
    description: "L91-L96",
    license: "L110-L114",
    compatibility: "L123-L128",
    metadata: "L147-L152",
    allowedTools: "L163-L167",
    body: "L176-L185",
    disclosure: "L216-L224",
    references: "L226-L237",
  }),
});
/**
 * The native profile `heniochos-skills@1`: where it is stricter than the pinned prose, each choice
 * by name. A skill the prose admits may be refused here, and that refusal is never called an invalid
 * Agent Skill.
 */
export const SKILLS_PROFILE = Object.freeze({
  name: "heniochos-skills@1",
  format: "agentskills-69ef37e9424c",
  pin: SKILLS_PIN,
  stricter: Object.freeze([
    "name-ascii-only",
    "name-directory-byte-equal",
    "description-not-whitespace",
    "license-bounded",
    "compatibility-not-whitespace",
    "metadata-bounded-flat",
    "allowed-tools-bounded-requests",
    "unknown-keys-refused",
    "skill-file-exact-case",
    "envelope-strict",
  ]),
});
export const SKILLS_PROFILE_DIGEST: Digest = (digest(SKILLS_PROFILE) as { readonly value: Digest })
  .value;

/** The six fields the pin's table lists (L25–L32), in the order they are checked. */
export const SKILL_FIELDS = Object.freeze([
  "name",
  "description",
  "license",
  "compatibility",
  "metadata",
  "allowed-tools",
] as const);
/** The native caps, in Unicode scalar values (`chars`) or UTF-8 bytes; the pin bounds only `name`, `description` and `compatibility`. */
export const FIELD_LIMITS = Object.freeze({
  name: 64,
  description: 1024,
  license: 1024,
  compatibility: 500,
  metadataKeys: 64,
  metadataKey: 128,
  metadataValue: 2048,
  metadataBytes: 16_384,
  allowedTools: 4096,
  tool: 256,
});

/** A `SKILL.md` as read: its validated fields, exactly as written, and where its body starts. */
export interface SkillFile {
  readonly name: string;
  readonly description: string;
  readonly license?: string;
  readonly compatibility?: string;
  readonly metadata: Readonly<Record<string, string>>;
  /** `allowed-tools`' tokens: requests only, never resolved and never a grant. */
  readonly requestedTools: readonly string[];
  /** The UTF-8 byte offset of the Markdown body, after the closing `---` line. */
  readonly bodyAt: number;
}

const ASCII_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
/** The prose's "unicode lowercase alphanumeric" reading (L62), which the native profile does not take. */
const UNICODE_NAME = /^[\p{Ll}\p{Lo}\p{Nd}]+(?:-[\p{Ll}\p{Lo}\p{Nd}]+)*$/u;
const DELIMITER = /^---\r?$/u;
const chars = (s: string): number => [...s].length;
const hasText = (s: string): boolean => /\S/u.test(s);
const encoder = new TextEncoder();
const refused = (code: SkillRefusalCode, reason: string, path: readonly (string | number)[]) =>
  err(refuseSkill(code, reason, path));

/** The YAML text between the opening and closing `---` lines, and the body's byte offset. */
function envelope(
  bytes: Uint8Array,
): Result<{ readonly yaml: string; readonly bodyAt: number }, Refusal> {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    // The decoder's error says only that the bytes are not UTF-8, which the refusal states.
    return refused("frontmatter_invalid", "a SKILL.md is strict UTF-8", ["frontmatter"]);
  }
  const lines = text.split("\n");
  const first = lines[0] ?? "";
  const close = lines.findIndex((line, i) => i > 0 && DELIMITER.test(line));
  if (!DELIMITER.test(first) || close < 0) {
    return refused(
      "frontmatter_invalid",
      "a SKILL.md opens with a `---` line and closes its frontmatter with another",
      ["frontmatter"],
    );
  }
  const head = lines.slice(0, close + 1).join("\n");
  const yaml = text.slice(first.length + 1, head.length - (lines[close] ?? "").length);
  const bodyAt = encoder.encode(head).length + (close + 1 < lines.length ? 1 : 0);
  return ok({ yaml, bodyAt });
}

/**
 * A string field, never coerced. Past a bound the pin states (`pinned`) it is `field_invalid`; past
 * one only the native profile sets, or all whitespace, it is `unsupported_field_profile`.
 */
function text(
  value: JsonValue | undefined,
  field: string,
  max: number,
  pinned: boolean,
): Result<string | undefined, Refusal> {
  if (value === undefined) {
    return ok(undefined);
  }
  if (typeof value !== "string") {
    return refused("field_invalid", "the field is a string, and no other type is converted", [
      field,
    ]);
  }
  const isOutside = value.length === 0 || chars(value) > max;
  if (isOutside && pinned) {
    return refused("field_invalid", `the field holds 1 to ${max} characters`, [field]);
  }
  if (isOutside || !hasText(value)) {
    return refused(
      "unsupported_field_profile",
      `the native profile takes 1 to ${max} characters, not all whitespace`,
      [field],
    );
  }
  return ok(value);
}

/** `name` (L58–L65): ASCII `a-z`, `0-9` and single inner hyphens, at most 64, equal to its directory byte for byte. */
function checkName(value: JsonValue | undefined, directory: string): Result<string, Refusal> {
  if (value === undefined) {
    return refused("field_missing", "a skill names itself", ["name"]);
  }
  const name = text(value, "name", FIELD_LIMITS.name, true);
  if (!name.ok) {
    return name;
  }
  const given = name.value as string;
  if (!ASCII_NAME.test(given)) {
    return UNICODE_NAME.test(given)
      ? refused(
          "unsupported_name_profile",
          "the native profile takes ASCII a-z, 0-9 and hyphens only; the name is not normalised",
          ["name"],
        )
      : refused("field_invalid", "a name is lowercase letters, digits and single inner hyphens", [
          "name",
        ]);
  }
  return given === directory
    ? ok(given)
    : refused("name_mismatch", "the name equals its parent directory's name exactly", ["name"]);
}

/** `metadata` (L147–L152): a flat map of string keys to string values, within the native caps. */
function checkMetadata(value: JsonValue | undefined): Result<Record<string, string>, Refusal> {
  if (value === undefined) {
    return ok({});
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return refused("field_invalid", "metadata is a map of string keys to string values", [
      "metadata",
    ]);
  }
  const entries = Object.entries(value);
  const profile = (path: readonly string[]) =>
    refused(
      "unsupported_field_profile",
      "the native profile takes at most 64 keys of 1 to 128 characters with no whitespace, values of at most 2048, and 16 KiB in all",
      ["metadata", ...path],
    );
  for (const [key, v] of entries) {
    if (typeof v !== "string") {
      return refused("field_invalid", "a metadata value is a string, never converted", [
        "metadata",
        key,
      ]);
    }
    const isNative = /^\S+$/u.test(key) && chars(key) <= FIELD_LIMITS.metadataKey;
    if (!isNative || chars(v) > FIELD_LIMITS.metadataValue) {
      return profile([key]);
    }
  }
  const isLarge = encoder.encode(JSON.stringify(value)).length > FIELD_LIMITS.metadataBytes;
  if (entries.length > FIELD_LIMITS.metadataKeys || isLarge) {
    return profile([]);
  }
  return ok(value as Record<string, string>);
}

/** `allowed-tools` (L163–L167): one space-separated string, kept as requests under the native caps. */
function checkTools(value: JsonValue | undefined): Result<readonly string[], Refusal> {
  if (value === undefined) {
    return ok([]);
  }
  if (typeof value !== "string") {
    return refused("field_invalid", "allowed-tools is one space-separated string", [
      "allowed-tools",
    ]);
  }
  const tokens = value.split(/\s+/u).filter((t) => t.length > 0);
  const isNative =
    chars(value) <= FIELD_LIMITS.allowedTools && tokens.every((t) => chars(t) <= FIELD_LIMITS.tool);
  return isNative
    ? ok(tokens)
    : refused(
        "unsupported_field_profile",
        "the native profile takes at most 4096 characters and requested tools of at most 256",
        ["allowed-tools"],
      );
}

/**
 * Reads one `SKILL.md` in the directory named `directory`: the envelope, the YAML through `yaml`,
 * then every field in `SKILL_FIELDS` order, unknown keys first. The first field out of its
 * constraint refuses the file with its code and the field as the refusal's path.
 */
export async function readSkillFile(
  bytes: Uint8Array,
  directory: string,
  yaml: YamlParser,
  options: CallOptions = {},
): Promise<Result<SkillFile, Refusal>> {
  const env = envelope(bytes);
  if (!env.ok) {
    return env;
  }
  const parsed = await yaml.parse(env.value.yaml, options);
  if (!parsed.ok) {
    return err({ ...parsed.error, path: ["frontmatter", ...(parsed.error.path ?? [])] });
  }
  const value = parsed.value;
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return refused("frontmatter_invalid", "the frontmatter is a mapping", ["frontmatter"]);
  }
  const fields = value as JsonObject;
  const unknown = Object.keys(fields).find((k) => !(SKILL_FIELDS as readonly string[]).includes(k));
  if (unknown !== undefined) {
    return refused("field_unknown", "the frontmatter holds only the six pinned fields", [unknown]);
  }
  const name = checkName(fields.name, directory);
  if (!name.ok) {
    return name;
  }
  if (fields.description === undefined) {
    return refused("field_missing", "a skill describes itself", ["description"]);
  }
  const description = text(fields.description, "description", FIELD_LIMITS.description, true);
  if (!description.ok) {
    return description;
  }
  const license = text(fields.license, "license", FIELD_LIMITS.license, false);
  if (!license.ok) {
    return license;
  }
  const compatibility = text(
    fields.compatibility,
    "compatibility",
    FIELD_LIMITS.compatibility,
    true,
  );
  if (!compatibility.ok) {
    return compatibility;
  }
  const metadata = checkMetadata(fields.metadata);
  if (!metadata.ok) {
    return metadata;
  }
  const tools = checkTools(fields["allowed-tools"]);
  if (!tools.ok) {
    return tools;
  }
  return ok({
    name: name.value,
    // `description` was present, so `text` returned it.
    description: description.value as string,
    ...(license.value === undefined ? {} : { license: license.value }),
    ...(compatibility.value === undefined ? {} : { compatibility: compatibility.value }),
    metadata: metadata.value,
    requestedTools: tools.value,
    bodyAt: env.value.bodyAt,
  });
}
