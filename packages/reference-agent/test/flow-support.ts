// The call map's test support (T95a; SD-166). It imports `sdk`'s public entry point only.
// - **A recording Session** is the schema-defined client over a binding that records each method it is
//   asked, in order, so a case reads every call a flow made.
// - **A fixture engine** answers `server/discover` with the methods it lists and each other method as
//   its script gives, in the kernel's own forms for a method with no handler.
// - **A captured engine** is T95's started reference engine with its composition and local identity in
//   hand, so a case reads the store's records and opens the owner's sessions.
import {
  type LiveCoreComposition,
  type LiveCoreConfig,
  type LiveCoreDeps,
  type authority,
  contracts,
  type contractsAuthority,
  contractsEngine,
  createLiveCoreComposition,
  ledger,
} from "@heniochos/sdk";
import {
  type FlowHost,
  type ReferenceBindings,
  type ReferenceConfig,
  type ReferenceEngine,
  commandTree,
  registerFlows,
} from "../src/index.js";
import { SCOPE, type World, localIdentity, started } from "./support.js";

/** A Session over `binding` that records each method it is asked. */
export function recording(binding: contractsEngine.EngineBinding) {
  const trace: string[] = [];
  const session = contractsEngine.engineClient((request, options) => {
    trace.push(request.method);
    return binding(request, options);
  });
  return { trace, session };
}

/** A read's protocol error for a method with no handler, as the kernel answers it. */
export const READ_UNAVAILABLE = {
  error: {
    code: -32017,
    message: "the method or field needs a feature this engine does not serve",
    data: { code: "engine/feature_unavailable" },
  },
} as const;
/** A mutation's answer for a method with no handler, as the kernel answers it. */
export const MUTATION_UNAVAILABLE = {
  result: {
    class: "unavailable",
    accepted: false,
    refusal: {
      kind: "refused",
      code: "feature_unavailable",
      reason: "no handler serves this method",
      path: ["method"],
    },
  },
} as const;
/** A fixture engine listing `methods`, answering each method of `script` with its reply. */
export function fixtureEngine(
  methods: readonly string[],
  script: Readonly<Record<string, object>> = {},
): contractsEngine.EngineBinding {
  return (request) => {
    const discover = { protocol: { id: "heniochos/engine@1" }, features: [], methods };
    const reply =
      request.method === "server/discover" ? { result: discover } : script[request.method];
    return Promise.resolve({
      jsonrpc: "2.0",
      id: request.id,
      ...(reply ?? READ_UNAVAILABLE),
    } as contractsEngine.EngineResponse);
  };
}
/** A flow host over the registered map, whose governance calls the case must not reach. */
export function fixtureHost(flows = registerFlows().flows): FlowHost {
  const none = () => contracts.err(contracts.refusal("not_started", "a fixture host"));
  return { commands: commandTree([], flows), governance: none, erasure: none };
}

/** A started reference engine, with its composition and the local identity it was bound with. */
export interface Captured {
  readonly engine: ReferenceEngine;
  readonly composition: LiveCoreComposition;
  readonly identity: authority.LocalIdentity;
  /** The owner's new auth session. */
  session(): contractsAuthority.PrincipalAuthSession;
}
/** T104e (ADR-448): a case's watch over the composition `captured` builds; none by default. */
export interface CompositionWatch {
  /** Called once the composition is built, before the engine starts it. */
  readonly built?: (c: LiveCoreComposition) => void;
  /** Called with the start's answer before the engine reads it (its `DeploymentHandle`, when started). */
  readonly started?: (h: Awaited<ReturnType<LiveCoreComposition["start"]>>) => void;
}
/** T95's started engine over `w`, with `config`, captured; `watch` (T104e) sees it before and at start. */
export async function captured(
  w: World,
  more: Partial<ReferenceBindings> = {},
  config?: ReferenceConfig,
  watch: CompositionWatch = {},
): Promise<Captured> {
  const identity = more.identity ?? localIdentity();
  let composition: LiveCoreComposition | undefined;
  const create = (c: LiveCoreConfig, d: LiveCoreDeps) => {
    const made = (composition = createLiveCoreComposition(c, d));
    watch.built?.(made);
    const seen = watch.started;
    const start: typeof made.start = async (p) => {
      const h = await made.start(p);
      seen?.(h);
      return h;
    };
    return seen ? { ...made, start } : made;
  };
  const engine = await started(w, { identity, ...more, createComposition: create }, config);
  if (composition === undefined) {
    throw new Error("no composition was built");
  }
  const session = () => {
    const opened = identity.openAuthSession();
    if (!opened.ok) {
      throw new Error(opened.error.code);
    }
    return opened.value;
  };
  return { engine, composition, identity, session };
}
/** Every record of the store's system stream: the provenance index and every governance fact. */
export async function systemOf(composition: LiveCoreComposition) {
  const store = composition.store();
  const out: contracts.EventEnvelope[] = [];
  if (store.ok) {
    for await (const e of store.value.ledger.reader.stream(ledger.systemStream(SCOPE))) {
      out.push(e);
    }
  }
  return out;
}
