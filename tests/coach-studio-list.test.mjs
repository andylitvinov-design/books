import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachStudioListRows,coachStudioListState} from '../lib/coaching/coach-studio-list.mjs'
const rows=[
 {id:'draft',revision:2,reviewed_revision:1,active_version:null},
 {id:'reviewed',revision:2,reviewed_revision:2,active_version:null},
 {id:'published',revision:2,reviewed_revision:2,active_version:2},
 {id:'pending',revision:3,reviewed_revision:2,active_version:2},
 {id:'reviewed-pending',revision:3,reviewed_revision:3,active_version:2}
]
test('filter counts reflect saved publication and review, not live eligibility',()=>{
 const {counts,visible}=coachStudioListRows(rows)
 assert.deepEqual(counts,{all:5,draft:1,reviewed:1,published:3})
 assert.equal(visible.length,5)
 for(const [filter,ids] of [['draft',['draft']],['reviewed',['reviewed']],['published',['published','pending','reviewed-pending']]])
  assert.deepEqual(coachStudioListRows(rows,filter).visible.map(x=>x.row.id),ids)
 assert.equal(coachStudioListState(rows[2]).pending,false)
 assert.equal(coachStudioListState(rows[3]).pending,true)
 assert.equal(coachStudioListState(rows[4]).reviewed,true)
 assert.equal(coachStudioListState({revision:null,reviewed_revision:null}).status,'draft')
 assert.equal(coachStudioListState({revision:2,active_version:'2'}).status,'draft')
 assert.equal(coachStudioListRows(rows,'unknown').visible.length,5)
})
test('admin list filters existing lightweight rows while access stays on server',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const page=read('app/admin/my-coach/coaches/page.jsx'),list=read('app/admin/my-coach/coaches/studio-list.jsx')
 assert.match(page,/result.status === 'forbidden'\) redirect\('\/admin\/login'\)/)
 assert.match(page,/<CoachStudioList drafts=\{result.drafts\}/)
 assert.match(list,/aria-pressed=\{filter===key\}/)
 assert.match(list,/onClick=\{\(\)=>setFilter\(key\)\}/)
 assert.match(list,/допуск к живому голосу проверяются отдельно/)
 assert.match(list,/state.pending/)
})
