// T94a's mutant sidecar entry, for the cases that must fail on it (AC1, AC3): custody and one broker
// module on this process's channel, as the real entry serves them, less two things. No secret source
// is bound to the broker, and no fresh broker module is served after the first one stops. The test
// forks it under the spawn-environment options; it exits once its channel goes.
import { serveBroker } from "@heniochos/egress";
import { serveCustody } from "@heniochos/keystore";

const custody = serveCustody(process);
serveBroker(process);
await custody.closed;
process.exit(0);
