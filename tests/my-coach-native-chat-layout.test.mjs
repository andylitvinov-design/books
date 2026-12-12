import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
const parentCss=readFileSync(new URL('../components/my-coach-live-dialogue.module.css',import.meta.url),'utf8')

test('native call retains its portrait/dock before the separate chat screen',()=>{
 const portrait=source.indexOf('className={styles.nativePracticePortrait}')
 const dock=source.indexOf('data-coach-call-dock>',portrait)
 const chat=source.indexOf('data-native-chat-screen',dock)
 assert.ok(portrait>=0&&dock>portrait&&chat>dock)
 for(const marker of ['data-native-hero-back','data-native-hero-expand','data-coach-dock-video','data-coach-microphone-icon','data-coach-dock-speaker','data-coach-native-hangup']){
  const i=source.indexOf(marker,portrait)
  assert.ok(i>portrait&&i<chat,marker)
 }
 assert.match(parentCss,/\[data-native-hero-back\]\) > \[data-coach-open-written-chat\]\{\s*display:none!important;/)
})

test('the live chat presents actual turns and pending captions with a single real protocol disclosure',()=>{
 const chat=source.slice(source.indexOf('data-native-chat-screen'))
 const stage=chat.indexOf('data-native-session-progress')
 const details=chat.indexOf('id="native-live-protocol"',stage)
 const transcript=chat.indexOf('data-coach-live-transcript',details)
 assert.ok(stage>=0&&details>stage&&transcript>details)
 assert.match(chat,/aria-expanded=\{protocolOpen\} aria-controls="native-live-protocol"/)
 assert.match(chat,/id="native-live-protocol"[^>]+hidden=\{!protocolOpen\}/)
 for(const marker of ['data-native-neutral-autosave','data-native-draft-status','data-native-protocol-storage-notice','<NativeRehearsalProtocol','data-express-independent-review']){
  const i=chat.indexOf(marker)
  assert.ok(i>details&&i<transcript,marker)
 }
 assert.match(chat,/turns\.map\(\(turn,i\)=>renderChatTurn\(turn\.role,turn\.text,i\)\)/)
 assert.match(chat,/renderChatTurn\('user',drafts\.user,'draft-user',true\)/)
 assert.match(chat,/renderChatTurn\('assistant',drafts\.assistant,'draft-coach',true\)/)
 assert.match(chat,/role="log" aria-live="polite"/)
 assert.match(chat,/onClick=\{\(\)=>void chooseEndAction\('chat'\)\}/)
 assert.match(source,/scrollIntoView\(\{block:'start'\}\)/)
 assert.match(css,/\.nativeChatScreen[\s\S]*\[data-native-chat-role=user\] \[data-native-chat-bubble\]/)
 assert.match(css,/\.nativeChatScreen[\s\S]*\[data-coach-live-transcript\]/)
})

test('only the call dock announces voice status while the chat retains a readable label',()=>{
 assert.match(source,/<p className=\{styles\.nativeCallStatus\} role="status">/)
 const mirror=source.match(/<span className=\{styles\.nativeChatStatus\}[^>]*>/)?.[0]
 assert.ok(mirror)
 assert.doesNotMatch(mirror,/\b(?:role|aria-live|aria-hidden)=/)
 assert.match(source,/<span className=\{styles\.nativeChatStatus\}[^>]*>\{micMuted\?controls\.muted:listeningLabel\}<\/span>/)
})
