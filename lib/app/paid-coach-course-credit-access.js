import 'server-only'
import {randomUUID} from 'node:crypto'
import {createPaidCoachCreditAccess,renderPaidCoachRun} from '../coaching/scenario-modules/paid-course-credit-access-core.mjs'
// Only reviewed production tariffs and atomic wallet/run adapters belong here.
// Empty means no quote, checkout or launch. No conversion from preview EUR/XP.
export const APPROVED_PAID_COACH_CREDIT_ADAPTERS=Object.freeze([])
export const registeredPaidCourseCreditAccess=createPaidCoachCreditAccess({catalog:APPROVED_PAID_COACH_CREDIT_ADAPTERS,uuid:randomUUID})
export function renderRegisteredPaidCoachRun(locale,query){return renderPaidCoachRun(APPROVED_PAID_COACH_CREDIT_ADAPTERS,locale,query)}
