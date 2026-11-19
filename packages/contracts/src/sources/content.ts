/**
 * The content model's records (SD-062, SD-063, SD-064; ADR-142 to ADR-144; spec §5.1; R2 §4.3–§4.4,
 * §7.1), C0 slice. Captured content is referenced by X1's keyed `ContentRef` (`hmac-sha256:` under the
 * erasure scope's MAC key) and structural artifacts by a plain `sha256:` `StructuralRef`; an
 * `ArtifactRef` is either. An erasure scope is a conversation (the default), a principal, a dataset or
 * an export; a copy into a dataset or export scope carries its provenance link to the source scope. A
 * request body is ordered chunks plus a `request-manifest@1`, whose keyed digest is the request digest.
 * A capture-time redaction records one loss entry per replacement and never the original. The byte
 * forms (`ContentInput`, `ContentResult`) and the redactor seam are declared in `run/content.ts`.
 * Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { ErasureScopeRefSchema } from "./custody.js";
import { contentDigest, contentRef, digest, literals, object, safeUInt } from "./identity.js";

/** The most chunks one request manifest lists. */
export const MANIFEST_CHUNK_LIMIT = 4096;
const scopeRef = () =>
  Type.Object(ErasureScopeRefSchema.properties, { additionalProperties: false });

/** A content class: captured `content` (the default, and what an unknown class reads as) or a `structural` artifact. */
export const ContentClassSchema = Type.Union(literals(["content", "structural"] as const).anyOf, {
  $id: "heniochos/content-class@1",
});
/** A structural artifact (plan, definition, profile, price or capability table, dataset version): plain `sha256:` over its bytes, never encrypted per scope. */
export const StructuralRefSchema = object(
  { digest: digest(), digestDomain: Type.Literal("structural@1"), byteLength: safeUInt() },
  "heniochos/structural-ref@1",
);
/** A reference to stored bytes: captured content by its keyed `ContentRef`, or a structural artifact by its `StructuralRef`. */
export const ArtifactRefSchema = Type.Union(
  [contentRef(), Type.Object(StructuralRefSchema.properties, { additionalProperties: false })],
  { $id: "heniochos/artifact-ref@1" },
);
/** R2's erasure scope: its kind and the subject it is keyed to. The id spells no `:`, so the scope id `<kind>:<id>` is unambiguous. */
export const ErasureScopeSchema = object(
  {
    kind: literals(["conversation", "principal", "dataset", "export"] as const),
    id: Type.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9._~-]{0,113}$" }),
  },
  "heniochos/erasure-scope@1",
);
/** A dataset or export copy's link to the scope it copied from: re-encrypted under its own scope, so erasing the source fans out through these links (R2 §4.4). */
export const ScopeProvenanceSchema = object(
  { scope: scopeRef(), source: scopeRef(), from: contentDigest(), to: contentDigest() },
  "heniochos/scope-provenance@1",
);
/** `request-manifest@1` (SD-063): a request body's ordered chunks, each in the manifest's scope and epoch. */
export const RequestManifestSchema = object(
  {
    v: Type.Literal("heniochos/request-manifest@1"),
    chunks: Type.Array(object({ digest: contentDigest(), byteLength: safeUInt() }), {
      minItems: 1,
      maxItems: MANIFEST_CHUNK_LIMIT,
    }),
  },
  "heniochos/request-manifest@1",
);
/** One capture-time replacement (SD-064): the rule and pattern that matched, and where the replacement sits in the stored bytes. Never the original. */
export const LossEntrySchema = object(
  {
    rule: Type.String({
      pattern: "^heniochos/[a-z0-9-]+(?:/[a-z0-9-]+)*@[1-9][0-9]*$",
      maxLength: 128,
    }),
    pattern: Type.String({ pattern: "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$", maxLength: 64 }),
    at: safeUInt(),
    length: safeUInt(),
  },
  "heniochos/loss-entry@1",
);

export const contentSources = {
  ContentClass: ContentClassSchema,
  StructuralRef: StructuralRefSchema,
  ArtifactRef: ArtifactRefSchema,
  ErasureScope: ErasureScopeSchema,
  ScopeProvenance: ScopeProvenanceSchema,
  RequestManifest: RequestManifestSchema,
  LossEntry: LossEntrySchema,
} as const;
