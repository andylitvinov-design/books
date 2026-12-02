import {createHmac} from 'node:crypto'
import {AppError, requireUUID} from '../assessments/contracts.js'
import {BUSINESS_DAYBOOK_COACH_IDS} from '../coaching/business-daybook-coach-scenarios.mjs'

const businessSku = 'coach-business'
const hexDigest = /^[0-9a-f]{64}$/
// Historical purchases retain the version whose eight lessons the original SKU sold.
const originalBusinessScenario = 'hh-coach-thematic-v2-20261128'

export function isPaidBusinessOrder(row) {
  const items = row?.items
  const validItems = Array.isArray(items) && items.length > 0 && items.every(item =>
    typeof item?.id === 'string' && Number.isSafeInteger(item.amountMinor) && item.amountMinor > 0)
  return row?.status === 'paid' && row.currency === 'EUR' && hexDigest.test(row.verified_receipt_digest || '') &&
    hexDigest.test(row.cart_hash || '') && validItems && new Set(items.map(item => item.id)).size === items.length &&
    items.reduce((total, item) => total + item.amountMinor, 0) === Number(row.total_minor) && items.some(item => item.id === businessSku)
}

export async function verifiedBusinessOrder(db, actor, requestedOrderId) {
  const orderId = requireUUID(requestedOrderId).toLowerCase()
  const {rows} = await db.query(`select id, cart_hash, items, currency, total_minor, status, verified_receipt_digest
    from app_private.course_purchase_orders where id=$1 and account_id=$2`, [orderId, actor.id])
  if (!isPaidBusinessOrder(rows[0])) throw new AppError('BUSINESS_COURSE_PURCHASE_UNAVAILABLE', 404)
  return rows[0]
}

export async function assertBusinessProtocolBinding(db, actor, protocol, courseSessionId = protocol.courseSessionId) {
  const index = BUSINESS_DAYBOOK_COACH_IDS.indexOf(courseSessionId)
  if (index < 0) return
  if (typeof protocol.id !== 'string') throw new AppError('BUSINESS_COURSE_PURCHASE_UNAVAILABLE', 404)
  if (process.env.HH_COURSE_CHECKOUT_SCHEMA_APPROVED !== 'true') throw new AppError('BUSINESS_COURSE_PURCHASE_UNAVAILABLE', 503)
  const {rows} = await db.query(`select id, cart_hash, items, currency, total_minor, status, verified_receipt_digest
    from app_private.course_purchase_orders where account_id=$1 and status='paid' and items @> $2::jsonb`,
    [actor.id, JSON.stringify([{id:businessSku}])])
  for (const order of rows) {
    if (!isPaidBusinessOrder(order)) continue
    const binding = businessLessonBinding(order, actor.id, index + 1)
    if (protocol.id.toLowerCase() === binding.protocolId && protocol.courseScenarioVersion === binding.courseScenarioVersion) return binding
  }
  throw new AppError('BUSINESS_COURSE_PURCHASE_UNAVAILABLE', 404)
}

export function businessLessonBinding(order, accountId, lesson) {
  if (!Number.isInteger(lesson) || lesson < 1 || lesson > BUSINESS_DAYBOOK_COACH_IDS.length) {
    throw new AppError('BUSINESS_COURSE_LESSON_INVALID', 400)
  }
  const courseSessionId = BUSINESS_DAYBOOK_COACH_IDS[lesson - 1]
  // The immutable checkout fingerprint is already stored with the verified order.
  // Its order-scoped PRF yields stable independent UUIDs across retries and app-key rotations.
  const bytes = createHmac('sha256', Buffer.from(order.cart_hash, 'hex'))
    .update(JSON.stringify(['business-daybook-protocol-v1', accountId, order.id, courseSessionId]))
    .digest().subarray(0, 16)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = bytes.toString('hex')
  const protocolId = [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-')
  return {runId: order.id, lesson, courseSessionId, courseScenarioVersion: originalBusinessScenario, protocolId}
}

export function businessRepeatFingerprint(predecessor, accountId) {
  return createHmac('sha256', Buffer.from(predecessor.cart_hash, 'hex'))
    .update(JSON.stringify(['business-daybook-repeat-v1', accountId, predecessor.id, businessSku]))
    .digest('hex')
}
