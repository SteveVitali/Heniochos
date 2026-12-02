/**
 * The content store (SD-062, SD-063, SD-064; ADR-142 to ADR-145; spec §5.1, §2.5 invariant 3; R2
 * §4.3–§4.5, §7.1; REQ-RUN-108, -208, -210, -218 to -221, -224, -226, -229, REQ-SCOPE-320). Events
 * carry metadata only; every byte string a run captures goes here and is referenced by an
 * `ArtifactRef`. Captured content passes the capture-time redactor, is sealed with AES-256-GCM under
 * its erasure scope's data key through the injected `Keystore` port, and is addressed by its keyed
 * `hmac-sha256:` digest, so no plaintext path exists and an unavailable port refuses the capture. A
 * structural artifact is addressed by plain `sha256:` over its bytes and stored as it is. A blob is
 * staged by its writer and committed in the transaction of the first append that references it; it
 * is skipped only once a committed append, or the store's committed set, confirms its digest.
 */
import {
  type CallOptions,
  type ContentRef,
  type CredentialPatternSet,
  type Digest,
  type JsonValue,
  type Refusal,
  type Result,
  type StoreScope,
  canonicalize,
  credentialPatterns,
  digest,
  err,
  findCredentials,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ErasureScopeRef, Keystore } from "@heniochos/contracts/authority";
import type {
  ArtifactRef,
  ContentClass,
  ContentInput,
  ContentResult,
  ErasureScope,
  LossEntry,
  RedactionResult,
  Redactor,
  RequestManifest,
  ScopeProvenance,
} from "@heniochos/contracts/run";
import type { BlobWrite, StoreAdapter } from "./store.js";

/** The blob format: `JCS(header) ‖ LF ‖ body`, the body sealed bytes for captured content and the bytes themselves for a structural artifact. */
export const BLOB_FORMAT = "heniochos/blob@1";
/** REQ-RUN-210's default per-kind inline cap. */
export const DEFAULT_INLINE_CAP = 16 * 1024;
/** The custody epoch C0 seals under; T50's ratchet moves it. */
export const CONTENT_EPOCH = 1;
export const REQUEST_MANIFEST_MEDIA_TYPE = "application/vnd.heniochos.request-manifest+json";
const MANIFEST = "heniochos/request-manifest@1";
const MANIFEST_LIMIT = 4096;
/** The most staged, unconfirmed blob bytes one writer holds. */
const STAGED_LIMIT = 64 * 1024 * 1024;
const MEDIA = /^[a-z]+\/[a-z0-9][a-z0-9.+-]{0,126}$/u;
const KEYED = /^hmac-sha256:[0-9a-f]{64}$/u;
/** REQ-SCOPE-320's declared persistence policy, which append and capture enforce. */
export const PERSISTENCE_POLICY = Object.freeze({
  secretValues: "excluded",
  streamingDeltas: "excluded",
  largePayloads: "content-address",
  inlineCapBytes: DEFAULT_INLINE_CAP,
} as const);

/** The port for a scope: one port for every scope, or one per scope (T32's port serves its writer's one current scope). */
export type KeystoreProvider = Keystore | ((scope: ErasureScopeRef) => Keystore | undefined);
/** A blob's header: its class, media type, the capture's loss entries and a retention hold. */
export interface BlobHeader {
  readonly format: typeof BLOB_FORMAT;
  readonly class: ContentClass;
  readonly mediaType: string;
  readonly losses?: readonly LossEntry[];
  readonly retention?: "replay";
}
/** A capture: its reference, one loss entry per redaction in the stored bytes, and, when truncated for persistence, the original's size and digest. */
export interface Captured {
  readonly ref: ArtifactRef;
  readonly losses: readonly LossEntry[];
  readonly truncated?: { readonly byteLength: number; readonly digest: string };
}
export interface CaptureOptions extends CallOptions {
  /** Keep at most this many bytes, recording the original's size and digest. */
  readonly maxBytes?: number;
  /** `replay`: kept while its run or conversation can still continue (REQ-RUN-229). */
  readonly retention?: "replay";
  /**
   * Content this writer captured, or a committed append holds, that commits with the first append
   * referencing this capture, as a request manifest's chunks do (REQ-RUN-219; ADR-319). Any other
   * child is refused `content_child_unresolved`.
   */
  readonly children?: readonly ArtifactRef[];
}
/** A run's content writer, at the run's erasure scope. */
export interface RunContentWriter {
  readonly scope: ErasureScopeRef;
  capture(input: ContentInput, options?: CaptureOptions): Promise<Result<Captured, Refusal>>;
  /** A request body as ordered chunks plus its `request-manifest@1`; the returned ref is the manifest's, whose digest is the request digest. */
  request(
    segments: readonly Uint8Array[],
    options?: CallOptions,
  ): Promise<Result<Captured, Refusal>>;
  /** A payload member inline when its canonical bytes fit `cap` (default 16 KiB), otherwise stored as an artifact (captured unless `class` is structural). */
  place(
    value: JsonValue,
    options?: { readonly cap?: number; readonly class?: ContentClass },
  ): Promise<Result<{ readonly inline: JsonValue } | Captured, Refusal>>;
  /** Copies captured content into a dataset or export scope of its own, re-encrypted, with its provenance link. */
  copy(
    ref: ContentRef,
    to: ErasureScope,
    options?: CallOptions,
  ): Promise<Result<{ readonly ref: ContentRef; readonly provenance: ScopeProvenance }, Refusal>>;
}
/** The writer's side the ledger drives: the blobs a group's references need, and their confirmation once committed. */
export interface ContentStaging {
  readonly api: RunContentWriter;
  /** The erasure scope this staging captures into. */
  readonly scope: ErasureScopeRef;
  blobs(keys: readonly string[]): readonly BlobWrite[];
  confirm(keys: readonly string[]): void;
}

const utf8 = (s: string) => new TextEncoder().encode(s);
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const latin1 = (b: Uint8Array) => {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) {
    s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  }
  return s;
};
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isRefusal = (v: unknown): v is Refusal => isObject(v) && v.kind === "refused";
const unavailable = (code: string, why: string): ContentResult => ({
  state: "unavailable",
  refusal: refusal(code, why),
});

/** `sha256:` over raw bytes (REQ-RUN-208). */
export async function bytesDigest(bytes: Uint8Array): Promise<Digest> {
  return `sha256:${hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)))}`;
}
/** A value with every integer above 2^53 − 1 (a bigint or an unsafe number) and every non-finite number spelled as a decimal string, so `digest` hashes it (REQ-RUN-208; ADR-114 keeps the producer's encoding explicit). */
export function encodeForDigest(value: unknown): unknown {
  if (typeof value === "bigint") {
    return value.toString();
  }
  if (typeof value === "number") {
    return !Number.isFinite(value)
      ? String(value)
      : Number.isInteger(value) && !Number.isSafeInteger(value)
        ? BigInt(value).toString()
        : value;
  }
  if (Array.isArray(value)) {
    return value.map(encodeForDigest);
  }
  return isObject(value)
    ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encodeForDigest(v)]))
    : value;
}
/** T3's `digest` of a structural value after `encodeForDigest`. */
export const structuralDigest = (value: unknown): Result<Digest, Refusal> =>
  digest(encodeForDigest(value));
/** An erasure scope's id in a `ContentRef`: `<kind>:<id>`. */
export const erasureScopeId = (scope: ErasureScope): string => `${scope.kind}:${scope.id}`;
/** The default erasure scope: the run's conversation, in its store (REQ-RUN-221). */
export const conversationScope = (store: StoreScope, conversation: string): ErasureScopeRef =>
  ({
    scope: store,
    erasureScope: erasureScopeId({ kind: "conversation", id: conversation }),
  }) as ErasureScopeRef;

/** Whether `v` is an `ArtifactRef`: a keyed content ref or a structural ref. */
export function isArtifactRef(v: unknown): v is ArtifactRef {
  if (!isObject(v) || !Number.isSafeInteger(v.byteLength) || typeof v.digest !== "string") {
    return false;
  }
  return v.digestDomain === "keyed-content@1"
    ? KEYED.test(v.digest) && isObject(v.origin) && typeof v.erasureScope === "string"
    : v.digestDomain === "structural@1" && /^sha256:[0-9a-f]{64}$/u.test(v.digest);
}
/** The digest of every artifact a value references, at any depth (media references included). */
export function referencedDigests(value: unknown, out = new Set<string>()): Set<string> {
  if (isArtifactRef(value)) {
    out.add(value.digest);
  } else if (Array.isArray(value)) {
    for (const x of value) {
      referencedDigests(x, out);
    }
  } else if (isObject(value)) {
    for (const x of Object.values(value)) {
      referencedDigests(x, out);
    }
  }
  return out;
}

/** The C0 capture-time redactor (SD-064; REQ-RUN-226): each match of the credential-pattern set becomes `[REDACTED:<pattern>]`, with one loss entry and never the original. Bytes are read one byte per character, so any content is scanned and the rest kept exactly. */
export function credentialRedactor(set: CredentialPatternSet = credentialPatterns): Redactor {
  const rule = `heniochos/credential-patterns@${set.version}`;
  return {
    redact(bytes): RedactionResult {
      const text = latin1(bytes);
      const spans = findCredentials(text, set);
      if (spans.length === 0) {
        return { bytes, losses: [] };
      }
      const losses: LossEntry[] = [];
      let out = "";
      let last = 0;
      for (const s of spans) {
        if (s.start < last) {
          continue;
        }
        const mark = `[REDACTED:${s.pattern}]`;
        out += text.slice(last, s.start);
        losses.push({ rule, pattern: s.pattern, at: out.length, length: mark.length });
        out += mark;
        last = s.end;
      }
      out += text.slice(last);
      return { bytes: Uint8Array.from(out, (c) => c.charCodeAt(0)), losses };
    },
  };
}

/** A blob in the blob format. */
export function encodeBlob(header: BlobHeader, body: Uint8Array): Uint8Array {
  const head = utf8((canonicalize(header) as { value: string }).value);
  const out = new Uint8Array(head.length + 1 + body.length);
  out.set(head);
  out[head.length] = 0x0a;
  out.set(body, head.length + 1);
  return out;
}
/** A blob's header and body, or undefined when the bytes are not in the blob format. */
export function decodeBlob(
  blob: Uint8Array,
): { readonly header: BlobHeader; readonly body: Uint8Array } | undefined {
  const lf = blob.indexOf(0x0a);
  try {
    const header = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(blob.subarray(0, lf)),
    ) as BlobHeader;
    return lf > 0 && header?.format === BLOB_FORMAT && typeof header.mediaType === "string"
      ? { header, body: blob.subarray(lf + 1) }
      : undefined;
  } catch {
    return undefined;
  }
}

const portFor = (
  provider: KeystoreProvider | undefined,
  scope: ErasureScopeRef,
): Keystore | undefined => (typeof provider === "function" ? provider(scope) : provider);

/**
 * Reads one artifact (REQ-RUN-224): a structural blob checked against its `sha256:` address, captured
 * content opened through the port of its scope, which authenticates it against its ref. A blob of an
 * unknown class is opened as captured content; a read never returns bytes that did not verify.
 * `removed` answers for captured content the system stream erased or redacted (T71; REQ-RUN-222,
 * -225): its `erased` or `redacted` state stands in for the bytes, whatever the store still holds.
 */
export async function readContent(
  store: StoreAdapter,
  keystore: KeystoreProvider | undefined,
  ref: ArtifactRef,
  options?: CallOptions,
  removed?: (ref: ContentRef) => Promise<ContentResult | undefined>,
): Promise<ContentResult> {
  if (!isArtifactRef(ref)) {
    return unavailable("content_ref_invalid", "an artifact is read by its ArtifactRef");
  }
  const gone =
    ref.digestDomain === "keyed-content@1" ? await removed?.(ref as ContentRef) : undefined;
  if (gone) {
    return gone;
  }
  const blob = await store.blob(ref.digest).catch(() => null);
  if (blob === null) {
    return unavailable("store_unavailable", "the store did not answer the read");
  }
  if (blob === undefined) {
    return { state: "missing" };
  }
  const framed = decodeBlob(blob);
  if (!framed) {
    return { state: "corrupt" };
  }
  const { header, body } = framed;
  const losses = header.losses ?? [];
  if (ref.digestDomain === "structural@1") {
    const good =
      header.class === "structural" &&
      body.byteLength === ref.byteLength &&
      (await bytesDigest(body)) === ref.digest;
    return good
      ? { state: "ok", bytes: body.slice(), mediaType: header.mediaType, losses }
      : { state: "corrupt" };
  }
  const port = portFor(keystore, {
    scope: ref.origin,
    erasureScope: ref.erasureScope,
  } as ErasureScopeRef);
  if (!port) {
    return unavailable(
      "keystore_unavailable",
      "captured content is opened only through its scope's Keystore port",
    );
  }
  const opened = await port
    .open(ref, body, options)
    .catch(() => refusal("keystore_unavailable", "the Keystore port failed"));
  if (opened.kind === "opened") {
    return { state: "ok", bytes: opened.plaintext, mediaType: header.mediaType, losses };
  }
  return ["content_open_failed", "content_digest_mismatch", "content_format_unknown"].includes(
    opened.code,
  )
    ? { state: "corrupt" }
    : { state: "unavailable", refusal: opened };
}

/** A request body rebuilt from its manifest (REQ-RUN-218): every chunk in order, each read in the manifest's scope and epoch. */
export async function rebuildRequest(
  store: StoreAdapter,
  keystore: KeystoreProvider | undefined,
  ref: ContentRef,
  options?: CallOptions,
): Promise<Result<Uint8Array, Refusal>> {
  const read = await readContent(store, keystore, ref, options);
  if (read.state !== "ok" || read.mediaType !== REQUEST_MANIFEST_MEDIA_TYPE) {
    return err(
      refusal(
        "manifest_unreadable",
        `the request manifest reads ${read.state === "ok" ? "as another media type" : read.state}`,
      ),
    );
  }
  let m: RequestManifest;
  try {
    m = JSON.parse(new TextDecoder().decode(read.bytes)) as RequestManifest;
  } catch {
    return err(refusal("manifest_invalid", "the manifest is request-manifest@1 JSON"));
  }
  if (
    m?.v !== MANIFEST ||
    // Read as `unknown`, so the check does not widen the declared chunks to `any[]`.
    !Array.isArray(m.chunks as unknown) ||
    m.chunks.length === 0 ||
    m.chunks.length > MANIFEST_LIMIT
  ) {
    return err(refusal("manifest_invalid", "the manifest is request-manifest@1"));
  }
  const parts: Uint8Array[] = [];
  for (const [i, c] of m.chunks.entries()) {
    const chunk = await readContent(
      store,
      keystore,
      { ...ref, digest: c.digest, byteLength: c.byteLength },
      options,
    );
    if (chunk.state !== "ok") {
      return err(refusal("chunk_unreadable", `chunk ${i} reads ${chunk.state}`, ["chunks", i]));
    }
    parts.push(chunk.bytes);
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.byteLength, 0));
  parts.reduce((at, p) => (out.set(p, at), at + p.byteLength), 0);
  return ok(out);
}

/** A run's content writer over `store`, sealing through `keystore` and redacting with `redactor`, at `scope`. Its staged and confirmed sets are its own, so a writer that takes over starts from the store's committed set. */
export function contentStaging(
  store: StoreAdapter,
  keystore: KeystoreProvider | undefined,
  redactor: Redactor,
  scope: ErasureScopeRef,
): ContentStaging {
  const staged = new Map<
    string,
    { readonly blob: Uint8Array; readonly children: readonly string[] }
  >();
  const confirmed = new Set<string>();
  let stagedBytes = 0;

  async function stage(
    key: string,
    blob: Uint8Array,
    children: readonly string[] = [],
  ): Promise<Refusal | undefined> {
    const held = staged.get(key);
    if (held && children.some((c) => !held.children.includes(c))) {
      // The same bytes captured again name more children: each is sent with it.
      staged.set(key, { ...held, children: [...new Set([...held.children, ...children])] });
    }
    if (confirmed.has(key) || held) {
      return undefined;
    }
    // The store's committed set: a blob there was committed by a committed append.
    if ((await store.blob(key).catch(() => undefined)) !== undefined) {
      return void confirmed.add(key);
    }
    if (stagedBytes + blob.byteLength > STAGED_LIMIT) {
      return refusal(
        "content_staging_full",
        "the writer holds too many unappended captures; append the events that reference them",
      );
    }
    staged.set(key, { blob, children });
    stagedBytes += blob.byteLength;
    return undefined;
  }
  async function seal(
    target: ErasureScopeRef,
    bytes: Uint8Array,
    options?: CallOptions,
  ): Promise<Result<{ readonly ref: ContentRef; readonly ciphertext: Uint8Array }, Refusal>> {
    const port = portFor(keystore, target);
    if (!port) {
      return err(
        refusal(
          "keystore_unavailable",
          "captured content is sealed through its scope's Keystore port before any write; without one it is refused, never stored in plaintext",
        ),
      );
    }
    const sealed = await port
      .seal(target, CONTENT_EPOCH, bytes, options)
      .catch(() => refusal("keystore_unavailable", "the Keystore port failed"));
    return isRefusal(sealed) ? err(sealed) : ok({ ref: sealed.ref, ciphertext: sealed.ciphertext });
  }
  async function store1(
    input: ContentInput,
    options: Omit<CaptureOptions, "children"> & {
      readonly redact?: boolean;
      readonly children?: readonly string[];
    } = {},
  ): Promise<Result<Captured, Refusal>> {
    if (
      !(input?.bytes instanceof Uint8Array) ||
      typeof input.mediaType !== "string" ||
      !MEDIA.test(input.mediaType)
    ) {
      return err(refusal("content_input_invalid", "content is bytes with a media type"));
    }
    if (
      options.maxBytes !== undefined &&
      !(Number.isSafeInteger(options.maxBytes) && options.maxBytes >= 0)
    ) {
      return err(refusal("content_input_invalid", "maxBytes is a byte count"));
    }
    // An unknown class is captured content (REQ-RUN-224); only an explicit `structural` is not.
    const structural = input.class === "structural";
    const redacted =
      structural || options.redact === false
        ? { bytes: input.bytes, losses: [] }
        : await redactor.redact(input.bytes, options);
    let bytes = redacted.bytes;
    let losses = redacted.losses;
    let truncated: Captured["truncated"];
    if (options.maxBytes !== undefined && bytes.byteLength > options.maxBytes) {
      const whole = structural
        ? ok({ digest: await bytesDigest(bytes) })
        : await seal(scope, bytes, options).then((r) =>
            r.ok ? ok({ digest: r.value.ref.digest as string }) : r,
          );
      if (!whole.ok) {
        return whole;
      }
      truncated = { byteLength: bytes.byteLength, digest: whole.value.digest };
      const kept = options.maxBytes;
      bytes = bytes.slice(0, kept);
      losses = losses
        .filter((l) => l.at < kept)
        .map((l) => (l.at + l.length > kept ? { ...l, length: kept - l.at } : l));
    }
    const header: BlobHeader = {
      format: BLOB_FORMAT,
      class: structural ? "structural" : "content",
      mediaType: input.mediaType,
      ...(losses.length ? { losses } : {}),
      ...(options.retention ? { retention: options.retention } : {}),
    };
    let ref: ArtifactRef;
    let body: Uint8Array;
    if (structural) {
      ref = {
        digest: await bytesDigest(bytes),
        digestDomain: "structural@1",
        byteLength: bytes.byteLength,
      } as ArtifactRef;
      body = bytes;
    } else {
      const sealed = await seal(scope, bytes, options);
      if (!sealed.ok) {
        return sealed;
      }
      ({ ref, ciphertext: body } = sealed.value);
    }
    const full = await stage(ref.digest, encodeBlob(header, body), options.children);
    return full ? err(full) : ok({ ref, losses, ...(truncated ? { truncated } : {}) });
  }

  const api: RunContentWriter = {
    scope,
    async capture(input, options = {}) {
      const { children, ...rest } = options;
      // Each child is one this writer staged or confirmed, or one the store's committed set holds.
      const keys: string[] = [];
      for (const [i, c] of (children ?? []).entries()) {
        const known =
          isArtifactRef(c) &&
          (staged.has(c.digest) ||
            confirmed.has(c.digest) ||
            (await store.blob(c.digest).catch(() => undefined)) !== undefined);
        if (!known) {
          return err(
            refusal(
              "content_child_unresolved",
              "a capture's child is content this writer captured or a committed append holds",
              ["children", i],
            ),
          );
        }
        keys.push(c.digest);
      }
      return store1(input, { ...rest, children: keys });
    },
    async request(segments, options) {
      // Read as `unknown`, so the check does not widen the declared segments to `any[]`.
      if (
        !Array.isArray(segments as unknown) ||
        segments.length === 0 ||
        segments.length > MANIFEST_LIMIT
      ) {
        return err(
          refusal("request_invalid", `a request is 1 to ${MANIFEST_LIMIT} ordered segments`),
        );
      }
      const chunks: { digest: string; byteLength: number }[] = [];
      const losses: LossEntry[] = [];
      for (const segment of segments) {
        const c = await store1({ bytes: segment, mediaType: "application/octet-stream" }, options);
        if (!c.ok) {
          return c;
        }
        const at = chunks.reduce((n, x) => n + x.byteLength, 0);
        losses.push(...c.value.losses.map((l) => ({ ...l, at: l.at + at })));
        chunks.push({ digest: c.value.ref.digest, byteLength: c.value.ref.byteLength });
      }
      const manifest = canonicalize({ v: MANIFEST, chunks });
      if (!manifest.ok) {
        return err(manifest.error);
      }
      const m = await store1(
        { bytes: utf8(manifest.value), mediaType: REQUEST_MANIFEST_MEDIA_TYPE },
        { ...options, redact: false, children: chunks.map((c) => c.digest) },
      );
      return m.ok ? ok({ ref: m.value.ref, losses }) : m;
    },
    async place(value, options = {}) {
      const cap = options.cap ?? DEFAULT_INLINE_CAP;
      const text = canonicalize(value);
      if (!text.ok) {
        return err(text.error);
      }
      const bytes = utf8(text.value);
      return bytes.byteLength <= cap
        ? ok({ inline: value })
        : store1({
            bytes,
            mediaType: "application/json",
            ...(options.class ? { class: options.class } : {}),
          });
    },
    async copy(ref, to, options) {
      if (to?.kind !== "dataset" && to?.kind !== "export") {
        return err(
          refusal("copy_scope_invalid", "a copy goes into a dataset or export scope of its own", [
            "to",
            "kind",
          ]),
        );
      }
      if (!isArtifactRef(ref) || ref.digestDomain !== "keyed-content@1") {
        return err(
          refusal("content_ref_invalid", "a copy reads captured content by its ContentRef"),
        );
      }
      const read = await readContent(store, keystore, ref, options);
      if (read.state !== "ok") {
        return err(refusal("content_unreadable", `the source reads ${read.state}`));
      }
      const target = { scope: scope.scope, erasureScope: erasureScopeId(to) } as ErasureScopeRef;
      const sealed = await seal(target, read.bytes, options);
      if (!sealed.ok) {
        return sealed;
      }
      const full = await stage(
        sealed.value.ref.digest,
        encodeBlob(
          {
            format: BLOB_FORMAT,
            class: "content",
            mediaType: read.mediaType,
            ...(read.losses.length ? { losses: read.losses } : {}),
          },
          sealed.value.ciphertext,
        ),
      );
      if (full) {
        return err(full);
      }
      const provenance = {
        scope: target,
        source: { scope: ref.origin, erasureScope: ref.erasureScope },
        from: ref.digest,
        to: sealed.value.ref.digest,
      } as ScopeProvenance;
      return ok({ ref: sealed.value.ref, provenance });
    },
  };
  return {
    api,
    scope,
    blobs(keys) {
      const out = new Map<string, BlobWrite>();
      const add = (key: string): void => {
        const s = staged.get(key);
        if (!s || confirmed.has(key) || out.has(key)) {
          return;
        }
        out.set(key, { digest: key, bytes: s.blob });
        s.children.forEach(add);
      };
      keys.forEach(add);
      return [...out.values()];
    },
    confirm(keys) {
      for (const key of keys) {
        const s = staged.get(key);
        if (s) {
          stagedBytes -= s.blob.byteLength;
          staged.delete(key);
        }
        confirmed.add(key);
      }
    },
  };
}
