import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import ts from 'typescript'
import * as draftModule from '../lib/coaching/client-coach-draft.mjs'
import * as methods from '../lib/coaching/coach-modules/passport-contract.mjs'
import * as skills from '../lib/coaching/coach-skill-catalog.mjs'
import * as resumeModule from '../lib/coaching/client-coach-resume.mjs'
const source=readFileSync(new URL('../components/app/client-coach-workspace.jsx',import.meta.url),'utf8')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
function harness(previewPatch={}){
 const slots=[],events={},windowEvents={},effects=[]
 let n=0,tree,started=false,owner='owner-a',saveCount=0,previewCount=0,saved=null,pending=null,pendingReject=null,pendingPayload=null,listOverride=null
 const payloads=[]
 const doc={visibilityState:'visible',addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]}
 const win={confirm:()=>false,addEventListener:(k,f)=>windowEvents[k]=f,removeEventListener:k=>delete windowEvents[k]}
 const useState=initial=>{const i=n++;if(!(i in slots))slots[i]=initial;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v}]}
 const useRef=initial=>{const i=n++;if(!(i in slots))slots[i]={current:initial};return slots[i]}
 const useEffect=f=>{n++;if(!started)effects.push(f)}
 const jsx=(type,props)=>({type,props:props||{}})
 const appFetch=async(path,body,method,opts)=>{
  if(!owner){const e=Error('SIGN_IN_REQUIRED');e.status=401;throw e}
  if(path.includes('?view=scope'))return {accountId:owner}
  if(opts?.accountId!==owner){const e=Error('ACCOUNT_CHANGED');e.code='ACCOUNT_CHANGED';throw e}
  if(!body){const coaches=listOverride??(saved?[{id:saved.id,revision:saved.revision,name:saved.name,locales:[]}]:[]);listOverride=null;return {accountId:owner,coaches}}
  if(body.action==='save'){
   saveCount++;pendingPayload=body.draft;payloads.push(body.draft)
   return new Promise((resolve,reject)=>{pending=resolve;pendingReject=reject})
  }
  if(body.action==='read')return {accountId:owner,coach:saved}
  if(body.action==='preview'){previewCount++;return {accountId:owner,preview:{...draftModule.clientCoachPreviewCandidate({ownerId:owner,id:saved.id,revision:saved.revision,content:saved},{owner,revision:body.revision,locale:body.locale}),...previewPatch}}}
  throw Error('unexpected request')
 }
 const modules={react:{useState,useRef,useEffect},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'next/link':{default:'link'},
  '@/lib/app/client-fetch':{appFetch},'@/lib/coaching/client-coach-draft.mjs':draftModule,'@/lib/coaching/coach-modules/passport-contract.mjs':methods,
  '@/lib/coaching/coach-skill-catalog.mjs':skills,'@/lib/coaching/client-coach-resume.mjs':resumeModule,'./client-coach-workspace.module.css':{default:{}}}
 const compiled=ts.transpileModule(source,{fileName:'workspace.jsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS}}).outputText
 const exports={},mod={exports}
 new Function('require','module','exports','document','window','crypto',compiled)(id=>modules[id],mod,exports,doc,win,{randomUUID})
 const component=mod.exports.default
 const render=()=>{n=0;tree=component({locale:'en'});if(!started){started=true;for(const f of effects)f()}return tree}
 const walk=(node,out=[])=>{if(Array.isArray(node)){for(const x of node)walk(x,out)}else if(node&&typeof node==='object'){out.push(node);walk(node.props?.children,out)}return out}
 const find=(type,pred=()=>true)=>walk(tree).find(x=>x.type===type&&pred(x.props))
 const button=text=>find('button',p=>p.children===text)
 return {render,find,button,payloads,nextList:x=>listOverride=x,setOwner:x=>owner=x,externallyRemove:()=>{saved=null},saveCount:()=>saveCount,previewCount:()=>previewCount,settle:async()=>{await tick();await tick();render()},
  hide:()=>{doc.visibilityState='hidden';events.visibilitychange();render()},
  show:async()=>{doc.visibilityState='visible';events.visibilitychange();await tick();await tick();render()},
  showCached:async()=>{windowEvents.pageshow({persisted:true});await tick();await tick();render()},
  loseSave:(committed=false)=>{if(committed)saved={...draftModule.normalizeClientCoachDraft(pendingPayload),revision:pendingPayload.revision+1};pendingReject(Error('lost response'))},
  finishSave:(patch={})=>{saved={...draftModule.normalizeClientCoachDraft(pendingPayload),revision:pendingPayload.revision+1,...patch};pending({accountId:owner,coach:saved})}}
}
test('actual editor masks on hide and restores only same verified owner; unsaved switch is guarded',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic private name'}});h.render()
 assert.equal(h.find('input',p=>p.maxLength===80).props.value,'Synthetic private name')
 h.hide();assert.equal(h.find('input',p=>p.maxLength===80),undefined)
 await h.show();assert.equal(h.find('input',p=>p.maxLength===80)?.props.value,'Synthetic private name')
 await h.showCached();assert.equal(h.find('input',p=>p.maxLength===80)?.props.value,'Synthetic private name')
 h.button('Create coach').props.onClick();h.render()
 assert.equal(h.find('input',p=>p.maxLength===80).props.value,'Synthetic private name')
 h.hide();h.setOwner('owner-b');await h.show();assert.equal(h.find('input',p=>p.maxLength===80),undefined)
})
test('interrupted explicit save reconciles exact receipt with no silent second write',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic pending'}});h.render()
 h.find('form').props.onSubmit({preventDefault(){}});h.render()
 assert.equal(h.saveCount(),1);h.hide();h.finishSave();await h.settle()
 assert.equal(h.find('input',p=>p.maxLength===80),undefined)
 await h.show()
 assert.equal(h.saveCount(),1)
 assert.equal(h.find('input',p=>p.maxLength===80)?.props.value,'Synthetic pending')
 assert.ok(h.find('p',p=>p.role==='status'&&p.children==='Save confirmed.'))
 h.hide();h.setOwner(null);await h.show();assert.equal(h.find('input',p=>p.maxLength===80),undefined)
})

test('sample receipt must match the saved voice and style, not only revision and locale',async()=>{
 for(const fields of [{voiceName:'DifferentVoice'},{tone:'direct'},{pace:'brisk'},{visibility:'public'},{phrase:'Untrusted sample'}]){
  const h=harness(fields);h.render();await h.settle()
  h.button('Create coach').props.onClick();h.render()
  h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic sample'}});h.render()
  h.find('select',p=>p.value==='').props.onChange({target:{value:draftModule.clientCoachVoiceOptions('en')[0].name}});h.render()
  h.find('form').props.onSubmit({preventDefault(){}});h.render();h.finishSave();await h.settle()
  h.button('Check sample phrase').props.onClick();await h.settle()
  assert.ok(h.find('p',p=>p.role==='alert'),JSON.stringify(fields))
  assert.equal(h.find('p',p=>p.role==='status'),undefined)
 }
})
test('exact saved candidate is displayed as text only, never as playable audio',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic sample'}});h.render()
 h.find('select',p=>p.value==='').props.onChange({target:{value:draftModule.clientCoachVoiceOptions('en')[0].name}});h.render()
 h.find('form').props.onSubmit({preventDefault(){}});h.render();h.finishSave();await h.settle()
 h.button('Check sample phrase').props.onClick();await h.settle()
 assert.ok(h.find('p',p=>p.role==='status'))
 assert.equal(h.find('audio'),undefined)
 assert.equal(h.find('p',p=>p.role==='alert'),undefined)
})

test('direct save receipt cannot overwrite the draft with different name, voice, or style',async()=>{
 for(const fields of [{name:'Other'},{description:'Other'},{voices:{en:draftModule.clientCoachVoiceOptions('en')[0].name}},{tone:'direct'},{pace:'brisk'},{photoJpeg:'/9j/AAAAAAAB'}]){
  const h=harness();h.render();await h.settle()
  h.button('Create coach').props.onClick();h.render()
  h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic intended draft'}});h.render()
  h.find('form').props.onSubmit({preventDefault(){}});h.render();h.finishSave(fields);await h.settle()
  assert.ok(h.find('p',p=>p.role==='alert'),JSON.stringify(fields))
  assert.equal(h.find('input',p=>p.maxLength===80).props.value,'Synthetic intended draft')
  assert.equal(h.find('p',p=>p.role==='status'),undefined)
  assert.equal(h.saveCount(),1)
 }
})

test('after uncertain save, new edits cannot overwrite the retry snapshot and remain after confirmation',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Original private draft'}});h.render()
 h.find('form').props.onSubmit({preventDefault(){}});h.render();h.loseSave();await h.settle()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Later private edit'}});h.render()
 assert.equal(h.button('Save').props.disabled,true)
 h.find('form').props.onSubmit({preventDefault(){}});h.render();assert.equal(h.saveCount(),1)
 h.button('Retry previous save').props.onClick();h.render()
 assert.equal(h.saveCount(),2);assert.deepEqual(h.payloads[0],h.payloads[1])
 h.finishSave();await h.settle()
 assert.equal(h.find('input',p=>p.maxLength===80)?.props.value,'Later private edit')
 assert.equal(h.button('Save').props.disabled,false)
 assert.ok(h.find('p',p=>p.role==='status'&&p.children==='Previous save confirmed. New edits remain unsaved.'))
 h.find('form').props.onSubmit({preventDefault(){}});h.render()
 assert.equal(h.saveCount(),3);assert.equal(h.payloads[2].revision,1);assert.equal(h.payloads[2].name,'Later private edit')
 h.finishSave();await h.settle();assert.ok(h.find('p',p=>p.role==='status'&&p.children==='Saved.'))
})
test('check saved version resolves the original receipt without submitting later edits',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Original saved draft'}});h.render()
 h.find('form').props.onSubmit({preventDefault(){}});h.render();h.loseSave(true);await h.settle()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Later unsaved draft'}});h.render()
 h.button('Check saved version').props.onClick();await h.settle()
 assert.equal(h.saveCount(),1);assert.equal(h.find('input',p=>p.maxLength===80)?.props.value,'Later unsaved draft')
 assert.ok(h.find('p',p=>p.role==='status'&&p.children==='Previous save confirmed. New edits remain unsaved.'))
 assert.equal(h.button('Retry previous save'),undefined)
})

test('verified owner list no longer contains an existing coach: do not resurrect a stale editor',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic obsolete coach'}});h.render()
 h.find('form').props.onSubmit({preventDefault(){}});h.render();h.finishSave();await h.settle()
 h.hide();h.externallyRemove();await h.show()
 assert.equal(h.find('input',p=>p.maxLength===80),undefined)
 assert.equal(h.button('Save'),undefined)
 assert.ok(h.find('p',p=>p.role==='status'&&p.children==='This coach is no longer in your list. Open another coach or create a new one.'))
 assert.equal(h.saveCount(),1)
})

test('exact pending-save readback updates an earlier owner-list snapshot, but never replaces a newer listed revision',async()=>{
 for(const mode of ['absent','older','newer']){
  const h=harness();h.render();await h.settle()
  h.button('Create coach').props.onClick();h.render()
  h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Initial saved name'}});h.render()
  h.find('form').props.onSubmit({preventDefault(){}});h.render()
  if(mode==='older'){
   h.finishSave();await h.settle()
   h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Confirmed new name'}});h.render()
   h.find('form').props.onSubmit({preventDefault(){}});h.render()
  }
  h.loseSave(true);await h.settle()
  const intended=h.payloads.at(-1),savedName=intended.name
  h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Later unsaved edit'}});h.render()
  h.nextList(mode==='absent'?[]:[{id:intended.id,revision:mode==='newer'?2:1,name:mode==='newer'?'Newer verified name':'Initial saved name',locales:[]}])
  h.button('Check saved version').props.onClick();await h.settle()
  assert.equal(h.find('input',p=>p.maxLength===80)?.props.value,'Later unsaved edit')
  assert.equal(h.saveCount(),mode==='older'?2:1)
  if(mode==='newer'){
   assert.ok(h.button('Newer verified name'));assert.equal(h.button(savedName),undefined)
   assert.ok(h.button('Retry previous save'),'do not confirm a receipt older than a verified list revision')
  }else{
   assert.ok(h.button(savedName),'exact confirmed saved name must appear in the list')
   assert.equal(h.button('Later unsaved edit'),undefined)
   if(mode==='older')assert.equal(h.button('Initial saved name'),undefined)
   assert.equal(h.button('Retry previous save'),undefined)
  }
 }
})

test('retained create control cannot discard an unresolved save or replace newer unsaved work',async()=>{
 const h=harness();h.render();await h.settle()
 const staleCreate=h.button('Create coach')
 staleCreate.props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Private unsaved coach'}});h.render()
 h.find('form').props.onSubmit({preventDefault(){}});h.render();h.loseSave();await h.settle()
 staleCreate.props.onClick();h.render()
 assert.equal(h.find('input',p=>p.maxLength===80)?.props.value,'Private unsaved coach')
 assert.ok(h.button('Retry previous save'))
 h.button('Retry previous save').props.onClick();h.render()
 assert.equal(h.saveCount(),2);assert.deepEqual(h.payloads[0],h.payloads[1]);h.finishSave();await h.settle()
});
test('retained create control from a previous owner cannot open a private editor for another account',async()=>{
 const h=harness();h.render();await h.settle()
 const staleCreate=h.button('Create coach')
 h.hide();h.setOwner('owner-b');await h.show()
 assert.equal(h.find('input',p=>p.maxLength===80),undefined)
 staleCreate.props.onClick();h.render()
 assert.equal(h.find('input',p=>p.maxLength===80),undefined)
});
test('retained previous-owner form actions cannot send or copy private values into a new account',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Previous private coach'}});h.render()
 const oldForm=h.find('form'),oldName=h.find('input',p=>p.maxLength===80),oldPhoto=h.find('input',p=>p.type==='file')
 h.hide();h.setOwner('owner-b');await h.show()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'New account coach'}});h.render()
 oldName.props.onChange({target:{value:'Leaked previous value'}});h.render()
 assert.equal(h.find('input',p=>p.maxLength===80).props.value,'New account coach')
 oldForm.props.onSubmit({preventDefault(){}});h.render()
 assert.equal(h.saveCount(),0)
 await oldPhoto.props.onChange({target:{files:[{type:'image/jpeg',size:5}],value:'photo'}});h.render()
 assert.equal(h.find('p',p=>p.role==='alert'),undefined)
 h.find('form').props.onSubmit({preventDefault(){}});h.render()
 assert.equal(h.saveCount(),1);assert.equal(h.payloads[0].name,'New account coach')
 h.finishSave();await h.settle()
})
test('a stale form from before a same-owner refresh cannot submit an older private snapshot',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Old draft'}});h.render()
 const oldForm=h.find('form')
 h.hide();await h.show()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Current draft'}});h.render()
 oldForm.props.onSubmit({preventDefault(){}});h.render()
 assert.equal(h.saveCount(),0)
 h.find('form').props.onSubmit({preventDefault(){}});h.render()
 assert.equal(h.saveCount(),1);assert.equal(h.payloads[0].name,'Current draft')
 h.finishSave();await h.settle()
})

test('a pending sample cannot reappear after voice language or style has changed',async()=>{
 for(const [key,value] of [['en','ru'],['warm','direct']]){
  const h=harness();h.render();await h.settle()
  h.button('Create coach').props.onClick();h.render()
  h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic sample'}});h.render()
  h.find('select',p=>p.value==='').props.onChange({target:{value:draftModule.clientCoachVoiceOptions('en')[0].name}});h.render()
  h.find('form').props.onSubmit({preventDefault(){}});h.render();h.finishSave();await h.settle()
  const retainedControl=h.find('select',p=>p.value===key)
  h.button('Check sample phrase').props.onClick()
  retainedControl.props.onChange({target:{value}});h.render()
  await h.settle()
  assert.equal(h.find('p',p=>p.role==='status'),undefined)
  assert.equal(h.find('audio'),undefined)
 }
})

test('a retained sample button for a different current voice language never requests a sample',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic sample'}});h.render()
 h.find('select',p=>p.value==='').props.onChange({target:{value:draftModule.clientCoachVoiceOptions('en')[0].name}});h.render()
 h.find('form').props.onSubmit({preventDefault(){}});h.render();h.finishSave();await h.settle()
 const retained=h.button('Check sample phrase');h.find('select',p=>p.value==='en').props.onChange({target:{value:'ru'}});h.render()
 retained.props.onClick();await h.settle()
 assert.equal(h.previewCount(),0)
 assert.equal(h.find('p',p=>p.role==='status'&&Array.isArray(p.children)),undefined)
})

test('actual rendered editor preserves independent batched skills and methods in the explicit save',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic batched coach'}});h.render()
 const keyList=skills.COACH_SKILL_KEYS.slice(0,2),methodList=methods.COACH_MODULE_METHODS.filter(m=>m!=='GROW').slice(0,2)
 assert.equal(keyList.length,2);assert.equal(methodList.length,2)
 for(const [i,key] of keyList.entries()){
  const label=h.find('label',p=>Array.isArray(p.children)&&p.children[0]===skills.COACH_SKILL_CATALOG[key].labels.en)
  assert.ok(label);label.props.children[1].props.onChange({target:{value:String(i+3)}})
 }
 for(const method of methodList){
  const label=h.find('label',p=>Array.isArray(p.children)&&p.children[1]===method)
  assert.ok(label);label.props.children[0].props.onChange({target:{checked:true}})
 }
 h.render();h.find('form').props.onSubmit({preventDefault(){}});h.render()
 assert.equal(h.saveCount(),1)
 assert.deepEqual(h.payloads[0].skillScores,{[keyList[0]]:3,[keyList[1]]:4})
 assert.deepEqual(h.payloads[0].methods,['GROW',...methodList])
 h.finishSave();await h.settle()
})

test('actual rendered retained voice selector cannot clear a newer locale or rewrite the previous locale',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic bilingual coach'}});h.render()
 const en=draftModule.clientCoachVoiceOptions('en')[0].name,ru=draftModule.clientCoachVoiceOptions('ru')[0].name
 h.find('select',p=>p.value==='').props.onChange({target:{value:en}});h.render()
 const old=h.find('select',p=>p.value===en)
 h.find('select',p=>p.value==='en').props.onChange({target:{value:'ru'}});h.render()
 h.find('select',p=>p.value==='').props.onChange({target:{value:ru}});h.render()
 old.props.onChange({target:{value:''}});h.render()
 h.find('form').props.onSubmit({preventDefault(){}});h.render()
 assert.equal(h.saveCount(),1)
 assert.deepEqual(h.payloads[0].voices,{en,ru})
 h.finishSave();await h.settle()
})

test('actual batched retained checkboxes preserve one valid method and exclude duplicate techniques from save',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic methods'}});h.render()
 const method=methods.COACH_MODULE_METHODS.find(m=>m!=='GROW')
 const methodInput=value=>h.find('label',p=>Array.isArray(p.children)&&p.children[1]===value)?.props.children[0]
 const add=methodInput(method);assert.ok(add)
 add.props.onChange({target:{checked:true}})
 add.props.onChange({target:{checked:true}});h.render()
 const first=methodInput('GROW'),last=methodInput(method);assert.ok(first&&last)
 first.props.onChange({target:{checked:false}})
 last.props.onChange({target:{checked:false}});h.render()
 h.find('form').props.onSubmit({preventDefault(){}});h.render()
 assert.equal(h.saveCount(),1)
 assert.deepEqual(h.payloads[0].methods,[method])
 h.finishSave();await h.settle()
})

test('actual batched skill clear preserves another valid score and ignores invalid values before save',async()=>{
 const h=harness();h.render();await h.settle()
 h.button('Create coach').props.onClick();h.render()
 h.find('input',p=>p.maxLength===80).props.onChange({target:{value:'Synthetic skills'}});h.render()
 const [a,b]=skills.COACH_SKILL_KEYS
 const skillInput=key=>h.find('label',p=>Array.isArray(p.children)&&p.children[0]===skills.COACH_SKILL_CATALOG[key].labels.en)?.props.children[1]
 skillInput(a).props.onChange({target:{value:'5'}});h.render()
 const first=skillInput(a),second=skillInput(b);assert.ok(first&&second)
 second.props.onChange({target:{value:'8'}})
 first.props.onChange({target:{value:''}})
 second.props.onChange({target:{value:'11'}});h.render()
 h.find('form').props.onSubmit({preventDefault(){}});h.render()
 assert.equal(h.saveCount(),1);assert.deepEqual(h.payloads[0].skillScores,{[b]:8})
 h.finishSave();await h.settle()
})
