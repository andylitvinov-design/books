import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gameNotes,gameProgress,gameTag} from '../lib/app/daybook-games.mjs'
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222'
const note=(id,day,game,run=a)=>({id:'synthetic-'+id,kind:'note',goalId:null,revision:1,tags:[gameTag(day,game),...(run?['cr:'+run]:[])],text:'Synthetic'})
test('progress preserves exact old per-game count on mixed scopes, duplicates and malformed notes',()=>{
 const entries=[note(1,1,1),note(2,1,2),note(3,1,2),note(4,1,3,b),note(5,2,1),note(6,1,1,null),
 {...note(7,1,3),revision:0},{...note(8,1,3),text:' '},{...note(9,1,3),tags:[gameTag(1,3),gameTag(1,2),'cr:'+a]},{...note(10,1,3),tags:[gameTag(1,3),'cr:'+a,'cr:'+b]}]
 for(const run of [a,b,null])for(const day of [1,2,3]){
  const done=[1,2,3].filter(id=>gameNotes(entries,day,id,run).length===1).length
  assert.deepEqual(gameProgress(entries,day,run),{done,total:3,complete:done===3})
 }
 assert.throws(()=>gameProgress([],4,a),/INVALID_GAME/)
})
test('progress makes only one scope pass over the owner journal',()=>{
 let passes=0
 const entries=Array.from({length:1000},(_,i)=>note(i,1,i%3+1,i%2?a:b))
 const tracker=new Proxy(entries,{get(target,key,receiver){if(key==='filter')return (...args)=>{passes++;return Array.prototype.filter.apply(target,args)};return Reflect.get(target,key,receiver)}})
 gameProgress(tracker,1,a)
 assert.equal(passes,1)
})
test('closed session panels do not scan journal for notes, and open day uses the scoped memo',()=>{
 const ui=readFileSync(new URL('../components/app/clarity-run-catalog.jsx',import.meta.url),'utf8')
 assert.match(ui,/useMemo\(\(\)=>clarityRunNotes\(entries,run.id\),\[entries,run.id\]\)/)
 assert.match(ui,/openDayData=useMemo\(\(\)=>/)
 assert.match(ui,/if\(![\w.]+\.some\(day=>day.day===open\)\)return null/)
 assert.match(ui,/gameProgress\(scoped,open,run.id\)/)
 assert.doesNotMatch(ui,/gameProgress\(entries,day.day,run.id\)/)
})
