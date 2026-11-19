// LV-11 checks over the built `contracts` pure functions (ADR-024, ADR-025), so the composed
// build's own code is exercised, not only the package's test suite:
// - `plat-226.bounded-check` (REQ-PLAT-226): in a child process whose every code-generation route
//   is trapped, `check` validates a crafted untrusted schema without reaching one, refuses an input
//   over its bounds and an executable extension, and never calls a registered format callback;
// - `dx-158.canonical-vectors` (REQ-DX-158): `canonicalize`, `digest` and `keyedDigest` reproduce
//   the committed golden vectors, and refuse integers past 2^53 − 1 and non-finite numbers;
// - `dx-153.idempotency-vectors` (REQ-DX-153): the `run` subpath's `idempotencyKey` reproduces its
//   committed golden vectors (computed outside Node) and refuses an effect ordinal below 1.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { finding, rel, run } from "../lib/common.mjs";

const CONTRACTS = (root) => join(root, "packages", "contracts");
const VECTORS = "packages/contracts/test/fixtures/canonical-vectors.json";
const KEY_VECTORS = "packages/contracts/test/fixtures/idempotency-vectors.json";
const TRAP = "packages/contracts/test/fixtures/deny-codegen.mjs";

const PROBE = `
const C = await import(process.argv[1]);
const { Format } = await import("typebox/format");
let called = 0;
Format.Set("heniochos-probe", () => { called += 1; return false; });
const crafted = { $id: "urn:x:');globalThis.pwned=1;('", type: "object", required: ["a'); globalThis.pwned = 1; //"],
  properties: { "a'); globalThis.pwned = 1; //": { type: "string", pattern: "^[a-z]+$", format: "heniochos-probe" } },
  $defs: { node: { type: "array", prefixItems: [{ $ref: "#/$defs/node" }] } }, additionalProperties: { $ref: "#/$defs/node" } };
const key = "a'); globalThis.pwned = 1; //";
const r = (x) => (x.ok ? "ok" : x.error.kind === "refused" ? x.error.code : "invalid");
const deep = JSON.parse("[".repeat(80) + "]".repeat(80));
console.log(JSON.stringify({
  results: [r(C.check(crafted, { [key]: "ok" })), r(C.check(crafted, { [key]: "NO" })), r(C.check(crafted, {})), r(C.check({ type: "array" }, deep)),
    r(C.check({ "~refine": [{ check: "x" }] }, 1)), r(C.check({ type: "string" }, "x".repeat(65), { maxStringLength: 64 }))],
  called, reached: globalThis.__codegen, pwned: globalThis.pwned ?? null }));
`;
const EXPECTED = {
  results: [
    "ok",
    "invalid",
    "invalid",
    "value_too_deep",
    "schema_extension_refused",
    "value_string_too_long",
  ],
  called: 0,
  reached: [],
  pwned: null,
};

export const boundedCheckCheck = {
  run({ root }) {
    const dir = CONTRACTS(root);
    const entry = join(dir, "dist", "index.js");
    if (!existsSync(entry)) {
      throw new Error("contracts is not built");
    }
    const r = run(
      process.execPath,
      [
        "--import",
        pathToFileURL(join(root, TRAP)).href,
        "--input-type=module",
        "-e",
        PROBE,
        pathToFileURL(entry).href,
      ],
      { cwd: dir },
    );
    let out = null;
    try {
      out = JSON.parse(r.stdout);
    } catch {
      /* reported below */
    }
    const ok = r.status === 0 && JSON.stringify(out) === JSON.stringify(EXPECTED);
    return {
      findings: ok
        ? []
        : [
            finding(
              "REQ-PLAT-226",
              "bounded-check-probe-failed",
              rel(root, join(dir, "src", "check.ts")),
            ),
          ],
    };
  },
};

export const canonicalVectorsCheck = {
  async run({ root }) {
    const entry = join(CONTRACTS(root), "dist", "index.js");
    if (!existsSync(entry)) {
      throw new Error("contracts is not built");
    }
    const C = await import(pathToFileURL(entry).href);
    const fixture = JSON.parse(readFileSync(join(root, VECTORS), "utf8"));
    const key = Uint8Array.from(Buffer.from(fixture.keyHex, "hex"));
    const out = [];
    for (const v of fixture.vectors) {
      if (
        C.canonicalize(v.input).value !== v.canonical ||
        C.digest(v.input).value !== v.digest ||
        C.keyedDigest(key, v.input).value !== v.keyedDigest
      ) {
        out.push(finding("REQ-DX-158", "canonical-vector-mismatch", VECTORS));
      }
    }
    for (const [bad, code] of [
      [2 ** 53, "unsafe_integer"],
      [-(2 ** 53), "unsafe_integer"],
      [1e300, "unsafe_integer"],
      [Number.NaN, "non_finite_number"],
      [Number.POSITIVE_INFINITY, "non_finite_number"],
    ]) {
      const results = [
        C.canonicalize({ a: [bad] }),
        C.digest({ a: [bad] }),
        C.keyedDigest(key, { a: [bad] }),
      ];
      if (results.some((x) => x.ok || x.error.code !== code)) {
        out.push(
          finding(
            "REQ-DX-158",
            "canonical-refusal-missing",
            rel(root, join(CONTRACTS(root), "src", "canonical.ts")),
          ),
        );
      }
    }
    return { findings: out };
  },
};

export const idempotencyVectorsCheck = {
  async run({ root }) {
    const entry = join(CONTRACTS(root), "dist", "run", "index.js");
    if (!existsSync(entry)) {
      throw new Error("contracts is not built");
    }
    const { idempotencyKey } = await import(pathToFileURL(entry).href);
    const { vectors } = JSON.parse(readFileSync(join(root, KEY_VECTORS), "utf8"));
    const out = [];
    if (
      !vectors.length ||
      vectors.some(
        (v) =>
          JSON.stringify(idempotencyKey(v.runId, v.effect)) !==
          JSON.stringify({ ok: true, value: v.key }),
      )
    ) {
      out.push(finding("REQ-DX-153", "idempotency-vector-mismatch", KEY_VECTORS));
    }
    if (idempotencyKey("run-1", 0).ok) {
      out.push(
        finding(
          "REQ-DX-153",
          "idempotency-refusal-missing",
          rel(root, join(CONTRACTS(root), "src", "run", "rules.ts")),
        ),
      );
    }
    return { findings: out };
  },
};
