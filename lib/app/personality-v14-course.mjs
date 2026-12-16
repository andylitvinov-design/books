import {v14LocalePins,V14_LOCALIZED_IDS} from '../../data/assessments/v14-localized-pins.mjs'
import {V14_REUSED_RU_EDITIONS,V14_REUSED_RU_IDS} from '../../data/assessments/v14-reused-russian-editions.mjs'
import {canonicalJSON} from '../assessments/contracts.js'
import {CURRENT_STATE_EN_V2,CURRENT_STATE_RU_V2} from '../../data/assessments/current-state-v2.js'
import {NATIVE_COURSE_COMPLETION_DEFINITIONS,NATIVE_COURSE_COMPLETION_IDS,NATIVE_COURSE_COMPLETION_PINS} from '../../data/assessments/native-course-completion-v1.mjs'
// V14.1 working document §16.1–16.9, owner alignment 2026-12-08.
 // V14.2 retains both packages; B is voluntary/contextual, X once.
 // V13 immutable slot IDs and exact pins are retained, including CDC's move to L16.
import {PERSONALITY_ASSESSMENT_V13_MODULES as oldModules,PERSONALITY_ASSESSMENT_V13_SLOTS as oldSlots} from './personality-assessment-v13.mjs'
import {PERSONALITY_STAR_AXES as axes} from './personality-star.mjs'
export const V14_COURSE_VERSION='personality-assessment-v14.1'
export const V14_COURSE_PLAN=Object.freeze([[["ipip-via-r-zest-4"],["phq-9","gad-7","hh-current-state"]],[["brs"],["k6","cbi-personal","brcs"]],[["ders-16"],["erq","ipip-attending-to-emotions-10"]],[["brief-maia-2"],["cdc-healthy-days-symptoms"]],[["ipip-via-r-teamwork-4"],["mspss","three-item-loneliness"]],[["ipip-neo120-a1-trust-4"],["ecr-rs","csi-4"]],[["ipip-empathic-concern-10"],["ipip-responsive-distress-10","iri-28"]],[["ipip-neo120-e3-assertiveness-4"],["ipip-ipc-32","icq-15"]],[["rses-10"],["scs-sf","sccs-12"]],[["mini-ipip-20","ipip-via-r-curiosity-4","ipip-via-r-creativity-4"],["ipip-via-r-judgment-4"]],[["ipip-locus-of-control-internality-10"],["saps","bpnsfs-24"]],[["mlq"],["pvq-21","vq-10"]],[["ipip-aspect-industriousness-10","gse-10"],["bscs-13"]],[["ipip-optimism-10","ipip-via-r-perseverance-4","ipip-neo120-c4-achievement-striving-4"],["flourishing-scale"]],[["ipip-neo120-c5-self-discipline-4","ipip-neo120-c3-dutifulness-4","ipip-neo120-c6-cautiousness-4","ipip-aspect-orderliness-10"],["cbi-work","cbi-client","cfpb-financial-wellbeing-5"]],[["psy-flex-6","ipip-via-r-love-of-learning-4"],["swls","cdc-hrqol-4"]]].map(row=>Object.freeze(row.map(keys=>Object.freeze(keys)))))
const names={"ipip-via-r-zest-4":"IPIP VIA-R Zest","brcs":"BRCS","ipip-via-r-teamwork-4":"IPIP VIA-R Teamwork","ipip-neo120-a1-trust-4":"IPIP-NEO A1 Trust","ipip-neo120-e3-assertiveness-4":"IPIP-NEO E3 Assertiveness","ipip-via-r-curiosity-4":"IPIP VIA-R Curiosity","ipip-via-r-creativity-4":"IPIP VIA-R Creativity","ipip-via-r-judgment-4":"IPIP VIA-R Judgment","ipip-via-r-perseverance-4":"IPIP VIA-R Perseverance","ipip-neo120-c4-achievement-striving-4":"IPIP-NEO C4 Achievement Striving","ipip-neo120-c5-self-discipline-4":"IPIP-NEO C5 Self-Discipline","ipip-neo120-c3-dutifulness-4":"IPIP-NEO C3 Dutifulness","ipip-neo120-c6-cautiousness-4":"IPIP-NEO C6 Cautiousness","ipip-via-r-love-of-learning-4":"IPIP VIA-R Love of Learning"}
const extra=[["cdc-healthy-days-symptoms","CDC Healthy Days Symptoms",5,1.5,2,"Дни боли, недостатка сна, энергии, печали и тревоги","Days of pain, insufficient sleep, energy, sadness and anxiety","Días de dolor, falta de sueño, energía, tristeza y ansiedad","96b0c77e-6431-5bac-a999-0e5ec4fa2250","75a7f10c0322d8092b4ed88d68d71c7c5da711b6cd53dcd4ef724eca2c003e70","official-en-v1"],["ipip-aspect-orderliness-10","IPIP BFAS Orderliness",10,2,3,"Организованность и отношение к порядку","Orderliness","Orden y organización","918240af-eb81-514b-ad1f-a7d9d6f60bff","93f411874648fb1734db5bf18b0721a8341067635284f22c34f9c160a7b18e55","original-en-v1"],["cbi-work","CBI Work",7,1.5,2.5,"Рабочее истощение (при наличии работы)","Work-related exhaustion (when working)","Agotamiento laboral (si trabaja)","8126f9c4-3930-5618-a7ad-4d07a14081ce","a24afa8d64328d749f6402c59c29422f5149b0f757404e9f1dd8841cf89b897e","official-en-v1"],["cbi-client","CBI Client",6,1,1.5,"Истощение при работе с людьми","Client-related exhaustion","Agotamiento relacionado con clientes","a5cf2148-cec2-5f6a-a91b-0e1427e7cb17","0365a10d247c864ade245ed1b2a34f0ac545156eb514d13b5bad66566ce6e616","official-en-v1"]]
const hold=[["iri-28","IRI-28",28,5,8,"Принятие перспективы, фантазия, эмпатическая забота, личный дистресс","Perspective taking, fantasy, empathic concern, personal distress","Perspectiva, fantasía, preocupación empática, malestar personal"],["icq-15","ICQ-15",15,3,5,"Инициирование контакта, границы, самораскрытие, поддержка, разрешение конфликтов","Initiation, assertion, disclosure, support, conflict management","Iniciación, asertividad, autorrevelación, apoyo, resolución de conflictos"],["sccs-12","SCCS",12,2,4,"Ясность Я-концепции","Self-concept clarity","Claridad del autoconcepto"],["bpnsfs-24","BPNSFS",24,5,7,"Удовлетворение и фрустрация потребностей в автономии, компетентности и связанности","Autonomy, competence and relatedness satisfaction and frustration","Satisfacción y frustración de autonomía, competencia y relación"],["vq-10","VQ-10",10,2,4,"Ценностное действие и препятствия","Valued action progress and obstruction","Progreso y obstáculos de acción según valores"],["bscs-13","BSCS",13,3,4,"Общий самоконтроль","General self-control","Autocontrol general"],["psy-flex-6","Psy-Flex",6,1,2,"Психологическая гибкость","Psychological flexibility","Flexibilidad psicológica"]]
const previous=new Map(oldSlots.map(s=>[s.definitionKey,s]))
const labels=(ru,en,es)=>({ru,en,es})
const extraSlots=new Map(extra.map(([key,name,count,min,max,ru,en,es,id,hash,translationVersion])=>[key,{name,expectedQuestionCount:count,min,max,scales:labels(ru,en,es),registryStatus:'registered-reference',pins:[{id,locale:'en',version:'v1',translationVersion,scoringVersion:'v1',contentHash:'sha256:'+hash,questionCount:count}]}]))
const heldSlots=new Map(hold.map(([key,name,count,min,max,ru,en,es])=>[key,{name,expectedQuestionCount:count,min,max,scales:labels(ru,en,es),registryStatus:'source-review',pins:[]}]))
// Replace the optional external WHO-5 with an already-published original HH
// check-in. Its new slot ID and immutable source pins never absorb WHO history.
const currentStateSlot=Object.freeze({
 name:'HH Current State',
 expectedQuestionCount:5,min:1,max:2,
 scales:labels('Моё состояние: силы, напряжение, усталость, трудность и её влияние на день',
  'Current state: energy, tension, fatigue, difficulty and its effect on your day',
  'Estado actual: energía, tensión, cansancio, dificultad y su efecto en tu día'),
 registryStatus:'registered-reference',
 pins:Object.freeze([CURRENT_STATE_EN_V2,CURRENT_STATE_RU_V2].map(d=>Object.freeze({
  id:d.id,locale:d.instrumentLocale,version:d.version,translationVersion:d.translationVersion,
  scoringVersion:d.scoringVersion,contentHash:d.contentHash,questionCount:d.questions.length
 })))
})
const sourceKey=key=>key==='ecr-rs'?'ecr-rs-9':key==='mlq'?'mlq-10':key
const externalSourceSlots=new Map([['who-5',previous.get('who-5')]])
function makeSlot(key,lesson,tier){
 const axis=axes.find(a=>a.key===key&&a.status==='registered'&&a.pins.length)
 const original=(key==='hh-current-state'?currentStateSlot:null)||previous.get(key)||extraSlots.get(key)||heldSlots.get(key)||(axis&&names[key]?{name:names[key],expectedQuestionCount:4,min:1,max:2,scales:axis.label,registryStatus:'registered-reference',pins:axis.pins.map(p=>({...p,questionCount:4}))}:null)
 const native=NATIVE_COURSE_COMPLETION_PINS[key]
 if(original&&!original.pins.length)externalSourceSlots.set(key,Object.freeze({...original,
  slotId:original.slotId||'v13.1-l'+String(lesson).padStart(2,'0')+':'+key,definitionKey:key,lesson,tier}))
 const s=original&&native?{...original,registryStatus:'registered-reference',
  sourceUrl:NATIVE_COURSE_COMPLETION_DEFINITIONS.find(d=>d.id===native.en.id).source.url,
  pins:[...original.pins,...Object.values(native).filter(p=>!original.pins.some(old=>old.id===p.id))]}:original
 if(!s)throw Error('V14_COURSE_SOURCE_MISSING: '+key)
 const reused=V14_REUSED_RU_EDITIONS[key]
 if(reused&&(s.registryStatus!=='registered-reference'||!s.pins.some(p=>canonicalJSON(p)===canonicalJSON(reused.sourcePin))))throw Error('V14_COURSE_SOURCE_CHANGED: '+key)
 const localized=[...v14LocalePins(key),...(reused?[reused.pin]:[])]
 return Object.freeze({...s,slotId:s.slotId||'v13.1-l'+String(lesson).padStart(2,'0')+':'+key,definitionKey:key,admission:s.admission||'review-required',sourceUrl:s.sourceUrl||null,reviewNote:s.reviewNote||null,tier,starSourceKey:sourceKey(key),lesson,axisIds:Object.freeze(axes.filter(a=>a.key===sourceKey(key)).map(a=>a.id)),pins:Object.freeze([...s.pins,...localized.filter(p=>!s.pins.some(x=>x.id===p.id))])})
}
export const V14_COURSE_MODULES=Object.freeze(oldModules.map((m,mi)=>Object.freeze({...m,lessons:Object.freeze(m.lessons.map((l,i)=>{
 const number=mi*4+i+1,[a,b]=V14_COURSE_PLAN[number-1],basicTests=Object.freeze(a.map(k=>makeSlot(k,number,'A'))),optionalTests=Object.freeze(b.map(k=>makeSlot(k,number,'B')))
 return Object.freeze({...l,basicTests,optionalTests,tests:Object.freeze([...basicTests,...optionalTests])})
}))})))
export const V14_COURSE_SLOTS=Object.freeze(V14_COURSE_MODULES.flatMap(m=>m.lessons.flatMap(l=>l.tests)))
// Exact pre-native external identities remain available to the historical parser,
// including later V14-only source slots. They never grant native admission.
export const V14_EXTERNAL_SOURCE_SLOTS=Object.freeze([...externalSourceSlots.values()])
export const V14_COURSE_X=Object.freeze({key:'bessi-96-self',questionCount:96,registryStatus:'source-review',axisIds:Object.freeze(axes.filter(a=>a.key==='bessi-96-self').map(a=>a.id))})
export const V14_COURSE_MANUAL_OPT_IN_IDS=Object.freeze([...new Set([...NATIVE_COURSE_COMPLETION_IDS,...V14_LOCALIZED_IDS,...V14_REUSED_RU_IDS,...V14_COURSE_SLOTS.filter(s=>(s.definitionKey==='brs'||s.definitionKey.startsWith('ipip-neo120-'))).flatMap(s=>s.pins.map(p=>p.id))])])
// Exact canonical history is reused to avoid a compulsory retake, but never forged into a course receipt.
export function v14ReuseHistory(progress,results,owner,verifiedHistory,verify){
 if(!owner)return progress
 for(const s of V14_COURSE_SLOTS){
  const record=progress.get(s.slotId)
  if(record)progress.set(s.slotId,{...record,history:verifiedHistory([s],results,owner,verify)})
 }
 return progress
}
