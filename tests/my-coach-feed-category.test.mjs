import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_FEED_CATEGORIES,COACH_FEED_CATEGORY_COPY,coachCategoryRoster,coachMatchesFeedCategory,feedPracticeMatchesCategory} from '../lib/coaching/coach-feed-categories.mjs'
import {coachPortraitModeHref,coachPortraitMode,coachPortraitCategory,isCoachFeedOrigin} from '../lib/coaching/coach-feed-navigation.mjs'
const root='/ru/coaching/sessions?coach=mira'
test('four translated categories, no All card',()=>{
 assert.deepEqual(COACH_FEED_CATEGORIES,['relax','business','love','magic'])
 for(const copy of Object.values(COACH_FEED_CATEGORY_COPY))for(const id of COACH_FEED_CATEGORIES)assert.ok(copy[id])
})
test('category survives mode changes and stays public only',()=>{
 for(const category of COACH_FEED_CATEGORIES)for(const fromFeed of [true,false]){
  const url=coachPortraitModeHref(root,'coach',fromFeed,category)
  assert.equal(coachPortraitCategory(url),category)
  assert.equal(isCoachFeedOrigin(url),fromFeed)
  const practice=coachPortraitModeHref(url,'practice',fromFeed)
  assert.equal(coachPortraitMode(practice),'practice')
  assert.equal(coachPortraitCategory(practice),category)
  assert.equal(coachPortraitCategory(coachPortraitModeHref(practice,'coach',fromFeed,null)),null)
 }
 for(const suffix of ['&courseRunId=secret','&businessRunId=secret','&greetingTopic=unknown']){
  const bound=root+suffix
  assert.equal(coachPortraitModeHref(bound,'practice',true,'magic'),bound)
  assert.equal(coachPortraitCategory(bound+'#coach-feed:magic'),null)
 }
 assert.equal(coachPortraitCategory(root+'#coach-feed:all'),null)
})
test('actual topics and published scenarios determine coach category, not all coaches',()=>{
 const personas={mira:{id:'mira',topic:'resilience',related:['relationships']},alex:{id:'alex',topic:'career',related:['decisions']},merlin:{id:'merlin',topic:'meaning',related:['decisions']},cleopatra:{id:'cleopatra',topic:'meaning',related:[]}}
 const ids=['mira','alex','merlin']
 const options={persona:id=>personas[id],tracks:id=>id==='alex'?[]:[{id:'rest-01'}],magic:{tarot:true}}
 assert.deepEqual(coachCategoryRoster(ids,'love','coach',options),['mira'])
 assert.deepEqual(coachCategoryRoster(ids,'business','coach',options),['alex','merlin'])
 assert.deepEqual(coachCategoryRoster(ids,'magic','coach',options),['merlin'])
 assert.equal(coachMatchesFeedCategory(personas.merlin,'magic'),false)
 assert.deepEqual(coachCategoryRoster(ids,'relax','practice',options),['mira','merlin'])
 assert.deepEqual(coachCategoryRoster(ids,'magic','practice',options),[])
 assert.equal(feedPracticeMatchesCategory({id:'rest-01'},'business'),false)
 assert.equal(feedPracticeMatchesCategory({id:'egyptian-01',categories:['magic']},'magic'),true)
})
