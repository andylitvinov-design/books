import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {V16_CATALOG} from '../lib/app/personality-v16-modular.mjs'
import {V16_RU_EDITION_RELEASE,compileV16RussianCourse} from '../lib/app/personality-v16-russian-release.mjs'
import {prepareV16PublishedRevision} from '../lib/app/personality-v16-revision-editor.mjs'
const current=V16_CATALOG.defaultRevision
const compile=revision=>compileV16RussianCourse({locale:'ru',catalogRelease:V16_RU_EDITION_RELEASE,revision})
test('owner revision CAS preserves old snapshots and changes only future curriculum',()=>{
 const p=current.placements.find(p=>p.enabled),next=prepareV16PublishedRevision(current,1,[{id:p.id,enabled:false}])
 assert.equal(next.number,2);assert.equal(compile(current).active.length,48);assert.equal(compile(next).active.length,47)
 assert.throws(()=>prepareV16PublishedRevision(next,1,[{id:p.id,enabled:true}]),/STALE_REVISION/)
 assert.throws(()=>prepareV16PublishedRevision(current,1,[{id:current.placements.find(p=>!p.enabled).id,enabled:true}]),/EDITION_NOT_READY/)
})
test('held methods can be removed in future revision but cannot be re-enabled before clearance',()=>{
 const p=current.placements.find(p=>p.key==='mhc-sf')
 const next=prepareV16PublishedRevision(current,1,[{id:p.id,enabled:false}])
 assert.throws(()=>prepareV16PublishedRevision(next,2,[{id:p.id,enabled:true}]),/EDITION_NOT_READY/)
 assert.ok(compile(current).active.some(p=>p.key==='mhc-sf'))
})
test('owner publication schema is append-only, RLS-protected and denied to public roles',()=>{
 const sql=readFileSync(new URL('../docs/assessments/v16-course-revision-schema-candidate.sql',import.meta.url),'utf8')
 assert.match(sql,/enable row level security/)
 assert.match(sql,/force row level security/)
 assert.match(sql,/revoke all .* from public, anon, authenticated, hh_app_backend/)
 assert.match(sql,/grant select, insert .* to hh_app_backend/)
 assert.match(sql,/published_by = \(select auth.uid\(\)\)/)
 assert.match(sql,/hh.sd_v16_owner_publish/)
 assert.doesNotMatch(sql,/grant[^;]*\b(update|delete)\b/i)
})
