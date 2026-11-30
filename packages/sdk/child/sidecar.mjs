// The custody and broker sidecar's executable entry (SD-182; ADR-297; S4 §3.1, §4.6, §5.1;
// REQ-SEC-418). `startCustodySidecar` forks this file with an empty environment, no argument, no
// `execArgv` and `serialization: 'advanced'`. It serves keystore's custody module and egress's broker
// module on this process's one IPC channel. Each tells its own frames by their tag and ignores the
// other's, and this entry's own intake frames carry a third tag, which neither module reads.
// - The broker reads secrets in this process only. The env-import holder answers the names the
//   starter imported, and custody's own read answers every other name. No frame returns a value.
// - A broker module serves one run's listener. Once it has stopped while the channel stands, the next
//   broker request is served by a fresh module, so runs follow one another on the one child.
// - The channel is the lifeline: when it goes, both modules close, the holder zero-fills what it
//   holds, and the process exits.
// It is not a library module: it sits outside `src/` and off the export map (REQ-DX-120).
import { BROKER_CHANNEL, serveBroker } from "@heniochos/egress";
import { custodySecretSource, holdImportedSecrets, serveCustody } from "@heniochos/keystore";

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
let broker;
process.on("message", (frame) => {
  if (frame?.channel === BROKER_CHANNEL) {
    // A stopped module has detached its listener, so a request then starts the next run's module.
    if (listeners.size === 0 && frame.request !== undefined) {
      broker = serveBroker(brokerChannel, { secrets });
    }
    for (const listener of [...listeners]) {
      listener(frame);
    }
  } else if (frame?.channel === INTAKE && typeof frame.id === "string") {
    const result = imported.put(frame.request?.name, frame.request?.value);
    process.send({ channel: INTAKE, id: frame.id, result }, () => undefined);
  }
});
await custody.closed;
await broker?.closed;
process.exit(0);
