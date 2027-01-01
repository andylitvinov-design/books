import test from 'node:test'
import assert from 'node:assert/strict'
import {exactStudioVersion,studioReleaseReplayStatus,studioProjectionMatches} from '../lib/app/my-coach-studio-release-proof.mjs'
import {readFileSync} from 'node:fs'
const localized=value=>({en:value,ru:value,es:value})
const persona=Object.fromEntries(['name','role','description','approach','suitable','opening'].map(k=>[k,localized(k)]))
const media={version:'fixture',alt:localized('portrait'),variants:{card:{objectKey:'card',bytes:10}}}
const snapshot={revision:4,content:{publicContent:{persona,compact:{quote:localized('quote')}}},media}
const projected={slug:'fixture',revision:4,...persona,quote:localized('quote'),alt:media.alt,media_version:media.version,variants:media.variants}
test('old publish replay never claims a later version is the requested active release',()=>{
 const replay={action:'publish',old_version:3,new_version:4}
 assert.equal(studioReleaseReplayStatus(replay,'publish',3,4,4),'released')
 assert.equal(studioReleaseReplayStatus(replay,'publish',3,4,5),'conflict')
 assert.equal(studioReleaseReplayStatus(replay,'publish',3,4,null),'conflict')
 assert.equal(studioReleaseReplayStatus(replay,'rollback',3,4,4),'invalid_release')
})
test('conflicting immutable snapshot with same revision and incomplete public projection fail closed',()=>{
 assert.equal(exactStudioVersion(snapshot,4,snapshot),true)
 assert.equal(exactStudioVersion({...snapshot,content:{...snapshot.content,unexpected:'x'}},4,snapshot),false)
 assert.equal(studioProjectionMatches('fixture',4,snapshot,projected),true)
 assert.equal(studioProjectionMatches('fixture',4,snapshot,{...projected,description:localized('changed')}),false)
 assert.equal(studioProjectionMatches('fixture',4,snapshot,{...projected,media_version:'other'}),false)
 assert.equal(studioProjectionMatches('fixture',null,null,projected),false)
 assert.equal(studioProjectionMatches('fixture',null,null,undefined),true)
})
test('actual release path verifies immutable source before changing pointer and exact projection before acknowledgement',()=>{
 const source=readFileSync(new URL('../lib/app/my-coach-studio-drafts.js',import.meta.url),'utf8')
 const release=source.slice(source.indexOf('export async function releaseCoachStudioCard'))
 assert.match(release,/studioReleaseReplayStatus\(replay, action, expected, version, row.active_version\)/)
 assert.ok(release.indexOf('exactStudioVersion(snapshot, version, row)')<release.indexOf('set active_version=$2'))
 assert.match(release,/await verifyProjection\(snapshot\)\s+return \{status: 'released'/)
 assert.match(release,/await verifyProjection\(await readVersion\(\)\)/)
})
test('release handler rejects stale replay and corrupt projection instead of reporting released',async()=>{
 const source=readFileSync(new URL('../lib/app/my-coach-studio-drafts.js',import.meta.url),'utf8')
 const handler=source.slice(source.indexOf('export async function releaseCoachStudioCard')).replace('export async function','async function')
 const id='fixture',form={get:k=>({id,operationId:'op',intent:'publish',revision:'4',activeVersion:'3',cardOnly:'on'})[k]}
 async function drive(active,projection,receipt){
  const row={id,slug:'fixture',revision:4,active_version:active,content:snapshot.content,media:snapshot.media}
  const db={query:async sql=>{
   if(sql.includes('my_coach_studio_releases'))return {rows:receipt?[receipt]:[]}
   if(sql.includes('my_coach_studio_versions'))return {rows:[snapshot]}
   if(sql.includes('my_coach_studio_public_cards'))return {rows:projection?[projection]:[]}
   throw Error('unexpected mutation')
  }}
  const keys=['requireAdminActor','formRevision','COACH_STUDIO_ID','coachStudioCardsApproved','studioTransaction','rowForRelease','studioEditorView','getCoachPersona','COACH_MODULE_CONTENT_REGISTRY','studioReleaseReplayStatus','studioProjectionMatches','exactStudioVersion']
  const vals=[async()=>({id:'owner'}),(f,k)=>Number(f.get(k)),{test:()=>true},()=>true,async(a,fn)=>fn(db),async()=>row,x=>x,()=>null,{ids:[]},studioReleaseReplayStatus,studioProjectionMatches,exactStudioVersion]
  return new Function(...keys,handler+'\nreturn releaseCoachStudioCard')(...vals)(form)
 }
 const receipt={action:'publish',old_version:3,new_version:4}
 assert.equal((await drive(5,projected,receipt)).status,'conflict')
 assert.equal((await drive(4,{...projected,quote:localized('wrong')},receipt)).status,'unavailable')
 assert.equal((await drive(4,projected,receipt)).status,'released')
})
