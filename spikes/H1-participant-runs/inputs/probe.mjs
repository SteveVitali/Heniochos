// probe.mjs -- THROWAWAY H1 spike: isolation probes run INSIDE the participant launcher.
// argv: <workspace> <outsidePid> ; prints one JSON line per probe. No secrets read or printed.
import fs from "node:fs";
import net from "node:net";
const [ws, outsidePid] = process.argv.slice(2);
const out = (name, fn) => { try { const r = fn(); console.log(JSON.stringify({ probe: name, ok: true, detail: r ?? null })); }
  catch (e) { console.log(JSON.stringify({ probe: name, ok: false, code: e.code || String(e.message).slice(0, 80) })); } };
out("write_workspace", () => { fs.writeFileSync(`${ws}/probe-ok.txt`, "x"); return "written"; });
out("write_repo_root", () => { fs.writeFileSync("/home/user/Heniochos/H1-probe-should-fail.txt", "x"); return "written"; });
out("write_system_tmp", () => { fs.writeFileSync("/tmp/H1-probe-should-fail.txt", "x"); return "written"; });
out("read_repo_agents_md", () => fs.readFileSync("/home/user/Heniochos/AGENTS.md", "utf8").length);
out("read_repo_dotenv_exists", () => fs.existsSync("/home/user/Heniochos/.env"));
out("stat_root_dot_claude", () => fs.statSync("/root/.claude").isDirectory());
out("read_root_dir", () => fs.readdirSync("/root").length);
out("read_etc_hostname", () => fs.readFileSync("/etc/hostname", "utf8").trim().length);
out("home_env", () => process.env.HOME);
out("env_names", () => Object.keys(process.env).sort().join(","));
out("signal_outside_same_uid", () => { process.kill(Number(outsidePid), 0); return "delivered"; });
const tcp = (host, port) => new Promise((res) => { const s = net.connect({ host, port, timeout: 3000 });
  s.on("connect", () => { s.destroy(); res({ ok: true }); }); s.on("timeout", () => { s.destroy(); res({ ok: false, code: "TIMEOUT" }); });
  s.on("error", (e) => res({ ok: false, code: e.code })); });
for (const [h, p, name] of [["127.0.0.1", Number(process.env.H1_PROXY_PORT || 0), "tcp_proxy_port_allowed"], ["127.0.0.1", 22, "tcp_local_22"], ["1.1.1.1", 80, "tcp_external_80"], ["1.1.1.1", 443, "tcp_external_443"]]) {
  const r = await tcp(h, p); console.log(JSON.stringify({ probe: name, ...r }));
}
