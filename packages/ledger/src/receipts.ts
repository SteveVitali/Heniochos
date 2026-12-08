/**
 * The engine's receipt journal over the scope's ledger (T94n.7; ADR-357, amending ADR-312 for
 * `runs/start`; D-T77-4; REQ-DX-204, REQ-POS-306). A `runs/start` receipt's durable record is its run's
 * own header: `ledger.run.created` at revision 2 names the submission's operation and request
 * commitment, so `load` rebuilds the receipt in the kernel's form and a retry after a restart is
 * answered from the store. The journal appends nothing. A header it cannot own gives no receipt and no
 * error: the store checks no payload, and the kernel rebuilds its index once, where a throw would fail
 * every later call. Every other method's receipt is held in memory for the journal's life (ADR-312
 * decision 1; REC.2).
 */
import {
  type EventEnvelope,
  RefusedError,
  type RunRef,
  type SchemaRef,
  type StoreScope,
  type StreamRef,
  canonicalize,
  digest,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import { ENGINE_METHODS, ENGINE_PROTOCOL, type ReceiptJournal } from "@heniochos/contracts/engine";
import type { OperationReceipt, RunCreatedBodyV2 } from "@heniochos/contracts/run";
import {
  CREATED,
  HEADER_KINDS,
  PLAN_BOUND,
  REFUSED,
  RUN_CREATED_REVISION,
  STARTED,
  isSubmission,
} from "./header.js";
import type { LedgerStreamReader } from "./ledger.js";

const PART = "ledger";
const START = "runs/start";
/** The header group's ends (R2 §3.5): the run's start, or its refusal in the header. */
const ENDS: ReadonlySet<string> = new Set([STARTED, REFUSED]);
const same = (a: unknown, b: unknown) => {
  const x = canonicalize(a);
  const y = canonicalize(b);
  return x.ok && y.ok && x.value === y.value;
};
const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

interface Owned {
  readonly at: string;
  readonly run: string;
  readonly receipt: OperationReceipt;
}

/**
 * The scope's receipt journal (`contracts/engine`'s `ReceiptJournal`) over its ledger reader: `load`
 * rebuilds each `runs/start` receipt a revision-2 header records, in the order of the header's `at`,
 * then run id; `record` accepts a `runs/start` receipt only when its run's header is one `load` would
 * rebuild it from, and otherwise throws, so the engine answers `outcome-unknown`.
 */
export function createReceiptJournal(
  reader: Pick<LedgerStreamReader, "streams" | "stream">,
  scope: StoreScope,
): ReceiptJournal {
  // The method's schema reference as the kernel derives it: its params schema, round-tripped through JSON.
  const params = (ENGINE_METHODS.find((m) => m.name === START) as { params: unknown }).params;
  const schema: SchemaRef = {
    id: ENGINE_PROTOCOL,
    digest: unwrap(digest(JSON.parse(JSON.stringify(params))), PART),
  };
  const held: OperationReceipt[] = [];

  /** The `runs/start` receipt a run's header group records, or none for a header the journal cannot own. */
  function owned(header: readonly EventEnvelope[]): Owned | undefined {
    const [created] = header;
    const body = created?.payload as Partial<RunCreatedBodyV2> | null | undefined;
    if (
      created?.kind !== CREATED ||
      created.schema?.id !== RUN_CREATED_REVISION.id ||
      typeof body !== "object" ||
      body === null ||
      body.parent !== undefined ||
      body.forkOf !== undefined ||
      body.continues !== undefined ||
      !isSubmission(body.submission, scope) ||
      body.submission.operation.principal !== body.principal
    ) {
      return undefined;
    }
    const end = header.find((e) => ENDS.has(e.kind));
    const plan = header.find((e) => e.kind === PLAN_BOUND)?.payload as
      { readonly binding?: { readonly definitionDigest?: unknown } } | null | undefined;
    const definition = plan?.binding?.definitionDigest;
    if (!end || typeof definition !== "string") {
      return undefined;
    }
    const run = end.stream.ref as RunRef;
    const { operation, request } = body.submission;
    return {
      at: created.at,
      run: run.run,
      receipt: {
        operation,
        binding: { method: START, schema, target: end.stream, requestDigest: request },
        accepted: { stream: end.stream, seq: end.seq, hash: end.hash },
        targets: [],
        result: { run, header: { run, seq: end.seq }, definition },
        replayed: false,
      } as unknown as OperationReceipt,
    };
  }
  /** The receipt a run stream's header group records, the group read up to its end. */
  async function ownedBy(stream: StreamRef): Promise<Owned | undefined> {
    if (stream?.kind !== "run") {
      return undefined;
    }
    // A header group holds at most one record of each header kind, its end included.
    const header: EventEnvelope[] = [];
    for await (const e of reader.stream(stream, { until: HEADER_KINDS.length })) {
      header.push(e);
      if (ENDS.has(e.kind)) {
        break;
      }
    }
    return owned(header);
  }

  return {
    async load() {
      const found: Owned[] = [];
      for (const stream of await reader.streams()) {
        const own = await ownedBy(stream);
        if (own) {
          found.push(own);
        }
      }
      found.sort((a, b) => order(a.at, b.at) || order(a.run, b.run));
      return [...found.map((x) => x.receipt), ...held];
    },
    async record(receipt) {
      if (receipt.binding.method !== START) {
        held.push(receipt);
        return;
      }
      const own = await ownedBy(receipt.binding.target);
      if (
        !own ||
        !same(own.receipt.operation, receipt.operation) ||
        !same(own.receipt.binding.requestDigest, receipt.binding.requestDigest)
      ) {
        throw new RefusedError(
          PART,
          refusal(
            "receipt_unrecorded",
            "the run's header does not record this operation's submission",
            ["binding", "target"],
          ),
        );
      }
    },
  };
}
