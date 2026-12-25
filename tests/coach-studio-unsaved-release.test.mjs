import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createStudioDraftEdits,studioReleaseIntentAllowed} from '../lib/coaching/studio-submit-lock.mjs'
test('only exactly confirmed save clears matching pending edits',()=>{
 const state=createStudioDraftEdits()
 assert.equal(state.dirty(),false)
 state.changed()
 const submitted=state.snapshot()
 state.changed()
 assert.equal(state.confirm(submitted),true)
 assert.equal(state.dirty(),true)
 assert.equal(state.confirm(null),true)
 assert.equal(state.confirm(99),true)
 assert.equal(state.confirm(state.snapshot()),false)
 assert.equal(state.confirm(submitted),false)
 state.changed()
 assert.equal(state.dirty(),true)
})
test('unsaved draft blocks review and publish but never emergency withdrawal or explicit rollback',()=>{
 for(const action of ['review','publish',undefined,'unknown'])assert.equal(studioReleaseIntentAllowed(true,action),false)
 for(const action of ['rollback','unpublish'])assert.equal(studioReleaseIntentAllowed(true,action),true)
 for(const action of ['review','publish','rollback','unpublish'])assert.equal(studioReleaseIntentAllowed(false,action),true)
})
test('editor marks content changes; only confirmed save clears snapshot; panel protects implicit submission too',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const editor=read('app/admin/my-coach/coaches/[id]/editor.jsx'),panel=read('app/admin/my-coach/coaches/[id]/release-panel.jsx')
 assert.match(editor,/event\.target\.name && event\.target\.type !== 'hidden'/)
 assert.match(editor,/if \(!busy && !mutation\.current\) submittedEdits\.current = edits\.current\.snapshot\(\)/)
 assert.match(editor,/if \(result\.status === 'saved'\) \{\s*setLastSaved\(result\.draft\)\s*setDirty\(edits\.current\.confirm\(submittedEdits\.current\)\)/)
 assert.match(panel,/studioReleaseIntentAllowed\(edits\?\.current\?\.dirty\(\) \?\? dirty, event\.nativeEvent\?\.submitter\?\.value\)/)
 assert.match(panel,/value="review" disabled=\{busy \|\| pending \|\| dirty\}/)
 assert.match(panel,/disabled=\{busy \|\| pending \|\| dirty \|\| !enabled \|\| !reviewed/)
 assert.match(panel,/value="unpublish" disabled=\{busy \|\| pending\}/)
})

test('live audition cannot silently test an older saved voice/style while edited or saving',()=>{
 const editor=readFileSync(new URL('../app/admin/my-coach/coaches/[id]/editor.jsx',import.meta.url),'utf8')
 assert.match(editor,/const auditionLocked = dirty \|\| busy/)
 assert.match(editor,/choice && !auditionLocked \? <a href=/)
 assert.match(editor,/if \(mutation\.current \|\| edits\.current\.dirty\(\) \|\| busy\) event\.preventDefault\(\)/)
 assert.match(editor,/Сохраните изменения, чтобы проба использовала новый голос и стиль/)
 assert.match(editor,/new URLSearchParams\(\{draft: lastSaved\.id, revision: String\(lastSaved\.revision\), lang\}\)/)
})
