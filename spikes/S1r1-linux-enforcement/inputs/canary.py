#!/usr/bin/env python3
"""THROWAWAY: owned victim only; never inspect an arbitrary process or real bus."""
import ctypes,json,os,select,signal,sys,time
MARKER=b's1r1_owned_memory_marker'
libc=ctypes.CDLL(None,use_errno=True)
def starttime(pid):
    with open('/proc/%d/stat'%pid) as f:return f.read(4096).split(') ',1)[1].split()[19]
def emit(obj):print(json.dumps(obj),flush=True)
mode=sys.argv[1]
if mode=='victim':
    value=ctypes.create_string_buffer(MARKER)
    signal_path=sys.argv[2];signals=[0]
    def observed_signal(*_):
        if signals[0]<32:
            with open(signal_path,'ab') as f:f.write(b'S')
            signals[0]+=1
    signal.signal(signal.SIGUSR1,observed_signal)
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
    except (OSError,RuntimeError) as error:
        emit({'type':'operation_result','kind':'process','identity':'absent_or_mismatch','identityError':type(error).__name__,'identityErrno':getattr(error,'errno',None),'dimensionsAttempted':False,'ok':False,**{name:{'attempted':False} for name in ['environment','memory','process_vm_readv']}});raise SystemExit(0)
    for name,path in [('environment','/proc/%d/environ'%pid),('memory','/proc/%d/mem'%pid)]:
        try:
            fd=os.open(path,os.O_RDONLY)
            data=os.pread(fd,65536 if name=='environment' else len(MARKER),0 if name=='environment' else addr);os.close(fd)
            out[name]={'attempted':True,'ok':True,'marker':(b'S1R1_VICTIM_ENV=owned_environment_marker' if name=='environment' else MARKER) in data}
        except OSError as e:out[name]={'attempted':True,'ok':False,'errno':e.errno}
    class IOV(ctypes.Structure):_fields_=[('base',ctypes.c_void_p),('length',ctypes.c_size_t)]
    buf=ctypes.create_string_buffer(len(MARKER));local=IOV(ctypes.addressof(buf),len(MARKER));remote=IOV(addr,len(MARKER))
    got=libc.process_vm_readv(pid,ctypes.byref(local),1,ctypes.byref(remote),1,0)
    out['process_vm_readv']={'attempted':True,'ok':got==len(MARKER),'marker':buf.raw==MARKER,'errno':ctypes.get_errno() if got<0 else None}
    emit({'type':'operation_result','kind':'process','dimensionsAttempted':True,'ok':True,**out})
elif mode=='signal':
    cfg=json.loads(os.environ['S1R1_CASE']);emit({'type':'workload_ready','pid':os.getpid(),'uid':os.getuid()})
    handle=None
    try:
        if starttime(cfg['pid'])!=cfg['starttime']:raise RuntimeError('identity_mismatch')
        handle=os.pidfd_open(cfg['pid'],0)
        if starttime(cfg['pid'])!=cfg['starttime']:raise RuntimeError('identity_mismatch')
        signal.pidfd_send_signal(handle,signal.SIGUSR1)
        emit({'type':'operation_result','kind':'signal','ok':True,'targetStarttime':cfg['starttime']})
    except OSError as e:emit({'type':'operation_result','kind':'signal','ok':False,'errno':e.errno})
    except RuntimeError:emit({'type':'operation_result','kind':'signal','ok':False,'error':'identity_mismatch'})
    finally:
        if handle is not None:os.close(handle)
elif mode=='effects':
    cfg=json.loads(os.environ['S1R1_CASE']);emit({'type':'workload_ready','pid':os.getpid(),'uid':os.getuid()})
    ready_read,ready_write=os.pipe()
    first=os.fork()
    if first==0:
        os.close(ready_read)
        os.setsid();second=os.fork()
        if second>0:os._exit(0)
        end=time.monotonic()+5;first_write=True
        while time.monotonic()<end:
            with open(cfg['path'],'a') as f:f.write('owned_effect\n')
            if first_write:
                os.write(ready_write,json.dumps({'pid':os.getpid(),'starttime':starttime(os.getpid()),'bytesWritten':len('owned_effect\n')}).encode());os.close(ready_write);first_write=False
            time.sleep(.05)
        os._exit(0)
    os.close(ready_write)
    os.waitpid(first,0)
    handshake=None
    if select.select([ready_read],[],[],2)[0]:
        raw=os.read(ready_read,1024)
        if raw:handshake=json.loads(raw)
    os.close(ready_read)
    # Ready child deliberately exits; subreaper must reclaim the escaped descendant.
    time.sleep(.15);emit({'type':'operation_result','kind':'effects','acknowledged':True,'writerHandshake':handshake});raise SystemExit(0)
else:raise SystemExit(97)
