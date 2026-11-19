// The workspace's one ESLint configuration (T65a, ADR-226). The workspace members' TypeScript is
// linted with type information from each member's tsconfig. Every other code file is linted without
// it: the `.mjs` modules, tooling, the examples and this file. docs/contributing/style.md holds the
// rules for changing it. Loosening the standard needs the operator's own answer in GATE DECISIONS.
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";
import heniochos from "./tooling/eslint/plugin.mjs";

/** Every code file the linter reads. */
const CODE = ["**/*.{ts,mts,cts,mjs,cjs,js}"];

/** The workspace members' TypeScript, typed through each member's tsconfig project. */
const TYPED = ["packages/*/**/*.{ts,mts,cts}", "tooling/package-template/**/*.{ts,mts,cts}"];

/** Product source: no console output (REQ-DX-134), no non-null assertion, no deprecated API. */
const SOURCE = [
  "packages/*/src/**/*.{ts,mts,cts}",
  "tooling/package-template/src/**/*.{ts,mts,cts}",
];

/** Rules on every code file beyond the presets. Each is an error, and ESLint runs with no warning allowed. */
const RULES = {
  curly: ["error", "all"],
  eqeqeq: ["error", "always", { null: "ignore" }],
  "max-depth": ["error", 4],
  "one-var": ["error", "never"],
  "prefer-const": "error",
  "object-shorthand": "error",
  "prefer-template": "error",
  "no-else-return": ["error", { allowElseIf: false }],
  "no-lonely-if": "error",
  "no-unneeded-ternary": "error",
  "arrow-body-style": ["error", "as-needed"],
  // One nested ternary is allowed, and deeper nesting is not (the operator's "Allow one level").
  "no-nested-ternary": "off",
  "heniochos/no-deep-ternary": "error",
  // A leading `_` means unused, and a used `_` binding is reported.
  "@typescript-eslint/no-unused-vars": [
    "error",
    {
      argsIgnorePattern: "^_",
      varsIgnorePattern: "^_",
      caughtErrorsIgnorePattern: "^_",
      reportUsedIgnorePattern: true,
    },
  ],
  "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
  "@typescript-eslint/no-import-type-side-effects": "error",
  "@typescript-eslint/prefer-nullish-coalescing": ["error", { ignorePrimitives: true }],
  // An empty interface over one type names a schema shape; as an alias it failed TS7056 (T65b).
  // Narrowed by the operator's answer, GATE DECISIONS 2026-11-19T15:09:38Z.
  "@typescript-eslint/no-empty-object-type": ["error", { allowInterfaces: "with-single-extends" }],
  "@typescript-eslint/naming-convention": [
    "error",
    { selector: "default", format: ["camelCase"], leadingUnderscore: "allow" },
    { selector: "import", format: ["camelCase", "PascalCase", "UPPER_CASE"] },
    {
      selector: "variable",
      modifiers: ["const"],
      format: ["camelCase", "UPPER_CASE", "PascalCase"],
      leadingUnderscore: "allow",
    },
    { selector: "typeLike", format: ["PascalCase"] },
    {
      selector: ["objectLiteralProperty", "objectLiteralMethod", "typeProperty", "typeMethod"],
      format: null,
    },
  ],
  // Off, each for its reason in ADR-226.
  "@typescript-eslint/consistent-type-definitions": "off",
  "@typescript-eslint/non-nullable-type-assertion-style": "off",
  "@typescript-eslint/require-await": "off",
  // Its fix removes assertions that contextual typing needs, such as a template literal's `as Digest`.
  "@typescript-eslint/no-unnecessary-type-assertion": "off",
  // Its fix rewrites mapped and index-signature types in public declarations, which changes API reports.
  "@typescript-eslint/consistent-indexed-object-style": "off",
};

/**
 * The correctness class: async and error handling. Each is an error in source and in tests alike, and
 * no directive may disable one (coordinator ruling 1, rule 4). Without type information only the core
 * rules can run.
 */
const CORRECTNESS = {
  "@typescript-eslint/no-floating-promises": "error",
  "@typescript-eslint/no-misused-promises": "error",
  "@typescript-eslint/await-thenable": "error",
  "@typescript-eslint/only-throw-error": "error",
  "@typescript-eslint/prefer-promise-reject-errors": "error",
  "@typescript-eslint/switch-exhaustiveness-check": [
    "error",
    { considerDefaultExhaustiveForUnions: true },
  ],
  "@typescript-eslint/use-unknown-in-catch-callback-variable": "error",
  "@typescript-eslint/return-await": ["error", "error-handling-correctness-only"],
  "no-async-promise-executor": "error",
  "no-unsafe-finally": "error",
  "no-ex-assign": "error",
  "preserve-caught-error": "error",
};

export default defineConfig([
  globalIgnores([
    // Held to their generators' output by the drift gates, and to a digest.
    "packages/contracts/src/generated/**",
    "packages/contracts/src/standard-schema.ts",
    // Program and build records, and throwaway spikes.
    "docs/**",
    "spikes/**",
    // Outputs, stores and caches.
    "**/dist/**",
    "**/node_modules/**",
    ".toolchain/**",
    ".pnpm-store/**",
    ".pnpm-cache/**",
    ".pnpm-state/**",
    ".npm-cache/**",
    ".turbo/**",
    // The API reporter's deliberately leaky fixture, which Prettier still formats.
    "packages/contracts/test/fixtures/api-leaky.d.ts",
  ]),
  {
    linterOptions: {
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
  },
  {
    files: CODE,
    extends: [
      js.configs.recommended,
      tseslint.configs.recommendedTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    plugins: { heniochos },
    rules: { ...RULES, ...CORRECTNESS },
  },
  {
    files: TYPED,
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: CODE,
    ignores: TYPED,
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
  {
    files: SOURCE,
    rules: {
      "no-console": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/no-deprecated": "error",
    },
  },
]);
