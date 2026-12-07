import 'server-only'
import {transaction} from './database.js'
import {COACH_SKILLS_VERSION,COACH_SKILL_LEVELS_VERSION,normalizePublishedCoachSkillRows} from '../coaching/coach-dialogue-skills.mjs'
import {validCoachSkillScope} from '../personal-coaching/coach-skill-preferences.mjs'
const cache=new Map()
const sql=`select d.skill_key,s.score,m.delta,
 (select jsonb_agg(b.instruction order by b.band) from app_private.hh_coach_skill_bands b where b.release_id=d.release_id and b.skill_key=d.skill_key) as full,
 (select jsonb_agg(b.compact_instruction order by b.band) from app_private.hh_coach_skill_bands b where b.release_id=d.release_id and b.skill_key=d.skill_key) as compact,
 (select jsonb_agg(l.instruction order by l.score) from app_private.hh_coach_skill_levels l where l.release_id=d.release_id and l.skill_key=d.skill_key and l.level_version=$4) as levels,
 (select jsonb_agg(l.compact_instruction order by l.score) from app_private.hh_coach_skill_levels l where l.release_id=d.release_id and l.skill_key=d.skill_key and l.level_version=$4) as compact_levels
 from app_private.hh_coach_skill_definitions d
 join app_private.hh_coach_skill_scores s on s.release_id=d.release_id and s.skill_key=d.skill_key and s.persona_id=$2
 join app_private.hh_coach_skill_modifiers m on m.release_id=d.release_id and m.skill_key=d.skill_key and m.mode=$3
 where d.release_id=$1 order by d.ordinal`
export async function readPublishedSkillEditorial(config,actor,personaId,mode){
 if(!config||!actor?.id||!validCoachSkillScope(personaId,mode))return null
 const key=COACH_SKILLS_VERSION+':'+COACH_SKILL_LEVELS_VERSION+':'+personaId+':'+mode,prior=!config.test?cache.get(key):null
 if(prior?.config===config&&prior.expires>Date.now())return prior.value
 try{
  const rows=await transaction(config,actor,async db=>{
   await db.query("SET LOCAL statement_timeout='1200ms'")
   return (await db.query(sql,[COACH_SKILLS_VERSION,personaId,mode,COACH_SKILL_LEVELS_VERSION])).rows
  })
  const value=normalizePublishedCoachSkillRows(rows,personaId,mode)
  if(!config.test)cache.set(key,{config,value,expires:Date.now()+(value?300000:30000)})
  return value
 }catch{return null}
}
