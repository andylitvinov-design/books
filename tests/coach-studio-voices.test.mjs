import test from 'node:test'
import assert from 'node:assert/strict'
import {studioVoices,readStudioVoiceChoices} from '../lib/coaching/coach-studio-voices.mjs'

test('studio samples are versioned archive reads, never a recording request',()=>{
  for (const locale of ['ru','en']) {
    assert.ok(studioVoices[locale].length)
    for(const item of studioVoices[locale]) {
      assert.ok(item.sample.startsWith('/api/coaching/intro/'+locale+'/'))
      assert.match(item.sample,/\?v=\d+&archive=1$/)
    }
  }
})

test('voice selection is locale-bound and cannot grant a release',()=>{
  const form=new FormData()
  form.set('voiceRelease','approved')
  assert.deepEqual(readStudioVoiceChoices(form),{})
  const name=studioVoices.ru[0].name
  form.set('candidate.ru',name)
  assert.deepEqual(readStudioVoiceChoices(form),{ru:name})
  form.append('candidate.ru',name)
  assert.throws(()=>readStudioVoiceChoices(form),/INVALID_VOICE/)
  form.delete('candidate.ru')
  form.set('candidate.es','invented')
  assert.throws(()=>readStudioVoiceChoices(form),/INVALID_VOICE/)
})
