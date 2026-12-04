import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clarityJournalIdentity,assertClarityJournalIdentityUnchanged,assertClarityJournalBinding} from '../lib/coaching/clarity-journal-scope.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const note=(...tags)=>({kind:'note',goalId:null,tags})
const scoped=(n,...tags)=>note('cr:'+id(n),...tags)
const game='clarity-game-v1-1-1',reflection='clarity-v2-day-1'
test('scoped games and reflections have one valid run, day and identity',()=>{
 assert.deepEqual(clarityJournalIdentity(scoped(1,game)),{courseRunId:id(1),reportId:null,kind:'game',day:1,key:game})
 assert.equal(clarityJournalIdentity(scoped(2,reflection)).day,1)
 for(const invalid of [scoped(1),scoped(1,game,reflection),scoped(1,'clarity-game-v1-4-1'),scoped(1,'cr:'+id(2),game),note('cr:bad',game),{...scoped(1,game),goalId:id(9)},{...scoped(1,game),kind:'morning'}])assert.throws(()=>clarityJournalIdentity(invalid),/SCOPE_INVALID/)
 assert.equal(clarityJournalIdentity(note(game)).courseRunId,null)
})
test('client may edit note text but cannot move an entry to another course or session',()=>{
 const prev=scoped(1,game)
 assert.equal(assertClarityJournalIdentityUnchanged(prev,{...prev,text:'updated'}).courseRunId,id(1))
 for(const changed of [scoped(2,game),note(game),scoped(1,'clarity-game-v1-2-1'),scoped(1,reflection)])assert.throws(()=>assertClarityJournalIdentityUnchanged(prev,changed),/SCOPE_INVALID/)
 assert.throws(()=>assertClarityJournalIdentityUnchanged(note(game),prev),/SCOPE_INVALID/)
 assert.equal(assertClarityJournalIdentityUnchanged(note('old'),note('edited')).courseRunId,null)
})
test('homework is bound to the exact owned report and course, including legacy bypass',()=>{
 const hw='hw:'+id(20),field='hw-field:outer_health'
 const identity=clarityJournalIdentity(scoped(1,hw,field))
 assert.equal(identity.reportId,id(20))
 assert.equal(assertClarityJournalBinding(identity,{courseRunId:id(1),day:2}),identity)
 assert.throws(()=>assertClarityJournalBinding(identity,null),/SCOPE_INVALID/)
 assert.throws(()=>assertClarityJournalBinding(identity,{courseRunId:id(2),day:2}),/SCOPE_INVALID/)
 assert.throws(()=>assertClarityJournalBinding(clarityJournalIdentity(note(hw,field)),{courseRunId:id(1),day:2}),/SCOPE_INVALID/)
 assert.equal(assertClarityJournalBinding(clarityJournalIdentity(note(hw,field)),null).courseRunId,null)
 assert.throws(()=>assertClarityJournalIdentityUnchanged(scoped(1,hw,field),scoped(1,hw,'hw-field:outer_work')),/SCOPE_INVALID/)
 assert.throws(()=>clarityJournalIdentity(scoped(1,hw)),/SCOPE_INVALID/)
})
test('server binds ownership and installed schema before content writes independently of transport availability',()=>{
 const s=readFileSync(new URL('../lib/app/daybook-journal.js',import.meta.url),'utf8')
 assert.match(s,/where account_id=\$1 and id=\$2/)
 assert.match(s,/where account_id=\$1 and protocol_id=\$2/)
 assert.match(s,/if\(!await clarityRunTablesPresent\(db\)\)/)
 assert.doesNotMatch(s,/clarityRunStorageEnabled/)
 assert.ok(s.indexOf('await active(db,actor,true)')<s.indexOf('await verifyCourseScope(db,actor,config,input)'))
 assert.ok(s.indexOf('await verifyCourseScope(db,actor,config,input)')<s.indexOf('const ciphertext=seal(payload'))
})


test('native journal attempts cannot be reassigned to another coach, course or language',async()=>{
 const {assertNativeJournalScopeUnchanged}=await import('../lib/coaching/native-journal-scope.mjs')
 const previous={kind:'note',locale:'ru',goalId:null,timezone:'UTC',localDay:'2026-12-04',tags:['native-practice','relax-preferences','anti_stress_mini','express-relax','express_relax_mira','relax-cursor-start_permission']}
 const next={...previous,tags:[...previous.tags.slice(0,-1),'relax-cursor-support_focus','native-elapsed-v1-105']}
 assert.equal(assertNativeJournalScopeUnchanged(previous,next),next)
 for(const changed of [{...next,locale:'en'},{...next,kind:'morning'},{...next,localDay:'2026-12-05'},{...next,tags:next.tags.map(t=>t==='express_relax_mira'?'express_relax_harry':t)},{...next,tags:next.tags.filter(t=>t!=='native-practice')},{...next,tags:next.tags.map(t=>t==='anti_stress_mini'?'anti_stress_calm':t)}])assert.throws(()=>assertNativeJournalScopeUnchanged(previous,changed),/NATIVE_JOURNAL_SCOPE_INVALID/)
 assert.throws(()=>assertNativeJournalScopeUnchanged({...previous,tags:[]},next),/NATIVE_JOURNAL_SCOPE_INVALID/)
 const generic={...previous,tags:['native-practice','fictional','clarity_day_1','native-coach-mira','native-cursor-f1']}
 assert.doesNotThrow(()=>assertNativeJournalScopeUnchanged(generic,{...generic,tags:[...generic.tags.slice(0,-1),'native-cursor-f2','native-elapsed-v1-45']}))
 assert.throws(()=>assertNativeJournalScopeUnchanged(generic,{...generic,tags:generic.tags.map(t=>t==='native-coach-mira'?'native-coach-harry':t)}),/NATIVE_JOURNAL_SCOPE_INVALID/)
 assert.doesNotThrow(()=>assertNativeJournalScopeUnchanged({tags:[]},{tags:['ordinary']}))
})
