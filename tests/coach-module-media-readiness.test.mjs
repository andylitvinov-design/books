import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {inspectCoachModuleMedia} from '../scripts/coach-module-media-readiness.mjs'

const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const path='/images/holistic-house/my-coach-motion/fixture/'
const bytes=Buffer.from('fixture bytes, not playback evidence')
const asset=(name,sha256=hash(bytes))=>({path:path+name,sha256})
const motion={poster:asset('poster.webp'),opening:asset('opening.mp4'),listening:asset('listening.mp4')}
const staticMedia={poster:asset('still.webp'),directory:asset('directory.webp')}

test('local media readiness verifies actual bytes and reports every missing or mismatched declared file',async()=>{
 const root=await mkdtemp(join(tmpdir(),'coach-module-media-'))
 try{
  const save=async(a,content=bytes)=>{const dest=join(root,a.path);await mkdir(dirname(dest),{recursive:true});await writeFile(dest,content)}
  const pkg={kind:'new',motion,preview:{staticMedia}}
  for(const a of [...Object.values(motion),...Object.values(staticMedia)])await save(a)
  const good=await inspectCoachModuleMedia(pkg,{root})
  assert.equal(good.status,'verified');assert.equal(good.assets.length,5)
  assert.ok(good.assets.every(a=>a.status==='verified'&&a.bytes===bytes.length&&a.actualSha256===hash(bytes)))
  await rm(join(root,motion.listening.path));await save(motion.opening,Buffer.from('changed'))
  const bad=await inspectCoachModuleMedia(pkg,{root})
  assert.equal(bad.status,'incomplete')
  assert.deepEqual(bad.assets.map(a=>a.status),['verified','hash-mismatch','missing','verified','verified'])
  assert.equal((await inspectCoachModuleMedia({kind:'new',motion:null,preview:{staticMedia}},{root})).status,'missing-motion')
  assert.equal((await inspectCoachModuleMedia({kind:'new',motion:null},{root})).status,'missing-motion')
  assert.deepEqual(await inspectCoachModuleMedia({kind:'established'},{root}),{status:'legacy-not-checked',assets:[]})
 }finally{await rm(root,{recursive:true,force:true})}
})

test('local media readiness rejects malformed paths and filesystem escapes',async()=>{
 const root=await mkdtemp(join(tmpdir(),'coach-module-media-'))
 const outside=await mkdtemp(join(tmpdir(),'coach-module-outside-'))
 try{
  const target=join(outside,'image.webp');await writeFile(target,bytes)
  const dest=join(root,motion.poster.path);await mkdir(dirname(dest),{recursive:true});await symlink(target,dest)
  const report=await inspectCoachModuleMedia({kind:'new',motion:{poster:motion.poster,opening:{path:'/../image.mp4',sha256:hash(bytes)},listening:motion.listening}},{root})
  assert.equal(report.status,'incomplete')
  assert.deepEqual(report.assets.map(a=>a.status),['invalid-file','invalid-manifest','missing'])
 }finally{await rm(root,{recursive:true,force:true});await rm(outside,{recursive:true,force:true})}
})

import {runCoachModuleReadiness} from '../scripts/check-coach-module-readiness.mjs'
test('media verification is opt-in, fails closed for new packages, and never promotes admission',async()=>{
 const out=[];const errors=[];const options=[]
 const io={inspect:async(id,opts)=>{options.push(opts);return [{id,kind:id==='legacy'?'established':'new',admission:id==='held'?'held':'admitted',locales:{ru:{admission:'approved-live'}},...(opts.verifyMedia?{media:{status:id==='legacy'?'legacy-not-checked':id==='ready'?'verified':id==='held'?'verified':'missing-motion'}}:{})}]},write:s=>out.push(JSON.parse(s)),error:s=>errors.push(s)}
 assert.equal(await runCoachModuleReadiness(['--coach=missing'],io),0)
 assert.equal(options.at(-1).verifyMedia,false)
 assert.equal(await runCoachModuleReadiness(['--coach=missing','--verify-media'],io),1)
 assert.equal(out.at(-1).scope,'source-and-local-media')
 assert.equal(await runCoachModuleReadiness(['--coach=ready','--verify-media','--require-admitted','--locale=ru'],io),0)
 assert.equal(await runCoachModuleReadiness(['--coach=held','--verify-media','--require-admitted'],io),1)
 assert.equal(await runCoachModuleReadiness(['--coach=legacy','--verify-media'],io),0)
 assert.equal(await runCoachModuleReadiness(['--verify-media','--verify-media'],io),2)
 assert.equal(errors.length,1)
})
