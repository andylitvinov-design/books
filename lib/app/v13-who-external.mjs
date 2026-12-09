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
