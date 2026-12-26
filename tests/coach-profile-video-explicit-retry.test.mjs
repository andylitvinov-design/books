import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const s=readFileSync(new URL('../components/my-coach-social-profile.jsx',import.meta.url),'utf8')
const a=s.indexOf(' function playGalleryVideo'),b=s.indexOf(' function videoGallery',a)
function fixture(){
 let playing='a',failed=[]
 const f=runInNewContext(s.slice(a,b)+'\n;({playGalleryVideo,finishGalleryVideo,failGalleryVideo})',{
  setPlaying:v=>{playing=typeof v==='function'?v(playing):v},
  setFailed:v=>{failed=typeof v==='function'?v(failed):v}
 })
 return {...f,playing:()=>playing,failed:()=>Array.from(failed)}
}
test('failed immutable clip remains retriable by explicit click, duplicate error not accumulated',()=>{
 const f=fixture();f.failGalleryVideo('a');f.failGalleryVideo('a')
 assert.deepEqual(f.failed(),['a']);assert.equal(f.playing(),null)
 f.playGalleryVideo('a');assert.deepEqual(f.failed(),[]);assert.equal(f.playing(),'a')
 assert.match(s,/<video src=\{item.src\}/)
 assert.match(s,/onClick=\{\(\)=>playGalleryVideo\(item.id\)\}/)
 assert.doesNotMatch(s,/!failed.includes\(item.id\)&&<button/)
})
test('late failure or ending of another clip does not close the currently selected video',()=>{
 const f=fixture();f.playGalleryVideo('b');f.failGalleryVideo('a');f.finishGalleryVideo('a')
 assert.equal(f.playing(),'b');assert.deepEqual(f.failed(),['a']);f.finishGalleryVideo('b');assert.equal(f.playing(),null)
})
