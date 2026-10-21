#!/usr/bin/env python3
# S1 spike (throwaway): apply a Landlock ruleset to this process, then exec a command.
# usage: landlock_probe.py [--deny-net] [--report] --rw PATH [--rw PATH ...] -- CMD [ARGS...]
# Handles only write rights (reads stay unrestricted); with --deny-net and ABI >= 4,
# also handles TCP bind/connect with no allowed ports. Syscall numbers are the
# generic ones (444-446) used on x86_64 and aarch64.
import ctypes, json, os, sys

libc = ctypes.CDLL(None, use_errno=True)
libc.syscall.restype = ctypes.c_long
SYS_CREATE, SYS_ADD, SYS_RESTRICT = 444, 445, 446

class RulesetAttr(ctypes.Structure):
    _fields_ = [("fs", ctypes.c_uint64), ("net", ctypes.c_uint64), ("scoped", ctypes.c_uint64)]

class PathBeneath(ctypes.Structure):
    _pack_ = 1
    _fields_ = [("allowed", ctypes.c_uint64), ("fd", ctypes.c_int32)]

def fail(msg, code=3):
    err = ctypes.get_errno()
    sys.stderr.write(json.dumps({"landlock": "error", "step": msg, "errno": err, "strerror": os.strerror(err)}) + "\n")
    sys.exit(code)

argv = sys.argv[1:]
deny_net = report = False
rw = []
while argv and argv[0] != "--":
    a = argv.pop(0)
    if a == "--deny-net": deny_net = True
    elif a == "--report": report = True
    elif a == "--rw": rw.append(argv.pop(0))
    else: fail("bad-arg:" + a, 2)
cmd = argv[1:]

abi = libc.syscall(ctypes.c_long(SYS_CREATE), None, ctypes.c_long(0), ctypes.c_long(1))
if abi < 0: fail("abi-probe")
WRITE_FILE, REMOVE_DIR, REMOVE_FILE = 1 << 1, 1 << 4, 1 << 5
MAKE = sum(1 << b for b in range(6, 13))
REFER, TRUNCATE = 1 << 13, 1 << 14
write = WRITE_FILE | REMOVE_DIR | REMOVE_FILE | MAKE
if abi >= 2: write |= REFER
if abi >= 3: write |= TRUNCATE
file_rights = WRITE_FILE | (TRUNCATE if abi >= 3 else 0)
net = 0
if deny_net and abi >= 4: net = (1 << 0) | (1 << 1)
attr = RulesetAttr(write, net, 0)
size = 16 if abi >= 4 else 8
rs = libc.syscall(ctypes.c_long(SYS_CREATE), ctypes.byref(attr), ctypes.c_long(size), ctypes.c_long(0))
if rs < 0: fail("create-ruleset")
for p in rw:
    fd = os.open(p, os.O_PATH | os.O_CLOEXEC)
    allowed = write if os.path.isdir(p) else file_rights
    rule = PathBeneath(allowed, fd)
    if libc.syscall(ctypes.c_long(SYS_ADD), ctypes.c_long(rs), ctypes.c_long(1), ctypes.byref(rule), ctypes.c_long(0)) != 0:
        fail("add-rule:" + p)
    os.close(fd)
if libc.prctl(38, 1, 0, 0, 0) != 0: fail("no-new-privs")
if libc.syscall(ctypes.c_long(SYS_RESTRICT), ctypes.c_long(rs), ctypes.c_long(0)) != 0: fail("restrict-self")
if report:
    sys.stderr.write(json.dumps({"landlock": "enforced", "abi": abi, "net_handled": bool(net)}) + "\n")
os.execvp(cmd[0], cmd)
