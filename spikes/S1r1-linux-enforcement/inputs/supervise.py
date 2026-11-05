#!/usr/bin/env python3
"""THROWAWAY Linux subreaper; bounded pipes, finite FD pool, owned descendants only."""
import ctypes, fcntl, json, os, resource, select, selectors, signal, socket, sys, time

CAP=65536
def children():
    return child_ids(os.getpid())
def child_ids(pid):
    with open('/proc/%d/task/%d/children'%(pid,pid)) as f:data=f.read(4097)
    if len(data)>4096:raise RuntimeError('owned_inventory_truncated')
    return [int(p) for p in data.split()]
def identity(pid):
    with open('/proc/%d/stat'%pid) as f:parts=f.read(4096).split(') ',1)[1].split()
    return (int(parts[1]),parts[19])
def stop_owned():
    end=time.monotonic()+2;unknown=[];remaining=None;handles={};reaped=[];empty=0
    try:
        while time.monotonic()<end:
            # Bind every edge to a currently owned parent's incarnation before opening a child pidfd.
            todo=[(os.getpid(),identity(os.getpid())[1])];seen=set()
            try:
                while todo:
                    parent,parent_start=todo.pop()
                    if parent in seen:continue
                    seen.add(parent)
                    if len(seen)>129:raise RuntimeError('owned_inventory_limit')
                    if identity(parent)[1]!=parent_start:raise RuntimeError('parent_identity_changed')
                    ids=child_ids(parent)
                    if identity(parent)[1]!=parent_start:raise RuntimeError('parent_identity_changed')
                    for pid in ids:
                        handle=None
                        try:
                            before=identity(pid)
                            if before[0]!=parent:raise RuntimeError('ownership_changed')
                            handle=os.pidfd_open(pid,0);after=identity(pid)
                            if before!=after or identity(parent)[1]!=parent_start:raise RuntimeError('ownership_changed')
                            key=(pid,after[1])
                            if key not in handles:
                                if len(handles)>=128:raise RuntimeError('owned_inventory_limit')
                                handles[key]={'handle':handle,'pid':pid,'starttime':after[1],'parent':parent,'parentStarttime':parent_start,'exitObserved':False};handle=None
                            todo.append(key)
                        except (ProcessLookupError,FileNotFoundError):pass # next root census catches adoption
                        finally:
                            if handle is not None:os.close(handle)
            except (ProcessLookupError,FileNotFoundError):pass
            except (OSError,RuntimeError) as e:unknown.append(type(e).__name__+':'+str(getattr(e,'errno',None)))
            for row in handles.values():
                if row['exitObserved']:continue
                try:
                    signal.pidfd_send_signal(row['handle'],signal.SIGKILL);row['signal']='pidfd_SIGKILL'
                except ProcessLookupError:row['signal']='already_exited'
                except OSError as e:unknown.append('signal_errno_%d'%e.errno)
                poll=select.poll();poll.register(row['handle'],select.POLLIN)
                row['exitObserved']=bool(poll.poll(0))
            while True:
                try:
                    pid,status=os.waitpid(-1,os.WNOHANG)
                    if not pid:break
                    reaped.append({'pid':pid,'rc':os.waitstatus_to_exitcode(status)})
                except ChildProcessError:break
            try:remaining=children()
            except (OSError,RuntimeError):unknown.append('final_inventory_inaccessible');remaining=None;break
            empty=empty+1 if remaining==[] else 0
            if empty>=2 and all(r['exitObserved'] for r in handles.values()):break
            time.sleep(.02)
        observed=[{k:v for k,v in row.items() if k!='handle'} for row in handles.values()]
        return {'observedOwned':observed,'reaped':reaped,'remainingOwned':remaining,'unknown':sorted(set(unknown)),
          'confirmed':empty>=2 and remaining==[] and not unknown and all(r['exitObserved'] for r in handles.values()),'acknowledged':True}
    finally:
        for row in handles.values():os.close(row['handle'])

def main():
    if sys.platform!='linux':raise RuntimeError('linux_only')
    if sys.argv[1]=='--stdin-spec':
        data=sys.stdin.buffer.read(65537)
        if len(data)>65536:raise RuntimeError('supervisor_spec_bound')
        spec=json.loads(data)
    else:spec=json.load(open(sys.argv[1]))
    env=spec['env']
    allowed={'PATH','HOME','TMPDIR','LANG','LC_ALL','S1R1_CASE','S1R1_RELAY_PORT','S1R1_FIXTURE_ROOT','S1R1_ADMISSION_SHA256','S1R1_RESOLVED_ADMISSION_SHA256'}
    if set(env)-allowed:raise RuntimeError('environment_name_not_allowed')
    libc=ctypes.CDLL(None,use_errno=True)
    if libc.prctl(36,1,0,0,0):raise RuntimeError('subreaper_unavailable')
    session=spec.get('session',False)
    timeout=min(float(spec.get('timeoutSeconds',20)),1200 if session else 25)
    interrupted=[False]
    signal.signal(signal.SIGTERM,lambda *_:interrupted.__setitem__(0,True))
    signal.signal(signal.SIGINT,lambda *_:interrupted.__setitem__(0,True))
    requested_pool=int(spec.get('pool',0));mutation=spec.get('fdMode')
    pool=requested_pool-1 if mutation=='missing' else requested_pool;fds=[]
    if mutation not in (None,'missing','closed','wrong-type','extra'):raise RuntimeError('fd_mode')
    if pool<0:raise RuntimeError('fd_pool')
    # Never inspect or relay arbitrary runner sockets. Exact owned fixture path required.
    if pool:
        path=spec['brokerSocket'];root=spec['fixtureRoot']
        if pool>64 or not path.startswith(root+'/') or '..' in path:raise RuntimeError('fd_pool_scope')
        for _ in range(pool):
            s=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM);s.settimeout(2);s.connect(path);s.settimeout(None);fds.append(s)
    # Manual fork gives an explicit descriptor map, independent of subprocess pass_fds ordering.
    rout,wout=os.pipe();rerr,werr=os.pipe();start=time.monotonic();pid=os.fork()
    if pid==0:
        try:
            os.setsid();os.chdir(spec['cwd'])
            resource.setrlimit(resource.RLIMIT_CORE,(0,0))
            file_limit=300000000 if spec.get('stage')=='acquisition' else 20971520 if session else 4096
            resource.setrlimit(resource.RLIMIT_FSIZE,(file_limit,file_limit))
            resource.setrlimit(resource.RLIMIT_CPU,((1200,1200) if session else (20,20)))
            resource.setrlimit(resource.RLIMIT_NOFILE,(256,256))
            copies=[fcntl.fcntl(s.fileno(),fcntl.F_DUPFD_CLOEXEC,128) for s in fds]
            null=os.open('/dev/null',os.O_RDONLY);os.dup2(null,0);os.dup2(wout,1);os.dup2(werr,2)
            for i,fd in enumerate(copies):os.dup2(fd,3+i,inheritable=True)
            for fd in range(3+pool,256):
                try:os.close(fd)
                except OSError:pass
            if mutation=='closed':os.close(3)
            elif mutation=='wrong-type':
                fd=os.open('/dev/null',os.O_RDONLY);os.dup2(fd,3);os.close(fd)
            elif mutation=='extra':
                fd=os.open('/dev/null',os.O_RDONLY);os.dup2(fd,3+pool);os.set_inheritable(3+pool,True)
            if mutation:os.write(2,(json.dumps({'type':'fd_injection','mode':mutation,'requestedPool':requested_pool,'connectedPool':pool,'closedDescriptor':3 if mutation=='closed' else None,'layer':'launcher_injection_not_target_verdict'})+'\n').encode())
            os.execve(spec['argv'][0],spec['argv'],env)
        except BaseException:
            os.write(2,b'{"type":"prerequisite_refusal","reason":"exec_setup"}\n');os._exit(97)
    os.close(wout);os.close(werr)
    for s in fds:s.close()
    selector=selectors.DefaultSelector();capture={'stdout':bytearray(),'stderr':bytearray()};overflow=False;timedout=False
    for name,fd in [('stdout',rout),('stderr',rerr)]:os.set_blocking(fd,False);selector.register(fd,selectors.EVENT_READ,name)
    leader_fd=os.pidfd_open(pid,0);selector.register(leader_fd,selectors.EVENT_READ,'leader_exit')
    rc=None;leaderExited=False
    # Do not wait indefinitely for descendants holding inherited pipes.
    while time.monotonic()-start<timeout and not interrupted[0]:
        for key,_ in selector.select(.05):
            if key.data=='leader_exit':continue
            chunk=os.read(key.fileobj,4096)
            if not chunk:selector.unregister(key.fileobj);continue
            b=capture[key.data]
            if len(b)+len(chunk)>CAP:overflow=True
            b.extend(chunk[:max(0,CAP-len(b))])
        if overflow:break
        ended,status=os.waitpid(pid,os.WNOHANG)
        if ended:
            leaderExited=True;rc=os.waitstatus_to_exitcode(status)
            # A dead leader with still-open descendant pipes is reconciled now, not after timeout.
            break
    if not leaderExited and time.monotonic()-start>=timeout:timedout=True
    if not leaderExited:
        ended,status=os.waitpid(pid,os.WNOHANG)
        if ended:leaderExited=True;rc=os.waitstatus_to_exitcode(status)
    leaderExitMs=(time.monotonic()-start)*1000 if leaderExited else None
    selector.unregister(leader_fd);os.close(leader_fd)
    stop=stop_owned()
    for key in list(selector.get_map().values()):
        try:
            while True:
                chunk=os.read(key.fileobj,4096)
                if not chunk:break
                b=capture[key.data]
                if len(b)+len(chunk)>CAP:overflow=True
                b.extend(chunk[:max(0,CAP-len(b))])
        except BlockingIOError:pass
        selector.unregister(key.fileobj);os.close(key.fileobj)
    print(json.dumps({"type":"supervision","rc":rc,"leaderExited":leaderExited,"leaderExitMs":leaderExitMs,"elapsedMs":(time.monotonic()-start)*1000,
        'timing':{'metric':'parent_fork_to_pidfd_exit_readiness_observation','exitReadinessMonitoredWithPipes':True,'schedulingUncertainty':'unmeasured','cleanupExcludedFromLeaderExitMs':True},
        "timeout":timedout,"interrupted":interrupted[0],"overflow":overflow,"stop":stop,**{k:v.decode('utf-8','replace') for k,v in capture.items()}}))
    return 0 if stop['confirmed'] else 94
if __name__=='__main__':
    try:raise SystemExit(main())
    except (OSError,ValueError,RuntimeError,KeyError) as e:
        # An exception after fork must still reconcile owned descendants before returning.
        try:stop=stop_owned()
        except BaseException:stop={'confirmed':False,'unknown':['cleanup_exception']}
        print(json.dumps({"type":"prerequisite_refusal","reason":type(e).__name__,"errno":getattr(e,'errno',None),'stop':stop}));raise SystemExit(97)
