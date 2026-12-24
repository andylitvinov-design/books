import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const source=readFileSync(new URL('../.github/workflows/hh-assessment-quality.yml',import.meta.url),'utf8');
const block=source.split('      - name: Verify reviewed research-only source totals without client data')[1].split('      - uses:')[0];
const script=block.match(/node --input-type=module -e '([\s\S]*?)'\n/)?.[1];
test('review metadata audit runs once and totals validate exact published artifact',()=>{
 assert.equal((source.match(/node --conditions=react-server scripts\/audit-psychometric-quality-2026\.mjs/g)||[]).length,1);
 assert.ok(source.includes('> artifacts/assessment-quality/evidence-groups.json'));
 assert.ok(block.includes('fs.readFileSync("artifacts/assessment-quality/evidence-groups.json"'));
 assert.ok(source.includes('if-no-files-found: error'));
});
function verify(payload){
 const d=mkdtempSync(join(tmpdir(),'ci-assessment-artifact-'));
 try{
  mkdirSync(join(d,'artifacts/assessment-quality'),{recursive:true});
  if(payload!==undefined)writeFileSync(join(d,'artifacts/assessment-quality/evidence-groups.json'),typeof payload==='string'?payload:JSON.stringify(payload));
  return spawnSync(process.execPath,['--input-type=module','-e',script],{cwd:d,encoding:'utf8'}).status;
 }finally{rmSync(d,{recursive:true,force:true})}
}
test('missing, invalid or incorrect artifact cannot pass retained source-total checks',()=>{
 assert.ok(script);
 assert.equal(verify({researchEditionReferences:3092,nonOverlappingResearchReferences:2800}),0);
 for(const p of [undefined,'{invalid',{researchEditionReferences:3091,nonOverlappingResearchReferences:2800},{researchEditionReferences:3092,nonOverlappingResearchReferences:2799}])
  assert.notEqual(verify(p),0);
});
