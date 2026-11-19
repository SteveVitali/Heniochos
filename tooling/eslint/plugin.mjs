// The repository's own ESLint rules (T65a, ADR-226). There is one rule, `no-deep-ternary`. It allows
// a single nested conditional expression and reports any deeper nesting, the operator's "Allow one
// level" (GATE DECISIONS, 2026-11-19). Prettier decides the allowed level's layout.

/** The expressions the rule looks through, as it looks through parentheses. */
const WRAPPERS = new Set(["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression"]);

/**
 * The conditional expression that holds `node` as its test or one of its branches, or null. Wrappers
 * between the two are looked through. A conditional inside a call, an array or any other expression
 * is not held, so such a boundary starts a new count.
 */
function holderOf(node) {
  let child = node;
  let parent = node.parent;
  while (parent !== undefined && parent !== null && WRAPPERS.has(parent.type)) {
    child = parent;
    parent = parent.parent;
  }
  if (parent?.type !== "ConditionalExpression") {
    return null;
  }
  const isHeld = parent.test === child || parent.consequent === child || parent.alternate === child;
  return isHeld ? parent : null;
}

/** Reports a conditional expression whose holder is itself held: a second level of nesting. */
const noDeepTernary = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Allow one nested conditional expression, and disallow any deeper nesting",
    },
    schema: [],
    messages: {
      deep: "This conditional expression is nested two levels deep. Use `if`, `switch` or a lookup table.",
    },
  },
  create(context) {
    return {
      ConditionalExpression(node) {
        const holder = holderOf(node);
        if (holder !== null && holderOf(holder) !== null) {
          context.report({ node, messageId: "deep" });
        }
      },
    };
  },
};

/** The `heniochos` plugin, as `eslint.config.mjs` registers it. */
export default {
  meta: { name: "heniochos" },
  rules: { "no-deep-ternary": noDeepTernary },
};
