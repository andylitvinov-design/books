import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const source=readFileSync(new URL('../components/coach-tarot-picker.jsx',import.meta.url),'utf8')
function slice(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a)
 assert.ok(a>=0&&b>a,'missing exact source anchor '+start)
 return source.slice(a,b)
}
function harness(){
 const log=[],control=(id,extra={})=>({isConnected:true,disabled:false,focus:()=>log.push(id),...extra})
 const back=control('back'),origin=control('card'),launcher=control('launcher')
 const env={zoomOrigin:{current:null},zoomBack:{current:back},zoomFocusPending:{current:false},launcher:{current:launcher},
  zoom:null,visible:true,useEffect:fn=>{env.effect=fn},setZoom:value=>{env.zoom=value},setOpen:open=>log.push(open?'opened':'closed')}
 const code=slice('function focusTarotControl','function Picker')+slice(' function openZoom',' const [showFaces')+slice(' function closePicker',' const firstAdmission')
 const f=vm.runInNewContext(code+'\n({openZoom,closeZoom,closePicker})',env)
 return {f,env,log,control,origin,back,launcher}
}
test('explicit zoom moves focus after render; Back restores exact original card',()=>{
 const {f,env,log,origin}=harness(),card={id:'card1'}
 f.openZoom(card,origin);assert.deepEqual(log,[])
 env.effect();assert.deepEqual(log,['back'])
 f.closeZoom();assert.deepEqual(log,['back','card']);assert.equal(env.zoom,null)
});
test('same selected card can reopen focus without an extra render',()=>{
 const {f,env,log,origin}=harness(),card={id:'card1'}
 f.openZoom(card,origin);env.effect();f.openZoom(card,origin)
 assert.deepEqual(log,['back','back'])
});
test('automatic open never steals focus; no hidden zoom focus; removed control is not focused',()=>{
 const {f,env,log,origin}=harness()
 env.effect();assert.deepEqual(log,[])
 env.visible=false;f.openZoom({id:'card1'},origin);env.effect()
 assert.deepEqual(log,[])
 env.visible=true;env.effect();assert.deepEqual(log,[])
 origin.isConnected=false;f.closeZoom();assert.deepEqual(log,[])
});
test('explicit inside Collapse returns focus before hiding; successful draft does not force focus',()=>{
 const {f,log,launcher}=harness()
 f.closePicker(true);assert.deepEqual(log,['launcher','closed'])
 log.length=0;f.closePicker();assert.deepEqual(log,['closed'])
 launcher.disabled=true;log.length=0;f.closePicker(true);assert.deepEqual(log,['closed'])
});
test('actual JSX uses returned focus callbacks without changing selection order or trust gate',()=>{
 assert.match(source,/aria-label=\{t\.close\} onClick=\{\(\)=>onClose\(true\)\}/)
 assert.match(source,/onClick=\{event=>openZoom\(c,event\.currentTarget\)\}/)
 assert.match(source,/className=\{styles\.zoom\} ref=\{zoomBack\} onClick=\{closeZoom\}/)
 assert.match(source,/className=\{styles\.launcher\} ref=\{launcher\}/)
 assert.match(source,/onClose=\{closePicker\}/)
 assert.match(source,/submitTarotPickerDraft\(submitLatch,\{trusted:event\.nativeEvent\.isTrusted,visible,disabled,message,onDraft\}\)\)onClose\(\)/)
 assert.match(source,/visible=\{open\}/)
 assert.match(source,/hidden=\{!visible\}/)
 assert.doesNotMatch(source,/role="dialog"|aria-modal/)
});
