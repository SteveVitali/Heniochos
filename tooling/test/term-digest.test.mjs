// T4 AC5 (SD-008; REQ-ARCH-1504): the term-list digest check and its exemptions, by location only.
// The digest is of a dummy list made here; the real list is never opened or hashed.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import registry from "../lv11/registry.mjs";
import { DIGEST_EXEMPTIONS, termDigestCheck } from "../sweeps/term-digest.mjs";
import { tempDir } from "./helpers.mjs";
import { cli, repo } from "./repo.mjs";

const filler = (n) => Array.from({ length: n }, (_, i) => `filler line ${i + 1}`).join("\n");
/** `count` filler lines with `text` as line `line`. */
const at = (line, text, count = line + 2) =>
  `${filler(count)
    .split("\n")
    .map((l, i) => (i + 1 === line ? text : l))
    .join("\n")}\n`;

function fixture() {
  const list = join(tempDir(), "terms.txt");
  writeFileSync(list, "dummyterm\nsecondterm\n");
  const digest = createHash("sha256").update(readFileSync(list)).digest("hex");
  const b64 = Buffer.from(digest, "hex").toString("base64");
  const { root } = repo({
    "full.txt": `first\nrecorded ${digest}\n`,
    "upper.md": `${digest.slice(0, 8).toUpperCase()} at the start\n`,
    "seven.txt": `only ${digest.slice(0, 7)} here\n`,
    "b64.json": `{ "integrity": "sha256-${b64}" }\n`,
    "other.txt": `${"0".repeat(64)}\n`,
    "docs/research/A1_artifacts/local-input-hashes.txt": at(
      41,
      `confidentiality-terms.txt sha256=${digest}`,
    ),
    "docs/planning/DECISIONS.md": `${at(199, `prefix ${digest.slice(0, 16)}`, 199)}${digest.slice(0, 16)} one line off\n`,
    "docs/research/A1_inputs_and_obligations.md": at(81, `prefix ${digest.slice(0, 12)}`),
    "docs/planning/registers/observation-obligations.csv": at(25, `OBS-007,${digest}`),
  });
  return { root, list, digest, env: { CONF_TERMS: list, CONF_TERMS_FLOOR: "2" } };
}

describe("the REQ-ARCH-1504 term-list digest check (AC5)", () => {
  it("finds the full digest (either case, or base64) and an 8-hex prefix, ignores a 7-hex prefix, and honours the exemptions", () => {
    const { root, env } = fixture();
    const { findings } = termDigestCheck.run({ root, env });
    expect(findings.map((f) => `${f.code} ${f.path}:${f.line}:${f.column}`).sort()).toEqual([
      "term-list-digest b64.json:1:24",
      "term-list-digest docs/planning/registers/observation-obligations.csv:25:9",
      "term-list-digest full.txt:2:10",
      "term-list-digest-prefix docs/planning/DECISIONS.md:200:1",
      "term-list-digest-prefix upper.md:1:1",
    ]);
    expect(findings.every((f) => f.rule === "REQ-ARCH-1504")).toBe(true);
  });

  it("prints neither the digest nor any prefix of it, and fails closed without the term list", () => {
    const { root, digest, env } = fixture();
    const r = cli("tooling/sweeps/confidentiality.mjs", ["--root", root], { env });
    expect(r.status).toBe(1);
    expect(r.output).toContain("REQ-ARCH-1504 term-list-digest full.txt:2:10");
    for (let n = 6; n <= 64; n += 2) {
      expect(r.output.toLowerCase()).not.toContain(digest.slice(0, n));
    }
    expect(r.output).not.toContain(Buffer.from(digest, "hex").toString("base64").slice(0, 10));
    expect(termDigestCheck.run({ root, env: { CONF_TERMS_FLOOR: "2" } }).findings).toEqual([
      {
        rule: "SD-007",
        code: "term-list-unreadable",
        path: "local-only-docs/confidentiality-terms.txt",
        line: null,
        column: null,
      },
    ]);
  });

  it("lists exactly the exempt line by path and the three records by location that REQ-ARCH-1504 and Appendix B.4 name", () => {
    expect(
      DIGEST_EXEMPTIONS.map(({ path, line, by, upTo }) => `${by} ${path}:${line} ${upTo}`),
    ).toEqual([
      "path docs/research/A1_artifacts/local-input-hashes.txt:41 64",
      "location docs/planning/DECISIONS.md:199 16",
      "location docs/research/A1_inputs_and_obligations.md:81 16",
      "location docs/planning/registers/observation-obligations.csv:25 16",
    ]);
    expect(Object.isFrozen(DIGEST_EXEMPTIONS) && DIGEST_EXEMPTIONS.every(Object.isFrozen)).toBe(
      true,
    );
    expect(registry.find((e) => e.id === "arch-1504.term-list-digest")).toMatchObject({
      requirements: ["REQ-ARCH-1504"],
      decisions: ["SD-007", "SD-008"],
    });
  });
});
