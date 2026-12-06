// V13.1 descriptive course profile. Not a new psychometric instrument or a global score.
// Each stable ray is a single named construct. Unavailable sources remain blank.
// Scale midpoint is a mathematical reference, never a population mean.
import {PERSONALITY_ASSESSMENT_V13_MODULES as modules} from './personality-assessment-v13.mjs'
const a=(key,dimension,ru,en,es,reverse=false)=>({key,dimension,label:{ru,en,es},reverse})
const p=(key,ru,en,es)=>a(key,null,ru,en,es)
const ma=(d,ru,en,es)=>a('brief-maia-2','trait.brief_maia2.'+d,ru,en,es)
const ipc=(d,ru,en,es)=>a('ipip-ipc-32','trait.ipipipc.'+d,ru,en,es)
const trait=(d,ru,en,es)=>a('mini-ipip-20','trait.'+d,ru,en,es)
const map=[
 [p('who-5','Благополучие','Well-being','Bienestar'),a('phq-9','symptoms.phq9.total','Депрессивные симптомы (меньше)','Lower depressive symptoms','Menos síntomas depresivos',true),a('gad-7','symptoms.gad7.total','Тревожные симптомы (меньше)','Lower anxiety symptoms','Menos síntomas de ansiedad',true)],
 [p('brs','Восстановление после стресса','Stress recovery','Recuperación del estrés'),a('k6','symptoms.k6.total','Дистресс (меньше)','Lower distress','Menor malestar',true),a('cbi-personal','symptoms.cbi_personal.total','Истощение (меньше)','Lower exhaustion','Menor agotamiento',true)],
 [a('ipip-attending-to-emotions-10','trait.ipip.attending_to_emotions','Внимание к эмоциям','Attention to emotions','Atención a emociones'),a('erq','*reappraisal','Переоценка','Reappraisal','Reevaluación'),a('erq','*suppression','Подавление выражения','Expressive suppression','Supresión expresiva')],
 [ma('body_listening','Слушание тела','Body listening','Escucha corporal'),ma('trusting','Доверие телу','Body trust','Confianza corporal'),a('cdc-hrqol-4','resources.hrqol4.healthy_days_index','Здоровые дни','Healthy days','Días saludables')],
 [a('mspss','*total','Социальная поддержка','Social support','Apoyo social'),a('mspss','*family','Поддержка семьи','Family support','Apoyo familiar'),p('three-item-loneliness','Одиночество','Loneliness','Soledad')],
 [p('csi-4','Удовлетворённость отношениями','Relationship satisfaction','Satisfacción relacional'),a('ecr-rs','*anxiety','Тревога привязанности','Attachment anxiety','Ansiedad de apego'),a('ecr-rs','*avoidance','Избегание близости','Attachment avoidance','Evitación de apego')],
 [a('ipip-empathic-concern-10','trait.ipip.empathic_concern','Эмпатическая забота','Empathic concern','Preocupación empática'),a('ipip-responsive-distress-10','trait.ipip.responsive_distress','Эмоциональный отклик на дистресс','Responsive distress','Malestar empático'),null],
 [ipc('lm','Дружелюбие','Warm agreeableness','Amabilidad'),ipc('pa','Доминирование','Assured dominance','Dominancia'),ipc('no','Общительность','Gregariousness','Sociabilidad')],
 [a('rses-10','resources.rses_10.total','Самооценка','Self-esteem','Autoestima'),a('scs-sf','resources.scs_sf.total','Самосострадание','Self-compassion','Autocompasión'),null],
 [trait('conscientiousness','Добросовестность','Conscientiousness','Responsabilidad'),trait('intellect_imagination','Открытость / воображение','Intellect / imagination','Intelecto / imaginación'),trait('extraversion','Экстраверсия','Extraversion','Extraversión')],
 [a('ipip-locus-of-control-internality-10','trait.ipip.locus_of_control_internality','Внутренний локус контроля','Internal locus of control','Locus de control interno'),a('saps','*standards','Личные стандарты','Personal standards','Estándares personales'),a('saps','*discrepancy','Расхождение с ожиданиями','Discrepancy','Discrepancia')],
 [a('mlq','*presence','Наличие смысла','Presence of meaning','Presencia de sentido'),a('mlq','*search','Поиск смысла','Search for meaning','Búsqueda de sentido'),null],
 [a('ipip-aspect-industriousness-10','trait.bfas.industriousness','Трудолюбие','Industriousness','Laboriosidad'),p('gse','Самоэффективность','Self-efficacy','Autoeficacia'),null],
 [a('ipip-optimism-10','trait.ipip.optimism','Оптимизм','Optimism','Optimismo'),p('flourishing-scale','Психологическое процветание','Flourishing','Florecimiento'),null],
 [a('cfpb-financial-wellbeing-5','resources.financial_wellbeing.cfpb_short','Финансовое благополучие','Financial well-being','Bienestar financiero'),null,null],
 [p('swls','Удовлетворённость жизнью','Life satisfaction','Satisfacción vital'),null,null]
]
export const PERSONALITY_STAR_VERSION='v13.1-descriptive-rays-v1'
export const PERSONALITY_STAR_AXES=Object.freeze(modules.flatMap((m,group)=>m.lessons.flatMap((lesson,i)=>map[group*4+i].map((spec,j)=>Object.freeze({id:lesson.id+':'+j,group,main:j===0,lesson:lesson.title,slotId:lesson.tests.find(t=>t.definitionKey===spec?.key)?.slotId??null,...spec})))))

// Only values already admitted by v13Progress (owner, immutable pin, receipt,
// verified canonical result). Match instrument language explicitly; never average translations.
// Unknown or non-numeric dimensions stay empty. No substitutions.
export function buildPersonalityStar(progress,{expanded=false,instrumentLocale='en'}={}){
 return PERSONALITY_STAR_AXES.filter(axis=>expanded||axis.main).map(axis=>{
  const empty={...axis,value:null,reference:null,personalMean:null,meanCount:0,raw:null,source:null}
  if(!axis.slotId||!axis.dimension&&axis.key==null)return empty
  const measured=progress?.get(axis.slotId)?.measured
  const rows=(Array.isArray(measured)?measured:[]).filter(r=>r?.instrumentLocale===instrumentLocale&&r.definitionKey===axis.key&&Number.isFinite(Date.parse(r.measurementAt))).slice().sort((a,b)=>Date.parse(b.measurementAt)-Date.parse(a.measurementAt)||String(b.id).localeCompare(String(a.id)))
  const result=rows[0]
  if(!result||!Array.isArray(result.dimensions))return empty
  // A suffix is accepted only when unique, on an exact pinned instrument.
  const dims=result.dimensions.filter(d=>typeof d?.key==='string'&&(axis.dimension===null?result.dimensions.length===1:axis.dimension.startsWith('*')?d.key.endsWith('.'+axis.dimension.slice(1)):d.key===axis.dimension))
  const d=dims.length===1?dims[0]:null
  if(!d||![d.min,d.max,d.value].every(Number.isFinite)||d.max<=d.min||d.value<d.min||d.value>d.max)return empty
  const normalize=v=>100*(axis.reverse?1-(v-d.min)/(d.max-d.min):(v-d.min)/(d.max-d.min))
  const same=['accountId','definitionId','definitionVersion','contentHash','instrumentLocale','translationVersion','scoringKey','scoringVersion','resultVersion','timeframe']
  const prior=rows.slice(1).filter(r=>Date.parse(r.measurementAt)<Date.parse(result.measurementAt)&&same.every(k=>r[k]===result[k])).map(r=>r.dimensions?.find(x=>x.key===d.key&&x.min===d.min&&x.max===d.max&&x.unit===d.unit&&x.direction===d.direction&&Number.isFinite(x.value)&&x.value>=d.min&&x.value<=d.max)).filter(Boolean)
  const personalMean=prior.length>=2?prior.reduce((sum,x)=>sum+normalize(x.value),0)/prior.length:null
  return {...axis,value:normalize(d.value),reference:50,personalMean,meanCount:prior.length,raw:{value:d.value,min:d.min,max:d.max,label:d.label||d.key},source:{id:result.id,date:result.measurementAt,locale:result.instrumentLocale,key:d.key}}
 })
}
export function starGeometry(axes,radius=100,center=120){
 const xy=(i,v)=>{const angle=-Math.PI/2+2*Math.PI*i/axes.length;return [center+Math.cos(angle)*radius*v/100,center+Math.sin(angle)*radius*v/100]}
 const points=axes.map((a,i)=>({...a,outer:xy(i,100),point:a.value===null?null:xy(i,a.value),meanPoint:Number.isFinite(a.personalMean)?xy(i,a.personalMean):null}))
 const rings=[25,50,75,100].map(v=>axes.map((_,i)=>xy(i,v)))
 const segments=points.flatMap((a,i)=>a.point&&points[(i+1)%points.length].point?[[a.point,points[(i+1)%points.length].point]]:[])
 const meanSegments=points.flatMap((a,i)=>a.meanPoint&&points[(i+1)%points.length].meanPoint?[[a.meanPoint,points[(i+1)%points.length].meanPoint]]:[])
 return {points,rings,segments,meanSegments,complete:points.length>0&&points.every(a=>a.point!==null)}
}
