import {AppError} from '../assessments/contracts.js'

// Entitlement follows the immutable lesson ID, never a client-supplied ordinal,
// Studio price or a protocol saved before a refund.
const prefix='module_personal_boundaries_'
const lessons=['window','meadow','circle','house','fortress','brook','gate','bridge']
  .map(slug=>prefix+slug+'_v1')
const item=Object.freeze({id:'personal-boundaries-v1',amountMinor:2000})

export function isBoundariesSession(id){
  return typeof id==='string'&&id.startsWith(prefix)
}

// Run inside the existing verified account transaction. This read neither
// enables checkout nor authorizes a provider, protocol or public launch.
export async function requireBoundariesAccess(db,actor,id){
  if(!isBoundariesSession(id))return
  const index=lessons.indexOf(id)
  if(index<0||!actor?.id)throw new AppError('COURSE_ACCESS_UNAVAILABLE',403)
  if(index<3)return
  const unavailable=()=>new AppError('COURSE_ACCESS_UNAVAILABLE',503)
  const schema=await db.query("select to_regclass('app_private.course_purchase_orders') is not null as installed")
  if(schema.rows[0]?.installed!==true)throw unavailable()
  const {rows}=await db.query(`select 1 as entitled from app_private.course_purchase_orders
    where account_id=$1 and status='paid' and currency='USD' and total_minor=$2
      and verified_receipt_digest ~ '^[0-9a-f]{64}$' and items=$3::jsonb
    limit 1`,[actor.id,item.amountMinor,JSON.stringify([item])])
  if(rows[0]?.entitled!==1)throw new AppError('COURSE_PURCHASE_REQUIRED',403)
}
