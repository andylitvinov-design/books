import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {projectCoachStudioCard} from '../lib/coaching/coach-studio-public-card.mjs'
const src=readFileSync(new URL('../lib/app/my-coach-studio-public.js',import.meta.url),'utf8')
const body=src.slice(src.indexOf('export async function readCoachStudioPublicCard'),src.indexOf('export async function readCoachStudioCardPhoto'))
const valid=/^[a-z][a-z0-9-]{1,63}$/
const slug='sample-new-coach'
const snapshot=Object.fromEntries(['name','role','description','approach','suitable','opening','quote','alt'].map(key=>[key,{ru:'Тест '+key,en:'Test '+key,es:'Prueba '+key}]))
Object.assign(snapshot,{slug,media_version:'synthetic-version',privatePrompt:'must not appear',unpublishedVoice:'not a public field'})
function get({enabled=true,owned=false,rows=[snapshot]}={}){
 const requests=[]
 const f=runInNewContext(body.replace(/^export /,'')+'\nreadCoachStudioPublicCard',{
  coachStudioCardsApproved:()=>enabled, sourceOwnsCoach:()=>owned, COACH_STUDIO_SLUG:valid,
  COACH_MODULE_LOCALES:['ru','en','es'],getAppConfig:()=>({}),projectCoachStudioCard,
  transaction:async (_config,actor,cb,options)=>{
   assert.equal(actor,null);assert.equal(options.server,true)
   return cb({query:async (sql,args)=>{requests.push([sql,args[0]]);return {rows}}})
  },
 })
 return {f,requests}
}
test('Only an active Studio snapshot can produce the shareable card',async()=>{
 const {f,requests}=get()
 for(const locale of ['ru','en','es']){
  const r=await f(slug,locale)
  assert.equal(r.name,snapshot.name[locale])
  assert.equal(r.portrait,'/api/public/my-coach/studio/'+slug+'/synthetic-version/portrait')
  assert.equal(r.privatePrompt,undefined)
  assert.equal(r.unpublishedVoice,undefined)
 }
 assert.equal(requests.length,3)
 for(const [sql,args] of requests){assert.match(sql,/from app_private\.my_coach_studio_public_cards where slug=\$1/);assert.equal(args,slug)}
})
test('Off, conflicting, unknown, invalid and unpublished cards never fall back to draft content',async()=>{
 for(const option of [{enabled:false},{owned:true}]){const {f,requests}=get(option);assert.equal(await f(slug,'ru'),null);assert.equal(requests.length,0)}
 const n=get();assert.equal(await n.f(slug,'zh'),null);assert.equal(await n.f('../draft','en'),null);assert.equal(n.requests.length,0)
 for(const rows of [[],[snapshot,snapshot]])assert.equal(await get({rows}).f(slug,'en'),null)
})
