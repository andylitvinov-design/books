import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {COACH_MODULE_LOCALES} from '../lib/coaching/coach-modules/passport-contract.mjs'

const src=readFileSync(new URL('../app/admin/my-coach/coaches/[id]/release-panel.jsx',import.meta.url),'utf8')
test('release panel indexes saved lowercase locale keys and uppercases labels only',()=>{
  assert.deepEqual(COACH_MODULE_LOCALES,['ru','en','es'])
  assert.match(src,/COACH_MODULE_LOCALES\.map\(locale => <li key=\{locale\}>\{locale\.toUpperCase\(\)\}/)
  assert.match(src,/draft\.content\?\.voiceCandidates\?\.\[locale\]/)
  assert.match(src,/draft\.content\.voiceCandidates\[locale\] \+ ' · Публичный голос не допущен' : 'Голос не выбран'/)
  assert.doesNotMatch(src,/\['RU', 'EN', 'ES'\]\.map/)
})
