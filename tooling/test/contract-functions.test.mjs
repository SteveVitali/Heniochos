// The LV-11 checks over the built contracts functions (REQ-PLAT-226, REQ-DX-158, REQ-DX-153; ADR-024,
// ADR-025, ADR-051): all pass on the real build, and each vectors check fails on a tampered vector.
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  boundedCheckCheck,
  canonicalVectorsCheck,
  idempotencyVectorsCheck,
} from "../schema/contract-functions.mjs";
import { tempDir } from "./helpers.mjs";

const VECTORS = "packages/contracts/test/fixtures/canonical-vectors.json";
const KEY_VECTORS = "packages/contracts/test/fixtures/idempotency-vectors.json";

describe("LV-11 checks over the contracts functions", () => {
  it("pass on the real build", async () => {
    expect(boundedCheckCheck.run({ root: REPO_ROOT })).toEqual({ findings: [] });
    expect(await canonicalVectorsCheck.run({ root: REPO_ROOT })).toEqual({ findings: [] });
    expect(await idempotencyVectorsCheck.run({ root: REPO_ROOT })).toEqual({ findings: [] });
  });

  it("the idempotency vectors check fails on a tampered golden key, and on an empty vector list", async () => {
    const root = tempDir();
    mkdirSync(join(root, "packages", "contracts", "test", "fixtures"), { recursive: true });
    symlinkSync(
      join(REPO_ROOT, "packages", "contracts", "dist"),
      join(root, "packages", "contracts", "dist"),
    );
    const fixture = JSON.parse(readFileSync(join(REPO_ROOT, KEY_VECTORS), "utf8"));
    for (const vectors of [
      [{ ...fixture.vectors[0], effect: fixture.vectors[0].effect + 1 }],
      [],
    ]) {
      writeFileSync(join(root, KEY_VECTORS), JSON.stringify({ vectors }));
      expect(
        (await idempotencyVectorsCheck.run({ root })).findings.map(
          (f) => `${f.rule} ${f.code} ${f.path}`,
        ),
      ).toEqual([`REQ-DX-153 idempotency-vector-mismatch ${KEY_VECTORS}`]);
    }
  });

  it("the vectors check fails on a tampered golden vector", async () => {
    const root = tempDir();
    mkdirSync(join(root, "packages", "contracts", "test", "fixtures"), { recursive: true });
    symlinkSync(
      join(REPO_ROOT, "packages", "contracts", "dist"),
      join(root, "packages", "contracts", "dist"),
    );
    const fixture = JSON.parse(readFileSync(join(REPO_ROOT, VECTORS), "utf8"));
    fixture.vectors[0].digest = `sha256:${"0".repeat(64)}`;
    writeFileSync(join(root, VECTORS), JSON.stringify(fixture));
    expect(
      (await canonicalVectorsCheck.run({ root })).findings.map(
        (f) => `${f.rule} ${f.code} ${f.path}`,
      ),
    ).toEqual([`REQ-DX-158 canonical-vector-mismatch ${VECTORS}`]);
  });
});
