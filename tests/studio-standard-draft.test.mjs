import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {studioSource,checkStudioSource,appendStudioField,removeStudioField,firstStudioLanguageIssue,studioScenarioSavedDraft} from '../lib/coaching/studio-standard-draft.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '../lib/coaching/scenario-modules/runtime-index.mjs'

for (const row of rows) test('studio clone '+row.id,()=>{
  const source=structuredClone(studioSource(row))
  assert.throws(()=>checkStudioSource(source,rows))
  source.slug=row.slug
  source.edition=row.edition
  assert.throws(()=>checkStudioSource(source,rows),/version/)
  source.slug='studio_preview'
  const copy=checkStudioSource(source,rows)
  assert.equal(copy.published,false)
  assert.equal(copy.interactions?.length,row.interactions?.length)
  assert.deepEqual(copy.stages.map(s=>s.fields.map(f=>f.question)),row.stages.map(s=>s.fields.map(f=>f.question)))
  assert.throws(()=>checkStudioSource({...source,published:true},rows))
  source.title.es=''
  assert.throws(()=>checkStudioSource(source,rows))
})

test('Studio adds a draft field without changing the original or published roster',()=>{
 const original=studioSource(rows[0]);original.slug='studio_fields_fixture';
 const index=original.stages.findIndex(s=>s.fields.length<4);
 const draft=appendStudioField(original,index);
 assert.equal(draft.stages[index].fields.length,original.stages[index].fields.length+1);
 const entry=draft.stages[index].fields.at(-1);
 for(const locale of ['en','ru','es']){entry.label[locale]='Synthetic label '+locale;entry.question[locale]='Synthetic new question '+locale;}
 const row=checkStudioSource(draft,rows);
 assert.equal(row.published,false);
 assert.equal(row.stages[index+1].fields.length,draft.stages[index].fields.length);
 assert.deepEqual(removeStudioField(draft,index,entry.key),original);
});
test('Studio retains required and interaction fields',()=>{
 const blank=studioSource();
 assert.throws(()=>removeStudioField(blank,0,blank.stages[0].fields[0].key),/STUDIO_FIELD_MINIMUM/);
 const extra=appendStudioField(blank,0);
 const key=extra.stages[0].fields.at(-1).key;
 assert.throws(()=>removeStudioField({...extra,interactions:[{kind:'tarot-selection-v1',field:key}]},0,key),/STUDIO_FIELD_IN_USE/);
});

test('Studio identifies the language and position of a missing localized question',()=>{
 const d=structuredClone(studioSource(rows[0]));d.slug='studio_locale_fixture';
 d.stages[2].fields[0].question.es='   ';
 const issue=firstStudioLanguageIssue(d,'ru');
 assert.deepEqual(issue,{kind:'question',max:600,stageIndex:2,fieldIndex:0,locale:'es',reason:'required'});
 assert.throws(()=>checkStudioSource(d,rows),/field/);
});
test('Studio reports length limits in the preferred language without including draft text',()=>{
 const d=structuredClone(studioSource(rows[0]));d.slug='studio_locale_fixture';
 d.title.en='x'.repeat(161);d.description.ru='';
 assert.deepEqual(firstStudioLanguageIssue(d,'en'),{kind:'title',max:160,locale:'en',reason:'length'});
 assert.equal(firstStudioLanguageIssue(d,'ru').kind,'description');
});
test('Studio leaves fully localized inputs to the real compiler',()=>{
 const d=structuredClone(studioSource(rows[0]));d.slug='studio_locale_fixture';
 assert.equal(firstStudioLanguageIssue(d),null);
 assert.equal(checkStudioSource(d,rows).published,false);
 d.title.en='x'.repeat(160);assert.equal(firstStudioLanguageIssue(d,'en'),null);
 d.stages[1].fields[0].question.en='x'.repeat(600);
 assert.equal(firstStudioLanguageIssue(d,'en'),null);
 assert.equal(checkStudioSource(d,rows).published,false);
});


test('only an exact scenario write receipt advances the saved revision',()=>{
 const draft={id:'synthetic',revision:3,source:{slug:'example'},dirty:true};
 for(const response of [undefined,null,{}, {revision:3},{revision:5},{revision:'4'},{revision:4,error:'unconfirmed'}])
  assert.equal(studioScenarioSavedDraft(draft,response),null);
 assert.deepEqual(studioScenarioSavedDraft(draft,{revision:4}),{...draft,revision:4,dirty:false});
 assert.equal(draft.revision,3);
 assert.equal(draft.dirty,true);
 assert.equal(studioScenarioSavedDraft({...draft,revision:2147483647},{revision:2147483648}),null);
 assert.equal(studioScenarioSavedDraft({...draft,revision:0},{revision:1}).revision,1);
});
test('scenario editor serializes save, preserves uncertain draft, and hides old audition controls',()=>{
 const editor=fs.readFileSync(new URL('../app/admin/my-coach/scenarios/editor.jsx',import.meta.url),'utf8');
 assert.match(editor,/const saveLock=useRef\(false\)/);
 assert.match(editor,/if \(saveLock.current \|\| !draft\) return\s+if \(retry \? !pendingSave.current : pendingSave.current \|\| !verify\(\)\) return/);
 assert.match(editor,/pendingSave.current=requested\s+saveLock.current=true\s+setBusy\(true\)/);
 assert.match(editor,/const releaseSelection=!busy&&!pendingSave.current&&coach&&draft\?\.revision&&!draft.dirty/);
 assert.match(editor,/if \(!saved\) \{\s+setDraft\(\{\.\.\.draft,dirty:true\}\)/);
 assert.match(editor,/catch \{\s+setDraft\(\{\.\.\.draft,dirty:true\}\)/);
 assert.match(editor,/finally \{saveLock.current=false;setBusy\(false\)\}/);
 assert.match(editor,/href=\{auditionUrl\} onClick=\{event=>\{if\(saveLock.current\)event.preventDefault\(\)\}\}/);
});
