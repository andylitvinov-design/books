import test from 'node:test'
import assert from 'node:assert/strict'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '../lib/coaching/scenario-modules/runtime-index.mjs'
import {authoredStandardScenarioTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
import {compareStandardProtocolVersions,summarizeStandardProtocolRegistration as summarize} from '../lib/coaching/studio-protocol-registration.mjs'
test('expected Studio registration versions come from the same source as the authored protocol seed',()=>{
 const current=new Map(authoredStandardScenarioTemplates().filter(x=>x.current&&x.template.releaseId==='').map(x=>[x.template.sessionId,x.template.templateVersion]));
 assert.ok(rows.length>=8);
 for(const row of rows)assert.equal(thematicScenarioVersion(row.id),current.get(row.id),row.id);
});
test('a registered older protocol is kept separate from an exact source version',()=>{
 const [previous,exact]=rows;
 const active=summarize(rows,[{session_id:previous.id,release_id:'',version:'studio-version-old'},{session_id:exact.id,release_id:'',version:thematicScenarioVersion(exact.id)}]);
 const result=compareStandardProtocolVersions(rows,active.registered,thematicScenarioVersion);
 assert.deepEqual(result.matching,[exact]);
 assert.deepEqual(result.different,[{row:previous,version:'studio-version-old',expected:thematicScenarioVersion(previous.id)}]);
 assert.deepEqual(result.unknown,[]);
});
test('no source version and no persisted base are kept distinct',()=>{
 const [first,second]=rows;
 const result=compareStandardProtocolVersions([first,second],[{id:first.id,version:'v1'}],()=>null);
 assert.deepEqual(result,{matching:[],different:[],unknown:[first]});
});
