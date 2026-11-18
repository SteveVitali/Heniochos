// The keystore part's conformance kit, T32's slice (SD-048, SD-122; ADR-101, ADR-140). S2 adopts the
// smallest adopter over the bare loop: each tool output is captured as content sealed under the
// conversation's erasure scope before anything keeps it, and the run reads it back at its end, with
// custody in-process over a temporary root the adoption removes. Its construction is `createKeystore`,
// refused without either root. S3 runs T32's cases in-process (the package suite runs the port cases
// over the custody child too). Destroy, the ratchet, the MAC masters, S4 and the docs page are T50's,
// and S6 runs on LV-08, so a stage this slice gives nothing for is not-run, never a pass. CI-11a runs it
// from a transpiled copy, so it imports only public entry points (S1).
import type { ContentRef } from "@heniochos/contracts";
import { type KeystoreConfig, type KeystoreDeps, createKeystore } from "@heniochos/keystore";
import type { KitAdoption, StandaloneKit } from "@heniochos/testkit";
import { KEYSTORE_CASES } from "./cases.js";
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
        if (sealed.kind !== "sealed") throw new Error(`capture refused: ${sealed.code}`);
        kept.push(sealed);
      },
      onEnd: async () => {
        for (const k of kept) if ((await keystore.open(k.ref, k.ciphertext)).kind !== "opened") throw new Error("a captured output does not open");
      },
    },
    dispose: async () => {
      await keystore.close();
      roots.remove();
    },
  };
}

export const kit: StandaloneKit<KeystoreConfig, KeystoreDeps> = {
  part: "keystore",
  tier: "C0",
  config: { dir: "/var/empty/heniochos-keystore-kit/keys", custodyDir: "/var/empty/heniochos-keystore-kit/custody" },
  deps: () => ({}),
  construct: (config, deps) => createKeystore(config, deps),
  required: { config: ["dir", "custodyDir"], seams: [] },
  adopt,
  scenarios: KEYSTORE_CASES,
};
