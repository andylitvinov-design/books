import test from 'node:test'
import assert from 'node:assert/strict'
import {acceptStagedAuditionToken} from '../lib/coaching/staged-audition-response.mjs'
const now=1_800_000_000_000
for(const locale of ['ru','en'])for(const studio of [true,false])test('voice grant binds selected revision, voice, language and deadlines: '+locale+' '+studio,()=>{
 const choice={personaId:'synthetic',voiceName:'Zephyr',revision:7,photoVersion:'p2',presentationVersion:'v4'}
 const token={schema:'HH_OWNER_NATIVE_DIRECT_V1',model:'mock-live',token:'fixture',voiceName:'Zephyr',sessionSeconds:180,
   audition:{...choice,locale},connectUntilMs:now+30000,expiresAtMs:now+180000}
 const check=x=>acceptStagedAuditionToken(x,choice,{locale,studio,now})
 assert.equal(check(token),true)
 for(const changes of [{schema:'legacy'},{token:''},{token:' '},{model:undefined},{expiresAtMs:now+30000},{expiresAtMs:now},{connectUntilMs:now},{connectUntilMs:NaN},{connectUntilMs:String(now+30000)},{sessionSeconds:181},{voiceName:'Other'},{audition:{...token.audition,locale:'es'}},{audition:{...token.audition,[studio?'revision':'presentationVersion']:99}},{audition:{...token.audition,photoVersion:studio?'p1':'p2',personaId:studio?'synthetic':'foreign'}}])assert.equal(check({...token,...changes}),false,JSON.stringify(changes))
 assert.equal(check(null),false)
})
