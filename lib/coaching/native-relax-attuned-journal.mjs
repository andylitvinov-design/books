// Project a reviewed edition into the same Daybook note contract.
// Historical scenario source files are content-addressed and immutable.
import {GUIDED_IMMERSION_RELEASE} from './express-relax-guided-immersion.mjs'
import {validCoachRating} from './coach-session-rating.mjs'
import {validTensionRating,validTensionTopic,tensionTopicLabel} from './relax-tension-rating.mjs'
import {expressRelaxCursorTag} from './express-relax-resume.mjs'
import {attunedExpressProtocolIdentity,attunedExpressProtocolMetadataLine} from './express-relax-protocol-identity.mjs'
import {nativeAttunedRelaxProtocolFields,nativeAttunedRelaxScenario} from './native-relax-attuned-capture.mjs'

function invalid(){throw Error('RELAX_PREFERENCE_JOURNAL')}
export function attunedRelaxJournal(snapshot,{timezone,localDay,exclude=[]}={}){
 const {id,coachId,locale,rows,tension,tensionTopic,coachRating,resumeCursor}=snapshot
 const identity=attunedExpressProtocolIdentity(coachId,snapshot.releaseId),scenario=nativeAttunedRelaxScenario(snapshot)
 if(!identity||scenario?.status!=='course'||!['ru','en'].includes(locale)||snapshot.version!==identity.version||
    snapshot.program!=='anti-stress'||snapshot.courseSessionId!=='anti_stress_mini'||snapshot.mode!=='relax-preferences'||
    !id||typeof id!=='string'||!Array.isArray(rows)||!Array.isArray(exclude))invalid()
 const fields=nativeAttunedRelaxProtocolFields(snapshot),seen=new Set()
 const ru=locale==='ru'
 const lines=[scenario.title+' · '+coachId,attunedExpressProtocolMetadataLine(coachId,locale,snapshot.releaseId),'Express Relax',
  ru?'Проверенные пользователем нейтральные варианты упражнения. Не медицинский или личный терапевтический протокол.':
   'User-reviewed neutral exercise choices. Not a medical or personal therapy record.']
 for(const row of rows){
  if(exclude.includes(row.fieldId))continue
  const field=fields.find(f=>f.id===row.fieldId)
  if(!field||seen.has(field.id)||row.label!==field.label)invalid()
  const skipped=row.status==='skipped'
  if(skipped?row.value!=='':row.status!=='candidate'||!field.options.some(o=>o.value===row.value))invalid()
  seen.add(field.id)
  lines.push(field.label+': '+(skipped?(ru?'Пропущено':'Skipped'):row.value))
 }
 // The released protocol uses a stable lesson binding. The longer edition stays isolated.
 const tags=['native-practice','relax-preferences','anti_stress_mini','express-relax',snapshot.releaseId===GUIDED_IMMERSION_RELEASE?identity.lessonId:'held-'+identity.lessonId]
 if(resumeCursor!==undefined){
  if(!['start_permission','complete'].includes(resumeCursor)&&!(scenario.format==='express'&&resumeCursor==='practice_feedback'))invalid()
  tags.push(expressRelaxCursorTag(resumeCursor))
 }
 if(coachRating!==undefined){
  if(!validCoachRating(coachRating))invalid()
  tags.push('coach-rating-'+coachRating)
 }
 if(tension!==undefined&&(!tension||typeof tension!=='object'||Object.keys(tension).sort().join(',')!=='after,before'||
    !Object.values(tension).every(v=>v===null||validTensionRating(v))))invalid()
 const rated=tension&&Object.values(tension).some(validTensionRating)
 if(tensionTopic!==undefined&&(!rated||!validTensionTopic(tensionTopic)))invalid()
 if(!seen.size&&!rated&&coachRating===undefined&&resumeCursor===undefined)invalid()
 if(rated){
  tags.push('relax-tension-v1')
  lines.push(ru?'Личная самооценка (0–10; не передаётся в голосовую модель)':'Private self-rating (0–10; not sent to the voice model)')
  if(tensionTopic!==undefined){
   tags.push('relax-topic-'+tensionTopic)
   lines.push((ru?'Тема самооценки: ':'Self-rating topic: ')+tensionTopicLabel(tensionTopic,locale))
  }
  if(validTensionRating(tension.before))lines.push((ru?'Напряжение до: ':'Tension before: ')+tension.before+'/10')
  if(validTensionRating(tension.after))lines.push((ru?'Напряжение после: ':'Tension after: ')+tension.after+'/10')
 }
 if(coachRating!==undefined)lines.push((ru?'Оценка сессии с коучем: ':'Coach session rating: ')+coachRating+'/5')
 return {id,revision:0,text:lines.join('\n\n'),tags,kind:'note',locale,timezone,localDay,goalId:null}
}
