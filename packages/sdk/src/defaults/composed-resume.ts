/**
 * The composed run's resume and unpark (T94f deliverables 1, 3 and 4; ADR-307; REQ-DX-110 as a part).
 * `resumeComposedRun` resumes, or unparks, one composed run by its `RunRef`, from its store alone:
 * 1. it asks T84's generation gate at `moment: "resume"` with the run's committed head, so a refused run
 *    appends nothing (D-T84-5);
 * 2. it reads the run's `authority.grants.bound` and later revocations and reopens its `RunAuthority`
 *    with `authority`'s `reopenAuthority` (a run recorded before revision 2 is refused
 *    `schema_version_unsupported`), with no policy file read again (REQ-RUN-400, REQ-RUN-401), over its
 *    `exec` placement and each MCP server's, which must compile, at the bound version, to the egress the
 *    bound record names, so a server the start did not admit refuses the resume (R21; ADR-336);
 * 3. it reconnects the one sidecar's broker with the restart its egress records give, reads the run's
 *    account from its accounting stream, and builds the run through `buildRun`, the start's own builder,
 *    over the recompiled definition: T41's code check then refuses a changed plan before the takeover;
 * 4. it resumes the kernel through the composition's resumer port, which hands the taken-over writer to
 *    every seam the start binds, and closes the run's servers, then the broker, when the run exits.
 * `composedSweeper` is the composition's start-up sweep over the same gate and resume (REQ-PLAT-315);
 * T94h runs it at the engine's start.
 */
import {
  type Id,
  type Issue,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { SecretRef } from "@heniochos/contracts/compute";
import type { RunWriter } from "@heniochos/contracts/run";
import { type AuthorityDeps, createAuthority, reopenAuthority } from "@heniochos/authority";
import { BROKER_ENFORCEMENT, checkEnforceability } from "@heniochos/egress";
import type { KernelExit, UnparkRequest } from "@heniochos/kernel";
import { type Sweeper, createGenerationGate, createSweeper } from "@heniochos/ledger";
import {
  type BuildOptions,
  type ComposedRun,
  type ComposedRunDeps,
  type ComposedRunRequest,
  type ParkedCancel,
  type StartedRun,
  buildRun,
  closedOnThrow,
  closingWith,
  driveSignal,
  shutAt,
} from "./composed-run.js";
import type { ModelRouteRequest } from "./model-route.js";
import { brokerRestartOf, connectRunBroker } from "./run-broker.js";
import { takenAccount } from "./run-budget.js";
import { checkMcpPresets, mcpPlacements } from "./run-mcp.js";
import { mountRootFor, oracleOf, withMount } from "./run-parts.js";
import { recordedRun } from "./run-takeover.js";

/** Resumes (or, with `unpark`, unparks) composed run `request.run` over `deps`' composition, from its store alone. */
export async function resumeComposedRun(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
  options: { readonly unpark?: UnparkRequest } = {},
): Promise<Result<ComposedRun, Refusal | readonly Issue[]>> {
  const resumed = await resumeRun(request, deps, options);
  return resumed.ok ? ok(resumed.value.run) : resumed;
}

/** `resumeComposedRun`'s body, which keeps the run's approvals and binds `options` (the engine's handlers). */
export async function resumeRun(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
  options: BuildOptions & { readonly unpark?: UnparkRequest } = {},
): Promise<Result<StartedRun, Refusal | readonly Issue[]>> {
  const resumed = await resumedBuild(request, deps, options);
  if (!resumed.ok) {
    return resumed;
  }
  const { built, broker, drive } = resumed.value;
  const halted = options.halted?.();
  if (halted) {
    broker.abandon();
    await broker.close();
    return err(halted);
  }
  const { run } = request;
  const {
    kernel,
    env,
    writer: _writer,
    approvals,
    egress,
    mcp,
    fence,
    operations,
    unmount,
    budget,
    ...rest
  } = built;
  const { cancel: _cancel, ...composed } = rest;
  const handle = options.unpark ? kernel.unpark(run, options.unpark, env) : kernel.resume(run, env);
  shutAt(handle, drive);
  // The broker's third same-reason refusal in a pushed turn interrupts that turn, as a fresh run's
  // (ADR-337).
  broker.interrupts((turn) => handle.interrupt(turn));
  // The servers close with every exit, again after the close before the drive's last group (ADR-321).
  const closing = {
    close: async (exit?: "suspended") => (await mcp?.close(), await broker.close(exit)),
  };
  return ok({
    run: { ...composed, handle: closingWith(handle, closing, undefined, unmount) },
    approvals,
    egress,
    fence,
    operations,
    budget: () => budget,
    drive,
  });
}

/**
 * The parked cancel (T94n.2; ADR-339): the resume's build, then the build's resumer's `cancel` in place
 * of the kernel's resume. It takes the run over, closes it through the hand-over's gate with no recovery
 * and no retry, releases the lease and closes the build's broker, which admitted and minted nothing.
 */
export async function cancelRun(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
  cancel: ParkedCancel,
  options: BuildOptions = {},
): Promise<Result<unknown, Refusal | readonly Issue[]>> {
  const resumed = await resumedBuild(request, deps, options);
  if (!resumed.ok) {
    return resumed;
  }
  // The broker is closed once the cancel answers, or throws (ADR-374 decision 3).
  const r = await closedOnThrow(resumed.value.broker, async () => {
    const halted = options.halted?.();
    return halted ? err(halted) : resumed.value.built.cancel(cancel);
  });
  resumed.value.broker.abandon();
  await resumed.value.broker.close();
  return r;
}

/** The resume's build: T84's gate, the reopened authority, R21's check and the restarted broker, then `buildRun`. */
async function resumedBuild(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
  options: BuildOptions,
) {
  const presets = checkMcpPresets(request.mcp?.servers ?? [], request.mcp?.presets);
  if (!presets.ok) {
    return presets;
  }
  const live = deps.composition.store();
  if (!live.ok) {
    return live;
  }
  const { ledger } = live.value;
  const { run } = request;
  const gate = createGenerationGate(ledger, deps.clock ? { clock: deps.clock } : {});
  const verdict = await gate.check({ run, head: await ledger.reader.head(run), moment: "resume" });
  if (verdict.verdict === "refuse") {
    return err(refusal(verdict.reason.code, "the generation gate refuses the resume", ["gate"]));
  }
  const recorded = await recordedRun(ledger.reader, run, request.placement.id);
  if (!recorded.bound) {
    return err(refusal("run_unknown", "the run has no committed authority.grants.bound", ["run"]));
  }
  let handed: RunWriter | undefined;
  // The secrets' read: a reopen of the recorded set and its revocations, with no endpoint, no egress
  // enforcer and no backend, which records nothing (T94n.2b; ADR-342).
  const authority = createAuthority(deps.authority, {
    store: live.value.scope,
    ids: () => crypto.randomUUID(),
    header: () => Promise.reject(new RangeError("a resumed run records no header")),
  });
  if (!authority.ok) {
    return authority;
  }
  // The exec placement's skill mount root, as its start's (T94n.5): the reopen, R21 and every resumed command.
  const mount = mountRootFor(deps.host, run.run);
  if (!mount.ok) {
    return mount;
  }
  // A strong run's oracle placement joins them, as its start's admission did (T94n.8; ADR-359).
  const oracle = oracleOf(
    request.placement,
    request.verification?.config.oracleFiles,
    mount.value,
  )?.placement;
  const placements = [
    withMount({ kind: "exec" as const, ...request.placement }, mount.value),
    ...mcpPlacements(request.mcp?.servers ?? [], request.placement.forbids, request.mcp?.presets),
    ...(oracle ? [oracle] : []),
  ];
  const reopened = await reopenAuthority(authority.value, {
    runId: run.run,
    bound: recorded.bound,
    revoked: recorded.revoked,
    placements,
  });
  if (!reopened.ok) {
    return err(reopened.error.refusal);
  }
  // R21: the placements are the start's only if, at the bound version, they compile to its recorded egress.
  const check = createAuthority(deps.authority, {
    store: live.value.scope,
    ids: () => crypto.randomUUID(),
    header: () => Promise.reject(new RangeError("a check records nothing")),
  });
  const bound = check.ok
    ? await reopenAuthority(check.value, { runId: run.run, bound: recorded.bound, placements })
    : check;
  const enforced = (recorded.bound.payload as { enforcement?: { egressDigest?: string } })
    .enforcement;
  if (!bound.ok || bound.value.compile().egressDigest !== enforced?.egressDigest) {
    return err(
      refusal(
        "unsupported_requirement",
        "a resume's placements, each MCP server's among them, compile to the egress its start bound",
        ["mcp", "servers"],
      ),
    );
  }
  // The broker's secrets are the reopened set's, never the policy files read again.
  const secrets = reopened.value
    .view()
    .grants({ kind: "secret.use" })
    .map((g) => ({ name: (g.scope as { name: string }).name, class: "provider-key" }) as SecretRef);
  const calls = { identify: (() => undefined) as never, content: undefined } as {
    identify: ModelRouteRequest["identify"];
    content: ModelRouteRequest["content"];
  };
  const broker = await connectRunBroker({
    run,
    composition: deps.composition,
    reader: ledger.reader,
    secrets,
    exec: request.placement.id,
    // The test-only model routes, forwarded as the start does (T94n.9a worker ruling 1; ADR-364).
    ...(options.modelPolicy ? { modelPolicy: options.modelPolicy } : {}),
    route: {
      ...deps.seams.model,
      identify: (r) => calls.identify(r),
      get content() {
        return calls.content;
      },
    } as Omit<ModelRouteRequest, "credentials">,
    now: () => deps.clock?.now() ?? Date.now(),
    restart: await brokerRestartOf(ledger.reader, run),
  });
  if (!broker.ok) {
    return broker;
  }
  const grantsBound = recorded.bound;
  // Shut until the binding counts no approval pending: until then the resume may still leave the run (ADR-456).
  const drive = driveSignal(false);
  // From the connect to the build's return, a throw closes the broker too (ADR-374 decision 3).
  return closedOnThrow(broker.value, async () => {
    // The run's authority, made as the start's admission makes it (T94n.2b; ADR-342): over the restarted
    // broker's endpoint and with its egress enforcer, reopened by the build over the run's own backend.
    const runAuthority = createAuthority(
      { ...deps.authority, broker: [...(deps.authority.broker ?? []), broker.value.endpoint] },
      {
        store: live.value.scope,
        ids: () => deps.ids?.next() ?? crypto.randomUUID(),
        header: () => Promise.reject(new RangeError("a resumed run records no header")),
        // A grant change after the takeover appends through the taken-over writer.
        append: async (draft) => {
          if (!handed) {
            throw new RangeError("a grant change appends once the run is taken over");
          }
          const receipt = await handed.append([draft]);
          return { stream: { kind: "run", ref: run }, seq: receipt.last, hash: receipt.head.hash };
        },
        egress: (policy) =>
          checkEnforceability(policy, BROKER_ENFORCEMENT) as ReturnType<
            NonNullable<AuthorityDeps["egress"]>
          >,
      },
    );
    if (!runAuthority.ok) {
      broker.value.abandon();
      await broker.value.close();
      return runAuthority;
    }
    const built = await buildRun(
      request,
      deps,
      live.value,
      broker.value,
      calls,
      {
        reopen: async (backend) => {
          const r = await reopenAuthority(runAuthority.value, {
            runId: run.run,
            bound: grantsBound,
            revoked: recorded.revoked,
            placements,
            ...(backend ? { backend } : {}),
          });
          return r.ok ? r : err(r.error.refusal);
        },
        ...(recorded.reference ? { reference: recorded.reference } : {}),
        // The takeover's fence target: the recorded `exec` placement, and a strong run's oracle (T94n.8).
        placements: [
          ...(recorded.reference ? [recorded.reference.placement] : []),
          ...(oracle ? [oracle.id as Id<"placement">] : []),
        ],
        probes: recorded.probes,
        taken: await takenAccount(
          ledger,
          run,
          request.spec.principal as string,
          request.spec.conversation.conversation as string,
        ),
        handed: (w) => (handed = w),
        counted: (pending) => drive.set(pending === 0),
      },
      {
        ...(options.definitionDigest ? { definitionDigest: options.definitionDigest } : {}),
        ...(options.commit ? { commit: options.commit } : {}),
        ...(options.channel ? { channel: options.channel } : {}),
        ...(options.sessions ? { sessions: options.sessions } : {}),
        ...(options.held ? { held: options.held } : {}),
        ...(options.release ? { release: options.release } : {}),
        ...(options.flow ? { flow: options.flow } : {}),
      },
    );
    if (!built.ok) {
      broker.value.abandon();
      await broker.value.close();
      return built;
    }
    return ok({ built: built.value, broker: broker.value, drive });
  });
}

/**
 * The composition's start-up sweep (deliverable 4; REQ-PLAT-315): `ledger`'s sweeper over the scope's
 * store, with T84's generation gate and `resume` as its advance, mapping the kernel's exit to the sweep's
 * outcome. A run the gate refuses is skipped `gate_refused`; a parked run's lineage is skipped.
 */
export function composedSweeper(
  deps: Pick<ComposedRunDeps, "composition" | "clock">,
  resume: (run: RunRef) => Promise<Result<ComposedRun, Refusal | readonly Issue[]>>,
): Result<Sweeper, Refusal> {
  const live = deps.composition.store();
  if (!live.ok) {
    return live;
  }
  const { ledger } = live.value;
  return {
    ok: true,
    value: createSweeper({
      ledger,
      gate: createGenerationGate(ledger, deps.clock ? { clock: deps.clock } : {}),
      ...(deps.clock ? { clock: deps.clock } : {}),
      async resume(run) {
        const r = await resume(run);
        if (!r.ok) {
          return { kind: "refused", code: "code" in r.error ? r.error.code : "issues" };
        }
        const exit = (await r.value.handle.exit) as KernelExit;
        return exit.kind === "parked"
          ? { kind: "parked" }
          : exit.kind === "resume_refused"
            ? {
                kind: "refused",
                code: String((exit as { refusal?: { code?: string } }).refusal?.code ?? "refused"),
              }
            : { kind: "resumed" };
      },
    }),
  };
}
