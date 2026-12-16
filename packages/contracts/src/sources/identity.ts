/**
 * The X1 §2 identity and reference model (SD-026; ADR-026; REQ-ARCH-108, -200, -201, -204), C0
 * slice: the one TypeBox source of each shape. Opaque ids are bounded, content-free strings that
 * are never authority; their kind is a type-level brand. Every committed event position starts at
 * 1, ordinals start at 1, and only an empty head uses 0. A bare id is resolved only inside an
 * explicit `StoreScope`, so every cross-store reference here is qualified. Off the export map:
 * the public types are derived from these by the schema pipeline (ADR-023).
 */
import { type TLiteral, type TSchema, type TUnion, Type } from "typebox";
import { identifierPatterns } from "../identifiers.js";

const MAX = Number.MAX_SAFE_INTEGER;
/** 1–128 characters, no whitespace and no `/` (the text-form separator). */
export const ID_PATTERN = "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$";

export const object = <P extends Record<string, TSchema>>(properties: P, $id?: string) =>
  Type.Object(properties, { additionalProperties: false, ...($id ? { $id } : {}) });
export const id = <K extends string>(_kind: K) =>
  Type.Unsafe<string & { readonly identityKind: K }>(Type.String({ pattern: ID_PATTERN }));
export const safeUInt = () => Type.Integer({ minimum: 0, maximum: MAX });
export const eventSeq = (o: { $id?: string } = {}) =>
  Type.Unsafe<number & { readonly positiveEventSeq: true }>(
    Type.Integer({ minimum: 1, maximum: MAX, ...o }),
  );
export const ordinal = (o: { $id?: string } = {}) =>
  Type.Unsafe<number & { readonly positiveRunOrdinal: true }>(
    Type.Integer({ minimum: 1, maximum: MAX, ...o }),
  );
export const digest = (o: { $id?: string } = {}) =>
  Type.Unsafe<`sha256:${string}`>(Type.String({ pattern: "^sha256:[0-9a-f]{64}$", ...o }));
export const contentDigest = (o: { $id?: string } = {}) =>
  Type.Unsafe<`hmac-sha256:${string}`>(
    Type.String({ pattern: "^hmac-sha256:[0-9a-f]{64}$", ...o }),
  );
/** A closed sum of string members, spelled once each. */
export const literals = <const T extends readonly string[]>(values: T) =>
  Type.Union(values.map((v) => Type.Literal(v))) as unknown as TUnion<{
    -readonly [K in keyof T]: TLiteral<T[K]>;
  }>;

export const DigestSchema = digest({ $id: "heniochos/digest@1" });
export const ContentDigestSchema = contentDigest({ $id: "heniochos/content-digest@1" });
export const EventSeqSchema = eventSeq({ $id: "heniochos/event-seq@1" });
export const OrdinalSchema = ordinal({ $id: "heniochos/ordinal@1" });
/** Canonical UTC RFC 3339, with up to nanosecond precision. */
const INSTANT_PATTERN =
  "^[0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])T(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](?:\\.[0-9]{1,9})?Z$";
export const instant = (o: { $id?: string } = {}) =>
  Type.String({ ...o, pattern: INSTANT_PATTERN });
export const InstantSchema = instant({ $id: "heniochos/instant@1" });

/** The public binding of one logical store (`identity.StoreScope`; formerly part of `StoreBinding`). */
const storeScopeFields = {
  deployment: id("deployment"),
  tenant: id("tenant"),
  store: id("store"),
  storeEpoch: safeUInt(),
};
export const StoreScopeSchema = object(storeScopeFields, "heniochos/identity/store-scope@1");
export const scope = () => object(storeScopeFields);

export const runRef = ($id?: string) => object({ scope: scope(), run: id("run") }, $id);
export const RunRefSchema = runRef("heniochos/run-ref@1");
export const schemaRef = ($id?: string) =>
  object({ id: Type.String({ pattern: identifierPatterns.schemaId }), digest: digest() }, $id);
export const SchemaRefSchema = schemaRef("heniochos/schema-ref@1");
/** A structural or configuration artifact, by its registered schema and digest. */
export const immutableRef = ($id?: string) =>
  object({ schema: schemaRef(), digest: digest() }, $id);
export const ImmutableRefSchema = immutableRef("heniochos/immutable-ref@1");

const CONTROL_DOMAINS = [
  "operations",
  "authority",
  "custody",
  "accounting",
  "scheduler",
  "coordination",
  "fleet",
  "distribution",
  "identity",
  "trace",
] as const;
/** A principal-partitioned durable journal: not a fake model run. */
const controlRef = ($id?: string) =>
  object(
    {
      scope: scope(),
      partition: id("principal"),
      domain: literals(CONTROL_DOMAINS),
      stream: id("control"),
    },
    $id,
  );
export const ControlRefSchema = controlRef("heniochos/control-ref@1");
export const eventRef = ($id?: string) =>
  object({ run: runRef(), seq: eventSeq(), hash: digest() }, $id);
export const EventRefSchema = eventRef("heniochos/event-ref@1");
/** The closed subject's recovery stream, bound to its exact terminal head. */
const recoveryRef = ($id?: string) =>
  object({ scope: scope(), subject: runRef(), terminal: eventRef(), stream: id("recovery") }, $id);
export const RecoveryRefSchema = recoveryRef("heniochos/recovery-ref@1");

/** Run, control and recovery streams are separate discriminants; correlation alone grants nothing. */
export const streamRef = ($id?: string) =>
  Type.Union(
    [
      object({ kind: Type.Literal("run"), ref: runRef() }),
      object({ kind: Type.Literal("control"), ref: controlRef() }),
      object({ kind: Type.Literal("recovery"), ref: recoveryRef() }),
    ],
    $id ? { $id } : {},
  );
export const StreamRefSchema = streamRef("heniochos/stream-ref@1");
export const recordRef = ($id?: string) =>
  object({ stream: streamRef(), seq: eventSeq(), hash: digest() }, $id);
export const RecordRefSchema = recordRef("heniochos/record-ref@1");
/** An empty head alone uses position 0; a committed head names a real event position from 1. */
export const head = ($id?: string) =>
  Type.Union(
    [
      object({ kind: Type.Literal("empty"), seq: Type.Literal(0), hash: digest() }),
      object({ kind: Type.Literal("committed"), seq: eventSeq(), hash: digest() }),
    ],
    $id ? { $id } : {},
  );
export const HeadSchema = head("heniochos/head@1");

/** Logical origin survives copying; local storage and authority binding do not. */
export const originEvent = ($id?: string) =>
  object({ originStore: id("store"), run: id("run"), seq: eventSeq(), hash: digest() }, $id);
export const OriginEventSchema = originEvent("heniochos/origin-event@1");
/** Imported bytes: the origin record's canonical text, kept as captured, plus the destination binding it gains. */
export const OriginBytesSchema = object(
  { origin: originEvent(), canonical: Type.String(), destination: scope() },
  "heniochos/origin-bytes@1",
);

/** A keyed, scoped content commitment: the erasure scope and epoch name the MAC key. */
export const contentRef = ($id?: string) =>
  object(
    {
      origin: scope(),
      erasureScope: id("erasure-scope"),
      epoch: safeUInt(),
      digest: contentDigest(),
      digestDomain: Type.Literal("keyed-content@1"),
      byteLength: safeUInt(),
    },
    $id,
  );
export const ContentRefSchema = contentRef("heniochos/content-ref@1");
/** A structural artifact's reference (REQ-RUN-224): plain `sha256:` over its bytes and their true size, never keyed. */
export const structuralRef = ($id?: string) =>
  object(
    { digest: digest(), digestDomain: Type.Literal("structural@1"), byteLength: safeUInt() },
    $id,
  );
/** A request commitment, scoped to a store and keyed by that store's custody epoch. */
export const requestCommitment = ($id?: string) =>
  object(
    {
      domain: Type.Literal("scoped-request@1"),
      scope: scope(),
      epoch: safeUInt(),
      digest: contentDigest(),
    },
    $id,
  );
export const RequestCommitmentSchema = requestCommitment("heniochos/request-commitment@1");

/** A subject run stream that can still take facts, and one frozen at its terminal event. */
export const OpenSubjectSchema = object(
  { run: runRef(), head: head() },
  "heniochos/open-subject@1",
);
export const TerminalSubjectSchema = object(
  { run: runRef(), terminal: eventRef() },
  "heniochos/terminal-subject@1",
);
/** Writer authority: a fenced stream; active writer fences begin at 1. */
export const WriterFenceSchema = object(
  {
    stream: streamRef(),
    fence: Type.Unsafe<number & { readonly positiveWriterFence: true }>(
      Type.Integer({ minimum: 1, maximum: MAX }),
    ),
  },
  "heniochos/writer-fence@1",
);
/** A read-only index: it reads up to a head and can never grant writer authority. */
export const ReadOnlyIndexSchema = object(
  { scope: scope(), index: id("index"), head: head() },
  "heniochos/read-only-index@1",
);

/** Entities: conversation ⊃ run ⊃ turn ⊃ step, each with a stable id; auth session and connection are distinct. */
const scopedConversation = () => object({ scope: scope(), id: id("conversation") });
export const ConversationSchema = object(
  { scope: scope(), conversation: id("conversation") },
  "heniochos/conversation@1",
);
export const AuthSessionSchema = object(
  {
    scope: scope(),
    principal: id("principal"),
    session: id("auth-session"),
    generation: safeUInt(),
  },
  "heniochos/auth-session@1",
);
export const ConnectionSchema = object(
  { scope: scope(), connection: id("connection") },
  "heniochos/connection@1",
);
export const TurnSchema = object({ run: runRef(), turn: ordinal() }, "heniochos/turn@1");
/** `step` is the run-wide step ordinal; `turn` is the turn it belongs to. */
export const StepSchema = object(
  { run: runRef(), turn: ordinal(), step: ordinal() },
  "heniochos/step@1",
);

/** Run class: subject, scoring or controller. A controller states its kind and has no fabricated model participant. */
const modelParticipant = () =>
  object({ kind: literals(["native", "hosted"] as const), plan: immutableRef() });
const CONTROLLER_KINDS = [
  "experiment",
  "promotion",
  "curation",
  "dataset",
  "suite",
  "import",
] as const;
const runClass = ($id?: string) =>
  Type.Union(
    [
      object({ class: Type.Literal("subject"), participant: modelParticipant() }),
      object({ class: Type.Literal("scoring"), participant: modelParticipant() }),
      object({
        class: Type.Literal("controller"),
        controllerKind: literals(CONTROLLER_KINDS),
        participant: object({ kind: Type.Literal("controller") }),
      }),
    ],
    $id ? { $id } : {},
  );
export const RunClassSchema = runClass("heniochos/run-class@1");
/** A run's identity: its qualified ref, conversation, root, a child's parent, and its class. */
export const RunIdentitySchema = object(
  {
    ref: runRef(),
    conversation: scopedConversation(),
    root: runRef(),
    parent: Type.Optional(runRef()),
    runClass: runClass(),
  },
  "heniochos/run-identity@1",
);
/** A trial owns exactly one subject run plus zero or more scoring runs, each caused by the subject's terminal event. */
export const TrialSchema = object(
  {
    scope: scope(),
    trial: id("trial"),
    subject: runRef(),
    scoring: Type.Array(object({ run: runRef(), causedBy: eventRef() })),
  },
  "heniochos/trial@1",
);

export const identitySources = {
  Digest: DigestSchema,
  ContentDigest: ContentDigestSchema,
  EventSeq: EventSeqSchema,
  Ordinal: OrdinalSchema,
  Instant: InstantSchema,
  StoreScope: StoreScopeSchema,
  RunRef: RunRefSchema,
  SchemaRef: SchemaRefSchema,
  ImmutableRef: ImmutableRefSchema,
  ControlRef: ControlRefSchema,
  EventRef: EventRefSchema,
  RecoveryRef: RecoveryRefSchema,
  StreamRef: StreamRefSchema,
  RecordRef: RecordRefSchema,
  Head: HeadSchema,
  OriginEvent: OriginEventSchema,
  OriginBytes: OriginBytesSchema,
  ContentRef: ContentRefSchema,
  RequestCommitment: RequestCommitmentSchema,
  OpenSubject: OpenSubjectSchema,
  TerminalSubject: TerminalSubjectSchema,
  WriterFence: WriterFenceSchema,
  ReadOnlyIndex: ReadOnlyIndexSchema,
  Conversation: ConversationSchema,
  AuthSession: AuthSessionSchema,
  Connection: ConnectionSchema,
  Turn: TurnSchema,
  Step: StepSchema,
  RunClass: RunClassSchema,
  RunIdentity: RunIdentitySchema,
  Trial: TrialSchema,
} as const;
