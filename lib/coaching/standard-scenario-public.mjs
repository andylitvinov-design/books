import {STANDARD_SCENARIO_PUBLIC_ROWS} from './scenario-modules/public-index.mjs'
import {NEW_YEAR_DREAM_LIVE_ID,NEW_YEAR_RESOURCE_LIVE_ID,NEW_YEAR_DREAM_LIVE_SECONDS} from './new-year-dream-live-id.mjs'
export const STANDARD_SCENARIO_GROUP_ID='standard-modules'
export const STANDARD_SCENARIO_SECONDS=1200
export const standardScenarioDurationSeconds=id=>id===NEW_YEAR_RESOURCE_LIVE_ID?NEW_YEAR_DREAM_LIVE_SECONDS:STANDARD_SCENARIO_SECONDS
const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value)}return value}
const ordered=STANDARD_SCENARIO_PUBLIC_ROWS.slice().sort((a,b)=>a.slug<b.slug?-1:a.slug>b.slug?1:a.edition-b.edition)
const standalone=ordered.filter(row=>!row.program)
const latest=new Map(standalone.map(row=>[row.slug,row.id]))
const current=standalone.filter(row=>latest.get(row.slug)===row.id)
const number=new Map(current.map((row,i)=>[row.id,i+1]))
export const STANDARD_SCENARIO_TOPICS=freeze(ordered.map(row=>({...row,programId:STANDARD_SCENARIO_GROUP_ID,number:row.program?.number??number.get(row.id)??1})))
const topics=new Map(STANDARD_SCENARIO_TOPICS.map(row=>[row.id,row]))
if(topics.size!==STANDARD_SCENARIO_TOPICS.length)throw Error('STANDARD_SCENARIO_PUBLIC_DUPLICATE')
export const standardScenarioTopic=id=>typeof id==='string'?topics.get(id)??null:null
// Presentation only: not admission, consent, confirmation or storage authority.
export const standardScenarioInteraction=(id,kind)=>standardScenarioTopic(id)?.interactions?.find(row=>row.kind===kind)??null
export const STANDARD_SCENARIO_GROUP=freeze({id:STANDARD_SCENARIO_GROUP_ID,title:{en:'Additional sessions',ru:'Дополнительные сессии',es:'Sesiones adicionales'},sessions:STANDARD_SCENARIO_TOPICS.filter(row=>!row.program&&row.id!==NEW_YEAR_DREAM_LIVE_ID&&latest.get(row.slug)===row.id)})
const byProgram=new Map()
for(const topic of STANDARD_SCENARIO_TOPICS){
 if(!topic.program)continue
 const p=topic.program
 if(!byProgram.has(p.id))byProgram.set(p.id,{id:p.id,slug:p.slug,edition:p.edition,title:p.title,description:p.description,access:p.access,sessions:[]})
 byProgram.get(p.id).sessions.push(topic)
}
for(const group of byProgram.values()){
 group.sessions.sort((a,b)=>a.number-b.number)
 if(group.sessions.some((topic,i)=>topic.number!==i+1||topic.program.count!==group.sessions.length||
  topic.program.slug!==group.slug||topic.program.edition!==group.edition||topic.program.access!==group.access||
  JSON.stringify(topic.program.title)!==JSON.stringify(group.title)||JSON.stringify(topic.program.description)!==JSON.stringify(group.description)))throw Error('STANDARD_PROGRAM_PROJECTION_MISMATCH')
 freeze(group)
}
const currentPrograms=new Map()
for(const group of byProgram.values()){
 if(!currentPrograms.has(group.slug)||currentPrograms.get(group.slug).edition<group.edition)currentPrograms.set(group.slug,group)
}
export const STANDARD_PROGRAM_GROUPS=freeze([...currentPrograms.values()].sort((a,b)=>a.slug<b.slug?-1:a.slug>b.slug?1:0))
// Dreams already owns a stable catalogue slot. Only append unrepresented programs.
export const DREAMS_PROGRAM=STANDARD_PROGRAM_GROUPS.find(g=>g.slug==='dreams')
export const ADDITIONAL_PROGRAM_GROUPS=freeze(STANDARD_PROGRAM_GROUPS.filter(g=>g!==DREAMS_PROGRAM))
export const STANDARD_SCENARIO_GROUPS=freeze([...(STANDARD_SCENARIO_GROUP.sessions.length?[STANDARD_SCENARIO_GROUP]:[]),...STANDARD_PROGRAM_GROUPS])
export const isStandardScenarioGroup=id=>id===STANDARD_SCENARIO_GROUP_ID||byProgram.has(id)
export const standardScenarioProgram=id=>typeof id==='string'?byProgram.get(id)??null:null

// Disabled greeting memory is an explicit no-recall mode, not a failed lookup.
// The host checks resumable drafts first and still confirms the signed challenge.
// This only skips the extra prompt. Voice requires a separate disclosed gesture.
export function standardSessionVoiceFirst(id,locale){
 return ['ru','en'].includes(locale)&&Boolean(standardScenarioTopic(id))
}
export function canAutoEnterStandardScenario(id,intent,preview,{locale=null,voiceOutputReady=false}={}){
 if(standardSessionVoiceFirst(id,locale)&&voiceOutputReady!==true)return false
 return Boolean(standardScenarioTopic(id)&&intent?.autoEnterModule===true&&intent.kind==='course'&&intent.courseSessionId===id&&
   preview?.hasPreviousProtocol===false&&(preview.kind==='none'||
     (preview.kind==='disabled'&&intent.startVoice===true&&intent.smartStartNew!==true)))
}
