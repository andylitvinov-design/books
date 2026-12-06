import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validateCatalog,insideScope,gitBlob,canRestore} from '../scripts/coach-scenario-releases.mjs'
const catalog=JSON.parse(readFileSync(new URL('../docs/coaching/scenario-releases.json',import.meta.url),'utf8'))
test('selected Express original and rejected edits have immutable matching archives',()=>{
 const {scopes,releases}=validateCatalog(catalog)
 const selected=releases.get(catalog.selected['express-antistress'])
 assert.equal(selected.commit,'8eaad9bf5f480f1135add849c80e837e71c16ff8')
 assert.equal(selected.files.length,4)
 const express=catalog.releases.filter(r=>r.scope==='express-antistress')
 assert.equal(express.length,4)
 assert.equal(express.filter(r=>r.state==='rejected').length,2)
 for(const r of express)for(const f of r.files)assert.equal(gitBlob(readFileSync(new URL('../'+f.archive,import.meta.url))),f.blob)
 const runtime=releases.get('express-antistress-20261205-runtime-compatible')
 assert.equal(runtime.state,'baseline')
 assert.equal(runtime.commit,'87c67da2a0055801f21813baae277116f9c51140')
 assert.deepEqual(runtime.files.map(f=>f.path),selected.files.map(f=>f.path))
 assert.notEqual(runtime.files.find(f=>f.path.endsWith('relax-chat-preferences.mjs')).blob,selected.files.find(f=>f.path.endsWith('relax-chat-preferences.mjs')).blob)
 for(const f of runtime.files)assert.equal(gitBlob(readFileSync(new URL('../'+f.path,import.meta.url))),f.blob)
 const scope=scopes.get(selected.scope)
 assert.ok(canRestore(scope,selected,'codex/test-restore',false,[scope.paths[0]]))
 assert.ok(!canRestore(scope,selected,'codex/public-book-library',false,[scope.paths[0]]))
 assert.ok(!canRestore(scope,selected,'codex/test-restore',true,[scope.paths[0]]))
 assert.ok(!canRestore(scope,express.find(r=>r.state==='rejected'),'codex/test-restore',false,[scope.paths[0]]))
 assert.ok(!insideScope(scope,'../package.json'))
 assert.ok(!canRestore(scope,selected,'codex/test-restore',false,['package.json']))
})
test('reject duplicate release IDs and cross-scope selections',()=>{
 assert.throws(()=>validateCatalog({...catalog,releases:[...catalog.releases,catalog.releases[0]]}))
 assert.throws(()=>validateCatalog({...catalog,selected:{'goal-coaching':catalog.selected['express-antistress']}}))
})
