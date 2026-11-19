/**
 * Scope selection for one concrete action (K5 §3.2; REQ-KRN-702, -703, REQ-SCOPE-206; ADR-199). An
 * action names its explicit root and every target before use: a rename both endpoints, a multi-file
 * action each file, an execute its cwd and declared targets. Each target resolves through the file
 * port, segment by segment, and a case alias, a link or an unselected root is refused, never claimed
 * covered. The sources that apply are ordered by precedence, lowest first: root ancestors before
 * descendants, so a nearer `AGENTS.md` overrides a farther one, and explicit principal guidance last,
 * overriding both. Precedence orders guidance only; it confers no authority.
 */
import { type CallOptions, type Refusal, type Result, err, ok } from "@heniochos/contracts";
import { type FlowIntegrity, joinIntegrity } from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import { C0_CAPS } from "./budget.js";
import type { BoundInstructions, BoundRoot, BoundSource } from "./compile.js";
import { type InstructionFiles, foldName, segments } from "./files.js";
import { draft, refuse } from "./kinds.js";

export interface Target {
  readonly root: string;
  readonly path: string;
}
export type InstructionAction =
  | { readonly kind: "read" | "write" | "delete"; readonly targets: readonly Target[] }
  | { readonly kind: "rename"; readonly from: Target; readonly to: Target }
  | {
      readonly kind: "execute";
      readonly cwd: Target;
      readonly targets: readonly Target[];
      readonly opaque?: boolean;
      readonly bound?: Target;
    };
/** One applicable source: its rank in precedence order (higher overrides lower) and the targets, by index, it governs. */
export interface Applicable {
  readonly source: BoundSource;
  readonly rank: number;
  readonly covers: readonly number[];
}

/** A target's root and segments, refusing an alias, a link or a file used as a directory on the way. */
async function resolve(
  files: InstructionFiles,
  roots: readonly BoundRoot[],
  t: Target,
  options: CallOptions,
): Promise<Result<{ readonly root: string; readonly segs: readonly string[] }, Refusal>> {
  const root = roots.find((r) => r.id === t.root);
  if (!root) {
    return err(refuse("root_ambiguous", "a target names no selected root"));
  }
  const segs = segments(t.path);
  if (!segs.ok) {
    return segs;
  }
  for (const [i, name] of segs.value.entries()) {
    options.signal?.throwIfAborted();
    const listed = await files.list(root.real, segs.value.slice(0, i));
    if (!listed.ok) {
      return listed;
    }
    const alike = (listed.value ?? []).filter((e) => foldName(e.name) === foldName(name));
    if (alike.length > 1 || (alike[0] && alike[0].name !== name)) {
      return err(
        refuse(
          "path_ambiguous",
          "a target segment matches an entry only by case or normalization",
          [t.root],
        ),
      );
    }
    const e = alike[0];
    if (!e) {
      break;
    } // a new name: the rest of the path does not exist yet
    if (e.kind === "link") {
      return err(
        e.inside
          ? refuse("path_ambiguous", "a target passes through a link inside its root", [t.root])
          : refuse("path_escape", "a target passes through a link out of its root", [t.root]),
      );
    }
    if (e.kind !== "directory" && i < segs.value.length - 1) {
      return err(refuse("path_ambiguous", "a target passes through a file", [t.root]));
    }
  }
  return ok({ root: root.id, segs: segs.value });
}
const prefixOf = (a: readonly string[], b: readonly string[]) =>
  a.length <= b.length && a.every((s, i) => s === b[i]);

/**
 * The sources that apply to `action`, in precedence order, with the joined integrity of their guidance
 * and the `instruction.selected` receipt. A suppressed required source that applies refuses the action.
 */
export async function forAction(
  bound: BoundInstructions,
  action: InstructionAction,
  files: InstructionFiles,
  options: CallOptions = {},
): Promise<
  Result<
    {
      readonly ordered: readonly Applicable[];
      readonly integrity: FlowIntegrity | undefined;
      readonly drafts: readonly EventDraft[];
    },
    Refusal
  >
> {
  if (!files) {
    return err(refuse("seam_missing", "scope selection reads targets through the file port"));
  }
  if (action.kind === "execute" && action.opaque && !action.bound) {
    return err(
      refuse(
        "instruction_scope_unknown",
        "an opaque operation with no bounded scope cannot claim complete rule coverage",
      ),
    );
  }
  // Each target with the directory whose rules govern it: a file's parent, an execute's cwd, an opaque bound and everything below it.
  const declared: { readonly t: Target; readonly dir: boolean; readonly below?: boolean }[] =
    action.kind === "rename"
      ? [
          { t: action.from, dir: false },
          { t: action.to, dir: false },
        ]
      : action.kind === "execute"
        ? [
            { t: action.cwd, dir: true },
            ...action.targets.map((t) => ({ t, dir: false })),
            ...(action.bound ? [{ t: action.bound, dir: true, below: true }] : []),
          ]
        : action.targets.map((t) => ({ t, dir: false }));
  if (declared.length === 0) {
    return err(refuse("instruction_scope_unknown", "an action declares its targets before use"));
  }
  if (declared.length > C0_CAPS.targets) {
    return err(refuse("bounds_exceeded", "more targets than the C0 cap"));
  }
  const covers = new Map<BoundSource, number[]>();
  for (const [i, d] of declared.entries()) {
    const r = await resolve(files, bound.roots, d.t, options);
    if (!r.ok) {
      return r;
    }
    const dir = d.dir ? r.value.segs : r.value.segs.slice(0, -1);
    for (const s of bound.sources) {
      const applies =
        s.dir === undefined ||
        (s.entry.item.root === r.value.root &&
          (prefixOf(s.dir, dir) || (d.below === true && prefixOf(dir, s.dir))));
      if (!applies || s.entry.item.truncation.state !== "none") {
        continue;
      }
      if (bound.suppressed.has(s.entry.item.id)) {
        if (s.entry.item.required) {
          return err(
            refuse(
              "required_instruction_unavailable",
              "a required source that applies was suppressed",
              [s.entry.item.id],
            ),
          );
        }
        continue;
      }
      covers.set(s, [...(covers.get(s) ?? []), i]);
    }
  }
  const p = (s: BoundSource) => s.entry.item.precedence;
  const sorted = [...covers.keys()].sort(
    (a, b) =>
      p(a).sourceRank - p(b).sourceRank || p(a).depth - p(b).depth || p(a).ordinal - p(b).ordinal,
  );
  const ordered = sorted.map((source, rank) => ({
    source,
    rank,
    covers: covers.get(source) ?? [],
  }));
  const integrity = ordered
    .map((a) => a.source.entry.integrity)
    .reduce<FlowIntegrity | undefined>(
      (x, y) => (x === undefined ? y : joinIntegrity(x, y)),
      undefined,
    );
  const selected = draft("instruction.selected", {
    set: bound.digest,
    action: action.kind,
    targets: declared.length,
    selected: ordered.map((a) => ({
      id: a.source.entry.item.id,
      version: a.source.entry.item.version.digest,
      rank: a.rank,
      covers: a.covers,
    })),
  });
  return ok({ ordered, integrity, drafts: [selected] });
}
