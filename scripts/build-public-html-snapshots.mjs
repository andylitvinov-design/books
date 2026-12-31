// Opt-in static generation after the actual Next build. A failed snapshot
// prevents the pilot build from being released. No provider calls or cookies.
import {spawn} from 'node:child_process';
import {mkdir,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createServer} from 'node:net';
import {setTimeout as sleep} from 'node:timers/promises';
import {PUBLIC_DOCUMENTS,snapshotFileName,SNAPSHOT_SOURCE} from '../lib/public-html-snapshot-policy.mjs';
import {securePublicSnapshot,assertPublicSnapshotBudget} from '../lib/public-html-snapshot-build.mjs';
import {encodePublicSnapshot} from '../lib/public-html-snapshot-encoding.mjs';
import {assertPublicMyCoachFirstFrame,optimizePublicHomeCss,extractCriticalSheet} from '../lib/public-home-css-delivery.mjs';

const dir=resolve('assets/public-html-snapshots');
if(process.env.HH_PUBLIC_HTML_STATIC_PILOT==='true') {
  await mkdir(dir,{recursive:true});
  if(process.argv.includes('--prepare')) {
    // Make filenames available to Next output-file tracing before compilation.
    for(const item of PUBLIC_DOCUMENTS) await writeFile(resolve(dir,snapshotFileName(item)),'{}');
  } else {
    const server=createServer();
    await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
    const port=server.address().port;
    await new Promise(ok=>server.close(ok));
    const base='http://127.0.0.1:'+port;
    const proc=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{
      env:{...process.env,NODE_ENV:'production'},stdio:['ignore','ignore','inherit']
    });
    try {
      let ready=false;
      for(let attempt=0;attempt<60;attempt++){
        if(proc.exitCode!==null) throw Error('Next start exited');
        try{
          const response=await fetch(base+'/robots.txt',{signal:AbortSignal.timeout(1500),redirect:'manual'});
          await response.arrayBuffer();
          if(response.ok){ready=true;break;}
        }catch{}
        await sleep(500);
      }
      if(!ready) throw Error('Next start unavailable');
      const snapshots=[];
      for(const item of PUBLIC_DOCUMENTS){
        const response=await fetch(base+item.path,{redirect:'manual',signal:AbortSignal.timeout(30000),
          headers:{accept:'text/html',[SNAPSHOT_SOURCE]:'1'}});
        if(response.status!==200 || response.headers.has('set-cookie') ||
           !/^text\/html\b/i.test(response.headers.get('content-type')||'')) throw Error('invalid public render: '+item.path);
        const csp=response.headers.get('content-security-policy')||'';
        const staticDir=resolve('.next/static');
        let html=await response.text(),heroSrc;
        const blockingStyles=new Set();
        if(item.page==='my-coach') {
          const [{parse,serialize},{default:Beasties}]=await Promise.all([
            import('parse5'),import('beasties')
          ]);
          heroSrc=assertPublicMyCoachFirstFrame(html,parse,item.locale);
          html=await optimizePublicHomeCss({html,csp,item,staticDir,parse,serialize,
            onBlockingStyle:href=>blockingStyles.add(href),
            extract:args=>extractCriticalSheet({...args,Beasties}),
            onBudgetFallback:bytes=>console.warn('Critical CSS budget miss; keeping original stylesheets:',item.path,bytes)});
        }
        const secured=await securePublicSnapshot({html,csp,item,staticDir});
        assertPublicSnapshotBudget(secured,item);
        const snapshot=encodePublicSnapshot(secured);
        if(heroSrc)snapshot.heroSrc=heroSrc;
        if(blockingStyles.size)snapshot.blockingStyles=[...blockingStyles].slice(0,2);
        snapshots.push([resolve(dir,snapshotFileName(item)),snapshot]);
      }
      for(const [file,snapshot] of snapshots){
        await writeFile(file+'.tmp',JSON.stringify(snapshot));
        await rename(file+'.tmp',file);
        console.log('Generated public HTML:',snapshot.path);
      }
    }finally{proc.kill('SIGTERM');}
  }
}
