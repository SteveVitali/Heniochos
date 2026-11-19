// Shared fixtures for the T16 licence tests. The licence texts name a fictitious holder; the GPL-3.0,
// MPL-2.0 and non-OSI texts are fictitious fragments carrying only the title lines a classifier keys
// on. Real texts come from the repository's own root LICENSE and installed closure. Nothing here
// reaches the network.
import { readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT, readJson, run, sha256 } from "../lib/common.mjs";
import { POLICY_FILE } from "../admission/admit.mjs";
import { COPIED_SOURCE_FILE } from "../admission/notices.mjs";
import { describeArtifact } from "../pack/harness.mjs";
import { copyFromRepo, tempDir, writeTree } from "./helpers.mjs";

export const RULES = readJson(join(REPO_ROOT, POLICY_FILE)).rules.licence;
const HOLDER = "Copyright (c) 2019 Example Upstream Authors";
const WARRANTY =
  'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.';
const BSD = `${HOLDER}

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.
`;
export const TEXTS = {
  MIT: `MIT License

${HOLDER}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

${WARRANTY}
`,
  ISC: `ISC License

${HOLDER}

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

${WARRANTY}
`,
  "BSD-2-Clause": `${BSD}\n${WARRANTY}\n`,
  "BSD-3-Clause": `${BSD}
3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

${WARRANTY}
`,
  "Apache-2.0": readFileSync(join(REPO_ROOT, "LICENSE"), "utf8"),
  "GPL-3.0":
    "                    GNU GENERAL PUBLIC LICENSE\n                       Version 3, 29 June 2007\n\n (fixture: the title lines only)\n",
  "MPL-2.0":
    'Mozilla Public License Version 2.0\n==================================\n\n1.1. "Contributor" ... Covered Software ... (fixture: a fragment)\n',
  "BUSL-1.1":
    "Business Source License 1.1\n\nLicensor: Example Vendor\nLicensed Work: Example (fixture: a fragment)\n",
  custom:
    "Example Enterprise Edition Licence\n\nThis software is source available. Production use requires a subscription.\n",
};
/** MIT with one added restriction: a modified grant. */
export const MODIFIED_MIT = `${TEXTS.MIT}\n"Commons Clause" License Condition: the grant does not include the right to sell the Software.\n`;

/** A packed artifact built by `tar` from { path: content } under `package/`, as T1's harness describes one. */
export function tarball(name, files) {
  const dir = writeTree(
    tempDir(),
    Object.fromEntries(Object.entries(files).map(([p, c]) => [`package/${p}`, c])),
  );
  const out = join(dir, `${name}-0.0.0.tgz`);
  if (run("tar", ["-czf", out, "-C", dir, "package"]).status !== 0) {
    throw new Error("tar failed");
  }
  return describeArtifact(out);
}

/** A file entry as the classifier takes it. */
export const file = (path, text = "export {};\n") => ({ path, sha256: sha256(text), text });

/** A file carrying a fictitious upstream's MIT header, as a copied file would. */
export const COPIED = `/*!\n * Vendored from a fictitious upstream.\n *\n${TEXTS.MIT.trimEnd()
  .split("\n")
  .map((l) => ` * ${l}`.trimEnd())
  .join("\n")}\n */\nexport const copied = 1;\n`;

/** A complete copied-source ledger entry for `packages/a/src/copied.ts` in package `@heniochos/a`. */
export function ledgerEntry(text, x = {}) {
  return {
    id: "fixture-copy",
    upstream: {
      repository: "https://example.invalid/upstream",
      commit: "a".repeat(40),
      artifact: null,
      path: "src/copied.ts",
    },
    grant: "MIT",
    review: null,
    notices: [{ path: "dist/copied.d.ts", sha256: x.noticeSha256 }],
    modifications: "none",
    destination: {
      package: "@heniochos/a",
      files: [{ path: "packages/a/src/copied.ts", sha256: sha256(text) }],
      shipped: ["dist/copied.d.ts"],
    },
    ...x.entry,
  };
}

/**
 * A fixture workspace with the trusted policy, the root LICENSE and NOTICE and one conforming
 * package `@heniochos/a` at packages/a, plus `files`. A `ledger` (entries) writes the copied-source ledger.
 */
export function licenceRoot(files = {}, { ledger } = {}) {
  const root = copyFromRepo(tempDir(), POLICY_FILE, "LICENSE", "NOTICE");
  const own = {
    LICENSE: readFileSync(join(root, "LICENSE"), "utf8"),
    NOTICE: readFileSync(join(root, "NOTICE"), "utf8"),
  };
  writeTree(root, {
    "package.json": { name: "fixture-root", private: true },
    "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
    "packages/a/package.json": {
      name: "@heniochos/a",
      version: "0.0.0",
      license: "Apache-2.0",
      files: ["dist", "LICENSE", "NOTICE"],
    },
    "packages/a/LICENSE": own.LICENSE,
    "packages/a/NOTICE": own.NOTICE,
    "packages/a/src/index.ts": "export const a = 1;\n",
    ...(ledger
      ? {
          [COPIED_SOURCE_FILE]: {
            schema: "heniochos/supply-chain/copied-source-ledger@1",
            entries: ledger,
          },
        }
      : {}),
    ...files,
  });
  return root;
}

/** A tsc-built copy of the package template, with `files` written before the build, for T1's pack harness. */
export function templateRoot(files = {}) {
  const root = copyFromRepo(
    tempDir(),
    "tsconfig.base.json",
    "tooling/package-template",
    "LICENSE",
    "NOTICE",
    POLICY_FILE,
  );
  symlinkSync(join(REPO_ROOT, "node_modules"), join(root, "node_modules"));
  writeTree(root, {
    "pnpm-workspace.yaml": "packages:\n  - tooling/package-template\n",
    "package.json": { name: "fixture-root", private: true },
    ...files,
  });
  if (
    run(process.execPath, [
      join(REPO_ROOT, "node_modules/typescript/bin/tsc"),
      "-p",
      join(root, "tooling/package-template/tsconfig.build.json"),
    ]).status !== 0
  ) {
    throw new Error("template build failed");
  }
  return root;
}
