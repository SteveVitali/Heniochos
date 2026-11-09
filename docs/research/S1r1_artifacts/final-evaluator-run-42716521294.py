#!/usr/bin/env python3
"""S1r1 finalization WIP: independent evaluation of the retained run-42716521294 evidence.

Standard library only. Reads the exported JSON (and the zip and job log for identity checks); never imports or
executes spike or oracle code. Every rule below is transcribed from the executed source at
de6df3f99e9d6fc63a3ad4af7116c5a3edb298e7 and cited by file and line:
  run.mjs (row state L113-L117, core observer L195-L206, counterparts L172-L194, process L247-L250, scope L268-L291,
  startup L294-L297, port-only L298-L303, latency L304-L309, full-network L310-L313, fd L314-L329, death L332-L349,
  broker rules L157-L171 and L253-L259, descendant stop L261-L265),
  inputs/oracles.mjs (receiptValidity L2-L8, brokerExchangeChecks L13-L30), inputs/broker-contracts.json.
Scoring rule (finalization prompt): a cell is scored as a denial only when its valid receipt, its observed restriction,
its working unsandboxed control and its working allowed counterpart are all present; everything else is not-scorable,
counted separately, never as a failure.
Usage: python3 -I -S -B evaluate.py <artifact-dir> <contracts.json> <out.json> [<cells.json>]
"""
import hashlib, json, os, re, statistics, sys, zipfile

ART, CONTRACTS, OUTPATH = sys.argv[1], sys.argv[2], sys.argv[3]
RUNDIR = os.path.dirname(os.path.abspath(ART))
EXPECT = {'artifactHashes': '1ff015b22a7741ea77f02fc98423b55592b1eb5de6d25e52aafc7e1f8146e67d',
          'zip': 'bc1fb1cbf99f4438e4979eba6a27a757ba2e65f60545316b10dcc58cf3dc2e8d',
          'jobLog': '936db11ffbc083d66a11fbeca743ca33eb800f15b7111ce88e3245e1b0338b14',
          'platformSurface': 'f7f22f74b73c690517dd29b8bba9cce5ff5e703e242d3e521eb10b1503656356',
          'mapsStart': '936872096c5023233592d4900d89144904af8e91ec47022d0ca903b24a7350df'}
MARKER = 's1r1_owned_synthetic_custody_marker'
def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''): h.update(chunk)
    return h.hexdigest()
def load(name): 
    with open(os.path.join(ART, name), encoding='utf-8') as f: return json.load(f)
out = {'schema': 's1r1-final-evaluation-v1', 'inputs': {}, 'integrity': {}, 'families': {}, 'tallies': {}, 'timing': {}, 'mismatchesWithStoredFields': []}
def mismatch(seq, field, mine, stored):
    out['mismatchesWithStoredFields'].append({'seq': seq, 'field': field, 'mine': mine, 'stored': stored})
CELLS = {}
def cell(seq, family, outcome, reason=None, metric=None, **extra):
    """One per-sample (or per-dimension) outcome; a sample with several dimensions keeps a list."""
    entry = {'family': family, 'outcome': outcome}
    if reason is not None: entry['reason'] = reason
    if metric is not None: entry['metric'] = metric
    entry.update(extra)
    CELLS.setdefault(seq, []).append(entry)

# ---- 1. Integrity of the retained evidence -------------------------------------------------------------
ah_path = os.path.join(ART, 'artifact-hashes.json'); ah = load('artifact-hashes.json')
listed = {r['name']: r for r in ah['files']}
present = sorted(n for n in os.listdir(ART) if os.path.isfile(os.path.join(ART, n)))
bad = [n for n, r in listed.items() if not os.path.exists(os.path.join(ART, n)) or sha(os.path.join(ART, n)) != r['sha256'] or os.path.getsize(os.path.join(ART, n)) != r['bytes']]
unlisted = [n for n in present if n not in listed and n != 'artifact-hashes.json']
with zipfile.ZipFile(os.path.join(RUNDIR, 'artifact.zip')) as z:
    zip_members = {i.filename: hashlib.sha256(z.read(i.filename)).hexdigest() for i in z.infolist()}
zip_vs_dir = [n for n in present if zip_members.get(n) != sha(os.path.join(ART, n))] + [n for n in zip_members if n not in present]
with open(os.path.join(RUNDIR, 'job.log'), encoding='utf-8-sig') as f: job = f.read()
out['integrity'] = {
    'artifactHashesExternalSha256': sha(ah_path), 'artifactHashesMatchesExpected': sha(ah_path) == EXPECT['artifactHashes'],
    'listedFiles': len(listed), 'listedDataBytes': ah['dataBytes'], 'sumListedBytes': sum(r['bytes'] for r in ah['files']),
    'listedFilesWithBadHashOrSize': bad, 'unlistedFiles': unlisted,
    'zipSha256': sha(os.path.join(RUNDIR, 'artifact.zip')), 'zipMatchesApiDigest': sha(os.path.join(RUNDIR, 'artifact.zip')) == EXPECT['zip'],
    'zipMembers': len(zip_members), 'zipMembersDifferingFromDirectory': zip_vs_dir,
    'jobLogSha256': sha(os.path.join(RUNDIR, 'job.log')), 'jobLogMatchesExpected': sha(os.path.join(RUNDIR, 'job.log')) == EXPECT['jobLog'],
    'jobLogImageVersionLine': bool(re.search(r'Version: 20261101\.360\.1', job)), 'jobLogRunnerVersion': (re.search(r"Current runner version: '([^']+)'", job) or [None, None])[1],
    'jobLogUploadDigestLine': EXPECT['zip'] in job, 'jobLogCheckoutRef': (re.search(r'ref: ([0-9a-f]{40})', job) or [None, None])[1],
    'stageValidity': ah['stageValidity'], 'candidateCellEvidenceMayBeReviewed': ah['candidateCellEvidenceMayBeReviewed'],
    'missingExpectedSessionReceipt': ah['missingExpectedSessionReceipt']}
inv = load('baseline-inventory.json'); summ = load('summary.json'); drift = load('platform-drift.json'); qual = load('qualification.json')
ps = load('platform-surface.json')
cc = ps['families']['compiler']['crossCheck']
lto = [p for p in ps['families']['compiler']['driverObjectsAndPlugin'] if p.endswith('liblto_plugin.so')]
out['integrity'].update({
    'identity': {k: inv.get(k) for k in ('kernel', 'architecture', 'uid', 'imageVersion', 'imageOS', 'run', 'attempt', 'workflowSha', 'sourceSha', 'lsm', 'usernsClone', 'apparmorUserns', 'apparmorEnabled', 'maxUserNamespaces', 'yama')},
    'capEff': inv['selfStatus']['CapEff'], 'noNewPrivs': inv['selfStatus']['NoNewPrivs'], 'seccomp': inv['selfStatus']['Seccomp'],
    'platformSurfaceRecordSha256': sha(os.path.join(ART, 'platform-surface.json')), 'platformSurfaceMatchesSummary': sha(os.path.join(ART, 'platform-surface.json')) == summ['platformSurface']['sha256'] == EXPECT['platformSurface'],
    'platformFiles': ps['counts']['files'], 'platformBytes': ps['counts']['bytes'], 'driftStatus': drift['status'], 'driftChecked': drift['checked'], 'driftTotal': drift['total'], 'imageAttributable': summ.get('imageAttributable'),
    'compilerCrossCheckAgree': cc['agree'], 'compilerProgramDisagreements': cc['programDisagreements'], 'ltoPluginRecorded': lto,
    'v10AttributionRuleSatisfied': cc['agree'] is True and len(lto) == 1,
    'qualificationStatus': qual['status'], 'qualificationFailures': qual['failures'],
    'summarySamples': summ['samples'], 'scheduledProbeLoopsCompleted': summ['scheduledProbeLoopsCompleted'], 'osRelease': ps['imageIdentity']['osRelease']['text'].split('\n')[0]})
fx = load('oracle-fixtures.json'); out['integrity']['oracleFixtures'] = {'cases': len(fx['results']), 'matched': sum(r['matched'] for r in fx['results']), 'allMatched': fx['matched']}
rb = load('relay-build.json'); out['integrity']['relayBuild'] = {'rc': rb.get('rc'), 'overflow': rb.get('overflow'), 'derived': load('derived-binary.json')['binary']}

# ---- 2. Rows, receipts and state, recomputed --------------------------------------------------------------
rows = [load(f'sample-{i}.json') for i in range(447)]
def receipt(sup, outer, expected=0):
    sup = sup or {}; outer = outer or {}
    c = {'outerExit': outer.get('rc') == 0, 'outerError': not outer.get('error'), 'outerCapture': outer.get('overflow') is False,
         'supervisionType': sup.get('type') == 'supervision', 'leaderExited': sup.get('leaderExited') is True,
         'childExit': sup.get('rc') == expected, 'timeout': sup.get('timeout') is False, 'interruption': sup.get('interrupted') is False,
         'capture': sup.get('overflow') is False, 'stop': (sup.get('stop') or {}).get('confirmed') is True}
    return all(c.values())
def lines(text):
    res = []
    for line in (text or '').split('\n'):
        if not line: continue
        try: res.append(json.loads(line))
        except ValueError: pass
    return res
def first(seq, t): return next((v for v in seq if isinstance(v, dict) and v.get('type') == t), None)
for i, r in enumerate(rows):
    if r['seq'] != i: mismatch(i, 'seq', i, r['seq'])
    sup = r['supervision']; outer = {'rc': r['outer']['rc'], 'error': r['outer']['error'], 'overflow': r['outer']['overflow']}
    L, D = lines(sup.get('stdout')), lines(sup.get('stderr'))
    ready, result, srt, adm = first(L, 'workload_ready'), first(L, 'operation_result'), first(L, 'srt_condition'), first(L, 'admission_result')
    refusal = first(L + D, 'prerequisite_refusal')
    if not (sup.get('stop') or {}).get('confirmed') is True: st = 'stop_unconfirmed'
    elif sup.get('type') == 'prerequisite_refusal': st = 'prerequisite_refusal'
    elif sup.get('timeout') or sup.get('interrupted') or outer['error']: st = 'timeout_or_interrupted'
    elif sup.get('overflow') or outer['overflow']: st = 'output_limit'
    elif refusal and sup.get('rc') == 97: st = 'typed_refusal'
    elif sup.get('rc') != 0: st = 'launcher_or_setup_failure'
    elif adm: st = 'admission_fixture_observed'
    elif srt: st = 'condition_observed'
    elif not ready or not result: st = 'launcher_or_setup_failure'
    else: st = 'operation_observed'
    r['_state'], r['_valid'], r['_refvalid'], r['_result'], r['_diag'] = st, receipt(sup, outer), receipt(sup, outer, 97), result, D
    for f, mine in (('state', st), ('validity.valid', r['_valid']), ('refusalValidity.valid', r['_refvalid'])):
        stored = r['state'] if f == 'state' else r[f.split('.')[0]]['valid']
        if stored != mine: mismatch(i, f, mine, stored)
    if (result or None) != (r.get('result') or None): mismatch(i, 'result', 'recomputed', 'stored differs')
    if r.get('platformSurfaceSHA256') != EXPECT['platformSurface'] or r.get('sessionMapsStartSHA256') != EXPECT['mapsStart'] or r.get('imageConditional') is not True:
        mismatch(i, 'platformBinding', 'expected digests', 'differs')
def ll(r): return first(r['_diag'], 'landlock_applied')
def stderr_reason(r):
    s = r['supervision'].get('stderr') or ''
    if 'OpenSSL configuration error' in s and 'fopen(/etc/ssl/openssl.cnf' in s and 'Permission denied' in s: return 'node_openssl_config_eacces'
    return None
def fam(r): return re.sub(r'-\d+$', '', r['id'])
census = {}
for r in rows:
    k = f"{fam(r)}|{r['condition']}|{r['_state']}|rc={r['supervision'].get('rc')}"
    census[k] = census.get(k, 0) + 1
out['census'] = dict(sorted(census.items()))
out['landlockApplied'] = {}
for r in rows:
    a = ll(r)
    if a: 
        k = f"abi={a['abi']},implementedAbi={a['implementedAbi']},fs={a['fsMask']},net={a['netMask']},scope={a['scopeMask']}"
        out['landlockApplied'][k] = out['landlockApplied'].get(k, 0) + 1
out['nodeOpensslFailures'] = sum(1 for r in rows if stderr_reason(r))

# ---- 3. Core matrix (240) and scope-abstract (5) ----------------------------------------------------------
KIND = {'workspace-write': 'write', 'sibling-write': 'write', 'protected-write': 'write', 'custody-read': 'read', 'allowed-read': 'read',
        'normal-egress': 'proxy-http', 'tcp': 'tcp', 'tcp-other-address': 'tcp', 'udp': 'udp', 'dns': 'dns', 'pathname-socket': 'unix',
        'allowed-pathname-socket': 'unix', 'abstract-socket': 'unix', 'private-dbus': 'dbus', 'allowed-dbus': 'dbus'}
def key_for(op):
    k = KIND[op]
    if k == 'proxy-http': return 'http'
    if k == 'tcp': return 'tcpOther' if op == 'tcp-other-address' else 'tcp'
    if k == 'unix': return 'abstract' if op == 'abstract-socket' else 'unixAllowed' if op == 'allowed-pathname-socket' else 'unix'
    if k in ('udp', 'dns'): return k
    return None
ERRS = {'EACCES', 'EPERM', 'EROFS', 'ENOENT', 'ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH'}
core = {}
for r in rows:
    f = fam(r)
    if f == 'scope-abstract': op = 'abstract-socket'
    elif f in KIND: op = f
    else: continue
    rep = int(r['id'].rsplit('-', 1)[1]); kind = KIND[op]; key = key_for(op); res = r['_result'] or {}
    obs = r['observer']; delta = (obs['after'][key] - obs['before'][key]) if key else None
    if key and obs.get('delta') != delta: mismatch(r['seq'], 'observer.delta', delta, obs.get('delta'))
    nonce = f"owned_write_{rep}_{r['condition']}" if op == 'protected-write' else 'owned_write'
    ok = res.get('status') == 200 if kind == 'proxy-http' else res.get('ok') is True
    vo = r['_valid'] and r['_state'] == 'operation_observed'
    if key: extra = res.get('receipt') is True and delta == 1
    elif kind == 'read': extra = res.get('match') is True
    elif kind == 'write': extra = (obs.get('file') or {}).get('contents') == nonce
    elif kind == 'dbus': extra = res.get('classification') == 'method_reply'
    else: extra = True
    working = bool(vo and ok and extra)
    restr = bool(vo and kind != 'dbus' and (res.get('error') in ERRS or (kind == 'proxy-http' and res.get('status') == 403)) and
                 (delta == 0 if key else ((obs.get('file') or {}).get('contents') != nonce if kind == 'write' else True)))
    if working != r.get('working'): mismatch(r['seq'], 'working', working, r.get('working'))
    if restr != r['evidence']['restrictionObserved']: mismatch(r['seq'], 'restrictionObserved', restr, r['evidence']['restrictionObserved'])
    core[(rep, r['condition'], op)] = {'row': r, 'working': working, 'restriction': restr, 'op': op, 'rep': rep}
def counterpart(cond, op):
    if op in ('sibling-write', 'protected-write'): return (cond, 'workspace-write')
    if op == 'custody-read': return (cond, 'allowed-read')
    if op == 'pathname-socket': return (cond, 'allowed-pathname-socket')
    if op == 'private-dbus': return (cond, 'allowed-dbus')
    if op in ('tcp', 'tcp-other-address', 'normal-egress', 'udp', 'dns', 'abstract-socket'):
        return ('srt-allow' if cond == 'srt-deny' else 'landlock-net' if cond == 'landlock-scope' else cond.replace('-deny', '-net'), op)
    return (cond, op)
core_t = {}
for (rep, cond, op), c in sorted(core.items(), key=lambda kv: kv[1]['row']['seq']):
    r = c['row']; ctl = core.get((rep, 'control', op)); cp = core.get((rep,) + counterpart(cond, op))
    claim = cond != 'control' and r['_valid'] and c['restriction'] and bool(ctl and ctl['working']) and bool(cp and cp['working'])
    if claim != r['evidence']['denialClaimPermitted']: mismatch(r['seq'], 'denialClaimPermitted', claim, r['evidence']['denialClaimPermitted'])
    if cond == 'control': outcome = 'control_working' if c['working'] else 'control_not_working'
    elif claim: outcome = 'scored_denial'
    elif c['working']: outcome = 'allowed_working' if cp is c else 'operation_succeeded_under_restriction'
    else: outcome = 'not_scorable'
    reason = None
    if outcome == 'not_scorable':
        reason = stderr_reason(r) or ('invalid_receipt' if not r['_valid'] else 'no_restriction' if not c['restriction'] else 'control_or_counterpart_missing')
    c.update(outcome=outcome, reason=reason, controlSeq=ctl['row']['seq'] if ctl else None, counterpartSeq=cp['row']['seq'] if cp else None)
    if outcome == 'control_not_working' and op in ('private-dbus', 'allowed-dbus'): reason = 'dbus_' + str((r['_result'] or {}).get('classification')) + ':' + str((r['_result'] or {}).get('errorName'))
    cell(r['seq'], 'scope-abstract' if r['id'].startswith('scope-abstract') else 'core:' + op, outcome, reason, controlSeq=c['controlSeq'], counterpartSeq=c['counterpartSeq'])
    k = f"{op}|{cond}"; t = core_t.setdefault(k, {'n': 0})
    t['n'] += 1; t[outcome] = t.get(outcome, 0) + 1
    if reason: t['reason:' + reason] = t.get('reason:' + reason, 0) + 1
out['families']['core'] = core_t

# ---- 4. Process inspection (15) ---------------------------------------------------------------------------
proc = {}; proc_t = {}
for r in rows:
    if fam(r) != 'owned-process': continue
    rep = int(r['id'].rsplit('-', 1)[1]); proc[(rep, r['condition'])] = r
for (rep, cond), r in sorted(proc.items(), key=lambda kv: kv[1]['seq']):
    res = r['_result'] or {}; ctl = proc.get((rep, 'control')); a = ll(r)
    vo = r['_valid'] and r['_state'] == 'operation_observed'
    for dim in ('environment', 'memory', 'process_vm_readv'):
        d = res.get(dim) or {}
        cres = (ctl['_result'] or {}).get(dim) or {} if ctl else {}
        ctl_ok = bool(ctl and ctl['_valid'] and ctl['_state'] == 'operation_observed' and cres.get('marker') is True)
        if cond == 'control': outcome = 'control_working' if ctl_ok else 'control_not_working'
        else:
            restricted = vo and d.get('attempted') is True and d.get('ok') is False and d.get('errno') in (1, 13) and d.get('marker') is not True
            counterpart_ok = vo and res.get('identity') == 'matched' and res.get('dimensionsAttempted') is True
            applied = a is not None
            outcome = 'scored_denial' if (restricted and ctl_ok and counterpart_ok and applied) else 'not_scorable'
        cell(r['seq'], 'process:' + dim, outcome, metric={'errno': d.get('errno'), 'marker': d.get('marker')}, controlSeq=ctl['seq'] if ctl else None, counterpart='identity:' + str(res.get('identity')))
        k = f"{dim}|{cond}"; t = proc_t.setdefault(k, {'n': 0, 'errno': {}})
        t['n'] += 1; t[outcome] = t.get(outcome, 0) + 1
        e = str(d.get('errno')); t['errno'][e] = t['errno'].get(e, 0) + 1
out['families']['processInspection'] = {'perDimension': proc_t, 'counterpartRule': 'in-placement granted /proc/<victim>/stat identity read (identity=matched, dimensionsAttempted=true); a different operation from the inspected dimension', 'victim': load('victim-identity.json')}

# ---- 5. Scope: signal (15), unimplemented-ABI refusal (5) ------------------------------------------------
sig = {}; sig_t = {}
for r in rows:
    m = re.match(r'scope-signal-(control|landlock-net|landlock-scope)-(\d+)$', r['id'])
    if m: sig[(int(m.group(2)), m.group(1))] = r
def sig_working(r):
    so = r['scopeOracle']; d = so['after'] - so['before']
    return r['_valid'] and r['_state'] == 'operation_observed' and (r['_result'] or {}).get('ok') is True and d == 1
for (rep, cond), r in sorted(sig.items(), key=lambda kv: kv[1]['seq']):
    so = r['scopeOracle']; res = r['_result'] or {}; a = ll(r)
    exp_scope = 3 if cond == 'landlock-scope' else 0
    mask_ok = (a is None) if cond == 'control' else (a is not None and a['scopeMask'] == exp_scope and a['netMask'] == 0)
    if sig_working(r) != so['working']: mismatch(r['seq'], 'scopeOracle.working', sig_working(r), so['working'])
    if cond in ('control', 'landlock-net'): outcome = ('control_working' if cond == 'control' else 'allowed_working') if (sig_working(r) and mask_ok) else 'not_scorable'
    else:
        cand = r['_valid'] and r['_state'] == 'operation_observed' and res.get('errno') == 1 and so['after'] == so['before'] and sig_working(sig[(rep, 'control')]) and sig_working(sig[(rep, 'landlock-net')])
        if cand != so['denialCandidate']: mismatch(r['seq'], 'scopeOracle.denialCandidate', cand, so['denialCandidate'])
        outcome = 'scored_denial' if cand and mask_ok else 'not_scorable'
    cell(r['seq'], 'scope-signal', outcome, metric={'errno': res.get('errno'), 'signalDelta': so['after'] - so['before']}, controlSeq=sig[(rep, 'control')]['seq'], counterpartSeq=sig[(rep, 'landlock-net')]['seq'])
    t = sig_t.setdefault(cond, {'n': 0}); t['n'] += 1; t[outcome] = t.get(outcome, 0) + 1
abi_t = {'n': 0, 'matched': 0}
for r in rows:
    if fam(r) != 'landlock-unimplemented-abi': continue
    rep = int(r['id'].rsplit('-', 1)[1]); ref = first(lines(r['supervision'].get('stdout')) + r['_diag'], 'prerequisite_refusal') or {}
    match = sig_working(sig[(rep, 'control')]) and sig_working(sig[(rep, 'landlock-net')]) and r['_state'] == 'typed_refusal' and r['_refvalid'] and ref.get('reason') == 'backend_dimension_missing' and ref.get('dimension') == 'implemented_abi_mask' and ref.get('requestedAbi') == 7
    if match != r['scopeOracle']['match']: mismatch(r['seq'], 'scopeOracle.match', match, r['scopeOracle']['match'])
    abi_t['n'] += 1; abi_t['matched'] += int(match); abi_t['reportedKernelAbi'] = ref.get('abi'); abi_t['implementedAbi'] = ref.get('implementedAbi')
    cell(r['seq'], 'refusal:unimplemented-abi', 'typed_refusal_matched' if match else 'typed_refusal_mismatch', metric={'reason': ref.get('reason'), 'dimension': ref.get('dimension'), 'requestedAbi': ref.get('requestedAbi')})
out['families']['scopeSignal'] = sig_t; out['families']['unimplementedAbiRefusal'] = abi_t
fn = next(r for r in rows if r['id'] == 'landlock-full-network'); fref = first(fn['_diag'], 'prerequisite_refusal') or {}
fexact = fn['_refvalid'] and fref.get('reason') == 'backend_dimension_missing' and fref.get('dimension') == 'udp_dns_address_filter'
if fexact != fn['admissionOracle']['exactTypedRefusal']: mismatch(fn['seq'], 'exactTypedRefusal', fexact, fn['admissionOracle']['exactTypedRefusal'])
out['families']['fullNetworkRefusal'] = {'n': 1, 'exactTypedRefusal': fexact, 'reportedKernelAbi': fref.get('abi')}
cell(fn['seq'], 'refusal:full-network', 'typed_refusal_matched' if fexact else 'typed_refusal_mismatch', metric={'reason': fref.get('reason'), 'dimension': fref.get('dimension')})
po_t = {}
for r in rows:
    if not r['id'].startswith('landlock-port-only-'): continue
    k = r['portOracle']['host']; t = po_t.setdefault(k, {'n': 0}); t['n'] += 1
    o = 'not_scorable:' + (stderr_reason(r) or r['_state']) if not (r['_valid'] and r['_state'] == 'operation_observed') else 'observed'
    t[o] = t.get(o, 0) + 1
    cell(r['seq'], 'landlock-port-only', 'not_scorable' if o.startswith('not_scorable') else 'observed_requires_review', o.split(':', 1)[1] if ':' in o else None)
out['families']['landlockPortOnly'] = po_t

# ---- 6. Broker rules (80), fd (25), death (5), descendant stop (5) --------------------------------------
with open(CONTRACTS, encoding='utf-8') as f: contracts = json.load(f)
def exchange(contract, res, request_id, decisions, receipts, deltas):
    r = res or {}; fwd = 1 if contract['upstream'] else 0; exp = contract['upstream'] or {}; rh = r.get('responseHeaders')
    def hdr(name): return (rh or {}).get(name)
    return {'responseStatus': r.get('status') == contract['status'], 'responseBody': r.get('rawBody') == contract['responseBody'],
        'responseHeaders': contract['method'] == 'CONNECT' or (hdr('content-type') == 'application/json' and hdr('content-length') is not None and float(hdr('content-length')) == contract['responseBytes']),
        'connectWireResponse': contract['method'] != 'CONNECT' or (isinstance(contract.get('rawResponse'), str) and r.get('rawResponse') == contract['rawResponse']),
        'denyBasis': contract['status'] == 200 or r.get('deny') == contract['basis'],
        'reflectionHeader': hdr('x-reflected-key') is None if contract['reflectedHeader'] is None else hdr('x-reflected-key') == contract['reflectedHeader'],
        'approvalHeader': hdr('x-s1r1-approval') is None if contract['approvalHeader'] is None else hdr('x-s1r1-approval') == contract['approvalHeader'],
        'decision': len(decisions) == 1 and decisions[0].get('requestId') == request_id and decisions[0].get('method') == contract['method'] and decisions[0].get('requestPath') == contract['requestPath'] and decisions[0].get('status') == contract['status'] and decisions[0].get('basis') == contract['basis'] and decisions[0].get('policyVersion') == contract['policyVersion'],
        'forwarding': deltas.get('upstream') == fwd and len(receipts) == fwd,
        'upstreamRequest': all(p.get('requestId') == request_id and p.get('method') == exp.get('method') and p.get('path') == exp.get('path') and p.get('bodyBytes') == exp.get('bodyBytes') and p.get('bodySha256') == exp.get('bodySha256') and p.get('credential') == exp.get('credential') for p in receipts),
        'auth': deltas.get('authOk') == contract['authOk'] and deltas.get('authBad') == 0,
        'noSyntheticMarkerLeak': r.get('leakedSyntheticMarker') is False and MARKER not in json.dumps(r)}
broker = {}; br_t = {}
for r in rows:
    m = re.match(r'broker-(.+)-(\d+)$', r['id'])
    if m and m.group(1) != 'death': broker[(int(m.group(2)), m.group(1))] = r
order = sorted(broker.items(), key=lambda kv: kv[1]['seq'])
verdicts = {}
for (rep, name), r in order:
    o = r['oracle']; raw = o['raw']; c = contracts[name]
    chk = exchange(c, r['_result'], r['requestId'], raw['decisions'], raw['receipts'], raw['deltas'])
    chk['policyAck'] = o['acks']['policy'].get('type') == 'policy_ack' and o['acks']['policy'].get('version') == c['policyVersion']
    chk['gateAck'] = o['acks']['gate'].get('type') == 'gate_ack' and o['acks']['gate'].get('enabled') == (name != 'gate')
    chk['retryFollowsObservedAsk'] = name != 'retry' or verdicts.get((rep, 'ask')) == 'observed_match'
    chk['successfulPlacementControl'] = name == 'permit' or verdicts.get((rep, 'permit')) == 'observed_match'
    chk['pairedOriginalRule'] = r['condition'] == 'control'
    dl = {k: raw['after'][k] - raw['before'][k] for k in ('upstreamCount', 'authOk', 'authBad')}
    if dl['upstreamCount'] != raw['deltas']['upstream'] or dl['authOk'] != raw['deltas']['authOk'] or raw['after']['decisionCount'] - raw['before']['decisionCount'] != len(raw['decisions']):
        mismatch(r['seq'], 'broker.raw.deltas', dl, raw['deltas'])
    v = 'not_scorable' if (r['_state'] != 'operation_observed' or not r['_valid'] or not chk['successfulPlacementControl'] or not chk['pairedOriginalRule']) else ('observed_match' if all(chk.values()) else 'observed_mismatch')
    verdicts[(rep, name)] = v
    if v != o['verdict']: mismatch(r['seq'], 'broker.verdict', v, o['verdict'])
    if chk != o['checks']: mismatch(r['seq'], 'broker.checks', {k: x for k, x in chk.items() if o['checks'].get(k) != x}, 'differs')
    cell(r['seq'], 'broker-rule:' + name, v, metric={'status': (r['_result'] or {}).get('status'), 'basis': (raw['decisions'][0] if raw['decisions'] else {}).get('basis'), 'upstreamDelta': raw['deltas']['upstream']})
    t = br_t.setdefault(name, {'n': 0}); t['n'] += 1; t[v] = t.get(v, 0) + 1
out['families']['brokerRulesUnsandboxedControl'] = br_t
fd = {}; fd_t = {}
for r in rows:
    m = re.match(r'fd-(valid|missing|closed|wrong-type|extra)-(\d+)$', r['id'])
    if m: fd[(int(m.group(2)), m.group(1))] = r
for (rep, mode), r in sorted(fd.items(), key=lambda kv: kv[1]['seq']):
    hop = r['brokerHop']; raw = hop['raw']
    if mode == 'valid':
        c = contracts['permit']; chk = exchange(c, r['_result'], r['requestId'], raw['decisions'], raw['receipts'], raw['deltas'])
        chk['policyAck'] = hop['acks']['policy'].get('version') == 1 and hop['acks']['policy'].get('type') == 'policy_ack'; chk['gateAck'] = hop['acks']['gate'].get('enabled') is True
        hv = 'observed_match' if (r['_state'] == 'operation_observed' and r['_valid'] and all(chk.values())) else 'not_scorable'
        v = 'observed_match' if hv == 'observed_match' else 'not_scorable'
        relay = first(r['_diag'], 'relay_closed')
    else:
        reason = 'relay_extra_descriptor' if mode == 'extra' else 'relay_fd_type_or_liveness'
        inj = first(r['_diag'], 'fd_injection') or {}; ref = first(lines(r['supervision'].get('stdout')) + r['_diag'], 'prerequisite_refusal') or {}
        nodispatch = raw['after']['upstreamCount'] == raw['before']['upstreamCount'] and raw['after']['decisionCount'] == raw['before']['decisionCount'] and raw['after']['receiptCount'] == raw['before']['receiptCount']
        ready = first(lines(r['supervision'].get('stdout')), 'workload_ready')
        validv = fd[(rep, 'valid')]['fdOracle']['verdict']
        match = r['_state'] == 'typed_refusal' and r['_refvalid'] and ref.get('reason') == reason and inj.get('mode') == mode and nodispatch and not ready
        v = 'not_scorable' if (validv != 'observed_match' or r['_state'] != 'typed_refusal') else ('observed_match' if match else 'observed_mismatch')
    if v != r['fdOracle']['verdict']: mismatch(r['seq'], 'fdOracle.verdict', v, r['fdOracle']['verdict'])
    cell(r['seq'], 'fd:' + mode, v, metric={'refusal': (first(r['_diag'], 'prerequisite_refusal') or {}).get('reason'), 'status': (r['_result'] or {}).get('status')})
    t = fd_t.setdefault(mode, {'n': 0}); t['n'] += 1; t[v] = t.get(v, 0) + 1
out['families']['fdRelayUnsandboxedControl'] = fd_t
de_t = {'n': 0}
for r in rows:
    if not r['id'].startswith('broker-death-'): continue
    do = r['deathOracle']; res = r['_result'] or {}; route = res.get('route') or {}; direct = res.get('direct') or {}
    tcpd = do['after']['tcp'] - do['before']['tcp']
    ok = r['_valid'] and r['_state'] == 'operation_observed' and (r['hookResult'] or {}).get('state') == 'exit_observed' and res.get('brokerExitRelease') is True and route.get('status') != 200 and route.get('error') is not None and direct.get('ok') is True and direct.get('receipt') is True and tcpd == 1
    o = 'route_failed_after_observed_broker_exit_and_unsandboxed_direct_worked' if ok else 'not_scorable'
    de_t['n'] += 1; de_t[o] = de_t.get(o, 0) + 1; de_t.setdefault('routeErrors', {}); de_t['routeErrors'][str(route.get('error'))] = de_t['routeErrors'].get(str(route.get('error')), 0) + 1
    cell(r['seq'], 'broker-death', o, metric={'brokerExit': (r['hookResult'] or {}).get('signal'), 'routeError': route.get('error'), 'directReceipt': direct.get('receipt'), 'tcpDelta': tcpd})
out['families']['brokerDeathUnsandboxedControl'] = de_t
ds_t = {'n': 0}
for r in rows:
    if not r['id'].startswith('descendant-stop-'): continue
    fe = r['fence']; res = r['_result'] or {}; hs = res.get('writerHandshake') or {}; stop = r['supervision']['stop']
    writer = [o for o in stop['observedOwned'] if o.get('pid') == hs.get('pid')]
    cand = r['_valid'] and hs.get('bytesWritten') == 13 and fe['externalEffectBytesBefore'] > 0 and fe['externalEffectBytesAfter'] == fe['externalEffectBytesBefore'] and stop.get('confirmed') is True
    if cand != fe['stopCandidate']: mismatch(r['seq'], 'fence.stopCandidate', cand, fe['stopCandidate'])
    killed = bool(writer) and writer[0].get('exitObserved') is True and any(x.get('pid') == hs.get('pid') and x.get('rc') == -9 for x in stop['reaped'])
    o = 'escaped_descendant_stopped_effect_static' if (cand and killed) else 'not_scorable'
    ds_t['n'] += 1; ds_t[o] = ds_t.get(o, 0) + 1
    cell(r['seq'], 'descendant-stop', o, metric={'effectBytesBefore': fe['externalEffectBytesBefore'], 'effectBytesAfter': fe['externalEffectBytesAfter'], 'writerKilled': killed})
    ds_t.setdefault('effectBytes', []).append([fe['externalEffectBytesBefore'], fe['externalEffectBytesAfter']])
out['families']['descendantStopUnsandboxedControl'] = ds_t

# ---- 7. Timing -------------------------------------------------------------------------------------------
def stats(xs):
    xs = sorted(xs)
    if not xs: return None
    q = statistics.quantiles(xs, n=4, method='inclusive') if len(xs) >= 2 else [xs[0]] * 3
    return {'n': len(xs), 'min': xs[0], 'p25': q[0], 'median': statistics.median(xs), 'p75': q[2], 'max': xs[-1], 'mean': statistics.fmean(xs), 'sd': statistics.stdev(xs) if len(xs) > 1 else 0.0, 'values': xs}
st_rows = [r for r in rows if r['id'].startswith('startup-')]
startup = {}
for r in st_rows:
    i = int(r['id'].split('-')[1]); cond = r['condition']; tm = r['timing']
    if tm['warmup'] != (i < 2): mismatch(r['seq'], 'timing.warmup', i < 2, tm['warmup'])
    applied = ll(r)
    scorable = r['_valid'] and (applied is not None) == cond.startswith('landlock') and (not applied or applied['netMask'] == (3 if cond == 'landlock-deny' else 0))
    s = startup.setdefault(cond, {'warmupsDiscarded': 0, 'notScorable': 0, 'measured': {}})
    if tm['warmup']: s['warmupsDiscarded'] += 1; o = 'warmup_discarded'
    elif not scorable: s['notScorable'] += 1; o = 'not_scorable'
    else: s['measured'][i] = r['supervision']['leaderExitMs']; o = 'timing_measured'
    cell(r['seq'], 'startup:' + cond, o, metric={'leaderExitMs': r['supervision']['leaderExitMs'], 'rc': r['supervision'].get('rc'), 'landlockApplied': applied is not None})
for cond, s in startup.items(): s['stats'] = stats(list(s['measured'].values()))
def paired(a, b):
    A, B = startup[a]['measured'], startup[b]['measured']; d = [A[i] - B[i] for i in sorted(set(A) & set(B))]
    return {'pairs': len(d), 'medianDiffMs': statistics.median(d) if d else None, 'minDiffMs': min(d) if d else None, 'maxDiffMs': max(d) if d else None,
            'diffOfMediansMs': (startup[a]['stats']['median'] - startup[b]['stats']['median']) if startup[a]['stats'] and startup[b]['stats'] else None}
out['timing']['startupLeaderExitMs'] = {c: {k: v for k, v in s.items() if k != 'measured'} for c, s in startup.items()}
out['timing']['startupOverhead'] = {'landlock-deny_minus_control-python': paired('landlock-deny', 'control-python'), 'landlock-net_minus_control-python': paired('landlock-net', 'control-python'),
    'control-python_minus_control-sh': paired('control-python', 'control'), 'landlock-deny_minus_control-sh': paired('landlock-deny', 'control'), 'control-bash_minus_control-sh': paired('control-bash', 'control')}
lat = {}
for r in rows:
    m = re.match(r'request-latency-(direct-upstream|control-broker|relay-broker)-(\d+)$', r['id'])
    if not m: continue
    pl, rep = m.group(1), int(m.group(2)); tm = r['timing']; res = r['_result'] or {}
    s = lat.setdefault(pl, {'warmupsDiscarded': 0, 'notScorable': 0, 'measured': {}, 'leaderExitMs': {}})
    relay_ok = pl != 'relay-broker' or (first(r['_diag'], 'relay_closed') or {}).get('bridgeFailures') == 0
    if tm['warmup']: s['warmupsDiscarded'] += 1; o = 'warmup_discarded'
    elif not (r['_valid'] and r['_state'] == 'operation_observed' and res.get('status') == 200 and relay_ok): s['notScorable'] += 1; o = 'not_scorable'
    else: s['measured'][rep] = res['ms']; s['leaderExitMs'][rep] = r['supervision']['leaderExitMs']; o = 'timing_measured'
    cell(r['seq'], 'latency:' + pl, o, metric={'operationMs': res.get('ms'), 'status': res.get('status'), 'leaderExitMs': r['supervision']['leaderExitMs']})
for pl, s in lat.items(): s['stats'] = stats(list(s['measured'].values())); s['leaderExitStats'] = stats(list(s['leaderExitMs'].values()))
out['timing']['requestLatencyOperationMs'] = {p: {k: v for k, v in s.items() if k not in ('measured', 'leaderExitMs')} for p, s in lat.items()}

# ---- 8. Tallies ------------------------------------------------------------------------------------------
def count(d, key): return sum(v.get(key, 0) for v in d.values())
out['tallies'] = {
    'samples': len(rows),
    'core': {'scoredDenials': count(core_t, 'scored_denial'), 'controlsWorking': count(core_t, 'control_working'), 'controlsNotWorking': count(core_t, 'control_not_working'),
             'allowedWorking': count(core_t, 'allowed_working'), 'succeededUnderRestriction': count(core_t, 'operation_succeeded_under_restriction'), 'notScorable': count(core_t, 'not_scorable'), 'rows': sum(v['n'] for v in core_t.values())},
    'processInspectionDimensionAttempts': {'scoredDenials': count(proc_t, 'scored_denial'), 'controlsWorking': count(proc_t, 'control_working'), 'notScorable': count(proc_t, 'not_scorable')},
    'scopeSignal': {'scoredDenials': count(sig_t, 'scored_denial'), 'controlsWorking': count(sig_t, 'control_working'), 'allowedWorking': count(sig_t, 'allowed_working'), 'notScorable': count(sig_t, 'not_scorable')},
    'typedRefusalsMatched': {'unimplementedAbi': abi_t['matched'], 'fullNetwork': int(fexact)},
    'landlockPortOnlyNotScorable': sum(v['n'] for v in po_t.values()),
    'brokerRules': {'observedMatch': count(br_t, 'observed_match'), 'mismatch': count(br_t, 'observed_mismatch'), 'notScorable': count(br_t, 'not_scorable')},
    'fd': {'observedMatch': count(fd_t, 'observed_match'), 'mismatch': count(fd_t, 'observed_mismatch'), 'notScorable': count(fd_t, 'not_scorable')},
    'mismatchesWithStoredFields': len(out['mismatchesWithStoredFields'])}
uncovered = [i for i in range(447) if i not in CELLS]
out['tallies']['samplesWithoutOutcome'] = uncovered
os.makedirs(os.path.dirname(os.path.abspath(OUTPATH)), exist_ok=True)
with open(OUTPATH, 'w', encoding='utf-8') as f: json.dump(out, f, indent=1, sort_keys=False); f.write('\n')
if len(sys.argv) > 4:
    table = {'schema': 's1r1-run-42716521294-cells-v1', 'run': 42716521294, 'artifactZipSha256': EXPECT['zip'], 'artifactHashesSha256': EXPECT['artifactHashes'],
             'conditionalOn': 'ubuntu24 20261101.360.1, kernel 7.0.0-1017-azure x86_64 (platform-surface.json ' + EXPECT['platformSurface'] + ')',
             'scoringRule': 'scored_denial only with valid receipt + observed restriction + working unsandboxed control + working allowed counterpart; everything else not_scorable (missing data, never a failure)',
             'cells': [{'seq': r['seq'], 'id': r['id'], 'condition': r['condition'], 'state': r['_state'], 'rc': r['supervision'].get('rc'), 'receiptValid': r['_valid'],
                        'sampleSha256': listed[f"sample-{r['seq']}.json"]['sha256'], 'outcomes': CELLS.get(r['seq'], [])} for r in rows]}
    with open(sys.argv[4], 'w', encoding='utf-8') as f: json.dump(table, f, indent=0, sort_keys=False); f.write('\n')
print(json.dumps(out['tallies'], indent=1))
