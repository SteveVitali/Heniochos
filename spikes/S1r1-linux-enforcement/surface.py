"""V8 platform-surface recording (DECISIONS Q-44 addendum 2026-11-09). Future runner only.

Provider-preinstalled hosted-runner components are a declared platform surface. They are recorded at run
time (path, resolved path, bytes, SHA256) and never compared with a pre-run expectation; no age, provenance
or expected digest is claimed for any platform file, and every result is conditional on the recorded image.
A declared family or file that cannot be recorded raises Unrecorded, which callers turn into a typed refusal.
Only read-only platform queries run here (gcc -###/-print-*/-M, git --exec-path, ldd); nothing is installed.
"""
import hashlib,importlib,json,os,pathlib,shlex,shutil,stat,struct,subprocess,sys,time
class Unrecorded(RuntimeError):pass
SAFE_ENV={'PATH':'/usr/bin:/bin','LANG':'C','LC_ALL':'C'}
NONFILE_PREFIXES=('/dev/','/memfd:','/SYSV','/anon_hugepage')
class Recorder:
    def __init__(self,bounds):
        self.bounds=bounds;self.rows={};self.bytes=0;self.started=time.monotonic()
    def tick(self):
        if time.monotonic()-self.started>self.bounds['deadlineSeconds']:raise Unrecorded('surface_deadline')
    def file(self,path,family):
        """Record one regular file (following symlinks to it); returns its row."""
        self.tick();p=pathlib.Path(path)
        if not p.is_absolute():raise Unrecorded('relative_path:'+family)
        try:resolved=p.resolve(strict=True)
        except (OSError,RuntimeError) as error:raise Unrecorded('missing:'+family+':'+str(p)) from error
        key=str(resolved);row=self.rows.get(key)
        if row is None:
            try:fd=os.open(resolved,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK|os.O_CLOEXEC)
            except OSError as error:raise Unrecorded('unreadable:'+family+':'+key) from error
            with os.fdopen(fd,'rb') as f:
                info=os.fstat(f.fileno())
                if not stat.S_ISREG(info.st_mode):raise Unrecorded('not_regular:'+family+':'+key)
                if info.st_size>self.bounds['maxFileBytes']:raise Unrecorded('file_bound:'+family+':'+key)
                self.bytes+=info.st_size
                if self.bytes>self.bounds['maxTotalBytes'] or len(self.rows)>=self.bounds['maxFiles']:raise Unrecorded('surface_bound')
                h=hashlib.sha256();n=0
                while chunk:=f.read(1048576):
                    self.tick();h.update(chunk);n+=len(chunk)
            if n!=info.st_size:raise Unrecorded('file_changed_while_recording:'+key)
            row={'resolvedPath':key,'paths':[],'families':[],'bytes':n,'sha256':h.hexdigest(),'mode':oct(stat.S_IMODE(info.st_mode))};self.rows[key]=row
        if str(p) not in row['paths']:row['paths'].append(str(p))
        if family not in row['families']:row['families'].append(family)
        return row
def query(argv,limit=262144,timeout=20,cwd=None):
    """Run one read-only platform query with a fixed environment and bounded output; non-zero exit is unrecorded."""
    try:done=subprocess.run(argv,env=dict(SAFE_ENV),stdin=subprocess.DEVNULL,capture_output=True,timeout=timeout,cwd=cwd,check=False)
    except (OSError,subprocess.SubprocessError) as error:raise Unrecorded('query_failed:'+os.path.basename(argv[0])) from error
    if done.returncode!=0 or len(done.stdout)>limit:raise Unrecorded('query_rc_or_bound:'+' '.join(os.path.basename(a) for a in argv[:2]))
    return done.stdout.decode('utf-8','strict')
def elf_dynamic(path):
    """(is_elf, has_interp, has_dynamic) from the ELF header and program headers only."""
    with open(path,'rb') as f:
        head=f.read(64)
        if head[:4]!=b'\x7fELF' or head[4]!=2 or head[5]!=1:return (False,False,False)
        phoff=struct.unpack_from('<Q',head,32)[0];entsize,count=struct.unpack_from('<HH',head,54)
        if entsize<56 or count>256:raise Unrecorded('elf_header_bound:'+str(path))
        f.seek(phoff);table=f.read(entsize*count)
    types={struct.unpack_from('<I',table,i*entsize)[0] for i in range(count)}
    return (True,3 in types,2 in types)
def ldd_closure(recorder,path,family):
    out=query(['/usr/bin/ldd',str(path)],limit=65536,timeout=10);libs=[]
    for line in out.splitlines():
        line=line.strip()
        if not line:continue
        if 'not found' in line:raise Unrecorded('library_not_found:'+str(path))
        if '=>' in line:target=line.split('=>',1)[1].strip().split(' (')[0].strip()
        else:target=line.split(' (')[0].strip()
        if not target.startswith('/'):continue
        libs.append(recorder.file(target,family)['resolvedPath'])
    return sorted(set(libs))
def maps(pid='self',strict=True,limit=4194304):
    """Mapped regular files of one process from /proc/<pid>/maps. Deleted regular mappings are unrecorded when strict."""
    with open('/proc/%s/maps'%pid,'rb') as f:data=f.read(limit+1)
    if len(data)>limit:raise Unrecorded('maps_bound')
    files=set();other=set()
    for line in data.decode('utf-8','replace').splitlines():
        parts=line.split(None,5)
        if len(parts)<6 or not parts[5].startswith('/'):continue
        name=parts[5]
        if name.startswith(NONFILE_PREFIXES):other.add(name);continue
        if name.endswith(' (deleted)'):
            if strict:raise Unrecorded('deleted_mapping:'+name)
            other.add(name);continue
        files.add(name)
    return sorted(files),sorted(other)
def maps_record(point,adopted_root,bounds):
    """One fixed-point snapshot of this process's mapped regular files, classified as adopted or platform."""
    recorder=Recorder(bounds);files,other=maps('self',strict=True);rows=[]
    root=str(pathlib.Path(adopted_root).resolve())
    for name in files:
        row=recorder.file(name,'processMaps')
        rows.append({**{k:row[k] for k in ('resolvedPath','bytes','sha256','mode')},'path':name,'class':'adopted' if row['resolvedPath'].startswith(root+'/') else 'platform'})
    return {'point':point,'pid':os.getpid(),'at':time.time(),'files':rows,'nonFileMappings':other,'count':len(rows)}
def walk_bundle(recorder,directory,family,bounds):
    base=pathlib.Path(directory)
    if base.is_symlink() or not base.is_dir():raise Unrecorded('action_bundle_missing:'+str(base))
    rows=[];links=[];count=0
    for top,dirs,names in os.walk(base,followlinks=False):
        dirs.sort();names.sort()
        for name in dirs+names:
            count+=1
            if count>bounds['maxBundleEntries']:raise Unrecorded('action_bundle_bound:'+str(base))
            path=pathlib.Path(top)/name;info=path.lstat()
            if stat.S_ISLNK(info.st_mode):links.append({'path':str(path),'target':os.readlink(path)})
            elif stat.S_ISREG(info.st_mode):rows.append(recorder.file(path,family)['resolvedPath'])
            elif not stat.S_ISDIR(info.st_mode):raise Unrecorded('action_bundle_special:'+str(path))
    return {'root':str(base),'files':len(rows),'symlinksNotFollowed':links}
def runner_worker(declaration):
    """Nearest ancestor whose /proc/<pid>/exe basename is the declared worker name."""
    pid=os.getppid()
    for _ in range(declaration['maxAncestors']):
        if pid<=1:break
        try:
            exe=os.readlink('/proc/%d/exe'%pid)
            with open('/proc/%d/stat'%pid) as f:parent=int(f.read(4096).rsplit(') ',1)[1].split()[1])
        except (OSError,ValueError,IndexError) as error:raise Unrecorded('runner_ancestry_unreadable') from error
        if os.path.basename(exe)==declaration['workerExecutableName']:return pid,exe
        pid=parent
    raise Unrecorded('runner_worker_not_found')
def record(declaration,root,environ,stage):
    """Bootstrap-stage record of every declared family. Returns the record dictionary."""
    bounds=declaration['bounds'];recorder=Recorder(bounds);families={};elf=set()
    image={key:environ.get(key) for key in declaration['imageIdentity']['environment']}
    if not all(isinstance(v,str) and v for v in image.values()):raise Unrecorded('image_identity')
    uname=os.uname();os_release=recorder.file('/etc/os-release','imageIdentity')
    with open('/etc/os-release','rb') as f:release_text=f.read(4096).decode('utf-8','replace')
    def executables(name,paths):
        rows=[recorder.file(p,name)['resolvedPath'] for p in paths];elf.update(rows);return rows
    spec=declaration['families']
    # Python: the recording interpreter is the same /usr/bin/python3 -I -S -B used by every Python stage and child.
    python=spec['python'];executables('python',python['executables'])
    for module in python['stdlibModules']:
        try:importlib.import_module(module)
        except ImportError as error:raise Unrecorded('python_module:'+module) from error
    modules=[]
    for name,module in sorted(sys.modules.items()):
        for attribute in ('__file__','__cached__'):
            value=getattr(module,attribute,None)
            if isinstance(value,str) and os.path.isfile(value):modules.append(recorder.file(os.path.abspath(value),'python')['resolvedPath'])
    mapped,other=maps('self',strict=True)
    python_maps=[recorder.file(p,'python')['resolvedPath'] for p in mapped]
    families['python']={'executables':python['executables'],'loadedModuleFiles':len(set(modules)),'mappedFiles':python_maps,'nonFileMappings':other}
    # Compiler: gcc's own dry-run resolution, its library lookups and the relay header dependencies with the exact session flags.
    compiler=spec['compiler'];executables('compiler',compiler['executables']);gcc=compiler['executables'][0]
    source=str(root/compiler['source']);flags=compiler['flags']
    # -### prints the driver's exact commands (cc1, as, collect2 with its -plugin and start files) without running them.
    try:done=subprocess.run([gcc,*flags,'-###',source,'-o',str(root/'out'/'relay-dry-run')],env=dict(SAFE_ENV),stdin=subprocess.DEVNULL,capture_output=True,timeout=20,check=False)
    except (OSError,subprocess.SubprocessError) as error:raise Unrecorded('compiler_dry_run') from error
    if done.returncode!=0 or len(done.stderr)>262144:raise Unrecorded('compiler_dry_run')
    programs={};objects=[]
    for line in done.stderr.decode('utf-8','strict').splitlines():
        if not line.startswith(' "'):continue
        argv=shlex.split(line);name=os.path.basename(argv[0])
        program=argv[0] if '/' in argv[0] else shutil.which(argv[0],path=SAFE_ENV['PATH'])
        if not program:raise Unrecorded('compiler_program:'+argv[0])
        programs[name]=recorder.file(program,'compiler')['resolvedPath'];elf.add(programs[name])
        for i,token in enumerate(argv[1:],1):
            if argv[i-1]=='-plugin' or (token.startswith('/') and token.endswith(('.o','.so','.a')) and os.path.isfile(token)):
                objects.append(recorder.file(token,'compiler')['resolvedPath'])
                if token.endswith('.so'):elf.add(objects[-1])
    if not {'cc1','collect2'}<=set(programs):raise Unrecorded('compiler_internals')
    for tool in compiler['linkerPrograms']:
        found=query([gcc,'-print-prog-name='+tool]).strip()
        found=found if '/' in found else shutil.which(found,path=SAFE_ENV['PATH'])
        if not found:raise Unrecorded('compiler_program:'+tool)
        programs[tool]=recorder.file(found,'compiler')['resolvedPath'];elf.add(programs[tool])
    libraries={}
    for name in compiler['libraryFiles']:
        found=query([gcc,'-print-file-name='+name]).strip()
        if '/' not in found:raise Unrecorded('compiler_library:'+name)
        libraries[name]=recorder.file(found,'compiler')['resolvedPath']
    depends=query([gcc,*flags,'-M',source],timeout=20).replace('\\\n',' ').split()
    headers=sorted({recorder.file(token,'compiler')['resolvedPath'] for token in depends[1:] if token.startswith('/') and token!=source})
    if not headers:raise Unrecorded('compiler_headers')
    families['compiler']={'executables':compiler['executables'],'flags':flags,'programs':programs,'driverObjectsAndPlugin':sorted(set(objects)),'libraryFiles':libraries,'headers':headers}
    # Git (checkout's platform phase), D-Bus, shells, gpgv and the loader.
    git=spec['git'];executables('git',git['executables'])
    exec_path=query([git['executables'][0],'--exec-path']).strip()
    helpers=executables('git',[os.path.join(exec_path,name) for name in git['execPathPrograms']])
    families['git']={'executables':git['executables'],'execPath':exec_path,'helpers':helpers}
    for name in ('dbus','shells','gpgv'):
        families[name]={'executables':spec[name]['executables'],'resolved':executables(name,spec[name]['executables'])}
    loader=spec['loaderAndLibraries']
    loader_rows=[recorder.file(p,'loaderAndLibraries')['resolvedPath'] for p in loader['files']]
    # Runner runtime as observed: the worker process that runs this job, its node runtime and its mapped files.
    runner=spec['runnerRuntime'];pid,exe=runner_worker(runner);worker=recorder.file(exe,'runnerRuntime')['resolvedPath'];elf.add(worker)
    runtime_root=pathlib.Path(worker).parent.parent
    runtime_files=[recorder.file(runtime_root/relative,'runnerRuntime')['resolvedPath'] for relative in runner['rootRelativeFiles']];elf.update(r for r in runtime_files if elf_dynamic(r)[0])
    worker_maps,worker_other=maps(str(pid),strict=False)
    worker_mapped=[recorder.file(p,'runnerRuntime')['resolvedPath'] for p in worker_maps]
    families['runnerRuntime']={'workerPid':pid,'workerExecutable':exe,'root':str(runtime_root),'rootRelativeFiles':runner['rootRelativeFiles'],'mappedFiles':len(worker_mapped),'nonFileOrDeletedMappings':worker_other}
    # Action runtime as observed after checkout: the pinned bundles the runner downloaded for this job.
    workspace=pathlib.Path(environ.get(spec['actionRuntime']['workspaceEnvironment'],''))
    if not workspace.is_absolute() or workspace not in pathlib.Path(root).parents:raise Unrecorded('runner_workspace')
    actions=workspace.parent/spec['actionRuntime']['actionsDirectory']
    families['actionRuntime']={'actionsRoot':str(actions),'bundles':[{**bundle,**walk_bundle(recorder,actions/bundle['action']/bundle['ref'],'actionRuntime',bounds)} for bundle in spec['actionRuntime']['bundles']]}
    # Dynamic closure of every recorded ELF executable or shared object (loader trace only; the target is not run).
    closure={}
    for path in sorted(elf):
        is_elf,interp,dynamic=elf_dynamic(path)
        if is_elf and dynamic and path not in loader_rows:closure[path]=ldd_closure(recorder,path,'loaderAndLibraries')
    families['loaderAndLibraries']={'files':loader['files'],'closure':closure}
    rows=sorted(recorder.rows.values(),key=lambda r:r['resolvedPath'])
    for row in rows:row['paths'].sort();row['families'].sort()
    return {'schema':'s1r1-platform-surface-record-v8','status':'recorded','stage':stage,'at':time.time(),
      'imageIdentity':{**image,'kernelRelease':uname.release,'kernelVersion':uname.version,'machine':uname.machine,'osRelease':{'sha256':os_release['sha256'],'bytes':os_release['bytes'],'text':release_text}},
      'families':families,'files':rows,'counts':{'files':len(rows),'bytes':recorder.bytes,'elfWithClosure':len(closure)},
      'conditional':declaration['conditional'],'noPreRunClaim':declaration['noPreRunClaim']}
def verify_unchanged(declaration,record):
    """Full stage: every recorded platform file must still have its recorded bytes and digest."""
    recorder=Recorder(declaration['bounds']);changed=[]
    for row in record['files']:
        try:now=recorder.file(row['resolvedPath'],'verify')
        except Unrecorded:changed.append(row['resolvedPath']);continue
        if now['sha256']!=row['sha256'] or now['bytes']!=row['bytes']:changed.append(row['resolvedPath'])
    return changed
