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
 assert.match(frame,/const expandButton=<button [^\n]+data-native-hero-expand/)
 assert.match(frame.slice(portrait,dock),/data-native-hero-back[\s\S]*\{expandButton\}[\s\S]*:expandButton\}/)
 const controls=frame.slice(dock)
 const markers=['data-coach-dock-chat','{microphone}','data-coach-dock-video','data-coach-native-hangup']
 assert.ok(markers.every(marker=>controls.includes(marker)))
 assert.deepEqual(markers.map(marker=>controls.indexOf(marker)).sort((a,b)=>a-b),markers.map(marker=>controls.indexOf(marker)))
 assert.doesNotMatch(controls,/data-coach-dock-speaker|onClick=\{toggleSpeaker\}/)
 assert.match(controls,/onClick=\{openNativeChat\} aria-expanded=\{swipeTranscript\?chatOpen:undefined\} data-coach-dock-chat><MessageCircle/)
 assert.match(controls,/onClick=\{\(\)=>setPortraitVisible\(v=>!v\)\} data-coach-dock-video>/)
 assert.match(source,/<dialog ref=\{chatScreenRef\} className=\{styles.nativeChatScreen\} data-native-chat-screen/)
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
 assert.match(source,/if\(chatOpen&&dialog\?\.isConnected&&!dialog\.open\)dialog\.showModal\(\)/)
 assert.match(css,/\.nativeChatScreen[\s\S]*\[data-native-chat-role=user\] \[data-native-chat-bubble\]/)
 assert.match(css,/\.nativeChatScreen[\s\S]*\[data-coach-live-transcript\]/)
})

test('call opens a real chat dialog and focuses its back control without restarting audio',()=>{
 const start=source.indexOf(' function showNativeChat(review=false){')
 const end=source.indexOf(' const [micMuted',start)
 assert.ok(start>=0&&end>start)
 assert.match(source,/const openNativeChat=\(\)=>showNativeChat\(\)/)
 const item={scrollTop:15,scrollHeight:71,querySelector:sel=>(assert.equal(sel,'#native-live-protocol'),{getBoundingClientRect:()=>({top:59})}),getBoundingClientRect:()=>({top:4})}
 const actions=[],callbacks=new Map(),follow={current:null},frame={current:null};
 let serial=0;
 const invoke=(body)=>new Function('chatFollowsLatest','setChatOpen','cancelAnimationFrame','chatFrame','requestAnimationFrame','chatBodyRef','chatScreenRef',
   source.slice(start,end)+';return showNativeChat')(
     follow,v=>actions.push(['open',v]),id=>callbacks.delete(id),frame,fn=>{callbacks.set(++serial,fn);return serial;},
     {current:body},{current:{querySelector:sel=>(assert.equal(sel,'[data-native-chat-back]'),{focus:o=>actions.push(['focus',o])})}});
 function paint(){const [id,fn]=[...callbacks][0];callbacks.delete(id);fn();}
 invoke(item)();assert.equal(follow.current,true);assert.equal(item.scrollTop,15);
 paint();assert.equal(item.scrollTop,71);assert.deepEqual(actions.splice(0),[['open',true],['focus',{preventScroll:true}]]);
 invoke(item)(true);assert.equal(follow.current,false);paint();assert.equal(item.scrollTop,126);
 assert.deepEqual(actions.splice(0),[['open',true],['focus',{preventScroll:true}]]);
 invoke(null)();assert.doesNotThrow(paint);assert.deepEqual(actions,[['open',true]]);
});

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

test('upward portrait swipe opens exactly once and ignores rating controls, cancel and multitouch', async()=>{
 const {coachTranscriptSwipe}=await import('../lib/coaching/coach-transcript-gesture.mjs');
 const frame=readFileSync(new URL('../components/coach-call-portrait.jsx',import.meta.url),'utf8');
 const start=frame.indexOf(' function startSwipe'),end=frame.indexOf(' const expandButton=',start);
 assert.ok(start>=0&&end>start);
 assert.match(frame,/onTouchCancel=\{\(\)=>\{touch\.current=null\}\}/);
 const create=new Function('touch','swipeEnabled','onTranscriptSwipe','coachTranscriptSwipe',frame.slice(start,end)+';return {startSwipe,endSwipe}');
 const pt=(identifier,clientX,clientY)=>({identifier,clientX,clientY});
 for(const [name,{start=[pt(1,45,245)],end=[pt(1,45,140)],rest=[],blocked=false,enabled=true,cancel=false,expected=0}] of [
  ['up',{expected:1}],['down',{end:[pt(1,45,340)]}],['short',{end:[pt(1,45,195)]}],
  ['horizontal',{end:[pt(1,180,225)]}],['rating',{blocked:true}],['second finger',{start:[pt(1,45,245),pt(2,55,240)]}],
  ['finger remaining',{rest:[pt(2,55,240)]}],['wrong finger',{end:[pt(2,45,140)]}],['disabled',{enabled:false}],['cancelled',{cancel:true}],
 ]){
  let opened=0;const touch={current:null};const f=create(touch,enabled,()=>opened++,coachTranscriptSwipe);
  f.startSwipe({touches:start,target:{closest:selector=>blocked&&selector.includes('[data-relax-first-screen-rating]')?{}:null}});
  if(cancel)touch.current=null;
  f.endSwipe({touches:rest,changedTouches:end});
  f.endSwipe({touches:[],changedTouches:end});
  assert.equal(opened,expected,name);
 }
});

test('standard sessions swipe to the existing transcript without focusing the composer',()=>{
 const dialogue=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 assert.match(dialogue,/openNativeChat=\{openModuleChat\} swipeTranscript=\{canSwipeModuleTranscript\} onTranscriptSwipe=\{openModuleTranscript\}/)
 const start=dialogue.indexOf('  const openModuleTranscript=()=>{')
 const end=dialogue.indexOf('  const openModuleChat=()=>{',start)
 assert.ok(start>=0&&end>start)
 for(const allowed of [true,false]){
  const calls=[]
  const run=new Function('canSwipeModuleTranscript','sessionRootRef',dialogue.slice(start,end)+';return openModuleTranscript')(
    allowed,{current:{querySelector(selector){assert.equal(selector,'[data-coach-live-transcript]');return {scrollIntoView:options=>calls.push(options)}}}})
  run()
  assert.deepEqual(calls,allowed?[{block:'start'}]:[])
 }
})
