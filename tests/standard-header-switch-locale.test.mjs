import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
const picker=source.slice(source.indexOf('picker={<NativeSessionTypePicker'),source.indexOf('timer={<time',source.indexOf('picker={<NativeSessionTypePicker')))
const callback=picker.match(/onConfirm=\{(row=>\{[^}]+\})\}/)?.[1]
assert.ok(callback,'actual standard header switch callback')
const entry=(lang,conversationLang,calls)=>Function('lang','conversationLang','leaveCoachSession','return '+callback)(lang,conversationLang,href=>calls.push(href))
test('standard session switches to the selected conversation locale even when site locale differs',()=>{
 for(const [lang,conversationLang] of [['en','ru'],['ru','en'],['en','es'],['ru','ru']]){
  const calls=[],confirm=entry(lang,conversationLang,calls)
  const target='/'+conversationLang+'/coaching/sessions?coach=carmen&goalCourse=module_tarot_session_v1'
  confirm({href:target});assert.deepEqual(calls,[target])
  confirm({href:'/xx/coaching/sessions'});confirm({href:'https://example.com/'});confirm({});assert.deepEqual(calls,[target])
 }
})
test('an open selection is scoped to the exact coach, conversation locale and module',()=>{
 assert.match(picker,/key=\{personaId\+'\|'\+conversationLang\+'\|'\+callModule\.id\}/)
 assert.match(picker,/locale=\{conversationLang\}/)
})
