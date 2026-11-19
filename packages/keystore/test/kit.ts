// The keystore part's conformance kit (SD-048, SD-122, SD-123; ADR-101, ADR-140, ADR-190), at S0–S4 with
// S6 on LV-08. S2 adopts the smallest adopter over the bare loop: each tool output is captured as
// content sealed under the conversation's erasure scope before anything keeps it, and the run reads it
// back at its end, with custody in-process over a temporary root the adoption removes. Its
// construction is `createKeystore`, refused without either root. S3 runs every case of `cases.ts`
// in-process (the package suite runs the port cases over the custody child too), which includes
// REQ-PLAT-423's C0 custody tests. S4 runs a two-value effect test for each configuration key and
// each C0 refusal knob. S6 is the LV-08 leg's: it runs the port cases through the live hook on the
// operator's host (T107, T121), so a build context, which has no hook, reports it not-run, never a
// pass. CI-11a runs the kit from a transpiled copy, so it imports only public entry points (S1).
import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { ContentRef, JsonValue } from "@heniochos/contracts";
import { type KeystoreConfig, type KeystoreDeps, createKeystore } from "@heniochos/keystore";
import type { KitAdoption, LoopFixture, StandaloneKit } from "@heniochos/testkit";
import { KEYSTORE_CASES, PORT_CASES, inProcess, refusedAs } from "./cases.js";
import { scopeOf, tempRoots, text } from "./support.js";

/** The smallest adopter: tool outputs are sealed from their first write, and only refs and ciphertext are kept. */
function adopt(): KitAdoption {
  const roots = tempRoots("kit");
  const keystore = createKeystore({ dir: roots.dir, custodyDir: roots.custodyDir });
  const scope = scopeOf("conv-kit");
  const kept: { readonly ref: ContentRef; readonly ciphertext: Uint8Array }[] = [];
  return {
    attach: {
      afterTool: async (_call, result) => {
        const sealed = await keystore.seal(scope, 0, text(JSON.stringify(result)));
        if (sealed.kind !== "sealed") {
          throw new Error(`capture refused: ${sealed.code}`);
        }
        kept.push(sealed);
      },
      onEnd: async () => {
        for (const k of kept) {
          if ((await keystore.open(k.ref, k.ciphertext)).kind !== "opened") {
            throw new Error("a captured output does not open");
          }
        }
      },
    },
    dispose: async () => {
      await keystore.close();
      roots.remove();
    },
  };
}

type Observe = (ctx: LoopFixture, value: JsonValue) => Promise<JsonValue>;
/** A root knob's effect: where the keystore puts its files once it has sealed one item, under a fresh temporary root. */
const placesFiles =
  (key: "dir" | "custodyDir"): Observe =>
  async (_ctx, value) => {
    const roots = tempRoots("knob");
    try {
      const ks = createKeystore({
        dir: roots.dir,
        custodyDir: roots.custodyDir,
        [key]: join(roots.root, String(value as string)),
      });
      await ks.seal(scopeOf("conv-knob"), 0, text("knob"));
      await ks.close();
      return readdirSync(roots.root).sort();
    } finally {
      roots.remove();
    }
  };
const constructs =
  (key: "backup" | "provider"): Observe =>
  async (_ctx, value) =>
    refusedAs({ [key]: String(value as string) }) ?? "constructed";

export const kit: StandaloneKit<KeystoreConfig, KeystoreDeps> = {
  part: "keystore",
  tier: "C0",
  config: {
    dir: "/var/empty/heniochos-keystore-kit/keys",
    custodyDir: "/var/empty/heniochos-keystore-kit/custody",
  },
  deps: () => ({}),
  construct: (config, deps) => createKeystore(config, deps),
  required: { config: ["dir", "custodyDir"], seams: [] },
  adopt,
  scenarios: KEYSTORE_CASES,
  knobs: [
    { name: "dir", values: ["keys-a", "keys-b"], observe: placesFiles("dir") },
    { name: "custodyDir", values: ["custody-a", "custody-b"], observe: placesFiles("custodyDir") },
    { name: "backup", values: ["no-escrow", "recovery-key"], observe: constructs("backup") },
    { name: "provider", values: ["kek-file", "macos-keychain"], observe: constructs("provider") },
  ],
  live: PORT_CASES.map((c) => ({ id: `lv08.${c.id}`, run: () => c.run(inProcess, "in-process") })),
};
