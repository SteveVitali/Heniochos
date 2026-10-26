#!/usr/bin/env python3
"""Throwaway H3 read-only version/help gate. Prepared; execution needs review.
No daemon listener, prompt, child CLI, credential, network or dependency repair.
"""
from pathlib import Path
import argparse, hashlib, json, os, resource, selectors, signal, subprocess, time

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'out'
PACKAGE = OUT / 'admitted/package'
NODE = Path('/opt/homebrew/Cellar/node/25.2.1/bin/node')
ARCHIVE_SHA256 = 'e6e5d1b7ffd7442d16f6c0e3954bd5a69dbf81b0ae224f7fb6f3558d93be2742'
LIMIT = 1024 * 1024
STATE = {'stage': 'entry', 'childPid': None, 'parentUid': os.getuid()}

def digest(path):
    value = hashlib.sha256()
    with path.open('rb') as source:
        while chunk := source.read(65536):
            value.update(chunk)
    return value.hexdigest()

def limits():
    resource.setrlimit(resource.RLIMIT_FSIZE, (0, 0))
    resource.setrlimit(resource.RLIMIT_CPU, (10, 10))
    resource.setrlimit(resource.RLIMIT_NOFILE, (128, 128))

def run(argv, env, cwd):
    started = time.monotonic()
    STATE['stage'] = 'before_popen'
    child = subprocess.Popen(argv, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, start_new_session=True,
        preexec_fn=limits)
    STATE.update(stage='after_popen', childPid=child.pid)
    mux = selectors.DefaultSelector()
    raw = bytearray(); reason = None; captureError = None
    try:
        for pipe in (child.stdout, child.stderr):
            mux.register(pipe, selectors.EVENT_READ)
        while mux.get_map():
            if time.monotonic() - started >= 15:
                reason = 'wall_cap'; break
            for key, _ in mux.select(timeout=.05):
                data = os.read(key.fileobj.fileno(), min(65536, LIMIT + 1 - len(raw)))
                if not data:
                    mux.unregister(key.fileobj); continue
                raw.extend(data)
                if len(raw) > LIMIT:
                    reason = 'output_cap'; break
            if reason: break
    except OSError as error:
        reason = 'capture_error'; captureError = {'class': type(error).__name__, 'errno': error.errno}
    finally:
        mux.close()
    value = raw.decode('utf8', 'replace')
    classes = [label for needle, label in (
        ('ERR_MODULE_NOT_FOUND', 'missing_module'), ('Cannot find module', 'missing_module'),
        ('Operation not permitted', 'os_denied'), ('EPERM', 'os_denied'),
        ('EACCES', 'os_denied'), ('File too large', 'file_size_limit')) if needle in value]
    result = {'args': argv[-2:] if argv[-1] == '--help' else [argv[-1]],
        'childPid': child.pid, 'outputBytes': len(raw),
        'outputSha256': hashlib.sha256(raw).hexdigest(), 'outputComplete': reason is None,
        'diagnosticClasses': sorted(set(classes)), 'captureError': captureError,
        'exactVersionOutput': value.strip() == '0.25.3',
        'helpMentionsServe': 'serve' in value and '--help' in value,
        'signalErrors': [], 'exhaustiveDescendantCensus': 'not measured'}
    raw.clear()
    # Retain safe captured evidence before any signal or potential supervision failure.
    STATE['stage'] = 'captured_before_reap'
    partial = OUT / ('supervision-partial-' + str(child.pid) + '.json')
    partial.write_text(json.dumps(result, indent=2)+'\n')
    try: status = child.wait(timeout=.25)
    except subprocess.TimeoutExpired: status = None
    if status is None:
        STATE['stage'] = 'owned_child_stop'
        for label, action in [('killpg', lambda: os.killpg(child.pid, signal.SIGKILL)),
                              ('kill_owned_pid', lambda: child.kill())]:
            if child.poll() is not None: break
            try: action()
            except OSError as error:
                result['signalErrors'].append({'method': label, 'class': type(error).__name__, 'errno': error.errno})
        try: status = child.wait(timeout=2)
        except subprocess.TimeoutExpired: status = None
    if status is None: reason = 'stop_unknown'
    result.update(exit=status, reason=reason,
        ownedChildExitEstablished=status is not None,
        durationSeconds=round(time.monotonic()-started, 3))
    partial.write_text(json.dumps(result, indent=2)+'\n')
    return result

def main():
    if not (OUT/'extraction-receipt.json').is_file(): raise RuntimeError('extraction receipt absent')
    if digest(OUT/'qwen-0.25.3.tgz') != ARCHIVE_SHA256: raise RuntimeError('archive identity mismatch')
    receipt = OUT/'readonly-supervised-boot-receipt.json'
    if receipt.exists(): raise RuntimeError('no automatic repeat')
    home = OUT/'readonly-supervised-home'; workspace = OUT/'readonly-supervised-workspace'
    home.mkdir(); workspace.mkdir()
    for path in (PACKAGE, NODE, home, workspace):
        if any(char in str(path) for char in ('"', '\\', '\n')): raise RuntimeError('unsafe SBPL path')
    profile = OUT/'readonly-supervised-boot.sb'
    profile.write_text('(version 1)\n(deny default)\n'
        '(allow sysctl-read)\n(allow process-info*)\n'
        f'(allow process-exec (literal "{NODE}"))\n(deny process-fork)\n'
        '(allow file-read* (subpath "/System") (subpath "/usr") (subpath "/bin") '
        '(subpath "/sbin") (subpath "/Library/Apple") (subpath "/opt/homebrew") '
        '(subpath "/private/var/db") (subpath "/dev"))\n'
        f'(allow file-read* (subpath "{PACKAGE}") (subpath "{home}") (subpath "{workspace}"))\n'
        '(allow file-write* (literal "/dev/null"))\n(deny network*)\n')
    env = {'PATH': '/usr/bin:/bin', 'HOME': str(home), 'TMPDIR': str(home),
        'XDG_CONFIG_HOME': str(home), 'QWEN_HOME': str(home/'.qwen'),
        'QWEN_USAGE_STATISTICS_ENABLED': 'false', 'NO_COLOR': '1',
        'NODE_DISABLE_COMPILE_CACHE': '1'}
    results = []
    for args in (['--version'], ['serve', '--help']):
        item = run(['/usr/bin/sandbox-exec', '-f', str(profile), str(NODE),
            '--max-old-space-size=256', str(PACKAGE/'cli-entry.js'), *args], env, str(workspace))
        results.append(item)
        if item['exit'] != 0 or item['reason']: break
    stamp = subprocess.check_output(['/bin/date', '-u', '+%FT%TZ'], text=True).strip()
    STATE['stage'] = 'write_receipt'
    receipt.write_text(json.dumps({'recordedAt': stamp, 'mode': 'read-only-import-help',
        'scriptSha256': digest(Path(__file__)), 'entrySha256': digest(PACKAGE/'cli-entry.js'),
        'profileSha256': digest(profile), 'results': results,
        'configuredControls': {'runtimeRegularFileWrites': 'denied', 'fileSizeRlimitBytes': 0,
            'network': 'deny-all', 'processFork': 'deny', 'cpuSeconds': 10, 'wallSeconds': 15,
            'outputCaptureBytes': LIMIT + 1, 'v8OldHeapMiB': 256},
        'limitations': ['V8 old heap is not a hard total RSS quota',
            'sandbox denials are configured; no separate platform sentinel proof in this phase',
            'no exhaustive process census measured; no child CLI invocation configured',
            'import/help success is not daemon listener or actual adapter evidence'],
        'runtimeHomeWorkspaceFilesAfter': [str(p.relative_to(OUT)) for root in (home, workspace)
            for p in root.rglob('*') if p.is_file()]}, indent=2)+'\n')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--coordinator-reviewed', action='store_true', required=True)
    parser.parse_args()
    try: main()
    except Exception as error:
        failure = {'status': 'refused', 'class': type(error).__name__, 'errno': getattr(error, 'errno', None), **STATE,
            'action': 'stop; no automatic retry, writable fallback or dependency fetch'}
        print(json.dumps(failure))
        (OUT/'readonly-supervised-failure.json').write_text(json.dumps(failure, indent=2)+'\n')
        raise SystemExit(1)
