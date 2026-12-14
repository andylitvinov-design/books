import test from 'node:test';
import assert from 'node:assert/strict';
import {parse} from 'acorn';
import {CSP_PREHYDRATION_SOURCE} from '../lib/csp-prehydration-source.mjs';
import {CSP_PREHYDRATION_SCRIPT} from '../lib/csp-prehydration.js';

function executableTree(source){
  return JSON.parse(JSON.stringify(parse(source,{ecmaVersion:'latest'}),
    (key,value)=>['start','end','raw'].includes(key)?undefined:value));
}

test('parser-time guard ships the exact reviewed statements without repeated comments',()=>{
  assert.deepEqual(executableTree(CSP_PREHYDRATION_SCRIPT),executableTree(CSP_PREHYDRATION_SOURCE));
  assert.ok(Buffer.byteLength(CSP_PREHYDRATION_SCRIPT)<=3600);
  assert.ok(Buffer.byteLength(CSP_PREHYDRATION_SCRIPT)<Buffer.byteLength(CSP_PREHYDRATION_SOURCE)*.55);
});
