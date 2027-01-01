import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {nativeRuntimeScenarioSpec,nativeRehearsalProtocolSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {findNativeSessionCheckpoint,nativeLegacyExpressRecoverySpec} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS,resolveExpressScenarioRelease,FRESH_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const select=source.slice(source.indexOf('  const legacyExpressSpec='),source.indexOf('  const previousFor='))
const selectPrior=new Function('preferredSpec','program','selectedTopic','locale','relaxPreferences','personaId','EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS','resolveExpressScenarioRelease','nativeRuntimeScenarioSpec','nativeLegacyExpressRecoverySpec','const selectedEdition=null;'+select+';return {legacyExpressSpec,previousSpec,olderSpecs}')
const uid='test-owner'
const actual=(personaId,locale)=>{
 const preferred=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true,scenarioReleaseId:FRESH_EXPRESS_SCENARIO_RELEASE})
 const {legacyExpressSpec,previousSpec,olderSpecs}=selectPrior(preferred,'anti-stress','anti_stress_mini',locale,true,personaId,EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS,resolveExpressScenarioRelease,nativeRuntimeScenarioSpec,nativeLegacyExpressRecoverySpec)
 return {preferred,legacyExpressSpec,previousSpec,olderSpecs}
}
for(const personaId of ['dion','carmen','cleopatra','mira','max','harry','caesar'])for(const locale of ['ru','en'])test(personaId+' '+locale+' verifies history without borrowing another protocol',async()=>{
 const {preferred,legacyExpressSpec,previousSpec,olderSpecs}=actual(personaId,locale);let n=0
 if(['dion','carmen','cleopatra'].includes(personaId)){
   assert.equal(legacyExpressSpec,null)
   const old=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
   assert.equal(old.coachId,undefined)
   await assert.rejects(findNativeSessionCheckpoint({accountId:uid,spec:preferred,previousSpec:old,fetcher:async()=>{throw Error('unexpected read')}}),/RELAX_RESUME_SCOPE/)
 }else assert.equal(legacyExpressSpec?.coachId,personaId)
 const result=await findNativeSessionCheckpoint({accountId:uid,spec:preferred,previousSpec,olderSpecs,fetcher:async()=>{n++;return {entries:[],nextCursor:null}}})
 assert.equal(result.kind,'new');assert.equal(n,1)
 await assert.rejects(findNativeSessionCheckpoint({accountId:uid,spec:preferred,previousSpec,olderSpecs,fetcher:async()=>({entries:[],nextCursor:'invalid'})}),/RELAX_RESUME_CURSOR/)
})
