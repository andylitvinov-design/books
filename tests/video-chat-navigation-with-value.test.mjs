import {test} from 'node:test';
import assert from 'node:assert/strict';
import {understandVideoChatReply as u} from '../lib/mandala/video-chat-understanding.mjs';
for (const [s,filters] of [
 ['change duration to 15 seconds',{duration:15}],
 ['edit duration 20 seconds',{duration:20}],
 ['поменяй длительность на 15 секунд',{duration:15}],
 ['изменить формат 9:16',{aspect:'portrait'}],
 ['cambiar duración a 20 segundos',{duration:20}],
 ['cambiar formato a vertical',{aspect:'portrait'}],
 ['change format to vertical',{aspect:'portrait'}],
 ['поменяй формат на вертикальный',{aspect:'portrait'}],
])test(s,()=>{const r=u(s,'review');assert.equal(r.kind,'edit');assert.deepEqual(r.filters,filters);});
for (const [s,targetStep] of [
 ['change topic','topic'],['go to duration','duration'],['edit duration','duration'],
 ['change music','music'],['change format','aspect'],['cambiar formato','aspect'],
])test(s,()=>{const r=u(s,'review');assert.equal(r.kind,'navigate');assert.equal(r.targetStep,targetStep);assert.deepEqual(r.filters,{});});
for(const s of ['change duration to 25 seconds','change format to vertical or square','edit duration 15 or 20 seconds'])test(s,()=>{const r=u(s,'ready');assert.equal(r.kind,'clarify');assert.deepEqual(r.filters,{});});
