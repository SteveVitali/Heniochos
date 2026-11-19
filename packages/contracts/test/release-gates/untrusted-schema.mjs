// The untrusted-schema release gate's scenarios for contracts, the one validator engine (REQ-PLAT-411;
// ADR-021, ADR-044): every route by which an untrusted schema reaches validation, over the built package.
import { check, normalizeSchema, validator } from "../../dist/index.js";

export const untrustedSchemaScenarios = [
  { name: "normalizeSchema", run: (schema) => normalizeSchema(schema) },
  {
    name: "validator",
    run: (schema) => {
      const n = normalizeSchema(schema);
      if (n.ok) {
        for (const v of [{}, [], "a", 1, null, { "x-1": "`${1}`" }]) {
          validator(n.value)(v);
        }
      }
    },
  },
  {
    name: "check",
    run: (schema) => {
      for (const v of [{}, [[[]]], "a"]) {
        check(schema, v);
      }
    },
  },
];
