import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('server entry uses account-bound verified history and does not mutate billing',()=>{
 const route=read('app/api/app/my-coach/paid-course-entry/route.js'),server=read('lib/app/paid-coach-course-entry.js')
 assert.match(route,/requireSameOrigin\(request,config\)/)
 assert.match(route,/auth.verified\(\)/)
 assert.match(route,/x-hh-account-id'\)!==actor.id/)
 assert.match(route,/PRIVATE_HEADERS/)
 assert.match(server,/b.account_id=\$1/)
 assert.match(server,/readCourseMemorySource/)
 assert.match(server,/courseMemoryCorrectionId/)
 assert.match(server,/openSealed\(input.proof,context\(actor,id\),config\)/)
 assert.match(server,/v\?\.session!==session\(actor\)/)
 assert.match(server,/if\(!same\(history,prior.history\)\)/)
 assert.match(server,/if\(next.stage!=='access'\)return issue/)
 assert.match(server,/await readAccess\(config,actor,next\)/)
 assert.match(server,/RUNTIME_NOT_PUBLISHED/)
 assert.doesNotMatch(server,/insert into|delete from|update app_private|prepareCourseOrder\(/i)
})
