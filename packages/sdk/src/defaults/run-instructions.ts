/**
 * The composed run's instruction set (T94k; ADR-319; REQ-DX-110 as a part), assembly code over
 * `instructions`' exports and the run's records:
 * - the set holder, the plan's `instructions` filler: `BoundInstructions`' members over the bound
 *   set, and `current`, the one method the run reads the set through, so compose counts each read;
 * - `compileRunSet`, at a start: `compileInstructions` over the placement's workspace roots through
 *   the host port's reader, its captures through the run's content writer with the stored set's
 *   children, and its `instruction.discovered` appended through the same writer before the kernel's
 *   loop;
 * - `rebindRunSet`, on a resume: `resumeInstructions` over the store's reader, with nothing
 *   compiled or read from the host.
 */
import { type Refusal, type Result, type RunRef, err, ok, refusal } from "@heniochos/contracts";
import type { GenerationTuple } from "@heniochos/contracts/authority";
import {
  type BoundInstructions,
  type CompileDeps,
  type ContentPort,
  type InstructionFiles,
  type InstructionFold,
  type InstructionSelection,
  compileInstructions,
  resumeInstructions,
} from "@heniochos/instructions";
import type { LedgerStreamReader, LedgerWriter } from "@heniochos/ledger";

/** The run's set holder, the plan's `instructions` filler (ADR-296 decision 4; ADR-319). */
export interface InstructionSetHolder extends BoundInstructions {
  /** The run's bound set: the compile's at a start, the rebind's on a resume; else undefined. */
  current(): BoundInstructions | undefined;
  /** The rebind's fold of the run's instruction records, for a resume; none at a start. */
  readonly fold: InstructionFold | undefined;
}
/**
 * The compile site's channel input (ADR-319): the selection's `versions` and the deps' `channels`.
 * It is empty at T94k; T94k.2's skills catalogue joins the compile through it.
 */
export type RunSetChannels = Pick<InstructionSelection, "versions"> & Pick<CompileDeps, "channels">;
export interface RunSetInputs {
  /** The placement's workspace roots, compiled in order under the opaque ids `root-1`, `root-2`. */
  readonly roots: readonly string[];
  readonly files: InstructionFiles;
  readonly reader: Pick<LedgerStreamReader, "content">;
  readonly channels?: RunSetChannels;
}

const rootsOf = (paths: readonly string[]) =>
  paths.map((path, i) => ({ id: `root-${String(i + 1)}`, path }));

/** A set holder, and the binder that gives it the set the compile or the rebind took. */
export function setHolder(): {
  readonly holder: InstructionSetHolder;
  bind(bound: BoundInstructions, fold?: InstructionFold): void;
} {
  let held: { readonly bound: BoundInstructions; readonly fold?: InstructionFold } | undefined;
  const of = <K extends keyof BoundInstructions>(k: K): BoundInstructions[K] => {
    if (!held) {
      throw new RangeError(
        "the run's instruction set binds in its createRun wrap or at its resume",
      );
    }
    return held.bound[k];
  };
  const holder: InstructionSetHolder = {
    get set() {
      return of("set");
    },
    get digest() {
      return of("digest");
    },
    get sources() {
      return of("sources");
    },
    get roots() {
      return of("roots");
    },
    get suppressed() {
      return of("suppressed");
    },
    get fold() {
      return held?.fold;
    },
    current: () => held?.bound,
  };
  return {
    holder,
    bind: (bound, fold) => void (held = { bound, ...(fold ? { fold } : {}) }),
  };
}

/**
 * The run's instruction set at a start (ADR-319): compiled over `inputs.roots` through the host's
 * reader, the workspace decision unseen at C0 and the run's current generations; the stored set
 * names every ref it holds as its children, and its `instruction.discovered` commits through
 * `writer` under the producer the header names for the `instructions` instance. A refusal leaves
 * nothing appended.
 */
export async function compileRunSet(
  inputs: RunSetInputs,
  writer: LedgerWriter,
  generation: GenerationTuple,
): Promise<Result<BoundInstructions, Refusal>> {
  const content: ContentPort = {
    capture: (input, options) => writer.content.capture(input, options),
    read: (ref, options) => inputs.reader.content(ref, options),
  };
  const { versions, channels } = inputs.channels ?? {};
  const compiled = await compileInstructions(
    { roots: rootsOf(inputs.roots), generation, ...(versions ? { versions } : {}) },
    { files: inputs.files, content, ...(channels ? { channels } : {}) },
  );
  if (!compiled.ok) {
    return compiled;
  }
  const appended = await writer.tryAppend(compiled.value.drafts);
  if (!appended.ok) {
    const e = appended.error;
    return err(
      e.code === "refused"
        ? e.detail
        : refusal(e.code, "the run's instruction set was not recorded", ["instructions"]),
    );
  }
  return ok(compiled.value.bound);
}

/**
 * The run's instruction set on a resume (ADR-319): `resumeInstructions` over the store's reader
 * alone, its roots the placement's under the start's ids, as given. A run whose lineage has no
 * `instruction.discovered` is refused `instruction_not_bound`.
 */
export async function rebindRunSet(
  reader: LedgerStreamReader,
  run: RunRef,
  roots: readonly string[],
): Promise<Result<{ readonly bound: BoundInstructions; readonly fold: InstructionFold }, Refusal>> {
  return resumeInstructions(reader, run, {
    content: {
      capture: async () =>
        err(refusal("feature_unavailable", "a resume captures no instruction content")),
      read: (ref, options) => reader.content(ref, options),
    },
    roots: rootsOf(roots).map(({ id, path }) => ({ id, real: path })),
  });
}
