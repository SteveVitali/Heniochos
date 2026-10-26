// THROWAWAY L5 local storage fixture. No production imports, accounts, or credentials.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {randomBytes,createCipheriv,createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import pg from 'pg';
const root=fileURLToPath(new URL('.',import.meta.url));
const cfg=JSON.parse(readFileSync(root+'inputs/conditions.json'));
const env=Object.fromEntries(['PATH','HOME','DOCKER_HOST','DOCKER_CONTEXT','DOCKER_CONFIG'].filter(k=>process.env[k]).map(k=>[k,process.env[k]]));
const cmd=(...args)=>execFileSync(args.shift(),args,{env,encoding:'utf8',timeout:60000,stdio:['ignore','pipe','pipe']}).trim();
const stamp=()=>cmd('date','-u','+%FT%TZ');
const pct=(a,p)=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*p)-1];
const summary=a=>({p50:pct(a,.5),p99:pct(a,.99),min:Math.min(...a),max:Math.max(...a)});
const ids=[]; const out={started:stamp(),config:cfg,rows:[],gc:[],checks:{},images:{}}; let db,base;
mkdirSync(root+'out',{recursive:true});
const persist=()=>writeFileSync(root+'out/results.json',JSON.stringify(out,null,2));
async function s3(method,key='',body){const r=await fetch(base+'/'+key,{method,body,signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('s3 status '+r.status);return Buffer.from(await r.arrayBuffer());}
const watchdog=setTimeout(()=>{out.error='wall-clock cap';persist();for(const id of ids)try{cmd('docker','rm','-f','-v',id);}catch{}process.exit(1);},cfg.maxRuntimeMs);
try {
 const free=Number(cmd('df','-k',root).split('\n').at(-1).split(/\s+/)[3]);if(free<8*1024*1024)throw Error('less than 8 GiB free');out.freeKiB=free;
 out.host={os:cmd('sw_vers','-productVersion'),arch:cmd('uname','-m'),cpu:cmd('sysctl','-n','machdep.cpu.brand_string'),ram:cmd('sysctl','-n','hw.memsize'),node:process.version,docker:cmd('docker','version','--format','{{.Server.Version}}')};
 for(const image of ['postgres:16.4-alpine','node:24-bookworm-slim'])out.images[image]=JSON.parse(cmd('docker','image','inspect',image,'--format','{{json .}}')).Id;
 const dbid=cmd('docker','run','-d','--label','heniochos.unit=L5','-e','POSTGRES_HOST_AUTH_METHOD=trust','-p','127.0.0.1::5432','postgres:16.4-alpine');ids.push(dbid);out.containerIds=[...ids];persist();
 const s3id=cmd('docker','run','-d','--label','heniochos.unit=L5','-p','127.0.0.1::4568','-v',root+':/spike:ro','-w','/spike','node:24-bookworm-slim','node','server.cjs');ids.push(s3id);out.containerIds=[...ids];persist();
 const dbport=Number(cmd('docker','port',dbid,'5432/tcp').split(':').at(-1));base='http://127.0.0.1:'+cmd('docker','port',s3id,'4568/tcp').split(':').at(-1)+'/l5fixture';
 for(let i=0;i<60;i++){try{const c=new pg.Client({host:'127.0.0.1',port:dbport,user:'postgres',database:'postgres',connectionTimeoutMillis:1000});await c.connect();db=c;break;}catch{await new Promise(r=>setTimeout(r,500));}}if(!db)throw Error('pg unavailable');
 for(let i=0;i<60;i++){try{await s3('GET');break;}catch(e){if(i===59)throw e;await new Promise(r=>setTimeout(r,500));}}
 out.s3Node=cmd('docker','exec',s3id,'node','--version');out.s3Kernel=cmd('docker','exec',s3id,'uname','-a');
 out.settings={};for(const k of ['server_version','fsync','synchronous_commit','full_page_writes','wal_sync_method','wal_compression'])out.settings[k]=(await db.query('SHOW '+k)).rows[0][k];
 await db.query(`CREATE TABLE run(head bigint NOT NULL,fence int NOT NULL); INSERT INTO run VALUES(0,1); CREATE TABLE blobs(k text PRIMARY KEY,data bytea); CREATE TABLE events(seq bigint PRIMARY KEY,body jsonb NOT NULL); CREATE TABLE pending(k text PRIMARY KEY,expires bigint NOT NULL,referenced boolean NOT NULL DEFAULT false);`);
 let seq=0;
 async function commit(key,bytes,fail=false){await db.query('BEGIN');try{const updated=await db.query('UPDATE run SET head=$1 WHERE head=$2 AND fence=1',[seq+12,seq]);if(updated.rowCount!==1)throw Error('fence');await db.query('INSERT INTO blobs VALUES($1,$2)',[key,bytes]);await db.query('INSERT INTO events SELECT $1::bigint+i,jsonb_build_object(\'ref\',$2::text,\'kind\',\'fixture\',\'i\',i) FROM generate_series(1,12) i',[seq,key]);if(fail)throw Error('injected');await db.query('COMMIT');seq+=12;}catch(e){await db.query('ROLLBACK');throw e;}}
 for(let rep=0;rep<=cfg.reps;rep++)for(const size of cfg.sizes)for(const arm of (rep%2?['object','bytea']:['bytea','object'])){
  const total=[],sql=[],upload=[];const keys=[];const key=randomBytes(32);const plain=Buffer.alloc(size,0x61);const start=stamp();
  for(let n=0;n<cfg.groups;n++){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);const data=Buffer.concat([iv,cipher.update(plain),cipher.final(),cipher.getAuthTag()]);const k=`r${rep}-${size}-${arm}-${n}`;keys.push(k);const t=performance.now();let ts=t;if(arm==='object'){await s3('PUT',k,data);ts=performance.now();upload.push(ts-t);}await commit(k,arm==='bytea'?data:null);sql.push(performance.now()-ts);total.push(performance.now()-t);if(n===0){const stored=arm==='bytea'?(await db.query('SELECT data FROM blobs WHERE k=$1',[k])).rows[0].data:await s3('GET',k);if(!stored.equals(data))throw Error('readback mismatch');}}
  key.fill(0);out.rows.push({rep,warmup:rep===0,size,arm,started:start,finished:stamp(),groups:cfg.groups,total:summary(total),sql:summary(sql),upload:upload.length?summary(upload):null});persist();console.log(JSON.stringify({rep,size,arm,p99:summary(total).p99}));
  await db.query('TRUNCATE blobs,events');if(arm==='object')for(const k of keys)await s3('DELETE',k);
 }
 // Fault path: upload succeeds, transaction rolls back. GC claims under SQL lock and rechecks refs.
 for(let rep=1;rep<=5;rep++){
  const body=Buffer.alloc(1024,0x2a),now=Date.now(),old=[];let k=`orphan-${rep}`;await s3('PUT',k,body);try{await commit(k,null,true);}catch(e){if(e.message!=='injected')throw e;}if((await db.query('SELECT 1 FROM blobs WHERE k=$1',[k])).rowCount)throw Error('rollback leak');
  for(let n=0;n<20;n++){k=`gc-${rep}-${n}`;old.push(k);await s3('PUT',k,body);await db.query('INSERT INTO pending(k,expires) VALUES($1,$2)',[k,now-1]);}
  await db.query('INSERT INTO pending(k,expires) VALUES($1,$2)',[`orphan-${rep}`,now-1]);old.push(`orphan-${rep}`);
  const recent=`recent-${rep}`,live=`live-${rep}`;await s3('PUT',recent,body);await s3('PUT',live,body);await db.query('INSERT INTO pending(k,expires,referenced) VALUES($1,$3,false),($2,$4,true)',[recent,live,now+cfg.graceMs,now-1]);await commit(live,null);
  const t=performance.now();const listed=(await s3('GET')).toString();let count=0;
  const candidates=[...listed.matchAll(/<Key>([^<]+)<\/Key>/g)].map(m=>m[1]);
  for(const candidate of candidates){await db.query('BEGIN');const r=await db.query('SELECT * FROM pending WHERE k=$1 FOR UPDATE',[candidate]);if(r.rowCount&&Number(r.rows[0].expires)<now&&!r.rows[0].referenced&&!(await db.query('SELECT 1 FROM blobs WHERE k=$1',[candidate])).rowCount){await s3('DELETE',candidate);await db.query('DELETE FROM pending WHERE k=$1',[candidate]);count++;}await db.query('COMMIT');}
  const ms=performance.now()-t;if(count!==21)throw Error('GC count');if(!(await s3('GET',recent)).equals(body)||!(await s3('GET',live)).equals(body))throw Error('GC protected object');
  out.gc.push({rep,candidates:candidates.length,deleted:count,ms,protected:2});persist();await s3('DELETE',recent);await s3('DELETE',live);await db.query('TRUNCATE pending,blobs,events');
 }
 out.checks={readback:'48/48 conditions',rollback:'5/5',gcProtected:'10/10',gcDeleted:105,credentials:'none',powerLoss:'not tested',signature:'not tested',objectFsync:'absent in inspected write path'};
 out.finished=stamp();persist();
}catch(e){out.error=String(e.message).replace(/\n.*/s,'');persist();console.error('fixture failed:',e.code||e.name);process.exitCode=1;}
finally{clearTimeout(watchdog);try{await db?.end();}catch{}out.cleanup=[];for(const id of ids){try{cmd('docker','rm','-f','-v',id);out.cleanup.push({id,removed:true});}catch{out.cleanup.push({id,removed:false});}}out.cleanupAt=stamp();persist();}
