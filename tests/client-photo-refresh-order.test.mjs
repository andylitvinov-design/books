import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

function harness(){
 const source=readFileSync(new URL('../components/app/video-photo-library.jsx',import.meta.url),'utf8')
 const effectStart=source.indexOf('  useEffect(()=>{\n    if(!opened&&!rail)return')
 const effectEnd=source.indexOf('\n  function actionError',effectStart)
 assert.ok(effectStart>0&&effectEnd>effectStart)
 const mutationStart=source.indexOf('  async function remove(id)')
 const mutationEnd=source.indexOf('\n  return <>',mutationStart)
 assert.ok(mutationStart>0&&mutationEnd>mutationStart)
 const ref=source.match(/  const photoReadEpoch=useRef\(0\)/)?.[0]||''
 let photos=[],status='idle',clock=0
 const calls=[],listeners=new Map()
 const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}}
 const hooks={
  opened:true,rail:false,busy:false,t:{confirm:'Delete?',error:'Photo error'},useRef:value=>({current:value}),
  lastLoadedAt:{current:0},Date:{now:()=>clock},
  setPhotos:value=>{photos=Array.from(value)},setStatus:value=>{status=value},
  setBusy(){},setError(){},setNotice(){},
  request(url,options){const d=deferred();calls.push({url,method:options?.method||'GET',...d});return d.promise},
  document:{visibilityState:'visible',addEventListener(){},removeEventListener(){}},
  window:{confirm:()=>true,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)},
  useEffect(fn){hooks.cleanup=fn()}
 }
 const methods=runInNewContext(ref+'\n'+source.slice(effectStart,effectEnd)+'\n'+source.slice(mutationStart,mutationEnd)+'\n({refresh,retry,remove})',hooks)
 const flush=()=>new Promise(resolve=>setImmediate(resolve))
 return {calls,methods,flush,photos:()=>photos,status:()=>status,focus:()=>{clock+=91_000;listeners.get('focus')()},cleanup:()=>hooks.cleanup()}
}
const old={id:'old-photo',url:'https://synthetic.test/old'}
const fresh={id:'new-photo',url:'https://synthetic.test/new'}
test('late focus list cannot resurrect a photo after confirmed delete and fresh readback',async()=>{
 const h=harness()
 h.calls[0].resolve({photos:[old]});await h.flush()
 assert.equal(h.photos()[0].id,old.id)
 h.focus();assert.equal(h.calls[1].method,'GET')
 const removing=h.methods.remove(old.id)
 assert.equal(h.calls[2].method,'DELETE')
 h.calls[2].resolve({removed:true});await h.flush()
 h.calls[3].resolve({photos:[]});await removing
 assert.equal(h.photos().length,0)
 h.calls[1].resolve({photos:[old]});await h.flush()
 assert.equal(h.photos().length,0)
})
test('late background failure cannot hide a newer successful direct refresh',async()=>{
 const h=harness()
 const r=h.methods.refresh()
 h.calls[1].resolve({photos:[fresh]});await r
 h.calls[0].reject(Object.assign(new Error('old request failed'),{status:401}));await h.flush()
 assert.equal(h.status(),'ready')
 assert.equal(h.photos()[0].id,fresh.id)
})
test('older direct refresh cannot overwrite a newer direct refresh',async()=>{
 const h=harness()
 h.calls[0].resolve({photos:[old]});await h.flush()
 const first=h.methods.refresh(),second=h.methods.refresh()
 h.calls[2].resolve({photos:[fresh]});await second
 h.calls[1].resolve({photos:[old]});await first
 assert.equal(h.photos()[0].id,fresh.id)
})
test('a stale retry failure cannot override a later verified refresh',async()=>{
 const h=harness()
 h.calls[0].resolve({photos:[old]});await h.flush()
 const retry=h.methods.retry(),later=h.methods.refresh()
 h.calls[2].resolve({photos:[fresh]});await later
 h.calls[1].reject(Object.assign(new Error('obsolete auth'),{status:401}));await retry
 assert.equal(h.status(),'ready')
 assert.equal(h.photos()[0].id,fresh.id)
})
test('ordinary open, focus and denied readback still update current status',async()=>{
 const h=harness()
 h.calls[0].resolve({photos:[old]});await h.flush()
 h.focus();h.calls[1].resolve({photos:[fresh]});await h.flush()
 assert.equal(h.photos()[0].id,fresh.id)
 h.focus();h.calls[2].reject(Object.assign(new Error('denied'),{status:403}));await h.flush()
 assert.equal(h.status(),'guest')
 h.cleanup()
})
