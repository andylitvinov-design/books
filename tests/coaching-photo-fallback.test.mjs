import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile,mkdir,rm,copyFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'

test('historical photos survive Commons timeouts without caching invalid fallback bytes',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'hh-photo-'))
 t.after(()=>rm(dir,{recursive:true,force:true}))
 const script='scripts/cache-ancient-coaching-photos.mjs'
 for(const file of [script,'lib/coaching/public-session-art.js','lib/personal-coaching/tradition-visuals.js']){
  await mkdir(dirname(join(dir,file)),{recursive:true})
  await copyFile(new URL('../'+file,import.meta.url),join(dir,file))
 }
 await writeFile(join(dir,'package.json'),'{"type":"module"}')
 const path='/images/holistic-house/coaching-ancient/telos.jpg'
 const local=join(dir,'public',path)
 const run=pathToFileURL(join(dir,script)).href
 let calls=0,live=0,broken=false
 t.mock.method(globalThis,'fetch',async (url,opts)=>{
  const fallback=url==='https://holistichouse.vercel.app'+path
  if(fallback){
   live++
   assert.equal(opts.redirect,'error')
   if(broken)return new Response('<html>invalid</html>',{headers:{'Content-Type':'image/jpeg'}})
  }else{
   assert.equal(new URL(url).origin,'https://commons.wikimedia.org')
   if(url.includes('Apollo_of_the_Belvedere.jpg')){calls++;throw Error('timeout')}
  }
  const png=url.toLowerCase().includes('.png')
  const data=Buffer.alloc(800)
  data.set(png?[137,80,78,71,13,10,26,10]:[255,216,255])
  return new Response(data,{headers:{'Content-Type':png?'image/png':'image/jpeg'}})
 })
 await import(run)
 assert.equal((await readFile(local)).length,800)
 await import(run+'?cached')
 assert.deepEqual([calls,live],[1,1])
 await rm(local)
 broken=true
 await assert.rejects(import(run+'?invalid'),/Could not mirror Apollo/)
 await assert.rejects(readFile(local),{code:'ENOENT'})
 assert.deepEqual([calls,live],[4,2])
})
