import 'server-only'
import {AppError} from '../assessments/contracts.js'
import {businessLessonBinding, verifiedBusinessOrder} from '../commerce/business-course-binding.mjs'
import {transaction} from './database.js'
import {readBusinessDraftState} from './my-coach-protocol-drafts.js'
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
