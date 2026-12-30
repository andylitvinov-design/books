import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../components/video-discovery.tsx',import.meta.url),'utf8');
const gate=source.slice(source.indexOf('const youtubeContinuation=')+'const youtubeContinuation='.length,source.indexOf('?<MyTubeYoutubeContinuation'));
assert.ok(gate.length>0&&gate.length<3000);
const fixture={scopedAcademy:false,variant:'mytube',myVideoCategory:'all',formatMode:'practices',savedOnly:false,source:'all',search:'',area:'all',contentType:'all',direction:'all',tradition:'all',period:'all',durationRange:'all',mytubeSubcategoryId:'all',mytubeTopicId:'all',mytubeScenarioId:'all',mytubeMotifId:'all',mytubeStyleId:'all',mytubeCategoryId:'all',activePracticeCollection:'all',goal:'all',language:'en'};
const eligible=patch=>Boolean(runInNewContext('('+gate+')',{...fixture,...patch}));
test('existing broad public continuation and approved coarse filters remain available',()=>{
 for(const patch of [{},{formatMode:'courses'},{formatMode:'masters'},{formatMode:'videos'},{mytubeCategoryId:'goals-money'},{activePracticeCollection:'sun'},{goal:'stress'},{language:'ru'}])assert.equal(eligible(patch),true,JSON.stringify(patch))
});
test('existing private, owned-only, saved and free-text exclusions remain intact',()=>{
 for(const patch of [{scopedAcademy:true},{variant:'default'},{myVideoCategory:'energy'},{formatMode:'all'},{savedOnly:true},{source:'owned'},{search:'personal text'}])assert.equal(eligible(patch),false,JSON.stringify(patch))
});
for(const [field,value] of Object.entries({area:'business',contentType:'course_lesson',direction:'temple',tradition:'egyptian',period:'2010s',durationRange:'under4',mytubeSubcategoryId:'specific',mytubeTopicId:'specific',mytubeScenarioId:'specific',mytubeMotifId:'specific',mytubeStyleId:'specific'})){
 test('no external continuation while unsupported '+field+' filter is active',()=>{assert.equal(eligible({[field]:value}),false);assert.equal(eligible({[field]:'all'}),true)});
}
test('only coarse public scope is forwarded, never unsupported filters or private text',()=>{
 const tag=source.slice(source.indexOf('?<MyTubeYoutubeContinuation'),source.indexOf('const compactMyVideo'));
 assert.match(tag,/shelf=\{formatMode\} category=\{mytubeCategoryId\}/);
 assert.match(tag,/collection=\{activePracticeCollection\} goal=\{goal\} language=\{language\}/);
 assert.doesNotMatch(tag,/search=|durationRange=|mytubeScenarioId=|tradition=/);
});
