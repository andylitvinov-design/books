import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as camera from '../lib/coaching/coach-reaction-camera.mjs'
import * as director from '../lib/coaching/coach-reaction-director.mjs'
import {REACTION_V4_RELEASED} from '../lib/coaching/coach-reaction-v4-release.mjs'

test('public motion keeps dialogue logic and the session player off its eager path',()=>{
  const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
  assert.match(source,/from ['"]@\/lib\/coaching\/coach-reaction-camera\.mjs['"]/)
  assert.doesNotMatch(source,/from ['"][^'"]*(coach-reaction-director|carmen-session-presence)/)
  assert.match(source,/import\(['"].\/carmen-session-presence['"]\)/)
  const selector=readFileSync(new URL('../lib/coaching/coach-reaction-camera.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(selector,/empathy-mind|coach-conversation-needs|coach-reaction-director/)
})

test('session and public components use the same camera rules and exclusions',()=>{
  for(const key of Object.keys(camera)) assert.equal(camera[key],director[key])
  assert.equal(camera.ownerSessionCameraPreference('primary',1),'alternate')
  for(const entry of REACTION_V4_RELEASED){
    const [group,id]=entry.split(':')
    assert.equal(camera.selectCoachReactionCameraGroup(id,REACTION_V4_RELEASED,group,['primary','alternate']),null)
    assert.notEqual(camera.selectCoachReactionCameraGroup(id,REACTION_V4_RELEASED,group,[group]),group)
  }
})
