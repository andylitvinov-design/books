import test from 'node:test'
import assert from 'node:assert/strict'
import {validateEmotionVideoDocument,normalizeEmotionPlaybackRelease,emotionAnchorRoute,createEmotionPlaybackState} from '../lib/coaching/coach-emotion-video-transitions.mjs'
import {emotionDocument,emotionRelease,emotionMedia,EMOTION_TEST_NOW as now} from './helpers/coach-emotion-fixtures.mjs'

const valid=()=>emotionDocument()
const reject=(mutate)=>{
 const doc=valid();mutate(doc)
 assert.ok(validateEmotionVideoDocument(doc,{published:true}).length)
 const release=emotionRelease(doc)
 const args={personaId:'mira',cameraGroup:'primary',initialFrameHash:doc.anchors[0].frameHash,now}
 assert.equal(normalizeEmotionPlaybackRelease(release,args),null)
 assert.equal(createEmotionPlaybackState({...emotionMedia(),emotionRelease:release},{now:()=>now}),null)
}
test('valid reviewed release still admits and returns to verified neutral',()=>{
 const doc=valid();assert.deepEqual(validateEmotionVideoDocument(doc,{published:true}),[])
 assert.deepEqual(emotionAnchorRoute(doc.assets,doc.anchors[1].id,doc.anchors[0].id).map(a=>a.videoId),['return'])
 assert.ok(createEmotionPlaybackState(emotionMedia(),{now:()=>now}))
})
test('malformed null asset cannot throw during released graph validation',()=>reject(d=>d.assets.push(null)))
test('invalid edge identity alongside valid return cannot throw during sorting',()=>reject(d=>d.assets.push({...d.assets[3],videoId:undefined})))
test('numeric edge identity cannot throw during sorting',()=>reject(d=>d.assets.unshift({...d.assets[3],videoId:42})))
test('other invalid metadata remains rejected',()=>{
 for(const mutate of [d=>d.assets[3].duration=-1,d=>d.assets[3].endAnchorId='foreign',d=>d.assets[3].audioTracks=1,d=>d.assets[3].sha256='bad',d=>d.assets[3].artisticApproved=false])reject(mutate)
})
test('valid but stranded physical anchor still rejected',()=>reject(d=>d.assets=d.assets.filter(a=>a.videoId!=='return')))
test('direct bounded graph rejects null or malformed edge instead of throwing or using it',()=>{
 const d=valid(),from=d.anchors[1].id,to=d.anchors[0].id
 for(const edge of [null,{...d.assets[3],videoId:42},{...d.assets[3],duration:NaN},{...d.assets[3],duration:-1},{...d.assets[3],endAnchorId:null}]){
  assert.equal(emotionAnchorRoute([edge,...d.assets],from,to),null)
 }
})
test('direct graph preserves same-anchor and bounded duration',()=>{
 const d=valid(),a=d.anchors[0].id,b=d.anchors[1].id
 assert.deepEqual(emotionAnchorRoute(d.assets,a,a),[])
 assert.equal(emotionAnchorRoute([{...d.assets[3],duration:25}],b,a),null)
})
