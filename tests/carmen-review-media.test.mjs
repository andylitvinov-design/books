import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtemp,rm,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {CARMEN_REVIEW_MEDIA,carmenReviewSource} from '../lib/coaching/carmen-release-evidence.mjs'
import {validCarmenReviewBytes,stageCarmenReviewMedia} from '../scripts/prepare-carmen-review-media.mjs'
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
test('Carmen exact provider anchor uses JPEG MIME and extension despite legacy PNG source URL',()=>{
 const anchor=CARMEN_REVIEW_MEDIA.find(item=>item.id==='anchor')
 assert.equal(anchor.file,'carmen-anchor.jpg')
 assert.equal(anchor.mime,'image/jpeg')
 assert.equal(anchor.size,238227)
 assert.equal(anchor.sha256,'1fb7026047fa640f2a96ccad0810dae547fd00536a17da26e66121401cf783c8')
 assert.ok(carmenReviewSource(anchor).endsWith('/original.png'))
 const jpeg=Buffer.from([255,216,255,224,0,4,0,0,255,217])
 const png=Buffer.from([137,80,78,71,13,10,26,10])
 const fixture=(bytes,mime)=>({kind:'image',mime,size:bytes.length,sha256:hash(bytes)})
 assert.equal(validCarmenReviewBytes(jpeg,fixture(jpeg,'image/jpeg')),true)
 assert.equal(validCarmenReviewBytes(png,fixture(png,'image/jpeg')),false)
 assert.equal(validCarmenReviewBytes(jpeg,fixture(jpeg,'image/png')),false)
 assert.equal(validCarmenReviewBytes(jpeg,{...fixture(jpeg,'image/jpeg'),sha256:'0'.repeat(64)}),false)
 const noEnd=jpeg.subarray(0,-2)
 assert.equal(validCarmenReviewBytes(noEnd,fixture(noEnd,'image/jpeg')),false)
 assert.equal(validCarmenReviewBytes(png,fixture(png,'image/png')),true)
})
test('Carmen mirror asks for JPEG, accepts its real MIME, and still rejects mismatching bytes atomically',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hh-carmen-jpeg-'))
 const directory=join(root,'review'),warnings=[]
 let calls=0
 try{
  const ok=await stageCarmenReviewMedia({directory,production:true,log:{log(){},warn(v){warnings.push(v)}},fetchImpl:async(url,options)=>{
   calls++
   assert.equal(url,carmenReviewSource(CARMEN_REVIEW_MEDIA[0]))
   assert.equal(options.headers.Accept,'image/jpeg')
   return new Response(Buffer.from([255,216,255,224,255,217]),{headers:{'content-type':'image/jpeg'}})
  }})
  assert.equal(ok,false);assert.equal(calls,1)
  assert.match(warnings[0],/digest or format mismatch/)
  assert.deepEqual(await readdir(root),[])
 }finally{await rm(root,{recursive:true,force:true})}
})
