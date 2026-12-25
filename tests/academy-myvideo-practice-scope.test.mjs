import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs'
import {academyPracticeFeed,matchesAcademyVideoPractice} from '../lib/academy-video-topics.mjs'
import {academyVideoSelection} from '../lib/academy-navigation.mjs'
const item=(id,facets={})=>({kind:'video',youtubeId:id,sourceApproved:true,curation:'verified',durationVerifiedSeconds:120,contentType:'soft_meditation',sourceGroup:'approved-meditations',editorial_status:'approved',embed_status:'confirmed',rights_status:'embed_approved',...facets})
const energy=item('0123456789a',{lifeAreas:['energy_health']}),money=item('0123456789b',{lifeAreas:['business']}),greek=item('0123456789c',{directions:['temple'],traditions:['greek']}),egypt=item('0123456789d',{directions:['temple'],traditions:['egyptian']})
const unapproved=item('0123456789e',{lifeAreas:['business'],rights_status:'pending'}),lesson=item('0123456789f',{sourceGroup:'videos/greek-mysteries-demeter',seriesOrder:1,directions:['temple'],traditions:['greek']})
const items=[energy,money,greek,egypt,unapproved,lesson]
test('topic selection preserves only approved practice facets, not unapproved and numbered lessons',()=>{
 for(const [topic,v] of [['energy',energy],['money',money],['greek',greek],['egypt',egypt]]){
  assert.deepEqual(academyPracticeFeed(items,academyVideoSelection(topic,'practices')).items,[v])
  assert.equal(matchesAcademyVideoPractice(v,topic),true)
 }
 assert.equal(matchesAcademyVideoPractice(unapproved,'money'),false);assert.equal(matchesAcademyVideoPractice(lesson,'greek'),false)
})
test('legacy approved direct selection stays separate, explicit topic never leaks unrelated cards, courses never load practices',()=>{
 assert.equal(academyPracticeFeed(items,academyVideoSelection(),greek.youtubeId).selected,greek);assert.equal(academyPracticeFeed(items,academyVideoSelection(),unapproved.youtubeId).selected,undefined)
 assert.deepEqual(academyPracticeFeed(items,academyVideoSelection(),greek.youtubeId).items,[energy])
 assert.equal(academyPracticeFeed(items,academyVideoSelection('energy','practices'),greek.youtubeId).selected,undefined)
 assert.equal(academyPracticeFeed(items,academyVideoSelection('greek','practices'),greek.youtubeId).selected,greek)
 assert.deepEqual(academyPracticeFeed(items,academyVideoSelection('greek','courses'),greek.youtubeId),{items:[],selected:undefined})
})
test('embedded scope hides generic rails and no continuation, standalone remains',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const ui=read('components/video-discovery.tsx'),embed=read('components/academy-mytube-content.tsx')
 assert.match(ui,/const youtubeContinuation=!scopedAcademy&&variant==="mytube"/)
 assert.match(ui,/!scopedAcademy&&\(compactMyVideo/)
 assert.match(ui,/!scopedAcademy&&<div className=\{styles.areaSection\}/)
 assert.match(embed,/feed==="courses"\)return/);assert.ok(embed.indexOf('feed==="courses")return')<embed.indexOf('await Promise.all'))
 assert.match(embed,/variant="mytube" embedded academyPracticeOnly/)
})

test('reviewed link-only legacy selection stays link-only and never becomes an embedded practice',()=>{
 const outbound=item('0123456789h',{lifeAreas:['business'],playbackMode:'youtube_only',source_kind:'external',owner_review_status:'accepted',discovery_status:'link_only',editorial_status:'candidate',embed_status:'unverified',rights_status:'pending_embed_check',content_checked_at:'2026-12-24',metadata_checked_at:'2026-12-24',youtube_oembed_checked_at:'2026-12-24'})
 const rejected={...outbound,youtubeId:'0123456789i',owner_review_status:'pending'}
 const both=[outbound,rejected]
 assert.equal(academyPracticeFeed(both,academyVideoSelection(),outbound.youtubeId).selected,outbound)
 assert.equal(academyPracticeFeed(both,academyVideoSelection(),rejected.youtubeId).selected,undefined)
 assert.deepEqual(academyPracticeFeed(both,academyVideoSelection('money','practices'),outbound.youtubeId),{items:[],selected:undefined})
})
