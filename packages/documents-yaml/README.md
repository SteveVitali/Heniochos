# @heniochos/documents-yaml

The YAML parse seam of the `documents` part. It reads one YAML document into plain JSON data,
evaluating nothing, and checks untrusted values against untrusted JSON Schemas. Each unit of work
runs in a fresh, terminable worker under the bounds its caller states. It is the `documents` part's
only package at C0: definition documents and their loader are C1. A composition injects it (into
`instructions`, to read skill frontmatter); no core part imports it. Its dependencies are
`@heniochos/contracts` and the pinned parser `yaml@2.9.1`, and nothing runs at import.

This package contains no third-party proprietary material.

## The YAML parse seam

`createYamlParser(config)` returns a `BoundedYamlParser`, which implements `YamlParser` from
`@heniochos/contracts/compose`: `parse(text, options?)` resolves to a `Result` holding the document's
value, or a typed `Refusal` whose code is one of `YAML_REFUSAL_CODES`. The text is read as YAML 1.2
under the core schema, and the value is a literal: null, a boolean, a finite number, a string, a
sequence or a mapping with string keys. Typed references, bindings and parameter placeholders are
data of those forms; a later schema stage gives them meaning, and nothing is coerced, so a date stays
a string. An empty document is `null`.

## What a parse refuses

| Code | Input |
|---|---|
| `yaml_tag` | an explicit tag, custom (`!x`, `!!js/function`) or standard (`!!str`): nothing is constructed |
| `yaml_anchor`, `yaml_alias` | an anchor or an alias: a document is read without expansion |
| `yaml_merge_key` | a `<<` merge key |
| `yaml_duplicate_key` | a mapping with a key twice |
| `yaml_key_not_string` | a number, sequence or other non-string key |
| `yaml_value_not_literal` | `.inf`, `.nan` or another value that is not a literal |
| `yaml_multiple_documents`, `yaml_syntax` | more than one document, or text that is not well formed |
| `yaml_too_large`, `yaml_too_deep`, `yaml_too_many_nodes` | input over a cap |
| `work_deadline_exceeded`, `work_failed` | work past its deadline, or a worker that stopped without a result |

A refusal's reason and path name the rule and the place, never the input.

## Bounds and the terminable worker

The configuration is four bounds, each required: `maxBytes` (UTF-8 bytes of input), `maxDepth`
(nesting, the root at depth 0), `maxNodes` (keys and values counted) and `deadlineMs`. A missing or
out-of-range bound is refused at construction, `config_invalid`. `YAML_DEFAULTS` holds the declared
defaults. Each `parse` and `check` starts a fresh `worker_threads` worker with fixed heap and stack
limits, no inherited execution flags and an empty environment; the deadline runs from the job's start,
once the worker has loaded its runner, and a worker that has not loaded it within a fixed startup limit
is terminated, `work_failed`. At the deadline the worker is terminated, so work that would run past its bound stops, and
the call resolves `work_deadline_exceeded`. On abort the worker is terminated and the call rejects
with the caller's `signal.reason`.

## Untrusted schemas

`check(schema, value, options?)` checks an untrusted value against an untrusted schema in the same
bounded worker. Every `$ref` must be local to the schema (`#…`), or it is refused
`schema_ref_not_local`; a `$schema` other than JSON Schema 2020-12, the one trusted meta-schema
registry, is refused `schema_registry_untrusted`. The check is `contracts`' bounded, code-free
`check`, with `maxDepth`, `maxNodes` and `maxBytes` (as the longest string) as its bounds; `format`
is an annotation, so no format function from any registry takes part. An invalid value is a typed
`invalid` result with its issues.

## Knobs

`YAML_PARSER_KNOBS` is the parser's `KnobRegistration`: each bound declared as a `KnobSpec` with its
schema and default, the reader the parser reads it through (`readKnobs`), and its effect test.
`knobParity` holds over it, and the `documents` kit's S4 runs each effect test.

## Conformance kit

`test/kit.ts` is the `documents` part's kit, run by testkit's `runStandalone` and by the LV-11 check
`krn-221.conformance-kits`. Its construction refuses each missing bound. Its adoption is the smallest
adopter: a hand-rolled loop reads a skill's frontmatter and lists the skill in its system prompt,
loading no kernel, composer or server (`arch-901.standalone-set`). S3 runs the read, refusal, cap
and bounded-work cases. S4 fires each cap at its boundary and shows the deadline terminating a large
input that it otherwise reads.

## Example

[`examples/documents/frontmatter.ts`](../../examples/documents/frontmatter.ts) imports only public
entry points. It reads a skill's frontmatter, checks that an executable tag is refused, and lists the
skill before every model call:

```ts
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
```
