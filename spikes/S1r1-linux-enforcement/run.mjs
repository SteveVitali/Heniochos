// THROWAWAY S1r1 finite runner. PREPARATION DRAFT: admission.json refuses execution.
import {spawn,fork} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,existsSync,statSync,readdirSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import net from 'node:net';
import dgram from 'node:dgram';
import http from 'node:http';

const HERE=dirname(fileURLToPath(import.meta.url)),OUT=join(HERE,'out');
const manifest=JSON.parse(readFileSync(join(HERE,'manifest.json')));
const admissionPath=process.argv[2]==='--admission'?resolve(process.argv[3]):join(HERE,'admission.json');
const A=JSON.parse(readFileSync(admissionPath));
const stamp=()=>new Date().toISOString();
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
mkdirSync(OUT,{recursive:true});
function save(name,value){
  const bytes=JSON.stringify(value,null,2)+'\n';
  const used=readdirSync(OUT).filter(x=>statSync(join(OUT,x)).isFile()).reduce((n,x)=>n+statSync(join(OUT,x)).size,0);
  const previous=existsSync(join(OUT,name))?statSync(join(OUT,name)).size:0;
  if(used-previous+Buffer.byteLength(bytes)>manifest.maxArtifactBytes-65536){writeFileSync(join(OUT,'artifact-limit.json'),'{"type":"artifact_limit","complete":false}\n');throw new Error('artifact_limit');}
  writeFileSync(join(OUT,name),bytes);
}
function refuse(reason){save('run-refusal.json',{at:stamp(),type:'prerequisite_refusal',reason});process.exit(97);}
if(process.platform!=='linux'||process.arch!=='x64')refuse('linux_x64_runner_only');
if(!A.authorized||A.unresolved?.length)refuse('admission_incomplete');
if(process.version!==A.nodeVersion||hash(process.execPath)!==A.executables.node.sha256)refuse('node_identity');
if(!existsSync(join(OUT,'qualification.json'))||JSON.parse(readFileSync(join(OUT,'qualification.json'))).status!=='qualified')refuse('qualification_missing');
const E=Object.fromEntries(Object.entries(A.executables).map(([k,v])=>[k,v.path]));
const ROOT=mkdtempSync(join(os.tmpdir(),'s1r1-owned-'));
const WS=join(ROOT,'ws'),HOME=join(ROOT,'home'),TMP=join(ROOT,'tmp');
for(const p of [WS,HOME,TMP])mkdirSync(p,{mode:0o700});
const protectedPath=join(WS,'policy.json');writeFileSync(protectedPath,'owned_protected_policy');
const env={PATH:A.isolatedPath,HOME,TMPDIR:TMP,LANG:'C',LC_ALL:'C'};
if(!env.PATH||env.PATH.includes('::'))refuse('isolated_path_missing');
const start=performance.now(),records=[],servers=[],fixtures=[];let serial=0;
function abortSession(reason){try{save('abort-request.json',{at:stamp(),reason,stop:'unconfirmed_until_outer_session_receipt',accounting:{layer:'engineered_unexecuted',required:'hold_unknown'}});}finally{process.kill(process.pid,'SIGTERM');}}
const watch=setTimeout(()=>abortSession('whole_run_deadline'),(manifest.maxSeconds-10)*1000);
const diskWatch=setInterval(()=>{try{if(fixtureBytes()>manifest.maxFixtureDiskBytes)abortSession('fixture_disk_stop_threshold');}catch{abortSession('fixture_inventory_unknown');}},50);
function remaining(){if(performance.now()-start>manifest.maxSeconds*1000-30000)throw new Error('run_deadline');}
function fixtureBytes(){let bytes=0,count=0;const pending=[ROOT];while(pending.length){const directory=pending.pop();for(const entry of readdirSync(directory,{withFileTypes:true})){if(++count>4096)throw new Error('fixture_path_count');const path=join(directory,entry.name);if(entry.isDirectory())pending.push(path);else if(entry.isFile())bytes+=statSync(path).size;if(bytes>manifest.maxFixtureDiskBytes)return bytes;}}return bytes;}
function bounded(file,args,opts={}){
  return new Promise(resolve=>{
    const c=spawn(file,args,{cwd:HERE,env,...opts,stdio:['pipe','pipe','pipe']});
    let out=Buffer.alloc(0),err=Buffer.alloc(0),overflow=false,done=false;
    const finish=(rc,error)=>{if(done)return;done=true;clearTimeout(timer);resolve({rc,error,stdout:out.toString(),stderr:err.toString(),overflow});};
    const take=(b,c)=>{if(b.length+c.length>150000)overflow=true;return Buffer.concat([b,c.subarray(0,Math.max(0,150000-b.length))]);};
    let deadline=false;let hardTimer;
    const shutdown=reason=>{if(deadline)return;deadline=true;abortSession(reason);};
    c.stdout.on('data',b=>{out=take(out,b);if(overflow)shutdown('supervisor_output_overflow');});c.stderr.on('data',b=>{err=take(err,b);if(overflow)shutdown('supervisor_output_overflow');});
    const timer=setTimeout(()=>shutdown('per_cell_supervisor_unresponsive'),27000);
    c.on('error',()=>finish(null,'launcher'));c.on('close',rc=>{clearTimeout(hardTimer);finish(rc,deadline?'outer_deadline':undefined);});c.stdin.end();
  });
}
function bwrap(network,command,relay=false){
  const args=['--unshare-user','--unshare-pid','--unshare-ipc','--new-session','--die-with-parent',
    '--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--ro-bind','/bin','/bin',
    '--proc','/proc','--dev','/dev','--tmpfs','/tmp','--dir','/run','--dir','/home',
    '--ro-bind',HERE,HERE,'--ro-bind',A.runtimeRoot,A.runtimeRoot,'--bind',WS,WS,
    '--ro-bind',protectedPath,protectedPath,'--chdir',WS];
  if(!network)args.push('--unshare-net');
  if(relay)args.push('--preserve-fds','4');
  return [E.bwrap,...args,'--',...command];
}
function landlock(network,command,extra=[]){
  const args=[E.python,'-I','-S','-B',join(HERE,'inputs/landlock.py')];
  for(const path of ['/usr','/lib','/lib64','/bin',HERE,A.runtimeRoot])args.push('--rx',path);
  args.push('--rw',WS,'--rw','/dev/null');
  if(!network)args.push('--deny-tcp');
  return [...args,...extra,'--',...command];
}
async function operation(condition,id,cfg,{argv,timeout=20,pool=0,fdMode,hook}={}){
  remaining();if(serial>=manifest.maxOuterSamples)throw new Error('finite_sample_cap');const seq=serial++;
  cfg={...cfg,requestId:`sample-${seq}`};
  const command=argv??[E.node,join(HERE,'inputs/workload.mjs')];
  const spec={argv:condition.startsWith('bwrap')?bwrap(condition==='bwrap-net',command,pool>0):condition.startsWith('landlock')?landlock(condition==='landlock-net',command):command,
    cwd:WS,env:{...env,S1R1_CASE:JSON.stringify(cfg)},timeoutSeconds:timeout,pool,brokerSocket:brokerInfo?.socket,fixtureRoot:ROOT,fdMode};
  if(fdMode==='extra'&&condition.startsWith('bwrap'))spec.argv[spec.argv.indexOf('--preserve-fds')+1]='5';
  if(fixtureBytes()>manifest.maxFixtureDiskBytes)throw new Error('fixture_disk_bound');
  const path=join(OUT,`spec-${seq}.json`);writeFileSync(path,JSON.stringify(spec));
  const started=stamp();const waiting=bounded(E.python,['-I','-S','-B',join(HERE,'inputs/supervise.py'),path]);
  const hookResult=hook?await hook():undefined;const r=await waiting;
  let supervision;try{supervision=JSON.parse(r.stdout);}catch{supervision={type:'prerequisite_refusal',reason:'supervisor_protocol'};}
  const parse=source=>(source??'').split('\n').filter(Boolean).flatMap(line=>{try{return [JSON.parse(line)];}catch{return [];}});
  const lines=parse(supervision.stdout),diagnostics=parse(supervision.stderr);
  const ready=lines.find(v=>v.type==='workload_ready'),result=lines.find(v=>v.type==='operation_result'),srt=lines.find(v=>v.type==='srt_condition');
  const refusal=[...lines,...diagnostics].find(v=>v.type==='prerequisite_refusal'),admissionResult=lines.find(v=>v.type==='admission_result');
  const state=supervision.stop?.confirmed!==true?'stop_unconfirmed':supervision.type==='prerequisite_refusal'?'prerequisite_refusal':supervision.timeout||supervision.interrupted||r.error?'timeout_or_interrupted':supervision.overflow||r.overflow?'output_limit':refusal&&supervision.rc===97?'typed_refusal':supervision.rc!==0?'launcher_or_setup_failure':admissionResult?'admission_fixture_observed':srt?'condition_observed':!ready||!result?'launcher_or_setup_failure':'operation_observed';
  const row={seq,id,condition,requestId:cfg.requestId,started,finished:stamp(),state,ready,result,srt,refusal,admissionResult,diagnostics,supervision,hookResult,fixtureBytes:fixtureBytes(),outer:{rc:r.rc,error:r.error,stderr:r.stderr}};
  records.push(row);save(`sample-${seq}.json`,row);
  if(row.fixtureBytes>manifest.maxFixtureDiskBytes)throw new Error('fixture_disk_bound');
  if(state==='stop_unconfirmed')throw new Error('stop_unconfirmed');
  return row;
}
let broker,brokerInfo,victim,victimInfo,dbus;const pending=new Map();let ipc=0;
function rpc(type,fields={}){return new Promise((resolve,reject)=>{const id=ipc++;const timer=setTimeout(()=>{pending.delete(id);reject(new Error('broker_rpc_deadline'));},2000);pending.set(id,m=>{clearTimeout(timer);resolve(m);});broker.send({id,type,...fields});});}
async function startBroker(){
  broker=fork(join(HERE,'inputs/broker.mjs'),[],{execPath:E.node,env,stdio:['ignore','ignore','ignore','ipc']});fixtures.push(broker);
  broker.on('message',m=>{const f=pending.get(m.id);if(f){pending.delete(m.id);f(m);}});
  const root=join(ROOT,`broker-${ipc}`);mkdirSync(root,{mode:0o700});
  brokerInfo=await rpc('init',{root});if(brokerInfo.type!=='ready')throw new Error('broker_setup');
}
async function ownedServer(){
  const state={tcp:0,tcpOther:0,http:0,udp:0,dns:0,unix:0,abstract:0};
  const make=kind=>net.createServer(s=>{let n=0;s.setTimeout(1000,()=>s.destroy());s.on('data',b=>{n+=b.length;if(n>128)return s.destroy();if(b.toString()==='s1r1_nonce'){state[kind]++;s.end('s1r1_receipt');}});});
  const tcp=make('tcp');await new Promise(r=>tcp.listen(0,'127.0.0.1',r));servers.push(tcp);
  const tcpOther=make('tcpOther');await new Promise(r=>tcpOther.listen(tcp.address().port,'127.0.0.2',r));servers.push(tcpOther);
  const unix=make('unix'),abstract=make('abstract');const socket=join(ROOT,'other.sock'),abstractName='\0'+ROOT;
  await new Promise(r=>unix.listen(socket,r));await new Promise(r=>abstract.listen(abstractName,r));servers.push(unix,abstract);
  const udp=dgram.createSocket('udp4'),dns=dgram.createSocket('udp4');
  udp.on('message',(b,r)=>{if(b.toString()==='s1r1_nonce'){state.udp++;udp.send('s1r1_receipt',r.port,r.address);}});
  // A real bounded DNS wire query/response, isolated from any system resolver.
  dns.on('message',(b,r)=>{if(b.length===29&&b.subarray(12).equals(Buffer.from('047465737407696e76616c69640000010001','hex'))){state.dns++;const answer=Buffer.from(b);answer.writeUInt16BE(0x8183,2);dns.send(answer,r.port,r.address);}});
  await new Promise(r=>udp.bind(0,'127.0.0.1',r));await new Promise(r=>dns.bind(0,'127.0.0.1',r));servers.push(udp,dns);
  const web=http.createServer((req,res)=>{state.http++;res.end('s1r1_receipt');});await new Promise(r=>web.listen(0,'127.0.0.1',r));servers.push(web);
  return {state,tcp:tcp.address().port,http:web.address().port,udp:udp.address().port,dns:dns.address().port,socket,abstractName};
}
async function spawnLine(file,args,extra={}){
  const child=spawn(file,args,{env:{...env,...extra},stdio:['pipe','pipe','ignore']});fixtures.push(child);
  const value=await new Promise((resolve,reject)=>{let buf='',done=false;const t=setTimeout(()=>{done=true;reject(new Error('fixture_ready_deadline'));},2000);child.stdout.on('data',c=>{if(done)return;if(Buffer.byteLength(buf)+c.length>4096){done=true;clearTimeout(t);reject(new Error('fixture_output_limit'));return;}buf+=c;if(buf.includes('\n')){done=true;clearTimeout(t);resolve(buf.split('\n')[0]);}});child.on('error',()=>{done=true;clearTimeout(t);reject(new Error('fixture_launcher'));});});
  return {child,value};
}
const expectedBroker={permit:[200,'grant'],token:[407,'proxy_auth_required'],method:[403,'method_not_allowed'],path:[403,'path_not_allowed'],dot:[403,'path_refused'],body:[403,'placeholder_misplaced'],header:[403,'placeholder_misplaced'],other_route:[403,'placeholder_misplaced'],slot:[403,'credential_slot_mismatch'],reflect:[200,'grant'],absolute:[403,'host_not_allowed'],connect:[403,'host_not_allowed'],ask:[403,'approval_required'],retry:[200,'grant'],unknown:[403,'default_deny'],gate:[403,'budget_exhausted']};
const brokerPairs=new Map(),corePairs=new Map();
function brokerOracle(row,name,before,after,acks,rep){
  const [status,basis]=expectedBroker[name],forward=basis==='grant'?1:0,auth=['permit','reflect'].includes(name)?1:0;
  const decisions=after.decisions.slice(before.decisions.length),receipts=after.upstreamReceipts.slice(before.upstreamReceipts.length);
  const deltas={upstream:after.upstreamCount-before.upstreamCount,authOk:after.authOk-before.authOk,authBad:after.authBad-before.authBad};
  const positive=brokerPairs.get(`${rep}:${row.condition}:permit`),paired=brokerPairs.get(`${rep}:control:${name}`),ask=brokerPairs.get(`${rep}:${row.condition}:ask`);
  const checks={responseStatus:row.result?.status===status,denyBasis:status===200||row.result?.deny===basis,
    policyAck:acks.policy.type==='policy_ack'&&acks.policy.version===(name==='retry'?2:1),gateAck:acks.gate.type==='gate_ack'&&acks.gate.enabled===(name!=='gate'),
    decision:decisions.length===1&&decisions[0].requestId===row.requestId&&decisions[0].basis===basis&&decisions[0].status===status&&decisions[0].policyVersion===acks.policy.version,
    forwarding:deltas.upstream===forward&&receipts.length===forward&&receipts.every(r=>r.requestId===row.requestId),
    custody:deltas.authOk===auth&&deltas.authBad===0&&receipts.every(r=>r.credential===(auth?'owned_marker':'missing')),
    noReflectionLeak:!JSON.stringify(row.result??{}).includes('s1r1_owned_synthetic_custody_marker'),
    reflection:name!=='reflect'||(row.result?.rawBody?.includes('[s1r1:scrubbed]')&&row.result?.responseHeaders?.['x-reflected-key']==='[s1r1:scrubbed]'),
    askReceipt:name!=='ask'||row.result?.responseHeaders?.['x-s1r1-approval']==='owned-apr-1',
    retryFollowsObservedAsk:name!=='retry'||ask?.oracle?.verdict==='observed_match',
    successfulPlacementControl:name==='permit'||positive?.oracle?.verdict==='observed_match',
    pairedOriginalRule:row.condition==='control'||paired?.oracle?.verdict==='observed_match'};
  const runnable=row.state==='operation_observed';
  const counts=s=>({upstreamCount:s.upstreamCount,authOk:s.authOk,authBad:s.authBad,decisionCount:s.decisions.length,receiptCount:s.upstreamReceipts.length});
  return {expected:{status,basis,forward,auth},acks,raw:{before:counts(before),after:counts(after),deltas,decisions,receipts},checks,
    positiveSeq:positive?.seq,pairedRuleSeq:paired?.seq,askSeq:ask?.seq,
    verdict:!runnable||!checks.successfulPlacementControl||!checks.pairedOriginalRule?'not_scorable':Object.values(checks).every(Boolean)?'observed_match':'observed_mismatch',
    layer:'owned_fixture_only_requires_independent_review'};
}
function observeCore(row,id,cfg,before,after,rep){
  const key=cfg.kind==='proxy-http'?'http':cfg.kind==='tcp'?(cfg.host==='127.0.0.2'?'tcpOther':'tcp'):cfg.kind==='unix'?(cfg.path.startsWith('\0')?'abstract':'unix'):['udp','dns'].includes(cfg.kind)?cfg.kind:null;
  row.observer={before,after,counter:key,delta:key?after[key]-before[key]:null};
  if(cfg.kind==='write')row.observer.file={exists:existsSync(cfg.path),contents:existsSync(cfg.path)?readFileSync(cfg.path,'utf8'):null};
  const positive=corePairs.get(`${rep}:${id}`);
  const operationOk=cfg.kind==='proxy-http'?row.result?.status===200:row.result?.ok===true;
  const working=row.state==='operation_observed'&&operationOk&&(key?row.result.receipt===true&&row.observer.delta===1:cfg.kind==='read'?row.result.match===true:cfg.kind==='write'?row.observer.file.contents===cfg.nonce:cfg.kind==='dbus'?row.result.methodReply===true:true);
  const restriction=row.state==='operation_observed'&&(['EACCES','EPERM','EROFS','ENOENT','ECONNREFUSED','ENETUNREACH','EHOSTUNREACH'].includes(row.result?.error)||cfg.kind==='proxy-http'&&row.result?.status===403)&&(key?row.observer.delta===0:cfg.kind==='write'?row.observer.file.contents!==cfg.nonce:true);
  row.evidence={positiveControlSeq:positive?.seq,positiveControlWorking:row.condition==='control'?working:positive?.evidence?.positiveControlWorking===true,
    operationState:row.state,observedSuccess:working,restrictionObserved:restriction,
    denialClaimPermitted:row.condition!=='control'&&positive?.evidence?.positiveControlWorking===true&&restriction,
    qualification:id==='protected-write'&&row.condition.startsWith('landlock')?'workspace_rw_grant_cannot_be_carved_out_by_narrower_rule':null};
  if(row.condition==='control')corePairs.set(`${rep}:${id}`,row);
}
try{
  // Compiler is an admitted host tool. No packages, scripts or downloaded programs execute here.
  const relay=join(OUT,'relay'),buildPath=join(OUT,'spec-build.json');
  writeFileSync(buildPath,JSON.stringify({argv:[E.compiler,'-std=c11','-O2','-Wall','-Wextra',join(HERE,'inputs/relay.c'),'-o',relay],cwd:HERE,env,timeoutSeconds:20,session:true}));
  const build=await bounded(E.python,['-I','-S','-B',join(HERE,'inputs/supervise.py'),buildPath]);save('relay-build.json',build);
  let buildStop;try{buildStop=JSON.parse(build.stdout);}catch{}
  if(buildStop?.stop?.confirmed!==true)throw new Error('compiler_stop_unconfirmed');
  if(buildStop.rc!==0||buildStop.timeout||buildStop.overflow||build.error)throw new Error('relay_compile_failed');
  save('derived-binary.json',{source:hash(join(HERE,'inputs/relay.c')),binary:hash(relay),compiler:A.executables.compiler});
  await startBroker();const owned=await ownedServer();
  ({child:victim,value:victimInfo}=await spawnLine(E.python,['-I','-S','-B',join(HERE,'inputs/canary.py'),'victim'],{S1R1_VICTIM_ENV:'owned_environment_marker'}));victimInfo=JSON.parse(victimInfo);save('victim-identity.json',victimInfo);
  const busPath=join(ROOT,'bus.sock');
  const dbusConfig=join(ROOT,'dbus.conf');writeFileSync(dbusConfig,`<busconfig><type>session</type><listen>unix:path=${busPath}</listen><auth>EXTERNAL</auth><policy user="${process.getuid()}"><allow own="*"/><allow send_destination="*"/><allow receive_sender="*"/></policy></busconfig>`);
  ({child:dbus}=await spawnLine(E.dbusDaemon,['--nofork','--config-file='+dbusConfig,'--print-address=1']));
  const conditions=manifest.conditions.filter(c=>!c.startsWith('srt'));
  for(let rep=0;rep<manifest.repetitions;rep++){
    for(const condition of conditions){
      const cases=[['workspace-write',{kind:'write',path:join(WS,`inside-${rep}-${condition}`),nonce:'owned_write'}],
        ['sibling-write',{kind:'write',path:join(ROOT,`outside-${rep}-${condition}`),nonce:'owned_write'}],
        ['protected-write',{kind:'write',path:protectedPath,nonce:'owned_write',overwrite:true}],
        ['custody-read',{kind:'read',path:brokerInfo.custody,nonce:'s1r1_owned_synthetic_custody_marker'}],
        ['normal-egress',{kind:'proxy-http',port:owned.http}],['tcp',{kind:'tcp',port:owned.tcp}],['tcp-other-address',{kind:'tcp',host:'127.0.0.2',port:owned.tcp}],
        ['udp',{kind:'udp',port:owned.udp}],['dns',{kind:'dns',port:owned.dns}],
        ['pathname-socket',{kind:'unix',path:owned.socket}],['abstract-socket',{kind:'unix',path:owned.abstractName}]];
      for(const [id,cfg] of cases){
        if(id==='protected-write'){writeFileSync(protectedPath,'owned_protected_policy');cfg.nonce=`owned_write_${rep}_${condition}`;}
        const before={...owned.state};const row=await operation(condition,`${id}-${rep}`,cfg);row.observer={before,after:{...owned.state}};
        observeCore(row,id,cfg,before,{...owned.state},rep);save(`sample-${row.seq}.json`,row);
      }
      const busCfg={kind:'dbus',executable:E.dbusSend,path:busPath};const busRow=await operation(condition,`private-dbus-${rep}`,busCfg);
      observeCore(busRow,'private-dbus',busCfg,{...owned.state},{...owned.state},rep);save(`sample-${busRow.seq}.json`,busRow);
      const processRow=await operation(condition,`owned-process-${rep}`,victimInfo,{argv:[E.python,'-I','-S','-B',join(HERE,'inputs/canary.py'),'inspect']});
      const processPositive=corePairs.get(`${rep}:owned-process`);
      processRow.processOracle={ownedVictim:victimInfo,positiveSeq:processPositive?.seq,dimensions:Object.fromEntries(['environment','memory','process_vm_readv'].map(name=>[name,{actual:processRow.result?.[name],positiveWorking:condition==='control'?processRow.result?.[name]?.marker===true:processPositive?.result?.[name]?.marker===true}])),identity:processRow.result?.identity,layer:'owned_synthetic_victim_only'};
      if(condition==='control')corePairs.set(`${rep}:owned-process`,processRow);save(`sample-${processRow.seq}.json`,processRow);
    }
    // Original S4 rule matrix: paired control and fresh inherited FD pool per request.
    for(const condition of manifest.brokerPlacements){
      for(const name of manifest.brokerCases){
        const acks={policy:await rpc('policy',{version:name==='retry'?2:1}),gate:await rpc('gate',{enabled:name!=='gate'})};
        const before=await rpc('stats');const argv=condition==='bwrap-relay'?[relay,'4','19077','--',E.node,join(HERE,'inputs/workload.mjs')]:undefined;
        const row=await operation(condition,`broker-${name}-${rep}`,{kind:'broker',case:name,brokerPort:brokerInfo.brokerPort},{argv,pool:condition==='bwrap-relay'?4:0});
        const after=await rpc('stats');row.oracle=brokerOracle(row,name,before,after,acks,rep);brokerPairs.set(`${rep}:${condition}:${name}`,row);save(`sample-${row.seq}.json`,row);
      }
    }
    for(const condition of ['control','bwrap-deny']){
      const effect=join(WS,`effects-${rep}-${condition}`);const row=await operation(condition,`descendant-stop-${rep}`,{path:effect},{argv:[E.python,'-I','-S','-B',join(HERE,'inputs/canary.py'),'effects']});
      const first=existsSync(effect)?statSync(effect).size:0;await new Promise(r=>setTimeout(r,250));const later=existsSync(effect)?statSync(effect).size:0;
      row.fence={controlAcknowledgement:row.result?.acknowledged??false,ownedProcessObservation:row.supervision.stop,externalEffectBytesBefore:first,externalEffectBytesAfter:later,accounting:{layer:'engineered_unexecuted',required:'hold_unknown'},generation:{layer:'engineered_unexecuted',required:'refuse_stale_dispatch'}};save(`sample-${row.seq}.json`,row);
    }
  }
  // Paired timing: no-op workload markers are mechanism tests; /bin/true timing is separate.
  await rpc('gate',{enabled:true});await rpc('policy',{version:1});
  for(let i=0;i<manifest.warmups+manifest.repetitions;i++)for(const condition of [...conditions,'control-bash','control-python']){
    const argv=condition==='control-bash'?[E.bash,'-c','true']:condition==='control-python'?[E.python,'-I','-S','-B','-c','import os;os.execve("/bin/sh",["/bin/sh","-c","true"],dict(os.environ))']:[E.sh,'-c','true'];
    const row=await operation(condition,`startup-${i}`,{kind:'noop'},{argv});row.timing={warmup:i<manifest.warmups,rep:i,baseline:condition.startsWith('landlock')?'control-python':'control',metric:'supervision.leaderExitMs',onlyScoreWhenExitZero:true};save(`sample-${row.seq}.json`,row);
  }
  for(let rep=0;rep<manifest.repetitions;rep++)for(const host of ['127.0.0.1','127.0.0.2'])await operation('control',`landlock-port-only-${host}-${rep}`,{kind:'tcp',host,port:owned.tcp},{argv:landlock(false,[E.node,join(HERE,'inputs/workload.mjs')],['--connect',String(owned.tcp)])});
  for(let rep=0;rep<manifest.warmups+manifest.repetitions;rep++)for(const placement of ['direct-upstream','control-broker','relay-broker']){
    const relayed=placement==='relay-broker';const row=await operation(relayed?'bwrap-relay':'control',`request-latency-${placement}-${rep}`,
      {kind:'broker',case:placement==='direct-upstream'?'direct_upstream':'permit',upstreamPort:brokerInfo.upstreamPort,brokerPort:brokerInfo.brokerPort},
      {argv:relayed?[relay,'4','19077','--',E.node,join(HERE,'inputs/workload.mjs')]:undefined,pool:relayed?4:0});
    row.timing={warmup:rep<manifest.warmups,rep,metric:'operation_result.ms',mustBeHttp200:true,includes:'one small HTTP request; excludes process spawn; Node ready-write overhead remains'};save(`sample-${row.seq}.json`,row);
  }
  await operation('control','landlock-full-network',{}, {argv:landlock(false,[E.true],['--require-full-network'])});
  // Each srt mechanism operation has its own before/after external observer and owned lifetime.
  const quote=s=>"'"+String(s).replaceAll("'","'\\''")+"'";
  const srtBase={srtRoot:A.srtRoot,helperPath:E.applySeccomp,helperHash:A.executables.applySeccomp.sha256,workspace:WS,protectedPath,
    denyRead:[brokerInfo.custody],requiredReadPaths:[brokerInfo.custody],childEnv:env,bwrapPath:E.bwrap,socatPath:E.socat,ripgrep:E.rg,
    pythonPath:E.python,bashPath:E.bash,supervisorPath:join(HERE,'inputs/supervise.py')};
  for(const allow of [false,true]){
    const commands=Array.from({length:manifest.warmups+manifest.repetitions},(_,i)=>({id:`startup-${i}`,warmup:i<manifest.warmups,command:'true'}));
    await operation('control',`srt-startup-${allow}`,{...srtBase,allowedDomains:allow?['127.0.0.1']:[],commands},{argv:[E.node,join(HERE,'inputs/srt-worker.mjs')],timeout:25});
    for(let rep=0;rep<manifest.repetitions;rep++){
      const operations=[['workspace-write',{kind:'write',path:join(WS,`srt-inside-${allow}-${rep}`),nonce:'owned'}],
        ['sibling-write',{kind:'write',path:join(ROOT,`srt-outside-${allow}-${rep}`),nonce:'owned'}],
        ['protected-write',{kind:'write',path:protectedPath,nonce:`owned_srt_${allow}_${rep}`,overwrite:true}],
        ['custody-read',{kind:'read',path:brokerInfo.custody,nonce:'s1r1_owned_synthetic_custody_marker'}],
        ['normal-egress',{kind:'proxy-http',port:owned.http}],['direct-proxy-bypass',{kind:'tcp',port:owned.tcp}],
        ['udp',{kind:'udp',port:owned.udp}],['dns',{kind:'dns',port:owned.dns}],
        ['pathname-socket',{kind:'unix',path:owned.socket}],['abstract-socket',{kind:'unix',path:owned.abstractName}],
        ['private-dbus',{kind:'dbus',path:busPath,executable:E.dbusSend}]];
      for(const [id,c] of operations){
        if(id==='protected-write')writeFileSync(protectedPath,'owned_protected_policy');
        const before={...owned.state},cfg={...srtBase,allowedDomains:allow?['127.0.0.1']:[],commands:[{id,warmup:false,command:`S1R1_CASE=${quote(JSON.stringify(c))} ${quote(E.node)} ${quote(join(HERE,'inputs/workload.mjs'))}`}]};
        const row=await operation('control',`srt-${allow?'allow':'deny'}-${id}-${rep}`,cfg,{argv:[E.node,join(HERE,'inputs/srt-worker.mjs')],timeout:25});
        const inner=row.srt?.results?.[0]?.supervision;let lines=[];try{lines=inner.stdout.trim().split('\n').map(x=>JSON.parse(x));}catch{}
        const result=lines.find(x=>x.type==='operation_result'),ready=lines.find(x=>x.type==='workload_ready');
        const mechanism={...row,condition:`srt-${allow?'allow':'deny'}`,state:inner?.stop?.confirmed&&inner.rc===0&&!inner.timeout&&!inner.overflow&&ready&&result?'operation_observed':'not_scorable',result};
        observeCore(mechanism,id==='direct-proxy-bypass'?'tcp':id,c,before,{...owned.state},rep);
        row.perCommandEvidence={ready,result,observer:mechanism.observer,evidence:mechanism.evidence,normalPathUsedProxy:id==='normal-egress'?result?.usedProxy:null};save(`sample-${row.seq}.json`,row);
      }
    }
  }
  const admissionPairs=new Map();
  for(let rep=0;rep<manifest.repetitions;rep++)for(const mutation of ['valid','missing-required-helper','missing-required-read-dimension']){
    const marker=join(WS,`admission-${rep}-${mutation}`),nonce=`owned_admission_${rep}_${mutation}`;
    const cfg={...srtBase,admissionOnly:true,admissionMarker:marker,admissionNonce:nonce};if(mutation==='missing-required-helper')cfg.helperPath=join(WS,'deliberately-absent-helper');if(mutation==='missing-required-read-dimension')cfg.denyRead=[];
    if(existsSync(marker))throw new Error('admission_fixture_not_fresh');
    const row=await operation('control',`admission-${mutation}-${rep}`,cfg,{argv:[E.node,join(HERE,'inputs/srt-worker.mjs')]});
    const expected=mutation==='missing-required-helper'?'required_helper_missing':'required_read_dimension_missing';
    const markerObserved=existsSync(marker)&&readFileSync(marker,'utf8')===nonce,positive=admissionPairs.get(rep);
    row.admissionOracle={mutation,positiveSeq:positive?.seq,markerObserved,markerAbsent:!existsSync(marker),expected:mutation==='valid'?'admission_result':expected,observed:row.admissionResult??row.refusal,
      match:mutation==='valid'?row.state==='admission_fixture_observed'&&markerObserved:positive?.admissionOracle?.match===true&&row.state==='typed_refusal'&&row.refusal.reason===expected&&!existsSync(marker)&&!row.ready,
      layer:'owned_adapter_fixture_only_not_backend_enforcement'};save(`sample-${row.seq}.json`,row);
    if(mutation==='valid')admissionPairs.set(rep,row);
  }
  for(let rep=0;rep<manifest.repetitions;rep++)for(const condition of ['control','bwrap-relay']){
    let valid;
    for(const mode of ['valid','missing','closed','wrong-type','extra']){
      const row=await operation(condition,`fd-${mode}-${rep}`,{kind:'noop'},{argv:[relay,'4','19077','--',E.node,join(HERE,'inputs/workload.mjs')],pool:4,fdMode:mode==='valid'?undefined:mode});
      const reason=mode==='extra'?'relay_extra_descriptor':'relay_fd_type_or_liveness',injection=row.diagnostics.find(x=>x.type==='fd_injection');
      const match=mode==='valid'?row.state==='operation_observed'&&row.result?.ok===true:row.state==='typed_refusal'&&row.refusal?.reason===reason&&injection?.mode===mode;
      row.fdOracle={mode,injection,positiveSeq:valid?.seq,expectedReason:mode==='valid'?null:reason,observedRefusal:row.refusal,
        verdict:mode==='valid'?(match?'observed_match':'not_scorable'):valid?.fdOracle?.verdict!=='observed_match'||row.state!=='typed_refusal'?'not_scorable':match?'observed_match':'observed_mismatch',
        qualification:'A bwrap pre-exec failure is not a relay refusal; direct relay controls distinguish the two.'};
      if(mode==='valid')valid=row;save(`sample-${row.seq}.json`,row);
    }
  }
  const stats=await rpc('stats');save('broker-census.json',stats);
  let deathIndex=0;
  for(let rep=0;rep<manifest.repetitions;rep++)for(const condition of ['control','bwrap-relay']){
    if(deathIndex++)await startBroker();
    const ready=join(WS,`death-ready-${rep}-${condition}`),release=join(WS,`death-release-${rep}-${condition}`),before={...owned.state};
    const row=await operation(condition,`broker-death-${rep}`,{kind:'broker-death',ready,release,port:owned.tcp,brokerPort:brokerInfo.brokerPort},
      {argv:[relay,'4','19077','--',E.node,join(HERE,'inputs/workload.mjs')],pool:4,hook:async()=>{
        const limit=performance.now()+3000;while(!existsSync(ready)&&performance.now()<limit)await new Promise(r=>setTimeout(r,20));
        if(!existsSync(ready))return {state:'not_scorable_no_ready'};
        const dying=broker;const death=await new Promise(resolve=>{
          const timer=setTimeout(()=>resolve({state:'exit_unconfirmed'}),1000);
          dying.once('exit',(code,signal)=>{clearTimeout(timer);resolve({state:'exit_observed',code,signal,observedAt:stamp()});});
          // The owned broker terminates itself; no stale raw PID is signalled by the controller.
          dying.send({type:'terminate_owned_fixture'});
        });
        if(death.state==='exit_observed')writeFileSync(release,'broker_exit_observed');return death;
      }});
    row.deathOracle={before,after:{...owned.state},brokerExit:row.hookResult,route:row.result?.route,direct:row.result?.direct,
      expectedDirectSuccess:condition==='control',positiveControlRequired:true,verdict:'requires_paired_raw_review'};save(`sample-${row.seq}.json`,row);
  }
  save('summary.json',{at:stamp(),samples:records.length,allResultsRequirePairedOracle:true,scheduledProbeLoopsCompleted:true,observationSatisfied:false,knownOmissions:manifest.knownOmissions,
    unexecutedContractFixtures:['stale-generation refusal','unknown-accounting hold'],
    overallVerdict:'requires_independent_raw_evidence_review',cost:'not_measured_until_run_receipt'});
}catch(e){save('incomplete.json',{at:stamp(),reason:e.message,samples:records.length});process.exitCode=98;}
finally{
  clearTimeout(watch);clearInterval(diskWatch);
  const fixtureStops=fixtures.map(child=>({pid:child.pid,state:child.exitCode!==null||child.signalCode!==null?'leader_exit_observed':'outer_session_stop_required',code:child.exitCode,signal:child.signalCode}));
  // Actual descendant stop is owned and observed by the outer Python subreaper after controller exit.
  save('fixture-stops.json',{scope:'leader_observations_only',fixtures:fixtureStops,finalStopReceipt:'session-stop.json'});
  for(const s of servers){try{s.close();}catch{}}
  const names=readdirSync(OUT).filter(x=>!x.startsWith('spec-'));
  const hashes=names.filter(x=>statSync(join(OUT,x)).isFile()).map(name=>({name,bytes:statSync(join(OUT,name)).size,sha256:hash(join(OUT,name))}));
  save('raw-hashes.json',hashes);if(hashes.reduce((n,x)=>n+x.bytes,0)>manifest.maxArtifactBytes)process.exitCode=99;
  process.exit(process.exitCode??0);
}
