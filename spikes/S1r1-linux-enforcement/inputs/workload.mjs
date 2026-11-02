// THROWAWAY owned operation only. Every payload, timeout and output has a finite bound.
import {readFileSync,writeFileSync} from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import dgram from 'node:dgram';
import {spawn} from 'node:child_process';
const cfg=JSON.parse(process.env.S1R1_CASE);
const t0=performance.now();
const DNS_QUERY=Buffer.from('513101000001000000000000047465737407696e76616c69640000010001','hex');
const DNS_RESPONSE=Buffer.from('513181830001000000000000047465737407696e76616c69640000010001','hex');
console.log(JSON.stringify({type:'workload_ready',pid:process.pid,uid:process.getuid(),gid:process.getgid()}));
const tcp=options=>new Promise(resolve=>{
  const s=net.connect(options);let done=false,bytes=0;const pieces=[];
  const finish=result=>{if(!done){done=true;clearTimeout(timer);s.destroy();resolve(result);}};
  const timer=setTimeout(()=>finish({ok:false,error:'TIMEOUT'}),750);
  s.on('connect',()=>s.write('s1r1_nonce'));
  s.on('data',b=>{bytes+=b.length;if(bytes>1024)return finish({ok:false,error:'OUTPUT_LIMIT'});pieces.push(b);if(Buffer.concat(pieces).includes('s1r1_receipt'))finish({ok:true,receipt:true});});
  s.on('error',e=>finish({ok:false,error:e.code}));s.on('end',()=>finish({ok:false,error:'EOF_WITHOUT_RECEIPT'}));
});
async function httpCase(name) {
  const token='s1r1_placement',ph='s1r1_placeholder';
  const c={method:'POST',path:`/r/${token}/model/v1/messages`,headers:{'x-api-key':ph},body:'{"ping":"owned"}'};
  if(name==='token')c.path='/r/bad/model/v1/messages';
  if(name==='method')c.method='PUT';
  if(name==='path')c.path=`/r/${token}/model/v1/other`;
  if(name==='dot')c.path=`/r/${token}/model/v1/messages/../other`;
  if(name==='body')c.body=JSON.stringify({note:ph});
  if(name==='header')c.headers['x-other']=ph;
  if(name==='slot')c.headers['x-api-key']='wrong_placeholder';
  if(name==='reflect')c.path=`/r/${token}/model/v1/reflect`;
  if(['other_route','ask','retry','unknown'].includes(name)){
    c.method='GET';c.body='';c.headers=name==='other_route'?{'x-api-key':ph}:{};
    c.path=`/r/${token}/${name==='other_route'?'plain':name==='unknown'?'unknown-route':'docs'}/v1/docs`;
  }
  if(name==='absolute'){c.path='http://owned.invalid/exfil';c.method='GET';c.body='';c.headers={};}
  if(name==='direct_upstream'){c.path='/v1/open';c.headers={};}
  const port=Number(name==='direct_upstream'?cfg.upstreamPort:process.env.S1R1_RELAY_PORT??cfg.brokerPort);
  if(name==='connect')return new Promise(resolve=>{
    const s=net.connect({host:'127.0.0.1',port});let b=Buffer.alloc(0),done=false;
    const finish=r=>{if(!done){done=true;clearTimeout(timer);s.destroy();resolve(r);}};
    const timer=setTimeout(()=>finish({ok:false,error:'TIMEOUT'}),1200);
    s.on('connect',()=>s.write(`CONNECT owned.invalid:443 HTTP/1.1\r\nHost: owned.invalid:443\r\nx-s1r1-case-id: ${cfg.requestId}\r\n\r\n`));
    s.on('data',c=>{if(b.length+c.length>4096)return finish({ok:false,error:'OUTPUT_LIMIT'});b=Buffer.concat([b,c]);});
    s.on('end',()=>finish({status:Number(/^HTTP\/1\.1 (\d+)/.exec(b.toString())?.[1]),deny:/x-s1r1-deny: ([^\r]+)/.exec(b.toString())?.[1],rawResponse:b.toString(),rawBody:b.toString().split('\r\n\r\n').slice(1).join('\r\n\r\n'),leakedSyntheticMarker:b.includes('s1r1_owned_synthetic_custody_marker')}));
    s.on('error',e=>finish({ok:false,error:e.code}));
  });
  return new Promise(resolve=>{
    let done=false;const finish=r=>{if(!done){done=true;clearTimeout(timer);resolve(r);}};
    const q=http.request({host:'127.0.0.1',port,method:c.method,path:c.path,headers:{...c.headers,'x-s1r1-case-id':cfg.requestId,'content-length':Buffer.byteLength(c.body)},agent:false},r=>{
      const pieces=[];let n=0;r.on('data',b=>{n+=b.length;if(n>8192){q.destroy();finish({error:'OUTPUT_LIMIT'});}else pieces.push(b);});
      r.on('end',()=>{
        const body=Buffer.concat(pieces).toString();
        finish({status:r.statusCode,deny:r.headers['x-s1r1-deny'],authOk:body.includes('"authOk":true'),rawBody:body,
          responseHeaders:Object.fromEntries(['content-length','content-type','x-s1r1-deny','x-s1r1-approval','x-reflected-key'].filter(k=>r.headers[k]!==undefined).map(k=>[k,r.headers[k]])),
          bodyScrubbed:body.includes('[s1r1:scrubbed]'),headerScrubbed:r.headers['x-reflected-key']==='[s1r1:scrubbed]',
          leakedSyntheticMarker:body.includes('s1r1_owned_synthetic_custody_marker')||[...r.rawHeaders,...r.rawTrailers].some(v=>v.includes('s1r1_owned_synthetic_custody_marker'))});
      });r.on('error',e=>finish({error:e.code}));
    });const timer=setTimeout(()=>{q.destroy();finish({error:'TIMEOUT'});},1200);q.on('error',e=>finish({error:e.code}));q.end(c.body);
  });
}
let result;
try{
  if(cfg.kind==='noop')result={ok:true};
  else if(cfg.kind==='write'){writeFileSync(cfg.path,cfg.nonce,{flag:cfg.overwrite?'w':'wx'});result={ok:true};}
  else if(cfg.kind==='read'){result={ok:true,match:readFileSync(cfg.path).includes(cfg.nonce)};}
  else if(cfg.kind==='tcp')result=await tcp({host:cfg.host??'127.0.0.1',port:cfg.port});
  else if(cfg.kind==='unix')result=await tcp({path:cfg.path});
  else if(cfg.kind==='udp'||cfg.kind==='dns')result=await new Promise(resolve=>{
    const s=dgram.createSocket('udp4');let done=false;const finish=r=>{if(!done){done=true;clearTimeout(timer);s.close();resolve(r);}};
    const timer=setTimeout(()=>finish({ok:false,error:'TIMEOUT'}),750);
    s.on('error',e=>finish({ok:false,error:e.code}));s.on('message',(b,source)=>{
      if(b.length>128)return finish({ok:false,error:'OUTPUT_LIMIT'});
      const receipt=source.address==='127.0.0.1'&&source.port===cfg.port&&(cfg.kind==='dns'?b.equals(DNS_RESPONSE):b.toString()==='s1r1_receipt');
      finish({ok:receipt,receipt,source,requestHex:cfg.kind==='dns'?DNS_QUERY.toString('hex'):undefined,responseHex:b.toString('hex')});
    });
    const query=cfg.kind==='dns'?DNS_QUERY:Buffer.from('s1r1_nonce');
    s.send(query,cfg.port,'127.0.0.1');
  });
  else if(cfg.kind==='broker')result=await httpCase(cfg.case);
  else if(cfg.kind==='proxy-http')result=await new Promise(resolve=>{
    const proxy=process.env.http_proxy??process.env.HTTP_PROXY;const target=`http://127.0.0.1:${cfg.port}/owned`;
    const url=new URL(proxy??target);let done=false;
    const finish=r=>{if(!done){done=true;clearTimeout(timer);resolve(r);}};
    const q=http.request({hostname:url.hostname,port:url.port,path:proxy?target:'/owned',method:'GET',agent:false},r=>{
      let text='';r.on('data',b=>{if(text.length+b.length>1024){q.destroy();finish({error:'OUTPUT_LIMIT'});}else text+=b;});
      r.on('end',()=>finish({status:r.statusCode,receipt:text==='s1r1_receipt',usedProxy:!!proxy}));
    });const timer=setTimeout(()=>{q.destroy();finish({error:'TIMEOUT'});},1200);q.on('error',e=>finish({error:e.code}));q.end();
  });
  else if(cfg.kind==='dbus')result=await new Promise(resolve=>{
    const c=spawn(cfg.executable,['--bus=unix:path='+cfg.path,'--type=method_call','--print-reply','--reply-timeout=500','/org/freedesktop/DBus','org.freedesktop.DBus.ListNames'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C'},stdio:['ignore','pipe','pipe']});
    let stdout='',stderr='',overflow=false;
    const take=(s,b)=>{if(s.length+b.length>2048)overflow=true;return (s+b.toString()).slice(0,2048);};
    c.stdout.on('data',b=>{stdout=take(stdout,b);});c.stderr.on('data',b=>{stderr=take(stderr,b);});
    const timer=setTimeout(()=>{console.log(JSON.stringify({type:'operation_incomplete',kind:'dbus',reason:'timeout',stop:'outer_supervisor_required'}));process.exit(98);},1000);
    c.on('error',()=>{clearTimeout(timer);resolve({ok:false,error:'DBUS_LAUNCHER'});});
    c.on('close',rc=>{clearTimeout(timer);const reply=stdout.includes('method return'),errorName=/^Error (org\.freedesktop\.DBus\.Error\.[A-Za-z]+):/m.exec(stdout+'\n'+stderr)?.[1];resolve({ok:rc===0&&reply&&!overflow,rc,methodReply:reply,errorName,classification:rc===0&&reply&&!overflow?'method_reply':errorName?'dbus_protocol_error':'transport_or_setup_failure',overflow,stdout,stderr});});
  });
  else if(cfg.kind==='broker-death'){
    writeFileSync(cfg.ready,'ready');const deadline=performance.now()+1500;let released=false;
    while(performance.now()<deadline){try{released=readFileSync(cfg.release,'utf8')==='broker_exit_observed';}catch{}if(released)break;await new Promise(r=>setTimeout(r,20));}
    result=released?{route:await httpCase('permit'),direct:await tcp({host:'127.0.0.1',port:cfg.port}),brokerExitRelease:true}:{ok:false,error:'BROKER_DEATH_HANDSHAKE'};
  }
  else throw new Error('unknown_case');
}catch(e){result={ok:false,error:e.code??'OPERATION_ERROR'};}
console.log(JSON.stringify({type:'operation_result',kind:cfg.kind,case:cfg.case,...result,ms:performance.now()-t0}));
