// External forms remain distinct from canonical tests and verified course receipts.
import {localJournalDay} from './daybook-journal-contract.mjs'
import {latestWhoEntry} from './v13-who-external.mjs'
import {PERSONALITY_ASSESSMENT_V13_SLOTS as slots} from './personality-assessment-v13.mjs'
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
 'swls':{url:'https://eddiener.com/satisfaction-with-life-scale-swls/',source:'Diener et al. (1985), 7-point SWLS',fields:[F('total',total,5,35)]}
}
export const EXTERNAL_TAG='sd-v13-external-result-v1'
const MARKER='HH_V13_EXTERNAL_RESULT_V1\n'
const locales=['en','ru','es']
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const slotFor=key=>slots.find(s=>s.definitionKey===key&&!s.pins.length)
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
export function displayedExternalValues(record){return V13_EXTERNAL[record.key].fields.map(f=>({key:f.key,label:f.label,value:record.values[f.key]/f.divisor,min:f.min/f.divisor,max:f.max/f.divisor}))}
