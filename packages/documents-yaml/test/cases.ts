// The documents kit's cases (T27 deliverable 4; SD-053; REQ-KRN-209, REQ-PLAT-227): the inert read and
// its refusals, the caps, and bounded untrusted work. Public entry points only (S1); every case runs
// the built parser, so each parse and check goes through a fresh terminable worker. Every parser whose
// subject is not the deadline runs at the test bound set (`bounds.ts`; T34a).
import { type JsonValue, fakeCredential, findCredentials } from "@heniochos/contracts";
import { YAML_REFUSAL_CODES, knobParity } from "@heniochos/contracts/compose";
import { YAML_DEFAULTS, YAML_PARSER_KNOBS, createYamlParser } from "@heniochos/documents-yaml";
import type { Scenario } from "@heniochos/testkit";
import { type CaseBounds, TEST_BOUNDS, withTestDeadline } from "./bounds.js";
import {
  FRONTMATTER,
  FRONTMATTER_BOUNDS,
  LARGE,
  REFUSED,
  RUNAWAY,
  VALUE_FORMS,
} from "./fixtures/documents.fixture.js";

const parser = createYamlParser(TEST_BOUNDS);
const code = (r: { ok: boolean; error?: { code?: string; kind?: string } }) =>
  r.ok ? "ok" : (r.error?.code ?? r.error?.kind ?? "?");

export const DOCUMENTS_CASES: readonly Scenario[] = [
  {
    id: "reads-yaml-as-inert-literals",
    run: async () => {
      const forms = await parser.parse(VALUE_FORMS);
      const value = forms.ok ? (forms.value as { [k: string]: JsonValue }) : {};
      const pwned = await parser.parse(REFUSED[1]?.[0] as string);
      return [
        {
          name: "literals, a typed reference, a binding and a parameter placeholder read as plain data",
          holds:
            forms.ok &&
            value["count"] === 3 &&
            value["enabled"] === true &&
            value["nothing"] === null &&
            JSON.stringify(value["model"]) === '{"ref":"binding:model.default"}' &&
            value["root"] === "${params.repo_root}",
        },
        {
          name: "nothing is coerced or constructed: a date stays a string",
          holds: value["when"] === "2026-01-01",
        },
        {
          name: "loading evaluates nothing: an executable tag is refused and runs no code",
          holds:
            code(pwned) === "yaml_tag" &&
            (globalThis as { pwnedByYaml?: unknown }).pwnedByYaml === undefined,
        },
      ];
    },
  },
  {
    id: "refuses-tags-anchors-aliases-merges-and-duplicates",
    run: async () => {
      // The subject is the set of refusal codes, not concurrency: one input after another (T34a).
      const got: string[] = [];
      for (const [text] of REFUSED) got.push(code(await parser.parse(text)));
      const secret = await parser.parse(
        `token: !opaque sk-not-a-real-value-0000\n${fakeCredential("github-token", 4)}: {inner: !opaque x}`,
      );
      const keyed = await parser.parse(`${fakeCredential("github-token", 4)}: {inner: !opaque x}`);
      return [
        ...REFUSED.map(([text, want], i) => ({
          name: `${want}: ${JSON.stringify(text).slice(0, 40)}`,
          holds: got[i] === want,
        })),
        {
          name: "every refusal code is the seam's",
          holds: got.every((c) => (YAML_REFUSAL_CODES as readonly string[]).includes(c)),
        },
        {
          name: "a refusal never carries the input",
          holds:
            !secret.ok &&
            !JSON.stringify(secret.error).includes("sk-not-a-real-value") &&
            findCredentials(JSON.stringify(secret.error)).length === 0,
        },
        {
          name: "a path names a credential-shaped key by its position",
          holds: !keyed.ok && JSON.stringify(keyed.error.path) === '[0,"inner"]',
        },
      ];
    },
  },
  {
    id: "enforces-the-size-nesting-and-node-caps",
    run: async () => {
      const at = (over: CaseBounds) => createYamlParser(withTestDeadline(over)).parse(FRONTMATTER);
      const { bytes, depth, nodes } = FRONTMATTER_BOUNDS;
      return [
        {
          name: "the frontmatter reads at its exact bounds",
          holds: (await at({ maxBytes: bytes, maxDepth: depth, maxNodes: nodes })).ok,
        },
        {
          name: "one byte under is yaml_too_large",
          holds: code(await at({ maxBytes: bytes - 1 })) === "yaml_too_large",
        },
        {
          name: "one level under is yaml_too_deep",
          holds: code(await at({ maxDepth: depth - 1 })) === "yaml_too_deep",
        },
        {
          name: "one node under is yaml_too_many_nodes",
          holds: code(await at({ maxNodes: nodes - 1 })) === "yaml_too_many_nodes",
        },
        {
          name: "a bound outside its knob's schema is refused at construction",
          holds: ((): boolean => {
            try {
              createYamlParser(withTestDeadline({ maxDepth: 0 }));
              return false;
            } catch {
              return true;
            }
          })(),
        },
      ];
    },
  },
  {
    id: "bounds-untrusted-work-in-a-terminable-worker",
    run: async () => {
      const quick = createYamlParser({
        ...YAML_DEFAULTS,
        maxBytes: 1_000_000,
        maxNodes: 100_000,
        deadlineMs: 1,
      });
      const ample = createYamlParser({
        ...YAML_DEFAULTS,
        maxBytes: 1_000_000,
        maxNodes: 100_000,
        deadlineMs: 30_000,
      });
      const short = createYamlParser({ ...YAML_DEFAULTS, deadlineMs: 250 });
      const ac = new AbortController();
      const pending = ample.parse(LARGE, { signal: ac.signal });
      ac.abort(new Error("the caller stopped"));
      const aborted = await pending.then(
        () => "settled",
        (e: unknown) => (e instanceof Error ? e.message : "?"),
      );
      return [
        {
          name: "a schema whose check would run without end is terminated at its deadline",
          holds:
            code(await short.check(RUNAWAY.schema, RUNAWAY.value)) === "work_deadline_exceeded",
        },
        {
          name: "YAML work past its deadline is terminated; with room it completes",
          holds:
            code(await quick.parse(LARGE)) === "work_deadline_exceeded" &&
            (await ample.parse(LARGE)).ok,
        },
        {
          name: "an abort terminates the worker and rejects with the caller's reason",
          holds: aborted === "the caller stopped",
        },
        {
          name: "local references resolve",
          holds: (
            await parser.check(
              {
                type: "object",
                properties: { n: { $ref: "#/$defs/n" } },
                $defs: { n: { type: "integer" } },
              },
              { n: 1 },
            )
          ).ok,
        },
        {
          name: "a remote or registry reference is refused",
          holds:
            code(await parser.check({ $ref: "https://schemas.example/item.json" }, 1)) ===
              "schema_ref_not_local" &&
            code(await parser.check({ items: { $ref: "urn:example:item" } }, [1])) ===
              "schema_ref_not_local",
        },
        {
          name: "a meta-schema outside the trusted registry is refused",
          holds:
            code(
              await parser.check({ $schema: "https://schemas.example/meta", type: "string" }, "a"),
            ) === "schema_registry_untrusted",
        },
        {
          name: "input that is not plain data is a typed refusal, never a throw",
          holds: code(await parser.check({ type: "string" }, () => "code")) === "work_failed",
        },
        {
          name: "the check's size and depth bounds hold, and an invalid value is a typed result",
          holds:
            code(await createYamlParser(withTestDeadline({ maxDepth: 2 })).check({}, [[[1]]])) ===
              "value_too_deep" && code(await parser.check({ type: "number" }, "x")) === "invalid",
        },
      ];
    },
  },
  {
    id: "registers-its-knobs",
    run: async () => [
      {
        name: "every bound has a registered reader and an effect test",
        holds: knobParity(YAML_PARSER_KNOBS).length === 0,
      },
      {
        name: "the defaults are the declared knobs' defaults",
        holds: YAML_PARSER_KNOBS.knobs.every(
          (k) => (YAML_DEFAULTS as unknown as Record<string, unknown>)[k.name] === k.default,
        ),
      },
    ],
  },
];
