/**
 * The composed engine's content release and its export provenance (T94l; ADR-324; D-T79-8's release
 * and export clauses, D-T79-6's credential on the release, D-T70-8's release clause, D-T79-7;
 * REQ-DX-110 as a part). The engine plane builds one release authority per store scope, at the engine
 * role's start:
 * - T70's `createContentRelease` over the engine's guarded identity, so a session its client closed is
 *   refused before anything; `ledger`'s scope journal under producer `authority`, on the host owner's
 *   `content-disclosure` control stream; the generations from the store's system index; the store's
 *   controlled read, after which the scope's port is retired unless a driven run holds it; and each
 *   chunk delivered to the configured destination its recipient id names;
 * - `content/export`'s release is an adapter over it. A plaintext export first takes its one run's slot
 *   in the engine's disclosures, and a held run's is refused (T94n.9; ADR-363). Then it refuses a
 *   selection over the provenance body's 16 source scopes, then reserves the source scopes for the
 *   destination under the call's own credential (REQ-PLAT-528), and only then asks T70's `decide`, so a
 *   refusal records nothing. `open` takes no credential, and none is kept for it. A plaintext export's
 *   `open` reserves its disclosure on the run's account before T70's `open` (`run-disclosure.ts`);
 * - each export is recorded in the provenance index by `ledger`'s `recordContentExport`.
 */
import {
  type CallOptions,
  type Clock,
  type ContentRef,
  type RecordRef,
  type Refusal,
  RefusedError,
  type Result,
  type StoreScope,
  type StreamRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  ErasureScopeRef,
  GenerationTuple,
  PrincipalAuthSession,
} from "@heniochos/contracts/authority";
import {
  type ContentReleaseAuthority,
  type LocalIdentity,
  createContentRelease,
} from "@heniochos/authority";
import type { ExportRecord, ReleasePort } from "@heniochos/kernel";
import {
  type EraseCoordinator,
  type ErasureDestination,
  GOVERNANCE_LIMITS,
  type RunLedger,
  foldSystem,
  recordContentExport,
  scopeJournal,
  scopeKey,
  systemStream,
} from "@heniochos/ledger";
import type { EngineDisclosures } from "./run-disclosure.js";

const PART = "sdk";
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
/** A held run's plaintext export, refused until its own meter binds (T94n.9a; ADR-363 narrowing ADR-324). */
export const PLAINTEXT_UNAVAILABLE = "plaintext_unavailable";

/** One configured export destination (REQ-POS-215): the id a `content/export` names, and its adapters. */
export interface ExportDestination {
  /** The destination's id, which its provenance records (`id("destination")`). */
  readonly id: string;
  /** The bounded handoff of one plaintext chunk to the destination (T70's `deliver`). */
  deliver(chunk: Uint8Array): Promise<void>;
  /** An erasure's propagation to what the destination holds; without it the outcome is `unsupported` (T83). */
  readonly erase?: ErasureDestination["erase"];
}
/** What the engine plane builds the release over. */
export interface ReleaseInputs {
  readonly scope: StoreScope;
  readonly ledger: RunLedger;
  /** The engine's guarded identity: a closed session is refused before the host's identity is asked. */
  readonly identity: Pick<LocalIdentity, "authorize">;
  /** The host's owner principal, whose authority journal the decisions are recorded on. */
  readonly owner: string;
  readonly exports: readonly ExportDestination[];
  /** Retires each scope's content port, but one a driven run holds. */
  retire(scopes: readonly ErasureScopeRef[]): Promise<void>;
  readonly ids: () => string;
  readonly clock?: Clock;
  /** The engine's live disclosures: a plaintext export's slot, gate and end (T94n.9). */
  readonly disclosures: EngineDisclosures;
}
/** The engine's one release authority, its `ReleasePort` adapter and its provenance recorder. */
export interface EngineRelease {
  readonly authority: ContentReleaseAuthority;
  /** `contentMethods`' release, reserving through `reserve` within its `decide`. */
  port(reserve: EraseCoordinator["reserve"]): ReleasePort;
  provenance(record: ExportRecord, options?: CallOptions): Promise<Result<RecordRef, Refusal>>;
}

/** The start-time check: each destination's id is an `id("destination")`, unique, with a delivery adapter. */
export function checkExports(exports: readonly ExportDestination[]): Refusal | null {
  const seen = new Set<string>();
  for (const [n, d] of exports.entries()) {
    if (!ID.test(d?.id ?? "") || seen.has(d.id) || typeof d.deliver !== "function") {
      return refusal(
        "config_invalid",
        "each export destination has a unique destination id and a delivery adapter",
        ["deps", "exports", n],
      );
    }
    seen.add(d.id);
  }
  return null;
}

const scopeOf = (ref: ContentRef) =>
  ({ scope: ref.origin, erasureScope: ref.erasureScope }) as ErasureScopeRef;
/** The distinct erasure scopes of `refs`, in order. */
export const scopesOf = (refs: readonly ContentRef[]): ErasureScopeRef[] =>
  refs
    .map(scopeOf)
    .filter((s, n, all) => all.findIndex((x) => scopeKey(x, 0) === scopeKey(s, 0)) === n);

/** Builds the engine's one release authority over the started store (deliverable 1). */
export function engineRelease(i: ReleaseInputs): EngineRelease {
  const { scope, ledger } = i;
  const byId = new Map(i.exports.map((d) => [d.id, d]));
  // The store's system index, folded again before each decision: erased scopes and freezes.
  let index = foldSystem([]);
  const refresh = async () => {
    const records = [];
    for await (const e of ledger.reader.stream(systemStream(scope))) {
      records.push(e);
    }
    index = foldSystem(records);
  };
  const stream = {
    kind: "control",
    ref: { scope, partition: i.owner, domain: "authority", stream: "content-disclosure" },
  } as StreamRef;
  const authority = createContentRelease({
    identity: i.identity,
    journal: scopeJournal(ledger, {
      producers: [{ part: "authority" }],
      conversation: "content-disclosure",
    }),
    stream,
    // At C0 only the store's freezes move a generation, and only an erasure moves an item's epoch.
    generations: {
      current: () =>
        ({
          storeEpoch: scope.storeEpoch,
          session: 1,
          placement: 1,
          principalPolicy: 1,
          grants: 1,
          writer: 1,
          scopeFreeze: index.frozen.size,
        }) as GenerationTuple,
      epoch: (ref) => (index.erased.has(scopeKey(scopeOf(ref), ref.epoch)) ? "erased" : ref.epoch),
    },
    async decrypt(ref, options) {
      const r = await ledger.reader.content(ref, options);
      await i.retire([scopeOf(ref)]);
      return r.state === "ok"
        ? ok(r.bytes)
        : err(refusal("content_unreadable", `the content is ${r.state}`, ["ref"]));
    },
    async deliver(recipient, chunk) {
      const d = byId.get(recipient.id);
      if (!d) {
        throw new RefusedError(PART, refusal("export_unconfigured", "no such destination"));
      }
      await d.deliver(chunk);
    },
    ...(i.clock ? { clock: i.clock } : {}),
  });
  return {
    authority,
    port: (reserve) => ({
      async decide(credential, request, options) {
        const refs = request.selection.map((x) => x.ref);
        // A plaintext export's one-run bound, its run's slot and the held check come first (T94n.9).
        const taken =
          request.plaintext === true ? await i.disclosures.take(refs, options) : undefined;
        if (taken && !taken.ok) {
          return taken;
        }
        const sources = scopesOf(refs);
        if (sources.length > GOVERNANCE_LIMITS.scopes) {
          return err(
            refusal("bounds_exceeded", "an export's provenance names at most 16 source scopes", [
              "selection",
            ]),
          );
        }
        // The reservation, under the call's own credential, before T70's decision (REQ-PLAT-528).
        const reserved = await reserve(
          {
            reservation: `export-${i.ids()}`,
            class: "export",
            sources,
            destination: { kind: "external", id: request.recipient.id } as Parameters<
              typeof reserve
            >[0]["destination"],
            session: credential as PrincipalAuthSession,
            purpose: request.purpose,
          },
          options,
        );
        if (!reserved.ok) {
          return reserved;
        }
        await refresh();
        const decided = await authority.decide(credential, request, options);
        if (!decided.ok) {
          return decided;
        }
        taken?.value(decided.value.body.decision);
        return ok({ body: decided.value.body, record: decided.value.record });
      },
      open: (decision, use) => i.disclosures.open(decision, use, authority),
    }),
    provenance: (record) => recordContentExport(ledger, record),
  };
}
