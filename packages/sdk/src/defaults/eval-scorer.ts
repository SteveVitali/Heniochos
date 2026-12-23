/**
 * The composed eval path's scorer bindings (T94i; D-T91-5; ADR-313; ADR-290 decisions 3 to 6). Each
 * attempt's verifier runs in a placement of its own, under its own scoring run:
 * - `open` admits the verifier inside the scoring run's creation, as the kernel admits a run: one
 *   `createAuthority` per scoring run through `runAdmission`, over the host's policy layers and one
 *   definition layer requesting exactly the verifier's `exec` requirement, with the `unattended` mediation,
 *   its placement with no network (FIX.17; ADR-425);
 *   authority's header promise is answered from inside it, the header is committed through the store
 *   ledger's `createRun` with the run's id and `authority.grants.bound`, caused by the subject's
 *   terminal, and the scoring producers gain `sandbox`;
 * - `evals`' `AttemptSeams.admit` (form (a)) places the verifier over that admission, which records
 *   `sandbox.probe.recorded` and `sandbox.session.created` on the scoring run before
 *   `evals.verifier.started`, and answers both views from the committed probe records;
 * - the verifier's reads are the subject's frozen workspace through the host port, for the declared
 *   artifacts only, and the case's own instrument bytes;
 * - its effect runs through the scoring run's own gate, decision point, decision context, fence and
 *   content, so its decision is a permit or a deny and never waits on an answer.
 * The runner walks one trial at a time, so `seams` names the attempt `open` admits next.
 */
import {
  type CallOptions,
  type RecordRef,
  type Refusal,
  type RunRef,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  Authorization,
  AuthorizationGuard,
  CapabilityRequirement,
  DecisionPoint,
  LabeledRef,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import type { ScoringSubject } from "@heniochos/contracts/measurement";
import type { EventSink, RunHeader, RunWriter } from "@heniochos/contracts/run";
import {
  type AuthorityConfig,
  type AuthorityDeps,
  type ModeRequest,
  POLICY_SCHEMA,
} from "@heniochos/authority";
import { DEFAULT_EXECUTION_ENVELOPE } from "@heniochos/budget";
import { createEffectGate } from "@heniochos/effects";
import {
  type AttemptSeams,
  type BenchmarkCase,
  CLEAR_PROGRAM,
  type CaseRecord,
  type OpenScoringRun,
  type PlacementView,
  type RewardFileSpec,
} from "@heniochos/evals";
import type { LedgerWriter } from "@heniochos/ledger";
import { CODING_MODE } from "./coding.js";
import type { CompositionHost } from "./host.js";
import type { LiveCoreComposition } from "./live.js";
import type { LiveStore } from "./roles.js";
import { type RunAdmissionSeam, runAdmission } from "./run-admission.js";
import { runContext } from "./run-approvals.js";
import { type RunDecisions, runDecisions } from "./run-decide.js";
import { ORACLE_SUFFIX, mountRootFor, placementHandle, withMount } from "./run-parts.js";
import { recordSink, runRecorder } from "./run-records.js";

/** The verifier's placement id in its scoring run. */
export const VERIFIER_PLACEMENT = "evals-verifier";
/**
 * The verifier's mode: the C0 sandbox preset and profile, with the `unattended@1` mediation overlay and
 * no rule presets, so with no admitted mediation contract every ask denies.
 */
export const VERIFIER_MODE: ModeRequest = Object.freeze({
  preset: CODING_MODE.preset,
  mediation: "unattended",
  profile: CODING_MODE.profile,
});

/** What the scorer seams are built over: the started store, the host port, its authority and the sandbox field. */
export interface EvalScorerInputs {
  readonly live: LiveStore;
  readonly host: CompositionHost;
  readonly authority: AuthorityConfig;
  readonly identity?: AuthorityDeps["identity"];
  /** The verifiers' sandbox field: the eval request's, or the composition's. */
  readonly sandbox: LiveCoreComposition["sandbox"];
  /** The evaluation's principal, which the scoring runs name. */
  readonly principal: string;
  readonly ids: () => string;
}
/** One attempt's verifier: its case, its validated spec and the subject's workspace root. */
export interface EvalScorerAttempt {
  readonly record: CaseRecord;
  readonly spec: RewardFileSpec;
  readonly version: string;
  readonly subjectRoot: string;
}
/** The runner's `open` and `seams`, over one admission per scoring run. */
export interface EvalScorer {
  readonly open: OpenScoringRun;
  seams(attempt: EvalScorerAttempt, subject: ScoringSubject): AttemptSeams;
}

/** An attempt's admitted state, filled by `open` and `admit`. */
interface Admitted {
  writer?: LedgerWriter;
  seam?: RunAdmissionSeam;
  decisions?: ReturnType<typeof runDecisions>;
  generation?: HolderGeneration;
  dispatching?: Dispatching | undefined;
}
/** The verifier's dispatching permit: its authorization, the effect it was minted for, and its uses so far. */
export interface Dispatching {
  readonly authorization: Authorization;
  readonly effect: ProposedEffect;
  uses: number;
}
const utf8 = (s: string) => new TextEncoder().encode(s);
const isRefusal = (v: unknown): v is Refusal =>
  typeof v === "object" && v !== null && typeof (v as { code?: unknown }).code === "string";
const unavailable = (cause: string) => err({ code: "unavailable" as const, cause });

/** Whether `a` and `b` have one canonical form (`contracts`' digest). */
const same = (a: unknown, b: unknown): boolean => {
  const [x, y] = [digest(a as never), digest(b as never)];
  return x.ok && y.ok && x.value === y.value;
};

/**
 * The scoring run's sandbox guard (worker ruling 2 for T94i; ADR-313's addendum to decision 12). The
 * verifier's one effect is two commands, the clear and the protected test (E3:463 rule 1), which its one
 * single-use permit's requirement declares. Every use goes through the run point's guard unchanged,
 * except the dispatching authorization's second: that one is checked as the guard checks it, minted and
 * unchanged for its effect (the point's own `verify`, which consumes nothing), the call's effect and run
 * the authorization's, and its args absent or the authorization's, so only its consumption is relaxed,
 * once. The first use consumes the permit, so a third is refused `reused` by the guard.
 */
export function verifierGuard(
  decisions: Pick<RunDecisions, "guard" | "point">,
  dispatching: () => Dispatching | undefined,
  admitted: () => boolean,
): AuthorizationGuard {
  return {
    use(ref, call) {
      if (!admitted()) {
        return "absent";
      }
      const held = dispatching();
      const ours = held !== undefined && ref !== undefined && same(ref, held.authorization);
      if (!ours || held.uses !== 1) {
        const why = decisions.guard.use(ref, call);
        if (ours && why === null) {
          held.uses += 1;
        }
        return why;
      }
      const checked =
        decisions.point.verify(ref, { effect: held.effect, generation: ref.generation }) &&
        same(call.effect ?? ref.effect, ref.effect) &&
        same(call.run, ref.effect.run) &&
        (call.args === undefined || call.args === ref.args);
      if (checked) {
        held.uses += 1;
      }
      return checked ? null : "mismatched";
    },
  };
}

/** The verifier's `exec` requirement, exactly as `evals` proposes it (`verifier.ts`). */
export function verifierRequirement(spec: RewardFileSpec): CapabilityRequirement {
  const clear = [...CLEAR_PROGRAM, spec.outputs.json, spec.outputs.txt];
  return {
    kind: "exec",
    scope: {
      program: spec.argv[0] as string,
      commands: [spec.argv.map((w) => [w]), clear.map((w) => [w])],
      cwd: { include: [spec.cwd], except: [] },
      network: "none",
      pty: false,
    },
  } as CapabilityRequirement;
}
/**
 * The verifier's definition layer: its one requirement, requested and nothing else. A definition layer
 * only requests (authority's precedence), so the host's policy layers must cover it; an uncovered
 * request in this unattended run is dropped, and the verifier's command is then denied, never asked.
 */
const definitionLayer = (spec: RewardFileSpec) => ({
  layer: "definition",
  document: {
    schema: POLICY_SCHEMA,
    grants: [],
    requests: [{ ...verifierRequirement(spec), mode: "permit", required: false }],
    forbid: [],
  },
});
/**
 * The verifier workspace's skeleton: the parents of its outputs, of its instrument files and of its
 * staged artifacts, since a backend's `writeFile` makes no parent (the macOS one refuses; ADR-417).
 */
export const skeletonOf = (spec: RewardFileSpec): readonly string[] => [
  ...new Set(
    [spec.outputs.json, spec.outputs.txt, ...spec.instrument.map((f) => f.file), ...spec.artifacts]
      .map((f) => f.split("/").slice(0, -1).join("/"))
      .filter((d) => d.length > 0),
  ),
];
/**
 * The last committed `sandbox.probe.recorded` of `run`: its placement and admitted profile digest.
 * A subject's view skips a strong run's oracle placement (`oracleOf`), so it is the subject's own
 * `exec` placement's, never the oracle's (ADR-365, refining ADR-313).
 */
async function viewOf(reader: LiveStore["ledger"]["reader"], run: RunRef, subject = false) {
  let view: PlacementView | undefined;
  for await (const e of reader.events(run, { kinds: ["sandbox.probe.recorded"] })) {
    const { placement, profile } = e.payload as PlacementView;
    if (!subject || !placement.endsWith(ORACLE_SUFFIX)) {
      view = { placement, profile };
    }
  }
  return view;
}

export function evalScorer(inputs: EvalScorerInputs): EvalScorer {
  const { scope, ledger } = inputs.live;
  const { reader } = ledger;
  let current: { attempt: EvalScorerAttempt; admitted: Admitted } | undefined;
  const timeouts = DEFAULT_EXECUTION_ENVELOPE.timeouts;

  const open: OpenScoringRun = async (header, producers, causes) => {
    const at = current;
    if (!at) {
      return unavailable("no verifier attempt is pending");
    }
    const { spec } = at.attempt;
    const made = inputs.host.freshWorkspace(spec.cwd, skeletonOf(spec));
    if (!made.ok) {
      return unavailable(made.error.code);
    }
    const run = { scope, run: inputs.ids() } as RunRef;
    // The verifier's box denies writes under every run's skill mount, its own never made (T94n.5).
    const mount = mountRootFor(inputs.host, run.run);
    if (!mount.ok) {
      return unavailable(mount.error.code);
    }
    const state = at.admitted;
    const writer = () => state.writer;
    const decisions = runDecisions(() => seam.authority(), {
      approvalDeadlineMs: timeouts.approvalDeadlineMs,
      permitTtlMs: spec.timeoutMs,
    });
    const seam = runAdmission({
      scope,
      config: inputs.authority,
      ...(inputs.identity ? { identity: inputs.identity } : {}),
      ids: inputs.ids,
      facts: {
        mode: "unattended",
        channel: false,
        principal: inputs.principal,
        writableRoots: [spec.cwd],
      },
      layers: [definitionLayer(spec)],
      // No network, whatever the host's layers grant (FIX.17; ADR-425): the scoring run has no broker,
      // and the verifier records `network: "none"`.
      placement: withMount(
        { kind: "exec", id: VERIFIER_PLACEMENT, workspace: [spec.cwd], network: "none" },
        mount.value,
      ),
      selection: VERIFIER_MODE,
      sandbox: inputs.sandbox,
      record: (sink) => {
        const route = { sink, writer, completing: () => false };
        return { record: runRecorder(run, route), sink: recordSink(route) };
      },
      // The point's guard, last of the core's checks, with the verifier's second command checked as it
      // checks, all but consumption (worker ruling 2 for T94i; `verifierGuard`).
      authorizations: verifierGuard(
        decisions,
        () => state.dispatching,
        () => seam.authority() !== undefined,
      ),
      writer,
    });
    // The scoring run's part sink: the sandbox's own kinds, once its header has committed.
    const sink: EventSink = {
      append: (group, options) =>
        state.writer
          ? state.writer.append(group, options)
          : Promise.reject(new RangeError("the sandbox records follow the scoring run's header")),
    };
    const answer = await seam.admit({ run, spec: {} as never, sink });
    if (answer.kind !== "admitted") {
      return unavailable(`verifier_admission_refused: ${answer.refusal.code}`);
    }
    const created = await ledger.createRun(
      { ...header, run: run.run, grantsBound: answer.grantsBound } as RunHeader,
      [...producers, { part: "sandbox" }],
      undefined,
      undefined,
      { causes },
    );
    let bound: RecordRef | undefined;
    for await (const e of reader.events(run, { kinds: ["authority.grants.bound"] })) {
      bound = { stream: { kind: "run", ref: run }, seq: e.seq, hash: e.hash } as RecordRef;
    }
    seam.recorded?.(
      run,
      bound ? ok(bound) : err(refusal("ledger_unavailable", "the grants record was not committed")),
    );
    if (!created.ok) {
      return created;
    }
    state.writer = created.value;
    state.seam = seam;
    state.decisions = decisions;
    return (await seam.authorized()) ? ok(created.value) : unavailable("not_admitted");
  };

  function seams(attempt: EvalScorerAttempt, subject: ScoringSubject): AttemptSeams {
    const admitted: Admitted = {};
    current = { attempt, admitted };
    const { spec, record, subjectRoot } = attempt;
    const tests = (record.data as unknown as BenchmarkCase).tests.files;
    return {
      prepare: {
        reader,
        // The subject's frozen workspace, read through the host port for the declared artifacts only.
        artifacts: {
          async readFile(path, options) {
            const bytes = spec.artifacts.includes(path)
              ? inputs.host.workspaceFile(subjectRoot, path)
              : undefined;
            const max = options?.maxBytes ?? Number.POSITIVE_INFINITY;
            return bytes
              ? { kind: "read", bytes: bytes.slice(0, max), truncated: bytes.length > max }
              : refusal("not_found", "no file at the path");
          },
        } as Pick<ExecHandle, "readFile">,
        // The case's own instrument bytes, never the subject's copy.
        instrument: async (file) => (tests[file] === undefined ? undefined : utf8(tests[file])),
      },
      admit: async (writer) => {
        const { seam, writer: own } = admitted;
        if (!seam || own?.run.run !== writer.run.run) {
          return err(refusal("not_admitted", "the verifier is admitted on its own scoring run"));
        }
        const mine = (await ledger.open()).find((o) => o.run.run === writer.run.run);
        if (!mine) {
          return err(refusal("not_admitted", "the scoring run's lease is not open"));
        }
        const generation = {
          holder: mine.holder.instance,
          generation: writer.fence.fence,
        } as unknown as HolderGeneration;
        admitted.generation = generation;
        const handle = placementHandle(
          { id: VERIFIER_PLACEMENT, fence: () => Promise.resolve(generation) },
          seam,
        );
        const placed = await handle.placed();
        const session = isRefusal(placed) ? placed : await placed.open();
        if (isRefusal(session)) {
          return err(session);
        }
        const [s, v] = [
          await viewOf(reader, subject.subject.run, true),
          await viewOf(reader, writer.run),
        ];
        if (!s || !v) {
          return err(refusal("sandbox_unavailable", "each placement's admission is recorded"));
        }
        // Each command carries the authorization its effect's permit was minted.
        const exec: ExecHandle = {
          placement: handle.placement,
          get capabilities() {
            return handle.capabilities;
          },
          exec: (command, r, o) =>
            handle.exec(
              command,
              admitted.dispatching
                ? { ...r, authorization: admitted.dispatching.authorization }
                : r,
              o,
            ),
          readFile: (path, o) => handle.readFile(path, o),
          writeFile: (path, bytes, o) => handle.writeFile(path, bytes, o),
          list: (path, o) => handle.list(path, o),
          close: () => handle.close(),
        };
        return ok({ exec, placements: { subject: s, verifier: v } });
      },
      bind: (writer) => bindEffect(writer, admitted, attempt),
    };
  }

  /** The verifier's effect seams, each the scoring run's own. */
  function bindEffect(writer: RunWriter, admitted: Admitted, attempt: EvalScorerAttempt) {
    const { seam, decisions, writer: own, generation } = admitted;
    if (!seam || !decisions || !own || !generation) {
      throw new RangeError("the verifier's effect is bound after its admission");
    }
    const minted = new Map<number, Omit<Dispatching, "uses">>();
    const point: DecisionPoint = {
      ...decisions.gate,
      async decide(effect, context, options) {
        const d = await decisions.gate.decide(effect, context, options);
        if (d.verdict === "permit") {
          minted.set(effect.effect.ordinal, { authorization: d.authorization, effect });
        }
        return d;
      },
    };
    const fence = seam.sandbox()?.sandbox.fence;
    const gate = createEffectGate(
      {},
      {
        writer,
        reader,
        lease: own.lease,
        decide: point,
        decisionDrafts: decisions.drafts,
        ...(fence ? { fence } : {}),
      },
    );
    // The scorer's own decision context on its scoring run, never the subject's.
    const context = runContext({
      principal: inputs.principal,
      mode: VERIFIER_MODE,
      authority: () => seam.authority(),
      writer: () => writer,
      account: { scope, id: `acct-${writer.run.run}` } as never,
      storeEpoch: scope.storeEpoch,
      now: () => Date.now(),
    });
    if (!context.ok) {
      throw new RangeError(context.error.reason);
    }
    const capture = async (bytes: Uint8Array) => {
      const c = await own.content.capture({ bytes, mediaType: "text/plain" });
      const label = utf8(JSON.stringify({ integrity: "untrusted", source: "evals.verifier" }));
      const l = await own.content.capture({ bytes: label, mediaType: "application/json" });
      return c.ok && l.ok
        ? ok({ content: c.value.ref, label: l.value.ref } as LabeledRef)
        : err(refusal("capture_failed", "the verifier's output is captured in its run's scope"));
    };
    return {
      gate: {
        run: (proposal, ctx, attempt, options?: CallOptions) =>
          gate.run(
            proposal,
            ctx,
            (permit) => {
              const held = minted.get(permit.effect);
              admitted.dispatching = held && { ...held, uses: 0 };
              return attempt(permit);
            },
            options,
          ),
      },
      context: context.value(writer.run),
      fence: generation,
      capture,
      propose: async (intent) => {
        const args = await capture(
          utf8(JSON.stringify({ argv: intent.argv, clear: intent.clear })),
        );
        if (!args.ok) {
          throw new RangeError(args.error.reason);
        }
        return {
          origin: "kernel",
          tool: { id: intent.tool, version: attempt.version },
          args: args.value.content,
          preview: args.value.content,
          requirements: [intent.requirement],
          spec: intent.spec,
          timeoutMs: intent.timeoutMs,
          mediation: {
            origin: "mediated",
            missing: [],
            placement: "workload",
            coverage: [],
            completeness: "complete",
          },
        } as never;
      },
    } satisfies ReturnType<AttemptSeams["bind"]>;
  }

  return { open, seams };
}
