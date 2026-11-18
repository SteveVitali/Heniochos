// The standalone broker child's executable entry (S4 §4.6 story 1; SD-100; ADR-210). `startEgressBroker`
// forks this file with an empty environment, no argument and `serialization: 'advanced'`. It serves the
// broker module on its IPC channel with the host's own network and exits once the channel goes. It is
// not a library module: it sits outside `src/` and off the export map, so importing `@heniochos/egress`
// stays free of import-time effects (REQ-DX-120). A composition's sidecar entry (T94) hosts
// `serveBroker` beside the custody module instead.
import { serveBroker } from "@heniochos/egress";

await serveBroker(process).closed;
process.exit(0);
