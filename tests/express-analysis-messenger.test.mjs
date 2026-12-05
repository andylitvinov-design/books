import test from 'node:test'
import assert from 'node:assert/strict'
import {ANALYSIS_WA_CONSENT,analysisWaConsentLocale,analysisWaConsentUrl,analysisDrawingReference,analysisWaContinuationEnabled} from '../lib/coaching/express-analysis-messenger.mjs'
import {whatsappIntakeEvent} from '../lib/crm/whatsapp-intake.mjs'
test('explicit messenger consent bypasses only the repeated questionnaire, never STOP',()=>{
 for(const lang of ['ru','en','es']){
  const value=ANALYSIS_WA_CONSENT[lang]
  assert.equal(analysisWaConsentLocale(value),lang)
  assert.equal(new URL(analysisWaConsentUrl(lang,'14376066502')).searchParams.get('text'),value)
  assert.equal(analysisWaConsentLocale(value.split(' — ')[0]),null)
  assert.equal(analysisWaConsentLocale(value+' extra'),null)
  assert.equal(analysisWaConsentLocale(analysisWaConsentUrl(lang,'14376066502')),null)
  const next=whatsappIntakeEvent(null,{rawText:value,expressAnalysisConsentAllowed:true})
  assert.equal(next.stage,'done');assert.equal(next.consent,true);assert.equal(next.locale,lang)
  assert.equal(next.reply,null);assert.equal(next.serviceKey,null)
  assert.notEqual(whatsappIntakeEvent(null,{rawText:value}).consent,true)
  assert.notEqual(whatsappIntakeEvent({stage:'stopped',locale:lang},{rawText:value,expressAnalysisConsentAllowed:true}).consent,true)
  assert.notEqual(whatsappIntakeEvent(null,{rawText:value,photoFileId:'123456789012',expressAnalysisConsentAllowed:true}).consent,true)
 }
 assert.equal(analysisWaConsentUrl('ru','bad'),null)
 assert.equal(analysisDrawingReference('Drawing HH-ABCDEF123456'),'HH-ABCDEF123456')
 assert.equal(analysisDrawingReference('HH-ABCDEF123456 HH-123456ABCDEF'),null)
})
test('only approved public non-pilot delivery can enable the new consent',()=>{
 const env=Object.fromEntries(['HH_MY_COACH_EXPRESS_ANALYSIS_SUBMISSION_ENABLED','HH_MY_COACH_EXPRESS_ANALYSIS_WHATSAPP_ENABLED','HH_CRM_WA_ACCOUNT_LINK_PUBLIC_ENABLED','HH_CRM_MSG_PRODUCTION_APPROVED','HH_CRM_WA_DIAGNOSTIC_ENABLED','HH_CRM_WA_DIAGNOSTIC_PUBLIC_ENABLED','HH_CRM_MSG_WHATSAPP_ENABLED'].map(key=>[key,'true']))
 assert.equal(analysisWaContinuationEnabled(env),true)
 for(const key of Object.keys(env))assert.equal(analysisWaContinuationEnabled({...env,[key]:'false'}),false)
 for(const key of ['HH_CRM_WA_ACCOUNT_LINK_PILOT_ENABLED','HH_CRM_MSG_WHATSAPP_PILOT_ENABLED'])assert.equal(analysisWaContinuationEnabled({...env,[key]:'true'}),false)
})

test('Express consent cannot replace an active service, completed or stopped session',()=>{
 for(const locale of ['ru','en','es']){
  const event={rawText:ANALYSIS_WA_CONSENT[locale],expressAnalysisConsentAllowed:true}
  assert.equal(whatsappIntakeEvent(null,event).stage,'done')
  assert.equal(whatsappIntakeEvent({stage:'consent',locale},event).stage,'done')
  for(const stage of ['focus','photo','question','drawing','done','stopped'])
   assert.equal(whatsappIntakeEvent({stage,locale,consentAt:'2026-12-05T00:00:00Z'},event).handled,false)
  assert.equal(whatsappIntakeEvent({stage:'consent',locale,serviceKey:'coaching'},event).handled,false)
  assert.equal(whatsappIntakeEvent(null,{...event,expressAnalysisConsentAllowed:false}).handled,false)
 }
})

test('SQL proposal preserves literal PL/pgSQL delimiters and exact hash predicates',async()=>{
 const {readFileSync}=await import('node:fs')
 const sql=readFileSync(new URL('../sql/express-analysis-whatsapp-crm-proposed.sql',import.meta.url),'utf8')
 assert.equal((sql.match(/\$\$/g)||[]).length,6)
 assert.doesNotMatch(sql,/^\$;$/m)
 assert.doesNotMatch(sql,/\bas \$$/m)
 assert.ok(sql.includes("p_business_hash !~ '^[a-f0-9]{64}$' or p_peer_hash !~ '^[a-f0-9]{64}$'"))
})
