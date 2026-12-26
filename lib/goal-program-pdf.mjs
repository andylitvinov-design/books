// Immutable, approved bilingual six-page A4 personal-goal brochures.
// Keep earlier URLs intact, so existing references are not silently changed.
export const EGYPTIAN_GOAL_REPORT_EDITION='a4-20261225'
export function egyptianGoalReportPdf(locale){
 return '/reports/egyptian-goal-program/'+(locale==='ru'?'ru':'en')+'-'+EGYPTIAN_GOAL_REPORT_EDITION+'.pdf'
}
