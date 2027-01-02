import {test} from 'node:test';
import assert from 'node:assert/strict';
import {videoChatTreeOptions as options,recognizeVideoChatTreeOption as choose} from '../lib/mandala/video-chat-tree.mjs';
for(const [locale,valid,wrong,deny] of [
 ['en','second story','second idea',['not ','I do not want ','no ']],
 ['ru','второй сценарий','вторая идея',['не ','не хочу ','кроме ']],
 ['es','segunda historia','segunda idea',['no ','no quiero ','sin ']],
]){
 const categoryId=options({},'category',locale)[0].id;
 const topicId=options({categoryId},'topic',locale)[0].id;
 const draft={categoryId,topicId,mood:'slow',aspect:'portrait',duration:15};
 const rows=options(draft,'scenario',locale);
 test(locale+' ordinal selects only scenario',()=>{
   assert.equal(choose(draft,'scenario',valid,locale)?.scenarioId,rows[1].id);
   assert.equal(choose(draft,'scenario',wrong,locale),null);
 });
 for(const prefix of deny)test(locale+' explicit exclusion '+prefix,()=>{
   assert.equal(choose(draft,'scenario',prefix+rows[0].label,locale),null);
 });
 test(locale+' exact label and ID parity',()=>{
   const a=choose(draft,'scenario',rows[1].id,locale);
   assert.deepEqual(a,choose(draft,'scenario',rows[1].label,locale));
   assert.deepEqual(a,choose(draft,'scenario','2',locale));
   assert.equal(a.duration,15);
   assert.equal(a.ideaId,null);
 });
}
