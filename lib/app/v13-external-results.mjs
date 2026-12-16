// External forms remain distinct from canonical tests and verified course receipts.
import {localJournalDay} from './daybook-journal-contract.mjs'
import {latestWhoEntry} from './v13-who-external.mjs'
import {V14_COURSE_SLOTS as slots,V14_EXTERNAL_SOURCE_SLOTS} from './personality-v14-course.mjs'
import {NATIVE_COURSE_COMPLETION_PINS} from '../../data/assessments/native-course-completion-v1.mjs'
const L=(en,ru,es)=>({en,ru,es})
const F=(key,label,min,max,step=1,divisor=1)=>({key,label,min,max,step,divisor})
const total=L('Total','Сумма','Total')
const valueNames=[['power','Power','Власть','Poder'],['achievement','Achievement','Достижения','Logro'],['hedonism','Hedonism','Гедонизм','Hedonismo'],['stimulation','Stimulation','Стимуляция','Estimulación'],['self_direction','Self-direction','Самостоятельность','Autodirección'],['universalism','Universalism','Универсализм','Universalismo'],['benevolence','Benevolence','Доброжелательность','Benevolencia'],['tradition','Tradition','Традиция','Tradición'],['conformity','Conformity','Конформность','Conformidad'],['security','Security','Безопасность','Seguridad']]
export const V13_EXTERNAL={
 'brs':{url:'https://www.phenxtoolkit.org/protocols/view/251401',source:'Smith et al. (2008), BRS; PhenX 251401',fields:[F('resilience',L('Keyed sum (reverse items 2, 4, 6)','Сумма с обратным кодированием пунктов 2, 4, 6','Suma con ítems 2, 4 y 6 invertidos'),6,30,1,6)]},
 'ders-16':{url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4882111/#APP1',source:'Bjureberg et al. (2016), DERS-16',fields:[F('total',total,16,80)]},
 'three-item-loneliness':{url:'https://www.ons.gov.uk/peoplepopulationandcommunity/wellbeing/methodologies/measuringlonelinessguidanceforuseofthenationalindicatorsonsurveys',source:'Hughes et al. (2004), Three-Item Loneliness; ONS adult scoring',fields:[F('total',total,3,9)]},
 'ecr-rs':{url:'https://labs.psychology.illinois.edu/~rcfraley/measures/relstructures.htm',source:'Fraley et al. (2011), 7-point relationship-specific ECR-RS',fields:[F('avoidance',L('Avoidance: sum of 1–6, reverse 1–4','Избегание: сумма 1–6, обратные 1–4','Evitación: suma 1–6, invertir 1–4'),6,42,1,6),F('anxiety',L('Anxiety: sum of 7–9','Тревога: сумма 7–9','Ansiedad: suma 7–9'),3,21,1,3)],targets:{mother:L('Mother / mother figure','Мать / материнская фигура','Madre / figura materna'),father:L('Father / father figure','Отец / отцовская фигура','Padre / figura paterna'),partner:L('Partner','Партнёр','Pareja'),friend:L('Best friend','Близкий друг','Mejor amistad')}},
 'csi-4':{url:'https://couples-research.com/measures/',source:'Funk & Rogge (2007), CSI-4',fields:[F('total',total,0,21)],couplesOnly:true},
 'saps':{url:'https://www.kennethwang.com/apsr/measures.html',source:'Rice, Richardson & Tueller (2014), SAPS',fields:[F('standards',L('Standards: sum of 1, 3, 5, 7','Стандарты: сумма 1, 3, 5, 7','Estándares: suma 1, 3, 5, 7'),4,28),F('discrepancy',L('Discrepancy: sum of 2, 4, 6, 8','Расхождение: сумма 2, 4, 6, 8','Discrepancia: suma 2, 4, 6, 8'),4,28)]},
 'pvq-21':{url:'https://scholarworks.gvsu.edu/orpc/vol2/iss2/9/',source:'Schwartz (2021), ESS21 / PVQ21 coding instructions',centered:true,fields:valueNames.map(([key,en,ru,es])=>F(key,L(en,ru,es),-5,5,0.01))},
 'mlq':{url:'https://ppc.sas.upenn.edu/resources/questionnaires-researchers/meaning-life-questionnaire',source:'Steger et al. (2006), MLQ',fields:[F('presence',L('Presence: sum of 1, 4, 5, 6, reversed 9','Наличие смысла: сумма 1, 4, 5, 6, обратный 9','Presencia: suma 1, 4, 5, 6 e invertir 9'),5,35),F('search',L('Search: sum of 2, 3, 7, 8, 10','Поиск смысла: сумма 2, 3, 7, 8, 10','Búsqueda: suma 2, 3, 7, 8, 10'),5,35)]},
 'flourishing-scale':{url:'https://eddiener.com/flourishing-scale-fs/',source:'Diener et al. (2010), Flourishing Scale',fields:[F('total',total,8,56)]},
 'swls':{url:'https://eddiener.com/satisfaction-with-life-scale-swls/',source:'Diener et al. (1985), 7-point SWLS',fields:[F('total',total,5,35)]},
 'iri-28':{url:'https://doi.org/10.1037/0022-3514.44.1.113',source:'Davis (1983), IRI, 28 items, four 0–28 keyed sums (0–4 response coding)',fields:[
 F('perspective_taking',L('Perspective taking','Принятие перспективы','Toma de perspectiva'),0,28),
 F('fantasy',L('Fantasy','Фантазия','Fantasía'),0,28),
 F('empathic_concern',L('Empathic concern','Эмпатическая забота','Preocupación empática'),0,28),
 F('personal_distress',L('Personal distress','Личный дистресс','Malestar personal'),0,28)]},
 'icq-15':{url:'https://doi.org/10.21865/RIDEP48.3.03',source:'Salavera & Usán (2018), 5-point Spanish ICQ-15 adaptation; do not mix with the 4-point German edition',fields:[
 F('initiation',L('Initiation: keyed three-item sum','Инициирование: сумма трёх пунктов','Iniciación: suma de tres ítems'),3,15,1,3),
 F('negative_assertion',L('Negative assertion: keyed three-item sum','Отстаивание границ: сумма трёх пунктов','Aserción negativa: suma de tres ítems'),3,15,1,3),
 F('disclosure',L('Disclosure: keyed three-item sum','Самораскрытие: сумма трёх пунктов','Autorrevelación: suma de tres ítems'),3,15,1,3),
 F('emotional_support',L('Emotional support: keyed three-item sum','Эмоциональная поддержка: сумма трёх пунктов','Apoyo emocional: suma de tres ítems'),3,15,1,3),
 F('conflict_management',L('Conflict management: keyed three-item sum','Управление конфликтами: сумма трёх пунктов','Gestión de conflictos: suma de tres ítems'),3,15,1,3)]},
 'sccs-12':{url:'https://www2.psych.ubc.ca/~heine/docs/1996scc.pdf',source:'Campbell et al. (1996), SCCS, keyed 12–60 total',fields:[F('self_concept_clarity',L('Keyed sum (reverse 1–5, 7–10, 12)','Сумма (обратные 1–5, 7–10, 12)','Suma (invertir 1–5, 7–10, 12)'),12,60)]},
 'bpnsfs-24':{url:'https://selfdeterminationtheory.org/basic-psychological-need-satisfaction-and-frustration-scale/',source:'Chen et al. (2015), BPNSFS General adult, six independent four-item means',fields:[
 F('autonomy_satisfaction',L('Autonomy satisfaction: sum','Автономия: удовлетворение (сумма)','Autonomía: satisfacción (suma)'),4,20,1,4),
 F('autonomy_frustration',L('Autonomy frustration: sum','Автономия: фрустрация (сумма)','Autonomía: frustración (suma)'),4,20,1,4),
 F('relatedness_satisfaction',L('Relatedness satisfaction: sum','Связанность: удовлетворение (сумма)','Relación: satisfacción (suma)'),4,20,1,4),
 F('relatedness_frustration',L('Relatedness frustration: sum','Связанность: фрустрация (сумма)','Relación: frustración (suma)'),4,20,1,4),
 F('competence_satisfaction',L('Competence satisfaction: sum','Компетентность: удовлетворение (сумма)','Competencia: satisfacción (suma)'),4,20,1,4),
 F('competence_frustration',L('Competence frustration: sum','Компетентность: фрустрация (сумма)','Competencia: frustración (suma)'),4,20,1,4)]},
 'vq-10':{url:'https://contextualscience.org/publications/development_valuing_questionnaire_vq',source:'Smout et al. (2014), VQ, separate progress and obstruction sums',fields:[F('progress',L('Progress','Ценностное действие','Progreso'),0,30),F('obstruction',L('Obstruction','Препятствия','Obstáculos'),0,30)]},
 'bscs-13':{url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC7261631/',source:'Tangney et al. (2004), BSCS original 13 items, keyed sum',fields:[F('self_control',L('Keyed self-control sum','Сумма с учётом обратных пунктов','Suma de autocontrol con ítems invertidos'),13,65)]},
 'psy-flex-6':{url:'https://contextualscience.org/psyflex',source:'Gloster et al. (2021), Psy-Flex, previous seven days',fields:[F('psychological_flexibility',total,6,30)]}

}
export const EXTERNAL_TAG='sd-v13-external-result-v1'
const MARKER='HH_V13_EXTERNAL_RESULT_V1\n'
const locales=['en','ru','es']
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Historical self-entered records stay readable and never become canonical completion.
const slotFor=key=>slots.find(s=>s.definitionKey===key&&(!s.pins.length||key==='brs'))||
 (NATIVE_COURSE_COMPLETION_PINS[key]?V14_EXTERNAL_SOURCE_SLOTS.find(s=>s.definitionKey===key):null)
export const hasExternalForm=slot=>Boolean(slot&&!slot.pins.length&&(slot.definitionKey==='who-5'||Object.hasOwn(V13_EXTERNAL,slot.definitionKey)))
export function externalValues(key,raw,target=null){
 const form=V13_EXTERNAL[key]
 if(!form||!raw||Object.keys(raw).length!==form.fields.length||!slotFor(key)||form.targets&&!Object.hasOwn(form.targets,target)||!form.targets&&target!==null)return null
 const values={}
 for(const f of form.fields){
  const v=raw[f.key]
  if(typeof v!=='string'||!(/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]{1,2})?$/.test(v)))return null
  const n=Number(v)
  if(!Number.isFinite(n)||n<f.min||n>f.max||f.step===1&&!Number.isInteger(n))return null
  values[f.key]=n
 }
 return values
}
export function externalDraft(key,raw,target,locale,id,measuredAt,timezone){
 const values=externalValues(key,raw,target),slot=slotFor(key)
 if(!values||!slot||!locales.includes(locale)||!uuid.test(id)||typeof measuredAt!=='string'||!Number.isFinite(Date.parse(measuredAt))||new Date(measuredAt).toISOString()!==measuredAt)throw Error('V13_EXTERNAL_INVALID')
 const data={key,target,values,locale,measuredAt,source:V13_EXTERNAL[key].source}
 return {id,revision:0,text:MARKER+JSON.stringify(data),tags:[EXTERNAL_TAG,slot.slotId.split(':')[0].replace('v13.1','sd-v13')],kind:'note',locale,timezone,localDay:localJournalDay(measuredAt,timezone),goalId:null}
}
export function readExternal(entry){
 if(entry?.kind!=='note'||entry.revision!==1||entry.goalId!==null||entry.material!==undefined||!Array.isArray(entry.tags)||!entry.tags.includes(EXTERNAL_TAG)||typeof entry.text!=='string'||!entry.text.startsWith(MARKER))return null
 try{const data=JSON.parse(entry.text.slice(MARKER.length)),raw=Object.fromEntries(Object.entries(data.values).map(([k,v])=>[k,String(v)])),expected=externalDraft(data.key,raw,data.target,data.locale,entry.id,data.measuredAt,entry.timezone)
 if(entry.text!==expected.text||entry.locale!==expected.locale||entry.localDay!==expected.localDay||entry.tags.length!==2||expected.tags.some(t=>!entry.tags.includes(t)))return null
 return {...data,id:entry.id}
 }catch{return null}
}
export function externalRecords(entries,key){
 if(key==='who-5'){const r=latestWhoEntry(entries);return r?[r]:[]}
 return (Array.isArray(entries)?entries:[]).map(readExternal).filter(r=>r?.key===key).sort((a,b)=>b.measuredAt.localeCompare(a.measuredAt)||b.id.localeCompare(a.id))
}
export function externalRecorded(entries,slot){return hasExternalForm(slot)&&externalRecords(entries,slot.definitionKey).length>0}
export function nextExternalPractice(lesson,entries,skipped=[]){return lesson.tests.find(s=>hasExternalForm(s)&&!externalRecorded(entries,s)&&!skipped.includes(s.slotId))||null}
// Presentation-only polarity for the explicitly source-linked external forms.
const RESOURCE_FIELDS = Object.freeze({
 'brs':['resilience'],'csi-4':['total'],'mlq':['presence'],'flourishing-scale':['total'],'swls':['total'],
 'icq-15':['initiation','negative_assertion','disclosure','emotional_support','conflict_management'],
 'sccs-12':['self_concept_clarity'],'bpnsfs-24':['autonomy_satisfaction','relatedness_satisfaction','competence_satisfaction'],
 'vq-10':['progress'],'bscs-13':['self_control'],'psy-flex-6':['psychological_flexibility']
})
const DIFFICULTY_FIELDS = Object.freeze({
 'ders-16':['total'],'three-item-loneliness':['total'],'ecr-rs':['avoidance','anxiety'],'saps':['discrepancy'],
 'iri-28':['personal_distress'],'bpnsfs-24':['autonomy_frustration','relatedness_frustration','competence_frustration'],
 'vq-10':['obstruction']
})
function externalDirection(key, field){
 if(Object.hasOwn(RESOURCE_FIELDS,key)&&RESOURCE_FIELDS[key].includes(field))return 'higher-reported-resource'
 if(Object.hasOwn(DIFFICULTY_FIELDS,key)&&DIFFICULTY_FIELDS[key].includes(field))return 'lower-reported-difficulty'
 return 'non-normative'
}
export function displayedExternalValues(record){return V13_EXTERNAL[record.key].fields.map(f=>({key:f.key,label:f.label,value:record.values[f.key]/f.divisor,min:f.min/f.divisor,max:f.max/f.divisor,direction:externalDirection(record.key,f.key)}))}
