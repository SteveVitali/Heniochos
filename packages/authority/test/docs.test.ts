// T74 AC2, AC5 and AC6 (REQ-SEC-205, REQ-ARCH-811, REQ-SEC-644, -700, -701, -733, -734): the authority
// docs page. It names the smallest adopter, which imports `contracts` and `authority` only; its ports
// table names public exports; its threat model states the attacker-controlled surfaces, assets,
// principal-intent boundary, TCB and residual side channels for each admitted profile; its claim tiers
// table equals `CLAIM_TIERS` and its claim-advancement rule `CLAIM_LAYERS`; it refuses stronger hosted
// flow claims and keeps the provider-only and the implicit and temporal residuals; and it keeps the
// approval-fatigue observation open, with the read-only command preset as its comparison (A-14).
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CLAIM_LAYERS, CLAIM_TIERS, GRANT_PRESETS } from "@heniochos/authority";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const PAGE = read("../README.md");
const section = (h: string) => {
  const at = PAGE.indexOf(`\n## ${h}\n`);
  expect(at, h).toBeGreaterThan(0);
  const next = PAGE.indexOf("\n## ", at + 1);
  return PAGE.slice(at, next < 0 ? undefined : next);
};
const cells = (row: string) => row.split("|").slice(1, -1);

describe("the authority docs page (T74)", () => {
  it("names the smallest adopter, which imports contracts and authority only, and public ports", () => {
    const adoption = section("Adopting `authority` by hand");
    const example = /`(examples\/authority\/[a-z]+\.ts)`/u.exec(adoption)?.[1] as string;
    const file = fileURLToPath(new URL(`../../../${example}`, import.meta.url));
    expect(existsSync(file)).toBe(true);
    const from = [...readFileSync(file, "utf8").matchAll(/ from "([^"]+)";/gu)].map((m) => m[1]);
    expect(new Set(from.map((f) => f?.split("/").slice(0, 2).join("/")))).toEqual(
      new Set(["@heniochos/contracts", "@heniochos/authority"]),
    );
    const exported = Object.keys(
      (JSON.parse(read("../api/index.api.json")) as { exports: object }).exports,
    );
    const ports = section("Standalone ports");
    const named = [...ports.matchAll(/`([A-Za-z]+)`/gu)].map((m) => m[1] as string);
    expect(named.length).toBeGreaterThan(8);
    expect(named.filter((n) => !exported.includes(n))).toEqual([]);
    const release = section("Release actions");
    for (const code of [
      "release_authority_required",
      "feature_unavailable",
      "invalid_params",
      "release_outcome_ambiguous",
    ]) {
      expect(release, code).toContain(`\`${code}\``);
    }
  });

  it("states the threat model's five items for each admitted profile (REQ-SEC-700)", () => {
    const model = section("Threat model per admitted profile");
    for (const item of [
      "Attacker-controlled surfaces",
      "Assets",
      "Principal-intent boundary",
      "TCB",
    ]) {
      expect(model, item).toContain(`- **${item}.**`);
    }
    const header = cells(model.split("\n").find((l) => l.startsWith("| profile |")) ?? "");
    expect(header.map((c) => c.trim())).toEqual([
      "profile",
      "attacker-controlled surfaces it adds",
      "assets it exposes",
      "principal-intent boundary",
      "TCB",
      "residual side channels",
    ]);
    for (const id of Object.keys(GRANT_PRESETS)) {
      const row = model.split("\n").find((l) => l.startsWith(`| \`${id}\` |`)) ?? "";
      expect(cells(row).filter((c) => c.trim().length > 0).length, id).toBe(6);
    }
  });

  it("keeps the claim tiers distinct as CLAIM_TIERS states them, with the advancement rule (REQ-SEC-701, -734)", () => {
    const claims = section("Claim tiers");
    for (const [tier, t] of Object.entries(CLAIM_TIERS)) {
      expect(claims, tier).toContain(
        `| ${tier} | ${t.claim} | ${t.built ? "yes" : "no"} | ${t.layer} | ${t.open.join(", ")} |`,
      );
    }
    expect(claims).toContain(`in the order of\n\`CLAIM_LAYERS\`: ${CLAIM_LAYERS.join(", then ")}`);
    expect(claims).toContain("A gate that has not run stays open");
  });

  it("refuses stronger hosted flow claims and keeps the residuals (REQ-SEC-733)", () => {
    const claims = section("Claim tiers");
    expect(claims).toContain("This part makes no stronger hosted flow claim");
    for (const residual of [
      "DNS, resolver-address and domain-fronting channels",
      "implicit flows",
      "temporal flows",
    ]) {
      expect(claims, residual).toContain(residual);
    }
  });

  it("keeps approval fatigue open until LV-04, with the read-only command preset as its comparison (REQ-SEC-644)", () => {
    const open = section("Open observations");
    for (const s of [
      "OBS-S3-003",
      "stays open until LV-04 runs",
      "`heniochos/preset/readonly-commands@1`",
      "A-14",
      "INJ-04g",
      "none of its claims is\nlive-verified",
    ]) {
      expect(open, s).toContain(s);
    }
    expect(Object.keys(GRANT_PRESETS)).toContain("heniochos/preset/readonly-commands@1");
  });
});
