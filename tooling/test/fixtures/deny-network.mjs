// Preload (fixture): every network route a Node process has (net, tls, http, https, http2, dns, dgram,
// fetch, WebSocket) records the attempt in globalThis.__network and throws, so that code run under it
// is shown to send nothing. Child processes are outside it; the overlap scan's only child is local git.
import dgram from "node:dgram";
import dns from "node:dns";
import http from "node:http";
import http2 from "node:http2";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";
import net from "node:net";
import tls from "node:tls";

const attempts = (globalThis.__network = []);
const deny = (label) =>
  function denied() {
    attempts.push(label);
    throw new Error(`network denied: ${label}`);
  };
for (const [mod, name] of [
  [net, "net"],
  [tls, "tls"],
  [http, "http"],
  [https, "https"],
  [http2, "http2"],
  [dns, "dns"],
  [dns.promises, "dns.promises"],
  [dgram, "dgram"],
]) {
  for (const key of Object.keys(mod)) {
    if (typeof mod[key] === "function" && !/^[A-Z]/.test(key)) {
      mod[key] = deny(`${name}.${key}`);
    }
  }
}
net.Socket.prototype.connect = deny("net.Socket.connect");
syncBuiltinESMExports();
for (const key of ["fetch", "WebSocket", "EventSource"]) {
  if (key in globalThis) {
    globalThis[key] = deny(key);
  }
}
