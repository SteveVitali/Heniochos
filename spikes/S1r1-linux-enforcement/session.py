#!/usr/bin/env python3
"""Owned stage wrapper. Future runner only; independent transaction deadline and final stop."""
import ctypes,hashlib,importlib.util,json,os,pathlib,selectors,signal,subprocess,sys,tempfile,time
ROOT=pathlib.Path(__file__).resolve().parent;OUT=ROOT/'out'
# V8: set once the supervisor has been started, so a later wrapper failure is never labelled a prerequisite refusal.
SUPERVISOR_STARTED=[False]
def write(name,data):(OUT/name).write_text(json.dumps(data)+'\n')
def overlaps(a,b):return a==b or a in b.parents or b in a.parents
def main():
    if sys.platform!='linux' or not (sys.flags.isolated and sys.flags.no_site and sys.flags.dont_write_bytecode):raise RuntimeError('runner_startup')
    spec=importlib.util.spec_from_file_location('s1r1_integrity',ROOT/'integrity.py');integrity=importlib.util.module_from_spec(spec);spec.loader.exec_module(integrity)
    declared,admission_digest=integrity.verified_declaration();mode=sys.argv[2] if len(sys.argv)>2 else 'measurement'
    selected=pathlib.Path(sys.argv[1]).resolve()
    if mode=='acquisition':
        if selected!=ROOT/'admission.json':raise RuntimeError('admission_path')
        admission=declared
    else:
        if selected!=OUT/'resolved-admission.json':raise RuntimeError('resolved_admission_path')
        raw=integrity.bounded_json(selected);admission=json.loads(raw)
        if admission!=integrity.derive_resolution(declared,admission_digest):raise RuntimeError('resolved_admission_derivation')
    if mode not in ('acquisition','measurement') or not admission['authorized'] or admission.get('unresolved'):raise RuntimeError('stage_not_admitted')
    stage='acquisition' if mode=='acquisition' else 'session';limit=180 if mode=='acquisition' else 1200
    OUT.mkdir(exist_ok=True)
    private=pathlib.Path(tempfile.mkdtemp(prefix='s1r1-owned-stage-',dir='/tmp')).resolve()
    public=[ROOT.resolve(),(ROOT/'vendor/node').resolve(),*[pathlib.Path(p).resolve() for p in ['/usr','/lib','/lib64','/bin']]]
    if any(overlaps(private,p) for p in public):raise RuntimeError('fixture_public_root_overlap')
    home=private/'home';tmp=private/'tmp';home.mkdir();tmp.mkdir()
    env={'PATH':admission.get('isolatedPath') or '/usr/bin:/bin','HOME':str(home),'TMPDIR':str(tmp),'LANG':'C','LC_ALL':'C'}
    if mode=='measurement':
        env['S1R1_FIXTURE_ROOT']=str(private);env['S1R1_RESOLVED_ADMISSION_SHA256']=hashlib.sha256(raw).hexdigest()
    else:env['S1R1_ADMISSION_SHA256']=admission_digest
    write(stage+'-layout.json',{'privateRoot':str(private),'publicReadRoots':[str(p) for p in public],'overlap':False,'scope':'admission_realpath_check'})
    executable=admission['executables']['python']['path']
    argv=[executable,'-I','-S','-B',str(ROOT/'acquire.py'),str(pathlib.Path(sys.argv[1]).resolve())] if mode=='acquisition' else [admission['executables']['node']['path'],str(ROOT/'run.mjs'),'--admission',str(pathlib.Path(sys.argv[1]).resolve())]
    spec={'session':True,'stage':mode,'timeoutSeconds':limit,'argv':argv,'cwd':str(ROOT),'env':env};path=OUT/(stage+'-spec.json');path.write_text(json.dumps(spec))
    source=importlib.util.spec_from_file_location('s1r1_owner',ROOT/'inputs/supervise.py');owner=importlib.util.module_from_spec(source);source.loader.exec_module(owner)
    if ctypes.CDLL(None,use_errno=True).prctl(36,1,0,0,0):raise RuntimeError('wrapper_subreaper')
    cancelled=[False]
    for sig in [signal.SIGINT,signal.SIGTERM]:signal.signal(sig,lambda *_:cancelled.__setitem__(0,True))
    buffers={'stdout':bytearray(),'stderr':bytearray()};caps={'stdout':1048576,'stderr':65536};overflow=False;deadline=False;started=time.monotonic()
    selector=selectors.DefaultSelector()
    child=subprocess.Popen([executable,'-I','-S','-B',str(ROOT/'inputs/supervise.py'),str(path)],env=env,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    SUPERVISOR_STARTED[0]=True
    capture_error=None
    try:
        for name,pipe in [('stdout',child.stdout),('stderr',child.stderr)]:os.set_blocking(pipe.fileno(),False);selector.register(pipe,selectors.EVENT_READ,name)
        while selector.get_map() or child.poll() is None:
            if cancelled[0] or time.monotonic()-started>limit+10:deadline=True;break
            for key,_ in selector.select(.05):
                chunk=os.read(key.fileobj.fileno(),65536)
                if not chunk:selector.unregister(key.fileobj);continue
                name=key.data;available=caps[name]-len(buffers[name])
                if len(chunk)>available:overflow=True
                buffers[name].extend(chunk[:available])
            if overflow:break
    except (OSError,ValueError,RuntimeError) as e:capture_error=type(e).__name__
    finally:
        # Parent owns the entire stage, including orphaned decompressor/helper processes.
        try:stop=owner.stop_owned()
        except BaseException:stop={'confirmed':False,'unknown':['wrapper_cleanup_exception']}
        selector.close()
        for pipe in [child.stdout,child.stderr]:pipe.close()
    raw=bytes(buffers['stdout']);receipt=None
    try:receipt=json.loads(raw)
    except (ValueError,UnicodeError):pass
    # V7: a parseable but non-object receipt is a supervisor protocol failure (98), not an uncaught AttributeError.
    if not isinstance(receipt,dict):receipt=None
    if receipt is None:
        (OUT/(stage+'-supervisor-capture.json')).write_bytes(raw)
        receipt={'type':'supervisor_protocol_failure','rawBytes':len(raw),'rawSha256':hashlib.sha256(raw).hexdigest()}
        write(stage+'-stop.json',receipt)
    else:(OUT/(stage+'-stop.json')).write_bytes(raw)
    write(stage+'-stderr.json',{'stderr':buffers['stderr'].decode('utf-8','replace'),'captureLimitReached':len(buffers['stderr'])==caps['stderr']})
    wrapper={'stage':stage,'rc':child.returncode,'timeout':deadline,'interrupted':cancelled[0],'overflow':overflow,'captureError':capture_error,'stop':stop,'receiptWrittenAfterSupervisorExit':child.returncode is not None,'elapsedMs':(time.monotonic()-started)*1000}
    write(stage+'-wrapper.json',wrapper)
    inner=receipt.get('stop')
    valid=child.returncode==0 and not deadline and not cancelled[0] and not overflow and not capture_error and stop.get('confirmed') is True and receipt.get('type')=='supervision' and receipt.get('leaderExited') is True and receipt.get('rc')==0 and isinstance(inner,dict) and inner.get('confirmed') is True and not any(receipt.get(k) for k in ['timeout','interrupted','overflow'])
    return 0 if valid else 98
if __name__=='__main__':
    # V7: malformed declarations or resolution inputs (TypeError/AttributeError/IndexError) are typed refusals (97), never exit 1.
    # V8: RuntimeError covers RecursionError. After the supervisor has started, a wrapper failure is an invalid stage (98), not a prerequisite refusal.
    try:raise SystemExit(main())
    except (OSError,ValueError,KeyError,TypeError,AttributeError,IndexError,RuntimeError) as e:
        started=SUPERVISOR_STARTED[0]
        if OUT.is_dir():write('stage-wrapper-refusal.json',{'type':'stage_wrapper_failure' if started else 'prerequisite_refusal','reason':type(e).__name__,'afterSupervisorStart':started})
        raise SystemExit(98 if started else 97)
