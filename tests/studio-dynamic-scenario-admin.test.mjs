import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import ts from 'typescript'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('admin route composes verified owner transaction, disabled flag, explicit register-only editor scope and saved draft panel',()=>{
 const actions=read('app/admin/my-coach/scenarios/release-actions.js')
 assert.match(actions,/await requireAdminActor\(\)/)
 assert.match(actions,/HH_STUDIO_DYNAMIC_SCENARIO_ENABLED!=='true'/)
 assert.match(actions,/operation==='register'\)await db\.query\("select set_config\('hh.protocol_editor','1',true\)"\)/)
 assert.match(read('app/admin/my-coach/scenarios/page.jsx'),/dynamicReleaseEnabled=\{process\.env\.HH_STUDIO_DYNAMIC_SCENARIO_ENABLED==='true'\}/)
 assert.match(read('app/admin/my-coach/scenarios/editor.jsx'),/dynamicReleaseEnabled&&draft.revision>0&&!draft.dirty&&!busy/)
 assert.doesNotMatch(actions,/generateContent|native-live-token|voice\/synthesize/)
 assert.match(actions,/listRegisteredStudioScenarios\(\)[\s\S]*?access\('read'/)
 const page=read('app/admin/my-coach/scenarios/page.jsx')
 assert.match(page,/dynamicReleaseEnabled\?listRegisteredStudioScenarios\(\):null/)
 assert.match(page,/dynamicCatalog\?\.error/)
 assert.match(page,/entry\.title\.ru/);assert.match(page,/entry\.title\.en/);assert.match(page,/entry\.title\.es/)
 assert.doesNotMatch(page,/entry\.(?:source|blueprints|ownerId|proof)/)
})
async function registrationHarness({mode='retry',responsePatch={},historyPatch={},deferHistory=false,pointerMode=null,pointerPatch={}}={}){
 const sourceId=randomUUID(),slug='fresh_fixture',revision=1,sessionId='module_fresh_fixture_v1'
 const firstRelease=randomUUID(),secondRelease=randomUUID(),pointerCalls=[]
 let slots=[],effects=[],index=0,started=false,tree,status={sourceId,revision,slug,activeReleaseId:null,activeRevision:0,releases:[],active:null},calls=[],reviewId=null,failOnce=true,refreshes=0,historyPending=[]
 if(pointerMode){status={...status,activeReleaseId:firstRelease,activeRevision:2,active:{sessionId,templateVersion:'fixture-v1',admitted:false},releases:[{releaseId:firstRelease,revision,sessionId,templateVersion:'fixture-v1'},{releaseId:secondRelease,revision,sessionId:'module_fresh_fixture_v2',templateVersion:'fixture-v2'}]}}
 const useState=initial=>{const i=index++;if(!(i in slots))slots[i]=initial;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v]}
 const useRef=initial=>{const i=index++;if(!(i in slots))slots[i]={current:initial};return slots[i]}
 const useEffect=f=>{index++;if(!started)effects.push(f)}
 const jsx=(type,props)=>({type,props:props||{}})
 const actions={studioScenarioHistory:async input=>{const snapshot=status.active?{...status,active:{...status.active,...historyPatch}}:status;if(deferHistory&&started)return new Promise(resolve=>historyPending.push(()=>resolve(snapshot)));return snapshot},reviewStudioDynamicScenario:async input=>{reviewId=input.reviewId;return {...input,sessionId,templateVersion:'fixture-v1'}},
 registerStudioDynamicScenario:async input=>{calls.push(input);assert.equal(input.reviewId,reviewId);if(mode==='retry'&&failOnce){failOnce=false;throw Error('interrupted')}
  status={...status,activeReleaseId:input.releaseId,activeRevision:input.expectedActiveRevision+1,releases:[{releaseId:input.releaseId,revision,sessionId,templateVersion:'fixture-v1'}],active:{sessionId,templateVersion:'fixture-v1',admitted:false}}
  if(mode==='lost')throw Error('response lost after commit')
  return {releaseId:input.releaseId,sourceId,revision,activeRevision:input.expectedActiveRevision+1,sessionId,templateVersion:'fixture-v1',admitted:false,...responsePatch}},
 changeStudioDynamicScenario:async input=>{assert.ok(pointerMode);pointerCalls.push(input);if(pointerCalls.length===1){
  assert.equal(input.expectedActiveReleaseId,firstRelease);assert.equal(input.expectedActiveRevision,2);assert.equal(input.slug,slug)
  assert.equal(input.targetReleaseId,pointerMode==='rollback'?secondRelease:null)
  status={...status,activeReleaseId:input.targetReleaseId,activeRevision:3,active:input.targetReleaseId?{sessionId:'module_fresh_fixture_v2',templateVersion:'fixture-v2',admitted:false}:null}
  throw Error('pointer receipt lost after commit')
 }
 assert.deepEqual(input,pointerCalls[0]);return {operationId:input.operationId,slug,activeReleaseId:input.targetReleaseId,activeRevision:3,admitted:false,...(pointerCalls.length===2?pointerPatch:{})}}}
 const modules={'next/navigation':{useRouter:()=>({refresh:()=>{refreshes++}})},react:{useState,useRef,useEffect},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'./release-actions':actions,'../coaches/studio.module.css':{default:{}}}
 const compiled=ts.transpileModule(read('app/admin/my-coach/scenarios/dynamic-release-panel.jsx'),{fileName:'panel.jsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS}}).outputText
 const exports={},mod={exports};new Function('require','module','exports','crypto','window',compiled)(id=>modules[id],mod,exports,{randomUUID},{confirm:()=>true})
 const render=()=>{index=0;tree=mod.exports.default({sourceId,revision,slug});if(!started){started=true;for(const f of effects)f()}}
 const walk=(node,out=[])=>{if(Array.isArray(node)){for(const x of node)walk(x,out)}else if(node&&typeof node==='object'){out.push(node);walk(node.props?.children,out)}return out}
 const button=t=>walk(tree).find(x=>x.type==='button'&&x.props.children===t)
 const tick=async()=>{await new Promise(r=>setImmediate(r));render()}
 render();if(deferHistory){historyPending.shift()();}await tick()
 return {button,render,calls,pointerCalls,firstRelease,secondRelease,refreshes:()=>refreshes,status:()=>status,historyPending,tick,walk:()=>walk(tree),replaceStatus:v=>{status=v}}
}

test('actual admin panel review and register preserve scope, retry exact intent, and never enable public launch',async()=>{
 const {button,render,calls,refreshes,status}=await registrationHarness()
 assert.equal(button('Зарегистрировать версию').props.disabled,true);assert.equal(button('Опубликовать для посетителей').props.disabled,true)
 await button('Подтвердить сохранённую ревизию').props.onClick();render()
 assert.equal(button('Зарегистрировать версию').props.disabled,false)
 await button('Зарегистрировать версию').props.onClick();render()
 assert.equal(refreshes(),0)
 await button('Зарегистрировать версию').props.onClick();render()
 assert.deepEqual(calls[0],calls[1]);assert.equal(status().activeRevision,1);assert.equal(refreshes(),1)
 assert.equal(button('Опубликовать для посетителей').props.disabled,true)
 assert.equal(button('Зарегистрировать версию').props.disabled,true)
})
test('register receipt must match the exact reviewed template version',async()=>{
 const {button,render,refreshes}=await registrationHarness({mode:'direct',responsePatch:{templateVersion:'incorrect'}})
 await button('Подтвердить сохранённую ревизию').props.onClick();render()
 await button('Зарегистрировать версию').props.onClick();render()
 assert.equal(refreshes(),0)
 assert.equal(button('Зарегистрировать версию').props.disabled,false)
})
test('a lost register response is confirmed only by matching template and non-admission from history',async()=>{
 for(const historyPatch of [{templateVersion:'incorrect'},{admitted:true},{}]){
  const {button,render,refreshes,calls}=await registrationHarness({mode:'lost',historyPatch})
  await button('Подтвердить сохранённую ревизию').props.onClick();render()
  await button('Зарегистрировать версию').props.onClick();render()
  assert.equal(refreshes(),0)
  await button('Обновить состояние').props.onClick();render()
  const exact=Object.keys(historyPatch).length===0
  assert.equal(refreshes(),exact?1:0)
  assert.equal(button('Зарегистрировать версию').props.disabled,exact)
  assert.equal(calls.length,1)
 }
})
test('registered runtime preview sends only exact active selection and discards stale language responses',async()=>{
 const entry={slug:'fresh_fixture',releaseId:randomUUID(),activeRevision:2,sessionId:'module_fresh_fixture_v1',templateVersion:'fixture-v1'}
 let slots=[],index=0,tree,calls=[],resolvers=[]
 const useState=initial=>{const i=index++;if(!(i in slots))slots[i]=initial;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v]}
 const useRef=initial=>{const i=index++;if(!(i in slots))slots[i]={current:initial};return slots[i]}
 const jsx=(type,props)=>({type,props:props||{}})
 const modules={react:{useRef,useState},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'./release-actions':{previewRegisteredStudioScenario:q=>{calls.push(q);return new Promise(resolve=>resolvers.push(resolve))}}}
 const compiled=ts.transpileModule(read('app/admin/my-coach/scenarios/dynamic-runtime-preview.jsx'),{fileName:'preview.jsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS}}).outputText
 const exports={},mod={exports};new Function('require','module','exports',compiled)(id=>modules[id],mod,exports)
 const render=()=>{index=0;tree=mod.exports.default({entry})}
 const walk=(node,out=[])=>{if(Array.isArray(node)){for(const x of node)walk(x,out)}else if(node&&typeof node==='object'){out.push(node);walk(node.props?.children,out)}return out}
 const find=type=>walk(tree).find(x=>x.type===type)
 const result=(input,question)=>({...input,admitted:false,durationSeconds:1200,stages:[{id:'situation',label:'S',questions:[{id:'q',question}]}]})
 render();const russian=find('button').props.onClick();render()
 find('select').props.onChange({target:{value:'en'}});render()
 const english=find('button').props.onClick();render()
 assert.deepEqual(calls,[{...entry,locale:'ru'},{...entry,locale:'en'}])
 resolvers[0](result(calls[0],'Old Russian'));await russian;render()
 assert.equal(find('li'),undefined)
 resolvers[1](result(calls[1],'English question'));await english;render()
 assert.equal(find('li').props.children,'English question')
 const stale=find('button').props.onClick();render()
 resolvers[2](result({...calls[2],activeRevision:1},'Stale question'));await stale;render()
 assert.equal(find('li'),undefined)
 const tarot=find('button').props.onClick()
 const response=result(calls[3],'Choose a card')
 response.stages[0].questions[0].interaction='tarot-selection-v1'
 resolvers[3](response);await tarot;render()
 assert.equal(find('li').props.children,'Tarot card selection — Choose a card')
})

test('late refresh cannot restore superseded release history or override a newer action',async()=>{
 const h=await registrationHarness({mode:'direct',deferHistory:true})
 const older=h.button('Обновить состояние').props.onClick()
 const prior=h.status()
 const active={...prior,activeRevision:2,activeReleaseId:randomUUID(),active:{sessionId:'module_current_v2',templateVersion:'fixture-v2',admitted:false}}
 h.replaceStatus(active)
 const newer=h.button('Обновить состояние').props.onClick()
 h.historyPending.pop()();await newer;h.render()
 const shown=()=>h.walk().some(x=>x.type==='p'&&JSON.stringify(x.props.children).includes('module_current_v2'))
 assert.equal(shown(),true)
 h.historyPending.shift()();await older;h.render()
 assert.equal(shown(),true,'old refresh must not displace a newer active pointer')
 h.replaceStatus({...active,activeRevision:3,active:{...active.active,sessionId:'module_current_v3'}})
 const beforeAction=h.button('Обновить состояние').props.onClick()
 await h.button('Подтвердить сохранённую ревизию').props.onClick();h.render()
 h.historyPending.shift()();await beforeAction;h.render()
 // The old refresh is obsolete as soon as an explicit operation starts.
 assert.equal(h.button('Зарегистрировать версию').props.disabled,false)
 assert.equal(shown(),true,'refresh started before an explicit operation must not overwrite the operation scope')
})

test('lost rollback and unpublish receipts retry exactly once after history changed the available actions',async()=>{
 for(const mode of ['rollback','unpublish']){
  const h=await registrationHarness({pointerMode:mode})
  await h.button(mode==='rollback'?'Переключить':'Снять с регистрации').props.onClick();h.render()
  assert.equal(h.status().activeRevision,3);assert.equal(h.refreshes(),0)
  await h.button('Обновить состояние').props.onClick();h.render()
  assert.ok(h.button('Повторить подтверждение операции'));assert.equal(h.button('Подтвердить сохранённую ревизию').props.disabled,true)
  if(mode==='unpublish')assert.equal(h.button('Снять с регистрации'),undefined)
  await h.button('Повторить подтверждение операции').props.onClick();h.render()
  assert.equal(h.pointerCalls.length,2);assert.deepEqual(h.pointerCalls[0],h.pointerCalls[1]);assert.equal(h.refreshes(),1)
  assert.equal(h.status().activeRevision,3);assert.equal(h.button('Повторить подтверждение операции'),undefined)
  assert.equal(h.button('Опубликовать для посетителей').props.disabled,true)
 }
})
test('a pointer receipt for another slug or an admitted result cannot close the pending action',async()=>{
 for(const patch of [{slug:'another_scenario'},{admitted:true},{activeRevision:4}]){
  const h=await registrationHarness({pointerMode:'rollback',pointerPatch:patch})
  await h.button('Переключить').props.onClick();h.render()
  await h.button('Обновить состояние').props.onClick();h.render()
  await h.button('Повторить подтверждение операции').props.onClick();h.render()
  assert.equal(h.refreshes(),0);assert.ok(h.button('Повторить подтверждение операции'))
  await h.button('Повторить подтверждение операции').props.onClick();h.render()
  assert.equal(h.refreshes(),1);assert.equal(h.pointerCalls.length,3);assert.equal(h.button('Повторить подтверждение операции'),undefined)
 }
})
test('closing pending pointer confirmation reads current history without making a new write',async()=>{
 const h=await registrationHarness({pointerMode:'unpublish'})
 await h.button('Снять с регистрации').props.onClick();h.render()
 await h.button('Закрыть ожидание подтверждения').props.onClick();await h.tick()
 assert.equal(h.pointerCalls.length,1);assert.equal(h.status().activeRevision,3);assert.equal(h.refreshes(),0)
 assert.equal(h.button('Повторить подтверждение операции'),undefined);assert.equal(h.button('Снять с регистрации'),undefined)
})

import * as studioDraft from '../lib/coaching/studio-standard-draft.mjs'
test('scenario editor retries the previous authorized save and keeps later edits as draft',async()=>{
 const loc=x=>({ru:'RU '+x,en:'EN '+x,es:'ES '+x})
 const source={slug:'fresh_receipt_fixture',edition:1,published:false,title:loc('Original'),description:loc('Description'),stages:['situation','method','insight','support','integration'].map(id=>({id,label:loc(id),fields:[{key:id,label:loc(id),question:loc('Question '+id)}]}))}
 const id=randomUUID(),initial=[{id,revision:1,source}],slots=[],calls=[]
 let index=0,tree
 const useState=initial=>{const i=index++;if(!(i in slots))slots[i]=initial;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v]}
 const useRef=initial=>{const i=index++;if(!(i in slots))slots[i]={current:initial};return slots[i]}
 const jsx=(type,props)=>({type,props:props||{}})
 const modules={react:{useState,useRef,lazy:()=>{return 'schema-form'}},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'@/lib/coaching/studio-standard-draft.mjs':studioDraft,
 './actions':{saveSource:async(id,revision,source)=>{calls.push({id,revision,source:structuredClone(source)});if(calls.length===1)throw Error('save response lost');return {revision:revision+1}},checkScenarioRelease:async()=>assert.fail('no public review')},
 './dynamic-release-panel':{default:'dynamic-panel'},'../coaches/studio.module.css':{default:{}}}
 const compiled=ts.transpileModule(read('app/admin/my-coach/scenarios/editor.jsx'),{fileName:'editor.jsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS}}).outputText
 const exp={},mod={exports:exp};new Function('require','module','exports','crypto','window',compiled)(name=>modules[name],mod,exp,{randomUUID},{confirm:()=>true})
 const render=()=>{index=0;tree=mod.exports.default({rows:[],heads:[],initial,coaches:[],dynamicReleaseEnabled:true})}
 const walk=(node,out=[])=>{if(Array.isArray(node)){for(const child of node)walk(child,out)}else if(node&&typeof node==='object'){out.push(node);walk(node.props?.children,out)}return out}
 const button=label=>walk(tree).find(x=>x.type==='button'&&x.props.children===label)
 const title=()=>walk(tree).find(x=>x.type==='input'&&x.props.maxLength===160&&String(x.props.value).startsWith('RU Original')||x.type==='input'&&x.props.maxLength===160&&x.props.value==='RU Later')
 const status=()=>walk(tree).find(x=>x.type==='p'&&x.props.role==='status')
 render();walk(tree).find(x=>x.type==='button'&&Array.isArray(x.props.children)&&x.props.children.includes(source.title.ru)).props.onClick();render()
 await button('Сохранить черновик').props.onClick();await new Promise(r=>setImmediate(r));render()
 assert.equal(calls.length,1);assert.ok(title())
 title().props.onChange({target:{value:'RU Later'}});render()
 assert.equal(button('Сохранить черновик').props.disabled,true)
 assert.equal(button('Проверить все переводы в одной форме').props.disabled,true)
 assert.equal(walk(tree).some(x=>x.type==='dynamic-panel'),false)
 button('Сохранить черновик').props.onClick();await new Promise(r=>setImmediate(r));assert.equal(calls.length,1)
 button('Повторить предыдущее сохранение').props.onClick();await new Promise(r=>setImmediate(r));render()
 assert.deepEqual(calls[0],calls[1]);assert.equal(title().props.value,'RU Later')
 assert.match(status().props.children,/Новые изменения не сохранены/)
 assert.equal(walk(tree).some(x=>x.type==='dynamic-panel'),false)
 button('Сохранить черновик').props.onClick();await new Promise(r=>setImmediate(r));render()
 assert.equal(calls[2].revision,2);assert.equal(calls[2].source.title.ru,'RU Later')
 assert.match(status().props.children,/Ревизия 3/)
 assert.equal(walk(tree).some(x=>x.type==='dynamic-panel'),true)
})

test('uncertain registration blocks competing release actions and retries original identity',async()=>{
 const h=await registrationHarness({mode:'retry',pointerMode:'rollback'})
 await h.button('Подтвердить сохранённую ревизию').props.onClick();h.render()
 await h.button('Зарегистрировать версию').props.onClick();h.render()
 assert.equal(h.calls.length,1);assert.equal(h.refreshes(),0)
 for(const label of ['Подтвердить сохранённую ревизию','Переключить','Снять с регистрации']){
  const button=h.button(label)
  assert.equal(button.props.disabled,true,label)
  await button.props.onClick();h.render()
 }
 assert.equal(h.pointerCalls.length,0)
 await h.button('Зарегистрировать версию').props.onClick();h.render()
 assert.equal(h.calls.length,2);assert.deepEqual(h.calls[0],h.calls[1])
 assert.equal(h.refreshes(),1);assert.equal(h.status().activeRevision,3)
 assert.equal(h.button('Опубликовать для посетителей').props.disabled,true)
})
test('closing uncertain registration does not issue any new mutation',async()=>{
 const h=await registrationHarness({mode:'retry',pointerMode:'rollback'})
 await h.button('Подтвердить сохранённую ревизию').props.onClick();h.render()
 await h.button('Зарегистрировать версию').props.onClick();h.render()
 await h.button('Закрыть ожидание регистрации').props.onClick();await h.tick()
 assert.equal(h.calls.length,1);assert.equal(h.pointerCalls.length,0)
 assert.equal(h.button('Зарегистрировать версию').props.disabled,true)
 assert.equal(h.button('Подтвердить сохранённую ревизию').props.disabled,false)
})
test('failed history read does not make exact pending registration retry unavailable',async()=>{
 const h=await registrationHarness({mode:'retry'})
 await h.button('Подтвердить сохранённую ревизию').props.onClick();h.render()
 await h.button('Зарегистрировать версию').props.onClick();h.render()
 h.replaceStatus({...h.status(),error:'temporary history outage'})
 await h.button('Обновить состояние').props.onClick();h.render()
 assert.equal(h.button('Зарегистрировать версию'),undefined)
 await h.button('Повторить подтверждение регистрации').props.onClick();h.render()
 assert.deepEqual(h.calls[0],h.calls[1]);assert.equal(h.refreshes(),1)
 assert.equal(h.button('Повторить подтверждение регистрации'),undefined)
})
