#!/usr/bin/env python3
"""THROWAWAY: explicit ABI masks; absent requested dimensions refuse before exec."""
import ctypes, json, os, platform, sys

def refusal(reason, **facts):
    print(json.dumps({"type":"prerequisite_refusal","reason":reason,**facts}), file=sys.stderr)
    raise SystemExit(97)

if sys.platform != "linux" or platform.machine() != "x86_64":
    refusal("unsupported_syscall_architecture")
libc = ctypes.CDLL(None, use_errno=True)
libc.syscall.restype = ctypes.c_long
class Ruleset(ctypes.Structure):
    _fields_ = [("fs",ctypes.c_uint64),("net",ctypes.c_uint64),("scope",ctypes.c_uint64)]
class PathRule(ctypes.Structure):
    _pack_ = 1
    _fields_ = [("allowed",ctypes.c_uint64),("fd",ctypes.c_int32)]
class PortRule(ctypes.Structure):
    _fields_ = [("allowed",ctypes.c_uint64),("port",ctypes.c_uint64)]
def sc(n,*args):
    result=libc.syscall(ctypes.c_long(n),*args)
    if result < 0: refusal("landlock_syscall", syscall=n, errno=ctypes.get_errno())
    return result
abi=sc(444,None,ctypes.c_size_t(0),ctypes.c_uint(1))
args=sys.argv[1:]; paths=[]; net=False; scope=False; ports=[]; require_full=False; required_implemented_abi=0
while args and args[0] != "--":
    key=args.pop(0)
    if key in ("--rw","--ro","--rx"): paths.append((key,args.pop(0)))
    elif key=="--deny-tcp": net=True
    elif key=="--scope": scope=True
    elif key=="--connect": net=True; ports.append(int(args.pop(0)))
    elif key=="--require-full-network": require_full=True
    elif key=="--require-implemented-abi": required_implemented_abi=int(args.pop(0))
    elif key=="--report":
        print(json.dumps({"abi":abi,"implementedAbi":6,"fsMask":32767,"netMask":3,"scopeMask":3}))
        raise SystemExit(0)
    else: refusal("invalid_argument")
if require_full: refusal("backend_dimension_missing", dimension="udp_dns_address_filter", abi=abi)
if required_implemented_abi>6:refusal('backend_dimension_missing',dimension='implemented_abi_mask',requestedAbi=required_implemented_abi,implementedAbi=6,abi=abi)
if abi<3: refusal("backend_dimension_missing", dimension="refer_truncate",abi=abi,requiredAbi=3)
if net and abi<4: refusal("backend_dimension_missing",dimension="tcp",abi=abi,requiredAbi=4)
if scope and abi<6: refusal("backend_dimension_missing",dimension="abstract_socket_signal",abi=abi,requiredAbi=6)
if not args or len(args)<2: refusal("missing_workload")
# ABI3 fs mask deliberately excludes ABI5 IOCTL_DEV; never claim all future rights.
fs=(1<<15)-1
attr=Ruleset(fs,3 if net else 0,3 if scope else 0)
size=24 if scope else 16 if net else 8
rs=sc(444,ctypes.byref(attr),ctypes.c_size_t(size),ctypes.c_uint(0))
for mode,path in paths:
    fd=os.open(path,os.O_PATH|os.O_CLOEXEC)
    directory=os.path.isdir(path)
    rights=fs if mode=="--rw" else ((1<<2)|(1<<3)|(1 if mode=="--rx" else 0))
    if not directory: rights &= (1|(1<<1)|(1<<2)|(1<<14))
    rule=PathRule(rights,fd)
    sc(445,ctypes.c_int(rs),ctypes.c_int(1),ctypes.byref(rule),ctypes.c_uint(0)); os.close(fd)
for port in ports:
    if not 1<=port<=65535: refusal("invalid_port")
    rule=PortRule(2,port)
    sc(445,ctypes.c_int(rs),ctypes.c_int(2),ctypes.byref(rule),ctypes.c_uint(0))
if libc.prctl(38,1,0,0,0): refusal("no_new_privs",errno=ctypes.get_errno())
sc(446,ctypes.c_int(rs),ctypes.c_uint(0)); os.close(rs)
print(json.dumps({"type":"landlock_applied","abi":abi,"implementedAbi":6,"fsMask":fs,"netMask":attr.net,"scopeMask":attr.scope}),file=sys.stderr,flush=True)
os.execve(args[1],args[1:],dict(os.environ))
