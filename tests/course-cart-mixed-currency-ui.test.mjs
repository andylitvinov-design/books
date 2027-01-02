import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const source=readFileSync(new URL('../components/commerce/course-cart-payment.tsx',import.meta.url),'utf8')
const compiled=ts.transpileModule(source,{fileName:'cart.tsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS}}).outputText
function harness(locale){
 let slots=[],index=0,tree,ids=['coach-business','personal-boundaries-v1'],quoteCalls=0,fetchCalls=0
 const offers={
  'coach-business':{id:'coach-business',title:'Business fixture',amountMinor:10000,currency:'EUR'},
  'personal-boundaries-v1':{id:'personal-boundaries-v1',title:'Boundaries fixture',amountMinor:2000,currency:'USD'}
 }
 const useState=initial=>{const i=index++;if(!(i in slots))slots[i]=i===6?[{id:'synthetic-order',status:'awaiting_payment',currency:'EUR',totalMinor:10000,items:[{id:'coach-business',amountMinor:10000}]}]:i===7?true:initial;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v]}
 const useRef=initial=>{const i=index++;if(!(i in slots))slots[i]={current:initial};return slots[i]}
 const jsx=(type,props)=>({type,props:props||{}})
 const modules={react:{useState,useRef,useEffect:()=>{}},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'next/link':{default:'a'},'lucide-react':{CreditCard:'icon',Trash2:'icon'},'@/lib/commerce/catalog':{formatServiceAmount:n=>'EUR '+(n/100)},'@/lib/commerce/course-cart.mjs':{courseOffer:id=>offers[id]??null,quoteCourseCart:selected=>{quoteCalls++;assert.equal(new Set(selected.map(id=>offers[id].currency)).size,1);return {totalMinor:selected.reduce((sum,id)=>sum+offers[id].amountMinor,0)}}},'./personal-cart.module.css':{default:{}}}
 const exports={},mod={exports};new Function('require','module','exports','fetch',compiled)(id=>modules[id],mod,exports,()=>{fetchCalls++;throw Error('unexpected request')})
 const render=()=>{index=0;tree=mod.exports.CourseCartPayment({locale,ids,remove:id=>{ids=ids.filter(x=>x!==id)},enabled:true,ordersEnabled:true,mixed:false})}
 const walk=(node,out=[])=>{if(Array.isArray(node)){for(const x of node)walk(x,out)}else if(node&&typeof node==='object'){out.push(node);walk(node.props?.children,out)}return out}
 const nodes=()=>walk(tree)
 return {render,nodes,quoteCalls:()=>quoteCalls,fetchCalls:()=>fetchCalls}
}
test('different currencies preserve editable item rows and order history, never quote or submit one mixed cart',()=>{
 for(const locale of ['ru','en','es']){
  const h=harness(locale);h.render()
  assert.equal(h.quoteCalls(),0)
  const remove=h.nodes().filter(x=>x.type==='button'&&x.props['aria-label']?.includes('fixture'))
  assert.equal(remove.length,2)
  assert.ok(remove.every(x=>!x.props.disabled))
  assert.ok(h.nodes().some(x=>x.type==='code'&&x.props.children==='synthetic-order'))
  assert.equal(h.nodes().some(x=>x.type==='input'&&x.props.type==='checkbox'),false)
  remove[1].props.onClick();h.render()
  assert.equal(h.quoteCalls(),1)
  assert.equal(h.nodes().filter(x=>x.type==='button'&&x.props['aria-label']?.includes('fixture')).length,1)
  assert.ok(h.nodes().some(x=>x.type==='input'&&x.props.type==='checkbox'))
  assert.equal(h.fetchCalls(),0)
 }
})
