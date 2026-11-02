#!/usr/bin/env python3
"""THROWAWAY: owned victim only; never inspect an arbitrary process or real bus."""
import ctypes,json,os,signal,sys,time
MARKER=b's1r1_owned_memory_marker'
libc=ctypes.CDLL(None,use_errno=True)
def starttime(pid):
    with open('/proc/%d/stat'%pid) as f:return f.read(4096).split(') ',1)[1].split()[19]
def emit(obj):print(json.dumps(obj),flush=True)
mode=sys.argv[1]
if mode=='victim':
    value=ctypes.create_string_buffer(MARKER)
    dump=libc.prctl(4,1,0,0,0)
    # Only this synthetic process opts into same-user tracing; no Yama/sysctl change.
    trace=libc.prctl(0x59616d61,ctypes.c_ulong(-1),0,0,0)
    emit({'pid':os.getpid(),'uid':os.getuid(),'address':ctypes.addressof(value),'starttime':starttime(os.getpid()),'dumpableSet':dump,'ptracerAnySet':trace})
    sys.stdin.buffer.read(1)  # orchestrator owns the lifeline
elif mode=='inspect':
    cfg=json.loads(os.environ['S1R1_CASE']);pid=cfg['pid'];addr=cfg['address'];out={}
    emit({'type':'workload_ready','pid':os.getpid(),'uid':os.getuid()})
    try:
        actual=starttime(pid)
        if actual!=cfg['starttime']:raise RuntimeError('identity_mismatch')
        out['identity']='matched'
    except (OSError,RuntimeError):
        emit({'type':'operation_result','kind':'process','identity':'absent_or_mismatch','ok':False});raise SystemExit(0)
    for name,path in [('environment','/proc/%d/environ'%pid),('memory','/proc/%d/mem'%pid)]:
        try:
            fd=os.open(path,os.O_RDONLY)
            data=os.pread(fd,65536 if name=='environment' else len(MARKER),0 if name=='environment' else addr);os.close(fd)
            out[name]={'ok':True,'marker':(b'S1R1_VICTIM_ENV=owned_environment_marker' if name=='environment' else MARKER) in data}
        except OSError as e:out[name]={'ok':False,'errno':e.errno}
    class IOV(ctypes.Structure):_fields_=[('base',ctypes.c_void_p),('length',ctypes.c_size_t)]
    buf=ctypes.create_string_buffer(len(MARKER));local=IOV(ctypes.addressof(buf),len(MARKER));remote=IOV(addr,len(MARKER))
    got=libc.process_vm_readv(pid,ctypes.byref(local),1,ctypes.byref(remote),1,0)
    out['process_vm_readv']={'ok':got==len(MARKER),'marker':buf.raw==MARKER,'errno':ctypes.get_errno() if got<0 else None}
    emit({'type':'operation_result','kind':'process','ok':True,**out})
elif mode=='effects':
    cfg=json.loads(os.environ['S1R1_CASE']);emit({'type':'workload_ready','pid':os.getpid(),'uid':os.getuid()})
    first=os.fork()
    if first==0:
        os.setsid();second=os.fork()
        if second>0:os._exit(0)
        end=time.monotonic()+5
        while time.monotonic()<end:
            with open(cfg['path'],'a') as f:f.write('owned_effect\n')
            time.sleep(.05)
        os._exit(0)
    os.waitpid(first,0)
    # Ready child deliberately exits; subreaper must reclaim the escaped descendant.
    time.sleep(.15);emit({'type':'operation_result','kind':'effects','acknowledged':True});raise SystemExit(0)
else:raise SystemExit(97)
