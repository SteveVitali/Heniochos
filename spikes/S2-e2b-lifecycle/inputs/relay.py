# In-sandbox loopback relay for the S2 spike (throwaway).
# Listens on 127.0.0.1:3128 inside the sandbox and carries each accepted TCP
# connection over this process's stdout/stdin as base64 lines, so the harness
# (outside the sandbox) can join it to a host-side endpoint. No credentials,
# no network access of its own.
#   stdout: "D <id> <b64>\n" data, "E <id>\n" end, "R\n" ready
#   stdin:  "D <id> <b64>\n" data, "E <id>\n" end
import base64, socket, sys, threading

conns = {}
lock = threading.Lock()
out_lock = threading.Lock()

def emit(line):
    with out_lock:
        sys.stdout.write(line + "\n")
        sys.stdout.flush()

def pump(cid, s):
    try:
        while True:
            b = s.recv(16384)
            if not b:
                break
            emit("D %d %s" % (cid, base64.b64encode(b).decode()))
    except OSError:
        pass
    emit("E %d" % cid)

def reader():
    for line in sys.stdin:
        parts = line.strip().split(" ")
        if not parts or not parts[0]:
            continue
        cid = int(parts[1])
        with lock:
            s = conns.get(cid)
        if s is None:
            continue
        if parts[0] == "D":
            try:
                s.sendall(base64.b64decode(parts[2]))
            except OSError:
                pass
        elif parts[0] == "E":
            try:
                s.shutdown(socket.SHUT_WR)
            except OSError:
                pass

def main():
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind(("127.0.0.1", 3128))
    srv.listen(16)
    threading.Thread(target=reader, daemon=True).start()
    emit("R")
    n = 0
    while True:
        s, _ = srv.accept()
        n += 1
        with lock:
            conns[n] = s
        threading.Thread(target=pump, args=(n, s), daemon=True).start()

main()
