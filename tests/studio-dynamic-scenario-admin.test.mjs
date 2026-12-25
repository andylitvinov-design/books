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
test('actual admin panel review and register preserve scope, retry exact intent, and never enable public launch',async()=>{
 const sourceId=randomUUID(),slug='fresh_fixture',revision=1,sessionId='module_fresh_fixture_v1'
 let slots=[],effects=[],index=0,started=false,tree,status={sourceId,revision,slug,activeReleaseId:null,activeRevision:0,releases:[],active:null},calls=[],reviewId=null,failOnce=true,refreshes=0
 const useState=initial=>{const i=index++;if(!(i in slots))slots[i]=initial;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v]}
 const useRef=initial=>{const i=index++;if(!(i in slots))slots[i]={current:initial};return slots[i]}
 const useEffect=f=>{index++;if(!started)effects.push(f)}
 const jsx=(type,props)=>({type,props:props||{}})
 const actions={studioScenarioHistory:async input=>status,reviewStudioDynamicScenario:async input=>{reviewId=input.reviewId;return {...input,sessionId,templateVersion:'fixture-v1'}},
 registerStudioDynamicScenario:async input=>{calls.push(input);assert.equal(input.reviewId,reviewId);if(failOnce){failOnce=false;throw Error('interrupted')}
  status={...status,activeReleaseId:input.releaseId,activeRevision:1,releases:[{releaseId:input.releaseId,revision,sessionId,templateVersion:'fixture-v1'}],active:{sessionId,templateVersion:'fixture-v1',admitted:false}}
  return {releaseId:input.releaseId,sourceId,revision,activeRevision:1,sessionId,admitted:false}},
 changeStudioDynamicScenario:async()=>assert.fail('not requested')}
 const modules={'next/navigation':{useRouter:()=>({refresh:()=>{refreshes++}})},react:{useState,useRef,useEffect},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'./release-actions':actions,'../coaches/studio.module.css':{default:{}}}
 const compiled=ts.transpileModule(read('app/admin/my-coach/scenarios/dynamic-release-panel.jsx'),{fileName:'panel.jsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS}}).outputText
 const exports={},mod={exports};new Function('require','module','exports','crypto','window',compiled)(id=>modules[id],mod,exports,{randomUUID},{confirm:()=>true})
 const render=()=>{index=0;tree=mod.exports.default({sourceId,revision,slug});if(!started){started=true;for(const f of effects)f()}}
 const walk=(node,out=[])=>{if(Array.isArray(node)){for(const x of node)walk(x,out)}else if(node&&typeof node==='object'){out.push(node);walk(node.props?.children,out)}return out}
 const button=t=>walk(tree).find(x=>x.type==='button'&&x.props.children===t)
 const tick=async()=>{await new Promise(r=>setImmediate(r));render()}
 render();await tick()
 assert.equal(button('Зарегистрировать версию').props.disabled,true);assert.equal(button('Опубликовать для посетителей').props.disabled,true)
 await button('Подтвердить сохранённую ревизию').props.onClick();render()
 assert.equal(button('Зарегистрировать версию').props.disabled,false)
 await button('Зарегистрировать версию').props.onClick();render()
 assert.equal(refreshes,0)
 await button('Зарегистрировать версию').props.onClick();render()
 assert.deepEqual(calls[0],calls[1]);assert.equal(status.activeRevision,1);assert.equal(refreshes,1)
 assert.equal(button('Опубликовать для посетителей').props.disabled,true)
 assert.equal(button('Зарегистрировать версию').props.disabled,true)
})
