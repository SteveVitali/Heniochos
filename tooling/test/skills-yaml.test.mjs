// T81 (REQ-KRN-707, REQ-SCOPE-205; ADR-265): the skills cases' fixture parser serves recorded answers
// to the YAML parse seam. This holds each recorded answer equal to the real `documents-yaml`
// parser's, and the built loader's verdict over the real parser equal to each corpus entry's.
// `instructions` has no `documents-yaml` edge (package-graph.csv row 30; the composition binds the
// seam), so the binding is checked here over the built packages, as T67's static-prefix test does.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  CORPUS,
  TREE_YAML,
  skillText,
} from "../../packages/instructions/test/fixtures/skills.fixture.ts";

const documents = await import(join(REPO_ROOT, "packages/documents-yaml/dist/index.js"));
const instructions = await import(join(REPO_ROOT, "packages/instructions/dist/index.js"));
// An ample deadline: these parses are not about time (T34a).
const parser = documents.createYamlParser({ ...documents.YAML_DEFAULTS, deadlineMs: 20_000 });
const isRefusal = (v) => v !== null && typeof v === "object" && "refused" in v;

describe("the skills corpus over the real YAML seam", () => {
  it("records the real parser's answer for every fixture text", async () => {
    for (const e of [...CORPUS, ...TREE_YAML]) {
      const got = await parser.parse(e.yaml);
      if (isRefusal(e.parsed)) {
        expect(got.ok ? "ok" : got.error.code, e.yaml).toBe(e.parsed.refused);
      } else {
        expect(got, e.yaml).toEqual({ ok: true, value: e.parsed });
      }
    }
  });

  it("gives each corpus entry its expected verdict through the built loader", async () => {
    for (const e of CORPUS) {
      const bytes = new TextEncoder().encode(skillText(e.yaml));
      const got = await instructions.readSkillFile(bytes, e.directory ?? "fmt", parser);
      // A YAML refusal's path continues past `frontmatter` with the parser's own location.
      const depth = e.expect === "ok" ? 0 : e.expect.path.length;
      const verdict = got.ok
        ? "ok"
        : { code: got.error.code, path: got.error.path.slice(0, depth) };
      expect(verdict, e.id).toEqual(e.expect);
    }
  });
});
