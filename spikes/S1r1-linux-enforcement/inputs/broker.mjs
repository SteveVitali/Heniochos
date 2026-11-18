// THROWAWAY S1r1 broker and owned upstream. Synthetic credentials only.
import http from 'node:http';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const MARKER = 's1r1_owned_synthetic_custody_marker';
const PLACEHOLDER = 's1r1_placeholder';
const TOKEN = 's1r1_placement';
const decisions = [];
const upstreamReceipts=[];
let policyVersion = 1, gate = true, upstreamCount = 0, authOk = 0, authBad = 0;
const cap = 8192;
function body(req) {
  return new Promise((resolve, reject) => {
    const chunks=[]; let bytes=0;
    const timer=setTimeout(()=>{req.destroy();reject(new Error('deadline'));},1000);
    req.on('data', c=>{bytes+=c.length;if(bytes>cap){req.destroy();reject(new Error('size'));}else chunks.push(c);});
    req.on('end',()=>{clearTimeout(timer);resolve(Buffer.concat(chunks));});
    req.on('error',()=>{clearTimeout(timer);reject(new Error('request'));});
  });
}
function send(res,status,data,headers={}) {
  const b=Buffer.from(typeof data==='string'?data:JSON.stringify(data));
  res.writeHead(status,{'content-length':b.length,'content-type':'application/json',connection:'close',...headers});res.end(b);
}
function request(port,path,method,headers,data) {
  return new Promise(resolve=>{
    let done=false;const finish=r=>{if(!done){done=true;clearTimeout(timer);resolve(r);}};
    const q=http.request({host:'127.0.0.1',port,path,method,headers,agent:false},r=>{
      const chunks=[];let n=0;r.on('data',c=>{n+=c.length;if(n>cap){q.destroy();finish(null);}else chunks.push(c);});
      r.on('end',()=>finish({status:r.statusCode,headers:r.headers,body:Buffer.concat(chunks)}));r.on('error',()=>finish(null));
    });const timer=setTimeout(()=>{q.destroy();finish(null);},1000);q.on('error',()=>finish(null));q.end(data);
  });
}
const listen=(server,...args)=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(...args,resolve);});
let upstream,broker,tcpBroker;
async function init(root) {
  writeFileSync(join(root,'custody.txt'),MARKER,{mode:0o600});
  upstream=http.createServer(async(req,res)=>{
    let data;try{data=await body(req);}catch{return send(res,413,{});}
    if(upstreamReceipts.length>=2048)return send(res,503,{});
    upstreamCount++;
    const isModel=['/v1/messages','/v1/reflect'].includes(req.url);const good=req.headers['x-api-key']===MARKER;
    upstreamReceipts.push({requestId:req.headers['x-s1r1-case-id']??null,path:req.url,method:req.method,credential:good?'owned_marker':req.headers['x-api-key']?'other':'missing',bodyBytes:data.length,bodySha256:createHash('sha256').update(data).digest('hex')});
    if(isModel){if(good)authOk++;else authBad++;}
    if(req.url==='/v1/reflect')return send(res,200,{reflected:MARKER},{'x-reflected-key':MARKER});
    send(res,isModel&&!good?401:200,{authOk:!isModel||good,nonce:'s1r1_upstream_receipt'});
  });
  await listen(upstream,0,'127.0.0.1');const up=upstream.address().port;
  const handler=async(req,res)=>{
    const finish=(status,basis,data={},headers={})=>{
      if(decisions.length>=2048){send(res,503,{});return;}
      decisions.push({kind:'egress.request.decided',requestId:req.headers['x-s1r1-case-id']??null,policyVersion,method:req.method,requestPath:req.url,status,basis});
      send(res,status,data,status===200?headers:{'x-s1r1-deny':basis,...headers});
    };
    if(/^https?:\/\//i.test(req.url)){req.resume();return finish(403,'host_not_allowed');}
    const m=/^\/r\/([^/]+)\/([^/]+)(\/.*)$/.exec(req.url);
    if(!m){req.resume();return finish(400,'bad_request');}
    const [,token,route,path]=m;
    if(token!==TOKEN){req.resume();return finish(407,'proxy_auth_required');}
    if(!['model','docs','plain'].includes(route)){req.resume();return finish(403,'default_deny');}
    if(route==='docs'&&policyVersion===1){req.resume();return finish(403,'approval_required',{}, {'x-s1r1-approval':'owned-apr-1'});}
    if(/%|\.\.|\/\/|\\|\?/.test(path)){req.resume();return finish(403,'path_refused');}
    const paths=route==='model'?['/v1/messages','/v1/reflect']:['/v1/docs'];
    if(!paths.includes(path)){req.resume();return finish(403,'path_not_allowed');}
    if(req.method!==(route==='model'?'POST':'GET')){req.resume();return finish(403,'method_not_allowed');}
    let data;try{data=await body(req);}catch{return finish(413,'body_too_large_or_timeout');}
    if(data.includes(PLACEHOLDER))return finish(403,'placeholder_misplaced');
    for(const [k,v] of Object.entries(req.headers))if(String(v).includes(PLACEHOLDER)&&!(route==='model'&&k==='x-api-key'))return finish(403,'placeholder_misplaced');
    if(route==='model'&&req.headers['x-api-key']!==PLACEHOLDER)return finish(403,'credential_slot_mismatch');
    if(route==='model'&&!gate)return finish(403,'budget_exhausted');
    const headers={'content-length':data.length,'x-s1r1-case-id':req.headers['x-s1r1-case-id']??''};if(route==='model')headers['x-api-key']=MARKER;
    const response=await request(up,path,req.method,headers,data);
    if(!response)return finish(502,'upstream_unreachable');
    const output=response.body.toString().split(MARKER).join('[s1r1:scrubbed]');
    const reflected=response.headers['x-reflected-key'];
    finish(response.status,'grant',output,reflected?{'x-reflected-key':String(reflected).split(MARKER).join('[s1r1:scrubbed]')}:{});
  };
  const setup=server=>{
    server.requestTimeout=1500;server.headersTimeout=1000;server.maxHeadersCount=32;
    server.on('connection',s=>s.setTimeout(2000,()=>s.destroy()));
    server.on('connect',(req,s)=>{
      if(decisions.length>=2048){s.destroy();return;}
      decisions.push({kind:'egress.request.decided',requestId:req.headers['x-s1r1-case-id']??null,policyVersion,method:'CONNECT',requestPath:req.url,status:403,basis:'host_not_allowed'});
      s.end('HTTP/1.1 403 Forbidden\r\nx-s1r1-deny: host_not_allowed\r\ncontent-length: 0\r\nconnection: close\r\n\r\n');
    });
    server.on('clientError',(_,s)=>s.destroy());return server;
  };
  broker=setup(http.createServer(handler));tcpBroker=setup(http.createServer(handler));
  await listen(broker,join(root,'broker.sock'));await listen(tcpBroker,0,'127.0.0.1');
  return {upstreamPort:up,brokerPort:tcpBroker.address().port,socket:join(root,'broker.sock'),custody:join(root,'custody.txt')};
}
process.on('message',async m=>{
  if(m.type==='init'){try{process.send({id:m.id,type:'ready',...await init(m.root)});}catch{process.send({id:m.id,type:'refusal',reason:'fixture_setup'});}}
  else if(m.type==='policy'){policyVersion=m.version;process.send({id:m.id,type:'policy_ack',version:policyVersion});}
  else if(m.type==='gate'){gate=m.enabled;process.send({id:m.id,type:'gate_ack',enabled:gate});}
  else if(m.type==='stats')process.send({id:m.id,type:'stats',upstreamCount,authOk,authBad,decisions:[...decisions],upstreamReceipts:[...upstreamReceipts]});
  else if(m.type==='terminate_owned_fixture')process.kill(process.pid,'SIGKILL');
});
process.on('disconnect',()=>process.exit(0));
