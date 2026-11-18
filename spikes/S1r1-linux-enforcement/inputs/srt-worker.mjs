// THROWAWAY srt0.0.79 condition. Helper/read requirements checked before backend import.
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
const cfg=JSON.parse(process.env.S1R1_CASE);
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
function refuse(reason){console.log(JSON.stringify({type:'prerequisite_refusal',reason,targetDispatched:false}));process.exit(97);}
try{
  if(!cfg.helperPath)refuse('required_helper_missing');
  if(hash(cfg.helperPath)!==cfg.helperHash)refuse('srt_helper_digest');
}catch{refuse('required_helper_missing');}
if(!Array.isArray(cfg.requiredReadPaths)||!cfg.requiredReadPaths.length||!Array.isArray(cfg.denyRead)||cfg.requiredReadPaths.some(path=>!cfg.denyRead.includes(path)))refuse('required_read_dimension_missing');
const admissionReceipt={type:'admission_result',helperDigestMatched:true,requiredReadPaths:cfg.requiredReadPaths.length,readPathsConfigured:cfg.denyRead.length,targetDispatched:false,layer:'owned_adapter_fixture_not_kernel_enforcement'};
if(cfg.admissionOnly){writeFileSync(cfg.admissionMarker,cfg.admissionNonce,{flag:'wx'});console.log(JSON.stringify(admissionReceipt));process.exit(0);}
const root=cfg.srtRoot;
if(JSON.parse(readFileSync(`${root}/package.json`)).version!=='0.0.79')refuse('srt_version');
const lookup=await import(pathToFileURL(`${root}/dist/sandbox/generate-seccomp-filter.js`));
if(realpathSync(await lookup.getApplySeccompBinaryPathAsync(cfg.helperPath))!==realpathSync(cfg.helperPath))refuse('srt_helper_resolution');
const {SandboxManager:SM}=await import(pathToFileURL(`${root}/dist/index.js`));
const initStart=performance.now();
await SM.initialize({network:{allowedDomains:cfg.allowedDomains,deniedDomains:[],allowAllUnixSockets:cfg.unixCounterpart===true},
  filesystem:{denyRead:cfg.denyRead,allowWrite:[cfg.workspace],denyWrite:[cfg.protectedPath]},
  seccomp:{applyPath:cfg.helperPath},bwrapPath:cfg.bwrapPath,socatPath:cfg.socatPath,ripgrep:{command:cfg.ripgrep},enableWeakerNestedSandbox:false});
const initializedMs=performance.now()-initStart,results=[];
function incomplete(reason){
  console.log(JSON.stringify({type:'srt_incomplete',reason,version:'0.0.79',initializedMs,results,stop:'outer_supervisor_required',reset:'not_claimed'}));
  process.exit(98);
}
for(const item of cfg.commands){
  const wrapStart=performance.now();const wrapped=await SM.wrapWithSandbox(item.command);const wrapMs=performance.now()-wrapStart;
  const spec={argv:[cfg.bashPath,'--noprofile','--norc','-c',wrapped],cwd:cfg.workspace,env:cfg.childEnv,timeoutSeconds:3,pool:0};
  const value=await new Promise(resolve=>{
    const child=spawn(cfg.pythonPath,['-I','-S','-B',cfg.supervisorPath,'--stdin-spec'],{env:cfg.childEnv,stdio:['pipe','pipe','pipe']});
    let stdout=Buffer.alloc(0),stderr=Buffer.alloc(0),overflow=false,done=false;
    const finish=(rc,error)=>{if(done)return;done=true;clearTimeout(timer);resolve({rc,error,stdout:stdout.toString(),stderr:stderr.toString(),overflow});};
    const add=(target,b)=>{if(target.length+b.length>150000)overflow=true;return Buffer.concat([target,b.subarray(0,Math.max(0,150000-target.length))]);};
    child.stdout.on('data',b=>{stdout=add(stdout,b);if(overflow)incomplete('supervisor_output_limit');});
    child.stderr.on('data',b=>{stderr=add(stderr,b);if(overflow)incomplete('supervisor_output_limit');});
    const timer=setTimeout(()=>incomplete('supervisor_deadline'),6000);
    child.on('error',()=>finish(null,'supervisor_launcher'));child.on('close',rc=>finish(rc));
    child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify(spec));
  });
  let supervision;try{supervision=JSON.parse(value.stdout);}catch{supervision={type:'protocol_failure'};}
  results.push({id:item.id,warmup:item.warmup,wrapMs,supervision,outer:{rc:value.rc,error:value.error??null,overflow:value.overflow,stderr:value.stderr}});
  if(value.error||value.overflow||supervision.type!=='supervision'||!supervision.stop?.confirmed||supervision.timeout||supervision.overflow||supervision.interrupted)incomplete('command_stop_or_capture_unconfirmed');
  // Only an owned descendant-stop receipt permits per-command backend cleanup.
  await SM.cleanupAfterCommand();
}
await SM.reset();
console.log(JSON.stringify({type:'srt_condition',version:'0.0.79',initializedMs,results,reset:'api_return_observed_not_process_stop',finalStop:'outer_supervisor_receipt_required'}));
