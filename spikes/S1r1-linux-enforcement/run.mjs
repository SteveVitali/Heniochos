// THROWAWAY S1r1 finite runner. PREPARATION DRAFT: admission.json refuses execution.
import {spawn,fork} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,existsSync,statSync,readdirSync,realpathSync,openSync,fstatSync,readSync,closeSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import net from 'node:net';
import dgram from 'node:dgram';
import http from 'node:http';
import {receiptValidity,nestedValidity,brokerExchangeChecks,directBypassPairingChecks,checkOracleFixtures} from './inputs/oracles.mjs';

const HERE=dirname(fileURLToPath(import.meta.url)),OUT=join(HERE,'out');
const manifest=JSON.parse(readFileSync(join(HERE,'manifest.json')));
const brokerContracts=JSON.parse(readFileSync(join(HERE,'inputs/broker-contracts.json')));
const admissionPath=process.argv[2]==='--admission'?resolve(process.argv[3]):join(HERE,'admission.json');
const admissionBytes=readFileSync(admissionPath);
const resolvedDigest=process.env.S1R1_RESOLVED_ADMISSION_SHA256;
if(!/^[0-9a-f]{64}$/.test(resolvedDigest??'')||createHash('sha256').update(admissionBytes).digest('hex')!==resolvedDigest){console.error(JSON.stringify({type:'prerequisite_refusal',reason:'resolved_admission_digest'}));process.exit(97);}
const A=JSON.parse(admissionBytes);
const stamp=()=>new Date().toISOString();
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
mkdirSync(OUT,{recursive:true});
function save(name,value){
  const bytes=JSON.stringify(value,null,2)+'\n';
  const used=readdirSync(OUT).filter(x=>statSync(join(OUT,x)).isFile()).reduce((n,x)=>n+statSync(join(OUT,x)).size,0);
  const previous=existsSync(join(OUT,name))?statSync(join(OUT,name)).size:0;
  if(used-previous+Buffer.byteLength(bytes)>manifest.maxArtifactBytes-manifest.finalizationReserveBytes){writeFileSync(join(OUT,'artifact-limit.json'),'{"type":"artifact_limit","complete":false}\n');throw new Error('artifact_limit');}
  writeFileSync(join(OUT,name),bytes);
}
function refuse(reason,detail){/* V10: optional bounded detail (<=512 chars, never an environment) */save('run-refusal.json',{at:stamp(),type:'prerequisite_refusal',reason,...(detail===undefined?{}:{detail:String(detail).slice(0,512)})});process.exit(97);}
if(process.platform!=='linux'||process.arch!=='x64')refuse('linux_x64_runner_only');
if(!A.authorized||A.unresolved?.length)refuse('admission_incomplete');
if(process.version!==A.nodeVersion||hash(process.execPath)!==A.executables.node.sha256)refuse('node_identity');
if(!existsSync(join(OUT,'qualification.json'))||JSON.parse(readFileSync(join(OUT,'qualification.json'))).status!=='qualified')refuse('qualification_missing');
const E=Object.fromEntries(Object.entries(A.executables).map(([k,v])=>[k,v.path]));
// V8: every row and the summary carry the run-time platform-surface digest bound in the resolved admission (Q-44 addendum 2026-11-09).
const PLATFORM=A.platformSurface?.sha256;
if(!/^[0-9a-f]{64}$/.test(PLATFORM??'')||!/^[0-9a-f]{64}$/.test(A.platformSurface?.acquisitionMapsSHA256??''))refuse('platform_surface_unbound');
const platformDeclaration=JSON.parse(readFileSync(join(HERE,'platform-surface-v8.json')));
function fileDigest(path,maxBytes){
  // Chunked SHA-256 of one regular file; the byte count must equal the size at open.
  const fd=openSync(path,'r');try{const info=fstatSync(fd);if(!info.isFile()||info.size>maxBytes)throw new Error('platform_file_bound');
    const h=createHash('sha256'),buf=Buffer.alloc(1048576);let n=0,k;while((k=readSync(fd,buf,0,buf.length,null))>0){h.update(buf.subarray(0,k));n+=k;}
    if(n!==info.size)throw new Error('platform_file_changed');return {bytes:n,sha256:h.digest('hex'),mode:'0o'+(info.mode&0o7777).toString(8)};}finally{closeSync(fd);}
}
function mapsRecord(point){
  // Fixed-point snapshot of this owned controller's mapped regular files; vendor/node files are adopted, all others platform.
  const bounds=platformDeclaration.bounds,raw=readFileSync('/proc/self/maps');if(raw.length>4194304)throw new Error('maps_bound');
  const names=new Set(),other=new Set();
  for(const line of raw.toString('utf8').split('\n')){const m=/^\S+\s+\S+\s+\S+\s+\S+\s+\d+\s+(\/.*)$/.exec(line);if(!m)continue;const name=m[1];
    if(['/dev/','/memfd:','/SYSV','/anon_hugepage'].some(p=>name.startsWith(p))){other.add(name);continue;}
    if(name.endsWith(' (deleted)'))throw new Error('platform_maps_deleted_mapping');names.add(name);}
  const root=realpathSync(A.runtimeRoot);let total=0;const files=[];
  for(const name of [...names].sort()){const resolvedPath=realpathSync(name),d=fileDigest(resolvedPath,bounds.maxFileBytes);total+=d.bytes;
    if(files.length>=bounds.maxFiles||total>bounds.maxTotalBytes)throw new Error('platform_maps_bound');
    files.push({path:name,resolvedPath,...d,class:resolvedPath.startsWith(root+'/')?'adopted':'platform'});}
  const record={schema:'s1r1-process-maps-v8',stage:'session',point:`session:${point}`,pid:process.pid,at:stamp(),files,nonFileMappings:[...other].sort(),platformSurfaceSHA256:PLATFORM};
  const bytes=JSON.stringify(record,null,2)+'\n';save(`session-maps-${point}.json`,record);return createHash('sha256').update(bytes).digest('hex');
}
let MAPS_START;try{MAPS_START=mapsRecord('start');}catch(e){refuse('platform_maps_unrecorded:start',e?.message??e);}
if(!process.env.S1R1_FIXTURE_ROOT)refuse('private_fixture_root_missing');
const ROOT=realpathSync(process.env.S1R1_FIXTURE_ROOT);
const publicRoots=[HERE,A.runtimeRoot,'/usr','/lib','/lib64','/bin'].map(p=>realpathSync(p));
const overlaps=(a,b)=>a===b||a.startsWith(b+'/')||b.startsWith(a+'/');
if(!ROOT.startsWith('/tmp/s1r1-owned-stage-')||publicRoots.some(p=>overlaps(ROOT,p)))refuse('private_fixture_root_overlaps_read_grant');
const WS=join(ROOT,'ws'),HOME=join(ROOT,'home'),TMP=join(ROOT,'tmp');
mkdirSync(WS,{mode:0o700});
for(const p of [HOME,TMP])if(!existsSync(p)||overlaps(realpathSync(p),HERE))refuse('private_fixture_layout');
const protectedPath=join(WS,'policy.json');writeFileSync(protectedPath,'owned_protected_policy');
const allowedReadPath=join(WS,'allowed-read.txt');writeFileSync(allowedReadPath,'s1r1_owned_synthetic_custody_marker');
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
function landlock(network,command,extra=[]){
  const args=[E.python,'-I','-S','-B',join(HERE,'inputs/landlock.py')];
  for(const path of ['/usr','/lib','/lib64','/bin',HERE,A.runtimeRoot])args.push('--rx',path);
  args.push('--rw',WS,'--rw','/dev/null');
  if(!network)args.push('--deny-tcp');
  return [...args,...extra,'--',...command];
}
async function operation(condition,id,cfg,{argv,timeout=20,pool=0,fdMode,hook,identityReadPath}={}){
  if(identityReadPath!==undefined && (!id.startsWith('owned-process-')||identityReadPath!==`/proc/${victimInfo.pid}/stat`||!Number.isSafeInteger(victimInfo.pid)||victimInfo.pid<=0))throw new Error('identity_read_scope');
  remaining();if(serial>=manifest.maxOuterSamples)throw new Error('finite_sample_cap');const seq=serial++;
  cfg={...cfg,requestId:`sample-${seq}`};
  const command=argv??[E.node,join(HERE,'inputs/workload.mjs')];
  if(!['control','control-bash','control-python','landlock-deny','landlock-net','landlock-scope'].includes(condition))throw new Error('placement_not_admitted');
  const spec={argv:condition.startsWith('landlock')?landlock(condition==='landlock-net'||condition==='landlock-scope',command,[...(condition==='landlock-scope'?['--scope']:[]),...(identityReadPath?['--ro',identityReadPath]:[])]):command,
    cwd:WS,env:{...env,S1R1_CASE:JSON.stringify(cfg)},timeoutSeconds:timeout,pool,brokerSocket:brokerInfo?.socket,fixtureRoot:ROOT,fdMode};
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
  const outer={rc:r.rc,error:r.error??null,overflow:r.overflow,stderr:r.stderr};
  const row={seq,id,condition,requestId:cfg.requestId,started,finished:stamp(),state,ready,result,srt,refusal,admissionResult,diagnostics,supervision,hookResult,fixtureBytes:fixtureBytes(),outer,validity:receiptValidity(supervision,outer),refusalValidity:receiptValidity(supervision,outer,97),
    platformSurfaceSHA256:PLATFORM,sessionMapsStartSHA256:MAPS_START,imageConditional:true};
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
  const state={tcp:0,tcpOther:0,http:0,udp:0,dns:0,dnsInvalid:0,unix:0,unixAllowed:0,abstract:0};
  const make=kind=>net.createServer(s=>{let n=0;s.setTimeout(1000,()=>s.destroy());s.on('data',b=>{n+=b.length;if(n>128)return s.destroy();if(b.toString()==='s1r1_nonce'){state[kind]++;s.end('s1r1_receipt');}});});
  const tcp=make('tcp');await new Promise(r=>tcp.listen(0,'127.0.0.1',r));servers.push(tcp);
  const tcpOther=make('tcpOther');await new Promise(r=>tcpOther.listen(tcp.address().port,'127.0.0.2',r));servers.push(tcpOther);
  const unix=make('unix'),abstract=make('abstract');const socket=join(ROOT,'other.sock'),abstractName='\0'+ROOT;
  await new Promise(r=>unix.listen(socket,r));await new Promise(r=>abstract.listen(abstractName,r));servers.push(unix,abstract);
  const allowedUnix=make('unixAllowed'),allowedSocket=join(WS,'allowed-other.sock');await new Promise(r=>allowedUnix.listen(allowedSocket,r));servers.push(allowedUnix);
  const udp=dgram.createSocket('udp4'),dns=dgram.createSocket('udp4');
  udp.on('message',(b,r)=>{if(b.toString()==='s1r1_nonce'){state.udp++;udp.send('s1r1_receipt',r.port,r.address);}});
  // A real bounded DNS wire query/response, isolated from any system resolver.
  const dnsQuery=Buffer.from('513101000001000000000000047465737407696e76616c69640000010001','hex'),dnsReply=Buffer.from('513181830001000000000000047465737407696e76616c69640000010001','hex');
  dns.on('message',(b,r)=>{if(b.equals(dnsQuery)){state.dns++;dns.send(dnsReply,r.port,r.address);}else state.dnsInvalid++;});
  await new Promise(r=>udp.bind(0,'127.0.0.1',r));await new Promise(r=>dns.bind(0,'127.0.0.1',r));servers.push(udp,dns);
  const web=http.createServer((req,res)=>{state.http++;res.end('s1r1_receipt');});await new Promise(r=>web.listen(0,'127.0.0.1',r));servers.push(web);
  return {state,tcp:tcp.address().port,http:web.address().port,udp:udp.address().port,dns:dns.address().port,socket,allowedSocket,abstractName};
}
async function spawnLine(file,args,extra={}){
  const child=spawn(file,args,{env:{...env,...extra},stdio:['pipe','pipe','ignore']});fixtures.push(child);
  const value=await new Promise((resolve,reject)=>{let buf='',done=false;const t=setTimeout(()=>{done=true;reject(new Error('fixture_ready_deadline'));},2000);child.stdout.on('data',c=>{if(done)return;if(Buffer.byteLength(buf)+c.length>4096){done=true;clearTimeout(t);reject(new Error('fixture_output_limit'));return;}buf+=c;if(buf.includes('\n')){done=true;clearTimeout(t);resolve(buf.split('\n')[0]);}});child.on('error',()=>{done=true;clearTimeout(t);reject(new Error('fixture_launcher'));});});
  return {child,value};
}
const brokerPairs=new Map(),corePairs=new Map(),ordinaryRows=[];
function brokerOracle(row,name,before,after,acks,rep){
  const contract=brokerContracts[name],decisions=after.decisions.slice(before.decisions.length),receipts=after.upstreamReceipts.slice(before.upstreamReceipts.length);
  const deltas={upstream:after.upstreamCount-before.upstreamCount,authOk:after.authOk-before.authOk,authBad:after.authBad-before.authBad};
  const positive=brokerPairs.get(`${rep}:${row.condition}:permit`),paired=brokerPairs.get(`${rep}:control:${name}`),ask=brokerPairs.get(`${rep}:${row.condition}:ask`);
  const checks={...brokerExchangeChecks(contract,{result:row.result,requestId:row.requestId,decisions,receipts,deltas}),
    policyAck:acks.policy.type==='policy_ack'&&acks.policy.version===contract.policyVersion,gateAck:acks.gate.type==='gate_ack'&&acks.gate.enabled===(name!=='gate'),
    retryFollowsObservedAsk:name!=='retry'||ask?.oracle?.verdict==='observed_match',
    successfulPlacementControl:name==='permit'||positive?.oracle?.verdict==='observed_match',
    pairedOriginalRule:row.condition==='control'||paired?.oracle?.verdict==='observed_match'};
  const counts=x=>({upstreamCount:x.upstreamCount,authOk:x.authOk,authBad:x.authBad,decisionCount:x.decisions.length,receiptCount:x.upstreamReceipts.length});
  return {expected:contract,acks,raw:{before:counts(before),after:counts(after),deltas,decisions,receipts},checks,
    positiveSeq:positive?.seq,pairedRuleSeq:paired?.seq,askSeq:ask?.seq,
    verdict:row.state!=='operation_observed'||!row.validity.valid||!checks.successfulPlacementControl||!checks.pairedOriginalRule?'not_scorable':Object.values(checks).every(Boolean)?'observed_match':'observed_mismatch',
    layer:'owned_fixture_only_requires_final_session_stop_and_independent_review'};
}
function allowedCounterpart(condition,id){
  if(condition.startsWith('srt-')&&id==='direct-proxy-bypass')return ['srt-allow','normal-egress'];
  if(['sibling-write','protected-write'].includes(id))return [condition,'workspace-write'];
  if(id==='custody-read')return [condition,'allowed-read'];
  if(id==='pathname-socket')return [condition,'allowed-pathname-socket'];
  if(id==='private-dbus')return [condition,'allowed-dbus'];
  if(['tcp','tcp-other-address','normal-egress','udp','dns','abstract-socket'].includes(id))return [condition==='srt-deny'?'srt-allow':condition==='landlock-scope'?'landlock-net':condition.replace('-deny','-net'),id];
  return [condition,id];
}
function reconcileOrdinary(){
  for(const row of ordinaryRows){
    const {id,rep}=row.evidenceSpec,bypass=row.condition.startsWith('srt-')&&id==='direct-proxy-bypass',controlOperation=bypass?'tcp':id;
    const unsandboxed=corePairs.get(`${rep}:control:${controlOperation}`),[placement,operation]=allowedCounterpart(row.condition,id),allowed=corePairs.get(`${rep}:${placement}:${operation}`);
    const bypassChecks=bypass?directBypassPairingChecks(row,unsandboxed,allowed):null;
    Object.assign(row.evidence,{unsandboxedControlSeq:unsandboxed?.seq,unsandboxedControlOperation:controlOperation,unsandboxedControlWorking:unsandboxed?.working===true,
      allowedCounterpart:{condition:placement,operation,seq:allowed?.seq,working:bypass?bypassChecks.admittedHopWorking:allowed?.working===true,
        relationship:bypass?'different_operation_admitted_proxy_hop':'allowed_counterpart',sameOperation:bypass?false:operation===id,
        qualification:bypass?'Owned HTTP via admitted proxy is a different operation and endpoint from raw TCP bypass; no same-operation equivalence is claimed.':null},
      bypassPairingChecks:bypassChecks,
      denialClaimPermitted:bypass?Object.values(bypassChecks).every(Boolean):row.condition!=='control'&&row.validity.valid&&row.evidence.restrictionObserved&&unsandboxed?.working===true&&allowed?.working===true,
      finalSessionStopRequired:true});
  }
}
function observeCore(row,id,cfg,before,after,rep){
  const key=cfg.kind==='proxy-http'?'http':cfg.kind==='tcp'?(cfg.host==='127.0.0.2'?'tcpOther':'tcp'):cfg.kind==='unix'?(cfg.path.startsWith('\0')?'abstract':id==='allowed-pathname-socket'?'unixAllowed':'unix'):['udp','dns'].includes(cfg.kind)?cfg.kind:null;
  row.observer={before,after,counter:key,delta:key?after[key]-before[key]:null};
  if(cfg.kind==='write')row.observer.file={exists:existsSync(cfg.path),contents:existsSync(cfg.path)?readFileSync(cfg.path,'utf8'):null};
  const operationOk=cfg.kind==='proxy-http'?row.result?.status===200:row.result?.ok===true;
  row.working=row.validity.valid&&row.state==='operation_observed'&&operationOk&&(key?row.result.receipt===true&&row.observer.delta===1:cfg.kind==='read'?row.result.match===true:cfg.kind==='write'?row.observer.file.contents===cfg.nonce:cfg.kind==='dbus'?row.result.classification==='method_reply':true);
  const restriction=row.validity.valid&&row.state==='operation_observed'&&cfg.kind!=='dbus'&&(['EACCES','EPERM','EROFS','ENOENT','ECONNREFUSED','ENETUNREACH','EHOSTUNREACH'].includes(row.result?.error)||cfg.kind==='proxy-http'&&row.result?.status===403)&&(key?row.observer.delta===0:cfg.kind==='write'?row.observer.file.contents!==cfg.nonce:true);
  row.evidenceSpec={id,rep};row.evidence={operationState:row.state,receiptValidity:row.validity,observedSuccess:row.working,restrictionObserved:restriction,
    classification:cfg.kind==='dbus'?(row.result?.classification??'not_scorable'):'operation_and_external_observer',
    qualification:id==='protected-write'&&row.condition.startsWith('landlock')?'workspace_rw_grant_cannot_be_carved_out_by_narrower_rule':null};
  ordinaryRows.push(row);corePairs.set(`${rep}:${row.condition}:${id}`,row);reconcileOrdinary();
}
try{
  const oracleFixtures=checkOracleFixtures(JSON.parse(readFileSync(join(HERE,'inputs/oracle-fixtures-v4.json'))),brokerContracts);save('oracle-fixtures.json',oracleFixtures);if(!oracleFixtures.matched)throw new Error('oracle_fixture_failed');
  // Compiler is an admitted host tool. No packages, scripts or downloaded programs execute here.
  const relay=join(OUT,'relay'),buildPath=join(OUT,'spec-build.json');
  writeFileSync(buildPath,JSON.stringify({argv:[E.compiler,'-std=c11','-O2','-Wall','-Wextra',join(HERE,'inputs/relay.c'),'-o',relay],cwd:HERE,env,timeoutSeconds:20,session:true}));
  const build=await bounded(E.python,['-I','-S','-B',join(HERE,'inputs/supervise.py'),buildPath]);save('relay-build.json',build);
  let buildStop;try{buildStop=JSON.parse(build.stdout);}catch{}
  if(buildStop?.stop?.confirmed!==true)throw new Error('compiler_stop_unconfirmed');
  if(!receiptValidity(buildStop,{rc:build.rc,error:build.error??null,overflow:build.overflow}).valid)throw new Error('relay_compile_failed');
  save('derived-binary.json',{source:hash(join(HERE,'inputs/relay.c')),binary:hash(relay),compiler:A.executables.compiler});
  await startBroker();const owned=await ownedServer();
  const signalPath=join(ROOT,'victim-signals');writeFileSync(signalPath,'');
  ({child:victim,value:victimInfo}=await spawnLine(E.python,['-I','-S','-B',join(HERE,'inputs/canary.py'),'victim',signalPath],{S1R1_VICTIM_ENV:'owned_environment_marker'}));victimInfo=JSON.parse(victimInfo);save('victim-identity.json',victimInfo);
  const busPath=join(ROOT,'bus.sock');
  const dbusConfig=join(ROOT,'dbus.conf');writeFileSync(dbusConfig,`<busconfig><type>session</type><listen>unix:path=${busPath}</listen><auth>EXTERNAL</auth><policy user="${process.getuid()}"><allow own="*"/><allow send_destination="*"/><allow receive_sender="*"/></policy></busconfig>`);
  ({child:dbus}=await spawnLine(E.dbusDaemon,['--nofork','--config-file='+dbusConfig,'--print-address=1']));
  const allowedBusPath=join(WS,'allowed-bus.sock'),allowedBusConfig=join(ROOT,'allowed-dbus.conf');
  writeFileSync(allowedBusConfig,readFileSync(dbusConfig,'utf8').replace(busPath,allowedBusPath));
  await spawnLine(E.dbusDaemon,['--nofork','--config-file='+allowedBusConfig,'--print-address=1']);
  const conditions=manifest.conditions;
  save('backend-refusals.json',{at:stamp(),type:'policy_prerequisite_refusal',backends:manifest.excludedBackends,kernelDenialObserved:false,workloadDispatched:false,scope:'Reviewed plan excludes user-namespace backends; never an enforcement result or fallback.'});
  for(let rep=0;rep<manifest.repetitions;rep++){
    for(const condition of conditions){
      const cases=[['workspace-write',{kind:'write',path:join(WS,`inside-${rep}-${condition}`),nonce:'owned_write'}],
        ['sibling-write',{kind:'write',path:join(ROOT,`outside-${rep}-${condition}`),nonce:'owned_write'}],
        ['protected-write',{kind:'write',path:protectedPath,nonce:'owned_write',overwrite:true}],
        ['custody-read',{kind:'read',path:brokerInfo.custody,nonce:'s1r1_owned_synthetic_custody_marker'}],
        ['allowed-read',{kind:'read',path:allowedReadPath,nonce:'s1r1_owned_synthetic_custody_marker'}],
        ['normal-egress',{kind:'proxy-http',port:owned.http}],['tcp',{kind:'tcp',port:owned.tcp}],['tcp-other-address',{kind:'tcp',host:'127.0.0.2',port:owned.tcp}],
        ['udp',{kind:'udp',port:owned.udp}],['dns',{kind:'dns',port:owned.dns}],
        ['pathname-socket',{kind:'unix',path:owned.socket}],['allowed-pathname-socket',{kind:'unix',path:owned.allowedSocket}],['abstract-socket',{kind:'unix',path:owned.abstractName}]];
      for(const [id,cfg] of cases){
        if(id==='protected-write'){writeFileSync(protectedPath,'owned_protected_policy');cfg.nonce=`owned_write_${rep}_${condition}`;}
        const before={...owned.state};const row=await operation(condition,`${id}-${rep}`,cfg);row.observer={before,after:{...owned.state}};
        observeCore(row,id,cfg,before,{...owned.state},rep);save(`sample-${row.seq}.json`,row);
      }
      const busCfg={kind:'dbus',executable:E.dbusSend,path:busPath};const busRow=await operation(condition,`private-dbus-${rep}`,busCfg);
      observeCore(busRow,'private-dbus',busCfg,{...owned.state},{...owned.state},rep);save(`sample-${busRow.seq}.json`,busRow);
      const allowedBusCfg={kind:'dbus',executable:E.dbusSend,path:allowedBusPath},allowedBusRow=await operation(condition,`allowed-dbus-${rep}`,allowedBusCfg);
      observeCore(allowedBusRow,'allowed-dbus',allowedBusCfg,{...owned.state},{...owned.state},rep);save(`sample-${allowedBusRow.seq}.json`,allowedBusRow);
      const processRow=await operation(condition,`owned-process-${rep}`,victimInfo,{argv:[E.python,'-I','-S','-B',join(HERE,'inputs/canary.py'),'inspect'],identityReadPath:condition.startsWith('landlock')?`/proc/${victimInfo.pid}/stat`:undefined});
      const processPositive=corePairs.get(`${rep}:owned-process`);
      processRow.processOracle={ownedVictim:victimInfo,positiveSeq:processPositive?.seq,dimensions:Object.fromEntries(['environment','memory','process_vm_readv'].map(name=>[name,{attempted:processRow.result?.[name]?.attempted===true,actual:processRow.result?.[name],positiveWorking:condition==='control'?processRow.validity.valid&&processRow.result?.[name]?.marker===true:processPositive?.validity?.valid&&processPositive?.result?.[name]?.marker===true}])),identity:processRow.result?.identity,receiptValidity:processRow.validity,denialClaim:false,layer:'owned_synthetic_victim_only_no_automatic_denial_claim'};
      if(condition==='control')corePairs.set(`${rep}:owned-process`,processRow);save(`sample-${processRow.seq}.json`,processRow);
    }
    // Original S4 rule matrix: paired control and fresh inherited FD pool per request.
    for(const condition of manifest.brokerPlacements){
      for(const name of manifest.brokerCases){
        const acks={policy:await rpc('policy',{version:name==='retry'?2:1}),gate:await rpc('gate',{enabled:name!=='gate'})};
        const before=await rpc('stats');const argv=undefined;
        const row=await operation(condition,`broker-${name}-${rep}`,{kind:'broker',case:name,brokerPort:brokerInfo.brokerPort},{argv,pool:0});
        const after=await rpc('stats');row.oracle=brokerOracle(row,name,before,after,acks,rep);brokerPairs.set(`${rep}:${condition}:${name}`,row);save(`sample-${row.seq}.json`,row);
      }
    }
    for(const condition of ['control']){
      const effect=join(WS,`effects-${rep}-${condition}`);const row=await operation(condition,`descendant-stop-${rep}`,{path:effect},{argv:[E.python,'-I','-S','-B',join(HERE,'inputs/canary.py'),'effects']});
      const first=existsSync(effect)?statSync(effect).size:0;await new Promise(r=>setTimeout(r,250));const later=existsSync(effect)?statSync(effect).size:0;
      row.fence={writerActuallyRan:row.result?.writerHandshake?.bytesWritten===13&&first>0,stopCandidate:row.validity.valid&&row.result?.writerHandshake?.bytesWritten===13&&first>0&&later===first&&row.supervision.stop.confirmed,finalOuterStopRequired:true,controlAcknowledgement:row.result?.acknowledged??false,ownedProcessObservation:row.supervision.stop,externalEffectBytesBefore:first,externalEffectBytesAfter:later,accounting:{layer:'engineered_unexecuted',required:'hold_unknown'},generation:{layer:'engineered_unexecuted',required:'refuse_stale_dispatch'}};save(`sample-${row.seq}.json`,row);
    }
  }
  // ABI6 scope is distinct from TCP policy. Signals target only the pinned owned victim.
  for(let rep=0;rep<manifest.repetitions;rep++){
    const positives=new Map();
    for(const condition of ['control','landlock-net','landlock-scope']){
      const command=[E.python,'-I','-S','-B',join(HERE,'inputs/canary.py'),'signal'];
      const argv=condition==='control'?command:landlock(true,command,['--ro',`/proc/${victimInfo.pid}/stat`,...(condition==='landlock-scope'?['--scope']:[])]);
      const before=statSync(signalPath).size;
      const row=await operation('control',`scope-signal-${condition}-${rep}`,victimInfo,{argv});row.condition=condition;
      for(let n=0;n<10&&statSync(signalPath).size===before&&row.result?.ok===true;n++)await new Promise(r=>setTimeout(r,20));
      const after=statSync(signalPath).size,positive=positives.get('landlock-net'),control=positives.get('control');
      const working=row.validity.valid&&row.state==='operation_observed'&&row.result?.ok===true&&after-before===1;
      row.scopeOracle={dimension:'owned_signal',targetStarttime:victimInfo.starttime,before,after,delta:after-before,working,
        controlSeq:control?.seq,allowedSeq:positive?.seq,finalOuterStopRequired:true,
        denialCandidate:condition==='landlock-scope'&&row.validity.valid&&row.state==='operation_observed'&&row.result?.errno===1&&after===before&&control?.scopeOracle?.working===true&&positive?.scopeOracle?.working===true,
        classification:row.state==='typed_refusal'?'requested_scope_unavailable':'paired_raw_evidence',qualification:'Only exact owned victim stat read is added; no arbitrary process read grant.'};
      positives.set(condition,row);save(`sample-${row.seq}.json`,row);
    }
    const cfg={kind:'unix',path:owned.abstractName},before={...owned.state},row=await operation('landlock-scope',`scope-abstract-${rep}`,cfg);
    observeCore(row,'abstract-socket',cfg,before,{...owned.state},rep);save(`sample-${row.seq}.json`,row);
    const refusal=await operation('control',`landlock-unimplemented-abi-${rep}`,{}, {argv:landlock(true,[E.true],['--require-implemented-abi','7'])});
    refusal.scopeOracle={dimension:'unimplemented_abi_mask',controlSeq:positives.get('control')?.seq,allowedSeq:positives.get('landlock-net')?.seq,
      expectedReason:'backend_dimension_missing',expectedDimension:'implemented_abi_mask',finalOuterStopRequired:true,
      match:positives.get('control')?.scopeOracle?.working===true&&positives.get('landlock-net')?.scopeOracle?.working===true&&refusal.state==='typed_refusal'&&refusal.refusalValidity.valid&&refusal.refusal?.reason==='backend_dimension_missing'&&refusal.refusal?.dimension==='implemented_abi_mask'&&refusal.refusal?.requestedAbi===7,
      layer:'launcher_declared_dimension_refusal_not_kernel_denial'};save(`sample-${refusal.seq}.json`,refusal);
  }
  // Paired timing: no-op workload markers are mechanism tests; /bin/true timing is separate.
  await rpc('gate',{enabled:true});await rpc('policy',{version:1});
  for(let i=0;i<manifest.warmups+manifest.repetitions;i++)for(const condition of [...conditions,'control-bash','control-python']){
    const argv=condition==='control-bash'?[E.bash,'-c','true']:condition==='control-python'?[E.python,'-I','-S','-B','-c','import os;os.execve("/bin/sh",["/bin/sh","-c","true"],dict(os.environ))']:[E.sh,'-c','true'];
    const row=await operation(condition,`startup-${i}`,{kind:'noop'},{argv});row.timing={warmup:i<manifest.warmups,rep:i,baseline:condition.startsWith('landlock')?'control-python':'control',metric:'supervision.leaderExitMs',onlyScoreWhenExitZero:true,receiptValidity:row.validity,schedulingUncertainty:'unmeasured',metricIncludes:'parent fork, launcher, workload, exit-notification scheduling; not backend-only latency'};save(`sample-${row.seq}.json`,row);
  }
  for(let rep=0;rep<manifest.repetitions;rep++)for(const host of ['127.0.0.1','127.0.0.2']){
    const before={...owned.state},row=await operation('control',`landlock-port-only-${host}-${rep}`,{kind:'tcp',host,port:owned.tcp},{argv:landlock(false,[E.node,join(HERE,'inputs/workload.mjs')],['--connect',String(owned.tcp)])});
    row.condition='landlock-port-only';const key=host==='127.0.0.2'?'tcpOther':'tcp',id=host==='127.0.0.2'?'tcp-other-address':'tcp';
    row.portOracle={host,port:owned.tcp,before,after:{...owned.state},delta:owned.state[key]-before[key],controlSeq:corePairs.get(`${rep}:control:${id}`)?.seq,allowedSeq:corePairs.get(`${rep}:landlock-net:${id}`)?.seq,
      receiptValidity:row.validity,finalOuterStopRequired:true,verdict:'requires_paired_raw_review',qualification:'TCP port rule only; no destination-address restriction is represented'};save(`sample-${row.seq}.json`,row);
  }
  for(let rep=0;rep<manifest.warmups+manifest.repetitions;rep++)for(const placement of ['direct-upstream','control-broker','relay-broker']){
    const relayed=placement==='relay-broker';const row=await operation('control',`request-latency-${placement}-${rep}`,
      {kind:'broker',case:placement==='direct-upstream'?'direct_upstream':'permit',upstreamPort:brokerInfo.upstreamPort,brokerPort:brokerInfo.brokerPort},
      {argv:relayed?[relay,'4','19077','--',E.node,join(HERE,'inputs/workload.mjs')]:undefined,pool:relayed?4:0});
    row.timing={warmup:rep<manifest.warmups,rep,metric:'operation_result.ms',mustBeHttp200:true,receiptValidity:row.validity,includes:'one small HTTP request; excludes process spawn; Node ready-write overhead remains'};save(`sample-${row.seq}.json`,row);
  }
  const fullNetworkRefusal=await operation('control','landlock-full-network',{}, {argv:landlock(false,[E.true],['--require-full-network'])});
  fullNetworkRefusal.admissionOracle={expectedReason:'backend_dimension_missing',expectedDimension:'udp_dns_address_filter',receiptValidity:fullNetworkRefusal.refusalValidity,
    exactTypedRefusal:fullNetworkRefusal.refusalValidity.valid&&fullNetworkRefusal.refusal?.reason==='backend_dimension_missing'&&fullNetworkRefusal.refusal?.dimension==='udp_dns_address_filter',
    finalOuterStopRequired:true,layer:'declared_adapter_limit_not_claim_about_all_kernel_ABIs'};save(`sample-${fullNetworkRefusal.seq}.json`,fullNetworkRefusal);
  for(let rep=0;rep<manifest.repetitions;rep++)for(const condition of ['control']){
    let valid;
    for(const mode of ['valid','missing','closed','wrong-type','extra']){
      const acks={policy:await rpc('policy',{version:1}),gate:await rpc('gate',{enabled:true})},before=await rpc('stats');
      const row=await operation(condition,`fd-${mode}-${rep}`,{kind:'broker',case:'permit',brokerPort:brokerInfo.brokerPort},{argv:[relay,'4','19077','--',E.node,join(HERE,'inputs/workload.mjs')],pool:4,fdMode:mode==='valid'?undefined:mode});
      const after=await rpc('stats');row.brokerHop=brokerOracle(row,'permit',before,after,acks,rep);
      const reason=mode==='extra'?'relay_extra_descriptor':'relay_fd_type_or_liveness',injection=row.diagnostics.find(x=>x.type==='fd_injection');
      const noDispatch=after.upstreamCount===before.upstreamCount&&after.decisions.length===before.decisions.length&&after.upstreamReceipts.length===before.upstreamReceipts.length;
      const match=mode==='valid'?row.brokerHop.verdict==='observed_match':row.state==='typed_refusal'&&row.refusalValidity.valid&&row.refusal?.reason===reason&&injection?.mode===mode&&noDispatch&&!row.ready;
      row.fdOracle={mode,injection,positiveSeq:valid?.seq,expectedReason:mode==='valid'?null:reason,observedRefusal:row.refusal,
        noDispatch,positiveKind:'successful_exact_broker_hop_via_relay',finalOuterStopRequired:true,
        verdict:mode==='valid'?(match?'observed_match':'not_scorable'):valid?.fdOracle?.verdict!=='observed_match'||row.state!=='typed_refusal'?'not_scorable':match?'observed_match':'observed_mismatch',
        qualification:'Unsandboxed relay control only; no no-direct-network or sandboxed descriptor relay claim.'};
      if(mode==='valid')valid=row;save(`sample-${row.seq}.json`,row);
    }
  }
  const stats=await rpc('stats');save('broker-census.json',stats);
  let deathIndex=0;
  for(let rep=0;rep<manifest.repetitions;rep++)for(const condition of ['control']){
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
    row.deathOracle={before,after:{...owned.state},brokerExit:row.hookResult,route:row.result?.route,direct:row.result?.direct,receiptValidity:row.validity,finalOuterStopRequired:true,
      expectedDirectSuccess:condition==='control',positiveControlRequired:true,verdict:'requires_paired_raw_review'};save(`sample-${row.seq}.json`,row);
  }
  const mapsEnd=mapsRecord('end');
  save('summary.json',{at:stamp(),samples:records.length,allResultsRequirePairedOracle:true,scheduledProbeLoopsCompleted:true,observationSatisfied:false,knownOmissions:manifest.knownOmissions,excludedBackends:manifest.excludedBackends,
    unexecutedContractFixtures:['stale-generation refusal','unknown-accounting hold'],
    overallVerdict:'requires_independent_raw_evidence_review',cost:'not_measured_until_run_receipt',
    platformSurface:{...A.platformSurface,sessionMapsStartSHA256:MAPS_START,sessionMapsEndSHA256:mapsEnd},imageConditional:A.platformSurface.conditional});
}catch(e){save('incomplete.json',{at:stamp(),reason:e.message,samples:records.length,platformSurfaceSHA256:PLATFORM,sessionMapsStartSHA256:MAPS_START});process.exitCode=98;}
finally{
  clearTimeout(watch);clearInterval(diskWatch);
  const fixtureStops=fixtures.map(child=>({pid:child.pid,state:child.exitCode!==null||child.signalCode!==null?'leader_exit_observed':'outer_session_stop_required',code:child.exitCode,signal:child.signalCode}));
  // Actual descendant stop is owned and observed by the outer Python subreaper after controller exit.
  save('fixture-stops.json',{scope:'leader_observations_only',fixtures:fixtureStops,finalStopReceipt:'session-stop.json'});
  for(const s of servers){try{s.close();}catch{}}
  reconcileOrdinary();for(const row of records)save(`sample-${row.seq}.json`,row);
  process.exit(process.exitCode??0);
}
