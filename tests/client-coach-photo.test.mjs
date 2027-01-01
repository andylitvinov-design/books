import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {cleanClientCoachPhoto} from '../lib/app/client-coach-photo.js'
import {validClientCoachPhoto,clientCoachPreviewCandidate,normalizeClientCoachDraft,clientCoachVoiceOptions} from '../lib/coaching/client-coach-draft.mjs'
const id='12f2c794-98b4-4577-bc65-b4228ad21570'
test('local JPEG portrait is bounded, decoded, metadata stripped, only private draft; no photo in preview',async()=>{
 const source=await sharp({create:{width:640,height:480,channels:3,background:'#adcabb'}}).jpeg().withMetadata({orientation:6}).toBuffer()
 const base64=source.toString('base64');assert.equal(validClientCoachPhoto(base64),true)
 const result=await cleanClientCoachPhoto(base64)
 const metadata=await sharp(Buffer.from(result,'base64')).metadata()
 assert.equal(metadata.width,256);assert.equal(metadata.height,256)
 assert.equal(metadata.exif,undefined);assert.equal(metadata.icc,undefined)
 const draft=normalizeClientCoachDraft({id,revision:1,name:'Fixture',description:'Synthetic',voices:{en:clientCoachVoiceOptions('en')[0].name},tone:'warm',pace:'balanced',methods:['GROW'],skillScores:{},photoJpeg:result})
 assert.equal(draft.photoJpeg,result)
 const preview=clientCoachPreviewCandidate({id,revision:1,ownerId:'a',content:draft},{owner:'a',revision:1,locale:'en'})
 assert.equal(preview.admitted,false);assert.equal(Object.hasOwn(preview,'photoJpeg'),false)
 assert.equal(validClientCoachPhoto(null),true)
 for(const value of ['https://example.invalid/x.jpg','data:image/svg+xml;base64,AAAA','/9j/'+ 'A'.repeat(100),'/9j/'+ 'A'.repeat(30000),'/9j/../../foo']){
  await assert.rejects(cleanClientCoachPhoto(value))
 }
})
