/**
 * The reference agent's target manifest (T95c; REQ-DX-328's C0 slice, REQ-DX-309; U2 §8's
 * `RuntimeManifestRef`; ADR-373): one immutable record of what the packed reference agent needs and
 * claims. The preflight checks the host against it before the composition starts, and the release
 * test admits its dependency manifest and terminal cells. It names:
 * - its own version, and the shipped definitions by tag. Their plan digests are not here: each one
 *   carries the host's implementation digests over the installed packages' `dist/`, so it is read from
 *   the compiled entry, the started engine's `definitions`;
 * - the engine protocol, the runtime targets (spec §3.7: macOS 14.4 on arm64 under Node 24 and 26;
 *   Linux declared and unverified until LV-12; Windows refused) and the Node floor;
 * - the dependency manifest: each workspace package by name, since the lock links it with no version,
 *   and each third-party package by its lock id, `npm:<name>@<version>`, with its hex integrity;
 * - the helpers, each with the check that covers it, the custody provider and the terminal cells.
 * It names no secret, no workspace path and no workspace package's version but its own. It imports
 * nothing, so the release test reads it from source; `TARGET_DECLARATION_DIGEST` is its `digest`.
 * In code it is the target declaration, since the glossary bans a bare "manifest" in identifiers.
 */

/** A terminal cell: one of the reference agent's paths on one advertised target. */
export interface TerminalCell {
  readonly path: "plain" | "headless" | "screen-reader";
  readonly target: string;
}
/** The target manifest's form. */
export interface TargetDeclaration {
  readonly schema: "heniochos/reference-agent/target-manifest@1";
  readonly reference: { readonly name: string; readonly version: string };
  /** The shipped definitions by tag, each compiled by the entry, which reads its plan digest. */
  readonly definitions: readonly string[];
  readonly protocol: { readonly engine: string; readonly revision: string };
  readonly targets: {
    /** `tooling/pack/targets.json`'s advertised targets. */
    readonly advertised: readonly {
      readonly id: string;
      readonly os: string;
      readonly arch: string;
      readonly osVersion: string;
      readonly nodeLine: number;
    }[];
    readonly declared: readonly { readonly os: string; readonly until: string }[];
    readonly refused: readonly { readonly os: string; readonly refusal: string }[];
  };
  readonly node: { readonly floor: string };
  readonly dependencies: {
    readonly workspace: readonly string[];
    readonly thirdParty: Readonly<Record<string, string>>;
  };
  /** Each helper with the check that covers it: the preflight's, or the supervisor's start. */
  readonly helpers: readonly {
    readonly helper: string;
    readonly role: string;
    readonly check: "preflight" | "supervisor-start";
  }[];
  readonly custody: { readonly provider: string };
  /** The supported cells; the assistive-technology cells are listed and not claimed (OBS-U2-002). */
  readonly terminal: {
    readonly claimed: readonly TerminalCell[];
    readonly unclaimed: readonly TerminalCell[];
  };
}

/** `value` with every object in it frozen. */
function frozen<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(frozen);
    Object.freeze(value);
  }
  return value;
}

const MACOS = "macos-14.4-arm64";
export const TARGET_DECLARATION: TargetDeclaration = frozen({
  schema: "heniochos/reference-agent/target-manifest@1",
  reference: { name: "@heniochos/reference-agent", version: "0.10.0" },
  definitions: ["coding", "conversation"],
  protocol: { engine: "heniochos/engine@1", revision: "1.0" },
  targets: {
    advertised: [24, 26].map((nodeLine) => ({
      id: `${MACOS}-node${nodeLine}`,
      os: "darwin",
      arch: "arm64",
      osVersion: "14.4",
      nodeLine,
    })),
    declared: [{ os: "linux", until: "LV-12" }],
    refused: [{ os: "win32", refusal: "os_unsupported" }],
  },
  node: { floor: "24.15.0" },
  dependencies: {
    workspace: [
      "@heniochos/authority",
      "@heniochos/budget",
      "@heniochos/compose",
      "@heniochos/context",
      "@heniochos/contracts",
      "@heniochos/deployment",
      "@heniochos/documents-yaml",
      "@heniochos/effects",
      "@heniochos/egress",
      "@heniochos/evals",
      "@heniochos/instructions",
      "@heniochos/kernel",
      "@heniochos/keystore",
      "@heniochos/ledger",
      "@heniochos/model",
      "@heniochos/model-aisdk",
      "@heniochos/reference-agent",
      "@heniochos/sandbox",
      "@heniochos/sdk",
      "@heniochos/strategies",
      "@heniochos/tools",
      "@heniochos/tools-mcp",
      "@heniochos/verify",
    ],
    thirdParty: {
      "npm:@ai-sdk/anthropic@4.0.81":
        "sha512:c5c7766e6a49d50bd2006b57844fce2750cfb0215931f0e8578f5595776091505e1cb8017fbeba978549526197aba721fa62d5884d75232d3c17683b062f0ee0",
      "npm:@ai-sdk/provider-utils@5.0.61":
        "sha512:63e677e77f545f0d1cb450cd7a94ed1b6dd5a81407af603ac88daa531bd0720ef90c96202680f617d536569e4e8108d7ee5c6da3504b805b4ab8e873aebe76bd",
      "npm:@ai-sdk/provider@4.0.28":
        "sha512:e9385c9a42505d232506b7fa9a2ac88d4512d38439fe40296d84cecdde6565f6172dad573e99c32f13ff1bdebf0ca734d1f0c850e5bd4b696cd264b36f4fa5f7",
      "npm:@modelcontextprotocol/client@2.4.0":
        "sha512:2e0ac3d8ea611ee1b5daf7ca14acfa48e9eaedb287426846248018743f8c6419f69e91c4cabcbab83f33be4b6876d97909033ce4c3b46a75320fd2709949b1c3",
      "npm:@modelcontextprotocol/core@2.4.0":
        "sha512:cfc4012aa75f5cb3f390b42e1b8c69f21ad510c9b53d9d4883130ddac31b26216200a3965e7033a205e7d96e1aa880653f579ae94e728aa56abaf50d3350a3e9",
      "npm:@standard-schema/spec@1.1.0":
        "sha512:976685cb98c02e19e21b91e0aab0fa8d72e2feb516acabea37fa89c7aca826c80a85b95577e8aaa94e110976af9bf8cf8adc83a394c2bca327a632a73ab8b2d3",
      "npm:@workflow/serde@4.1.0":
        "sha512:a5abf81760688ab102591ecd7f54cab7ed9e1137018fb8e3e1c05e7d0f155d0080e8d3e468a78b7e3ff33208bedf3615e592014f81ae522a61b23d3f6fd84f41",
      "npm:cross-spawn@7.0.6":
        "sha512:b95d903963f69d6ceccb668ca7c69189b862f5d9731791e0879487681f4e893184c834e2249cb1d2ecb9d505ddc966ed00736e6b85c9cd429c6b73b3294777bc",
      "npm:eventsource-parser@3.1.1":
        "sha512:10a375bca00c719f0c95832968dbb137a47dc9a9331fab9a8c7707553a96273beee695b0f43ca16cfdf91c7f0c54143e7598c07c3c64f80f0d891f4a59a5e2c9",
      "npm:eventsource@3.0.7":
        "sha512:0914f5593cae4280fbef5196e7a5c464543f66849f5a27756a52860d832692ddb297c517ad5478a6ca6a58d11ca8abd523383a3c096d5a3c5c4923eb6e803888",
      "npm:isexe@2.0.0":
        "sha512:447c4c2e9f659ca1c61d19e0f5016144231b600715a67ebdb2648672addfdfac638155564e18f8aaa2db4cb96aed2b23f01f9f210d44b8210623694ab3241e23",
      "npm:jose@6.2.18":
        "sha512:768578b61530824af27091f8c8b7aac13188219a611e5fa993b08f45eb8c2216219dc9a0cdd928f3931a086e184054f1a8c16bd7fa041f7dad66e28aa2f70312",
      "npm:json-schema@0.4.0":
        "sha512:7acf783379d321fb043e2b1169f6a4f870cb7c75e7281855def5397aa3dc4b77e5216a9cc495a05c75e27b2dd8ae968db1a9d8e5e8b55686046cece28eeabd04",
      "npm:path-key@3.1.1":
        "sha512:a2399e374a9dfb2d23b3312da18e3caf43deab97703049089423aee90e5fe3595f92cc17b8ab58ae18284e92e7c887079b6e1486ac7ee53aa6d889d2c0b844e9",
      "npm:pkce-challenge@5.0.1":
        "sha512:c10d1bfd6e05af4d6ab691e5a92aaca5c8f712106f8a6b1d8742a51e11fc1d166732c11ad1e6b67d350b397392f5c710af7a26f86706464e1efa2b2b65657ca9",
      "npm:shebang-command@2.0.0":
        "sha512:907c6bdb366962d766acdd6a0e3aeb5ff675ad1d641bc0f1fa09292b51b87979af5ecc26704d614d6056614ce5ada630d7fc99a7a62e0d8efb62dbdb3747660c",
      "npm:shebang-regex@3.0.0":
        "sha512:efef9d161b5cc77df9dee05aabc0c347836ec417ad0730bb6503a19934089c711de9b4ab5dd884cb30af1b4ed9e3851874b4a1594c97b7933fca1cfc7a471bd4",
      "npm:typebox@1.4.4":
        "sha512:72d3f22fc05989bbfa1d853a704de5743b5f09387b9d733b58fb8bdca415c91461327644cd4de8db22d5cb0c4410598a131fbc11d7aa1b5fee4cdcdacd16f12c",
      "npm:undici@7.30.2":
        "sha512:98bc8f4271f053168cfeb89d7a82bff8a2fc0da0092d197868109f997e38e1a0922e721aa26a8f2ed3517b68dd09872c939c19cd7ac32100bc65e60d44063220",
      "npm:which@2.0.2":
        "sha512:04b2374e5d535b73ef97bd25df2ab763ae22f9ac29c17aac181616924a8cb676d782b303fb28fbae15b492e103c7325a6171a3116e6881aa4a34c10a34c8e26c",
      "npm:yaml@2.9.1":
        "sha512:dcdc4df3eefc39dcdb4fb0bf5a31acc9f3c0b4968ddc5343b16c6fed8ee6703b13fe83a6816f01a72410145067bd91378fd63649dcf550b14b7b32fb11bdb217",
      "npm:zod@4.6.7":
        "sha512:83c5b60f6914e9af2e9ed734e777d7d6e5412b333bcaa0315bfdf3c24f37fba472176f9228eb95f9cd30043854c335753da19aa66647fab99c5333dffb7086c2",
    },
  },
  helpers: [
    { helper: "/usr/bin/sandbox-exec", role: "the macOS sandbox backend", check: "preflight" },
    {
      helper: "@heniochos/sdk/child/sidecar.mjs",
      role: "the custody and broker sidecar",
      check: "supervisor-start",
    },
  ],
  custody: { provider: "kek-file" },
  terminal: {
    claimed: (["plain", "headless"] as const).flatMap((path) =>
      [24, 26].map((n) => ({ path, target: `${MACOS}-node${n}` })),
    ),
    unclaimed: [24, 26].map((n) => ({
      path: "screen-reader" as const,
      target: `${MACOS}-node${n}`,
    })),
  },
});
/** The manifest's `contracts.digest`, which the preflight recomputes before it reads the manifest. */
export const TARGET_DECLARATION_DIGEST =
  "sha256:a49bbd99d94374f91ccb8026f96da07d80367ecf88c72dee25a7f37ea87151d8";
