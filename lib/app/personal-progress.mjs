import {expressRelaxJournalProgress,expressRelaxNoteClosed} from '../coaching/express-relax.mjs'
import {readRelaxTensionNote,tensionChange,validTensionTopic} from '../coaching/relax-tension-rating.mjs'
import {gameNotes,decodeSavedGame,daybookGames} from './anti-stress-daybook-games.mjs'
import {guideGoalV2Progress,parseGuideEntry} from './daybook-guide.mjs'
import {readProgressEvent,PERSONAL_SKILLS,EXPRESS_PRACTICES,expressPracticeProgressLabel} from './personal-progress-events.mjs'
import {assignedProgressRecords} from './personal-progress-assigned.mjs'

export const PERIODS=Object.freeze([7,30,90,'all'])
const dayNumber=value=>{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null
 const d=Date.parse(value+'T00:00:00Z')
 return Number.isFinite(d)&&new Date(d).toISOString().slice(0,10)===value?d/86400000:null
}
export function progressWeekBounds(today,offset=0){
 const end=dayNumber(today)
 if(end===null||!Number.isInteger(offset)||offset<0||offset>104)return null
 const weekday=(new Date(end*86400000).getUTCDay()+6)%7
 const monday=end-weekday-offset*7
 const iso=n=>new Date(n*86400000).toISOString().slice(0,10)
 return {start:iso(monday),end:iso(Math.min(end,monday+6)),offset}
}
const sort=(a,b)=>a.day.localeCompare(b.day)||a.at.localeCompare(b.at)||a.id.localeCompare(b.id)
const time=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?value:''
const metric=n=>Number.isInteger(n)&&n>=0&&n<=10?n:null
export function normalizeProgressEntries(entries){
 const seen=new Map(),duplicates=new Set()
 for(const row of Array.isArray(entries)?entries:[]){
  if(typeof row?.id!=='string'||!row.id||!Number.isSafeInteger(row.revision)||row.revision<1||dayNumber(row.localDay)===null)continue
  if(seen.has(row.id)){duplicates.add(row.id);continue}
  seen.set(row.id,row)
 }
 return {entries:[...seen.values()].filter(row=>!duplicates.has(row.id)),conflict:duplicates.size>0}
}
const SKILLS={
 'external-grounding':['grounding','Inner grounding','Внутренняя опора','Apoyo interior'],
 'gentle-muscle-release':['relaxation','Body relaxation','Телесное расслабление','Relajación corporal'],
 'self-compassion':['self-support','Self-support','Самоподдержка','Autoapoyo'],
 'mental-unloading':['mental-clarity','Mental clarity','Ясность мыслей','Claridad mental'],
 'quiet-observation':['attention','Attention regulation','Управление вниманием','Regulación de la atención'],
 'pleasant-sensory-imagery':['resources','Resource awareness','Внутренние ресурсы','Recursos interiores'],
 'small-voluntary-action':['next-step','Small achievable steps','Посильные шаги','Pequeños pasos']
}
export function buildPersonalProgress(entries,{complete=false,locale='en',today,period=7,topic='general',course='all',goalIds=[],fromDay=null}={}){
 const norm=normalizeProgressEntries(entries),rows=norm.entries
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 const now=dayNumber(today),p=PERIODS.includes(period)?period:7
 const start=dayNumber(fromDay)
 const inPeriod=day=>{const n=dayNumber(day);return n!==null&&now!==null&&n<=now&&(start===null?(p==='all'||now-n<p):n>=start)}
 const datedRows=rows.filter(row=>now!==null&&dayNumber(row.localDay)<=now)
 const express=expressRelaxJournalProgress(datedRows,{complete:complete&&!norm.conflict})
 const attempts=[],skills=[]
 for(const {lesson,notes,reviewed} of express.lessons){
  const skill=SKILLS[lesson.methodId]
  if(skill)skills.push({id:skill[0],name:skill[lang==='ru'?2:lang==='es'?3:1],coachId:lesson.coachId,level:reviewed?1:0,reviewed:Boolean(reviewed)})
  for(const row of notes){
   const value=readRelaxTensionNote(row),before=metric(value?.before),after=metric(value?.after)
   const topic=validTensionTopic(value?.topic)?value.topic:null
   const tags=row.tags.filter(t=>typeof t==='string'&&t.startsWith('coach-rating-'))
   const stars=tags.length===1&&/^coach-rating-[1-5]$/.test(tags[0])?Number(tags[0].slice(-1)):null
   attempts.push({id:row.id,course:'express-relax',coachId:lesson.coachId,day:row.localDay,at:time(row.createdAt)||time(row.updatedAt),topic,before,after,delta:topic?tensionChange(before,after):null,closed:expressRelaxNoteClosed(row),stars})
  }
 }
 attempts.sort(sort)
 const practices=[]
 for(const day of [1,2,3])for(const game of daybookGames(lang,day)){
  const notes=gameNotes(rows,day,game.id)
  // The workbook refuses duplicate task notes. Do not credit either.
  if(notes.length===1&&decodeSavedGame(notes[0],day,game.id)!==null){
   const row=notes[0];practices.push({id:row.id,course:'anti-stress',day:row.localDay,at:time(row.createdAt)||time(row.updatedAt),name:game.title,exercise:day+'-'+game.id})
  }
 }
 const events=rows.map(readProgressEvent).filter(Boolean).map(e=>({...e,at:time(e.at)})).sort(sort)
 const checkins=events.filter(e=>e.type==='checkin'&&e.metric!=='goal-progress'&&inPeriod(e.day))
 const independent=events.filter(e=>e.type==='practice'&&inPeriod(e.day)).map(e=>({...e,course:'express-relax',exercise:e.coachId,name:expressPracticeProgressLabel(e,lang)}))
 const skillReports=events.filter(e=>e.type==='skill'&&now!==null&&dayNumber(e.day)<=now)
 for(const [id,labels] of Object.entries(PERSONAL_SKILLS)){
  const latest=skillReports.filter(e=>e.skill===id).at(-1)
  const existing=skills.find(s=>s.id===id)
  if(latest){if(existing)Object.assign(existing,{level:latest.level,selfReported:true,reportedAt:latest.day});else skills.push({id,name:labels[lang],level:latest.level,selfReported:true,reportedAt:latest.day})}
 }
 const goals=[]
 for(const goalId of new Set(Array.isArray(goalIds)?goalIds:[])){
  if(typeof goalId!=='string'||!goalId)continue
  const current=guideGoalV2Progress(datedRows,goalId)
  if(current){const ratings=events.filter(e=>e.type==='checkin'&&e.metric==='goal-progress'&&e.goalId===goalId&&dayNumber(e.day)<=now);goals.push({id:goalId,completed:current.completed,total:current.total,percent:current.percent,next:current.next,ratings})}
 }
 const showExpress=course==='all'||course==='express-relax'
 const visibleAttempts=showExpress?attempts.filter(a=>inPeriod(a.day)):[]
 const visiblePractices=course==='all'||course==='anti-stress'?practices.filter(a=>inPeriod(a.day)).sort(sort):[]
 const assigned=showExpress?assignedProgressRecords(rows):{records:[],unverified:0}
 const assignedRuns=assigned.records.filter(a=>inPeriod(a.day)).map(a=>({...a,name:EXPRESS_PRACTICES[a.coachId][lang]}))
 const topics=[...new Set(visibleAttempts.filter(a=>a.topic&&(a.before!==null||a.after!==null)).map(a=>a.topic))]
 const selectedTopic=topics.includes(topic)?topic:topics[0]||null
 const series=visibleAttempts.filter(a=>selectedTopic!==null&&a.topic===selectedTopic&&(a.before!==null||a.after!==null))
 const latest=visibleAttempts.filter(a=>a.before!==null||a.after!==null).at(-1)||null
 const closed=visibleAttempts.filter(a=>a.closed).length
 // Do not automatically recommend a method just because a feedback note exists.
 // Offer source review or the next actual goal task, never infer comfort from a rating.
 const recommendation=!complete||norm.conflict?null:latest&&latest.delta!==null&&latest.delta>0?{kind:'review',coachId:latest.coachId}:['all','goal'].includes(course)&&goals.some(g=>g.next)?{kind:'goal',goalId:goals.find(g=>g.next).id}:showExpress&&attempts.length?{kind:'review',coachId:attempts.at(-1).coachId}:null
 return {complete:complete===true&&!norm.conflict,conflict:norm.conflict,topics,selectedTopic,latest,series,attempts:visibleAttempts,closed,
  practices:visiblePractices,assigned:assignedRuns,assignedUnverified:assigned.unverified,independent:showExpress?independent:[],checkins:course==='all'?checkins:[],skills:showExpress?skills:[],goals:course==='all'||course==='goal'?goals:[],
  recommendation,reviewedMethods:express.count,paired:series.filter(a=>a.delta!==null).length,
  achievements:[...(closed>0?['first-result']:[]),...(visiblePractices.length>0?['first-practice']:[]),...(visiblePractices.length>=5?['five-practices']:[]),...(showExpress&&(independent.length>0||assignedRuns.some(r=>r.status==='completed'))?['independent']:[]),...(showExpress&&express.count===7&&express.lessons.every(l=>l.reviewed&&inPeriod(l.reviewed.localDay))?['seven-methods']:[]),...(showExpress&&skills.some(s=>s.selfReported&&s.level===4&&inPeriod(s.reportedAt))?['self-assessed-skill']:[]),...(['all','goal'].includes(course)&&goals.some(g=>g.completed>0&&datedRows.some(row=>row.goalId===g.id&&inPeriod(row.localDay)&&parseGuideEntry(row)?.completed===true))?['goal-step']:[])]}
}
export function dailyProgressSeries(series,today,period){
 const end=dayNumber(today)
 if(end===null||!Array.isArray(series))return []
 const valid=series.filter(a=>dayNumber(a.day)!==null&&dayNumber(a.day)<=end).sort(sort)
 const start=period==='all'?(valid.length?dayNumber(valid[0].day):end):end-(PERIODS.includes(period)?period:7)+1
 // The chart uses one rated attempt per day, never combining halves.
 const byDay=new Map(valid.filter(a=>dayNumber(a.day)>=start).map(a=>[a.day,a]))
 return [...byDay.values()].map(a=>({day:a.day,before:metric(a.before),after:metric(a.after),id:a.id}))
}
