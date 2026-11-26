/**
 * The unadmitted-server default and the admitted mapping (REQ-KRN-440, REQ-POS-311; SD-142; ADR-270;
 * K3 §7.7; spec §8.3 Tiers as amended, A-13). A server is admitted only when T80's `AdmissionReader`
 * returns an `admitted` record for its executable's digest and the configured mapping document's
 * digest is that record's `mcp` member. Then a listed tool takes K3's admitted reading of the
 * annotations the mapping admitted for it, and only while the server still lists exactly those. Every
 * other tool gets the fixed defaults: `irreversible`, exclusive on its server, `untrusted` output and
 * an unadmitted `mcp.call` on itself, whatever its annotations say. Annotations never reach a decision.
 */
import { type CallOptions, type Digest, digest } from "@heniochos/contracts";
import type { AdmissionReader } from "@heniochos/contracts/authority";
import type { McpMapping } from "@heniochos/tools";

/** The MCP tool annotations K3 §7.7 reads. */
export interface McpToolHints {
  readonly readOnlyHint?: boolean;
  readonly idempotentHint?: boolean;
  readonly destructiveHint?: boolean;
  readonly openWorldHint?: boolean;
}
const HINTS = ["readOnlyHint", "idempotentHint", "destructiveHint", "openWorldHint"] as const;
/**
 * The mapping document a principal admits a server's tools under, checked by digest against the
 * admission's `mcp` member (ADR-264: the mapping enters the record as a digest over its surface).
 */
export interface McpAdmissionMapping {
  readonly server: string;
  readonly tools: readonly { readonly name: string; readonly annotations: McpToolHints }[];
}
/** A server's admission: its id and its checked mapping. */
export interface McpAdmitted {
  readonly admission: string;
  readonly mapping: McpAdmissionMapping;
}

/** A mapping document's digest: what the admission record's `mcp` member must equal (sha256 over its JCS bytes). */
export function mappingDigest(mapping: McpAdmissionMapping): Digest | undefined {
  const d = digest(mapping as never);
  return d.ok ? d.value : undefined;
}

/** K3 §7.7's admitted row: read-only → `observe` and shared; else idempotent → `idempotent` (natural); else `irreversible`. */
export function admittedReading(h: McpToolHints): McpMapping {
  if (h.readOnlyHint === true) {
    return { class: "observe", concurrency: "shared" };
  }
  // `destructiveHint: false` alone does not lower the class: additive is not reversible.
  return {
    class: h.idempotentHint === true ? "idempotent" : "irreversible",
    concurrency: "exclusive",
  };
}

/** The four hints of a listed tool's `annotations`, as booleans only; anything else is absent. */
export function hintsOf(annotations: unknown): McpToolHints {
  const a = (typeof annotations === "object" && annotations !== null ? annotations : {}) as Record<
    string,
    unknown
  >;
  return Object.fromEntries(HINTS.filter((k) => typeof a[k] === "boolean").map((k) => [k, a[k]]));
}
const same = (a: McpToolHints, b: McpToolHints): boolean => HINTS.every((k) => a[k] === b[k]);

/**
 * The server's admission, or `undefined` for an unadmitted server: no reader, no executable digest,
 * no `admitted` record, no `mcp` member, or a mapping whose digest is not the record's.
 */
export async function readAdmission(
  server: string,
  binaryDigest: string | undefined,
  mapping: McpAdmissionMapping | undefined,
  reader: AdmissionReader | undefined,
  options?: CallOptions,
): Promise<McpAdmitted | undefined> {
  if (!reader || !binaryDigest || mapping?.server !== server) {
    return undefined;
  }
  const record = await reader.current(binaryDigest as Digest, options);
  const d = mappingDigest(mapping);
  if (
    record?.state !== "admitted" ||
    record.mcp === undefined ||
    d === undefined ||
    d !== record.mcp
  ) {
    return undefined;
  }
  return { admission: record.admission, mapping };
}

/** The admitted reading of one listed tool, or `undefined` when the mapping does not admit the annotations the server lists now. */
export function toolMapping(
  admitted: McpAdmitted | undefined,
  name: string,
  annotations: unknown,
): { readonly admission: string; readonly mapping: McpMapping } | undefined {
  const entry = admitted?.mapping.tools.find((t) => t.name === name);
  if (!admitted || !entry || !same(hintsOf(entry.annotations), hintsOf(annotations))) {
    return undefined;
  }
  return { admission: admitted.admission, mapping: admittedReading(hintsOf(entry.annotations)) };
}
