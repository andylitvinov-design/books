import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_COURSE_IDS, canonicalCoachCourseId, coachCourseDefinition, coachCourseDetailsHref, coachCourseEntryHref, coachCourseTitle} from '../lib/coaching/course-catalog.mjs'
import {ACQUAINTANCE_COPY} from '../lib/coaching/coach-acquaintance.mjs'
import {CLARITY_COURSE_GROUP} from '../lib/coaching/clarity-course.mjs'
import {COACH_PROGRAM_GROUPS} from '../lib/coaching/coach-program-topics.mjs'
import {GOAL_V2_GROUP} from '../lib/coaching/my-goal-v2.mjs'
import {isUnifiedMobileDockAppPath, unifiedMobileDockActive} from '../lib/unified-mobile-dock.mjs'
import {safePageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs'

test('owner catalog keeps seven distinct course identities in order, with the authored session counts', () => {
  assert.deepEqual(COACH_COURSE_IDS, ['acquaintance','clarity','goal','anti-stress','anti-stress-skills','self-discovery','express-relax'])
  assert.deepEqual(COACH_COURSE_IDS.map(id => coachCourseTitle(id,'ru')), [
    'Знакомство','Экспресс-коучинг','Моя цель — от видения к самореализации','Антистресс: опора','Антистресс: ключевые навыки','Диагностика параметров личности','Базовый антистресс'
  ])
  assert.deepEqual(COACH_COURSE_IDS.map(id => coachCourseDefinition(id).sessionCount), [null,3,8,3,null,16,7])
  assert.deepEqual(CLARITY_COURSE_GROUP.title, coachCourseDefinition('clarity').title)
  assert.deepEqual(ACQUAINTANCE_COPY.title, coachCourseDefinition('acquaintance').title)
  const goal = COACH_PROGRAM_GROUPS.find(group => group.id === 'goal')
  assert.equal(goal.title.ru,'Достижение цели (бизнес-коучинг)')
  assert.equal(goal.sessions.length,8)
  assert.deepEqual(GOAL_V2_GROUP.title,coachCourseDefinition('goal').title)
  assert.equal(GOAL_V2_GROUP.sessions.length,coachCourseDefinition('goal').sessionCount)
})

test('all localized details and launch destinations preserve course and selected coach where relevant', () => {
  for (const lang of ['en','ru','es']) {
    const root = '/' + lang
    const entry = root + '/coaching/sessions?coach=sofia'
    assert.deepEqual(COACH_COURSE_IDS.map(id => coachCourseEntryHref(lang,id,'sofia')), [
      entry+'&greetingProgram=acquaintance',entry+'&clarityDay=1',entry+'&goalCourse=goal_v2_1',
      root+'/app/daybook?program=anti-stress',root+'/courses/antistress',root+'/app/daybook/self-discovery?version=13',root+'/my-coach/programs/express-relax'
    ])
    for (const id of COACH_COURSE_IDS) {
      assert.ok(coachCourseTitle(id,lang))
      assert.equal(isUnifiedMobileDockAppPath(coachCourseDetailsHref(lang,id)),true)
      assert.equal(unifiedMobileDockActive(coachCourseDetailsHref(lang,id)),id==='self-discovery'?'tests':'coach')
      assert.equal(coachCourseDetailsHref(lang,id,'sofia'),root+'/my-coach/programs/'+id+'?coach=sofia')
    }
    assert.equal(coachCourseDetailsHref(lang,'business'),coachCourseDetailsHref(lang,'goal'))
    assert.notEqual(coachCourseTitle('goal',lang),coachCourseTitle('clarity',lang))
    for (const id of ['acquaintance','clarity','goal'])
      assert.equal(safePageAuthReturnPath(coachCourseEntryHref(lang,id,'sofia'),'my-coach-action',lang),true)
    assert.equal(safePageAuthReturnPath(coachCourseEntryHref(lang,'self-discovery'),'self-discovery-v13-daybook',lang),true)
    assert.equal(safePageAuthReturnPath(coachCourseEntryHref(lang,'self-discovery'),'self-discovery-daybook',lang),false)
    assert.equal(safePageAuthReturnPath(root+'/app/daybook/self-discovery','self-discovery-daybook',lang),true)
    assert.equal(safePageAuthReturnPath(coachCourseEntryHref(lang,'self-discovery'),'my-coach-action',lang),false)
    assert.equal(safePageAuthReturnPath(coachCourseEntryHref(lang,'anti-stress'),'anti-stress-daybook',lang),true)
    assert.equal(safePageAuthReturnPath(root+'/coaching/clarity','clarity-daybook',lang),true)
  }
  assert.equal(canonicalCoachCourseId('introductory'),null)
  assert.equal(canonicalCoachCourseId('business_strategy'),null)
  assert.equal(coachCourseEntryHref('ru','goal','invalid'),'/ru/coaching/sessions?coach=mira&goalCourse=goal_v2_1')
  assert.equal(coachCourseEntryHref('fr','goal'),null)
  assert.equal(coachCourseDetailsHref('ru','__proto__'),null)
})
