import {test} from 'node:test';
import assert from 'node:assert/strict';
import {understandVideoChatReply as understand} from '../lib/mandala/video-chat-understanding.mjs';
const cases=[
 ['vertical, 30 seconds, actually 15 seconds',{aspect:'portrait',duration:15}],
 ['вертикально, 30 секунд, точнее 15 секунд',{aspect:'portrait',duration:15}],
 ['vertical, 30 segundos, mejor 15 segundos',{aspect:'portrait',duration:15}],
 ['20 seconds, horizontal, actually vertical',{duration:20,aspect:'portrait'}],
 ['без музыки, 30 секунд, точнее 20 секунд',{music:'none',duration:20}],
 ['sin texto, 30 segundos, mejor 20 segundos',{phrases:false,duration:20}],
 ['vertical, 30 seconds, actually 20 seconds, actually 15 seconds',{aspect:'portrait',duration:15}],
 ['keep music, 30 seconds, actually 15 seconds',{duration:15}],
];
for(const [reply,filters] of cases)test(reply,()=>{
  const result=understand(reply,'review');
  assert.equal(result.kind,'edit');
  assert.deepEqual(result.filters,filters);
});
test('unresolved contradictory correction stays clarification, never create',()=>{
 const r=understand('vertical, 30 seconds, actually 15 or 20 seconds','ready');
 assert.equal(r.kind,'clarify');
 assert.deepEqual(r.filters,{});
});
