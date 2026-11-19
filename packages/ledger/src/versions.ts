/**
 * Versions on load (REQ-RUN-104, REQ-POS-606; R2 §3.8; ADR-106). Every event carries its kind's
 * schema version (its schema id's major) and every run records the spec version it was created under
 * on `ledger.run.created`. A reader decodes every version the kind registers, permanently, and hands
 * back the stored event itself: nothing is migrated in place. A newer version than the reader knows
 * is a typed refusal, never a guess. Every other persisted schema loads only through an explicit
 * accept-list; a resumable state blob loads only as a projection that names the ledger head it was
 * folded from, so the ledger stays the system of record.
 */
import {
  type EventEnvelope,
  type Refusal,
  type Result,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import { schemaVersion } from "./append.js";
import type { KindRegistry, LoadedKind } from "./registry.js";

/** The ledger spec versions this reader decodes. */
export const SPEC_VERSIONS: readonly string[] = ["heniochos/ledger@1"];
const SPEC = /^heniochos\/ledger@([1-9][0-9]*)$/u;
const PERSISTED =
  /^(heniochos\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*)*)@(0|[1-9][0-9]*)$/u;
const DIGEST = /^sha256:[0-9a-f]{64}$/u;

/** A decoded event: the stored envelope itself (never copied or rewritten), the version it was written at and its kind. */
export interface DecodedEvent {
  readonly envelope: EventEnvelope;
  readonly version: number;
  readonly kind: LoadedKind;
}

/** Decodes a stored event: any version its kind registers; a newer one, an unknown kind or a newer spec version is refused. */
export function decodeEvent(
  envelope: EventEnvelope,
  registry: KindRegistry,
): Result<DecodedEvent, Refusal> {
  const admitted = registry.admit(envelope.kind);
  if (!admitted.ok) {
    return err(
      refusal("kind_undecodable", `the reader does not load this kind (${admitted.error.code})`, [
        "kind",
      ]),
    );
  }
  const kind = admitted.value;
  const version = schemaVersion(envelope.schema?.id);
  if (version === null) {
    return err(
      refusal("version_missing", "a stored event names its schema version", ["schema", "id"]),
    );
  }
  if (version > Math.max(...kind.versions)) {
    return err(
      refusal("version_newer", "the event is newer than this reader; upgrade the reader", [
        "schema",
        "id",
      ]),
    );
  }
  if (!kind.versions.includes(version)) {
    return err(
      refusal("version_unsupported", "the kind registers no such version", ["schema", "id"]),
    );
  }
  if (envelope.kind === "ledger.run.created") {
    const spec = (envelope.payload as { readonly specVersion?: unknown } | null)?.specVersion;
    const m = typeof spec === "string" ? SPEC.exec(spec) : null;
    if (!m) {
      return err(
        refusal("spec_version_missing", "a run records the spec version it was created under", [
          "payload",
          "specVersion",
        ]),
      );
    }
    if (!SPEC_VERSIONS.includes(spec as string)) {
      const newest = Math.max(...SPEC_VERSIONS.map((s) => Number(SPEC.exec(s)?.[1] ?? 0)));
      return err(
        refusal(
          Number(m[1]) > newest ? "spec_version_newer" : "spec_version_unsupported",
          "the run was created under a spec version this reader does not decode",
          ["payload", "specVersion"],
        ),
      );
    }
  }
  return ok({ envelope, version, kind });
}

/**
 * Admits a persisted schema id at load only from `accept` (REQ-POS-606): one with no version, or
 * outside the list, is refused, and a newer major of an accepted name says so.
 */
export function admitPersisted(
  id: unknown,
  accept: readonly string[],
): Result<{ readonly name: string; readonly version: number }, Refusal> {
  const m = typeof id === "string" ? PERSISTED.exec(id) : null;
  if (!m) {
    return err(
      refusal(
        "version_missing",
        "a persisted schema names its version as heniochos/<name>@<major>",
        ["schema"],
      ),
    );
  }
  const [name, version] = [m[1] as string, Number(m[2])];
  if (accept.includes(id as string)) {
    return ok({ name, version });
  }
  const known = accept
    .map((a) => PERSISTED.exec(a))
    .filter((a): a is RegExpExecArray => a?.[1] === name)
    .map((a) => Number(a[2]));
  if (known.length && version > Math.max(...known)) {
    return err(
      refusal("version_newer", "the schema is newer than this reader accepts", ["schema"]),
    );
  }
  return err(refusal("not_accepted", "the schema is not on the reader's accept-list", ["schema"]));
}

/** A resumable state blob: an accept-listed schema and the ledger head it projects. */
export interface StateBlob {
  readonly schema: string;
  readonly projects: { readonly run: string; readonly seq: number; readonly hash: string };
}

/** Admits a resumable state blob only as a projection of the ledger: accept-listed, and naming the committed head it was folded from. */
export function admitStateBlob(
  blob: unknown,
  accept: readonly string[],
): Result<StateBlob, Refusal> {
  const b = blob as Partial<StateBlob> | null;
  const schema = admitPersisted(b?.schema, accept);
  if (!schema.ok) {
    return schema;
  }
  const p = b?.projects;
  if (
    typeof p !== "object" ||
    p === null ||
    typeof p.run !== "string" ||
    !Number.isSafeInteger(p.seq) ||
    p.seq < 1 ||
    typeof p.hash !== "string" ||
    !DIGEST.test(p.hash)
  ) {
    return err(
      refusal(
        "state_not_a_projection",
        "a resumable state blob names the ledger head it projects; it is never the system of record",
        ["projects"],
      ),
    );
  }
  return ok(blob as StateBlob);
}
