// The custody and broker sidecar's executable entry (SD-182; ADR-297; S4 §3.1, §4.6, §5.1;
// REQ-SEC-418). `startCustodySidecar` forks this file with an empty environment, no argument, no
// `execArgv` and `serialization: 'advanced'`. It serves keystore's custody module and egress's broker
// module on this process's one IPC channel. Each tells its own frames by their tag and ignores the
// other's, and this entry's own intake frames carry a third tag, which neither module reads.
// - The broker reads secrets in this process only. The env-import holder answers the names the
//   starter imported, and custody's own read answers every other name. No frame returns a value.
// - A broker module serves one run's listener. Once it has stopped while the channel stands, the next
//   broker request is served by a fresh module, so runs follow one another on the one child.
// - The broker's lease gate (REQ-SEC-413, REQ-OBS-319; ADR-328): one lease broker per broker module, over
//   this child's one lease log, each under the next generation, which the log's fence is raised to. A
//   grant's account reservation is asked of the orchestrator's meter in this entry's own frames, and an
//   attempt's reservation and settlement never leave this process. A metered body's estimate is made here
//   from the tariffs and funded keys the run's admission handed over, and is told to the orchestrator,
//   whose renewal sizes a lease by it; before they are, or for a body it cannot read, there is none.
// - The channel is the lifeline: when it goes, both modules close, the holder zero-fills what it
//   holds, and the process exits.
// It is not a library module: it sits outside `src/` and off the export map (REQ-DX-120).
import { callVector, createLeaseBroker, createMemoryLeaseLog } from "@heniochos/budget";
import { BROKER_CHANNEL, serveBroker } from "@heniochos/egress";
import { custodySecretSource, holdImportedSecrets, serveCustody } from "@heniochos/keystore";
import { estimateBody } from "@heniochos/model";

const INTAKE = "heniochos/custody-sidecar@1";
const custody = serveCustody(process);
const imported = holdImportedSecrets(process);
const stored = custodySecretSource(custody);
/** The broker's secret source: the holder for the names it holds, custody's read for every other. */
const secrets = {
  resolve: (secret) =>
    imported.has(secret?.name) ? imported.resolve(secret) : stored.resolve(secret),
};
/** The live broker module's frame listeners: the channel as the broker module sees it. */
const listeners = new Set();
const brokerChannel = {
  send: (message, callback) => process.send(message, callback),
  on: (event, listener) =>
    event === "message" ? listeners.add(listener) : process.on(event, listener),
  off: (event, listener) =>
    event === "message" ? listeners.delete(listener) : process.off(event, listener),
};
/** Sends one of this entry's own frames; a gone channel ends the process by its own listeners. */
const post = (frame) => process.send({ channel: INTAKE, ...frame }, () => undefined);
const log = createMemoryLeaseLog();
let generation = 0;
/** The live module's lease broker, the run's estimate inputs, and each grant waiting on its meter frame. */
let leases;
let inputs;
const reserving = new Map();
/** The broker's pre-call estimate: the body's, as the account's vector on its funded keys, or none. */
const estimate = (_route, body) => {
  const call = inputs ? estimateBody("anthropic-messages", body) : null;
  const amount =
    call &&
    callVector(
      {
        inputTokens: Number(BigInt(call.inputTokens.value) + BigInt(call.inputTokens.errorBound)),
        outputTokens: Number(call.outputCap),
      },
      inputs.funded,
      inputs.tariffs.get(call.model),
    );
  if (amount) {
    post({ estimated: amount });
  }
  return amount;
};
/** Each of this entry's requests, by its op; the env-import holder answers every other. */
const requests = {
  inputs: (r) => {
    inputs = { funded: r.funded, tariffs: r.tariffs };
    return { kind: "ok" };
  },
  grant: (r, id) =>
    leases?.grant(
      {
        reserve: (request, operation) =>
          new Promise((resolve) => {
            reserving.set(id, resolve);
            post({ id, reserve: { request, operation } });
          }),
      },
      r.request,
      r.operation,
    ),
  close: (r) => leases?.close(r.lease),
};
let broker;
process.on("message", (frame) => {
  if (frame?.channel === BROKER_CHANNEL) {
    // A stopped module has detached its listener, so a request then starts the next run's module.
    if (listeners.size === 0 && frame.request !== undefined) {
      generation += 1;
      leases = createLeaseBroker({ generation }, { log });
      leases.fence(generation);
      inputs = undefined;
      broker = serveBroker(brokerChannel, { secrets, leases, estimate });
    }
    for (const listener of [...listeners]) {
      listener(frame);
    }
  } else if (frame?.channel === INTAKE && typeof frame.id === "string") {
    if (Object.hasOwn(frame, "outcome")) {
      reserving.get(frame.id)?.(frame.outcome);
      reserving.delete(frame.id);
      return;
    }
    const own = Object.hasOwn(requests, frame.request?.op) ? requests[frame.request.op] : undefined;
    const result = own
      ? own(frame.request, frame.id)
      : imported.put(frame.request?.name, frame.request?.value);
    // A grant that throws answers nothing, which the orchestrator reads as refused.
    Promise.resolve(result).then(
      (r) => post({ id: frame.id, result: r }),
      () => post({ id: frame.id, result: undefined }),
    );
  }
});
await custody.closed;
await broker?.closed;
process.exit(0);
