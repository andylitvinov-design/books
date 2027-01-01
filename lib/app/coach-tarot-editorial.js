import 'server-only'
import {transaction} from './database.js'
import {AppError} from '../assessments/contracts.js'
import {bundledTarotDecks,normalizeTarotDeckRows} from '../coaching/coach-tarot-catalog.mjs'
// Nonpersonal editorial data, fetched only on explicit panel open.
export async function readCoachTarotDecks(config,actor){
 if(!actor?.id)throw new AppError('ACCOUNT_REQUIRED',401)
 return transaction(config,actor,async db=>{
  await db.query("SET LOCAL statement_timeout='1500ms'")
  if(!(await db.query('select app_private.account_active() as active')).rows[0]?.active)throw new AppError('ACCOUNT_REQUIRED',401)
  if(!(await db.query("select to_regclass('app_private.hh_coach_tarot_deck_releases') is not null as present")).rows[0]?.present)return bundledTarotDecks()
  // Transaction-local asset capability for this deployment. Older deployments
  // lack these images, and the existing account/edition policy still applies.
  await db.query("SET LOCAL hh.tarot_rws_1909='ready'")
  const rows=(await db.query('select deck_id,release_version,is_default,manifest from app_private.hh_coach_tarot_deck_releases where enabled order by sort_order,deck_id limit 25')).rows
  const result=normalizeTarotDeckRows(rows)
  if(!result)throw new AppError('TAROT_CATALOG_UNAVAILABLE',503)
  return result
 })
}
