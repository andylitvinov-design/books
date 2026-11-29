import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import * as jsxRuntime from 'react/jsx-runtime'
import ts from 'typescript'
import {coachCourseTitle} from '../lib/coaching/course-catalog.mjs'
import {TELEGRAM_SERVICE_OPTIONS,telegramServiceOption,telegramServiceOptionStart,telegramServiceOptionRequestUrl,telegramServiceOptionDirectBotUrl} from '../lib/assist/telegram-service-options.mjs'
import {v3ServiceStart,v3ServiceTitle,v3Context,v3ServiceCopy} from '../lib/crm/telegram-ai-diagnostic-v3.mjs'
const src=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
function loadOfferCards(){
 const source=src('components/services-three-visible-options.tsx')
 const compiled=ts.transpileModule(source,{fileName:'services-three-visible-options.tsx',
  compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 const exports={}
 const dependencies=new Map([
  ['react/jsx-runtime',jsxRuntime],['next/image',{default:'img'}],
  ['./services-three-visible-options.module.css',{default:{}}],
  ['@/components/services-card-actions',{ServicesCardActions:'services-card-actions'}],
  ['../lib/coaching/course-catalog.mjs',{coachCourseTitle}],
  ['@/lib/assist/telegram-service-options.mjs',{telegramServiceOptionDirectBotUrl}]
 ])
 runInNewContext(compiled,{exports,require(id){
  assert.ok(dependencies.has(id),'unrecognized Services import '+id)
  return dependencies.get(id)
 }})
 return exports.ServicesThreeVisibleOptions
}
test('all 33 published Services offers use exact signed Telegram RU/EN/ES titles; two historic course links still work',()=>{
 const offerCards=loadOfferCards()
 const groups=['reiki','browse','reading','consultation','services','business','video','courses','coach','magical','homeopathy']
 const published=new Map()
 for(const group of groups){
  for(const locale of ['ru','en','es']){
   const cards=offerCards({id:group,locale}).props.children
   assert.equal(cards.length,3,group+' must publish exactly three offers')
   for(const card of cards){
    const id=group+'_'+card.key
    const actions=card.props.children.find(child=>child.type==='services-card-actions')
    const heading=card.props.children.flatMap(child=>child.props.children||[]).find(child=>child.type==='h3')
    const labels=published.get(id)||{}
    assert.ok(actions, id+' has a real service action')
    assert.equal(heading?.props.children,actions.props.title,id+': visible title matches signed action context')
    const direct=telegramServiceOptionDirectBotUrl(id,locale)
    if(direct)assert.equal(actions.props.telegramUrl,direct,id+': rendered bot destination')
    assert.equal(Object.hasOwn(labels,locale),false,'duplicate published offer '+id+':'+locale)
    labels[locale]=actions.props.title
    published.set(id,labels)
   }
  }
 }
 assert.deepEqual(published.get('courses_opora'),{ru:'Антистресс: ключевые навыки',en:'Anti-Stress: Key Skills',es:'Antiestrés: habilidades clave'})
 assert.equal(published.size,33,'published eleven groups each have three real offers');
 assert.equal(Object.keys(TELEGRAM_SERVICE_OPTIONS).length,37,'two review offers and two older course links remain valid');
 assert.deepEqual(Object.keys(TELEGRAM_SERVICE_OPTIONS).filter(id=>!published.has(id)).sort(),
  ['courses_practitioner','courses_yggdrasil','personal_express_review','personal_extended_review']);
 for(const [id,titles] of published){
  assert.ok(Object.hasOwn(TELEGRAM_SERVICE_OPTIONS,id),'missing signed Telegram offer '+id);
  for(const locale of ['ru','en','es'])
   assert.equal(TELEGRAM_SERVICE_OPTIONS[id].titles[locale],titles[locale],id+':'+locale);
 }
 for(const [id,row] of Object.entries(TELEGRAM_SERVICE_OPTIONS)){
  for(const locale of ['ru','en','es']){
   const offer=telegramServiceOption(id,locale);
   assert.equal(offer.title,row.titles[locale]);
   assert.equal(offer.service,row.service);
   const deep='/start hhitem_'+id+'_'+locale;
   const botEnabled=!row.channels||row.channels.includes('telegram_bot');
   assert.deepEqual(telegramServiceOptionStart(deep),botEnabled?{service:row.service,locale,offerId:id}:null);
   assert.deepEqual(v3ServiceStart(deep),botEnabled?{service:row.service,locale,offerId:id}:null);
   assert.equal(v3ServiceTitle(row.service,locale,id),offer.title);
   assert.equal(v3ServiceCopy(locale,row.service,id).title,offer.title);
   assert.equal(telegramServiceOptionRequestUrl(id,locale),botEnabled
    ?'/api/public/telegram-option-entry?offer='+id+'&locale='+locale:null);
   assert.equal(telegramServiceOptionDirectBotUrl(id,locale),botEnabled
    ?'https://t.me/holistichouse_bot?start=hhitem_'+id+'_'+locale:null);
   assert.ok(deep.length<64);
  }
 }
})
test('unsigned arbitrary text, forged option, category override and missing consent fail closed',()=>{
 for(const code of ['/start hhitem_unknown_ru','/start hhitem_reiki_remote_ru extra',
  '/start hhitem_reiki_remote_ru?x=private','/start hhitem_reiki_remote_es_extra'])
  assert.equal(telegramServiceOptionStart(code),null)
 assert.equal(telegramServiceOption('reiki_remote','fr'),null)
 assert.equal(telegramServiceOption('unknown','ru'),null)
 assert.equal(telegramServiceOptionDirectBotUrl('unknown','ru'),null)
 assert.equal(telegramServiceOptionDirectBotUrl('consultation_express','xx'),null)
 assert.equal(v3Context({turns:[],serviceRequest:'reiki',offerId:'services_business'}).offerId,undefined)
 assert.equal(v3Context({turns:[],serviceRequest:'reiki',offerId:'reiki_remote'}).offerId,'reiki_remote')
 const route=src('app/api/public/telegram-option-entry/route.js')
 assert.match(route,/telegramPublicDiagnosticReady\(env\)/)
 assert.match(route,/channelTransportReady\('telegram',env\)&&v3ServiceIntakeReady\(env\)/)
 assert.match(route,/if\(!offer\)return reject\(\)/)
 assert.match(src('components/services-three-visible-options.tsx'),/telegramUrl=\{telegramServiceOptionDirectBotUrl\(/)
 assert.doesNotMatch(src('components/services-three-visible-options.tsx'),
   /telegramUrl=\{"\/api\/public\/telegram-option-entry/)
 assert.match(src('components/services-card-actions.tsx'),/telegramUrl=\{telegramUrl\}/)
 assert.match(src('lib/crm/telegram-v3-service-finalizer.js'),/v3ServiceTitle\(ctx.serviceRequest,row.locale,ctx.offerId\)/)
})
