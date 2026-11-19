// Adopting the `keystore` part with no other Heniochos part: a hand-rolled loop seals each tool output
// under its conversation's erasure scope before it keeps anything, so what it records is the opaque,
// keyed content ref and the first-write evidence, and the stored bytes are ciphertext. Custody runs in
// the loop's own process (the standalone mode) over two directories the loop names; a composition
// reaches the same port through the custody child. At its end the loop reads its outputs back through
// the port. No kernel, composer or server is loaded.
import type { ErasureScopeRef } from "@heniochos/contracts/authority";
import { type FirstWriteEvidence, createKeystore, firstWriteEvidence } from "@heniochos/keystore";

/** The loop's conversation: its erasure scope, whose keys custody holds. */
const SCOPE = {
  scope: { deployment: "local", tenant: "local", store: "local", storeEpoch: 0 },
  erasureScope: "conversation-1",
} as ErasureScopeRef;

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop, in a temporary working directory). */
export async function adopt(): Promise<{
  readonly attach: {
    afterTool(call: unknown, result: unknown): Promise<void>;
    onEnd(): Promise<void>;
  };
}> {
  // Relative roots resolve against the working directory; the keys and the KEK stay in separate directories.
  const keystore = createKeystore({ dir: "keystore", custodyDir: "custody" });
  const records: FirstWriteEvidence[] = [];
  const stored = new Map<string, Uint8Array>();
  const afterTool = async (_call: unknown, result: unknown): Promise<void> => {
    const sealed = await keystore.seal(SCOPE, 0, new TextEncoder().encode(JSON.stringify(result)));
    const evidence = firstWriteEvidence(sealed);
    // Capture is refused, never kept in plaintext, when custody cannot seal it.
    if (sealed.kind !== "sealed" || !evidence.ok) {
      throw new Error("the output could not be sealed, so it is not kept");
    }
    records.push(evidence.value);
    stored.set(evidence.value.sealed, sealed.ciphertext);
  };
  const onEnd = async (): Promise<void> => {
    for (const r of records) {
      const opened = await keystore.open(r.ref, stored.get(r.sealed) ?? new Uint8Array(0));
      if (opened.kind !== "opened") {
        throw new Error("a captured output does not open under its scope's keys");
      }
    }
    await keystore.close();
  };
  return { attach: { afterTool, onEnd } };
}
