import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=name=>readFileSync(new URL('../.github/workflows/'+name+'.yml',import.meta.url),'utf8');
function steps(source){return source.split(/^      - name: /m).slice(1)}
function check(source,filename,owner){
 const runs=steps(source).filter(s=>/\bnode\s+(?:--conditions=react-server\s+)?--test\s/.test(s)&&s.split(/\bnode\s+(?:--conditions=react-server\s+)?--test\s/).slice(1).some(x=>x.split(/^      - /m)[0].split(/\n        (?:if|env|uses|run):/m)[0].includes(filename)));
 // Count executable test mentions, NOT lint mentions or paths.
 const actual=runs.filter(s=>{
  const tail=s.match(/\bnode\s+(?:--conditions=react-server\s+)?--test\s+([^\n]*(?:\n          tests\/[^\n]*)*)/);
  return tail?.[1].includes(filename);
 });
 assert.equal(actual.length,1,filename);
 assert.ok(actual[0].startsWith(owner));
 assert.doesNotMatch(actual[0].split('\n').slice(0,4).join('\n'),/\n        if:/);
}
test('two assessment source contracts retain one unconditional execution each',()=>{
 const s=file('hh-assessment-quality');
 check(s,'tests/psychometric-validity-directory.test.mjs','Verify research-only catalogue');
 check(s,'tests/public-test-match-paging.test.mjs','Verify research-only catalogue');
 for(const p of ['tests/hh-original-review-ledger.test.mjs','tests/hh-author-content-audit.test.mjs','tests/assessment-methodology.test.mjs','tests/test-kinds-catalog-audit.test.mjs'])
  assert.ok(s.includes(p));
});
