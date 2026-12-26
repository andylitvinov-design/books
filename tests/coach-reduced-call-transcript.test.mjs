import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const native=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const smart=readFileSync(new URL('../components/my-coach-smart-start.jsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
test('reduced native portrait displays the same in-memory finalized turns and labeled partials',()=>{
 const block=native.match(/!expanded&&!chatOpen&&<section[^>]+data-native-inline-current-transcript[\s\S]*?\n  <\/section>/)?.[0]
 assert.ok(block)
 assert.match(block,/turns\.map\(\(turn,i\)/)
 assert.match(block,/\{turn\.text\}/)
 for(const role of ['user','assistant']) assert.match(block,new RegExp('drafts\\.'+role+'&&[\\s\\S]*?data-native-chat-pending="true"[\\s\\S]*?drafts\\.'+role))
 assert.match(block,/onClick=\{openNativeChat\}/)
 assert.match(block,/role="log"/)
 assert.match(block,/styles\.nativeInlineTranscript/);
 assert.match(native,/if\(!expanded&&!chatOpen&&inlineChatFollowsLatest\.current&&inlineChatRef\.current\)/)
 assert.match(native,/<\/CoachCallPortrait>\s*\{!expanded&&!chatOpen/)
 assert.doesNotMatch(block,/MyCoachGeminiLive|fetch\(|localStorage|sessionStorage/)
 assert.match(native,/chatOpen&&createPortal\(<dialog/)
})
test('audio-only Smart Start never invents transcript and keeps existing local choice controls below reduced video',()=>{
 assert.match(smart,/\(expanded\|\|guide!=='voice'\)&&overlay/)
 const block=smart.match(/!expanded&&guide==='voice'&&<section[^>]+data-smart-start-inline-selector[\s\S]*?<\/section>/)?.[0]
 assert.ok(block)
 assert.match(block,/Live voice selection has no transcript/)
 assert.match(block,/onClick=\{onChat\}/)
 assert.match(block,/\{overlay&&<div data-smart-start-inline-controls>\{overlay\}<\/div>\}/)
 assert.doesNotMatch(block,/MyCoachGeminiLive|fetch\(|localStorage|sessionStorage/)
 assert.match(css,/\[data-smart-start-inline-controls\] \.callHints\{\s*position:static/)
 assert.match(css,/\[data-native-inline-current-transcript\] \[data-native-chat-pending=true\]/)
 assert.match(css,/\.smartGuide\[data-smart-start-inline-selector\]/)
 assert.doesNotMatch(css,/^\[data-(?:smart-start-inline-selector|native-inline-current-transcript)\]/m)
})
