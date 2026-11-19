// T39's recovery rig: the nine R3 §6.3 variants, a world that counts applications, the recovery
// actions over it, and fakes of the three seams recovery takes (T9's `ComputeFence`, T13's
// `Revalidator` and the reservation hold). The fence fake records its stop observation as a fixture
// `sandbox.fence.applied` record through the takeover's writer, as T61's fence will, and proves the
// stop with it; its other modes return what a fence may wrongly offer. Synthetic values only.
import type { RecordRef, RunRef } from "@heniochos/contracts";
import type { Revalidator } from "@heniochos/contracts/authority";
import type { ComputeFence } from "@heniochos/contracts/compute";
import type {
  EffectOutcome,
  EffectSpec,
  EventDraft,
  LedgerReader,
  RecoveryActions,
  ReservationHold,
  RunWriter,
  StopResult,
} from "@heniochos/contracts/run";
import { cref, decisions, proposal, spec } from "./gate.fixture.js";
import { PROBE, UNDO } from "./specs.fixture.js";

/** R3 §6.3's variants: P pure · O observe · In/Ik/Ip idempotent natural/key/precondition · C/Cp compensable · X/Xp irreversible, `p` with a probe. */
export const VARIANTS = {
  P: spec({ class: "pure", idempotency: "none", boundary: "none" }),
  O: spec({ class: "observe", idempotency: "none", boundary: "external" }),
  In: spec({ class: "idempotent", idempotency: "natural", boundary: "workspace" }),
  Ik: spec({ class: "idempotent", idempotency: "key", boundary: "external" }),
  Ip: spec({ class: "idempotent", idempotency: "precondition", boundary: "workspace" }),
  C: spec({ class: "compensable", idempotency: "none", compensation: UNDO }),
  Cp: spec({ class: "compensable", idempotency: "none", compensation: UNDO, probe: PROBE }),
  X: spec({ class: "irreversible", idempotency: "none" }),
  Xp: spec({ class: "irreversible", idempotency: "none", probe: PROBE }),
} as const satisfies Record<string, EffectSpec>;
export type Variant = keyof typeof VARIANTS;
export const VARIANT_NAMES = Object.keys(VARIANTS) as Variant[];
export const ok = (tool: string): EffectOutcome =>
  ({ kind: "ok", tool, result: { content: cref("7"), label: cref("8") } }) as EffectOutcome;
export const PRE = { pre: `sha256:${"4".repeat(64)}`, post: `sha256:${"5".repeat(64)}` } as const;

/** The external world the effects act on: how often each effect applied, the keys it saw and the compensations. */
export interface World {
  applied(effect: number): number;
  apply(effect: number, key: string): void;
  hasKey(key: string): boolean;
  compensate(effect: number): void;
  compensated(effect: number): boolean;
}
export function memoryWorld(): World {
  const applied = new Map<number, number>();
  const keys = new Set<string>();
  const undone = new Set<number>();
  return {
    applied: (e) => applied.get(e) ?? 0,
    apply: (e, k) => (applied.set(e, (applied.get(e) ?? 0) + 1), keys.add(k)),
    hasKey: (k) => keys.has(k),
    compensate: (e) => undone.add(e),
    compensated: (e) => undone.has(e),
  };
}

export interface ActionLog {
  readonly calls: string[];
}
/**
 * The caller's recovery actions over `world`, for effects of the variants `of` names. A keyed effect
 * dedupes on the permit's key; a precondition effect reports `alreadyApplied` when the world shows it.
 */
export function actions(
  world: World,
  of: (effect: number) => Variant,
  log: ActionLog = { calls: [] },
  o: { readonly consistency?: "read-your-writes" | "eventual" } = {},
): RecoveryActions {
  return {
    propose: (s) =>
      ({
        effect: { run: undefined, ordinal: s.effect },
        args: s.intent.args,
        argsDigest: s.intent.delivery.argsDigest,
        requirements: [{ kind: "net.connect", scope: {} }],
        origin: "model",
        effectClass: s.intent.delivery.class,
        preview: cref("f"),
        mediation: { origin: "mediated" },
      }) as never,
    async execute(s, permit) {
      log.calls.push(`execute:${s.effect}:${permit.attempt}`);
      const v = of(s.effect);
      if (v === "Ik" && world.hasKey(permit.key)) {
        return ok(s.intent.tool.id);
      }
      if (v === "Ip" && world.applied(s.effect) > 0) {
        return ok(s.intent.tool.id);
      }
      if (v !== "P" && v !== "O") {
        world.apply(s.effect, permit.key);
      }
      return ok(s.intent.tool.id);
    },
    probe(s) {
      if (VARIANTS[of(s.effect)].probe === undefined) {
        return undefined;
      }
      return {
        proposal: proposal(
          spec({ class: "observe", idempotency: "none" }),
          cref("c"),
          "acme-lookup",
        ),
        consistency: o.consistency ?? "read-your-writes",
        async run() {
          log.calls.push(`probe:${s.effect}`);
          return {
            outcome: ok("acme-lookup"),
            verdict:
              world.applied(s.effect) > 0
                ? { verdict: "applied", outcome: ok(s.intent.tool.id) }
                : { verdict: "not_applied" },
          };
        },
      };
    },
    compensation(s) {
      if (VARIANTS[of(s.effect)].compensation === undefined) {
        return undefined;
      }
      return {
        proposal: proposal(
          spec({ class: "idempotent", idempotency: "key" }),
          cref("d"),
          "acme-undo",
        ),
        async run() {
          log.calls.push(`compensate:${s.effect}`);
          world.compensate(s.effect);
          return ok("acme-undo");
        },
      };
    },
  };
}

const reason = (code: string) => ({
  code,
  schema: { id: "heniochos/t39-fixture/reason@1", digest: `sha256:${"6".repeat(64)}` },
});
export type FenceMode =
  "confirmed" | "unrecorded" | "invalid" | "mismatch" | "cooperative" | "held" | "throws";
/**
 * The fence fake. `confirmed` commits its stop observation through `writer` and proves the stop with
 * that record; `unrecorded` proves it with a record that was never committed; `invalid` names a
 * cooperative cancel as its mechanism; `mismatch` stops another generation; `cooperative` can only
 * ask the previous holder to stop (`unsupported`); `held` leaves a holder unaccounted for.
 */
export function fence(
  mode: FenceMode,
  writer: () => RunWriter,
  reader: LedgerReader,
  log: string[] = [],
): ComputeFence & { readonly log: string[] } {
  return {
    log,
    async stop(previous, target) {
      log.push(`fence:${previous.holder}:${previous.generation}`);
      if (mode === "throws") {
        throw new Error("fence down");
      }
      if (mode === "cooperative") {
        return { kind: "unsupported", reason: reason("cooperative_only") } as unknown as StopResult;
      }
      const draft = {
        kind: "sandbox.fence.applied",
        schema: { id: "heniochos/t39-fixture/fence-applied@1", digest: `sha256:${"9".repeat(64)}` },
        payload: {
          previousFence: previous.generation,
          method: "process-tree",
          stopped: 1,
          confirmed: true,
        },
      } as unknown as EventDraft;
      await writer().append([draft]);
      let ref: RecordRef | undefined;
      for await (const e of reader.events(target.run as RunRef, {
        kinds: ["sandbox.fence.applied"],
      })) {
        ref = { stream: e.stream, seq: e.seq, hash: e.hash } as RecordRef;
      }
      const proof =
        mode === "unrecorded"
          ? [{ ...(ref as RecordRef), seq: ((ref as RecordRef).seq as number) + 1000 }]
          : [ref];
      const evidence = {
        subject: {
          placement: target.placements[0],
          holder: previous.holder,
          generation: mode === "mismatch" ? previous.generation + 1 : previous.generation,
        },
        mechanism: mode === "invalid" ? "cooperative-cancel" : "process-tree",
        observedAt: "2026-01-01T00:00:01.000Z",
        proof,
        coveredDescendants: [],
        keyHolders: [],
        keyReleaseProof: [],
        residual:
          mode === "held" ? [{ holder: "holder-x", reason: reason("descendant_unaccounted") }] : [],
        externalEffects: [],
      };
      return (mode === "held"
        ? { kind: "held", evidence, reasons: [reason("descendant_unaccounted")] }
        : { kind: "confirmed", evidence }) as unknown as StopResult;
    },
  };
}

/** T63's revalidate seam, scripted: it re-decides with `verdict` and records each request's purpose. */
export function revalidator(
  verdict: "permit" | "deny" | "ask" = "permit",
): Revalidator & { verdict: "permit" | "deny" | "ask"; readonly calls: string[] } {
  const d: Revalidator & { verdict: "permit" | "deny" | "ask"; readonly calls: string[] } = {
    verdict,
    calls: [],
    async revalidate(request, effect, context) {
      d.calls.push(`${request.purpose}:${request.effect.ordinal}`);
      return decisions(d.verdict).decide(effect, context);
    },
  };
  return d;
}

/** The reservation hold, modelled on T36's meter: a held reservation's release is refused until a reconciliation. */
export function reservations(): ReservationHold & {
  readonly held: Map<number, readonly RecordRef[]>;
  release(effect: number): "released" | "reservation_held";
} {
  const held = new Map<number, readonly RecordRef[]>();
  return {
    held,
    async hold(effect, evidence) {
      held.set(effect.ordinal, evidence);
      return { ok: true, value: undefined };
    },
    release: (effect) => (held.has(effect) ? "reservation_held" : "released"),
  };
}
