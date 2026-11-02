#!/usr/bin/env python3
"""PHASE1 ONLY: fixed provider-substrate metadata, no artifact adoption or probes."""
import hashlib,json,os,pathlib,platform,re,signal,stat,subprocess,sys,time
ROOT=pathlib.Path(__file__).resolve().parent
if sys.platform!='linux' or os.environ.get('S1R1_SCOPE')!='inventory-approved':raise SystemExit(97)
if os.environ.get('S1R1_RUN_ATTEMPT')!='1' or os.environ.get('S1R1_BRANCH')!='refs/heads/codex/spike-s1r1-inventory':raise SystemExit(97)
SOURCE=os.environ.get('S1R1_SOURCE_COMMIT','')
if not re.fullmatch('[0-9a-f]{40}',SOURCE) or SOURCE!=os.environ.get('S1R1_CHECKED_OUT_SHA'):raise SystemExit(97)
if not (sys.flags.isolated and sys.flags.no_site and sys.flags.dont_write_bytecode):raise SystemExit(97)
# Final C must contain no out path. Refuse seeded/symlinked outputs before any write.
OUT=ROOT/'out'
if OUT.exists() or OUT.is_symlink():raise SystemExit(97)
OUT.mkdir()
START=time.monotonic();DEADLINE=150;MAX_CAPTURE=16384;MAX_ARTIFACT=1048576
READ_BYTES=0;MAX_READ=536870912
FACTS={}
class InventoryLimit(RuntimeError):pass
def bounded_read(stream,size):
    global READ_BYTES
    if time.monotonic()-START>DEADLINE:raise InventoryLimit('inventory_deadline')
    remaining=MAX_READ-READ_BYTES
    if size>remaining:raise InventoryLimit('inventory_read_bound')
    # No content read can ask for more than the remaining cumulative allowance.
    data=stream.read(size);READ_BYTES+=len(data)
    return data
def read_bytes(path,limit):
    with open(path,'rb',buffering=0) as f:return bounded_read(f,limit)
HOME=OUT/'inventory-home';HOME.mkdir(exist_ok=True)
ENV={'PATH':'/usr/bin:/bin','LANG':'C','LC_ALL':'C','HOME':str(HOME)}
FILES=['/usr/bin/python3','/usr/bin/gcc','/usr/bin/ld','/usr/bin/as','/usr/bin/dpkg-deb','/usr/bin/dpkg-query','/usr/bin/ldd','/usr/bin/dbus-daemon','/usr/bin/dbus-send','/usr/bin/bwrap','/usr/bin/socat','/usr/bin/rg','/bin/bash','/bin/sh','/bin/true']
PACKAGES=['python3-minimal','python3.12-minimal','libpython3.12-stdlib','gcc','gcc-13','gcc-13-base','cpp-13','libgcc-13-dev','binutils','binutils-x86-64-linux-gnu','libc6','libc6-dev','linux-libc-dev','libcap2','libselinux1','libssl3t64','libwrap0','libgcc-s1','libpcre2-8-0','dbus','dbus-bin','dbus-daemon','libdbus-1-3','bash','dash','coreutils','dpkg','bubblewrap','socat','ripgrep']
COMMANDS=[['/usr/bin/dpkg-query','-W','-f=${binary:Package}\t${Version}\t${Architecture}\n',*PACKAGES],
 ['/usr/bin/gcc','--version'],['/usr/bin/ld','--version'],['/usr/bin/as','--version'],
 ['/usr/bin/python3','-I','-S','-B','--version'],['/usr/bin/dbus-daemon','--version'],['/usr/bin/dpkg-deb','--version']]
COMPILER_LOOKUPS=['-print-prog-name=cc1','-print-prog-name=collect2','-print-prog-name=as','-print-prog-name=ld',
 '-print-file-name=include','-print-file-name=include-fixed','-print-file-name=crtbegin.o','-print-file-name=crtend.o',
 '-print-file-name=libgcc.a','-print-file-name=libgcc_s.so','-print-file-name=libc.so','-print-file-name=crt1.o',
 '-print-file-name=crti.o','-print-file-name=crtn.o']
PACKAGE_MANIFESTS=['libc6-dev','linux-libc-dev','libgcc-13-dev','gcc-13','cpp-13','binutils-x86-64-linux-gnu']
FACT_PATHS=['/etc/os-release','/proc/sys/kernel/unprivileged_userns_clone','/proc/sys/kernel/apparmor_restrict_unprivileged_userns','/proc/sys/user/max_user_namespaces','/proc/sys/kernel/yama/ptrace_scope','/sys/module/apparmor/parameters/enabled','/sys/kernel/security/lsm']
def read(path):
    try:
        return read_bytes(path,8192).decode(errors='replace')
    except OSError as e:return {'unavailable':e.errno}
def identity(path):
    p=pathlib.Path(path);real=p.resolve()
    if not str(real).startswith(('/usr/bin/','/usr/lib/','/usr/libexec/','/usr/include/','/lib/','/lib64/','/bin/')):return {'path':path,'refused':'outside_system_path_allowlist'}
    try:
        info=real.stat();size=info.st_size
        if not stat.S_ISREG(info.st_mode):return {'path':path,'refused':'not_regular_file'}
        if size>67108864:return {'path':path,'refused':'file_size'}
        if size>MAX_READ-READ_BYTES:raise InventoryLimit('inventory_read_bound')
        h=hashlib.sha256();count=0
        with open(real,'rb',buffering=0) as f:
            while count<size:
                chunk=bounded_read(f,min(1048576,size-count))
                if not chunk:raise InventoryLimit('file_changed_during_hash')
                count+=len(chunk);h.update(chunk)
            after=os.fstat(f.fileno())
            if (after.st_size,after.st_mtime_ns,after.st_ino)!=(size,info.st_mtime_ns,info.st_ino):raise InventoryLimit('file_changed_during_hash')
        return {'path':path,'resolved':str(real),'bytes':size,'sha256':h.hexdigest(),'mode':oct(real.stat().st_mode&0o7777)}
    except OSError as e:return {'path':path,'unavailable':e.errno}
def command(argv):
    if time.monotonic()-START>DEADLINE:raise InventoryLimit('inventory_deadline')
    # Capture uses two fixed files with a hard rlimit; no unbounded communicate buffer.
    stdout=OUT/'inventory-command.stdout';stderr=OUT/'inventory-command.stderr'
    import resource
    def limits():
        os.setsid();resource.setrlimit(resource.RLIMIT_FSIZE,(MAX_CAPTURE,MAX_CAPTURE));resource.setrlimit(resource.RLIMIT_CORE,(0,0))
    try:
        with open(stdout,'wb') as out,open(stderr,'wb') as err:
            p=subprocess.Popen(argv,env=ENV,stdin=subprocess.DEVNULL,stdout=out,stderr=err,preexec_fn=limits)
            try:rc=p.wait(timeout=3);state='returned'
            except subprocess.TimeoutExpired:
                # Signal only the created group; waiting for its leader does not prove tree stop.
                os.killpg(p.pid,signal.SIGKILL);rc=p.wait(timeout=2);state='timeout'
        result={'argv':argv,'state':state,'rc':rc,'stdout':read_bytes(stdout,MAX_CAPTURE).decode(errors='replace'),'stderr':read_bytes(stderr,MAX_CAPTURE).decode(errors='replace'),
          'stopEvidence':'leader_exit_observed_group_signal_only_descendants_unconfirmed' if state=='timeout' else 'leader_exit_observed_no_process_tree_claim'}
        if stdout.stat().st_size>=MAX_CAPTURE or stderr.stat().st_size>=MAX_CAPTURE:result['capture']='limit_reached_not_complete'
        return result
    except (OSError,subprocess.SubprocessError) as e:return {'argv':argv,'state':'unavailable','error':type(e).__name__}
    finally:
        stdout.unlink(missing_ok=True);stderr.unlink(missing_ok=True)
def main():
    facts=FACTS
    facts.update({'scope':'inventory_only_no_adoption','recordedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),
      'kernel':platform.release(),'architecture':platform.machine(),'uid':os.getuid(),'gid':os.getgid(),
      'identity':{k:os.environ.get(k) for k in ['S1R1_IMAGE_VERSION','S1R1_IMAGE_OS','S1R1_RUN_ID','S1R1_RUN_ATTEMPT','S1R1_COMMIT','S1R1_SOURCE_COMMIT']},
      'facts':{},'files':[],'commands':[],'compilerInternals':[],'headerAndCompilerPackageTrees':[],'libraries':[]})
    for path in FACT_PATHS:facts['facts'][path]=read(path)
    for path in FILES:facts['files'].append(identity(path))
    status=read('/proc/self/status')
    facts['selfStatus']=[s for s in status.splitlines() if s.startswith(('Uid:','Gid:','Cap','NoNewPrivs:','Seccomp:'))] if isinstance(status,str) else status
    facts['namespaces']={name:os.readlink('/proc/self/ns/'+name) for name in ['user','mnt','pid','net','ipc']}
    for argv in COMMANDS:facts['commands'].append(command(argv))
    internals=set()
    for option in COMPILER_LOOKUPS:
        row=command(['/usr/bin/gcc',option]);facts['commands'].append(row)
        candidate=row.get('stdout','').strip()
        if row.get('state')=='returned' and row.get('rc')==0 and 'capture' not in row and candidate.startswith(('/usr/lib/','/usr/bin/','/lib/')) and '\n' not in candidate:
            resolved=pathlib.Path(candidate).resolve()
            if str(resolved).startswith(('/usr/lib/','/usr/bin/','/lib/')) and resolved.is_file():internals.add(str(resolved))
    for path in sorted(internals):facts['compilerInternals'].append(identity(path))
    if internals:facts['commands'].append(command(['/usr/bin/dpkg-query','-S',*sorted(internals)]))
    for package in PACKAGE_MANIFESTS:
        row=command(['/usr/bin/dpkg-query','--control-path',package,'md5sums']);facts['commands'].append(row)
        candidate=row.get('stdout','').strip()
        allowed={f'/var/lib/dpkg/info/{package}{suffix}.md5sums' for suffix in ['',':amd64']}
        tree={'package':package,'state':'incomplete','selectedFileCount':0,'missingCount':0,'missing':[],
          'provenance':'installed metadata only; authenticated package archive comparison remains required'}
        facts['headerAndCompilerPackageTrees'].append(tree)
        if row.get('state')!='returned' or row.get('rc')!=0 or 'capture' in row or candidate not in allowed:
            tree['reason']='control_path_unavailable_or_not_allowlisted';continue
        path=pathlib.Path(candidate)
        if path.is_symlink() or str(path.resolve())!=candidate:
            tree['reason']='control_path_symlink_refused';continue
        try:
            data=read_bytes(path,262145)
            if len(data)>262144:raise InventoryLimit('package_manifest_bound')
            tree['installedManifestPath']=candidate;tree['installedManifestSha256']=hashlib.sha256(data).hexdigest()
            entries=[];selected=0
            try:
                for line in data.decode().splitlines():
                    relative=line.split(None,1)[1]
                    if not relative.startswith(('usr/include/','usr/lib/gcc/','usr/bin/','usr/lib/x86_64-linux-gnu/')):continue
                    if '..' in pathlib.PurePosixPath(relative).parts:raise InventoryLimit('package_manifest_path')
                    if selected>=4096:raise InventoryLimit('package_file_count')
                    selected+=1
                    r=identity('/'+relative)
                    if 'sha256' in r:entries.append(relative+' '+r['sha256'])
                    else:
                        tree['missingCount']+=1
                        if len(tree['missing'])<32:tree['missing'].append(r)
                    tree['selectedFileCount']=len(entries)
            finally:
                tree['selectedContentTreeSha256']=hashlib.sha256(('\n'.join(sorted(entries))+'\n').encode()).hexdigest()
            tree['state']='complete' if not tree['missingCount'] else 'partial_missing_files'
        except OSError as e:tree['unavailable']=e.errno
    # Linker inspection only of the fixed provider executables above; never downloaded files.
    libs=set()
    for path in FILES+sorted(internals):
        if not pathlib.Path(path).exists():continue
        row=command(['/usr/bin/ldd',path]);facts['commands'].append(row)
        for library in re.findall(r'(?:=>\s+|^\s*)(/(?:usr/lib|lib|lib64)/[^\s()]+)',row.get('stdout',''),re.M):libs.add(library)
    if len(libs)>128:raise InventoryLimit('library_inventory_bound')
    for path in sorted(libs):facts['libraries'].append(identity(path))
    facts['sourceSha256']=hashlib.sha256(read_bytes(__file__,65536)).hexdigest()
    facts['notQualified']=['publication ages','authenticated package archive correspondence including compiler/header tree digests','action runtime patch/bundle closure','future adopted artifacts']
    facts['actionRuntimeEvidence']='Use GitHub provider setup/run receipt and exact actions/runner release source externally; this script does not scan runner homes, ancestor process environments or arbitrary PIDs. If that evidence is insufficient, phase2 remains unqualified.'
    print(json.dumps({'scope':'inventory_only','files':len(facts['files']),'libraries':len(libs),'commands':len(facts['commands']),'adoptedArtifacts':0,'probes':0}))
def persist(reason):
    if not reason and any(row.get('state')!='returned' or row.get('rc')!=0 or 'capture' in row for row in FACTS.get('commands',[])):reason='metadata_command_incomplete'
    if not reason and any(row.get('state')!='complete' for row in FACTS.get('headerAndCompilerPackageTrees',[])):reason='package_tree_incomplete'
    facts=FACTS;facts['readBytes']=READ_BYTES;facts['state']='incomplete' if reason else 'inventory_returned_not_qualification'
    facts.setdefault('notQualified',['publication ages','authenticated package archive correspondence including compiler/header tree digests','action runtime patch/bundle closure','future adopted artifacts'])
    if reason:facts['incompleteReason']=reason
    facts['artifactOmittedRows']={}
    encode=lambda:(json.dumps(facts,indent=2)+'\n').encode()
    data=encode()
    # Retain accumulated facts on failure. If necessary, trim late rows explicitly.
    for key in ['commands','libraries','compilerInternals','headerAndCompilerPackageTrees','files']:
        rows=facts.get(key,[])
        while len(data)>MAX_ARTIFACT-4096 and rows:
            rows.pop();facts['artifactOmittedRows'][key]=facts['artifactOmittedRows'].get(key,0)+1
            facts['state']='incomplete';reason=reason or 'artifact_bound';facts['incompleteReason']=reason;data=encode()
    if len(data)>MAX_ARTIFACT-4096:raise InventoryLimit('artifact_metadata_bound')
    digest=(json.dumps({'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data)})+'\n').encode()
    incomplete=(json.dumps({'state':'incomplete','reason':reason,'partialInventoryRetained':True})+'\n').encode() if reason else b''
    if len(data)+len(digest)+len(incomplete)>MAX_ARTIFACT:raise InventoryLimit('artifact_receipt_bound')
    (OUT/'inventory.json').write_bytes(data);(OUT/'inventory-hash.json').write_bytes(digest)
    if incomplete:(OUT/'inventory-incomplete.json').write_bytes(incomplete)
    return bool(reason)
reason=None
try:main()
except InventoryLimit as e:reason=str(e)
except (OSError,ValueError,IndexError) as e:reason=type(e).__name__
raise SystemExit(97 if persist(reason) else 0)
