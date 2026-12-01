import 'server-only'
import {AppError,requireUUID} from '../assessments/contracts.js'
import {businessLessonBinding,isPaidBusinessOrder,verifiedBusinessOrder} from '../commerce/business-course-binding.mjs'
import {transaction} from './database.js'
import {BUSINESS_DAYBOOK_COACH_GROUP} from '../coaching/business-daybook-coach-scenarios.mjs'
import {hasBusinessDraftParticipation,readBusinessDraftState} from './my-coach-protocol-drafts.js'
import {readSavedProtocolInTransaction} from './personal-coaching.js'

export async function readBusinessCourseLesson(config, actor, runId, lesson, includeReport = false) {
  if (process.env.HH_COURSE_CHECKOUT_SCHEMA_APPROVED !== 'true') {
    throw new AppError('BUSINESS_COURSE_PURCHASE_UNAVAILABLE', 503)
  }
  return transaction(config, actor, async db => {
    const order = await verifiedBusinessOrder(db, actor, runId)
    const binding = businessLessonBinding(order, actor.id, lesson)
    if (!includeReport) {
      const saved = await db.query('select 1 from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2', [actor.id, binding.protocolId])
      if (saved.rowCount) return {accountId:actor.id, binding, draft:null, completed:true}
      const draft = await readBusinessDraftState(db, actor, config, binding)
      return {accountId:actor.id, binding, draft:draft.summary, completed:draft.closed}
    }
    const protocol = await readSavedProtocolInTransaction(db, actor, config, binding.protocolId)
    if (protocol && (protocol.courseSessionId !== binding.courseSessionId ||
        protocol.courseScenarioVersion !== binding.courseScenarioVersion)) {
      throw new AppError('BUSINESS_COURSE_REPORT_UNAVAILABLE', 409)
    }
    const closed = Boolean(protocol) || (await db.query("select 1 from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2 and state<>'active'", [actor.id,binding.protocolId])).rowCount > 0
    return {accountId:actor.id, binding, protocol, closed}
  })
}

export async function listStartedBusinessCourseRuns(config,actor,before=null){
  if(process.env.HH_COURSE_CHECKOUT_SCHEMA_APPROVED!=='true')return {courses:[],nextCursor:null}
  const cursor=before===null?null:requireUUID(before).toLowerCase()
  return transaction(config,actor,async db=>{
    const {rows:orders}=await db.query(`select id,cart_hash,items,currency,total_minor,status,verified_receipt_digest
      from app_private.course_purchase_orders
      where account_id=$1 and status='paid' and items @> $2::jsonb and ($3::uuid is null or id<$3::uuid)
      order by id desc limit 21`,[actor.id,JSON.stringify([{id:'coach-business'}]),cursor])
    const page=orders.slice(0,20),nextCursor=orders.length>20?page.at(-1).id:null
    const runs=page.filter(isPaidBusinessOrder).map(order=>({
      id:order.id,lessons:BUSINESS_DAYBOOK_COACH_GROUP.sessions.map((_,i)=>businessLessonBinding(order,actor.id,i+1))
    }))
    const ids=runs.flatMap(run=>run.lessons.map(lesson=>lesson.protocolId))
    if(!ids.length)return {courses:[],nextCursor}
    const archives=await db.query('select protocol_id from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=any($2::uuid[])',[actor.id,ids])
    const drafts=await db.query("select protocol_id,revision,state,case when state='active' then payload_ciphertext end as payload_ciphertext,updated_at from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=any($2::uuid[])",[actor.id,ids])
    const reviewed=new Set(archives.rows.map(r=>r.protocol_id))
    const draftByProtocol=new Map(drafts.rows.map(r=>[r.protocol_id,r]))
    const courses=[]
    for(const run of runs){
      const lessons=run.lessons.map(binding=>{
        const row=draftByProtocol.get(binding.protocolId)
        let state='not_started'
        if(reviewed.has(binding.protocolId))state='completed'
        else if(row&&row.state!=='active')state='closed'
        else if(row&&hasBusinessDraftParticipation(row,actor,config,binding))state='active'
        return {lesson:binding.lesson,state}
      })
      if(!lessons.some(lesson=>lesson.state==='completed'||lesson.state==='active'))continue
      const done=lessons.filter(lesson=>lesson.state==='completed').length
      const current=lessons.find(lesson=>lesson.state==='active')??lessons.find(lesson=>lesson.state==='not_started')
      courses.push({kind:'business-coaching',key:'business-coaching:'+run.id,id:run.id,state:done===lessons.length?'completed':current?'active':'closed',
        done,total:lessons.length,percent:Math.floor(100*done/lessons.length),day:current?.lesson??null,
        title:BUSINESS_DAYBOOK_COACH_GROUP.title,lessons:lessons.map(lesson=>({...lesson,title:BUSINESS_DAYBOOK_COACH_GROUP.sessions[lesson.lesson-1].title}))})
    }
    return {courses,nextCursor}
  })
}
