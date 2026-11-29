/**
 * The compositions' policy-file reader (SD-200; ADR-298; OQ-21 A; S3 §3.6). It reads the host's
 * operator and user `heniochos/policy@1` files, each at an absolute path its caller gives (T94b's host
 * port or T95's flows), into `AuthorityConfig.policies` entries. `authority` reads no file, since
 * `parsePolicy` takes parsed data, so the compositions read them here.
 * - **Data only.** A `.json` file is parsed by `JSON.parse` with no reviver. A `.yaml` or `.yml` file is
 *   parsed by the injected YAML parse seam (`documents-yaml`'s `createYamlParser`), whose refusals keep
 *   their codes. Each document then passes `parsePolicy`, so a malformed file is refused here, with a
 *   path that starts with its layer.
 * - **Bounded.** A file over `maxBytes` is refused `policy_too_large` before it is parsed.
 * - **Absent layers.** A missing file is an absent layer, and the answer names every absent layer: with
 *   no operator layer, `resolvePolicy` puts no operator ceiling on user grants.
 * - **No policy rule of its own.** Precedence, widening and a run's own layers stay `authority`'s.
 * It reads the given files and nothing else, resolves no home-relative path and reads no environment
 * variable. Beside T94b's host port it is `sdk`'s one file-system reader. No refusal carries content.
 */
import { open } from "node:fs/promises";
import { extname, isAbsolute, normalize } from "node:path";
import {
  type CallOptions,
  type Refusal,
  type Result,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { YamlParser } from "@heniochos/contracts/compose";
import { type PolicyLayerInput, parsePolicy } from "@heniochos/authority";

/** The host's policy layers, in precedence order; a run brings its definition and repository layers itself. */
export type HostPolicyLayer = "operator" | "user";
/** One host policy file: its layer and its absolute path. */
export interface PolicyFile {
  readonly layer: HostPolicyLayer;
  readonly path: string;
}
export interface PolicyFileDeps {
  /** The YAML parse seam; a YAML file read with none injected is refused `seam_missing`. */
  readonly yaml?: YamlParser;
}
export interface PolicyFileOptions extends CallOptions {
  /** The largest file read, in bytes (default 1,048,576). */
  readonly maxBytes?: number;
}
/** The host's layers for `AuthorityConfig.policies`, in the order given, and every layer with no file. */
export interface HostPolicies {
  readonly policies: readonly PolicyLayerInput[];
  readonly absent: readonly HostPolicyLayer[];
}

const LAYERS: readonly HostPolicyLayer[] = ["operator", "user"];
const SUFFIXES = new Set([".json", ".yaml", ".yml"]);
const MAX_BYTES = 1_048_576;
type FileText = { readonly kind: "absent" } | { readonly kind: "text"; readonly text: string };

const unreadable = (layer: HostPolicyLayer) =>
  refusal("policy_unreadable", "the policy file could not be read as a regular file", [layer]);

/** The first argument the reader refuses, or `null`: unknown or repeated layers, unresolved paths, other suffixes. */
function checkFiles(files: readonly PolicyFile[], maxBytes: number): Refusal | null {
  if (!Array.isArray(files as unknown)) {
    return refusal("config_invalid", "the policy files are a list", ["files"]);
  }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    return refusal("config_invalid", "maxBytes is a positive integer", ["options", "maxBytes"]);
  }
  const seen = new Set<string>();
  for (const [i, file] of files.entries()) {
    const layer = file?.layer;
    if (!LAYERS.includes(layer) || seen.has(layer)) {
      return refusal("config_invalid", "each of the operator and user layers is given once", [
        "files",
        i,
        "layer",
      ]);
    }
    seen.add(layer);
    const path = file.path;
    const isResolved = typeof path === "string" && isAbsolute(path) && normalize(path) === path;
    if (!isResolved || !SUFFIXES.has(extname(path))) {
      return refusal(
        "config_invalid",
        "a policy file is named by a resolved absolute path ending .json, .yaml or .yml",
        [layer, "path"],
      );
    }
  }
  return null;
}

/** The file's text under `maxBytes`, `absent` when there is no file, or the refusal why not. */
async function readText(
  file: PolicyFile,
  maxBytes: number,
  options: CallOptions,
): Promise<FileText | Refusal> {
  let handle;
  try {
    handle = await open(file.path, "r");
  } catch (e) {
    return (e as { code?: unknown }).code === "ENOENT"
      ? { kind: "absent" }
      : unreadable(file.layer);
  }
  let bytes: Uint8Array;
  try {
    const stat = await handle.stat();
    if (!stat.isFile()) {
      return unreadable(file.layer);
    }
    if (stat.size > maxBytes) {
      return refusal("policy_too_large", "the policy file exceeds the size cap", [file.layer]);
    }
    bytes = await handle.readFile({ signal: options.signal });
  } catch {
    return unreadable(file.layer);
  } finally {
    await handle.close();
  }
  if (bytes.byteLength > maxBytes) {
    return refusal("policy_too_large", "the policy file exceeds the size cap", [file.layer]);
  }
  try {
    return { kind: "text", text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) };
  } catch {
    return refusal("policy_invalid", "the policy file is not UTF-8 text", [file.layer]);
  }
}

/** The file's parsed data: JSON with no reviver, or YAML through the injected seam. */
async function parseText(
  file: PolicyFile,
  text: string,
  deps: PolicyFileDeps,
  options: CallOptions,
): Promise<Result<unknown, Refusal>> {
  if (extname(file.path) === ".json") {
    try {
      return ok(JSON.parse(text) as unknown);
    } catch {
      return err(refusal("policy_invalid", "the policy file is not JSON", [file.layer]));
    }
  }
  if (deps.yaml === undefined) {
    return err(
      refusal("seam_missing", "a YAML policy file needs the injected YAML parse seam", [
        file.layer,
      ]),
    );
  }
  const parsed = await deps.yaml.parse(text, options);
  return parsed.ok
    ? parsed
    : err(
        refusal(parsed.error.code, parsed.error.reason, [file.layer, ...(parsed.error.path ?? [])]),
      );
}

/**
 * Reads the host's policy files. Refuses `config_invalid` for the arguments, and for a file
 * `policy_unreadable`, `policy_too_large`, `policy_invalid` (not UTF-8 or not JSON), `seam_missing`
 * (YAML with no seam), the YAML seam's codes and `parsePolicy`'s codes, at a path whose first member
 * is the file's layer.
 */
export async function readPolicyFiles(
  files: readonly PolicyFile[],
  deps: PolicyFileDeps = {},
  options: PolicyFileOptions = {},
): Promise<Result<HostPolicies, Refusal>> {
  const maxBytes = options.maxBytes ?? MAX_BYTES;
  const bad = checkFiles(files, maxBytes);
  if (bad) {
    return err(bad);
  }

  const policies: PolicyLayerInput[] = [];
  for (const file of files) {
    const read = await readText(file, maxBytes, options);
    if (read.kind === "refused") {
      return err(read);
    }
    if (read.kind === "absent") {
      continue;
    }
    const value = await parseText(file, read.text, deps, options);
    if (!value.ok) {
      return value;
    }
    const document = parsePolicy(value.value);
    if (!document.ok) {
      const { code, reason, path } = document.error;
      return err(refusal(code, reason, [file.layer, ...(path ?? [])]));
    }
    policies.push(Object.freeze({ layer: file.layer, document: value.value }));
  }

  const absent = LAYERS.filter((l) => !policies.some((p) => p.layer === l));
  return ok(Object.freeze({ policies: Object.freeze(policies), absent: Object.freeze(absent) }));
}
