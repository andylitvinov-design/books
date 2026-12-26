// A rating is a person's explicit self-report, never inferred from voice tone.
const words={
 en:['zero','one','two','three','four','five','six','seven','eight','nine','ten'],
 ru:['ноль','один','два','три','четыре','пять','шесть','семь','восемь','девять','десять'],
 es:['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez']
}
export const validTensionRating=value=>Number.isInteger(value)&&value>=0&&value<=10
const topics={"body":["Телесное напряжение","Physical tension","Tensión física"],"anxiety":["Тревога или страх","Anxiety or fear","Ansiedad o miedo"],"emotion":["Эмоции","Emotions","Emociones"],"thoughts":["Перегрузка мыслями","Mental overload","Sobrecarga mental"],"fatigue":["Усталость","Fatigue","Fatiga"],"relationships":["Напряжение в отношениях","Relationship tension","Tensión en las relaciones"],"general":["Общий стресс","General stress","Estrés general"],"other":["Другое","Other","Otro"]}
export const RELAX_TENSION_TOPICS=Object.freeze(Object.keys(topics))
export const validTensionTopic=value=>typeof value==='string'&&Object.hasOwn(topics,value)
export const tensionTopicLabel=(value,locale)=>validTensionTopic(value)?topics[value][locale==='ru'?0:locale==='es'?2:1]:null
const normalize=value=>typeof value==='string'?value.normalize('NFKC').toLowerCase().trim().replace(/[.!?…]+$/u,'').trim().replace(/\s+/gu,' '):''
export function parseTensionRating(value,locale='en'){
 if(validTensionRating(value))return value
 if(typeof value!=='string'||value.length>80||!Object.hasOwn(words,locale)||/[?¿？«»“”"]/u.test(value))return null
 let v=normalize(value)
 const filler={en:/^well,? /u,ru:/^ну,? /u,es:/^pues,? /u}[locale]
 v=v.replace(filler,'')
 // Local ASR may preserve a full grammatical preamble. Accept only these
 // explicit forms and one optional approximation, followed by a single score.
 // The subsequent exact scale check and user confirmation remain unchanged.
 const prefix={en:/^(?:(?:i would say|i['’]d say|i(?: would)? rate (?:it|my tension)(?: at)?),? )?(?:(?:about|around|approximately) )?(?:at )?/u,ru:/^(?:(?:я бы сказал[а]?|я оцениваю (?:сво[её] )?напряжение|наверное),? )?(?:(?:примерно|около|где-то) )?(?:на )?/u,es:/^(?:aproximadamente |unos |diría que )/u}[locale]
 const suffix={en:/ (?:points? out of (?:10|ten)|out of (?:10|ten)|points?)$/u,ru:/ (?:балл(?:а|ов)? из (?:10|десяти)|из (?:10|десяти)|балл(?:а|ов)?)$/u,es:/ (?:puntos? de (?:10|diez)|de (?:10|diez)|puntos?)$/u}[locale]
 v=v.replace(prefix,'').replace(suffix,'').replace(/\s*\/\s*10$/u,'')
 if(/^(?:10|[0-9])$/u.test(v))return Number(v)
 if(locale==='ru'&&v==='нуль')return 0
 if(locale==='ru'&&v==='единица')return 1
 const i=words[locale].indexOf(v);return i<0?null:i
}
// Qualitative descriptions are not measurements. Offer an editable starting
// point only; a deliberate numeric confirmation is required before saving.
export function suggestTensionRating(value,locale='en'){
 const v=normalize(value)
 const map={en:{'no tension':0,'mild':2,'mild tension':2,'moderate':5,'moderate tension':5,'strong':8,'strong tension':8,'very strong tension':9},ru:{'нет напряжения':0,'слабое':2,'слабое напряжение':2,'небольшое напряжение':2,'среднее':5,'среднее напряжение':5,'умеренное напряжение':5,'сильное':8,'сильное напряжение':8,'очень сильное напряжение':9},es:{'sin tensión':0,'leve':2,'tensión leve':2,'moderada':5,'tensión moderada':5,'fuerte':8,'tensión fuerte':8,'tensión muy fuerte':9}}
 return Object.hasOwn(map,locale)&&Object.hasOwn(map[locale],v)?map[locale][v]:null
}
export function tensionChange(before,after){return validTensionRating(before)&&validTensionRating(after)?after-before:null}

// Read only the canonical self-rating lines in an owner-editable Daybook note.
// Never combine values from different attempts or guess a missing value.
export function readRelaxTensionNote(note){
 if(note?.kind!=='note'||!Array.isArray(note.tags)||!(note.tags.includes('express-relax')||note.tags.includes('anti_stress_mini_caesar'))||!note.tags.includes('relax-tension-v1')||typeof note.text!=='string')return null
 const lines=note.text.split(/\r?\n/u)
 const groups={ru:['Напряжение до: ','Напряжение после: '],en:['Tension before: ','Tension after: '],es:['Tensión antes: ','Tensión después: ']}
 if(!Object.hasOwn(groups,note.locale))return null
 // Imported ES records can retain canonical English labels, but never mix labels.
 const detected=Object.entries(groups).filter(([,pair])=>lines.some(line=>pair.some(label=>line.startsWith(label))))
 if(detected.length!==1||!(detected[0][0]===note.locale||note.locale==='es'&&detected[0][0]==='en'))return null
 const labels=detected[0][1]
 const read=label=>{
  const matching=lines.filter(line=>line.startsWith(label))
  if(matching.length!==1)return null
  const value=matching[0].slice(label.length)
  return /^(?:10|[0-9])\/10$/u.test(value)?Number(value.split('/')[0]):null
 }
 const before=read(labels[0]),after=read(labels[1])
 const topicTags=note.tags.filter(tag=>typeof tag==='string'&&tag.startsWith('relax-topic-'))
 if(topicTags.length>1)return null
 const topic=topicTags.length===1?topicTags[0].slice('relax-topic-'.length):null
 if(topicTags.length&& !validTensionTopic(topic))return null
 return before===null&&after===null?null:{before,after,...(topic?{topic}:{})}
}

