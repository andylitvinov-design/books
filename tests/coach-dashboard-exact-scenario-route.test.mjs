import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/app/coaching-course-dashboard.jsx',import.meta.url),'utf8')
const start=source.indexOf('export function dashboardSessionHref(')
const block=source.slice(start,source.indexOf('const courseUnavailable=',start)).replace('export function','function')
const goalIds=['result','motivation','plan','resources','obstacles','possibilities','acceleration','integration'].map(id=>'goal_'+id)
const v2Ids=Array.from({length:8},(_,i)=>'goal_v2_'+(i+1))
const route=runInNewContext(block+'\n dashboardSessionHref',{
 coachSessionHref:(locale,id)=>['en','ru','es'].includes(locale)&&id==='test-coach'?'/'+locale+'/coaching/sessions?coach=test-coach':null,
 COACH_PROGRAM_GROUPS:[{id:'goal',sessions:goalIds.map(id=>({id}))}],
 GOAL_V2_GROUP:{sessions:v2Ids.map(id=>({id}))},
})
for(const locale of ['en','ru','es']){
 test(locale+' preserves every valid authored course route',()=>{
  for(let n=1;n<=3;n++)assert.equal(new URL(route(locale,'clarity',n,'test-coach'),'https://local.invalid').searchParams.get('clarityDay'),String(n))
  for(const [version,ids] of [[1,goalIds],[2,v2Ids]])for(let n=1;n<=8;n++)assert.equal(new URL(route(locale,'goal',n,'test-coach',version),'https://local.invalid').searchParams.get('goalCourse'),ids[n-1])
 })
 test(locale+' never substitutes generic session for stale or unknown course state',()=>{
  for(const [program,n,version] of [['clarity',4,1],['clarity',0,1],['clarity',1.5,1],['goal',9,1],['goal',9,2],['goal',0,1],['goal','1',1],['goal',1,3],['goal',1,'2'],['business',1,1],['unknown',1,1]])assert.equal(route(locale,program,n,'test-coach',version),null,program+':'+n+':'+version)
  assert.equal(route(locale,'goal',1,'unknown',1),null)
 })
}
