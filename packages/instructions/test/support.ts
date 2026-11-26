// Stand-ins of the seams the instructions part runs over, each typed by its seam (T53; ADR-199).
// `instructions` has only a `contracts` edge (package-graph.csv row 30), so testkit's fake ledger plays the
// run stream, and a content store that seals every blob under a per-store AES-256-GCM key with a keyed
// HMAC digest plays the ledger's content port: what rests in it is ciphertext, so a byte scan over the
// store and the committed events can look for plaintext. The rig admits the part's drafts as a real store
// does: a stated kind, a body valid against its committed schema and under its cap, content only in the
// kind's declared slots. Files live only in per-test temporary trees, deleted at teardown; nothing reads
// the home directory, a real repository, the network or a secret.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type Head,
  type RunRef,
  type StoreScope,
  type StreamRef,
  canonicalize,
  check,
  digest,
  kindTable,
} from "@heniochos/contracts";
import type { GenerationTuple } from "@heniochos/contracts/authority";
import type {
  AppendReceipt,
  ArtifactRef,
  ContentInput,
  ContentResult,
  EventDraft,
  ScopeJournal,
} from "@heniochos/contracts/run";
import type {
  ChannelResolver,
  ContentPort,
  TokenCounter,
  VersionRequest,
} from "@heniochos/instructions";
import { createFakeLedger } from "@heniochos/testkit";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t53",
  storeEpoch: 0,
} as StoreScope;
export const RUN = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a53" } as RunRef;
export const GENERATION = {
  storeEpoch: 0,
  session: 1,
  principalPolicy: 1,
  grants: 1,
  writer: 1,
  scopeFreeze: 0,
  placement: 1,
} as GenerationTuple;
export const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
const enc = new TextEncoder();

/**
 * The committed body schema of `id` (`heniochos/<path>@<n>` → `packages/contracts/schemas/<path>.<n>.json`),
 * found beside the `contracts` entry the module resolves, so the kit's transpiled copy reads it too.
 */
export function committedSchema(id: string): unknown {
  const m = /^heniochos\/(.+)@(\d+)$/u.exec(id);
  if (!m) {
    throw new Error(`not a schema id: ${id}`);
  }
  const at = new URL(
    `../schemas/${m[1]}.${m[2]}.json`,
    import.meta.resolve("@heniochos/contracts"),
  );
  return JSON.parse(readFileSync(fileURLToPath(at), "utf8"));
}

/** A per-test temporary tree: `files` maps root-relative paths to text. `done` deletes it. */
export function tree(files: Record<string, string> = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "t53-")));
  const root = join(base, "repo");
  const write = (rel: string, text: string, at = root) => (
    mkdirSync(dirname(join(at, rel)), { recursive: true }),
    writeFileSync(join(at, rel), text)
  );
  mkdirSync(root);
  for (const [rel, text] of Object.entries(files)) {
    write(rel, text);
  }
  return { base, root, write, done: () => rmSync(base, { recursive: true, force: true }) };
}

/** The sealed content store: keyed HMAC digests, AES-256-GCM at rest, and `state` to make a blob unreadable. */
export function contentStore(): ContentPort & {
  readonly atRest: () => Buffer[];
  readonly lose: (ref: ContentRef) => void;
  captures: number;
} {
  const key = randomBytes(32);
  const mac = randomBytes(32);
  const blobs = new Map<string, { iv: Buffer; data: Buffer; tag: Buffer; mediaType: string }>();
  const self = {
    captures: 0,
    async capture(input: ContentInput) {
      self.captures += 1;
      const digest =
        `hmac-sha256:${createHmac("sha256", mac).update(input.bytes).digest("hex")}` as const;
      const iv = randomBytes(12);
      const c = createCipheriv("aes-256-gcm", key, iv);
      const data = Buffer.concat([c.update(input.bytes), c.final()]);
      blobs.set(digest, { iv, data, tag: c.getAuthTag(), mediaType: input.mediaType });
      return {
        ok: true as const,
        value: {
          ref: {
            origin: SCOPE,
            erasureScope: "conv-1",
            epoch: 0,
            digest,
            digestDomain: "keyed-content@1",
            byteLength: input.bytes.length,
          } as ContentRef as ArtifactRef,
        },
      };
    },
    async read(ref: ContentRef): Promise<ContentResult> {
      const b = blobs.get(ref.digest);
      if (!b) {
        return { state: "missing" };
      }
      const d = createDecipheriv("aes-256-gcm", key, b.iv);
      d.setAuthTag(b.tag);
      return {
        state: "ok",
        bytes: new Uint8Array(Buffer.concat([d.update(b.data), d.final()])),
        mediaType: b.mediaType,
        losses: [],
      };
    },
    atRest: () => [...blobs.values()].map((b) => b.data),
    lose: (ref: ContentRef) => void blobs.delete(ref.digest),
  };
  return self;
}

/** A fixture counter, labelled `heuristic`: one token per UTF-8 byte, an upper bound for a byte-level tokenizer. Real counts are LV-07's. */
export const counter = (over: Partial<TokenCounter> = {}): TokenCounter => ({
  method: "heuristic",
  bound: "empirical",
  fullRequest: false,
  count: (b) => ({ value: b.length, method: "heuristic" }),
  ...over,
});
/** A channel resolver whose answers can move; `calls` counts every resolution. */
export function channels(versions: Record<string, Digest>) {
  const self = {
    calls: 0,
    versions,
    async resolve(r: VersionRequest) {
      self.calls += 1;
      const v = self.versions[r.channel];
      return v
        ? { ok: true as const, value: v }
        : {
            ok: false as const,
            error: { kind: "refused", code: "channel_unknown", reason: "no such channel" } as never,
          };
    },
  };
  return self satisfies ChannelResolver;
}

const isContentRef = (v: unknown): boolean =>
  typeof v === "object" &&
  v !== null &&
  (v as { digestDomain?: unknown }).digestDomain === "keyed-content@1";
/** Content references only at the kind's declared slots, never inside an array (the ledger's rule). */
function slotsHold(v: unknown, slots: readonly string[], key?: string, inArray = false): boolean {
  if (isContentRef(v)) {
    return !inArray && key !== undefined && slots.includes(key);
  }
  if (Array.isArray(v)) {
    return v.every((x) => slotsHold(x, slots, undefined, true));
  }
  if (typeof v === "object" && v !== null) {
    return Object.entries(v).every(([k, x]) => slotsHold(x, slots, k));
  }
  return true;
}

/** Admits one draft as a real store does: a stated kind, a body valid against its committed schema and under its cap, content only in its declared slots, on a stream its entry allows. */
function admitDraft(d: EventDraft, stream: "run" | "control" = "run") {
  const spec = kindTable.find((k) => k.kind === d.kind);
  if (!spec || spec.maxBodyBytes === "unknown" || spec.contentSlots === "unknown") {
    throw new Error(`kind_unloaded ${d.kind}`);
  }
  const c = check(committedSchema(d.schema.id), d.payload);
  if (!c.ok) {
    throw new Error(`body_invalid ${d.kind} ${JSON.stringify(c.error)}`);
  }
  const text = canonicalize(d.payload);
  if (!text.ok || enc.encode(text.value).length > spec.maxBodyBytes) {
    throw new Error(`body_too_large ${d.kind}`);
  }
  if (!slotsHold(d.payload, spec.contentSlots)) {
    throw new Error(`slot_undeclared ${d.kind}`);
  }
  if (!(spec.streams as readonly string[]).includes(stream)) {
    throw new Error(`stream_not_allowed ${d.kind}`);
  }
  return spec;
}

/**
 * A memory `ScopeJournal` over `SCOPE` (T80): each group is admitted as a real store admits it,
 * attributed to its kind owner's producer (ADR-103), and a group at a stale head conflicts and
 * writes nothing.
 */
export function journal() {
  const streams = new Map<string, EventEnvelope[]>();
  const key = (s: StreamRef) => JSON.stringify(s);
  const headOf = (s: StreamRef): Head => {
    const last = streams.get(key(s))?.at(-1);
    return (
      last ? { kind: "committed", seq: last.seq, hash: last.hash } : { kind: "empty", seq: 0 }
    ) as Head;
  };
  const self = {
    streams,
    commits: 0,
    scope: SCOPE,
    async commit(groups: Parameters<ScopeJournal["commit"]>[0]) {
      for (const [at, g] of groups.entries()) {
        const to = g.to as { readonly stream: StreamRef; readonly expected: Head };
        if (headOf(to.stream).seq !== to.expected.seq) {
          return { ok: false as const, error: { at, error: { code: "conflict" } } as never };
        }
        g.group.forEach((d) => admitDraft(d, (to.stream as { kind: "run" | "control" }).kind));
      }
      for (const g of groups) {
        const to = g.to as { readonly stream: StreamRef };
        const list = streams.get(key(to.stream)) ?? [];
        for (const d of g.group) {
          const seq = list.length + 1;
          list.push({
            kind: d.kind,
            schema: d.schema,
            payload: d.payload,
            stream: to.stream,
            seq,
            hash: (digest({ seq, payload: d.payload }) as { value: Digest }).value,
            producer: { part: kindTable.find((k) => k.kind === d.kind)?.owner },
          } as unknown as EventEnvelope);
        }
        streams.set(key(to.stream), list);
      }
      self.commits += 1;
      return { ok: true as const, value: [] as readonly AppendReceipt[] };
    },
    async head(s: StreamRef) {
      return headOf(s);
    },
    async *read(s: StreamRef) {
      yield* streams.get(key(s)) ?? [];
    },
  };
  return self satisfies ScopeJournal;
}

/** One run's stream: `append` admits the part's own drafts as a real store does. */
export function rig() {
  const ledger = createFakeLedger({ scope: SCOPE });
  const sink = ledger.sink(RUN);
  const self = {
    ledger,
    async append(group: readonly EventDraft[]) {
      for (const d of group) {
        admitDraft(d);
      }
      await sink.append(group);
    },
    async events(): Promise<EventEnvelope[]> {
      const out: EventEnvelope[] = [];
      for await (const e of ledger.events(RUN)) {
        out.push(e);
      }
      return out;
    },
  };
  return self;
}
