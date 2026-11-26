import "./no-network.js";
// T81's checks over committed files, which the kit-ready cases leave out: every index item, load fact
// and delivery label the loader produces is valid against its committed schema; the pin it validates
// against is A2's Agent Skills row; its refusal codes are snake_case and apart from the YAML seam's;
// and it states no `skill.*` kind at C0 (ADR-265).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check, kindTable } from "@heniochos/contracts";
import { YAML_REFUSAL_CODES } from "@heniochos/contracts/compose";
import { SKILLS_PIN, SKILL_REFUSALS, TRUST_SCHEMAS } from "@heniochos/instructions";
import { describe, expect, it } from "vitest";
import { FMT_TREE, LINT_TREE } from "./fixtures/skills.fixture.js";
import { AUTH, rig } from "./skill-support.js";
import { committedSchema } from "./support.js";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../../../${p}`, import.meta.url)), "utf8");

describe("the skills loader against its committed schemas and pin", () => {
  it("produces index items, load facts and labels valid against their committed schemas", async () => {
    const r = await rig({ "a/fmt": FMT_TREE, "c/lint": LINT_TREE });
    try {
      const sources = [
        (await r.admitted("a/fmt", "team")).source,
        (await r.admitted("c/lint", "team")).source,
      ];
      const cat = await r.skills.catalogue(sources);
      expect(cat.ok).toBe(true);
      if (!cat.ok) {
        return;
      }
      const index = await r.skills.index(cat.value);
      const act = await r.skills.activate(cat.value, {
        by: "principal",
        skill: "fmt",
        authSession: AUTH,
      });
      const res = act.ok
        ? await r.skills.read(act.value, { path: "references/style.md", by: "model" })
        : act;
      expect(index.ok && act.ok && res.ok).toBe(true);
      if (!index.ok || !act.ok || !res.ok) {
        return;
      }
      for (const item of index.value.items) {
        expect(check(committedSchema("heniochos/skill-index-item@1"), item).ok, item.name).toBe(
          true,
        );
      }
      const drafts = [
        ...cat.value.drafts,
        ...index.value.delivery.drafts,
        ...act.value.body.drafts,
        ...res.value.drafts,
      ];
      expect(drafts.map((d) => d.kind)).toContain("trust.load.verified");
      for (const d of drafts) {
        expect(d.schema).toEqual(TRUST_SCHEMAS[d.kind as keyof typeof TRUST_SCHEMAS]);
        expect(check(committedSchema(d.schema.id), d.payload).ok, d.kind).toBe(true);
      }
      for (const d of [index.value.delivery, act.value.body, res.value]) {
        expect(check(committedSchema("heniochos/flow-label@1"), d.label).ok, d.stage).toBe(true);
        expect(check(committedSchema("heniochos/labeled-ref@1"), d.delivered).ok, d.stage).toBe(
          true,
        );
      }
    } finally {
      r.done();
    }
  });

  it("validates against A2's pinned Agent Skills commit and file", () => {
    const row = read("docs/research/A2_artifacts/standards-pins.csv")
      .split("\n")
      .find((l) => l.startsWith("Agent Skills,"));
    expect(row).toContain(`${SKILLS_PIN.repository}@${SKILLS_PIN.commit}:${SKILLS_PIN.file}`);
  });

  it("names its refusals in snake_case, apart from the YAML seam's codes", () => {
    for (const code of Object.keys(SKILL_REFUSALS)) {
      expect(code).toMatch(/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u);
      expect(YAML_REFUSAL_CODES as readonly string[]).not.toContain(code);
    }
  });

  it("states no skill.* kind at C0: the registry's owner, skills, names no part (ADR-265)", () => {
    const skill = kindTable.filter((k) => k.kind.startsWith("skill."));
    expect(skill.length).toBeGreaterThan(0);
    expect(skill.every((k) => k.owner === "skills" && k.maxBodyBytes === "unknown")).toBe(true);
  });
});
