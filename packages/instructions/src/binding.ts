/**
 * Version binding during and after a run (K5 §3.3; REQ-KRN-705, -719; ADR-199). A reveal serves only a
 * bound, included, unsuppressed source's recorded bytes, never a disk read. An edited, added or removed
 * file is observed as pending for the next run and changes nothing in this one. A suppression withdraws
 * a source at once. Resume re-folds the run's own records: the stored set, checked against its recorded
 * digest, with its compile-time version bindings, and every suppression. It takes no file port and no
 * channel resolver, so nothing is re-read or re-resolved.
 */
import { createHash } from "node:crypto";
import {
  type CallOptions,
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type Refusal,
  type Result,
  type RunRef,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import type {
  InstructionChangeObservedBody,
  InstructionDiscoveredBody,
  InstructionSet,
  InstructionSuppressedBody,
} from "@heniochos/contracts/harness";
import type { EventDraft, LedgerReader } from "@heniochos/contracts/run";
import { C0_CAPS, PENDING_NOTICE, wrapInstruction } from "./budget.js";
import {
  type BoundInstructions,
  type BoundRoot,
  type BoundSource,
  type ContentPort,
  inventory,
  sourceId,
  sourcePath,
} from "./compile.js";
import type { InstructionFiles } from "./files.js";
import { draft, refuse } from "./kinds.js";

const enc = new TextEncoder();
const dec = new TextDecoder();
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const find = (bound: BoundInstructions, id: string) =>
  bound.sources.find((s) => s.entry.item.id === id);

/** The bound bytes of source `id`, wrapped with its source and trust, and the `instruction.revealed` draft naming the plan that bound them. */
export async function revealInstruction(
  bound: BoundInstructions,
  id: string,
  plan: Digest,
  content: ContentPort,
  options: CallOptions = {},
): Promise<Result<{ readonly text: string; readonly drafts: readonly EventDraft[] }, Refusal>> {
  const s = find(bound, id);
  if (!s || s.entry.item.truncation.state !== "none" || bound.suppressed.has(id)) {
    return err(
      refuse(
        "instruction_not_bound",
        "only a bound, included and unsuppressed source is revealed",
        [id],
      ),
    );
  }
  const read = await content.read(s.entry.item.content, options);
  if (read.state !== "ok") {
    return err(
      refuse("required_instruction_unavailable", "a bound source's recorded bytes cannot be read", [
        id,
      ]),
    );
  }
  const { item, origin, integrity } = s.entry;
  return ok({
    text: wrapInstruction(id, origin, integrity, dec.decode(read.bytes)),
    drafts: [
      draft("instruction.revealed", {
        plan,
        set: bound.digest,
        id: item.id,
        version: item.version.digest,
        content: item.content,
      }),
    ],
  });
}

/**
 * Re-inventories the bound roots and records each changed, added or removed `AGENTS.md` as pending
 * for the next run, with the change notice. `bound` is unchanged: the run keeps the version it bound.
 */
export async function observeChanges(
  bound: BoundInstructions,
  deps: { readonly files: InstructionFiles; readonly content: ContentPort },
  options: CallOptions = {},
): Promise<Result<{ readonly notice?: string; readonly drafts: readonly EventDraft[] }, Refusal>> {
  if (!deps?.files || !deps.content) {
    return err(refuse("seam_missing", "observing changes needs the file and content ports"));
  }
  const changes: InstructionChangeObservedBody[] = [];
  const seen = new Set<BoundSource>();
  for (const root of bound.roots) {
    const found = await inventory(deps.files, { ...root, required: true }, options);
    if (!found.ok) {
      return found;
    }
    for (const f of found.value) {
      const s = bound.sources.find(
        (x) => x.entry.item.root === root.id && x.dir?.join("/") === f.dir.join("/"),
      );
      if (s) {
        seen.add(s);
      }
      if (f.entry.size > C0_CAPS.fileBytes) {
        continue;
      } // an oversized file is never read, and never guidance at C0
      const read = await deps.files.read(root.real, [...f.dir, f.entry.name], f.entry.identity);
      if (!read.ok) {
        return read;
      }
      if (s && sha(read.value) === s.fingerprint) {
        continue;
      }
      const pending = await deps.content.capture(
        { bytes: read.value, mediaType: "text/markdown", class: "content" },
        options,
      );
      if (!pending.ok) {
        return pending;
      }
      const path = s
        ? undefined
        : await deps.content.capture(
            {
              bytes: enc.encode(sourcePath(root.id, [...f.dir, f.entry.name])),
              mediaType: "text/plain",
              class: "content",
            },
            options,
          );
      if (path && !path.ok) {
        return path;
      }
      const id = s ? s.entry.item.id : sourceId(path?.value.ref as ContentRef);
      changes.push({
        set: bound.digest,
        change: s ? "changed" : "added",
        id: id as InstructionChangeObservedBody["id"],
        ...(s ? { bound: s.entry.item.version.digest } : {}),
        pending: pending.value.ref as ContentRef,
      });
    }
  }
  for (const s of bound.sources) {
    if (s.dir !== undefined && !seen.has(s)) {
      changes.push({
        set: bound.digest,
        change: "removed",
        id: s.entry.item.id,
        bound: s.entry.item.version.digest,
      });
    }
  }
  return ok({
    ...(changes.length ? { notice: PENDING_NOTICE } : {}),
    drafts: changes.map((c) => draft("instruction.change_observed", c)),
  });
}

/** Withdraws source `id` at once: the next selection and reveal skip it, and a required one refuses the action it governs. */
export function suppressInstruction(
  bound: BoundInstructions,
  id: string,
  reason: InstructionSuppressedBody["reason"],
): Result<{ readonly bound: BoundInstructions; readonly drafts: readonly EventDraft[] }, Refusal> {
  const s = find(bound, id);
  if (!s) {
    return err(refuse("instruction_not_bound", "only a bound source is suppressed", [id]));
  }
  const body: InstructionSuppressedBody = {
    set: bound.digest,
    id: s.entry.item.id,
    version: s.entry.item.version.digest,
    reason,
    required: s.entry.item.required,
  };
  return ok({
    bound: { ...bound, suppressed: new Set([...bound.suppressed, id]) },
    drafts: [draft("instruction.suppressed", body)],
  });
}

/** The run's instruction records, folded in seq order: the bound set, its suppressions and its pending changes. */
export interface InstructionFold {
  readonly discovered?: InstructionDiscoveredBody;
  readonly suppressed: ReadonlySet<string>;
  readonly pending: readonly InstructionChangeObservedBody[];
}
export function foldInstructions(events: Iterable<EventEnvelope>): InstructionFold {
  let discovered: InstructionDiscoveredBody | undefined;
  const suppressed = new Set<string>();
  const pending: InstructionChangeObservedBody[] = [];
  for (const e of events) {
    if (e.kind === "instruction.discovered") {
      discovered = e.payload as InstructionDiscoveredBody;
    } else if (e.kind === "instruction.suppressed") {
      suppressed.add((e.payload as InstructionSuppressedBody).id);
    } else if (e.kind === "instruction.change_observed") {
      pending.push(e.payload as InstructionChangeObservedBody);
    }
  }
  return { ...(discovered ? { discovered } : {}), suppressed, pending };
}

/**
 * Rebuilds the bound set of `run` from its ledger and content alone: the stored set must match the
 * recorded digest, so the compile-time versions are those of the run. `roots` is the adopter's explicit
 * workspace binding, for later selection.
 */
export async function resumeInstructions(
  reader: LedgerReader,
  run: RunRef,
  deps: { readonly content: ContentPort; readonly roots: readonly BoundRoot[] },
  options: CallOptions = {},
): Promise<Result<{ readonly bound: BoundInstructions; readonly fold: InstructionFold }, Refusal>> {
  const events: EventEnvelope[] = [];
  for await (const e of reader.events(run, {
    ...(options.signal ? { signal: options.signal } : {}),
    kinds: ["instruction.discovered", "instruction.suppressed", "instruction.change_observed"],
  })) {
    events.push(e);
  }
  const fold = foldInstructions(events);
  if (!fold.discovered) {
    return err(refuse("instruction_not_bound", "the run bound no instruction set"));
  }
  const stored = await deps.content.read(fold.discovered.stored, options);
  if (stored.state !== "ok") {
    return err(refuse("required_instruction_unavailable", "the run's stored set cannot be read"));
  }
  const set = JSON.parse(dec.decode(stored.bytes)) as InstructionSet;
  const d = digest(set);
  if (!d.ok || d.value !== fold.discovered.set) {
    return err(
      refuse("digest_mismatch", "the stored set does not match the digest the run recorded"),
    );
  }
  const sources: BoundSource[] = [];
  const suppressed = new Set(fold.suppressed);
  for (const entry of set.items) {
    const [base, bytes] = [
      await deps.content.read(entry.item.scope.base, options),
      await deps.content.read(entry.item.content, options),
    ];
    if (base.state !== "ok" || bytes.state !== "ok") {
      if (entry.item.required && entry.item.truncation.state === "none") {
        return err(
          refuse(
            "required_instruction_unavailable",
            "a required source's recorded bytes cannot be read",
            [entry.item.id],
          ),
        );
      }
      suppressed.add(entry.item.id); // an optional source whose bytes are gone is no longer eligible
      continue;
    }
    const dir = entry.origin === "principal" ? undefined : dec.decode(base.bytes);
    sources.push({
      entry,
      ...(dir === undefined ? {} : { dir: dir === "" ? [] : dir.split("/") }),
      fingerprint: sha(bytes.bytes),
    });
  }
  return ok({ bound: { set, digest: d.value, sources, roots: deps.roots, suppressed }, fold });
}
