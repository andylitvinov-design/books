// The server-owned logical course clock is independent of a voice transport.
// Events must be constructed by a verified server adapter, never from a
// browser-reported elapsed duration, checkbox, model reply or token mint.
// This is an internal domain contract, NOT a provider authorization.
import {createLogicalCourseClockEngine} from './logical-course-clock-engine.mjs'
export const CLARITY_CLOCK_VERSION='hh-clarity-clock-v1'
export const CLARITY_LOGICAL_SESSION_MS=20*60*1000
export const CLARITY_CLOCK_MAX_GAP_MS=15000
const clarityClock=createLogicalCourseClockEngine({version:CLARITY_CLOCK_VERSION,limitMs:CLARITY_LOGICAL_SESSION_MS,
 maxGapMs:CLARITY_CLOCK_MAX_GAP_MS,dayCount:3,prefix:'CLARITY'})
export const {createClarityCourseClock,validateClarityCourseClock,clarityClockNewDailyClaims,clarityClockDailySlot,clarityClockSummary,advanceClarityCourseClock,clarityClockResumeTime,clarityClockTimedEnd}=clarityClock
export const GOAL_CLOCK_VERSION='hh-goal-clock-v1'
export const GOAL_LOGICAL_SESSION_MS=CLARITY_LOGICAL_SESSION_MS
export const GOAL_CLOCK_MAX_GAP_MS=CLARITY_CLOCK_MAX_GAP_MS
const goalClock=createLogicalCourseClockEngine({version:GOAL_CLOCK_VERSION,limitMs:GOAL_LOGICAL_SESSION_MS,
 maxGapMs:GOAL_CLOCK_MAX_GAP_MS,dayCount:8,prefix:'GOAL'})
export const createGoalCourseClock=()=>goalClock.createClarityCourseClock({dailyPolicy:'paid'})
export function validateGoalCourseClock(state){
 if(state?.dailyPolicy!=='paid')throw Error('GOAL_CLOCK_INVALID')
 return goalClock.validateClarityCourseClock(state)
}
export function advanceGoalCourseClock(state,event){validateGoalCourseClock(state);return goalClock.advanceClarityCourseClock(state,event)}
export function goalClockSummary(state){validateGoalCourseClock(state);return goalClock.clarityClockSummary(state)}
export function goalClockResumeTime(state,day,protocolId){try{validateGoalCourseClock(state);return goalClock.clarityClockResumeTime(state,day,protocolId)}catch{return null}}
export function goalClockTimedEnd(state,day,protocolId){try{validateGoalCourseClock(state);return goalClock.clarityClockTimedEnd(state,day,protocolId)}catch{return false}}
