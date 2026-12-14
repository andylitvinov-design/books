import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
const parentCss=readFileSync(new URL('../components/my-coach-live-dialogue.module.css',import.meta.url),'utf8')

test('native call retains its portrait and opens the separate chat from the left control',()=>{
 const frame=readFileSync(new URL('../components/coach-call-portrait.jsx',import.meta.url),'utf8')
 const portrait=frame.indexOf('className={styles.nativePracticePortrait}')
 const dock=frame.indexOf('data-coach-call-dock>',portrait)
 const chat=source.indexOf('data-native-chat-screen')
 assert.ok(portrait>=0&&dock>portrait&&source.indexOf('<CoachCallPortrait')>=0&&chat>source.indexOf('<CoachCallPortrait'))
 assert.match(source,/openNativeChat=\{openNativeChat\}/)
 assert.match(source,/microphone=\{<button [^\n]+data-coach-microphone-icon/)
 assert.match(frame,/data-native-hero-back[\s\S]*data-native-hero-expand/)
 const controls=frame.slice(dock)
 const markers=['data-coach-dock-chat','{microphone}','data-coach-dock-video','data-coach-native-hangup']
 assert.ok(markers.every(marker=>controls.includes(marker)))
 assert.deepEqual(markers.map(marker=>controls.indexOf(marker)).sort((a,b)=>a-b),markers.map(marker=>controls.indexOf(marker)))
 assert.doesNotMatch(controls,/data-coach-dock-speaker|onClick=\{toggleSpeaker\}/)
 assert.match(controls,/onClick=\{openNativeChat\} data-coach-dock-chat><MessageCircle/)
 assert.match(controls,/onClick=\{\(\)=>setPortraitVisible\(v=>!v\)\} data-coach-dock-video>/)
 assert.match(source,/ref=\{chatScreenRef\} tabIndex=\{-1\} className=\{styles.nativeChatScreen\}/)
 assert.match(source.slice(chat),/onClick=\{toggleSpeaker\} data-native-chat-speaker data-coach-dock-speaker/)
 assert.match(css,/nativeCallLabel\[data-coach-dock-label=chat\]\{grid-column:1\}/)
 assert.match(css,/nativeCallLabel\[data-coach-dock-label=video\]\{grid-column:5\}/)
 assert.match(parentCss,/\[data-native-hero-back\]\) > \[data-coach-open-written-chat\]\{\s*display:none!important;/)
})

test('only the call dock announces voice status while the chat retains a readable label',()=>{
 assert.match(source,/<p className=\{styles\.nativeCallStatus\} role="status">/)
 const mirror=source.match(/<span className=\{styles\.nativeChatStatus\}[^>]*>/)?.[0]
 assert.ok(mirror)
 assert.doesNotMatch(mirror,/\b(?:role|aria-live|aria-hidden)=/)
 assert.match(source,/<span className=\{styles\.nativeChatStatus\}[^>]*>\{micMuted\?controls\.muted:listeningLabel\}<\/span>/)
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
 assert.match(chat,/turns\.map\(\(turn,i\)=>renderChatTurn\(turn\.role,turn\.text,i,turn\.pending\)\)/)
 assert.match(chat,/renderChatTurn\('user',drafts\.user,'draft-user',true\)/)
 assert.match(chat,/renderChatTurn\('assistant',drafts\.assistant,'draft-coach',true\)/)
 assert.match(chat,/role="log" aria-live="polite"/)
 assert.match(chat,/onClick=\{\(\)=>void chooseEndAction\('chat'\)\}/)
 assert.match(source,/scrollIntoView\(\{block:'start'\}\)/)
 assert.match(css,/\.nativeChatScreen[\s\S]*\[data-native-chat-role=user\] \[data-native-chat-bubble\]/)
 assert.match(css,/\.nativeChatScreen[\s\S]*\[data-coach-live-transcript\]/)
})

test('opening chat focuses and scrolls to the current session without restarting or stopping the voice run',()=>{
 const line=source.split('\n').find(line=>line.trim().startsWith('const openNativeChat='))
 assert.ok(line)
 const actions=[]
 const open=new Function('chatScreenRef',line+';return openNativeChat')({current:{focus:options=>actions.push(['focus',options]),scrollIntoView:options=>actions.push(['scroll',options])}})
 open()
 assert.deepEqual(actions,[['focus',{preventScroll:true}],['scroll',{block:'start'}]])
 const missing=new Function('chatScreenRef',line+';return openNativeChat')({current:null})
 assert.doesNotThrow(missing)
})

test('native dark chat bubbles cannot inherit the old light transcript palette',()=>{
 const turn=source.slice(source.indexOf('const renderChatTurn='),source.indexOf(' return <section className={styles.nativeRehearsal}',source.indexOf('const renderChatTurn=')))
 assert.match(turn,/<div data-native-chat-bubble>/)
 assert.doesNotMatch(turn,/dialogue\.transcript(?:Coach|User|Interim)\b/)
 assert.match(turn,/data-native-chat-role=\{role\}/)
 assert.match(turn,/data-native-chat-pending=\{pending\?'true':undefined\}/)
 const ink=css.match(/--native-chat-ink:(#[\da-f]{6})/i)?.[1]
 const coach=css.match(/\.nativeChatScreen \[data-native-chat-bubble\]\{[^}]*background:linear-gradient\([^,]+,(#[\da-f]{6}),(#[\da-f]{6})\)/i)
 const user=css.match(/\.nativeChatScreen \[data-native-chat-role=user\] \[data-native-chat-bubble\]\{[^}]*background:linear-gradient\([^,]+,(#[\da-f]{6}),(#[\da-f]{6})\)/i)
 assert.ok(ink&&coach&&user,'both dedicated dark palettes must be defined')
 assert.match(css,/\.nativeChatScreen \[data-native-chat-bubble\] p,[^{}]+\{[^}]*color:var\(--native-chat-ink\)/)
 assert.match(css,/\.nativeChatScreen \[data-native-chat-pending=true\] \[data-native-chat-bubble\]\{border-style:dashed\}/)
 const luminance=hex=>[.2126,.7152,.0722].reduce((sum,weight,i)=>{
  const s=parseInt(hex.slice(1+i*2,3+i*2),16)/255
  return sum+weight*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4)
 },0)
 for(const bg of [...coach.slice(1),...user.slice(1)]){
  const l=[luminance(ink),luminance(bg)].sort((a,b)=>b-a)
  assert.ok((l[0]+.05)/(l[1]+.05)>=4.5,`native chat text contrast: ${ink} / ${bg}`)
 }
})
