// Private, self-entered external WHO-5 scores; never canonical results or completion receipts.
import {importedWho} from './wellbeing-golden.mjs'
import {localJournalDay} from './daybook-journal-contract.mjs'
export const WHO_TAG='sd-v13-who5-external-v1'
const PREFIX='WHO-5 · external self-report / 100\nHH_V13_WHO5_EXTERNAL_V1\n'
const locales=['ru','en','es']
export const whoFormUrl=locale=>'https://www.who.int/'+(locale==='ru'||locale==='es'?locale+'/':'')+'publications/m/item/WHO-UCN-MSD-MHE-2024.01'
export function whoDraft(raw,locale,id,measuredAt,timezone){
 const score=importedWho(raw)
 if(score===null||!locales.includes(locale)||typeof measuredAt!=='string'||!Number.isFinite(Date.parse(measuredAt))||new Date(measuredAt).toISOString()!==measuredAt)throw Error('WHO_SCORE_INVALID')
 return {id,revision:0,text:PREFIX+JSON.stringify({score,measuredAt,source:'who5-2024-self-entered',locale}),tags:[WHO_TAG,'sd-v13-l01'],kind:'note',locale,timezone,localDay:localJournalDay(measuredAt,timezone),goalId:null}
}
export function readWhoEntry(entry){
 if(entry?.kind!=='note'||entry.revision!==1||entry.goalId!==null||!entry.tags?.includes(WHO_TAG)||typeof entry.text!=='string'||!entry.text.startsWith(PREFIX))return null
 try{const data=JSON.parse(entry.text.slice(PREFIX.length));if(!Number.isInteger(data.score)||data.score<0||data.score>100||data.score%4!==0)return null
 const expected=whoDraft(String(data.score/4),data.locale,entry.id,data.measuredAt,entry.timezone)
 if(entry.text!==expected.text||entry.locale!==expected.locale||entry.localDay!==expected.localDay||entry.tags.length!==2||!entry.tags.includes('sd-v13-l01'))return null
 return {...data,id:entry.id}
 }catch{return null}
}
export function latestWhoEntry(entries){return (Array.isArray(entries)?entries:[]).map(readWhoEntry).filter(Boolean).sort((a,b)=>b.measuredAt.localeCompare(a.measuredAt)||b.id.localeCompare(a.id))[0]||null}

// WHO 2024, Scoring: only one suggested follow-up threshold, not severity categories.
// 49, 50 and 51 cannot be obtained from an integer raw total multiplied by four.
const WHO_INTERPRETATION=Object.freeze({
 ru:['Все диапазоны и интерпретации','Ниже предложенного ВОЗ порога','Самооценка благополучия за последние две недели ниже предложенного порога. Стоит обсудить самочувствие со специалистом или пройти дополнительную оценку. Это не диагноз.','Не ниже предложенного ВОЗ порога','Результат не ниже предложенного порога. Это не исключает трудностей: если самочувствие беспокоит, обсудите его со специалистом независимо от балла.','Баллы идут с шагом 4; 49–51 получить нельзя.'],
 en:['All ranges and interpretations','Below WHO’s suggested threshold','Reported well-being over the previous two weeks is below the suggested threshold. Consider a follow-up assessment or discussing how you feel with a qualified professional. This is not a diagnosis.','Not below WHO’s suggested threshold','The score is not below the suggested threshold. This does not rule out difficulties. If your well-being concerns you, talk to a qualified professional regardless of the score.','Scores come in steps of 4, so 49–51 are not possible.'],
 es:['Todos los intervalos y su interpretación','Por debajo del umbral sugerido por la OMS','El bienestar indicado en las últimas dos semanas está por debajo del umbral sugerido. Considera una evaluación adicional o hablar con un profesional. No es un diagnóstico.','No está por debajo del umbral sugerido por la OMS','El resultado no está por debajo del umbral sugerido, pero no descarta dificultades. Si te preocupa tu bienestar, consulta con un profesional independientemente de la puntuación.','La puntuación aumenta de 4 en 4; no se pueden obtener 49–51 puntos.']
})
export function whoScoreInterpretation(score,locale){
 if(!Number.isInteger(score)||score<0||score>100||score%4!==0)return null
 const [title,below,belowMeaning,above,aboveMeaning,note]=Object.hasOwn(WHO_INTERPRETATION,locale)?WHO_INTERPRETATION[locale]:WHO_INTERPRETATION.en
 const rows=[
  {min:0,max:48,raw:'0–12',label:below,meaning:belowMeaning,selected:score<50},
  {min:52,max:100,raw:'13–25',label:above,meaning:aboveMeaning,selected:score>=50}
 ]
 return {title,note,rows,current:rows.find(row=>row.selected)}
}
