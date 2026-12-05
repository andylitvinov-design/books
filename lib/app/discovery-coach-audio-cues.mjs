// Server-side allowlist: only authored public lesson copy, never visitor text.
import {SELF_DISCOVERY_V4,discoveryV4FullSession} from './self-discovery-v4.mjs'
import {PERSONALITY_ASSESSMENT_V8} from './personality-assessment-v8.mjs'
import {PERSONALITY_ASSESSMENT_V13_MODULES} from './personality-assessment-v13.mjs'
import {SELF_DISCOVERY_LESSONS,discoveryLesson} from './self-discovery-lessons.mjs'
import {v4Steps} from './self-discovery-v4-progress.mjs'
import {DISCOVERY_COACH_IDS,v13DiscoveryCoach,v13DiscoveryWelcome,DISCOVERY_WELLBEING_WELCOME} from './discovery-coach-profile.mjs'
const valid=(coachId,text,locale)=>DISCOVERY_COACH_IDS.includes(coachId)&&typeof text==='string'&&text.trim()&&text.length<=2500?{coachId,text,locale}:null
export function discoveryCoachCue(id,locale){
 if(typeof id!=='string'||id.length>220||!['en','ru','es'].includes(locale))return null
 if(id==='wellbeing-v1:welcome'&&locale==='ru')return valid('mira',DISCOVERY_WELLBEING_WELCOME,locale)
 const themed=/^discovery:([a-z-]+):(welcome|question|practice)$/.exec(id)
 if(themed){const row=discoveryLesson(themed[1]);return row?valid(row.coachId,(themed[2]==='practice'?row.practiceGuide:row.prompt)?.[locale],locale):null}
 const old=/^(sd[28]\.m[1-4]\.s[1-4]):(.+)$/.exec(id)
 if(old){
  const row=discoveryV4FullSession(old[1])
  if(!row)return null
  const cue=old[2]
  const text=cue==='welcome'?row.intro[locale]:cue==='insight'?row.insight[locale]:v4Steps(row).find(s=>s.kind==='question'&&s.id===cue)?.question?.prompt?.[locale]
  return valid(row.coach,text,locale)
 }
 for(const curriculumModule of PERSONALITY_ASSESSMENT_V13_MODULES)for(const lesson of curriculumModule.lessons){
  const coach=v13DiscoveryCoach(lesson.id)
  if(id===lesson.id+':welcome')return valid(coach,v13DiscoveryWelcome(lesson,locale),locale)
  const slot=lesson.tests.find(s=>id===s.slotId+':intro')
  if(slot)return valid(coach,slot.scales[locale],locale)
 }
 return null
}
export function discoveryCoachCueIds(){
 return [
  'wellbeing-v1:welcome',
  ...SELF_DISCOVERY_LESSONS.flatMap(r=>['welcome','question','practice'].map(c=>'discovery:'+r.id+':'+c)),
  ...[...SELF_DISCOVERY_V4,...PERSONALITY_ASSESSMENT_V8].flatMap(r=>[r.id+':welcome',r.id+':insight',...v4Steps(r).filter(s=>s.kind==='question').map(s=>r.id+':'+s.id)]),
  ...PERSONALITY_ASSESSMENT_V13_MODULES.flatMap(m=>m.lessons.flatMap(l=>[l.id+':welcome',...l.tests.map(s=>s.slotId+':intro')]))
 ]
}
