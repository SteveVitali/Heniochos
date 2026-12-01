/**
 * `createKernelFromAssembly` (SD-145; REQ-DX-146; U1 §5.4; K7 §3.3, AC-A5): the kernel built from the
 * one `Assembly` type in `contracts`, over T12's `PlanBinding`. The kernel reads only the slots it owns:
 * the control strategy, the three decisions and the outcome observers. Every other slot owner's runtime
 * object comes from that part's own pure binder and reaches the kernel injected, so the kernel imports
 * none of them. The binder does no I/O: it reads its slots once and returns `createKernel` over them.
 * - An assembly of another plan is refused `digest_mismatch`; a missing strategy filler is refused
 *   `seam_missing`, as `createKernel` refuses a missing strategy. An unfilled decision keeps the
 *   kernel's default, and the observers are called in plan order.
 * - For the completion gate's composition (D-T87a-6, D-T89-5): `completion` is passed through;
 *   `producers` join `KERNEL_PRODUCERS` on the run's header; and `opened` is handed the run's writer once
 *   the header commits, so the validator's records append through it, never through the part sink, which
 *   waits on the completion section.
 */
import { type ProducerRef, RefusedError, refusal } from "@heniochos/contracts";
import { type Assembly, SLOT_KEYS, type SlotKey } from "@heniochos/contracts/compose";
import type { ControlStrategy } from "@heniochos/contracts/harness";
import type { PlanBinding, RunWriter } from "@heniochos/contracts/run";
import { type Kernel, type KernelDefinition, type KernelDeps, createKernel } from "./kernel.js";
import type { HostSeams } from "./seams.js";

/** What `createKernelFromAssembly` takes beside the binding and the assembly: the kernel's deps, less what the kernel's own slots fill. */
export interface AssemblyDeps extends Omit<KernelDeps, "strategy" | "seams"> {
  /** The definition members no slot carries: the strategy binding (checked against the strategy slot's filler), the execution envelope, the model, the output cap and the closure. */
  readonly definition: Omit<KernelDefinition, "plan">;
  /** Producers the composition's runs carry beyond `KERNEL_PRODUCERS` on the header, such as `{ part: "effects" }` for the validator's effect records (D-T87a-6). */
  readonly producers?: readonly ProducerRef[];
  /** Handed each run's writer once its header group commits: the composition's effect gate and the validator append through it, never through the part sink (D-T87a-6). */
  readonly opened?: (writer: RunWriter) => void;
}

const PART = "kernel";
const same = (a: ProducerRef, b: ProducerRef) => a.part === b.part && a.instance === b.instance;

/**
 * The producers a run's header carries (T94f; ADR-307, the typed seam ADR-301 decision 4 called for):
 * `producers` in their order, each composed instance producer of a part ahead of that part's part-only
 * entry, so the ledger attributes the part's kinds to the instance (REQ-RUN-216), then every other
 * `extra` producer in its order. The binder orders each header by it, and a composition's resume orders
 * its takeover's producers by it, since a resume never calls `createRun`.
 */
export function headerProducers(
  producers: readonly ProducerRef[],
  extra: readonly ProducerRef[],
): ProducerRef[] {
  const named = (q: ProducerRef) =>
    q.instance === undefined
      ? extra.filter((p) => p.part === q.part && p.instance !== undefined)
      : [];
  const ahead = producers.flatMap((q) => [...named(q), q]);
  return [...ahead, ...extra.filter((p) => !ahead.some((q) => same(p, q)))];
}

/** The run's ledger with the composition's producers on each header and its writer handed over; the ledger itself when neither is given. */
function ledgerOf(deps: AssemblyDeps): KernelDeps["ledger"] {
  const { ledger, opened } = deps;
  const extra = deps.producers ?? [];
  if (extra.length === 0 && opened === undefined) {
    return ledger;
  }
  return {
    reader: ledger.reader,
    describe: () => ledger.describe(),
    async createRun(header, producers, evidence, content) {
      // A composed instance's producer precedes the kernel's part-only producer of its part (ADR-301).
      const result = await ledger.createRun(
        header,
        headerProducers(producers, extra),
        evidence,
        content,
      );
      if (result.ok) {
        try {
          opened?.(result.value);
        } catch {
          // The hook's own fault; the committed header stands and the run goes on.
        }
      }
      return result;
    },
  };
}

/** The kernel over `binding` and `assembly`'s kernel slots (REQ-DX-146), with every other part's object in `deps`. */
export function createKernelFromAssembly(
  binding: PlanBinding,
  assembly: Assembly,
  deps: AssemblyDeps,
): Kernel {
  if (assembly.planDigest !== binding.planDigest) {
    throw new RefusedError(
      PART,
      refusal("digest_mismatch", "the assembly is the bound plan's", ["assembly", "planDigest"]),
    );
  }
  const one = <C>(key: SlotKey) => assembly.slot<C>(key) as C | undefined;
  const prepareRequest = one<HostSeams["prepareRequest"]>(SLOT_KEYS.prepareRequest);
  const finishTurn = one<HostSeams["finishTurn"]>(SLOT_KEYS.finishTurn);
  const decideRetry = one<HostSeams["decideRetry"]>(SLOT_KEYS.retry);
  const observers = assembly.slot<HostSeams["afterOutcome"]>(
    SLOT_KEYS.observeOutcome,
  ) as readonly HostSeams["afterOutcome"][];
  const seams: Partial<HostSeams> = {
    ...(prepareRequest ? { prepareRequest } : {}),
    ...(finishTurn ? { finishTurn } : {}),
    ...(decideRetry ? { decideRetry } : {}),
    ...(observers.length > 0
      ? {
          async afterOutcome(outcome) {
            for (const observe of observers) {
              await observe(outcome);
            }
          },
        }
      : {}),
  };
  const { definition, producers: _producers, opened: _opened, ...rest } = deps;
  return createKernel(
    { ...definition, plan: binding },
    {
      ...rest,
      ledger: ledgerOf(deps),
      strategy: one<ControlStrategy<unknown>>(
        SLOT_KEYS.controlStrategy,
      ) as ControlStrategy<unknown>,
      seams,
    },
  );
}
