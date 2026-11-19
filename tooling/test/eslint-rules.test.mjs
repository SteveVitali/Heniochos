// T65a (ADR-226): the repository's own ESLint rule, `heniochos/no-deep-ternary`, under ESLint's
// RuleTester with typescript-eslint's parser. One nested conditional expression is allowed and any
// deeper nesting is reported (the operator's "Allow one level"). Nesting is depth, not count.
import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";
import { describe, it } from "vitest";
import heniochos from "../eslint/plugin.mjs";

// RuleTester registers its suites and cases through these hooks. Each one calls vitest with an arrow
// body, so T60a's whole-tree guard reads them as ordinary vitest calls at the default bound.
RuleTester.describe = (title, body) => describe(title, () => body());
RuleTester.it = (title, body) => it(title, () => body());

const tester = new RuleTester({ languageOptions: { parser: tseslint.parser } });
const deep = (count) => Array.from({ length: count }, () => ({ messageId: "deep" }));

tester.run("heniochos/no-deep-ternary", heniochos.rules["no-deep-ternary"], {
  valid: [
    "const x = a ? b : c;",
    "const x = a ? b : c ? d : e;",
    "const x = a ? (b ? c : d) : e;",
    "const x = a ? b : (c ? d : e);",
    "const x = (a ? b : c) ? d : e;",
    // Siblings: two nested ternaries at the same depth.
    "const x = a ? (b ? c : d) : (e ? f : g);",
    // A call argument starts a new count.
    "const x = a ? f(b ? (c ? d : e) : g) : h;",
    // A wrapper counts like parentheses, so one level behind it is still one level.
    "const x = a ? (b ? c : d) as T : e;",
    "const x = a ? b : (c ? d : e)!;",
    // A conditional type is out of scope.
    "type X<T> = T extends A ? (T extends B ? 1 : 2) extends C ? 3 : 4 : 5;",
  ],
  invalid: [
    { code: "const x = a ? b : c ? d : e ? f : g;", errors: deep(1) },
    { code: "const x = a ? (b ? (c ? d : e) : f) : g;", errors: deep(1) },
    { code: "const x = a ? b : (c ? d : (e ? f : g));", errors: deep(1) },
    { code: "const x = ((a ? b : c) ? d : e) ? f : g;", errors: deep(1) },
    { code: "const x = a ? (b ? ((c ? d : e) as T) : f) : g;", errors: deep(1) },
    { code: "const x = a ? (b ? (c ? d : e) satisfies T : f)! : g;", errors: deep(1) },
    { code: "const x = a ? b : c ? d : e ? f : g ? h : i;", errors: deep(2) },
  ],
});
