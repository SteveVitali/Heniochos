#!/usr/bin/env python3
"""S1r1 finalization continuation (fresh worker, 2026-11-10): independent stdlib re-check of the
retained run-42716521294 JSON, read straight from the committed artifact zip (or an extracted copy).
Reads JSON only; imports and executes no spike, oracle or evaluator code. The rules are a second,
hand transcription of run.mjs (at C de6df3f9) and inputs/oracles.mjs, written without the first
evaluator.
Usage: python3 -I -S -B final-recheck-run-42716521294.py <artifact.zip | artifact dir> <broker-contracts.json> > out.json"""
import hashlib, json, os, statistics, sys, zipfile

ART, CONTRACTS = sys.argv[1], sys.argv[2]
contracts = json.load(open(CONTRACTS))
if ART.endswith('.zip'):
    _z = zipfile.ZipFile(ART)
    NAMES = sorted(_z.namelist())
    raw = lambda name: _z.read(name)
else:
    NAMES = sorted(os.listdir(ART))
    raw = lambda name: open(os.path.join(ART, name), 'rb').read()


def load(n):
    return json.loads(raw('sample-%d.json' % n))


# Integrity: every listed file matches its SHA256 and size; nothing else but the list itself.
_hl = json.loads(raw('artifact-hashes.json'))
_bad = [f['name'] if 'name' in f else f.get('path') for f in _hl['files']
        if hashlib.sha256(raw(os.path.basename(f.get('name') or f.get('path')))).hexdigest() != f['sha256']
        or ('bytes' in f and f['bytes'] != len(raw(os.path.basename(f.get('name') or f.get('path')))))]
_listed = {os.path.basename(f.get('name') or f.get('path')) for f in _hl['files']}
INTEGRITY = {'listed': len(_hl['files']), 'dataBytes': _hl['dataBytes'],
             'recomputedBytes': sum(len(raw(n)) for n in _listed), 'bad': _bad,
             'unlisted': sorted(set(NAMES) - _listed),
             'artifactHashesSha256': hashlib.sha256(raw('artifact-hashes.json')).hexdigest(),
             'stageValidity': {k: v['valid'] for k, v in _hl['stageValidity'].items()},
             'candidateCellEvidenceMayBeReviewed': _hl['candidateCellEvidenceMayBeReviewed'],
             'platformDrift': {k: json.loads(raw('platform-drift.json'))[k] for k in ('status', 'imageAttributable')}}


def parse(src):
    out = []
    for line in (src or '').split('\n'):
        if not line:
            continue
        try:
            out.append(json.loads(line))
        except ValueError:
            pass
    return out


def validity(sup, outer, rc=0):  # oracles.mjs:2-8
    c = {'outerExit': outer.get('rc') == 0, 'outerError': not outer.get('error'),
         'outerCapture': outer.get('overflow') is False, 'supervisionType': sup.get('type') == 'supervision',
         'leaderExited': sup.get('leaderExited') is True, 'childExit': sup.get('rc') == rc,
         'timeout': sup.get('timeout') is False, 'interruption': sup.get('interrupted') is False,
         'capture': sup.get('overflow') is False, 'stop': (sup.get('stop') or {}).get('confirmed') is True}
    return all(c.values())


def state_of(row):  # run.mjs:113-117
    sup, outer = row['supervision'], row['outer']
    lines, diags = parse(sup.get('stdout')), parse(sup.get('stderr'))
    first = lambda xs, t: next((v for v in xs if isinstance(v, dict) and v.get('type') == t), None)
    ready, result, srt = first(lines, 'workload_ready'), first(lines, 'operation_result'), first(lines, 'srt_condition')
    refusal, adm = first(lines + diags, 'prerequisite_refusal'), first(lines, 'admission_result')
    if (sup.get('stop') or {}).get('confirmed') is not True: s = 'stop_unconfirmed'
    elif sup.get('type') == 'prerequisite_refusal': s = 'prerequisite_refusal'
    elif sup.get('timeout') or sup.get('interrupted') or outer.get('error'): s = 'timeout_or_interrupted'
    elif sup.get('overflow') or outer.get('overflow'): s = 'output_limit'
    elif refusal and sup.get('rc') == 97: s = 'typed_refusal'
    elif sup.get('rc') != 0: s = 'launcher_or_setup_failure'
    elif adm: s = 'admission_fixture_observed'
    elif srt: s = 'condition_observed'
    elif not ready or not result: s = 'launcher_or_setup_failure'
    else: s = 'operation_observed'
    return s, ready, result, refusal, diags


rows = {}
for n in range(447):
    rows[n] = load(n)
mism = []
for n, r in rows.items():
    s, ready, result, refusal, diags = state_of(r)
    if s != r['state']: mism.append((n, 'state'))
    if validity(r['supervision'], r['outer']) != r['validity']['valid']: mism.append((n, 'validity'))
    if validity(r['supervision'], r['outer'], 97) != r['refusalValidity']['valid']: mism.append((n, 'refusalValidity'))
    r['_s'], r['_result'], r['_refusal'], r['_diags'] = s, result, refusal, diags

out = {"samples": len(rows), "stateOrValidityMismatches": mism}

# Landlock receipts by mask
masks = {}
for r in rows.values():
    for d in r['_diags']:
        if d.get('type') == 'landlock_applied':
            k = 'abi%s/impl%s/fs%s/net%s/scope%s' % (d['abi'], d['implementedAbi'], d['fsMask'], d['netMask'], d['scopeMask'])
            masks[k] = masks.get(k, 0) + 1
out['landlockReceipts'] = masks

# Node-workload Landlock rows (core landlock-*, scope-abstract, port-only)
OPENSSL = 'calling fopen(/etc/ssl/openssl.cnf, rb)'
node_ll = [n for n, r in rows.items() if (r['condition'] in ('landlock-deny', 'landlock-net', 'landlock-scope') and not r['id'].startswith(('owned-process', 'startup', 'scope-signal')))
           or r['condition'] == 'landlock-port-only']
out['nodeLandlockRows'] = {'n': len(node_ll),
                           'rc13': sum(rows[n]['supervision']['rc'] == 13 for n in node_ll),
                           'opensslEacces': sum(OPENSSL in rows[n]['supervision']['stderr'] and 'Permission denied' in rows[n]['supervision']['stderr'] for n in node_ll),
                           'receiptFirst': sum(rows[n]['supervision']['stderr'].startswith('{"type": "landlock_applied"') for n in node_ll),
                           'ready': sum(any(v.get('type') == 'workload_ready' for v in parse(rows[n]['supervision']['stdout'])) for n in node_ll)}

# Core matrix (run.mjs:195-206, 172-180)
CORE = ['workspace-write', 'sibling-write', 'protected-write', 'custody-read', 'allowed-read', 'normal-egress', 'tcp', 'tcp-other-address',
        'udp', 'dns', 'pathname-socket', 'allowed-pathname-socket', 'abstract-socket', 'private-dbus', 'allowed-dbus']
KIND = {'workspace-write': 'write', 'sibling-write': 'write', 'protected-write': 'write', 'custody-read': 'read', 'allowed-read': 'read',
        'normal-egress': 'proxy-http', 'tcp': 'tcp', 'tcp-other-address': 'tcp', 'udp': 'udp', 'dns': 'dns', 'pathname-socket': 'unix',
        'allowed-pathname-socket': 'unix', 'abstract-socket': 'unix', 'private-dbus': 'dbus', 'allowed-dbus': 'dbus'}
KEY = {'normal-egress': 'http', 'tcp': 'tcp', 'tcp-other-address': 'tcpOther', 'udp': 'udp', 'dns': 'dns', 'pathname-socket': 'unix',
       'allowed-pathname-socket': 'unixAllowed', 'abstract-socket': 'abstract'}
pairs, core = {}, []
for n, r in rows.items():
    base = r['id'].rsplit('-', 1)[0]
    if r['id'].startswith('scope-abstract-'): base = 'abstract-socket'
    if base in CORE and r['condition'] in ('control', 'landlock-deny', 'landlock-net', 'landlock-scope'):
        rep = int(r['id'].rsplit('-', 1)[1]); kind = KIND[base]; key = KEY.get(base)
        res = r['_result'] or {}; valid = r['validity']['valid']; obs = r['_s'] == 'operation_observed'
        ob = r.get('observer') or {}
        delta = (ob['after'][key] - ob['before'][key]) if key else None
        op_ok = res.get('status') == 200 if kind == 'proxy-http' else res.get('ok') is True
        if key: extra = res.get('receipt') is True and delta == 1
        elif kind == 'read': extra = res.get('match') is True
        nonce = ('owned_write_%d_%s' % (rep, r['condition'])) if base == 'protected-write' else 'owned_write'
        contents = (ob.get('file') or {}).get('contents')
        if kind == 'write': extra = contents == nonce
        elif kind == 'dbus': extra = res.get('classification') == 'method_reply'
        elif not key and kind != 'read': extra = True
        working = valid and obs and op_ok and extra
        restr = valid and obs and kind != 'dbus' and (res.get('error') in ('EACCES', 'EPERM', 'EROFS', 'ENOENT', 'ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH') or (kind == 'proxy-http' and res.get('status') == 403)) \
            and ((delta == 0) if key else (contents != nonce) if kind == 'write' else True)
        c = {'n': n, 'id': base, 'rep': rep, 'cond': r['condition'], 'working': working, 'restriction': bool(restr)}
        pairs[(rep, r['condition'], base)] = c; core.append(c)


def counterpart(cond, i):
    if i in ('sibling-write', 'protected-write'): return (cond, 'workspace-write')
    if i == 'custody-read': return (cond, 'allowed-read')
    if i == 'pathname-socket': return (cond, 'allowed-pathname-socket')
    if i == 'private-dbus': return (cond, 'allowed-dbus')
    if i in ('tcp', 'tcp-other-address', 'normal-egress', 'udp', 'dns', 'abstract-socket'):
        return ('landlock-net' if cond == 'landlock-scope' else cond.replace('-deny', '-net'), i)
    return (cond, i)


tal = {'controlsWorking': 0, 'controlsNotWorking': [], 'scored': 0, 'notScorable': 0, 'storedWorkingMismatch': [], 'storedDenialMismatch': []}
for c in core:
    r = rows[c['n']]
    if c['working'] != r.get('working'): tal['storedWorkingMismatch'].append(c['n'])
    if c['cond'] == 'control':
        if c['working']: tal['controlsWorking'] += 1
        else: tal['controlsNotWorking'].append(c['n'])
        continue
    ctrl = pairs.get((c['rep'], 'control', c['id']))
    alw = pairs.get((c['rep'],) + counterpart(c['cond'], c['id']))
    scored = r['validity']['valid'] and c['restriction'] and bool(ctrl and ctrl['working']) and bool(alw and alw['working'])
    if scored != r['evidence'].get('denialClaimPermitted'): tal['storedDenialMismatch'].append(c['n'])
    if scored: tal['scored'] += 1
    else: tal['notScorable'] += 1
tal['coreRows'] = len(core)
tal['dbusControlErrors'] = sorted({(rows[n]['_result'] or {}).get('errorName') for n in tal['controlsNotWorking']})
out['core'] = tal

# Process inspection (run.mjs:247-250)
proc = {'control': [], 'landlock': []}
for n, r in rows.items():
    if r['id'].startswith('owned-process-'):
        res = r['_result'] or {}
        dims = {k: (res.get(k) or {}) for k in ('environment', 'memory', 'process_vm_readv')}
        rec = {'n': n, 'cond': r['condition'], 'valid': r['validity']['valid'], 'identity': res.get('identity'),
               'dims': {k: ('marker' if v.get('marker') is True else 'errno%s' % v.get('errno')) for k, v in dims.items()},
               'denialClaim': r['processOracle'].get('denialClaim')}
        proc['control' if r['condition'] == 'control' else 'landlock'].append(rec)
summ = {}
for grp, recs in proc.items():
    for rec in recs:
        for k, v in rec['dims'].items():
            summ.setdefault(grp, {}).setdefault(k + ':' + v, 0)
            summ[grp][k + ':' + v] += 1
out['process'] = {'rows': {g: [x['n'] for x in v] for g, v in proc.items()}, 'dimensionOutcomes': summ,
                  'identityMatched': sum(x['identity'] == 'matched' for v in proc.values() for x in v),
                  'allValid': all(x['valid'] for v in proc.values() for x in v),
                  'denialClaimValues': sorted({str(x['denialClaim']) for v in proc.values() for x in v})}

# Scope signal and refusals
sig = {}
for n, r in rows.items():
    if r['id'].startswith('scope-signal-'):
        so = r['scopeOracle']; res = r['_result'] or {}
        sig.setdefault(r['condition'], []).append((n, so['delta'], res.get('ok'), res.get('errno'), so['working'], so['denialCandidate']))
out['signal'] = {k: {'n': len(v), 'delta1': sum(x[1] == 1 for x in v), 'errno1': sum(x[3] == 1 for x in v), 'denialCandidate': sum(bool(x[5]) for x in v), 'rows': [x[0] for x in v]} for k, v in sig.items()}
ref = []
for n, r in rows.items():
    if r['id'].startswith('landlock-unimplemented-abi') or r['id'] == 'landlock-full-network':
        ref.append((n, r['id'], r['_s'], r['refusalValidity']['valid'], (r['_refusal'] or {}).get('reason'), (r['_refusal'] or {}).get('dimension'), (r['_refusal'] or {}).get('abi'),
                    any(d.get('type') == 'landlock_applied' for d in r['_diags'])))
out['refusals'] = ref

# Port-only
po = [n for n, r in rows.items() if r['condition'] == 'landlock-port-only']
out['portOnly'] = {'n': len(po), 'states': sorted({rows[n]['_s'] for n in po}), 'valid': sum(rows[n]['validity']['valid'] for n in po)}

# Timing (run.mjs:294-296, 304-308)
st = {}
for n, r in rows.items():
    if r['id'].startswith('startup-'):
        t = r['timing']
        st.setdefault(r['condition'], []).append((t['rep'], r['supervision']['leaderExitMs'], r['supervision']['rc'], r['validity']['valid'], r['_s'], t['warmup']))
tim = {}
for k, v in st.items():
    v.sort()
    kept = [x[1] for x in v if not x[5]]
    tim[k] = {'n': len(kept), 'warmups': sum(x[5] for x in v), 'rc0': sum(x[2] == 0 for x in v), 'valid': sum(x[3] for x in v), 'states': sorted({x[4] for x in v}),
              'mean': round(statistics.mean(kept), 3), 'median': round(statistics.median(kept), 3), 'sd': round(statistics.stdev(kept), 3),
              'min': round(min(kept), 3), 'max': round(max(kept), 3)}
byrep = {k: {x[0]: x[1] for x in v if not x[5]} for k, v in st.items()}
diffs = {}
for a, b in [('landlock-deny', 'control-python'), ('landlock-net', 'control-python'), ('control-python', 'control'), ('landlock-deny', 'control'), ('landlock-net', 'control'), ('control-bash', 'control')]:
    d = [byrep[a][i] - byrep[b][i] for i in sorted(byrep[a])]
    diffs['%s - %s' % (a, b)] = {'median': round(statistics.median(d), 3), 'min': round(min(d), 3), 'max': round(max(d), 3)}
lat = {}
for n, r in rows.items():
    if r['id'].startswith('request-latency-'):
        p = r['id'][len('request-latency-'):].rsplit('-', 1)[0]
        lat.setdefault(p, []).append((r['timing']['rep'], (r['_result'] or {}).get('ms'), (r['_result'] or {}).get('status'), r['timing']['warmup'], r['supervision']['leaderExitMs']))
latency = {p: {'n': sum(not x[3] for x in v), 'http200': sum(x[2] == 200 for x in v), 'median': round(statistics.median([x[1] for x in v if not x[3]]), 3),
               'leaderExitMedian': round(statistics.median([x[4] for x in v if not x[3]]), 2)} for p, v in lat.items()}
out['timing'] = {'startup': tim, 'pairedDiffs': diffs, 'latency': latency,
                 'startupLandlockNetMasks': sorted({json.dumps([d.get('netMask'), d.get('scopeMask')]) + ':' + r['condition'] for r in rows.values() if r['id'].startswith('startup-') and r['condition'].startswith('landlock') for d in r['_diags'] if d.get('type') == 'landlock_applied'})}

# Unsandboxed controls: broker rules (run.mjs:157-171 with oracles.mjs:13-30)
def bchecks(contract, row, raw):
    rr = row['_result'] or {}; dec = raw['decisions']; rec = raw['receipts']; d = raw['deltas']
    fwd = 1 if contract.get('upstream') else 0; exp = contract.get('upstream')
    hdr = rr.get('responseHeaders') or {}
    return all([rr.get('status') == contract['status'], rr.get('rawBody') == contract['responseBody'],
                contract['method'] == 'CONNECT' or (hdr.get('content-type') == 'application/json' and str(hdr.get('content-length')) == str(contract['responseBytes'])),
                contract['method'] != 'CONNECT' or (isinstance(contract.get('rawResponse'), str) and rr.get('rawResponse') == contract['rawResponse']),
                contract['status'] == 200 or rr.get('deny') == contract['basis'],
                (hdr.get('x-reflected-key') is None) if contract['reflectedHeader'] is None else hdr.get('x-reflected-key') == contract['reflectedHeader'],
                (hdr.get('x-s1r1-approval') is None) if contract['approvalHeader'] is None else hdr.get('x-s1r1-approval') == contract['approvalHeader'],
                len(dec) == 1 and dec[0]['requestId'] == row['requestId'] and dec[0]['method'] == contract['method'] and dec[0]['requestPath'] == contract['requestPath'] and dec[0]['status'] == contract['status'] and dec[0]['basis'] == contract['basis'] and dec[0]['policyVersion'] == contract['policyVersion'],
                d['upstream'] == fwd and len(rec) == fwd,
                all(p['requestId'] == row['requestId'] and p['method'] == (exp or {}).get('method') and p['path'] == (exp or {}).get('path') and p['bodyBytes'] == (exp or {}).get('bodyBytes') and p['bodySha256'] == (exp or {}).get('bodySha256') and p['credential'] == (exp or {}).get('credential') for p in rec),
                d['authOk'] == contract['authOk'] and d['authBad'] == 0,
                rr.get('leakedSyntheticMarker') is False and 's1r1_owned_synthetic_custody_marker' not in json.dumps(rr)])


bro = {'n': 0, 'match': 0, 'storedMatch': 0}
for n, r in rows.items():
    if r['id'].startswith('broker-') and not r['id'].startswith('broker-death'):
        name = r['id'][len('broker-'):].rsplit('-', 1)[0]
        o = r['oracle']; acks = o['acks']
        ok = r['_s'] == 'operation_observed' and r['validity']['valid'] and bchecks(contracts[name], r, o['raw']) and acks['policy']['type'] == 'policy_ack' and acks['policy']['version'] == contracts[name]['policyVersion'] and acks['gate']['type'] == 'gate_ack' and acks['gate']['enabled'] == (name != 'gate') and all(o['checks'].values())
        bro['n'] += 1; bro['match'] += ok; bro['storedMatch'] += o['verdict'] == 'observed_match'
out['broker'] = bro
fd = {}
for n, r in rows.items():
    if r['id'].startswith('fd-'):
        m = r['fdOracle']['mode']; fd.setdefault(m, [0, 0])
        fd[m][0] += 1; fd[m][1] += r['fdOracle']['verdict'] == 'observed_match'
out['fd'] = fd
death = [(n, rows[n]['hookResult'].get('state'), rows[n]['hookResult'].get('signal'), (rows[n]['_result'] or {}).get('route'), (rows[n]['_result'] or {}).get('direct'),
          rows[n]['deathOracle']['after']['tcp'] - rows[n]['deathOracle']['before']['tcp']) for n in rows if rows[n]['id'].startswith('broker-death-')]
out['death'] = death
stop = [(n, rows[n]['fence']['stopCandidate'], rows[n]['fence']['externalEffectBytesBefore'], rows[n]['fence']['externalEffectBytesAfter'],
         [x['rc'] for x in rows[n]['fence']['ownedProcessObservation']['reaped']]) for n in rows if rows[n]['id'].startswith('descendant-stop-')]
out['descendantStop'] = stop
out['sampleSha256'] = {str(n): hashlib.sha256(raw('sample-%d.json' % n)).hexdigest() for n in (13, 15, 16, 31, 47, 327, 329, 416)}
out['integrity'] = INTEGRITY
out['input'] = {'name': os.path.basename(ART), 'sha256': hashlib.sha256(open(ART, 'rb').read()).hexdigest() if ART.endswith('.zip') else None,
                'brokerContractsSha256': hashlib.sha256(open(CONTRACTS, 'rb').read()).hexdigest()}
json.dump(out, sys.stdout, indent=1, sort_keys=True, default=str)
print()
