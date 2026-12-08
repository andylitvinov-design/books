import test from 'node:test'
import assert from 'node:assert/strict'
import {coachFormatSourceInventory,stageCoachFormatSources} from '../lib/coaching/coach-format-source-stage.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
const key=args=>JSON.stringify(args.slice(0,3))
const inventory=coachFormatSourceInventory()
function fixture(){
 const versions=new Map(),heads=[{session_id:'existing',release_id:'',version:'v1'}],calls=[]
 const db={async query(sql,args=[]){
  calls.push({sql,args})
  if(sql.startsWith('lock table'))return {rows:[]}
  if(sql.startsWith('select session_id,release_id,version from app_private.protocol_template_heads'))return {rows:heads.slice()}
  if(sql.startsWith('insert into app_private.protocol_templates')){
   const k=key(args),exists=versions.has(k)
   if(!exists)versions.set(k,structuredClone(args[3]))
   return {rowCount:exists?0:1}
  }
  if(sql.startsWith('select payload from app_private.protocol_templates'))return {rows:versions.has(key(args))?[{payload:versions.get(key(args))}]:[]}
  throw Error('UNEXPECTED_SQL '+sql)
 }}
 return {db,versions,heads,calls}
}
test('all 35 exact authorial sources stage without a single head write or alteration',async()=>{
 const f=fixture()
 assert.equal(inventory.length,35)
 assert.deepEqual(await stageCoachFormatSources(f.db),{mode:'stage',sources:35,inserted:35,admitted:0,headsChanged:0})
 assert.equal(f.versions.size,35)
 for(const t of inventory){assert.equal(canonicalJSON(f.versions.get(key([t.sessionId,t.releaseId,t.templateVersion]))),canonicalJSON(t))
  assert.ok(t.fields.every(field=>['ru','en','es'].every(locale=>field.question[locale]?.length>0)))}
 assert.ok(!f.calls.some(c=>/^(insert into|update|delete from) app_private.protocol_template_heads/.test(c.sql)))
 assert.deepEqual(f.heads,[{session_id:'existing',release_id:'',version:'v1'}])
 assert.deepEqual(await stageCoachFormatSources(f.db),{mode:'stage',sources:35,inserted:0,admitted:0,headsChanged:0})
 const start=f.calls.length
 assert.deepEqual(await stageCoachFormatSources(f.db,{verifyOnly:true}),{mode:'verify',sources:35,inserted:0,admitted:0,headsChanged:0})
 assert.ok(f.calls.slice(start).every(c=>c.sql.startsWith('select ')))
})
test('missing, changed immutable versions and any already published draft are rejected',async()=>{
 const f=fixture()
 await assert.rejects(stageCoachFormatSources(f.db,{verifyOnly:true}),/CONTENT_MISMATCH/)
 await stageCoachFormatSources(f.db)
 const t=inventory[0],k=key([t.sessionId,t.releaseId,t.templateVersion]),original=f.versions.get(k)
 f.versions.set(k,{...original,durationSeconds:original.durationSeconds+1})
 await assert.rejects(stageCoachFormatSources(f.db),/CONTENT_MISMATCH/)
 assert.notEqual(f.versions.get(k).durationSeconds,original.durationSeconds)
 f.versions.set(k,original)
 f.heads.push({session_id:t.sessionId,release_id:t.releaseId,version:t.templateVersion})
 const start=f.calls.length
 await assert.rejects(stageCoachFormatSources(f.db),/ALREADY_PUBLISHED/)
 assert.ok(!f.calls.slice(start).some(c=>c.sql.startsWith('insert')))
 await assert.rejects(stageCoachFormatSources(f.db,{verifyOnly:'true'}),/MODE_INVALID/)
})
