"""V8 platform-surface recording (DECISIONS Q-44 addendum 2026-11-09). Future runner only.

Provider-preinstalled hosted-runner components are a declared platform surface. They are recorded at run
time (path, resolved path, bytes, SHA256) and never compared with a pre-run expectation; no age, provenance
or expected digest is claimed for any platform file, and every result is conditional on the recorded image.
A declared family or file that cannot be recorded raises Unrecorded, which callers turn into a typed refusal.
Only read-only platform queries run here (gcc -###/-print-*/-M, git --exec-path, ldd); nothing is installed.
V9: the deadline is hard (every query gets at most the remaining budget), the spike's own files are classed as
adopted governed source, and verify_unchanged reports a deadline overrun separately from a changed file.
V10 (after run 42695590201 refused at compiler_internals): the compiler's internal programs are resolved with
gcc -print-prog-name (the driver's own find_a_program lookup), start and library files with -print-file-name, and
the -### dry run is only a cross-check parsed in both of its documented quoting forms; disagreement is recorded.
Every Unrecorded raised inside record() carries a bounded diagnostic (family, step, last query argv, exit status and
at most 4 KiB of each stream) that prepare.py exports in qualification.json. No environment is ever captured.
"""
import hashlib,importlib,json,os,pathlib,re,shlex,shutil,stat,struct,subprocess,sys,time
class Unrecorded(RuntimeError):pass
SAFE_ENV={'PATH':'/usr/bin:/bin','LANG':'C','LC_ALL':'C'}
# V10 diagnostics: at most 4 KiB of each captured stream (whole, or the first 1 KiB and the last 3 KiB), plus its full
# byte count and SHA256. A stream with a credential-like pattern is withheld entirely (defence in depth: the job has no
# secrets, every query runs with SAFE_ENV only, and checkout has already removed its credentials).
DIAGNOSTIC_STREAM_BYTES=4096
CREDENTIAL_LIKE=re.compile(rb'gh[opsur]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{16,}|authorization:\s*(basic|bearer)',re.I)
def bounded_stream(data):
    data=data if isinstance(data,bytes) else b''
    info={'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
    if CREDENTIAL_LIKE.search(data):return {**info,'withheld':'credential_like_pattern'}
    if len(data)<=DIAGNOSTIC_STREAM_BYTES:return {**info,'text':data.decode('utf-8','replace')}
    return {**info,'head':data[:1024].decode('utf-8','replace'),'tail':data[-3072:].decode('utf-8','replace'),'omittedBytes':len(data)-DIAGNOSTIC_STREAM_BYTES}
NONFILE_PREFIXES=('/dev/','/memfd:','/SYSV','/anon_hugepage')
SPIKE_ROOT=pathlib.Path(__file__).resolve().parent
def classify(resolved):
    """adopted-node (vendor/), adopted-governed-source (the rest of the spike tree) or platform."""
    if resolved.startswith(str(SPIKE_ROOT/'vendor')+'/'):return 'adopted-node'
    if resolved.startswith(str(SPIKE_ROOT)+'/'):return 'adopted-governed-source'
    return 'platform'
class Recorder:
    def __init__(self,bounds):
        self.bounds=bounds;self.rows={};self.bytes=0;self.started=time.monotonic()
        self.family=None;self.step=None;self.last_query=None;self.context={}
    def at(self,family,step):
        """V10: name the family and step now being recorded, for the refusal diagnostic."""
        self.family=family;self.step=step;self.context={}
    def diagnostic(self,error):
        """V10: bounded refusal detail; the last query is the most recent subprocess of this record (its own step is named)."""
        return {'reason':str(error)[:512],'exceptionType':type(error).__name__,'family':self.family,'step':self.step,
          'context':self.context,'lastQuery':self.last_query,'filesRecordedBeforeFailure':len(self.rows),
          'elapsedSeconds':round(time.monotonic()-self.started,3),'deadlineSeconds':self.bounds.get('deadlineSeconds'),
          'environment':'never captured; every query runs with the fixed SAFE_ENV names '+','.join(sorted(SAFE_ENV))}
    def remaining(self):
        left=self.bounds['deadlineSeconds']-(time.monotonic()-self.started)
        if left<=0:raise Unrecorded('surface_deadline')
        return left
    def tick(self):
        self.remaining()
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
            row={'resolvedPath':key,'paths':[],'families':[],'bytes':n,'sha256':h.hexdigest(),'mode':oct(stat.S_IMODE(info.st_mode)),'class':classify(key)};self.rows[key]=row
        if str(p) not in row['paths']:row['paths'].append(str(p))
        if family not in row['families']:row['families'].append(family)
        return row
def query(recorder,argv,limit=262144,timeout=20,cwd=None,stream='stdout'):
    """Run one read-only platform query with a fixed environment and bounded output; non-zero exit is unrecorded.
    V9: the query never outlives the recorder's remaining hard budget; a budget overrun is surface_deadline.
    V10: the argv, exit status and bounded streams of the query are kept as recorder.last_query for the refusal diagnostic."""
    allowed=min(timeout,recorder.remaining())
    entry={'family':recorder.family,'step':recorder.step,'argv':[str(a) for a in argv],'parsedStream':stream,'timeoutSeconds':round(allowed,3)};recorder.last_query=entry
    try:done=subprocess.run(argv,env=dict(SAFE_ENV),stdin=subprocess.DEVNULL,capture_output=True,timeout=allowed,cwd=cwd,check=False)
    except subprocess.TimeoutExpired as error:
        entry.update(outcome='timeout',rc=None,stdout=bounded_stream(error.stdout),stderr=bounded_stream(error.stderr))
        raise Unrecorded('surface_deadline' if allowed<timeout else 'query_timeout:'+os.path.basename(argv[0])) from error
    except (OSError,subprocess.SubprocessError) as error:
        entry.update(outcome='not_started:'+type(error).__name__,rc=None);raise Unrecorded('query_failed:'+os.path.basename(argv[0])) from error
    entry.update(outcome='returned',rc=done.returncode,stdout=bounded_stream(done.stdout),stderr=bounded_stream(done.stderr))
    out=done.stdout if stream=='stdout' else done.stderr
    if done.returncode!=0 or len(out)>limit:raise Unrecorded('query_rc_or_bound:'+' '.join(os.path.basename(a) for a in argv[:2]))
    recorder.tick()
    try:return out.decode('utf-8','strict')
    except UnicodeDecodeError as error:raise Unrecorded('query_output_not_utf8:'+os.path.basename(argv[0])) from error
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
    # Output format: glibc 2.39 elf/ldd.bash.in (rtld --verify 0|2 traces; 1 is "not a dynamic executable", rc 1) and the
    # retained inventory rows (tab-indented "name => /path (0x...)", "/lib64/ld-linux-x86-64.so.2 (0x...)", vdso without a path).
    recorder.at(family,'ldd:'+str(path))
    out=query(recorder,['/usr/bin/ldd',str(path)],limit=65536,timeout=10);libs=[]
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
    """One fixed-point snapshot of this process's mapped regular files, classified as adopted (vendor/), adopted governed source or platform."""
    recorder=Recorder(bounds);files,other=maps('self',strict=True);rows=[]
    root=str(pathlib.Path(adopted_root).resolve())
    for name in files:
        row=recorder.file(name,'processMaps')
        rows.append({**{k:row[k] for k in ('resolvedPath','bytes','sha256','mode')},'path':name,'class':'adopted' if row['resolvedPath'].startswith(root+'/') else row['class']})
    return {'point':point,'pid':os.getpid(),'at':time.time(),'files':rows,'nonFileMappings':other,'count':len(rows)}
def walk_bundle(recorder,directory,family,bounds):
    base=pathlib.Path(directory)
    if base.is_symlink() or not base.is_dir():raise Unrecorded('action_bundle_missing:'+str(base))
    rows=[];links=[];count=0
    for top,dirs,names in os.walk(base,followlinks=False):
        dirs.sort();names.sort()
        for name in dirs+names:
            count+=1;recorder.tick()
            if count>bounds['maxBundleEntries']:raise Unrecorded('action_bundle_bound:'+str(base))
            path=pathlib.Path(top)/name;info=path.lstat()
            if stat.S_ISLNK(info.st_mode):links.append({'path':str(path),'target':os.readlink(path)})
            elif stat.S_ISREG(info.st_mode):rows.append(recorder.file(path,family)['resolvedPath'])
            elif not stat.S_ISDIR(info.st_mode):raise Unrecorded('action_bundle_special:'+str(path))
    return {'root':str(base),'files':len(rows),'symlinksNotFollowed':links}
def ancestor(start,name,limit,chain=None):
    """Nearest process at or above pid start whose /proc/<pid>/exe basename is name; None when not found.
    proc_pid_stat(5): field 2 is the parenthesised comm (may hold spaces or ')'), so ppid is the second field after the
    last ') '. V10: each visited pid and exe basename is appended to chain for the refusal diagnostic."""
    pid=start
    for _ in range(limit):
        if pid<=1:break
        try:
            exe=os.readlink('/proc/%d/exe'%pid)
            with open('/proc/%d/stat'%pid) as f:parent=int(f.read(4096).rsplit(') ',1)[1].split()[1])
        except (OSError,ValueError,IndexError) as error:
            if chain is not None:chain.append({'pid':pid,'unreadable':type(error).__name__})
            raise Unrecorded('runner_ancestry_unreadable') from error
        if chain is not None:chain.append({'pid':pid,'exe':os.path.basename(exe),'ppid':parent})
        if os.path.basename(exe)==name:return pid,exe,parent
        pid=parent
    return None
def runner_worker(declaration,chain=None):
    """Nearest ancestor whose /proc/<pid>/exe basename is the declared worker name (required)."""
    found=ancestor(os.getppid(),declaration['workerExecutableName'],declaration['maxAncestors'],chain)
    if found is None:raise Unrecorded('runner_worker_not_found')
    return found
def record(declaration,root,environ,stage):
    """Bootstrap-stage record of every declared family. Returns the record dictionary.
    V10: any exception raised while recording carries error.diagnostic (Recorder.diagnostic) and is re-raised unchanged."""
    recorder=Recorder(declaration['bounds'])
    try:return _record(recorder,declaration,root,environ,stage)
    except Exception as error:
        try:error.diagnostic=recorder.diagnostic(error)
        except Exception:pass
        raise
def _record(recorder,declaration,root,environ,stage):
    bounds=declaration['bounds'];families={};elf=set()
    recorder.at('imageIdentity','environment')
    image={key:environ.get(key) for key in declaration['imageIdentity']['environment']}
    if not all(isinstance(v,str) and v for v in image.values()):
        recorder.context={'missingOrEmpty':sorted(k for k,v in image.items() if not (isinstance(v,str) and v))};raise Unrecorded('image_identity')
    recorder.at('imageIdentity','os-release')
    uname=os.uname();os_release=recorder.file('/etc/os-release','imageIdentity')
    with open('/etc/os-release','rb') as f:release_text=f.read(4096).decode('utf-8','replace')
    def executables(name,paths):
        rows=[recorder.file(p,name)['resolvedPath'] for p in paths];elf.update(rows);return rows
    spec=declaration['families']
    # Python: the recording interpreter is the same /usr/bin/python3 -I -S -B used by every Python stage and child.
    recorder.at('python','executables and modules')
    python=spec['python'];executables('python',python['executables'])
    for module in python['stdlibModules']:
        try:importlib.import_module(module);recorder.tick()
        except ImportError as error:raise Unrecorded('python_module:'+module) from error
    # V9: the spike's own modules (this prepare.py as __main__, integrity.py, surface.py) are adopted governed source, never platform rows.
    modules=[];governed=[]
    for name,module in sorted(sys.modules.items()):
        for attribute in ('__file__','__cached__'):
            value=getattr(module,attribute,None)
            if isinstance(value,str) and os.path.isfile(value):
                resolved=os.path.realpath(value);family='governedSource' if classify(resolved)!='platform' else 'python'
                (governed if family=='governedSource' else modules).append(recorder.file(os.path.abspath(value),family)['resolvedPath'])
    recorder.at('python','maps:self')
    mapped,other=maps('self',strict=True)
    python_maps=[recorder.file(p,'python')['resolvedPath'] for p in mapped]
    families['python']={'executables':python['executables'],'loadedModuleFiles':len(set(modules)),'mappedFiles':python_maps,'nonFileMappings':other}
    families['governedSource']={'class':'adopted-governed-source','files':sorted(set(governed)),'note':'hash-bound by admission sourceHashes; recorded here only so no spike file appears as platform'}
    # Compiler (V10). Primary, format-independent resolution with the exact session flags:
    # - internal programs: gcc -print-prog-name=<p> runs the driver's own find_a_program (gcc.cc 8669-8670, 3073-3092), the
    #   lookup execute() uses to run them (gcc.cc 3275); gcc prints the bare name when its search fails, so a non-absolute answer refuses
    #   (an internal program is never looked up on PATH);
    # - as/ld: -print-prog-name, a bare name resolved on SAFE_ENV PATH as the driver's exec does (inventory rows 9-10: "as", "ld");
    # - library and start files: -print-file-name (find_file: the absolute name, or the bare name when not found);
    # - headers: gcc -M (one make rule; continuation lines joined).
    recorder.at('compiler','executables')
    compiler=spec['compiler'];executables('compiler',compiler['executables']);gcc=compiler['executables'][0]
    source=str(root/compiler['source']);flags=compiler['flags'];programs={};resolution={}
    for tool in compiler['internalPrograms']:
        recorder.at('compiler','print-prog-name:'+tool)
        found=query(recorder,[gcc,'-print-prog-name='+tool]).strip()
        if not os.path.isabs(found) or '\n' in found:
            recorder.context={'printed':found[:512]};raise Unrecorded('compiler_internal_unresolved:'+tool)
        programs[tool]=recorder.file(found,'compiler')['resolvedPath'];elf.add(programs[tool]);resolution[tool]={'method':'print-prog-name','printed':found}
    for tool in compiler['linkerPrograms']:
        recorder.at('compiler','print-prog-name:'+tool)
        printed=query(recorder,[gcc,'-print-prog-name='+tool]).strip()
        if '\n' in printed or ('/' in printed and not os.path.isabs(printed)):
            recorder.context={'printed':printed[:512]};raise Unrecorded('compiler_program:'+tool)
        found=printed if os.path.isabs(printed) else shutil.which(printed,path=SAFE_ENV['PATH'])
        if not found:recorder.context={'printed':printed[:512]};raise Unrecorded('compiler_program:'+tool)
        programs[tool]=recorder.file(found,'compiler')['resolvedPath'];elf.add(programs[tool])
        resolution[tool]={'method':'print-prog-name' if os.path.isabs(printed) else 'print-prog-name bare name resolved on '+SAFE_ENV['PATH'],'printed':printed}
    resolved_files={}
    for group in ('libraryFiles','startFiles'):
        resolved_files[group]={}
        for name in compiler[group]:
            recorder.at('compiler','print-file-name:'+name)
            found=query(recorder,[gcc,'-print-file-name='+name]).strip()
            if not os.path.isabs(found) or '\n' in found:recorder.context={'printed':found[:512]};raise Unrecorded('compiler_library:'+name)
            resolved_files[group][name]=recorder.file(found,'compiler')['resolvedPath']
    recorder.at('compiler','dependencies:-M')
    depends=query(recorder,[gcc,*flags,'-M',source],timeout=20).replace('\\\n',' ').split()
    # cppopts.texi -M: "<object>: <source> <headers...>"; make-escaped paths (backslash or $) are refused, never guessed.
    if not depends or not depends[0].endswith(':'):raise Unrecorded('compiler_dependency_format')
    odd=[token for token in depends[1:] if '\\' in token or '$' in token or not token.startswith('/')]
    if odd:recorder.context={'tokens':odd[:16]};raise Unrecorded('compiler_dependency_token')
    headers=sorted({recorder.file(token,'compiler')['resolvedPath'] for token in depends[1:] if token!=source})
    if not headers:raise Unrecorded('compiler_headers')
    # Cross-check only: the -### dry run (driver commands printed, not run). GCC 13.3.0 invoke.texi 2017-2020 and gcc.cc
    # 3309-3334: each command line starts with a space, and an argument is double-quoted (with \ before " \ $) unless it holds
    # only alphanumerics or ./-_ , so both forms are parsed with shlex. Missing or different answers are recorded, never hidden.
    # A program the driver would run that cannot be resolved at all still refuses (compiler_program).
    recorder.at('compiler','dry-run cross-check:-###')
    dry=query(recorder,[gcc,*flags,'-###',source,'-o',str(root/'out'/'relay-dry-run')],timeout=20,stream='stderr')
    dry_programs={};objects=[];command_lines=0;unparsed=[]
    for line in dry.splitlines():
        if not line.startswith(' '):continue
        try:argv=shlex.split(line)
        except ValueError:unparsed.append(line[:256]);continue
        if not argv:continue
        command_lines+=1;name=os.path.basename(argv[0])
        program=argv[0] if os.path.isabs(argv[0]) else shutil.which(argv[0],path=SAFE_ENV['PATH']) if '/' not in argv[0] else None
        if not program:recorder.context={'dryRunProgram':argv[0][:512]};raise Unrecorded('compiler_program:'+name)
        dry_programs[name]=recorder.file(program,'compiler')['resolvedPath'];elf.add(dry_programs[name])
        for i,token in enumerate(argv[1:],1):
            if argv[i-1]=='-plugin' or (token.startswith('/') and token.endswith(('.o','.so','.a')) and os.path.isfile(token)):
                objects.append(recorder.file(token,'compiler')['resolvedPath'])
                if token.endswith('.so'):elf.add(objects[-1])
    disagreements=[]
    for tool in compiler['dryRunExpectedPrograms']:
        if tool not in dry_programs:disagreements.append({'program':tool,'primary':programs.get(tool),'dryRun':None})
        elif tool in programs and dry_programs[tool]!=programs[tool]:disagreements.append({'program':tool,'primary':programs[tool],'dryRun':dry_programs[tool]})
    start=set(resolved_files['startFiles'].values());used=set(objects);unexpected=sorted(set(dry_programs)-set(compiler['dryRunExpectedPrograms']))
    # startFiles declares both the PIE and non-PIE variants; the dry run shows which the link uses. Only a dry-run object
    # outside the deterministic set (other than the -plugin shared object) is a disagreement.
    unmatched=sorted(p for p in used-start if not p.endswith('.so'))
    cross={'method':'gcc <flags> -### (commands printed, not run); stderr','commandLines':command_lines,'unparsedLines':unparsed[:8],
      'programs':dry_programs,'programDisagreements':disagreements,'unexpectedPrograms':unexpected,
      'startFilesUnusedByDryRun':sorted(start-used),'dryRunObjectsOutsideDeterministicSet':unmatched,'dryRunOnlyFiles':sorted(used-start),
      'agree':command_lines>0 and not unparsed and not disagreements and not unexpected and not unmatched}
    families['compiler']={'executables':compiler['executables'],'flags':flags,'programs':programs,'resolution':resolution,
      'libraryFiles':resolved_files['libraryFiles'],'startFiles':resolved_files['startFiles'],'driverObjectsAndPlugin':sorted(used),'headers':headers,'crossCheck':cross}
    # Git (checkout's platform phase), D-Bus, shells, gpgv and the loader.
    recorder.at('git','executables')
    git=spec['git'];executables('git',git['executables'])
    recorder.at('git','exec-path')
    exec_path=query(recorder,[git['executables'][0],'--exec-path']).strip()
    # git.c handle_options: --exec-path with no value puts() the directory (one line) and exits.
    if not os.path.isabs(exec_path) or '\n' in exec_path or not os.path.isdir(exec_path):recorder.context={'printed':exec_path[:512]};raise Unrecorded('git_exec_path')
    helpers=executables('git',[os.path.join(exec_path,name) for name in git['execPathPrograms']])
    # V9: a git copy in the exec-path directory, where git's child processes may re-exec, is recorded when present; absence is stated, not refused.
    optional={name:(executables('git',[os.path.join(exec_path,name)])[0] if os.path.lexists(os.path.join(exec_path,name)) else None) for name in git.get('execPathOptionalPrograms',[])}
    families['git']={'executables':git['executables'],'execPath':exec_path,'helpers':helpers,'execPathOptional':optional}
    for name in ('dbus','shells','gpgv'):
        recorder.at(name,'executables')
        families[name]={'executables':spec[name]['executables'],'resolved':executables(name,spec[name]['executables'])}
    recorder.at('loaderAndLibraries','files')
    loader=spec['loaderAndLibraries']
    loader_rows=[recorder.file(p,'loaderAndLibraries')['resolvedPath'] for p in loader['files']]
    # Runner runtime as observed: the worker process that runs this job, its node runtime and its mapped files.
    recorder.at('runnerRuntime','worker ancestry');chain=[];recorder.context={'ancestry':chain}
    runner=spec['runnerRuntime'];pid,exe,worker_parent=runner_worker(runner,chain);worker=recorder.file(exe,'runnerRuntime')['resolvedPath'];elf.add(worker)
    recorder.at('runnerRuntime','worker runtime and maps')
    runtime_root=pathlib.Path(worker).parent.parent
    runtime_files=[recorder.file(runtime_root/relative,'runnerRuntime')['resolvedPath'] for relative in runner['rootRelativeFiles']];elf.update(r for r in runtime_files if elf_dynamic(r)[0])
    worker_maps,worker_other=maps(str(pid),strict=False)
    worker_mapped=[recorder.file(p,'runnerRuntime')['resolvedPath'] for p in worker_maps]
    # V9: the listener above the worker is recorded when found among the worker's ancestors; otherwise the limit is recorded, not refused.
    listener_record={'located':False,'limit':runner['listenerLimit']}
    try:listener=ancestor(worker_parent,runner['listenerExecutableName'],runner['maxAncestors'])
    except Unrecorded as error:listener=None;listener_record['ancestryError']=str(error)
    if listener is not None:
        lpid,lexe,_=listener;lfile=recorder.file(lexe,'runnerRuntime')['resolvedPath'];elf.add(lfile)
        try:lmaps,lother=maps(str(lpid),strict=False)
        except OSError as error:lmaps,lother=[],['maps_unreadable:'+type(error).__name__]
        lmapped=[recorder.file(p,'runnerRuntime')['resolvedPath'] for p in lmaps]
        listener_record={'located':True,'pid':lpid,'executable':lexe,'resolved':lfile,'mappedFiles':len(lmapped),'nonFileOrDeletedMappings':lother}
    families['runnerRuntime']={'workerPid':pid,'workerExecutable':exe,'root':str(runtime_root),'rootRelativeFiles':runner['rootRelativeFiles'],'mappedFiles':len(worker_mapped),'nonFileOrDeletedMappings':worker_other,'listener':listener_record}
    # Action runtime as observed after checkout: the pinned bundles the runner downloaded for this job.
    recorder.at('actionRuntime','bundles')
    workspace=pathlib.Path(environ.get(spec['actionRuntime']['workspaceEnvironment'],''))
    if not workspace.is_absolute() or workspace not in pathlib.Path(root).parents:
        recorder.context={'workspace':str(workspace)[:512],'root':str(root)[:512]};raise Unrecorded('runner_workspace')
    actions=workspace.parent/spec['actionRuntime']['actionsDirectory']
    families['actionRuntime']={'actionsRoot':str(actions),'bundles':[{**bundle,**walk_bundle(recorder,actions/bundle['action']/bundle['ref'],'actionRuntime',bounds)} for bundle in spec['actionRuntime']['bundles']]}
    # Dynamic closure of every recorded ELF executable or shared object (loader trace only; the target is not run).
    closure={}
    for path in sorted(elf):
        is_elf,interp,dynamic=elf_dynamic(path)
        if is_elf and dynamic and path not in loader_rows:closure[path]=ldd_closure(recorder,path,'loaderAndLibraries')
    families['loaderAndLibraries']={'files':loader['files'],'closure':closure}
    recorder.at('record','assemble')
    rows=sorted(recorder.rows.values(),key=lambda r:r['resolvedPath'])
    for row in rows:row['paths'].sort();row['families'].sort()
    return {'schema':'s1r1-platform-surface-record-v10','status':'recorded','stage':stage,'at':time.time(),
      'imageIdentity':{**image,'kernelRelease':uname.release,'kernelVersion':uname.version,'machine':uname.machine,'osRelease':{'sha256':os_release['sha256'],'bytes':os_release['bytes'],'text':release_text}},
      'families':families,'files':rows,'counts':{'files':len(rows),'bytes':recorder.bytes,'elfWithClosure':len(closure)},
      'conditional':declaration['conditional'],'noPreRunClaim':declaration['noPreRunClaim']}
def verify_unchanged(declaration,record):
    """Full and post-session stages: re-hash every recorded file within the hard deadline.
    V9: returns changed files (digest, size, missing or unreadable) separately from a deadline overrun, which is never labelled a change."""
    recorder=Recorder(declaration['bounds']);changed=[];checked=0;total=len(record['files'])
    for row in record['files']:
        try:now=recorder.file(row['resolvedPath'],'verify')
        except Unrecorded as error:
            if str(error)=='surface_deadline':return {'changed':changed,'checked':checked,'total':total,'deadlineExceeded':True}
            changed.append({'resolvedPath':row['resolvedPath'],'reason':str(error).split(':',1)[0]});checked+=1;continue
        checked+=1
        if now['sha256']!=row['sha256'] or now['bytes']!=row['bytes']:changed.append({'resolvedPath':row['resolvedPath'],'reason':'digest_or_size'})
    return {'changed':changed,'checked':checked,'total':total,'deadlineExceeded':False}
