import { spawn } from 'node:child_process';
import { appendFileSync, closeSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PUBLIC_BROWSER_CASES } from './ci-public-services-plan.mjs';

const MAIN = 'verify-public-services-production.mjs';
// Dec 8 run 48091781979: main 381s, recommendations 135s, Ideas 107s,
// topics 99s, home 52s. Run the important home CTA early, then longer
// remaining cases first. Exactly the existing maximum of three browser
// processes; no new runner and no coverage reductions.
const PRIORITY = Object.freeze([
  MAIN, 'verify-home-consultation-first-screen.mjs',
  'verify-holistic-support-recommendations-mobile.mjs',
  'verify-ideas-mobile-browser.mjs', 'verify-holistic-topics-browser.mjs',
  'verify-business-quiz-mobile.mjs', 'verify-holistic-master-browser.mjs',
  'verify-academy-messenger-order.mjs', 'verify-service-cart-browser.mjs',
  'verify-alchemy-one-screen.mjs', 'verify-direction-focus-mobile.mjs',
  'verify-talisman-google-checkout-browser.mjs', 'verify-reiki-mobile-order-browser.mjs',
  'verify-storefront-shop-browser.mjs',
]);

// Registry equality is checked before starting any process. An added or
// missing browser case cannot accidentally be lost from this queue.
export function publicBrowserTasks(registry=PUBLIC_BROWSER_CASES) {
  if (!Array.isArray(registry) || registry.length!==PRIORITY.length ||
      new Set(registry).size!==registry.length ||
      PRIORITY.some(name=>!registry.includes(name)))
    throw Error('Public Services browser registry and schedule differ');
  return PRIORITY.flatMap(name=>name===MAIN
    ? ['0','1'].map(shard=>({id:name+'.shard-'+shard,name,shard}))
    : [{id:name,name,shard:null}]);
}

export async function runPublicBrowserQueue(tasks, execute, stop=()=>{}) {
  if (!Array.isArray(tasks) || !tasks.length ||
      new Set(tasks.map(task=>task.id)).size!==tasks.length ||
      typeof execute!=='function' || typeof stop!=='function')
    throw Error('Invalid Public Services browser queue');
  let cursor=0, failed=false;
  const results=new Map();
  const worker=async()=>{
    while(!failed && cursor<tasks.length){
      const task=tasks[cursor++];
      const started=Date.now();
      let code=1, error;
      try { code=await execute(task); }
      catch(e){error=String(e?.message||e);}
      const ended=Date.now();
      const ok=code===0 && error===undefined;
      results.set(task.id,{...task,ok,started,ended,code:Number.isInteger(code)?code:1,
        ...(error===undefined?{}:{error})});
      if(!ok&&!failed){ failed=true; stop(); }
    }
  };
  await Promise.all(Array.from({length:Math.min(3,tasks.length)},worker));
  const ordered=tasks.map(task=>results.get(task.id)||{...task,ok:false,notRun:true});
  return {ok:!failed&&ordered.every(row=>row.ok),results:ordered};
}

export function publicBrowserTimings(registry,results){
  return registry.map(name=>{
    const rows=results.filter(row=>row.name===name);
    const expected=name===MAIN?2:1;
    const ids=name===MAIN?[MAIN+'.shard-0',MAIN+'.shard-1']:[name];
    const complete=rows.length===expected&&ids.every(id=>rows.some(row=>row.id===id));
    const attempted=rows.filter(row=>!row.notRun&&Number.isFinite(row.started)&&Number.isFinite(row.ended));
    const seconds=attempted.length?Math.ceil((Math.max(...attempted.map(x=>x.ended))-
      Math.min(...attempted.map(x=>x.started)))/1000):0;
    const status=complete&&rows.every(x=>x.ok&&!x.notRun)?'PASS':
      attempted.some(x=>!x.ok)?'FAIL':'NOT_RUN';
    return {name,status,seconds};
  });
}

async function main(){
  // Only full production PR acceptance uses this queue. Focused and manual
  // workflows retain their existing case-selection and diagnostic behavior.
  if(process.env.GITHUB_EVENT_NAME!=='pull_request'||process.env.HH_PUBLIC_CASES!=='all')
    throw Error('Full PR browser queue requires exact full PR scope');
  const tasks=publicBrowserTasks();
  const directory='artifacts/public-services-production';
  mkdirSync(directory,{recursive:true});
  const active=new Set();
  let stopping=false, killTimer;
  const kill=(child,signal)=>{
    if(!child.pid)return;
    try{process.kill(-child.pid,signal);}catch(error){
      if(error?.code!=='ESRCH')child.kill(signal);
    }
  };
  const stop=()=>{
    stopping=true;
    for(const child of active)kill(child,'SIGTERM');
    if(!killTimer){
      killTimer=setTimeout(()=>{for(const child of active)kill(child,'SIGKILL');},2000);
      killTimer.unref();
    }
  };
  const interrupted=()=>{process.exitCode=1;stop();};
  process.once('SIGTERM',interrupted);
  process.once('SIGINT',interrupted);
  const execute=task=>{
    if(stopping)return Promise.resolve(1);
    const logfile=join(directory,task.id+'.log');
    const fd=openSync(logfile,'w');
    let child;
    try{
      child=spawn(process.execPath,['scripts/'+task.name],{
        detached:true,stdio:['ignore',fd,fd],
        env:{...process.env,HH_PUBLIC_SERVICES_SHARD:task.shard??'all',HH_PUBLIC_SERVICES_PARALLEL:'0'},
      });
    }finally{closeSync(fd);}
    active.add(child);
    const started=Date.now();
    return new Promise(resolve=>{
      let spawnError=false;
      child.once('error',error=>{
        spawnError=true;
        console.error('Browser launch error: '+task.id+' '+String(error.message));
      });
      child.once('close',(code,signal)=>{
        active.delete(child);
        const result=!spawnError&&code===0&&signal===null?0:1;
        console.log(task.id+': '+(result===0?'PASS':'FAIL')+' in '+Math.ceil((Date.now()-started)/1000)+'s');
        if(result!==0){
          try{console.error(readFileSync(logfile,'utf8').slice(-12000));}catch{}
        }
        resolve(result);
      });
    });
  };
  let outcome;
  try{
    outcome=await runPublicBrowserQueue(tasks,execute,stop);
  }finally{
    if(active.size)stop();
    if(killTimer)clearTimeout(killTimer);
    process.removeListener('SIGTERM',interrupted);
    process.removeListener('SIGINT',interrupted);
  }
  const timings=publicBrowserTimings(PUBLIC_BROWSER_CASES,outcome.results);
  writeFileSync(join(directory,'browser-tasks.json'),JSON.stringify(outcome.results,null,2)+'\n');
  // Preserve the original case-level timing and log names for CI consumers;
  // independent per-shard logs remain alongside the combined one.
  const logs=['0','1'].map(id=>join(directory,MAIN+'.shard-'+id+'.log'));
  const combined=logs.map((file,i)=>{
    try{return '=== shard '+i+' ===\n'+readFileSync(file,'utf8');}
    catch{return '=== shard '+i+' not executed ===\n';}
  }).join('\n');
  writeFileSync(join(directory,MAIN+'.log'),combined);
  for(const row of timings)appendFileSync(join(directory,'timings.csv'),
    row.name+','+row.status+','+row.seconds+'\n');
  if(!outcome.ok||timings.some(row=>row.status!=='PASS'))process.exitCode=1;
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await main();
