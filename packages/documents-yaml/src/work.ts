/**
 * One unit of untrusted document work, as the bounded worker (bounded.ts) runs it (SD-053; ADR-125;
 * REQ-PLAT-227; L3 F5). A YAML parse runs the inert read (parse.ts). A schema check first requires
 * every reference to be local (`#…`) and the dialect to be the one trusted meta-schema registry (JSON
 * Schema 2020-12), then runs `contracts`' bounded, code-free check (REQ-PLAT-226), whose `format` is
 * an annotation, so no format function from any registry takes part. Plain data in, plain data out.
 */
import {
  type CheckBounds,
  type CheckFailure,
  JSON_SCHEMA_2020_12,
  type JsonValue,
  type Refusal,
  type Result,
  check,
  err,
  refusal,
} from "@heniochos/contracts";
import { type YamlLimits, parseYaml } from "./parse.js";

export type Job =
  | { readonly op: "yaml"; readonly text: string; readonly limits: YamlLimits }
  | {
      readonly op: "schema";
      readonly schema: unknown;
      readonly value: unknown;
      readonly bounds: CheckBounds;
    };
export type JobResult = Result<JsonValue, Refusal | CheckFailure>;

const REFS = new Set(["$ref", "$dynamicRef", "$recursiveRef"]);
const TRUSTED_DIALECTS = new Set([JSON_SCHEMA_2020_12, `${JSON_SCHEMA_2020_12}#`]);

/** The first reference that leaves the schema, or dialect outside the trusted registry, as a refusal; null when every one is local. Walks at most `maxNodes` values. */
export function nonLocal(schema: unknown, maxNodes: number): Refusal | null {
  let nodes = 0;
  const stack: [unknown, (string | number)[]][] = [[schema, []]];
  while (stack.length > 0) {
    const [v, path] = stack.pop() as [unknown, (string | number)[]];
    if ((nodes += 1) > maxNodes) {
      return refusal(
        "schema_too_large",
        "the schema holds more values than the check allows",
        path,
      );
    }
    if (v === null || typeof v !== "object") {
      continue;
    }
    for (const [k, x] of Object.entries(v)) {
      if (REFS.has(k) && !Array.isArray(v) && (typeof x !== "string" || !x.startsWith("#"))) {
        return refusal(
          "schema_ref_not_local",
          "a reference resolves inside the schema: remote and registry references are refused",
          [...path, k],
        );
      }
      if (
        k === "$schema" &&
        !Array.isArray(v) &&
        (typeof x !== "string" || !TRUSTED_DIALECTS.has(x))
      ) {
        return refusal(
          "schema_registry_untrusted",
          "the schema names a meta-schema outside the trusted registry",
          [...path, k],
        );
      }
      stack.push([x, [...path, Array.isArray(v) ? Number(k) : k]]);
    }
  }
  return null;
}

/** Runs `job` in the current thread. */
export function runJob(job: Job): JobResult {
  if (job.op === "yaml") {
    return parseYaml(job.text, job.limits);
  }
  const outside = nonLocal(job.schema, job.bounds.maxNodes);
  return outside === null ? check(job.schema, job.value, job.bounds) : err(outside);
}
