// T70's fixture world (SD-121): a store that seals every captured item from its first write with
// AES-256-GCM and keys each content digest with HMAC-SHA-256, both under non-extractable WebCrypto keys
// made per world; the run's sink over testkit's fake ledger, which can be made to crash at the commit;
// the store's generations and epochs; the local identity; and the principal's authority journal over
// the continuation stand-in. Fixture ids only; no file, network or home directory is read, so the kit
// can run it from a transpiled copy.
import {
  type ContentRef,
  type EventEnvelope,
  type StreamRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { GenerationTuple } from "@heniochos/contracts/authority";
import type { ImmutableRef } from "@heniochos/contracts";
import type { EventSink } from "@heniochos/contracts/run";
import {
  type ReleaseDeps,
  type ReleaseRequest,
  bootstrapLocalIdentity,
  createContentRelease,
  createFlowFacts,
} from "@heniochos/authority";
import { createFakeLedger, sequentialIds } from "@heniochos/testkit";
import { STORE } from "./admission-support.js";
import { journalStandIn } from "./continuation-support.js";

export const GEN = {
  storeEpoch: 0,
  session: 1,
  principalPolicy: 1,
  grants: 1,
  writer: 1,
  scopeFreeze: 0,
  placement: 0,
} as GenerationTuple;
export const T0 = Date.parse("2026-11-20T00:00:00.000Z");
/** A reader policy's fixture reference. */
export const policy = (c: string): ImmutableRef =>
  ({
    schema: { id: "heniochos/reader-policy@1", digest: `sha256:${"a".repeat(64)}` },
    digest: `sha256:${c.repeat(64)}`,
  }) as ImmutableRef;
const RUN = { scope: STORE, run: "run-1" };
const encoder = new TextEncoder();
export const utf8 = (s: string) => encoder.encode(s);
const hex = (b: ArrayBuffer) =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
/** Whether `needle` occurs in `hay`, byte for byte. */
export const holds = (hay: Uint8Array, needle: Uint8Array): boolean => {
  for (let i = 0; i + needle.length <= hay.length; i++) {
    if (needle.every((x, j) => hay[i + j] === x)) {
      return true;
    }
  }
  return false;
};

/** A world of one run and one principal, its store sealed from the first write. */
export async function flowWorld() {
  const aes = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
  const mac = await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const blobs = new Map<string, Uint8Array>();
  const put = async (bytes: Uint8Array, erasureScope = "conv-1"): Promise<ContentRef> => {
    const digest = hex(await crypto.subtle.sign("HMAC", mac, bytes));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, bytes));
    blobs.set(digest, new Uint8Array([...iv, ...sealed]));
    return {
      origin: STORE,
      erasureScope,
      epoch: 1,
      digest: `hmac-sha256:${digest}`,
      digestDomain: "keyed-content@1",
      byteLength: bytes.byteLength,
    } as ContentRef;
  };
  const decrypt: ReleaseDeps["decrypt"] = async (ref) => {
    const blob = blobs.get(ref.digest.slice("hmac-sha256:".length));
    if (!blob) {
      return err(refusal("content_missing", "no such sealed item"));
    }
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: blob.slice(0, 12) },
      aes,
      blob.slice(12),
    );
    return ok(new Uint8Array(plain));
  };

  const gen = { ...GEN };
  const edges = new Map<string, GenerationTuple | "erased">();
  const epochs = new Map<string, number | "erased">();
  const ledger = createFakeLedger({ scope: STORE });
  const fault = { crash: false };
  const groups: number[] = [];
  const sink: EventSink = {
    append: async (group, options) => {
      groups.push(group.length);
      if (fault.crash) {
        throw new Error("the process died at the commit");
      }
      return ledger.sink(RUN as never).append(group, options);
    },
  };
  const facts = createFlowFacts({
    sink,
    labels: { seal: async (label) => ok(await put(utf8(JSON.stringify(label)), "labels")) },
    generations: {
      current: () => ({ ...gen }),
      edge: (s) => edges.get(s.provenance.digest) ?? s.generation,
    },
  });

  const identity = bootstrapLocalIdentity(
    {
      channel: "in-process",
      installation: `sha256:${"1".repeat(64)}`,
      operator: "operator-1",
      ids: (() => {
        let n = 0;
        return () => `fixture-${(n += 1)}`;
      })(),
    },
    {
      stores: [{ store: STORE.store, storeEpoch: STORE.storeEpoch }],
      reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
    },
  );
  if (!identity.ok) {
    throw new Error(identity.error.code);
  }
  const owner = identity.value.owner;
  const journal = journalStandIn();
  const stream = {
    kind: "control",
    ref: {
      scope: STORE,
      partition: owner.principal,
      domain: "authority",
      stream: "content-disclosure",
    },
  } as unknown as StreamRef;
  const clock = { at: T0 };
  const delivered: Uint8Array[] = [];
  const release = (monitor?: ReleaseDeps["monitor"]) =>
    createContentRelease({
      identity: identity.value,
      journal,
      stream,
      generations: {
        current: () => ({ ...gen }),
        epoch: (ref) => epochs.get(ref.digest) ?? ref.epoch,
      },
      decrypt,
      deliver: async (_recipient, chunk) => {
        delivered.push(new Uint8Array(chunk));
      },
      clock: { now: () => clock.at },
      ids: sequentialIds("disclosure"),
      ...(monitor ? { monitor } : {}),
    });
  const records = async (): Promise<EventEnvelope[]> => {
    const out: EventEnvelope[] = [];
    for await (const e of ledger.events(RUN as never)) {
      out.push(e);
    }
    return out;
  };
  /** Every byte the store and the two record streams hold. */
  const scan = async (needle: Uint8Array): Promise<boolean> =>
    [...blobs.values()].some((b) => holds(b, needle)) ||
    holds(utf8(JSON.stringify(await records())), needle) ||
    holds(utf8(JSON.stringify(journal.records())), needle);
  const session = identity.value.openAuthSession();
  if (!session.ok) {
    throw new Error(session.error.code);
  }
  return {
    put,
    facts,
    fault,
    groups,
    gen,
    edges,
    epochs,
    records,
    scan,
    journal,
    stream,
    clock,
    delivered,
    release,
    identity: identity.value,
    credential: session.value,
    keys: { aes, mac },
  };
}
export type FlowWorld = Awaited<ReturnType<typeof flowWorld>>;

/** An export request for `refs` to recipient `rcpt-1` over route `route-1` and model `model-1`. */
export const exportOf = (
  refs: readonly ContentRef[],
  over: Partial<ReleaseRequest> = {},
): ReleaseRequest => ({
  operation: "content.export",
  selection: refs.map((ref) => ({ ref, mediaType: "text/plain" })),
  recipient: { id: "rcpt-1", route: "route-1", model: "model-1", accepts: ["text/plain"] },
  purpose: "share_review",
  limits: { bytes: 4096, items: refs.length, chunks: 4 },
  expiresAt: new Date(T0 + 10 * 60_000).toISOString(),
  plaintext: true,
  ...over,
});
/** The use that presents every field of `request` again. */
export const useOf = (request: ReleaseRequest) => ({
  selection: request.selection.map((i) => i.ref),
  recipient: {
    id: request.recipient.id,
    route: request.recipient.route,
    ...(request.recipient.model ? { model: request.recipient.model } : {}),
  },
  purpose: request.purpose,
  limits: request.limits,
  expiresAt: request.expiresAt,
});
/** A principal input and an untrusted tool result, bound with their sealed provenance. */
export async function boundInputs(w: FlowWorld) {
  const ask = await w.facts.bind({ kind: "principal" }, await w.put(utf8("summarize the report")), {
    readers: [policy("1")],
    provenance: await w.put(utf8("principal p-1, auth session s-1")),
  });
  const tool = await w.facts.bind(
    { kind: "package-tool", outputTrust: "untrusted" },
    await w.put(utf8("report body")),
    { readers: [policy("2")], provenance: await w.put(utf8("tool read@1, call 1")) },
  );
  if (!ask.ok || !tool.ok) {
    throw new Error("the fixture inputs bind");
  }
  return { ask: ask.value, tool: tool.value };
}
