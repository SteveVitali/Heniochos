// The third-party notices of a packed package, checked after extraction as T16's notice check does
// (REQ-PLAT-203, REQ-PLAT-204; ADR-091, ADR-175; D-T45-1). Every copied-source ledger entry that names a
// workspace package as its destination is bound to that package's packed tarball: the tarball, extracted
// by `tar`, carries the retained notice, and the notice reproduces the upstream file the entry names
// unchanged, read from the installed artifact. The expectations come from the ledger, never from a list
// kept here. The packed tarballs go to a temporary directory that is removed.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { installedPackages } from "../admission/install.mjs";
import { carriesText } from "../admission/licence.mjs";
import { licenceAdmissionCheck, noticesCheck } from "../admission/licence-checks.mjs";
import { extractArtifact, readLedger } from "../admission/notices.mjs";
import { trusted } from "../admission/supply-checks.mjs";
import { describeArtifact, pnpmBin } from "../pack/harness.mjs";

const squash = (s) => s.replace(/\s+/g, " ").trim();

describe("third-party notices carried by packed packages (REQ-PLAT-203, REQ-PLAT-204)", () => {
  it("binds and carries each ledger notice in its destination's tarball, reproducing the upstream file unchanged", async () => {
    const rules = trusted(REPO_ROOT).policy.rules.licence;
    const ledger = readLedger(REPO_ROOT);
    const installed = installedPackages(REPO_ROOT) ?? [];
    const packages = [
      ...new Set(
        ledger.entries
          .filter((e) => e.destination.shipped.some((p) => /third[-_]?party[-_]?notices?/i.test(p)))
          .map((e) => e.destination.package),
      ),
    ];
    expect(packages.length).toBeGreaterThan(0);
    const out = mkdtempSync(join(tmpdir(), "heniochos-notices-"));
    try {
      for (const name of packages) {
        const member = listMembers(REPO_ROOT).find((m) => m.name === name);
        const r = run(pnpmBin(), ["pack", "--pack-destination", out], { cwd: member.dir });
        const tgz = r.stdout
          .trim()
          .split("\n")
          .reverse()
          .find((l) => l.trim().endsWith(".tgz"))
          ?.trim();
        expect(r.status, name).toBe(0);
        const artifact = describeArtifact(tgz);
        expect(
          (await noticesCheck.run({ root: REPO_ROOT, artifacts: [artifact], now: new Date() }))
            .findings,
          name,
        ).toEqual([]);
        expect(
          (
            await licenceAdmissionCheck.run({
              root: REPO_ROOT,
              artifacts: [artifact],
              now: new Date(),
            })
          ).findings ?? [],
          name,
        ).toEqual([]);
        const files = new Map(extractArtifact(tgz).map((f) => [f.path, f.text ?? ""]));
        for (const e of ledger.entries.filter((x) => x.destination.package === name)) {
          const pkg = installed.find(
            (p) =>
              p.manifest.name === e.upstream.artifact?.name &&
              p.manifest.version === e.upstream.artifact?.version,
          );
          expect(pkg, e.id).toBeTruthy();
          const upstream = readFileSync(
            join(REPO_ROOT, dirname(pkg.path), e.upstream.path),
            "utf8",
          );
          for (const p of e.destination.shipped) {
            const carried = files.get(p) ?? "";
            expect(squash(carried).includes(squash(upstream)), `${e.id} in ${p}`).toBe(true);
            expect(carriesText(carried, rules, e.grant), `${e.id}: ${e.grant} text`).toBe(true);
          }
        }
      }
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }, 120_000);
});
