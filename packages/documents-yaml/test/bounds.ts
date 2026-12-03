// The test bound set (T34a): the bounds every parser in the kit runs under unless its subject is the
// deadline. A parse's deadline runs from its job's start in the worker (ADR-332, amending ADR-125), so it
// no longer counts the worker's module load, but it still counts any main-thread stall before the result
// is taken. At the declared default of 1,000 ms a parse could still be refused under parallel test load
// for a reason no case asserts. The four deadline cases keep their own bounds,
// and `bounds.test.ts` holds every other parser to this set. Public imports only (S1).
import { YAML_DEFAULTS, type YamlParserConfig } from "@heniochos/documents-yaml";

/** The declared defaults with an ample deadline, inside the deadline knob's maximum of 60,000 ms. */
export const TEST_BOUNDS: YamlParserConfig = Object.freeze({
  ...YAML_DEFAULTS,
  deadlineMs: 30_000,
});

/** A case's own size, nesting or node bounds. */
export type CaseBounds = Partial<Omit<YamlParserConfig, "deadlineMs">>;

/** The test bound set with a case's own bounds: its deadline is always the test bound's. */
export const withTestDeadline = (bounds: CaseBounds): YamlParserConfig => ({
  ...TEST_BOUNDS,
  ...bounds,
  deadlineMs: TEST_BOUNDS.deadlineMs,
});
