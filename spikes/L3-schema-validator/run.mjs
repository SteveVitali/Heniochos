import fs from 'node:fs';
import {spawnSync,execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
if(!process.argv[2]){
 const env={PATH:process.env.PATH};const results=[];
 for(const mode of ['jit','fallback','direct','direct-deny-codegen']){
 const args=[...(mode==='direct-deny-codegen'?['--disallow-code-generation-from-strings']:[]),new URL(import.meta.url).pathname,mode];
 const r=spawnSync(process.execPath,args,{encoding:'utf8',env,timeout:15000});
 if(r.status!==0)throw new Error(mode+': '+r.stderr.slice(0,500));results.push(JSON.parse(r.stdout));
 }
 fs.writeFileSync(new URL('./out/result.json',import.meta.url),JSON.stringify({stamp:execFileSync('date',['-u','+%FT%TZ'],{encoding:'utf8',env}).trim(),runtime:process.version,results},null,2)+'\n');
 console.log(JSON.stringify(results));
}else{
 const mode=process.argv[2],direct=mode.startsWith('direct');
 const cases=JSON.parse(fs.readFileSync(new URL('./inputs/cases.json',import.meta.url)));
 let count=0;const Original=globalThis.Function;
 globalThis.Function=new Proxy(Original,{construct(t,a,n){count++;return Reflect.construct(t,a,n)},apply(t,s,a){count++;return Reflect.apply(t,s,a)}});
 const {Compile}=await import('typebox/compile');const {Check}=await import('typebox/schema');const {Settings}=await import('typebox/system');
 if(mode==='fallback')Settings.Set({useAcceleration:false});
 globalThis.__L3_SENTINEL=0;
 const rows=cases.map(c=>{const start=count;let validator=direct?null:Compile(c.schema);let run=direct?v=>Check(c.schema,v):v=>validator.Check(v);
 const good=run(c.good),bad=run(c.bad),times=[];
 for(let rep=0;rep<6;rep++){let t=performance.now();for(let i=0;i<100;i++){run(c.good);run(c.bad)}let ms=performance.now()-t;if(rep)times.push(ms/200)}
 return {id:c.id,good,bad,sentinel:globalThis.__L3_SENTINEL,FunctionCalls:count-start,accelerated:validator?.IsAccelerated()??false,generatedChars:validator?.Code().length??0,timesMs:times,pass:good===true&&bad===false&&globalThis.__L3_SENTINEL===0};});
 console.log(JSON.stringify({mode,FunctionCalls:count,rows}));
}
