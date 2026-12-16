import {BRS_NATIVE_PINS} from '../../data/assessments/brs-native-v1.mjs'
import {NATIVE_COURSE_COMPLETION_PINS} from '../../data/assessments/native-course-completion-v1.mjs'
import {v14LocalePins,V14_LOCALIZED_PINS} from '../../data/assessments/v14-localized-pins.mjs'
// V14.1 working document, section 16.9. Descriptive profile, not a new test.
// Candidate mappings never authorize an instrument or imply population norms.
import {PERSONALITY_ASSESSMENT_V13_MODULES as modules} from './personality-assessment-v13.mjs'
const a=(key,dimension,min,max,status,ru,en,es,reverse=false)=>({key,dimension,min,max,status,label:{ru,en,es},reverse})
const r=(...args)=>a(...args.slice(0,4),'registered',...args.slice(4))
const p=(...args)=>a(...args.slice(0,4),'review',...args.slice(4))
const c=(...args)=>a(...args.slice(0,4),'candidate',...args.slice(4))
const via=(d,ru,en,es)=>r('ipip-via-r-'+d.replaceAll('_','-')+'-4','trait.via.'+d,1,5,ru,en,es)
const ma=(d,ru,en,es)=>r('brief-maia-2','trait.brief_maia2.'+d,0,15,ru,en,es)
const be=(d,ru,en,es)=>c('bessi-96-self',d,1,5,ru,en,es)
const neo=(key,d,ru,en,es)=>r('ipip-neo120-'+key+'-4','trait.ipipneo120.'+d,4,20,ru,en,es)
const map=[
 [via('zest','Жизненный энтузиазм','Zest','Vitalidad'),r('ipip-optimism-10','trait.ipip.optimism',10,50,'Оптимистичные ожидания','Optimistic expectations','Expectativas optimistas'),be('energy_regulation','Управление энергией и мотивацией','Energy regulation','Regulación de energía')],
 [(BRS_NATIVE_PINS.en?r('brs','resources.brs.resilience',1,5,'Способность восстанавливаться','Resilience','Resiliencia'):p('brs','resilience',1,5,'Способность восстанавливаться','Resilience','Resiliencia')),r('brcs','resources.brcs.total',4,20,'Адаптивное совладание','Resilient coping','Afrontamiento resiliente'),be('stress_regulation','Управление стрессом','Stress regulation','Regulación del estrés')],
 [r('ders-16','state.ders16.total',16,80,'Меньше трудностей регуляции эмоций','Fewer emotion regulation difficulties','Menos dificultades de regulación emocional',true),r('ders-16','state.ders16.clarity',2,10,'Ясность эмоций (меньше трудностей)','Emotional clarity (fewer difficulties)','Claridad emocional (menos dificultades)',true),r('ders-16','state.ders16.impulse',3,15,'Контроль импульсов при эмоциях (меньше трудностей)','Impulse control (fewer difficulties)','Control de impulsos (menos dificultades)',true)],
 [ma('self_regulation','Саморегуляция через телесную осознанность','Body-based self-regulation','Autorregulación corporal'),ma('attention_regulation','Управление вниманием к телу','Body attention regulation','Regulación de atención corporal'),ma('trusting','Доверие к сигналам тела','Body trust','Confianza corporal')],
 [via('teamwork','Командность','Teamwork','Trabajo en equipo'),r('mspss','resources.mspss.overall',1,7,'Воспринимаемая социальная поддержка','Perceived social support','Apoyo social percibido'),be('social_warmth','Социальная теплота','Social warmth','Calidez social')],
 [neo('a1-trust','trust','Доверие к людям','Trust in others','Confianza interpersonal'),p('ecr-rs-9','anxiety',1,7,'Меньше тревоги привязанности','Lower attachment anxiety','Menor ansiedad de apego',true),p('ecr-rs-9','avoidance',1,7,'Меньше избегания близости','Lower attachment avoidance','Menor evitación de apego',true)],
 [r('ipip-empathic-concern-10','trait.ipip.empathic_concern',10,50,'Эмпатическая забота','Empathic concern','Preocupación empática'),p('iri-28','perspective_taking',0,28,'Принятие перспективы другого','Perspective taking','Toma de perspectiva'),r('ipip-responsive-distress-10','trait.ipip.responsive_distress',10,50,'Эмоциональный отклик на чужой дистресс','Responsive distress','Malestar empático')],
 [neo('e3-assertiveness','assertiveness','Склонность проявлять инициативу и руководство','Assertiveness','Asertividad'),p('icq-15','negative_assertion',1,5,'Выражение несогласия и отстаивание границ','Negative assertion','Afirmación de límites'),p('icq-15','conflict_management',1,5,'Разрешение конфликтов','Conflict management','Gestión de conflictos')],
 [r('rses-10','resources.rses_10.total',0,30,'Самооценка','Self-esteem','Autoestima'),r('scs-sf','resources.scs_sf.total',1,5,'Самосострадание','Self-compassion','Autocompasión'),p('sccs-12','self_concept_clarity',12,60,'Ясность Я-концепции','Self-concept clarity','Claridad del autoconcepto')],
 [via('curiosity','Любознательность','Curiosity','Curiosidad'),via('creativity','Творческая оригинальность','Creativity','Creatividad'),via('judgment','Склонность взвешивать суждения','Judgment','Juicio reflexivo')],
 [r('ipip-locus-of-control-internality-10','trait.ipip.locus_of_control_internality',10,50,'Внутренний локус контроля','Internal locus of control','Locus de control interno'),p('bpnsfs-24','autonomy_satisfaction',1,5,'Удовлетворение потребности в автономии','Autonomy satisfaction','Satisfacción de autonomía'),be('independence','Способность действовать самостоятельно','Independence','Independencia')],
 [p('mlq-10','presence',5,35,'Наличие смысла жизни','Presence of meaning','Presencia de sentido'),r('vq-10','resources.vq.progress',0,30,'Действия в соответствии с ценностями','Valued action progress','Acción según valores'),r('vq-10','resources.vq.obstruction',0,30,'Препятствия ценностным действиям','Obstruction to valued action','Obstáculos a la acción según valores')],
 [r('gse-10','resources.gse.self_efficacy',10,40,'Общая самоэффективность','General self-efficacy','Autoeficacia general'),r('bscs-13','trait.bscs13.total',13,65,'Самоконтроль','Self-control','Autocontrol'),be('goal_regulation','Постановка и реализация целей','Goal regulation','Regulación de metas')],
 [via('perseverance','Настойчивость','Perseverance','Perseverancia'),neo('c4-achievement-striving','achievement_striving','Стремление к достижениям','Achievement striving','Afán de logro'),be('time_management','Управление временем','Time management','Gestión del tiempo')],
 [neo('c5-self-discipline','self_discipline','Самодисциплина и выполнение планов','Self-discipline','Autodisciplina'),neo('c3-dutifulness','dutifulness','Ответственность и обязательства','Dutifulness','Sentido del deber'),neo('c6-cautiousness','cautiousness','Обдуманность решений','Cautiousness','Prudencia')],
 [r('psy-flex-6','resources.psyflex.total',6,30,'Психологическая гибкость','Psychological flexibility','Flexibilidad psicológica'),via('love_of_learning','Любовь к обучению','Love of learning','Amor por aprender'),be('adaptability','Адаптивность в новых обстоятельствах','Adaptability','Adaptabilidad')]
]
const libraryPins={
 'ipip-neo120-a1-trust-4':['dafc0315-5356-4f91-b3a7-10242929e588','015d95f0fd7e1a7657913c6b29db98823ae954d47c61dbd5002d37e259f0c5be'],
 'ipip-neo120-c3-dutifulness-4':['3c9c7617-f08c-4d9b-ba77-f7620826834f','1b0e49db6307ec09da7972fadafe079296a46e012949ea70d3ba2a64baf683ce'],
 'ipip-neo120-c4-achievement-striving-4':['d9cc6c57-7d74-4bd2-a6b0-fdf60bcb8854','ab068520ca055925759af636cd40039cafed6004b2891cf67a18cb9f3ae92a08'],
 'ipip-neo120-c5-self-discipline-4':['fb005b63-652d-4ac2-bf42-a83315431eb2','66dc3e501b6ef9a8024a3e8c36418b3bcb62b7223221e2c0d0140643b937f8bc'],
 'ipip-neo120-c6-cautiousness-4':['529b9a96-f759-4e7c-8b2f-8a3b9c9323d0','b92897c2cde20a06bc0d2866ff957c8d1b0d2f5570094a7d6c6eb32c2c611f06'],
 'ipip-neo120-e3-assertiveness-4':['8c947960-add8-48c8-bc52-6fb11bd65875','777caa38c85752e262ca368b11a1991a312658dad938b28ba8b64b61e8ba6b74'],
 'ipip-via-r-zest-4':['c7da129b-23b9-5b9d-a92b-b8b13e6cf482','1e54753d89c37efd782cc28eb2b70862c83417daf08d1af419a07a1f007f32ee'],
 'ipip-via-r-teamwork-4':['2aab919b-5283-586d-a2e5-380c8267812c','b850792cb8635c46151e3dd808f74412c60fb7446425a22c459ba47a52c3d44e'],
 'ipip-via-r-curiosity-4':['a73591ea-aa21-5dbd-a524-ed04ecbe688f','164ea9630780cbf614116351683339437b5c28cd7076117b0c7478eca37a1b13'],
 'ipip-via-r-creativity-4':['1833e942-2887-54cf-a1db-270e6c566b05','0abdbd7e8b1432dea5ad37eea960d71251284dcd59a0f25a702de0ec80687fef'],
 'ipip-via-r-judgment-4':['ac939bcb-bfb1-51ba-bd84-ba22f6e45aa1','b17a253ce9f86ea60d57eaf24c3aafa71278536ab171ee3a4a2410291cecd638'],
 'ipip-via-r-perseverance-4':['39bc7056-3b0e-5377-aac8-34f30bb26676','7fdef804146664b189154653d856946b7d275b192b4b5832442418c2a41fda9d'],
 'ipip-via-r-love-of-learning-4':['e374c379-af17-5668-a535-2b0c5b0800a7','8bebcb8c5cfc649029a153f8818eb70f1bab039bb7daf51ce79d673eec4f3bb9'],
 brcs:['f6a8cc1b-7f05-5034-985c-139e4b91fb64','36909454f6d0151efeb26e7e253194548dc1683e2db579f68ba1b186a7739a44']
}
const slots=modules.flatMap(m=>m.lessons.flatMap(l=>l.tests))
// These source-reviewed forms fill existing V14.1 rays only. They do not add
// axes, reinterpret external scores, or change the historical V13 contract.
const nativeStarPins=Object.fromEntries(['ders-16','vq-10','bscs-13','psy-flex-6'].map(key=>[key,NATIVE_COURSE_COMPLETION_PINS[key]]))
const pinsFor=key=>{
 if(nativeStarPins[key])return Object.values(nativeStarPins[key])
 const slot=slots.find(s=>s.definitionKey===key&&s.registryStatus==='registered-reference')
 if(slot)return [...slot.pins,...v14LocalePins(key)]
 const pin=libraryPins[key]
 return pin?[{id:pin[0],contentHash:'sha256:'+pin[1],locale:'en',version:'v1',scoringVersion:'v1',translationVersion:key==='brcs'?'official-en-v1':'original-en-v1'},...v14LocalePins(key)]:[]
}
export const PERSONALITY_STAR_VERSION='v14.1-descriptive-rays-v1'
export const PERSONALITY_STAR_AXES=Object.freeze(map.flatMap((row,i)=>row.map((spec,j)=>Object.freeze({...spec,id:'v14-l'+String(i+1).padStart(2,'0')+':'+j,group:Math.floor(i/4),main:j===0,lesson:i+1,pins:Object.freeze(spec.status==='registered'?pinsFor(spec.key):[])}))))
// Explicitly reviewed manual account-only admissions, inherited from #6252 and #6332.
const manualStarOptInCounts=new Map([
 ...(BRS_NATIVE_PINS.en?[[BRS_NATIVE_PINS.en.id,6]]:[]),
 ...Object.values(nativeStarPins).flatMap(pins=>Object.values(pins)).map(p=>[p.id,p.questionCount]),
 ['6b3e1ac6-397d-48a9-bfcd-29afec6f0410',10],
 ['a4b6a1c9-78de-4c57-a98b-52dd2e9f8190',24],
 ...Object.values(V14_LOCALIZED_PINS).flatMap(pins=>Object.values(pins)).map(p=>[p.id,p.questionCount]),
 ...Object.entries(libraryPins).filter(([key])=>key.startsWith('ipip-neo120-')).map(([,pin])=>[pin[0],4])
])
export function personalityStarAssessmentHref(axis,language,entries){
 if(axis?.status!=='registered'||!['en','ru','es'].includes(language))return null
 const pin=axis.pins.find(p=>p.locale===language),e=entries?.[language]?.find(e=>e.key===axis.key),d=e?.definition
 if(!pin||!e?.selectable||e.free!==true||e.rightsStatus!=='cleared'||e.managedSafety||d?.key!==axis.key||d.id!==pin.id||d.contentHash!==pin.contentHash||d.instrumentLocale!==language||d.version!==pin.version||d.translationVersion!==pin.translationVersion||d.scoringVersion!==pin.scoringVersion)return null
 if(nativeStarPins[axis.key]&&(e.explicitOptIn!==true||e.guestEligible!==false||e.starterEligible!==false))return null
 if(e.explicitOptIn&&(!manualStarOptInCounts.has(pin.id)||e.guestEligible!==false||e.starterEligible!==false||d.questions?.length!==manualStarOptInCounts.get(pin.id)))return null
 if(pin.questionCount!=null&&d.questions?.length!==pin.questionCount)return null
 if(V14_LOCALIZED_PINS[language]?.[axis.key]?.id===pin.id||nativeStarPins[axis.key]?.[language]?.id===pin.id)return '/'+language+'/app/daybook/self-discovery?version=13&lesson='+axis.lesson+'&phase=practice'
 return '/'+language+'/app/tests?explore=1&test='+encodeURIComponent(axis.key)
}
const matches=(row,axis,pin)=>row.definitionKey===axis.key&&row.definitionId===pin.id&&row.definitionVersion===pin.version&&row.instrumentLocale===pin.locale&&row.translationVersion===pin.translationVersion&&row.scoringVersion===pin.scoringVersion&&row.contentHash===pin.contentHash
const same=['accountId','definitionId','definitionVersion','contentHash','instrumentLocale','translationVersion','scoringKey','scoringVersion','resultVersion','timeframe']
const ordered=(a,b)=>Date.parse(b.measurementAt)-Date.parse(a.measurementAt)||String(b.id).localeCompare(String(a.id))
const dimension=(row,axis)=>row?.dimensions?.find(d=>d.key===axis.dimension&&d.min===axis.min&&d.max===axis.max&&Number.isFinite(d.value)&&d.value>=axis.min&&d.value<=axis.max)
// Scope is the authenticated owner's canonical history (library and course), not a completion receipt.
// A malformed latest record cannot silently promote an older score. A language is never substituted.
export function buildPersonalityStar(results,{expanded=false,instrumentLocale='en',owner,verify,courseResultIds=new Set()}={}){
 // The all-language view chooses the latest exact measurement of each axis.
 // Each language is projected independently: no cross-edition averaging or fallback
 // inside an explicitly selected language, and each ray retains its actual provenance.
 if(instrumentLocale==='all'){
  const projections=['en','ru','es'].map(lang=>buildPersonalityStar(results,{expanded,instrumentLocale:lang,owner,verify,courseResultIds}))
  return projections[0].map((axis,i)=>projections.map(rows=>rows[i]).filter(a=>a.source).sort((a,b)=>Date.parse(b.source.date)-Date.parse(a.source.date)||String(b.source.id).localeCompare(String(a.source.id)))[0]||axis)
 }
 const rows=owner&&typeof verify==='function'&&Array.isArray(results)?results.filter(row=>row?.accountId===owner&&row.id&&Number.isFinite(Date.parse(row.measurementAt))).slice().sort(ordered):[]
 const validity=new Map()
 const valid=row=>{if(!validity.has(row))validity.set(row,Boolean(verify(row)));return validity.get(row)}
 return PERSONALITY_STAR_AXES.filter(axis=>expanded||axis.main).map(axis=>{
  const empty={...axis,value:null,personalMean:null,meanCount:0,reference:50,populationMean:null,raw:null,source:null}
  const pin=axis.pins.find(p=>p.locale===instrumentLocale)
  if(!pin)return empty
  const attempts=rows.filter(row=>row.instrumentLocale===instrumentLocale&&(row.definitionKey===axis.key||row.definitionId===pin.id))
  const latest=attempts[0]
  if(!latest||!matches(latest,axis,pin)||!valid(latest))return empty
  const d=dimension(latest,axis)
  if(!d)return empty
  const normalize=value=>100*(axis.reverse?1-(value-axis.min)/(axis.max-axis.min):(value-axis.min)/(axis.max-axis.min))
  const seen=new Set([latest.id])
  const prior=attempts.slice(1).filter(row=>{
   if(seen.has(row.id)||Date.parse(row.measurementAt)>=Date.parse(latest.measurementAt)||!same.every(k=>row[k]===latest[k])||!valid(row))return false
   seen.add(row.id);return true
  }).map(row=>dimension(row,axis)).filter(x=>x&&x.unit===d.unit&&x.direction===d.direction)
  return {...empty,value:normalize(d.value),personalMean:prior.length>=2?prior.reduce((sum,x)=>sum+normalize(x.value),0)/prior.length:null,meanCount:prior.length,raw:{value:d.value,min:d.min,max:d.max,label:d.sourceConstruct||d.key},source:{id:latest.id,date:latest.measurementAt,locale:latest.instrumentLocale,key:d.key,origin:courseResultIds.has(latest.id)?'course':'history'}}
 })
}
export function starGeometry(axes,radius=100,center=120){
 const xy=(i,v)=>{const angle=-Math.PI/2+2*Math.PI*i/axes.length;return [center+Math.cos(angle)*radius*v/100,center+Math.sin(angle)*radius*v/100]}
 const points=axes.map((a,i)=>({...a,outer:xy(i,100),point:Number.isFinite(a.value)?xy(i,a.value):null,meanPoint:Number.isFinite(a.personalMean)?xy(i,a.personalMean):null}))
 const rings=[25,50,75,100].map(v=>axes.map((_,i)=>xy(i,v)))
 const segments=points.flatMap((a,i)=>a.point&&points[(i+1)%points.length].point?[[a.point,points[(i+1)%points.length].point]]:[])
 const meanSegments=points.flatMap((a,i)=>a.meanPoint&&points[(i+1)%points.length].meanPoint?[[a.meanPoint,points[(i+1)%points.length].meanPoint]]:[])
 return {points,rings,segments,meanSegments,complete:points.length>0&&points.every(a=>a.point!==null)}
}
