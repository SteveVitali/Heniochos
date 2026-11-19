// Adopting the `documents` part through `@heniochos/documents-yaml`, its C0 package, with no other
// Heniochos part: a hand-rolled loop reads an Agent Skill's frontmatter through the YAML parse seam and
// lists the skill in its system prompt. The parser evaluates nothing: a tag, an anchor, an alias, a
// merge key or a duplicate key is refused, and each parse runs in a terminable worker under the bounds
// the loop states. No kernel, composer or server is loaded.
import type { JsonValue } from "@heniochos/contracts";
import type { ModelRequest } from "@heniochos/contracts/model";
import { YAML_DEFAULTS, createYamlParser } from "@heniochos/documents-yaml";

const SKILL = "name: pdf-forms\ndescription: Fill and check PDF forms\n";
const HOSTILE = "name: !!js/function 'function () { return 1 }'\n";

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export async function adopt(): Promise<{
  readonly attach: { beforeModel(request: ModelRequest): Promise<ModelRequest> };
}> {
  const parser = createYamlParser({ ...YAML_DEFAULTS, maxBytes: 4096, deadlineMs: 20_000 });
  const skill = await parser.parse(SKILL);
  const hostile = await parser.parse(HOSTILE);
  if (!skill.ok || hostile.ok || hostile.error.code !== "yaml_tag") {
    throw new Error("the frontmatter reads, and the executable tag is refused");
  }
  const { name, description } = skill.value as { readonly [key: string]: JsonValue };
  const listing = `Available skill ${String(name)}: ${String(description)}`;
  return {
    attach: {
      beforeModel: async (request) => ({
        ...request,
        system: [...request.system, { type: "text", text: listing }],
      }),
    },
  };
}
