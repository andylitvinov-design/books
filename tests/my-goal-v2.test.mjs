import test from 'node:test'
import assert from 'node:assert/strict'
import {GOAL_V2_GROUP,GOAL_V2_WEEKS,goalV2Blueprint,goalV2TapPractice} from '../lib/coaching/my-goal-v2.mjs'
import {goalTopicById} from '../lib/coaching/coach-program-topics.mjs'
import {coachCourseById} from '../lib/coaching/coach-course-journey.mjs'
import {thematicScenarioVersion,sessionBlueprint} from '../lib/coaching/session-blueprint.mjs'
import {coachCourseProtocolSchema} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {guideGoalProgress,guideGoalV2Progress,guideText,guideTag,parseGuideEntry} from '../lib/app/daybook-guide.mjs'
import {goalV2DaybookHref} from '../lib/profile/profile-daybook-route.mjs'
import {daybookRouteOptions} from '../lib/app/daybook-route-intent.mjs'
import {getGoalLanding} from '../lib/goal-landing.mjs'
import {goalTapResult} from '../lib/app/goal-tap-practice.mjs'
const goal='a'
function record(week,step,goalId=goal){
 const args={weekId:week,level:1,stepId:step,completed:true,answers:{answer:'My voluntary reflection'}};
 return {id:week+step,goalId,kind:'note',tags:[guideTag(week,1,step)],text:guideText(args)};
}
test('all eight v2 sessions have matching localized public, dialogue and practice contracts',()=>{
 assert.deepEqual(GOAL_V2_GROUP.sessions.map(s=>s.number),[1,2,3,4,5,6,7,8]);
 for(const locale of ['en','ru','es']){
  assert.deepEqual(getGoalLanding(locale).lessons.map(s=>s.title),GOAL_V2_GROUP.sessions.map(s=>s.title[locale]));
  for(const s of GOAL_V2_GROUP.sessions){
   assert.equal(goalTopicById(s.id),s);
   assert.equal(coachCourseById(s.id),s);
   const bp=sessionBlueprint(s.id,locale,{expanded:true});
   const schema=coachCourseProtocolSchema(s.id,locale,{scenarioVersion:thematicScenarioVersion(s.id)});
   assert.equal(bp.durationSeconds,1200);assert.equal(schema.checkpoints.length,5);
   assert.deepEqual(schema.checkpoints.map(f=>f.question),goalV2Blueprint(s.id,locale).checkpoints.map(f=>f.question));
   for(const p of GOAL_V2_WEEKS[s.number-1].steps){
    const practice=goalV2TapPractice('g2_'+s.number,p.id,locale);
    assert.ok(practice.steps.every(q=>q.prompt&&q.options.length>=2&&q.options.every(Boolean)));
    assert.ok(goalTapResult(practice,practice.steps.map(()=>0)));
   }
  }
 }
 assert.equal(goalTopicById('goal_result').id,'goal_result');
});
test('v2 practice records are version and goal isolated, including both self-assessment questions',()=>{
 const a=record('g2_1','p1'),b=record('g2_1','p2','another-goal');
 assert.equal(parseGuideEntry(a).week,'g2_1');
 const progress=guideGoalV2Progress([a,b],goal);
 assert.equal(progress.completed,1);assert.equal(progress.total,24);assert.deepEqual(progress.next,{week:1,step:2});
 assert.equal(guideGoalProgress([a,b],goal).completed,0);
 const all=GOAL_V2_WEEKS.flatMap(w=>w.steps.map(p=>record(w.id,p.id)));
 assert.equal(guideGoalV2Progress(all,goal).completedWeeks,8);
 assert.equal(guideGoalV2Progress(all,goal).percent,100);
 for(const l of ['en','ru','es'])assert.deepEqual(goalV2TapPractice('g2_1','p3',l).steps,goalV2TapPractice('g2_8','p1',l).steps);
});
test('v2 launch is explicit and legacy URLs stay legacy',()=>{
 const url=goalV2DaybookHref('/en/app',null,8,3);
 const query=Object.fromEntries(new URL(url,'https://example.test').searchParams);
 assert.equal(daybookRouteOptions(query).goalVersion,2);
 assert.equal(daybookRouteOptions(query).initialStage,8);
 assert.equal(daybookRouteOptions({stage:'8',step:'7'}).goalVersion,undefined);
});
