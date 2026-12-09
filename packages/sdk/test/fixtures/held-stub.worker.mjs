// T94n.9a AC5's stub of the Messages route, served from a worker thread so that it answers while the
// test's own thread is blocked (T43's form, `budget/test/lease.test.ts`). It listens on `127.0.0.1`
// (port 0) only and dials nothing. The first request's arrival is posted with its body; the worker then
// waits, at most 10 s, on the release flag (`flag[1]`), answers on the raw socket with
// `connection: close` and ends it, and on that socket's `'end'` (the client's FIN, once it has read the
// response's end) sets `flag[0]` and wakes the test's thread. A later request is answered at once.
import net from "node:net";
import { parentPort, workerData } from "node:worker_threads";

const { flag, response } = workerData;
const head = [
  `HTTP/1.1 ${String(response.status)} OK`,
  ...Object.entries(response.headers)
    .filter(
      ([k]) => !["content-length", "connection", "transfer-encoding"].includes(k.toLowerCase()),
    )
    .map(([k, v]) => `${k}: ${String(v)}`),
  `content-length: ${String(Buffer.byteLength(response.body))}`,
  "connection: close",
  "",
  "",
].join("\r\n");
let requests = 0;

/** Reads one request whole: its head, then its body by `content-length` or by chunks. */
function onRequest(socket, done) {
  let buffered = Buffer.alloc(0);
  const read = (chunk) => {
    buffered = Buffer.concat([buffered, chunk]);
    const end = buffered.indexOf("\r\n\r\n");
    if (end < 0) {
      return;
    }
    const lines = buffered.subarray(0, end).toString();
    const rest = buffered.subarray(end + 4);
    let body;
    if (/transfer-encoding:\s*chunked/iu.test(lines)) {
      const parts = [];
      let at = 0;
      for (;;) {
        const eol = rest.indexOf("\r\n", at);
        if (eol < 0) {
          return;
        }
        const size = Number.parseInt(rest.subarray(at, eol).toString(), 16);
        if (rest.length < eol + 2 + size + 2) {
          return;
        }
        if (size === 0) {
          break;
        }
        parts.push(rest.subarray(eol + 2, eol + 2 + size));
        at = eol + 2 + size + 2;
      }
      body = Buffer.concat(parts);
    } else {
      const length = Number(/content-length:\s*(\d+)/iu.exec(lines)?.[1] ?? 0);
      if (rest.length < length) {
        return;
      }
      body = rest.subarray(0, length);
    }
    socket.off("data", read);
    done(body);
  };
  socket.on("data", read);
}

const server = net.createServer((socket) => {
  onRequest(socket, (body) => {
    requests += 1;
    if (requests > 1) {
      parentPort.postMessage({ again: requests });
      socket.end(head + response.body);
      return;
    }
    socket.once("end", () => {
      Atomics.store(flag, 0, 1);
      Atomics.notify(flag, 0);
    });
    parentPort.postMessage({ arrived: new Uint8Array(body) });
    // Blocks this thread until the test's thread releases it, then answers and ends the socket.
    Atomics.wait(flag, 1, 0, 10_000);
    socket.end(head + response.body);
  });
});
server.listen(0, "127.0.0.1", () => parentPort.postMessage({ port: server.address().port }));
