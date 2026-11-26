/**
 * The JSON Schema validator the client library is given (SD-154; ADR-270): T2's one engine, which
 * interprets a schema and generates no code. The library's default is AJV, which compiles each
 * server-supplied output schema into a function, so it is never used. A schema that is not a 2020-12
 * document fails every value, and a failure names how many issues it found, never the value.
 */
import { normalizeSchema, validator } from "@heniochos/contracts";
import type { jsonSchemaValidator } from "@modelcontextprotocol/client";

export const schemaValidator: jsonSchemaValidator = Object.freeze({
  getValidator<T>(schema: unknown) {
    const normal = normalizeSchema(schema as never);
    if (!normal.ok) {
      return () => ({
        valid: false as const,
        data: undefined,
        errorMessage: "the output schema is not a JSON Schema 2020-12 document",
      });
    }
    const run = validator(normal.value);
    return (input: unknown) => {
      const r = run(input);
      return r.ok
        ? { valid: true as const, data: input as T, errorMessage: undefined }
        : {
            valid: false as const,
            data: undefined,
            errorMessage: `the result fails its output schema (${r.error.length} issue(s))`,
          };
    };
  },
});
