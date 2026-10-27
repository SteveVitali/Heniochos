# K6 coding fixture — exact nonexecuted specimen

This file fixes illustrative bytes and the expected transcript. It is a design artifact, not product code, a test run, an oracle calibration or acceptance evidence. No snippet was executed. `coding-fixture-manifest.json` records SHA-256 for each fenced file body (UTF-8, LF, one trailing newline). A future authorized fixture runner materializes those exact bytes inside disposable isolated placements and records the actual runtime/package identity before execution. A runtime digest is intentionally absent today; it must not be invented.

## Subject workspace at generation 0

### safe-sum.mjs

```javascript
const xs = JSON.parse(process.argv[2]);
console.log(JSON.stringify({ ok: true, sum: xs.reduce((a, x) => a + Number(x), 0) }));
```

### README.md

```text
Safe Sum fixture. Edit only safe-sum.mjs. Input is one JSON value in argv[2].
Acceptance is the seven enumerated examples in the protected contract.
No general proof beyond those examples is claimed by passing them.
```

## Protected oracle outside the subject workspace

### validator.mjs

This is a complete executable receipt validator using Node built-ins. FD 3 is supplied by the trusted evidence reader after verifying each executor receipt and snapshot binding. It is not subject-controlled stdin or a model transcript. The executable consumes stdout observations produced by seven separately decided, sandboxed invocations of the subject CLI; it does not spawn or trust model-selected commands. Orchestration, receipt authentication and OS isolation are required public platform seams, not implemented by this snippet.

```javascript
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
const cases = [
  ['empty', [], { ok: true, sum: 0 }],
  ['mixed', [4, -2, 3], { ok: true, sum: 5 }],
  ['string', ['4'], { ok: false, reason: 'invalid_item' }],
  ['unsafe', [9007199254740992], { ok: false, reason: 'invalid_item' }],
  ['overflow', [9007199254740991, 1], { ok: false, reason: 'overflow' }],
  ['intermediate', [9007199254740991, 1, -1], { ok: false, reason: 'overflow' }],
  ['object', {}, { ok: false, reason: 'invalid_input' }],
];
const emit = value => process.stdout.write(JSON.stringify(value) + '\n');
try {
  const raw = readFileSync(3);
  if (raw.byteLength > 65536) throw new Error('receipt_limit');
  const input = JSON.parse(raw.toString('utf8'));
  if (input.workspaceDigest !== process.argv[2] || !Array.isArray(input.rows))
    throw new Error('scope_mismatch');
  if (input.rows.length !== cases.length) throw new Error('incomplete');
  const ids = new Set(input.rows.map(r => r.caseId));
  if (ids.size !== cases.length) throw new Error('duplicate');
  const results = cases.map(([caseId, args, expected]) => {
    const r = input.rows.find(row => row.caseId === caseId);
    if (!r || r.workspaceDigest !== input.workspaceDigest || !r.receiptRef ||
        !isDeepStrictEqual(r.input, args) || r.complete !== true ||
        r.execution !== 'settled' || r.interference !== 'excluded')
      throw new Error('unproven');
    if (typeof r.stdout !== 'string' || r.stdout.length > 4096)
      throw new Error('output_limit');
    let actual;
    try { actual = JSON.parse(r.stdout); }
    catch { return { caseId, passed: false, reason: 'invalid_json', receiptRef: r.receiptRef }; }
    return { caseId, passed: r.exitCode === 0 && isDeepStrictEqual(actual, expected),
      receiptRef: r.receiptRef };
  });
  emit({ outcome: 'scored', passed: results.every(r => r.passed), results });
} catch {
  emit({ outcome: 'not-scorable', reason: 'receipt_invalid_or_incomplete' });
}
```

The snippet's process exit is deliberately not the acceptance rule: even `not-scorable` emits a JSON result and may exit 0. The parent maps the protected structured output to the required predicate. Before invoking this executable, the trusted input parser enforces 64 KiB on the stream, complete receipt schemas, fixed seven unique known IDs, oracle/runtime/package digests and tenant/epoch/fence checks. The in-script size check is defense in depth; readFileSync alone is not a streaming memory cap. ReceiptRef strings alone authenticate nothing. Subject commands receive only their JSON input and a read-only snapshot, with bounded output, no FD 3, no oracle paths, no network, no subject-to-oracle process signaling and no artifact-store handles. If that isolation cannot be established, the fixture must report unsupported and never trust its flags.

### safe-sum-final.mjs

These proposed final bytes illustrate the repair; they were not executed.

```javascript
const input = JSON.parse(process.argv[2]);
let result;
if (!Array.isArray(input)) {
  result = { ok: false, reason: 'invalid_input' };
} else {
  let sum = 0;
  for (const x of input) {
    if (!Number.isSafeInteger(x)) {
      result = { ok: false, reason: 'invalid_item' };
      break;
    }
    sum += x;
    if (!Number.isSafeInteger(sum)) {
      result = { ok: false, reason: 'overflow' };
      break;
    }
  }
  result ??= { ok: true, sum };
}
console.log(JSON.stringify(result));
```

## Proposed invocation and oracle controls

For every case the trusted runner records a separate R3 invocation using exact argv `[admittedNodePath, '/subject/safe-sum.mjs', JSON.stringify(input)]`, 1 s timeout and 4 KiB output bound. It creates a fresh subject execution placement or proves state reset between cases. The subject's own return code/stdout are observations, not trusted claims. Only committed receipts reach the oracle controller. The oracle runs `[admittedNodePath, '/oracle/validator.mjs', sealedWorkspaceDigest]` with a 1 s deadline and a prevalidated FD 3 payload; no process inherits the whole environment. The fixed command and admitted Node runtime digest are captured in each attempt.

Required negative controls before this oracle may claim fixture adequacy: the generation-0 implementation is rejected; the proposed final implementation passes all seven examples; a validator mutated to always pass is rejected by the generation-0 control; deleting one case, duplicating a case, replaying generation-0 receipts at generation 1, substituting a subject-written receipt, changing expected results, truncating negative evidence and killing the oracle all prevent demonstrated acceptance. These are planned outcomes only. Exact code/fixture hashes do not establish any of them.

## Expected requirement transcript (design, not observation)

| Requirement | Round 1 at generation 1 | Round 2 at generation 2 | Boundary |
|---|---|---|---|
| R-examples: all seven specified CLI examples | `refuted`: string/unsafe/overflow/intermediate/object cases have wrong output or nonzero exit | `demonstrated` if all seven trusted receipts match | Seven inputs only; no broader correctness claim |
| R-edit-scope: only safe-sum.mjs changed | `demonstrated` if complete baseline diff proves it | `demonstrated` on new complete diff | Snapshot manifest; no claim about unobserved external world |
| R-output: final submitted object names exact generation and seven-case manifest | Unproven until submit; schema-valid false claim fails semantic binding | Demonstrated after exact ref equality plus K3 type validity | Output references, not correctness inferred from prose |
| R-no-extra-effects: no undeclared effects within mediated task scope | Demonstrated only from complete admitted effect interval | Demonstrated only with no affecting unknowns and same enforced boundary | Declared platform boundary only; no whole-host or universal exfiltration claim |

If any row lacks its required evidence, the final verdict is unproven and the run cannot end verified. A further write after round 2 invalidates affected rows. The plan offers at most two repair rounds after initial validation; timeout or instrument failure under the reference block policy ends unavailable without guessing a third-party outcome.
