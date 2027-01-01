import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {smartStartScopedProgramTree} from '../lib/coaching/scenario-modules/smart-start-program-tree.mjs'
const relax={id:'relax',href:'/relax'},suggestion={id:'relax-favorite',href:'/favorite'},interview={id:'interview',href:'/interview'},held={id:'held',href:null}
const sections=[{id:'curriculum',lessons:[]}]
const tree=[{id:'mixed',programs:[{id:'mixed-program',options:[relax,suggestion,interview,held],sections},{id:'interview-only',options:[interview],sections:[]}]}]
test('direction-scoped manual catalogue cannot show unrelated options or duplicate recommendation',()=>{
 const got=smartStartScopedProgramTree(tree,[relax,suggestion,held],'relax',suggestion)
 assert.equal(got.length,1);assert.equal(got[0].programs.length,1)
 assert.deepEqual(got[0].programs[0].options,[relax,held])
 assert.equal(got[0].programs[0].sections,sections,'curriculum remains informational')
 assert.deepEqual(tree[0].programs[0].options,[relax,suggestion,interview,held],'do not mutate canonical tree')
})
test('all mode preserves full catalogue, unknown direction and unavailable-only groups cannot suggest a start',()=>{
 assert.equal(smartStartScopedProgramTree(tree,[],'all'),tree)
 assert.deepEqual(smartStartScopedProgramTree(tree,[held],'relax'),[])
 assert.deepEqual(smartStartScopedProgramTree(tree,[suggestion],'relax',suggestion),[])
 assert.deepEqual(smartStartScopedProgramTree(tree,[{...relax}],'relax'),[],'stale equal-looking row cannot be selected')
 assert.deepEqual(smartStartScopedProgramTree(tree,[relax],null),[])
})
test('manual Smart Start renders filtered program entries and only the relevant direct voice consent',()=>{
 const s=readFileSync(new URL('../components/my-coach-smart-start.jsx',import.meta.url),'utf8')
 assert.match(s,/const visibleGroups=smartStartScopedProgramTree\(programTree,rows,direction,suggestion\)/)
 assert.match(s,/\{rows.some\(directVoice\)&&<p id=\{directNotice\}/)
 assert.doesNotMatch(s,/\{options.some\(directVoice\)&&<p id=\{directNotice\}/)
 assert.match(s,/data-smart-start-voice-confirm/)
})
