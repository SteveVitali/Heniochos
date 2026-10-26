#!/usr/bin/env python3
"""THROWAWAY H3. Prepared only. Explicit reviewed phase required; no default execution.
No paid API path. No optional dependency fetch, npm, lifecycle script, model or runtime download.
"""
from pathlib import Path, PurePosixPath
import argparse, hashlib, json, os, selectors, signal, subprocess, tarfile, time, urllib.request
ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'out'
URL = 'https://registry.npmjs.org/@qwen-code/qwen-code/-/qwen-code-0.25.3.tgz'
SHA1 = '77c5db396d69f0849f66c96c003e5f0e52c82d64'
SHA512 = 'a04425c4b4501ea20c3bfce013d095a9eb19a4903a16ba6224c0cb0bcb65e1ce4046273260fe00e447ce2bf17fe9ce8d5ee5612cb362ae5a08180fa2bea6698b'
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise RuntimeError('HTTP redirect refused before follow')
OPENER = urllib.request.build_opener(NoRedirect)
def file_digest(path, algorithm):
    value=hashlib.new(algorithm)
    with path.open('rb') as source:
        while chunk:=source.read(65536): value.update(chunk)
    return value.hexdigest()
NODE = Path('/opt/homebrew/Cellar/node/25.2.1/bin/node')
DOWNLOAD = 180 * 1024**2
EXTRACT = 200 * 1024**2
TOTAL = 400 * 1024**2
FILES = 2000
STAMP = lambda: subprocess.check_output(['/bin/date','-u','+%FT%TZ'],text=True).strip()
def record(name, value):
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT / name).write_text(json.dumps({'recordedAt':STAMP(),**value},indent=2)+'\n')
def footprint():
    return sum(p.stat().st_size for p in OUT.rglob('*') if p.is_file() and not p.is_symlink()) if OUT.exists() else 0
def download():
    # Caller authorization is external; this phase does not imply authorization for any startup/paid leg.
    OUT.mkdir(parents=True,exist_ok=True)
    target=OUT/'qwen-0.25.3.tgz'
    if target.exists(): raise RuntimeError('existing archive: inspect, do not overwrite')
    if footprint() + DOWNLOAD + EXTRACT > TOTAL: raise RuntimeError('staging budget unavailable')
    deadline=time.monotonic()+90; digest=hashlib.sha1(); strong=hashlib.sha512(); local=hashlib.sha256(); n=0
    request=urllib.request.Request(URL,headers={'User-Agent':'Heniochos-H3-admission/1'})
    try:
        with OPENER.open(request,timeout=10) as response, target.open('xb') as sink:
            if response.url != URL: raise RuntimeError('unexpected redirect')
            while True:
                if time.monotonic()>deadline: raise RuntimeError('download deadline')
                chunk=response.read(min(65536, DOWNLOAD-n+1))
                if not chunk: break
                n+=len(chunk)
                if n>DOWNLOAD: raise RuntimeError('download cap')
                digest.update(chunk);strong.update(chunk);local.update(chunk);sink.write(chunk)
        if digest.hexdigest()!=SHA1 or strong.hexdigest()!=SHA512: raise RuntimeError('registry digest mismatch')
        record('download-receipt.json',{'url':URL,'bytes':n,'sha1':digest.hexdigest(),'sha512':strong.hexdigest(),'sha256':local.hexdigest(),'verified':True})
    except Exception:
        # Retain bounded partial artifact for diagnosis; never extract failed receipt.
        record('download-failure.json',{'reason':'download_or_integrity_failure','bytes':n,'verified':False})
        raise

def extract():
    archive=OUT/'qwen-0.25.3.tgz'; target=OUT/'admitted'
    if target.exists(): raise RuntimeError('existing extraction: inspect, do not overwrite')
    if file_digest(archive,'sha1')!=SHA1 or file_digest(archive,'sha512')!=SHA512: raise RuntimeError('archive digest mismatch')
    members=[]; declared=0
    with tarfile.open(archive,'r:gz') as tf:
        for member in tf:
            name=PurePosixPath(member.name)
            if name.is_absolute() or '..' in name.parts or not name.parts or name.parts[0]!='package': raise RuntimeError('unsafe archive path')
            if not (member.isfile() or member.isdir()): raise RuntimeError('links/devices/special files refused')
            if len(members)>=FILES or member.size<0: raise RuntimeError('archive count/size refused')
            declared+=member.size
            if declared>EXTRACT or footprint()+declared>TOTAL: raise RuntimeError('extraction/staging cap')
            members.append(member)
        target.mkdir()
        actual=0
        for member in members:
            dest=target.joinpath(*PurePosixPath(member.name).parts)
            if member.isdir(): dest.mkdir(parents=True,exist_ok=True);continue
            dest.parent.mkdir(parents=True,exist_ok=True)
            source=tf.extractfile(member)
            with dest.open('xb') as sink:
                left=member.size
                while left:
                    chunk=source.read(min(65536,left))
                    if not chunk: raise RuntimeError('short archive member')
                    left-=len(chunk);actual+=len(chunk)
                    if actual>EXTRACT: raise RuntimeError('extraction cap')
                    sink.write(chunk)
            # No archive permissions or setuid bits; native members, if any, remain nonexecutable.
            dest.chmod(0o600)
    pkg=json.loads((target/'package/package.json').read_text())
    if pkg.get('name')!='@qwen-code/qwen-code' or pkg.get('version')!='0.25.3': raise RuntimeError('manifest identity mismatch')
    if pkg.get('dependencies'): raise RuntimeError('unexpected required dependencies: stop for closure review')
    if not (target/'package/cli-entry.js').is_file(): raise RuntimeError('missing entrypoint')
    record('extraction-receipt.json',{'name':pkg['name'],'version':pkg['version'],'files':len(members),'bytes':actual,'optionalPackagesInstalled':0,'installScriptsExecuted':0,'manifestSha256':hashlib.sha256((target/'package/package.json').read_bytes()).hexdigest()})

def bounded_process(argv,env,cwd,seconds=15):
    child=subprocess.Popen(argv,cwd=cwd,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,start_new_session=True)
    mux=selectors.DefaultSelector()
    for pipe in [child.stdout,child.stderr]: mux.register(pipe,selectors.EVENT_READ)
    digest=hashlib.sha256(); total=0; sample=bytearray(); deadline=time.monotonic()+seconds; reason=None
    while mux.get_map():
        if time.monotonic()>=deadline or total>1024**2:
            reason='wall_or_output_cap';break
        for key,_ in mux.select(timeout=.1):
            data=os.read(key.fileobj.fileno(),65536)
            if not data: mux.unregister(key.fileobj);continue
            total+=len(data);digest.update(data)
            if len(sample)<262144: sample.extend(data[:262144-len(sample)])
    # Scoped process group only, even after normal leader exit. Never global PID/name killing.
    try: os.killpg(child.pid,signal.SIGKILL)
    except ProcessLookupError: pass
    try: status=child.wait(timeout=3)
    except subprocess.TimeoutExpired: status=None;reason='stop_unknown'
    text=sample.decode('utf8','replace')
    classes=[label for needle,label in [('ERR_MODULE_NOT_FOUND','missing_module'),('Cannot find module','missing_module'),('Operation not permitted','os_denied'),('EPERM','os_denied'),('EACCES','os_denied') ] if needle in text]
    # Never retain raw stdout/stderr; a daemon may emit a generated local access token.
    sample.clear()
    return {'exit':status,'reason':reason,'diagnosticClasses':sorted(set(classes)),'outputBytes':total,'outputSha256':digest.hexdigest()}

def startup():
    # NOT AUTHORIZED: mutable HOME/workspace writes have no hard runtime filesystem quota.
    # TOTAL covers admitted download/extraction staging only, not runtime writes.
    package=(OUT/'admitted/package').resolve(); entry=package/'cli-entry.js'
    if not entry.exists() or not (OUT/'extraction-receipt.json').exists(): raise RuntimeError('admitted extraction absent')
    home=OUT/'startup-home';home.mkdir(exist_ok=True);workspace=OUT/'toy-workspace';workspace.mkdir(exist_ok=True)
    # Generated from constant paths; never interpolate untrusted path text into SBPL.
    for p in [package,home.resolve(),workspace.resolve(),NODE]:
        if any(c in str(p) for c in ['"','\\','\n']): raise RuntimeError('unsupported path encoding')
    profile=OUT/'startup.sb'
    profile.write_text('(version 1)\n(deny default)\n(allow process*)\n(allow sysctl-read)\n'
      '(allow file-read* (subpath "/System") (subpath "/usr") (subpath "/bin") (subpath "/sbin") (subpath "/Library/Apple") (subpath "/opt/homebrew") (subpath "/private/var/db") (subpath "/dev"))\n'
      f'(allow file-read* (subpath "{package}"))\n'
      f'(allow file-read* file-write* (subpath "{home.resolve()}") (subpath "{workspace.resolve()}"))\n'
      '(allow file-write* (literal "/dev/null"))\n(deny network*)\n')
    # No inherited env, no API values, no H2 mutations, no prompts, no login. Network deny includes loopback.
    env={'PATH':'/usr/bin:/bin','HOME':str(home.resolve()),'TMPDIR':str(home.resolve()),'XDG_CONFIG_HOME':str(home.resolve()),'QWEN_USAGE_STATISTICS_ENABLED':'false','NO_COLOR':'1'}
    results=[]
    for args in [['--version'],['serve','--help']]:
        result=bounded_process(['/usr/bin/sandbox-exec','-f',str(profile.resolve()),str(NODE),str(entry),*args],env,str(workspace.resolve()))
        results.append({'args':args,**result})
        if result['exit']!=0: break  # Missing optional helper is a retained blocker, never fetched.
    record('startup-receipt.json',{'mode':'no-model-import-and-help-only','network':'deny-all','providerCredentials':False,'prompts':0,'configuredNoChildInvocation':True,'observedChildCensus':'not measured','runtimeFilesystemQuotaEnforced':False,'results':results,'actualDaemonListeningTest':'not run; requires separately reviewed loopback control exception'})

if __name__=='__main__':
    p=argparse.ArgumentParser(description='Prepared H3 script; run only exact coordinator-approved phase.')
    p.add_argument('phase',choices=['download','extract','startup']);p.add_argument('--coordinator-reviewed',action='store_true',required=True)
    a=p.parse_args()
    try: {'download':download,'extract':extract,'startup':startup}[a.phase]()
    except Exception as exc:
        print(json.dumps({'status':'refused','class':type(exc).__name__,'action':'stop; no automatic retry or dependency fetch'}));raise SystemExit(1)
