import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs'
import {editGoalMapEntry} from '../lib/app/daybook-goal-map.mjs'
import {goalEditorDraft,createPersonalGoalSaver} from '../lib/app/daybook-goal-client.mjs'
import {createGoalEditorSession} from '../lib/app/daybook-goal-editor-session.mjs'
const owner='550e8400-e29b-41d4-a716-446655440000',id='550e8400-e29b-41d4-a716-446655440001',op='550e8400-e29b-41d4-a716-446655440002',now='2026-12-24T18:00:00Z'
const base={id,revision:0,areaKey:'meaning_purpose',title:'Synthetic',why:'',obstacles:'',desiredOutcome:'',axes:[],status:'active',confirmed:true,targetDate:null,milestones:[],firstStep:'',fallbackStep:''}
const map=editGoalMapEntry(null,'desire',{text:'My goal'},now)
test('new text is hypothesis; explicit confirmation; editing resets confirmation; spaces retained until save',()=>{
 const a=editGoalMapEntry(map,'desire',{kind:'client-confirmed'},now)
 assert.equal(a.entries.desire.kind,'client-confirmed')
 const b=editGoalMapEntry(a,'desire',{text:'My goal changed '},now)
 assert.equal(b.entries.desire.kind,'working-hypothesis');assert.equal(b.entries.desire.text,'My goal changed ')
 const c=editGoalMapEntry(b,'desire',{text:'My goal changed again'},now)
 assert.equal(c.entries.desire.text,'My goal changed again')
 assert.deepEqual(editGoalMapEntry(c,'desire',{text:''},now).entries,{})
})
test('goal editor draft and independent readback preserve map; retry cannot silently lose fields',async()=>{
 assert.deepEqual(goalEditorDraft({...base,goalMap:map}).draft.goalMap,map)
 let attempt=0,body;const bodies=[]
 const saver=createPersonalGoalSaver(async(path,p)=>{if(p){body=p;bodies.push(p);return {saved:true,goal:{...p,revision:1}}}
  attempt++;return {goal:{...body,revision:1,goalMap:attempt===1?{version:1,entries:{}}:body.goalMap}}
 },owner,()=>op)
 await assert.rejects(saver.save({...base,goalMap:map}),{code:'GOAL_READBACK_CONFLICT'})
 const r=await saver.save({...base,goalMap:map});assert.deepEqual(r.goalMap,map);assert.deepEqual(bodies[0],bodies[1])
})
test('real goal editor session preserves map with verified save; actual UI only uses same owner-bound change',async()=>{
 let body;const session=createGoalEditorSession(async(path,p)=>{if(p){body=p;return {saved:true,goal:{...p,revision:1}}}return {goal:{...body,revision:1}}},owner,null,()=>id)
 session.change('title','Synthetic');session.change('goalMap',map);await session.save();assert.equal(session.snapshot().status,'saved');assert.deepEqual(session.snapshot().draft.goalMap,map)
 const ui=fs.readFileSync(new URL('../components/app/daybook-goal-editor.jsx',import.meta.url),'utf8')
 assert.match(ui,/GOAL_MAP_FIELDS.map/);assert.match(ui,/editGoalMapEntry\(draft.goalMap,field/);assert.match(ui,/disabled=\{locked\}/);assert.match(ui,/MAP_COPY\[lang\]/)
})
